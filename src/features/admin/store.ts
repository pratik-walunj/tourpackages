import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import type { Field, Option, Options, RelName } from "./fields";
import type { Resource, Row } from "./resources";

type Args = Record<string, unknown>;
type Delegate = {
  findMany(a: Args): Promise<Row[]>; findUnique(a: Args): Promise<Row | null>; count(a: Args): Promise<number>;
  create(a: Args): Promise<Row>; update(a: Args): Promise<Row>; delete(a: Args): Promise<Row>; createMany(a: Args): Promise<unknown>; deleteMany(a: Args): Promise<unknown>;
};
/** Model names come only from the resource registry, never from a request. */
export const delegate = (client: Prisma.TransactionClient | typeof db, model: string) => (client as unknown as Record<string, Delegate>)[model];

/** Includes the linked rows the form edits. */
export async function loadRow(r: Resource, id: string) {
  const include: Args = { ...(r.include as Args) };
  for (const f of r.fields) {
    if (f.kind === "rels") include[f.name] = { select: { id: true } };
    if (f.child) include[f.name] = f.child.order ? { orderBy: { [f.child.order]: "asc" } } : true;
  }
  const row = await delegate(db, r.model).findUnique({ where: { id }, ...(Object.keys(include).length && { include }) });
  if (row?.availability) row.seatsTotal = (row.availability as { seatsTotal: number }).seatsTotal;
  return row;
}

export const PAGE_SIZE = 30;
export async function listRows(r: Resource, q: string, status: string, page: number) {
  const nested = (path: string) => path.split(".").reduceRight<unknown>((v, k) => ({ [k]: v }), { contains: q, mode: "insensitive" }) as Args;
  const where: Args = { ...(q && { OR: r.search.map(nested) }), ...(status && { status }) };
  const table = delegate(db, r.model);
  const [rows, total] = await Promise.all([table.findMany({ where, orderBy: r.orderBy ?? { createdAt: "desc" }, take: PAGE_SIZE, skip: (page - 1) * PAGE_SIZE, ...(r.include && { include: r.include }) }), table.count({ where })]);
  return { rows, total, pages: Math.ceil(total / PAGE_SIZE) };
}

const byName = { orderBy: { name: "asc" }, select: { id: true, name: true } } as const;
const opts = (rows: { id: string; name: string }[]) => rows.map((x) => ({ value: x.id, label: x.name }));
const LOADERS: Record<RelName, () => Promise<Option[]>> = {
  region: async () => opts(await db.region.findMany(byName)),
  state: async () => opts(await db.state.findMany(byName)),
  destination: async () => (await db.destination.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, state: { select: { shortName: true } } } })).map((d) => ({ value: d.id, label: `${d.name}, ${d.state.shortName}` })),
  package: async () => (await db.tourPackage.findMany({ orderBy: { title: "asc" }, select: { id: true, title: true, code: true } })).map((p) => ({ value: p.id, label: `${p.title} (${p.code})` })),
  category: async () => opts(await db.tourCategory.findMany(byName)),
  city: async () => opts(await db.departureCity.findMany(byName)),
  hotel: async () => (await db.hotel.findMany({ orderBy: [{ location: "asc" }, { name: "asc" }] })).map((h) => ({ value: h.id, label: `${h.name}, ${h.location}` })),
  vehicle: async () => opts(await db.vehicle.findMany(byName)),
  addOn: async () => opts(await db.addOn.findMany(byName)),
  scope: async () => {
    const s = { orderBy: { name: "asc" }, select: { slug: true, name: true } } as const;
    const [states, regions, yatras] = await Promise.all([db.state.findMany(s), db.region.findMany(s), db.tourCategory.findMany({ ...s, where: { group: "pilgrimage" } })]);
    return [...states, ...regions, ...yatras].map((x) => ({ value: x.slug, label: x.name }));
  },
};
export async function loadOptions(fields: Field[]): Promise<Options> {
  const names = [...new Set(fields.flatMap((f) => [f.rel, ...(f.fields ?? []).map((c) => c.rel)]).filter((x): x is RelName => !!x))];
  return Object.fromEntries(await Promise.all(names.map(async (n) => [n, await LOADERS[n]()])));
}

/** Turns a database row into plain values a client form can hold. */
export function formValues(fields: Field[], row: Row | null): Record<string, unknown> {
  const plain = (f: Field, v: unknown): unknown => {
    if (f.kind === "rels") return ((v as { id: string }[]) ?? []).map((x) => x.id);
    if (f.kind === "rows") return ((v as Row[]) ?? []).map((x) => formValues(f.fields!, x));
    if (f.kind === "object") return formValues(f.fields!, (v as Row) ?? ({} as Row));
    if (f.kind === "date") return v ? new Date(v as string).toISOString().slice(0, 10) : "";
    if (f.kind === "lines" || f.kind === "images") return ((v as string[]) ?? []).join("\n");
    return v ?? (f.kind === "months" || f.kind === "tags" ? [] : f.kind === "bool" ? false : "");
  };
  return Object.fromEntries(fields.map((f) => [f.name, plain(f, row ? row[f.name] : f.initial)]));
}
