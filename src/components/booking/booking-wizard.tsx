"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { PriceTable } from "@/components/booking/price-table";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/field";
import { HOTEL_CATEGORIES } from "@/config/site";
import { checkCoupon, createBooking } from "@/features/bookings/actions";
import { ADULT_AGE, calculatePrice, CHILD_AGE, type Rates } from "@/features/bookings/pricing";
import { track } from "@/lib/analytics";
import { readAttribution } from "@/lib/analytics/attribution";
import { cn, formatDay, inr } from "@/lib/utils";
import { bookingInput, type BookingInput } from "@/lib/validation/booking";

type Category = keyof typeof HOTEL_CATEGORIES;
export type WizardPackage = {
  id: string; slug: string; title: string; isDemo: boolean; fixedDeparture: boolean; instant: boolean;
  pricing: (Rates & { hotelCategory: Category })[];
  departures: { id: string; startDate: string; seats: number; isDemo: boolean }[];
  addOns: { id: string; name: string; description: string; priceInr: number; perPerson: boolean }[];
};
type Person = { fullName: string; age: string };
type Coupon = { code: string; percentOff: number | null; amountOffInr: number | null; minTotalInr: number };
const STEPS = ["Date and travellers", "Traveller details", "Review and confirm"];
const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());

function Stepper({ label, hint, value, min, max, onChange }: { label: string; hint?: string; value: number; min: number; max: number; onChange: (n: number) => void }) {
  const b = "grid size-11 place-items-center rounded-control border border-navy/30 bg-white text-xl font-bold text-navy hover:border-navy disabled:opacity-40";
  return (
    <div role="group" aria-label={label} className="flex items-center justify-between gap-4 border-b border-line py-3">
      <div><p className="font-bold text-navy">{label}</p>{hint && <p className="text-sm text-muted">{hint}</p>}</div>
      <div className="flex items-center gap-3"><button type="button" aria-label={`Remove one: ${label}`} className={b} disabled={value <= min} onClick={() => onChange(value - 1)}>−</button><output aria-live="polite" className="w-7 text-center text-lg font-bold">{value}</output><button type="button" aria-label={`Add one: ${label}`} className={b} disabled={value >= max} onClick={() => onChange(value + 1)}>+</button></div>
    </div>
  );
}


export function BookingWizard({ pkg, departureId, contact, taxPercent, advancePercent, saved }: { pkg: WizardPackage; departureId?: string; contact: { name: string; email: string; phone: string }; taxPercent: number; advancePercent: number; saved: Person[] }) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [departure, setDeparture] = useState(pkg.departures.some((d) => d.id === departureId && d.seats) ? departureId! : "");
  const [date, setDate] = useState("");
  const [n, setN] = useState({ adults: 2, children: 0, infants: 0, rooms: 1 });
  const [category, setCategory] = useState<Category>(pkg.pricing[0].hotelCategory);
  const [childBeds, setChildBeds] = useState(true);
  const [addOns, setAddOns] = useState<string[]>([]);
  const [people, setPeople] = useState<Person[]>([]);
  const [who, setWho] = useState(contact);
  const [request, setRequest] = useState("");
  const [code, setCode] = useState("");
  const [coupon, setCoupon] = useState<Coupon | null>(null);
  const [couponNote, setCouponNote] = useState("");
  const [accept, setAccept] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState("");
  const [busy, setBusy] = useState(false);
  const top = useRef<HTMLHeadingElement>(null);

  const started = useRef(false);
  useEffect(() => { if (!started.current) { started.current = true; track("booking_started", { package: pkg.slug }); } }, [pkg.slug]);

  const total = n.adults + n.children + n.infants;
  const dep = pkg.departures.find((d) => d.id === departure);
  const instant = pkg.instant && !!dep;
  const rates = pkg.pricing.find((r) => r.hotelCategory === category)!;
  const price = useMemo(() => {
    try { return calculatePrice({ rates, ...n, childBeds, addOns: pkg.addOns.filter((a) => addOns.includes(a.id)), coupon, taxPercent, advancePercent }); } catch { return null; }
  }, [rates, n, childBeds, addOns, coupon, pkg.addOns, taxPercent, advancePercent]);

  const set = (k: keyof typeof n, v: number) => setN((o) => {
    const next = { ...o, [k]: v };
    if (k === "adults") next.rooms = Math.min(Math.max(next.rooms, Math.ceil(v / 3)), v);
    return next;
  });
  const go = (s: number) => { setFailure(""); setErrors({}); setStep(s); setTimeout(() => { top.current?.focus(); top.current?.scrollIntoView({ block: "start" }); }, 0); };

  const firstStep = () => {
    if (pkg.fixedDeparture && !dep) return setErrors({ date: "Choose a departure date" });
    if (!pkg.fixedDeparture && (!date || date < today())) return setErrors({ date: "Choose a date from today onwards" });
    if (dep && total > dep.seats) return setErrors({ date: `Only ${dep.seats} seats are open on this date. Choose another date or fewer travellers.` });
    setPeople((old) => Array.from({ length: total }, (_, i) => old[i] ?? saved[i] ?? { fullName: i === 0 ? who.name : "", age: "" }));
    go(1);
  };

  const input = (): BookingInput => ({
    packageId: pkg.id, departureId: dep?.id, travelDate: dep ? undefined : date, ...n, childBeds, hotelCategory: category, addOnIds: addOns, coupon: coupon?.code,
    ...who, travellers: people as unknown as BookingInput["travellers"], specialRequest: request, acceptPolicies: accept as true, attribution: readAttribution(),
  });
  const check = (includePolicies: boolean) => {
    const r = bookingInput.safeParse(includePolicies ? input() : { ...input(), acceptPolicies: true });
    if (r.success) return true;
    const list = Object.fromEntries(r.error.issues.map((i) => [i.path.join("."), i.message]));
    setErrors(list);
    // Move focus to the first field that needs attention.
    setTimeout(() => document.querySelector<HTMLElement>('#wizard [aria-invalid="true"]')?.focus(), 0);
    return false;
  };
  const submit = async () => {
    setFailure("");
    if (!check(true)) return;
    setBusy(true);
    try {
      const r = await createBooking(input());
      if (r.ok) return router.push(r.url);
      setErrors(r.fields ?? {}); setFailure(r.message);
    } catch { setFailure("We could not reach the server. Check your connection and try again. Nothing has been charged."); }
    setBusy(false);
  };
  const applyCoupon = async () => {
    setCouponNote("");
    const r = await checkCoupon(code);
    if (!r.ok) { setCoupon(null); return setCouponNote(r.message); }
    setCoupon(r.coupon);
    setCouponNote(price && price.subtotalInr < r.coupon.minTotalInr ? `This coupon needs a minimum order of ${inr(r.coupon.minTotalInr)}.` : "Coupon applied.");
  };
  const kind = (i: number) => (i < n.adults ? `Adult ${i + 1}` : i < n.adults + n.children ? `Child ${i - n.adults + 1}` : `Under 5, ${i - n.adults - n.children + 1}`);
  const ageHint = (i: number) => (i < n.adults ? `${ADULT_AGE} or over` : i < n.adults + n.children ? `${CHILD_AGE} to ${ADULT_AGE - 1}` : `0 to ${CHILD_AGE - 1}`);

  return (
    <div id="wizard" className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_21.5rem] lg:gap-12">
      <div>
        <ol className="mb-8 flex flex-wrap gap-x-8 gap-y-2">{STEPS.map((s, i) => <li key={s} aria-current={i === step ? "step" : undefined} className={cn("flex items-center gap-2 text-[0.9375rem]", i === step ? "font-extrabold text-navy" : "text-muted")}><span className={cn("grid size-7 place-items-center rounded-full text-sm font-bold", i <= step ? "bg-navy text-white" : "bg-line text-navy")}>{i + 1}</span>{s}</li>)}</ol>
        <h2 ref={top} tabIndex={-1} className="scroll-mt-32 outline-none">{STEPS[step]}</h2>

        {step === 0 && <div className="mt-5 space-y-8">
          {pkg.fixedDeparture ? (
            <fieldset aria-describedby={errors.date ? "date-error" : undefined}>
              <legend className="font-bold text-navy">Departure date</legend>
              {pkg.departures.length ? <div className="mt-3 grid gap-3 sm:grid-cols-2">{pkg.departures.map((d) => (
                <label key={d.id} className={cn("card flex cursor-pointer items-center gap-3 p-4 has-[:checked]:border-navy has-[:checked]:ring-1 has-[:checked]:ring-navy", !d.seats && "opacity-60")}>
                  <input type="radio" name="departure" value={d.id} checked={departure === d.id} disabled={!d.seats} onChange={() => { setDeparture(d.id); setErrors({}); }} className="size-5 accent-navy" />
                  <span><span className="block font-bold text-navy">{formatDay(d.startDate)}</span><span className="text-sm text-muted">{d.seats ? `${d.seats} seats open` : "Fully booked"}{d.isDemo && " · Sample date"}</span></span>
                </label>))}</div> : <p className="mt-2">No dates are open. Please <Link href="/contact-us" className="link">contact us</Link>.</p>}
              {errors.date && <p id="date-error" role="alert" className="mt-2 font-medium text-[#b42318]">{errors.date}</p>}
            </fieldset>
          ) : <Input label="Start date" type="date" min={today()} value={date} onChange={(e) => { setDate(e.target.value); setErrors({}); }} error={errors.date} hint="We check hotels for this date before confirming." className="max-w-xs" />}
          <div className="max-w-lg">
            <Stepper label="Adults" hint="12 years and over" value={n.adults} min={1} max={30} onChange={(v) => set("adults", v)} />
            <Stepper label="Children" hint="5 to 11 years" value={n.children} min={0} max={15} onChange={(v) => set("children", v)} />
            <Stepper label="Under 5" hint="Sharing the parents' bed" value={n.infants} min={0} max={10} onChange={(v) => set("infants", v)} />
            <Stepper label="Rooms" hint="One to three adults in each" value={n.rooms} min={Math.ceil(n.adults / 3)} max={n.adults} onChange={(v) => set("rooms", v)} />
            {n.children > 0 && <label className="mt-3 flex min-h-11 items-center gap-3"><input type="checkbox" checked={childBeds} onChange={(e) => setChildBeds(e.target.checked)} className="size-5 accent-navy" />Add an extra bed for each child aged 5 to 11</label>}
          </div>
          <Select label="Hotel category" value={category} onChange={(e) => setCategory(e.target.value as Category)} className="max-w-xs">{pkg.pricing.map((r) => <option key={r.hotelCategory} value={r.hotelCategory}>{HOTEL_CATEGORIES[r.hotelCategory]} ({inr(r.twinInr)} per adult)</option>)}</Select>
          {pkg.addOns.length > 0 && <fieldset><legend className="font-bold text-navy">Optional extras</legend><div className="mt-2 max-w-lg divide-y divide-line">{pkg.addOns.map((a) => <label key={a.id} className="flex min-h-14 cursor-pointer items-center gap-3 py-2"><input type="checkbox" checked={addOns.includes(a.id)} onChange={(e) => setAddOns((o) => (e.target.checked ? [...o, a.id] : o.filter((x) => x !== a.id)))} className="size-5 accent-navy" /><span className="flex-1"><span className="block font-semibold">{a.name}</span><span className="text-sm text-muted">{a.description}</span></span><span className="text-right text-sm"><span className="block font-bold text-navy">{inr(a.priceInr)}</span>{a.perPerson ? "per person" : "per booking"}</span></label>)}</div></fieldset>}
          <Button size="lg" onClick={firstStep}>Continue</Button>
        </div>}

        {step === 1 && <form className="mt-5 space-y-8" noValidate onSubmit={(e) => { e.preventDefault(); setErrors({}); if (check(false)) go(2); }}>
          <fieldset><legend className="font-bold text-navy">Contact person</legend><div className="mt-3 grid gap-4 sm:grid-cols-2">
            <Input label="Full name" autoComplete="name" value={who.name} onChange={(e) => setWho({ ...who, name: e.target.value })} error={errors.name} />
            <Input label="Mobile number" type="tel" autoComplete="tel" placeholder="98765 43210" value={who.phone} onChange={(e) => setWho({ ...who, phone: e.target.value })} error={errors.phone} />
            <Input label="Email" type="email" autoComplete="email" value={who.email} onChange={(e) => setWho({ ...who, email: e.target.value })} error={errors.email} /></div></fieldset>
          <fieldset><legend className="font-bold text-navy">Travellers</legend><p className="text-sm text-muted">Enter names as they appear on photo identity. We do not ask for identity numbers here.</p>
            <div className="mt-3 space-y-4">{people.map((p, i) => <div key={i} className="grid grid-cols-[1fr_7rem] gap-3">
              <Input label={`${kind(i)} name`} value={p.fullName} onChange={(e) => setPeople((o) => o.map((x, k) => (k === i ? { ...x, fullName: e.target.value } : x)))} error={errors[`travellers.${i}.fullName`]} />
              <Input label="Age" type="number" inputMode="numeric" min={0} max={110} value={p.age} placeholder={ageHint(i)} aria-label={`${kind(i)} age, ${ageHint(i)}`} onChange={(e) => setPeople((o) => o.map((x, k) => (k === i ? { ...x, age: e.target.value } : x)))} error={errors[`travellers.${i}.age`]} /></div>)}</div>
            {errors.travellers && <p role="alert" className="mt-3 font-medium text-[#b42318]">{errors.travellers}</p>}</fieldset>
          <Textarea label="Special requests" optional hint="Diet, mobility needs, occasion or arrival time" value={request} onChange={(e) => setRequest(e.target.value)} maxLength={1000} error={errors.specialRequest} />
          <div className="flex gap-3"><Button variant="outline" size="lg" onClick={() => go(0)}>Back</Button><Button type="submit" size="lg">Review booking</Button></div>
        </form>}

        {step === 2 && <div className="mt-5 space-y-7">
          <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2">{[["Tour", pkg.title], ["Start date", formatDay(dep?.startDate ?? date)], ["Travellers", people.map((p) => `${p.fullName} (${p.age})`).join(", ")], ["Rooms and hotels", `${n.rooms} ${n.rooms === 1 ? "room" : "rooms"}, ${HOTEL_CATEGORIES[category]}`], ["Contact", `${who.name}, ${who.phone}, ${who.email}`], ...(request ? [["Special requests", request]] : [])].map(([k, v]) => <div key={k} className="border-t border-line pt-2"><dt className="text-sm text-muted">{k}</dt><dd className="break-words font-semibold text-navy">{v}</dd></div>)}</dl>
          <div className="flex max-w-md items-end gap-2"><Input label="Coupon code" optional value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} className="flex-1" /><Button variant="outline" disabled={!code} onClick={applyCoupon}>Apply</Button></div>
          {couponNote && <p role="status" className="!mt-2 text-sm font-medium">{couponNote}</p>}
          <div className="rounded-card bg-teal-tint p-5"><h3>{instant ? "What happens when you continue" : "This is a request, not a confirmed booking"}</h3><p className="mt-1">{instant ? `We hold ${total} ${total === 1 ? "seat" : "seats"} while you pay. The booking is confirmed only when our server has verified the payment.` : "We check hotels and transport for your dates, then send a quotation. You pay only if you accept it. The final price may differ from this estimate."}</p></div>
          <div><label className="flex cursor-pointer items-start gap-3"><input type="checkbox" checked={accept} aria-invalid={!!errors.acceptPolicies} onChange={(e) => { setAccept(e.target.checked); setErrors({}); }} className="mt-1 size-5 shrink-0 accent-navy" /><span>I have read and accept the <Link href="/booking-policy" target="_blank" className="link">booking policy</Link>, <Link href="/cancellation-and-refund-policy" target="_blank" className="link">cancellation and refund policy</Link> and <Link href="/terms-and-conditions" target="_blank" className="link">terms and conditions</Link>.</span></label>{errors.acceptPolicies && <p role="alert" className="mt-1 font-medium text-[#b42318]">{errors.acceptPolicies}</p>}</div>
          {failure && <p role="alert" className="rounded-control bg-[#fef3f2] p-3 font-medium text-[#b42318]">{failure}</p>}
          <div className="flex flex-wrap gap-3"><Button variant="outline" size="lg" disabled={busy} onClick={() => go(1)}>Back</Button><Button size="lg" disabled={busy} onClick={submit}>{busy ? "Please wait…" : instant ? "Hold seats and go to payment" : "Send booking request"}</Button></div>
        </div>}
      </div>
      <aside><div className="card p-5 lg:sticky lg:top-32"><h2 className="text-lg">Price summary</h2>{pkg.isDemo && <p className="mt-1 text-sm text-[#5c3d00]">Sample prices. This is not a real offer.</p>}
        <div className="mt-3">{price ? <><PriceTable price={price} taxPercent={taxPercent} estimate={!instant} /><p className="mt-3 text-sm text-muted">{instant ? `Advance to confirm: ${inr(price.advanceInr)} (${advancePercent}%). You can also pay in full.` : "No payment is needed now."}</p></> : <p>Choose travellers and rooms to see the price.</p>}</div></div></aside>
    </div>
  );
}
