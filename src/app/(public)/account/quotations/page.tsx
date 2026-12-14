import Link from "next/link";
import { Empty, Status } from "@/components/account/lists";
import { requireCustomer } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { formatDay, inr, titleCase } from "@/lib/utils";

export default async function Quotations() {
  const { customer } = await requireCustomer("/account/quotations");
  const items = await db.quotation.findMany({ where: { customerId: customer.id, status: { not: "DRAFT" } }, orderBy: { createdAt: "desc" }, take: 100 });
  return <><h1 className="mb-6 text-3xl">Quotations</h1>{items.length ? <ul className="divide-y divide-line border-y border-line">{items.map((q) => <li key={q.id} className="flex flex-wrap items-center justify-between gap-3 py-4"><div><Link href={`/quotation/${q.reference}`} className="font-bold text-navy hover:underline">{q.title}</Link><p className="text-sm text-muted">{q.reference} · {inr(q.totalInr)} · Valid until {formatDay(q.validUntil)}</p></div><Status tone={q.status === "ACCEPTED" ? "good" : q.status === "SENT" ? "warn" : "plain"}>{q.status === "SENT" ? "Waiting for you" : titleCase(q.status)}</Status></li>)}</ul> : <Empty title="No quotations yet" text="Quotations we prepare for you appear here." href="/customized-tours" label="Ask for a quotation" />}</>;
}
