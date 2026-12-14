import { Empty, Status } from "@/components/account/lists";
import { requireCustomer } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { formatDay, formatStamp } from "@/lib/utils";

const LABEL = { NEW: "Received", CONTACTED: "In contact", QUALIFIED: "Planning", QUOTED: "Quotation sent", WON: "Booked", LOST: "Closed", SPAM: "Closed" } as const;
export default async function Enquiries() {
  const { customer } = await requireCustomer("/account/enquiries");
  const items = await db.enquiry.findMany({ where: { customerId: customer.id }, orderBy: { createdAt: "desc" }, take: 100 });
  return <><h1 className="mb-6 text-3xl">Enquiries</h1>{items.length ? <ul className="divide-y divide-line border-y border-line">{items.map((e) => <li key={e.id} className="flex flex-wrap items-center justify-between gap-3 py-4"><div><p className="font-bold text-navy">{e.destination}</p><p className="text-sm text-muted">{e.reference} · Sent {formatStamp(e.createdAt)}{e.travelDate && ` · Travel ${formatDay(e.travelDate)}`} · {e.travellers} travellers</p></div><Status>{LABEL[e.status]}</Status></li>)}</ul> : <Empty title="No enquiries yet" text="Enquiries you send while signed in appear here." href="/customized-tours" label="Plan a trip" />}</>;
}
