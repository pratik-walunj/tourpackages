import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { MediaFields } from "@/components/admin/media-fields";
import { Heading, listParams, Panel, Toolbar, type ListProps } from "@/components/admin/ui";
import { Pagination } from "@/components/shared/pagination";
import { ActionForm, FInput } from "@/components/ui/action-form";
import { uploadMedia } from "@/features/admin/media";
import { requireStaff } from "@/lib/auth/session";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Media" };
const TAKE = 24;
export default async function Media({ searchParams }: ListProps) {
  await requireStaff("content.manage");
  const raw = await searchParams, { q, page } = listParams(raw);
  const has = { contains: q, mode: "insensitive" as const };
  const where = q ? { OR: [{ alt: has }, { url: has }, { author: has }, { title: has }] } : {};
  const [rows, total] = await Promise.all([db.mediaAsset.findMany({ where, orderBy: [{ createdAt: "desc" }, { id: "asc" }], take: TAKE, skip: (page - 1) * TAKE }), db.mediaAsset.count({ where })]);
  return (
    <><Heading title="Media" text="Use only images you own or have a licence for. Credits appear on the image credits page." />
      <details className="mb-6"><summary className="inline-flex min-h-11 items-center rounded-control bg-navy px-5 font-bold text-white">Upload an image</summary><div className="mt-4"><Panel title="Upload an image"><ActionForm action={uploadMedia} submit="Upload" resetOnSuccess><FInput name="file" label="Image file" type="file" accept="image/jpeg,image/png,image/webp,image/avif" hint="Up to 8 MB. Location data is removed" /><MediaFields /></ActionForm></Panel></div></details>
      <Toolbar q={q} placeholder="Search media" />
      <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 2xl:grid-cols-4">{rows.map((m) => <li key={m.id} className="min-w-0"><Link href={`/admin/media/${m.id}`} className="group block"><Image src={m.url} alt={m.alt} width={360} height={240} sizes="(min-width: 768px) 25vw, 50vw" className="aspect-[3/2] w-full rounded-control object-cover" /><span className="mt-1 line-clamp-2 text-sm font-semibold text-navy group-hover:underline">{m.alt}</span></Link></li>)}</ul>
      {!rows.length && <p className="card p-6 text-muted">Nothing matches this search.</p>}
      <Pagination path="/admin/media" raw={raw} page={page} pages={Math.ceil(total / TAKE)} /></>
  );
}
