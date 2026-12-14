"use server";
import { revalidatePath } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import type { Permission } from "@/lib/auth/permissions";
import { requireStaff } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { formError, type FormResult } from "@/lib/form";
import { readForm, slugify, type Field } from "./fields";
import { getResource, type Row } from "./resources";
import { delegate, loadRow } from "./store";

class Rejected extends Error {
  constructor(message: string, public fields?: Record<string, string>) { super(message); }
}
const explain = (e: unknown): FormResult => {
  if (e instanceof Rejected) return formError(e.message, e.fields);
  if (e instanceof Prisma.PrismaClientKnownRequestError) {
    if (e.code === "P2002") return formError("Another record already uses one of these values. Check the slug, code or address.");
    if (e.code === "P2003" || e.code === "P2014") return formError("Other records depend on this one, so it cannot be deleted. Archive it instead.");
    if (e.code === "P2025") return formError("A linked record no longer exists. Reload the page and try again.");
  }
  console.error("Admin save failed", e);
  return formError("This could not be saved. Please try again.");
};
const isScalar = (f: Field) => !(f.kind === "rels" || f.child);

export async function saveResource(key: string, id: string | null, form: FormData): Promise<FormResult> {
  const r = getResource(key);
  if (!r) return formError("Unknown record type.");
  const user = await requireStaff(r.permission);
  if (!id && r.noCreate) return formError("New records cannot be added here.");
  // Fields the person may not change are never read from the form.
  const fields = r.fields.filter((f) => !f.permission || user.permissions.has(f.permission as Permission));
  const { data, errors } = readForm(fields, form);
  if (!Object.keys(errors).length) Object.assign(errors, r.check?.(data));
  if (Object.keys(errors).length) return formError("Please check the highlighted fields.", errors);

  try {
    const before = id ? await loadRow(r, id) : null;
    if (id && !before) return formError("This record no longer exists.");
    if (before?.updatedAt && form.get("version") !== (before.updatedAt as Date).toISOString()) return formError("Someone else changed this record while you were editing. Reload the page to see their changes.");

    const row: Record<string, unknown> = { ...r.derive?.(data) };
    for (const f of fields.filter(isScalar)) {
      const v = data[f.name];
      if (f.kind === "object") {
        const merged = Object.fromEntries(Object.entries({ ...((before?.[f.name] as object) ?? {}), ...(v as object) }).filter(([, x]) => x !== "" && x !== null));
        row[f.name] = Object.keys(merged).length ? merged : Prisma.DbNull;
      } else row[f.name] = v;
    }
    if (r.stampPublish && row.status === "PUBLISHED" && !before?.publishedAt) row.publishedAt = new Date();
    const seats = row.seatsTotal as number | undefined;
    delete row.seatsTotal;
    for (const f of fields.filter((x) => x.kind === "rels")) {
      const ids = (data[f.name] as string[]).map((x) => ({ id: x }));
      row[f.name] = id ? { set: ids } : { connect: ids };
    }

    const saved = await db.$transaction(async (tx) => {
      const table = delegate(tx, r.model);
      const out = (id ? await table.update({ where: { id }, data: row }) : await table.create({ data: row })) as Row;
      for (const f of fields.filter((x) => x.child)) {
        const { model, fk, order, slugFrom } = f.child!, used = new Set<string>();
        await delegate(tx, model).deleteMany({ where: { [fk]: out.id } });
        const rows = (data[f.name] as Record<string, unknown>[]).map((x, i) => {
          const extra: Record<string, unknown> = {};
          if (order) extra[order] = i + 1;
          if (slugFrom) {
            let s = slugify(String(x[slugFrom])) || `item-${i + 1}`;
            while (used.has(s)) s += "-2";
            used.add(s);
            extra.slug = s;
          }
          return { ...x, ...extra, [fk]: out.id };
        });
        if (rows.length) await delegate(tx, model).createMany({ data: rows });
      }
      if (seats !== undefined) {
        await tx.availability.createMany({ data: [{ departureId: out.id, seatsTotal: seats }], skipDuplicates: true });
        const ok = await tx.availability.updateMany({ where: { departureId: out.id, seatsTotal: { not: seats } }, data: { seatsTotal: seats } });
        const now = await tx.availability.findUniqueOrThrow({ where: { departureId: out.id } });
        if (ok.count && now.seatsBooked + now.seatsHeld > seats) throw new Rejected("Please check the highlighted fields.", { seatsTotal: `${now.seatsBooked + now.seatsHeld} seats are already booked or held` });
      }
      const after = await delegate(tx, r.model).findUnique({ where: { id: out.id }, include: r.include });
      const from = before && r.publicPath?.(before), to = after && r.publicPath?.(after);
      if (from && to && from !== to) {
        await tx.redirect.deleteMany({ where: { fromPath: to } });
        await tx.redirect.updateMany({ where: { toPath: from }, data: { toPath: to } });
        await tx.redirect.upsert({ where: { fromPath: from }, create: { fromPath: from, toPath: to }, update: { toPath: to, enabled: true } });
      }
      const changed = before ? fields.filter((f) => isScalar(f) && f.name in before && JSON.stringify(before[f.name]) !== JSON.stringify(after?.[f.name])).map((f) => f.label) : [];
      await tx.auditLog.create({ data: { userId: user.id, action: id ? "record.update" : "record.create", entity: r.model, entityId: out.id, summary: `${r.title(after ?? out)}${changed.length ? `: ${changed.join(", ")}` : ""}`.slice(0, 500) } });
      return out;
    }, { timeout: 20_000 });
    revalidatePath("/", "layout");
    return id ? { ok: true, message: "Saved. The website has been updated." } : { ok: true, redirect: `/admin/${key}/${saved.id}?created=1` };
  } catch (e) {
    return explain(e);
  }
}

export async function deleteResource(key: string, id: string): Promise<FormResult> {
  const r = getResource(key);
  if (!r || r.noDelete) return formError("This record cannot be deleted.");
  const user = await requireStaff(r.permission);
  try {
    const row = await loadRow(r, id);
    if (!row) return formError("This record no longer exists.");
    await db.$transaction(async (tx) => {
      await delegate(tx, r.model).delete({ where: { id } });
      await tx.auditLog.create({ data: { userId: user.id, action: "record.delete", entity: r.model, entityId: id, summary: r.title(row).slice(0, 500) } });
    });
    revalidatePath("/", "layout");
    return { ok: true, redirect: `/admin/${key}` };
  } catch (e) {
    return explain(e);
  }
}
