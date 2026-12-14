"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/field";
import { requestCancellation, respondToQuotation, startPayment } from "@/features/bookings/actions";
import { track } from "@/lib/analytics";
import { inr } from "@/lib/utils";

type Kind = "ADVANCE" | "FULL" | "BALANCE";
type Signed = { orderId: string; paymentId: string; signature: string };
type Razorpay = { open(): void; on(e: string, cb: (r: { error?: { description?: string } }) => void): void };
declare global { interface Window { Razorpay?: new (o: Record<string, unknown>) => Razorpay } }

const loadRazorpay = () => new Promise<void>((resolve, reject) => {
  if (window.Razorpay) return resolve();
  const s = document.createElement("script");
  s.src = "https://checkout.razorpay.com/v1/checkout.js";
  s.onload = () => resolve();
  s.onerror = () => reject(new Error("The payment window could not be loaded."));
  document.head.append(s);
});

/** The browser starts a payment and passes back identifiers. Only the server decides whether it succeeded. */
export function PayButtons({ reference, brand, options }: { reference: string; brand: string; options: { kind: Kind; amount: number; label: string }[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ text: string; bad?: boolean } | null>(null);
  const [sandbox, setSandbox] = useState<{ orderId: string; amountInr: number } | null>(null);

  const verify = async (p: Signed) => {
    setBusy(true); setNote({ text: "Checking your payment with the gateway…" });
    try {
      const res = await fetch("/api/payments/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(p) });
      const body = (await res.json()) as { result?: string; message?: string };
      if (body.result === "confirmed" || body.result === "already") {
        track("payment_completed", { booking: reference }, p.paymentId);
        setNote({ text: "Payment verified. Your booking has been updated." });
      } else if (body.result === "pending") setNote({ text: "Your payment is being processed. This page will update when the gateway confirms it. Please do not pay again." });
      else if (body.result === "review") setNote({ text: "We received your payment, but it needs a manual check. Our team will contact you. Please do not pay again." });
      else setNote({ text: body.message ?? "We could not verify this payment. If money has left your account, contact us with your booking reference.", bad: true });
      router.refresh();
    } catch { setNote({ text: "We lost the connection while checking. If you have paid, your booking will update within a few minutes. Please do not pay again.", bad: true }); }
    setBusy(false);
  };

  const pay = async (kind: Kind) => {
    setBusy(true); setNote(null);
    const r = await startPayment(reference, kind).catch(() => ({ ok: false as const, message: "Payment could not be started. Please try again." }));
    if (!r.ok) { setNote({ text: r.message, bad: true }); setBusy(false); router.refresh(); return; }
    if (r.provider === "mock") { setSandbox({ orderId: r.orderId, amountInr: r.amountInr }); setBusy(false); return; }
    try {
      await loadRazorpay();
      const rzp = new window.Razorpay!({
        key: r.key, order_id: r.orderId, amount: r.amountInr * 100, currency: "INR", name: brand, description: `Booking ${reference}`, prefill: { name: r.name, email: r.email, contact: r.phone }, theme: { color: "#0F2742" },
        handler: (x: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => void verify({ orderId: x.razorpay_order_id, paymentId: x.razorpay_payment_id, signature: x.razorpay_signature }),
        modal: { ondismiss: () => { setBusy(false); setNote({ text: "Payment was not completed. You can try again." }); } },
      });
      rzp.on("payment.failed", (e) => setNote({ text: e.error?.description ?? "The payment failed. You can try again.", bad: true }));
      rzp.open();
    } catch (e) { setNote({ text: e instanceof Error ? e.message : "Payment could not be started.", bad: true }); setBusy(false); }
  };
  const simulate = async () => {
    setBusy(true);
    const res = await fetch("/api/payments/mock", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderId: sandbox!.orderId }) });
    setSandbox(null);
    if (res.ok) await verify(await res.json()); else { setNote({ text: "The sandbox is not available.", bad: true }); setBusy(false); }
  };

  return (
    <div>
      {sandbox ? (
        <div role="group" aria-label="Payment sandbox" className="rounded-card border-2 border-dashed border-[#c79a2b] bg-[#fff8e6] p-5">
          <p className="font-bold text-navy">Test payment of {inr(sandbox.amountInr)}</p><p className="mt-1 text-sm">No real money moves. This stands in for the Razorpay window.</p>
          <div className="mt-4 flex flex-wrap gap-3"><Button disabled={busy} onClick={simulate}>Simulate success</Button><Button variant="outline" disabled={busy} onClick={() => { setSandbox(null); setNote({ text: "Payment was not completed. You can try again." }); }}>Simulate failure</Button></div>
        </div>
      ) : <div className="flex flex-wrap gap-3">{options.map((o, i) => <Button key={o.kind} size="lg" variant={i ? "outline" : "primary"} disabled={busy} onClick={() => pay(o.kind)}>{o.label} {inr(o.amount)}</Button>)}</div>}
      {note && <p role={note.bad ? "alert" : "status"} className={`mt-4 font-medium ${note.bad ? "text-[#b42318]" : "text-navy"}`}>{note.text}</p>}
    </div>
  );
}

export function HoldTimer({ until }: { until: string }) {
  const router = useRouter();
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => { const s = Math.max(0, Math.round((Date.parse(until) - Date.now()) / 1000)); setLeft(s); if (!s) { clearInterval(t); router.refresh(); } };
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [until, router]);
  if (left === null) return null;
  return <p className="font-semibold text-navy">{left ? <>Seats held for <span role="timer" className="tabular-nums">{Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}</span></> : "The hold on your seats has ended."}</p>;
}

export function TrackConfirmed({ reference, value }: { reference: string; value: number }) {
  const sent = useRef(false);
  useEffect(() => { if (!sent.current) { sent.current = true; track("booking_confirmed", { booking: reference, value, currency: "INR" }, reference); } }, [reference, value]);
  return null;
}

export function CancelRequest({ reference }: { reference: string }) {
  const router = useRouter();
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <details className="card p-5"><summary className="min-h-11 content-center font-bold text-navy">Request a cancellation</summary>
      <form className="mt-3 space-y-3" onSubmit={async (e) => { e.preventDefault(); setBusy(true); const r = await requestCancellation(reference, reason).catch(() => ({ ok: false, message: "Please try again." })); setNote(r.message); setBusy(false); if (r.ok) router.refresh(); }}>
        <Textarea label="Reason" required maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} hint="We will share the cancellation charges before anything is cancelled." />
        <Button type="submit" variant="danger" disabled={busy}>Send cancellation request</Button>{note && <p role="status">{note}</p>}
      </form></details>
  );
}

export function QuoteResponse({ reference, advance }: { reference: string; advance: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const answer = async (accept: boolean) => {
    setBusy(true);
    const r = await respondToQuotation(reference, accept).catch(() => ({ ok: false, message: "Please try again.", url: undefined }));
    setNote(r.message);
    if (r.url) router.push(r.url); else { setBusy(false); router.refresh(); }
  };
  return <div><div className="flex flex-wrap gap-3"><Button size="lg" disabled={busy} onClick={() => answer(true)}>Accept quotation</Button><Button size="lg" variant="outline" disabled={busy} onClick={() => answer(false)}>Ask for changes</Button></div><p className="mt-3 text-sm text-muted">Accepting does not charge you. The advance of {inr(advance)} is paid on the next page.</p>{note && <p role="status" className="mt-3 font-semibold">{note}</p>}</div>;
}
