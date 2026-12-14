"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useForm, type DefaultValues, type Path, type Resolver } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/field";
import { submitEnquiry } from "@/features/enquiries/actions";
import { track } from "@/lib/analytics";
import { readAttribution } from "@/lib/analytics/attribution";
import { callbackEnquiry, contactEnquiry, customTrip, quickEnquiry, type EnquiryInput } from "@/lib/validation/enquiry";

type Type = EnquiryInput["type"];
type Values = { type: Type; name: string; phone: string; email?: string; destination: string; travelDate?: string; returnDate?: string; departureCity?: string; travellers?: number | string; children?: number | string; budget?: string; hotelPreference?: string; transport?: string; message?: string; website?: string };
const schemas = { QUICK: quickEnquiry, PACKAGE: quickEnquiry, QUOTE: quickEnquiry, CALLBACK: callbackEnquiry, CONTACT: contactEnquiry, CUSTOM_TRIP: customTrip };
const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());

export function EnquiryForm({ type, destination = "", packageId, cities = [], defaults, submitLabel }: { type: Type; destination?: string; packageId?: string; cities?: string[]; defaults?: Partial<Values>; submitLabel?: string }) {
  const [startedAt] = useState(() => Date.now());
  const [done, setDone] = useState<{ reference: string; repeated: boolean } | null>(null);
  const [failure, setFailure] = useState("");
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<Values>({
    resolver: zodResolver(schemas[type] as never) as unknown as Resolver<Values>,
    defaultValues: { type, destination, travellers: 2, children: 0, name: "", phone: "", ...defaults } as DefaultValues<Values>,
  });

  const submit = handleSubmit(async (values) => {
    setFailure("");
    try {
      const r = await submitEnquiry({ ...values, type, packageId, startedAt, attribution: readAttribution() } as EnquiryInput);
      if (r.ok) {
        setDone(r);
        track("enquiry_submitted", { type, destination: values.destination }, r.reference);
        return;
      }
      for (const [k, message] of Object.entries(r.fields ?? {})) setError(k as Path<Values>, { message });
      setFailure(r.message);
    } catch { setFailure("We could not send your request. Check your connection and try again."); }
  });

  if (done) return (
    <div role="status" className="rounded-card bg-teal-tint p-6">
      <CheckCircle2 className="size-8 text-teal" aria-hidden />
      <p className="mt-3 text-lg font-bold text-navy">{done.repeated ? "We have updated your earlier request" : "Your request has been received"}</p>
      <p className="mt-1">Your reference is <strong>{done.reference}</strong>. Please keep it for any follow-up. A travel planner will contact you on the number you gave.</p>
    </div>
  );

  const f = (name: Path<Values>) => ({ ...register(name), error: errors[name]?.message as string | undefined });
  const custom = type === "CUSTOM_TRIP";
  const trip = custom || type === "QUICK" || type === "PACKAGE" || type === "QUOTE";
  return (
    <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
      <Input label="Full name" autoComplete="name" {...f("name")} />
      <Input label="Mobile number" type="tel" inputMode="tel" autoComplete="tel" placeholder="98765 43210" {...f("phone")} />
      {(custom || type === "CONTACT") && <Input label="Email" optional type="email" autoComplete="email" {...f("email")} />}
      {custom && <><Input label="Departure city" optional list="departure-cities" {...f("departureCity")} /><datalist id="departure-cities">{cities.map((c) => <option key={c} value={c} />)}</datalist></>}
      {type === "CONTACT"
        ? <Input label="Subject" optional {...f("destination")} />
        : <Input label="Destination" optional={type === "CALLBACK"} className={custom ? "sm:col-span-2" : type === "CALLBACK" ? "sm:col-span-2" : undefined} readOnly={type === "PACKAGE" && !!destination} {...f("destination")} />}
      {trip && <Input label={custom ? "Start date" : "Travel date"} type="date" min={today()} {...f("travelDate")} />}
      {custom && <Input label="Return date" optional type="date" min={today()} {...f("returnDate")} />}
      {trip && <Input label={custom ? "Adults" : "Number of travellers"} type="number" min={1} max={60} inputMode="numeric" {...f("travellers")} />}
      {custom && <>
        <Input label="Children" type="number" min={0} max={30} inputMode="numeric" {...f("children")} />
        <Select label="Budget per person" optional {...f("budget")}><option value="">Not sure yet</option>{["Up to ₹15,000", "₹15,000 to ₹25,000", "₹25,000 to ₹40,000", "₹40,000 to ₹75,000", "Above ₹75,000"].map((b) => <option key={b}>{b}</option>)}</Select>
        <Select label="Hotel preference" optional {...f("hotelPreference")}><option value="">No preference</option>{["Budget", "Standard (3 star)", "Deluxe (4 star)", "Premium", "Luxury (5 star)"].map((b) => <option key={b}>{b}</option>)}</Select>
        <Select label="Transport" optional {...f("transport")}><option value="">No preference</option>{["Private car", "Flight and private car", "Train and private car", "Coach or Tempo Traveller", "I will arrange my own"].map((b) => <option key={b}>{b}</option>)}</Select>
      </>}
      {(custom || type === "CONTACT" || type === "CALLBACK") && <Textarea className="sm:col-span-2" label={custom ? "Special requirements" : type === "CALLBACK" ? "Best time to call, or your question" : "Message"} optional={type !== "CONTACT"} hint={custom ? "Occasion, diet, mobility needs, places you must see" : undefined} {...f("message")} />}
      <div aria-hidden className="absolute -left-[9999px]"><label>Website<input tabIndex={-1} autoComplete="off" {...register("website")} /></label></div>
      <div className="sm:col-span-2">
        {failure && <p role="alert" className="mb-3 rounded-control bg-[#fef3f2] px-3 py-2 text-sm font-medium text-[#b42318]">{failure}</p>}
        <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>{isSubmitting ? "Sending…" : (submitLabel ?? (type === "CALLBACK" ? "Request a callback" : type === "CONTACT" ? "Send message" : "Send my request"))}</Button>
        <p className="mt-2 text-sm text-muted">By sending this you agree to be contacted about your trip. See our <Link href="/privacy-policy" className="link">privacy policy</Link>.</p>
      </div>
    </form>
  );
}
