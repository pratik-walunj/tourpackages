import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Heading, listParams, Table, Toolbar, type ListProps } from "@/components/admin/ui";
import { Pagination } from "@/components/shared/pagination";
import { buttonVariants } from "@/components/ui/button";
import { getResource, STATUS } from "@/features/admin/resources";
import { listRows } from "@/features/admin/store";
import { requireStaff } from "@/lib/auth/session";

type Props = ListProps & { params: Promise<{ resource: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: getResource((await params).resource)?.label ?? "Not found" };
}

export default async function ResourceList({ params, searchParams }: Props) {
  const [{ resource }, raw] = await Promise.all([params, searchParams]);
  const r = getResource(resource);
  if (!r) notFound();
  await requireStaff(r.permission);
  const statuses = r.hasStatus ? (r.statusOptions ?? STATUS) : undefined;
  const { q, status, page } = listParams(raw, statuses);
  const { rows, total, pages } = await listRows(r, q, status, page);
  const cols = r.columns ?? [];
  return (
    <>
      <Heading title={r.label} text={r.intro}>{!r.noCreate && <Link href={`/admin/${resource}/new`} className={buttonVariants({ variant: "navy" })}>Add {r.one}</Link>}</Heading>
      <Toolbar q={q} status={status} statuses={statuses} placeholder={`Search ${r.label.toLowerCase()}`} />
      <p className="mb-3 text-sm text-muted">{total} {total === 1 ? "record" : "records"}</p>
      <Table label={r.label} head={["Name", ...cols.map(([h]) => h)]} empty={q || status ? "Nothing matches this search." : undefined}
        rows={rows.map((row) => ({ key: row.id, cells: [<Link key="t" href={`/admin/${resource}/${row.id}`} className="link">{r.title(row)}</Link>, ...cols.map(([, get]) => get(row))] }))} />
      <Pagination path={`/admin/${resource}`} raw={raw} page={page} pages={pages} />
    </>
  );
}
