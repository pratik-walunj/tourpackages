"use server";
import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import sharp from "sharp";
import { z } from "zod";
import { requireStaff } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { formError, invalid, type FormResult } from "@/lib/form";
import { storage } from "@/lib/storage";
import { slugify } from "./fields";

const t = z.string().trim().max(300);
const meta = z.object({ alt: t.min(5, "Describe what the image shows"), title: t, author: t, license: t, licenseUrl: z.union([z.literal(""), z.url({ protocol: /^https?$/ })]), sourceUrl: z.union([z.literal(""), z.url({ protocol: /^https?$/ })]) });
const MAX = 8 * 1024 * 1024;

/** Every upload is decoded and re-encoded, which removes location data and anything hidden in the file. */
export async function uploadMedia(form: FormData): Promise<FormResult> {
  const user = await requireStaff("content.manage");
  const parsed = meta.safeParse(Object.fromEntries([...form].filter(([k]) => k !== "file")));
  if (!parsed.success) return invalid(parsed.error);
  const file = form.get("file");
  if (!(file instanceof File) || !file.size) return formError("Please check the highlighted fields.", { file: "Choose an image" });
  if (file.size > MAX) return formError("Please check the highlighted fields.", { file: "Use an image smaller than 8 MB" });
  let data: Buffer;
  try {
    const img = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 60_000_000 });
    if (!["jpeg", "png", "webp", "heif"].includes((await img.metadata()).format ?? "")) throw new Error("format");
    data = await img.rotate().resize({ width: 2000, height: 2000, fit: "inside", withoutEnlargement: true }).webp({ quality: 80 }).toBuffer();
  } catch {
    return formError("Please check the highlighted fields.", { file: "Use a JPG, PNG, WebP or AVIF image" });
  }
  const name = `${slugify(parsed.data.alt).slice(0, 60).replace(/-$/, "") || "image"}-${randomBytes(4).toString("hex")}.webp`;
  const url = await storage().put(name, data);
  const row = await db.mediaAsset.create({ data: { ...parsed.data, url } });
  await db.auditLog.create({ data: { userId: user.id, action: "media.upload", entity: "MediaAsset", entityId: row.id, summary: url } });
  return { ok: true, message: `Uploaded. Path: ${url}` };
}

export async function updateMedia(id: string, form: FormData): Promise<FormResult> {
  const user = await requireStaff("content.manage");
  const parsed = meta.safeParse(Object.fromEntries(form));
  if (!parsed.success) return invalid(parsed.error);
  await db.$transaction([db.mediaAsset.update({ where: { id }, data: parsed.data }), db.auditLog.create({ data: { userId: user.id, action: "media.update", entity: "MediaAsset", entityId: id, summary: parsed.data.alt } })]);
  revalidatePath("/", "layout");
  return { ok: true, message: "Saved." };
}

export async function deleteMedia(id: string): Promise<FormResult> {
  const user = await requireStaff("content.manage");
  const m = await db.mediaAsset.findUnique({ where: { id } });
  if (!m?.url.startsWith("/media/")) return formError("Only uploaded images can be deleted here.");
  const image = { where: { image: m.url } };
  const uses = await Promise.all([db.state.count(image), db.destination.count(image), db.tourCategory.count(image), db.blogPost.count(image), db.hotel.count(image), db.vehicle.count(image), db.tourPackage.count({ where: { OR: [{ image: m.url }, { gallery: { has: m.url } }] } }), db.siteSetting.count({ where: { value: m.url } })]);
  if (uses.some(Boolean)) return formError("This image is used on the website. Replace it there first.");
  await db.$transaction([db.mediaAsset.delete({ where: { id } }), db.auditLog.create({ data: { userId: user.id, action: "media.delete", entity: "MediaAsset", entityId: id, summary: m.url } })]);
  await storage().remove(m.url.slice("/media/".length));
  return { ok: true, redirect: "/admin/media" };
}
