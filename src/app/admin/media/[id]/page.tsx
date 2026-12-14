import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { MediaFields } from "@/components/admin/media-fields";
import { Heading, Panel, type IdProps } from "@/components/admin/ui";
import { ActionForm } from "@/components/ui/action-form";
import { deleteMedia, updateMedia } from "@/features/admin/media";
import { requireStaff } from "@/lib/auth/session";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Image" };
export default async function MediaItem({ params }: IdProps) {
  await requireStaff("content.manage");
  const m = await db.mediaAsset.findUnique({ where: { id: (await params).id } });
  if (!m) notFound();
  return (
    <><Heading title="Image details" back={["All media", "/admin/media"]} />
      <div className="grid items-start gap-6 xl:grid-cols-2"><div><Image src={m.url} alt={m.alt} width={1080} height={720} sizes="(min-width: 1280px) 40vw, 90vw" className="w-full rounded-card" /><p className="mt-3 text-sm text-muted">Image path</p><p className="break-all font-mono text-sm">{m.url}</p></div>
        <Panel title="Description and credit"><ActionForm action={updateMedia.bind(null, m.id)} submit="Save" variant="navy"><MediaFields m={m} /></ActionForm>{m.url.startsWith("/media/") && <div className="mt-6 border-t border-line pt-5"><ActionForm action={deleteMedia.bind(null, m.id)} submit="Delete image" variant="danger" confirm="Delete this image? This cannot be undone." /></div>}</Panel></div></>
  );
}
