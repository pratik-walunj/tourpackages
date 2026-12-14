import type { Price } from "@/features/bookings/pricing";
import { inr } from "@/lib/utils";

export function PriceTable({ price, taxPercent, estimate }: { price: Pick<Price, "lines" | "discountInr" | "taxInr" | "totalInr">; taxPercent?: number; estimate?: boolean }) {
  const row = "flex justify-between gap-4 py-1.5";
  return (
    <dl className="text-[0.9375rem]">
      {price.lines.map((l) => <div key={l.label} className={row}><dt>{l.label}{l.quantity > 1 && <span className="text-muted"> × {l.quantity}</span>}</dt><dd className="shrink-0 font-semibold">{l.amountInr ? inr(l.amountInr) : "Free"}</dd></div>)}
      {price.discountInr > 0 && <div className={row}><dt>Coupon discount</dt><dd className="font-semibold">−{inr(price.discountInr)}</dd></div>}
      {price.taxInr > 0 && <div className={row}><dt>GST{taxPercent ? ` (${taxPercent}%)` : ""}</dt><dd className="font-semibold">{inr(price.taxInr)}</dd></div>}
      <div className="mt-2 flex justify-between gap-4 border-t border-line pt-3 text-lg font-extrabold text-navy"><dt>{estimate ? "Estimated total" : "Total"}</dt><dd>{inr(price.totalInr)}</dd></div>
    </dl>
  );
}
