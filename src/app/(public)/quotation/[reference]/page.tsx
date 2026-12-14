import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { QuoteResponse } from "@/components/booking/checkout";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { Markdown } from "@/components/shared/markdown";
import { findQuotation } from "@/features/bookings/access";
import { formatDay, inr, todayInIndia } from "@/lib/utils";

export const metadata: Metadata = { title: "Your Quotation", robots: { index: false, follow: false } };
type Props = { params: Promise<{ reference: string }>; searchParams: Promise<{ token?: string }> };

export default async function QuotationPage({ params, searchParams }: Props) {
  const [{ reference }, { token }] = await Promise.all([params, searchParams]);
  if (token) redirect(`/api/access?ref=${encodeURIComponent(reference)}&token=${encodeURIComponent(String(token))}`);
  const q = await findQuotation(reference);
  if (!q) notFound();
  const expired = q.status === "EXPIRED" || (q.status === "SENT" && q.validUntil < todayInIndia());
  return (
    <div className="wrap pb-16 pt-5">
      <Breadcrumbs items={[{ label: `Quotation ${q.reference}`, href: `/quotation/${q.reference}` }]} />
      <h1 className="mt-3">{q.title}</h1>
      <div className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Markdown source={q.details} />
        <aside className="card h-fit p-6"><p className="text-sm text-muted">Total, taxes included</p><p className="text-3xl font-extrabold text-navy">{inr(q.totalInr)}</p><p className="mt-2">Valid until <strong>{formatDay(q.validUntil)}</strong></p>
          <div className="mt-5">{expired ? <p>This quotation has expired. Please ask us for a new one.</p> : q.status === "SENT" ? <QuoteResponse reference={q.reference} advance={q.advanceInr} /> : <p className="font-semibold">{q.status === "ACCEPTED" ? "You have accepted this quotation." : "You asked for changes to this quotation."}</p>}</div></aside>
      </div>
    </div>
  );
}
