import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ResourceForm } from "@/components/admin/resource-form";
import { Heading } from "@/components/admin/ui";
import { ActionForm } from "@/components/ui/action-form";
import { deleteResource, saveResource } from "@/features/admin/crud";
import { getResource } from "@/features/admin/resources";
import { formValues, loadOptions, loadRow } from "@/features/admin/store";
import type { Permission } from "@/lib/auth/permissions";
import { requireStaff } from "@/lib/auth/session";

type Props = { params: Promise<{ resource: string; id: string }>; searchParams: Promise<{ created?: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = getResource((await params).resource);
  return { title: r ? `Edit ${r.one}` : "Not found" };
}

export default async function ResourceEdit({ params, searchParams }: Props) {
  const [{ resource, id }, { created }] = await Promise.all([params, searchParams]);
  const r = getResource(resource);
  if (!r) notFound();
  const user = await requireStaff(r.permission);
  const isNew = id === "new";
  if (isNew && r.noCreate) notFound();
  const row = isNew ? null : await loadRow(r, id);
  if (!isNew && !row) notFound();
  const fields = r.fields.filter((f) => !f.permission || user.permissions.has(f.permission as Permission));
  const options = await loadOptions(fields);
  const live = row && (!r.hasStatus || row.status === "PUBLISHED") ? r.publicPath?.(row) : null;
  const version = row?.updatedAt ? (row.updatedAt as Date).toISOString() : undefined;
  return (
    <>
      <Heading title={row ? r.title(row) : `Add ${r.one}`} back={[`All ${r.label.toLowerCase()}`, `/admin/${resource}`]}>{live && <a href={live} target="_blank" rel="noopener" className="link">View on website</a>}</Heading>
      {created && <p role="status" className="mb-5 rounded-control bg-teal-tint px-4 py-3 font-semibold">Created.</p>}
      {fields.length < r.fields.length && <p className="mb-5 text-muted">Some fields are hidden because your role cannot change them.</p>}
      <ResourceForm action={saveResource.bind(null, resource, isNew ? null : id)} fields={fields} values={formValues(fields, row)} options={options} version={version} submit={isNew ? `Create ${r.one}` : "Save changes"} />
      {row && !r.noDelete && <div className="mt-10 border-t border-line pt-5"><ActionForm action={deleteResource.bind(null, resource, id)} submit={`Delete ${r.one}`} variant="danger" confirm={`Delete “${r.title(row)}”? This cannot be undone.`} /></div>}
    </>
  );
}
