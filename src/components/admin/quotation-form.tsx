"use client";
import { useState } from "react";
import { ActionForm, FInput, FTextarea } from "@/components/ui/action-form";
import type { FormResult } from "@/lib/form";

export function QuotationForm({ action, initial, submit, advancePercent }: { action: (f: FormData) => Promise<FormResult>; submit: string; advancePercent: number; initial: { title: string; details: string; totalInr: string; advanceInr: string; validUntil: string } }) {
  const [total, setTotal] = useState(initial.totalInr);
  const [advance, setAdvance] = useState(initial.advanceInr);
  return (
    <div className="card p-5 sm:p-6"><ActionForm action={action} submit={submit}>
      <FInput name="title" label="Title" defaultValue={initial.title} />
      <div className="grid gap-4 sm:grid-cols-3">
        <FInput name="totalInr" label="Total, taxes included (₹)" inputMode="numeric" value={total} onChange={(e) => { setTotal(e.target.value); const n = Number(e.target.value); if (n > 0) setAdvance(String(Math.ceil((n * advancePercent) / 100))); }} />
        <FInput name="advanceInr" label="Advance to confirm (₹)" inputMode="numeric" value={advance} onChange={(e) => setAdvance(e.target.value)} hint={`Filled at ${advancePercent}% of the total`} />
        <FInput name="validUntil" label="Valid until" type="date" defaultValue={initial.validUntil} />
      </div>
      <FTextarea name="details" label="Trip details" defaultValue={initial.details} rows={20} hint="The customer sees this. Include dates, hotels, transport, inclusions and cancellation terms. Supports ## headings and lists" />
    </ActionForm></div>
  );
}
