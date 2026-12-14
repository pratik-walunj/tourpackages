"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { PriceTable } from "@/components/booking/price-table";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/field";
import { requestHotel, requestVehicle, type ServiceResult } from "@/features/services/actions";
import { daysBetween, hotelEstimate, TRIP_TYPES, tripTypes, vehicleEstimate, type Estimate, type RoomRate, type TripType, type VehicleRate } from "@/features/services/pricing";
import { track } from "@/lib/analytics";
import { readAttribution } from "@/lib/analytics/attribution";
import { inr } from "@/lib/utils";
import type { HotelBookingInput, VehicleBookingInput } from "@/lib/validation/services";

export type ContactDefaults = { name: string; email: string; phone: string };
type Quote = { price: Estimate | null; note: string };
const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
const after = (day: string) => new Date(Date.parse(day) + 86_400_000).toISOString().slice(0, 10);
const attempt = (fn: () => Estimate): Quote => { try { return { price: fn(), note: "" }; } catch (e) { return { price: null, note: (e as Error).message }; } };

function useRequest(kind: "hotel" | "vehicle", send: (values: Record<string, string>) => Promise<ServiceResult>) {
  const router = useRouter();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState("");
  const [pending, start] = useTransition();
  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const values = Object.fromEntries(new FormData(form)) as Record<string, string>;
    start(async () => {
      const r = await send(values).catch((): ServiceResult => ({ ok: false, message: "We could not send your request. Check your connection and try again." }));
      if (r.ok) { track("booking_started", { type: kind }, r.reference); return router.push(r.url); }
      setErrors(r.fields ?? {}); setFailure(r.message);
      setTimeout(() => form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(), 0);
    });
  };
  return { errors, failure, pending, onSubmit };
}

function Finish({ contact, errors, failure, pending, quote, isDemo, excludes }: { contact: ContactDefaults; errors: Record<string, string>; failure: string; pending: boolean; quote: Quote; isDemo: boolean; excludes: string }) {
  return (
    <>
      <h3 className="mt-2 sm:col-span-2">Your details</h3>
      <Input name="name" label="Full name" autoComplete="name" defaultValue={contact.name} error={errors.name} className="sm:col-span-2" />
      <Input name="phone" label="Mobile number" type="tel" autoComplete="tel" placeholder="98765 43210" defaultValue={contact.phone} error={errors.phone} />
      <Input name="email" label="Email" type="email" autoComplete="email" defaultValue={contact.email} error={errors.email} />
      <Textarea name="specialRequest" label="Special requests" optional rows={2} error={errors.specialRequest} className="sm:col-span-2" />
      <div aria-hidden className="absolute -left-[9999px]"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
      <div className="rounded-control bg-canvas p-4 sm:col-span-2" aria-live="polite">
        {quote.price
          ? <><PriceTable price={{ lines: quote.price.lines, discountInr: 0, taxInr: 0, totalInr: quote.price.totalInr }} estimate /><p className="mt-2 text-sm text-muted">{isDemo && <strong className="text-[#5c3d00]">Sample rates. </strong>}{excludes}</p></>
          : <p className="text-muted">{quote.note}</p>}
      </div>
      <div className="sm:col-span-2">
        <label className="flex cursor-pointer items-start gap-3">
          <input type="checkbox" name="acceptPolicies" aria-invalid={!!errors.acceptPolicies} aria-describedby={errors.acceptPolicies ? "policies-error" : undefined} className="mt-1 size-5 shrink-0 accent-navy" />
          <span>I accept the <Link href="/booking-policy" target="_blank" className="link">booking policy</Link>, <Link href="/cancellation-and-refund-policy" target="_blank" className="link">cancellation policy</Link> and <Link href="/privacy-policy" target="_blank" className="link">privacy policy</Link>.</span>
        </label>
        {errors.acceptPolicies && <p id="policies-error" role="alert" className="mt-1 text-sm font-medium text-[#b42318]">{errors.acceptPolicies}</p>}
        {failure && <p role="alert" className="mt-3 rounded-control bg-[#fef3f2] px-3 py-2 text-sm font-medium text-[#b42318]">{failure}</p>}
        <Button type="submit" size="lg" className="mt-4 w-full" disabled={pending}>{pending ? "Sending…" : "Request to book"}</Button>
        <p className="mt-2 text-sm text-muted">Nothing to pay now. We check availability first, then send you a quotation.</p>
      </div>
    </>
  );
}

export type RoomOption = RoomRate & { id: string; meals: string };
export function HotelForm({ hotelId, isDemo, rooms: list, contact, advancePercent, defaults }: { hotelId: string; isDemo: boolean; rooms: RoomOption[]; contact: ContactDefaults; advancePercent: number; defaults: { checkIn: string; checkOut: string; adults: number } }) {
  const [v, setV] = useState({ roomId: list[0].id, checkIn: defaults.checkIn, checkOut: defaults.checkOut, rooms: String(Math.ceil(defaults.adults / (list[0].guests + list[0].maxExtra))), adults: String(defaults.adults), children: "0" });
  const set = (k: keyof typeof v) => (e: { target: { value: string } }) => {
    const value = e.target.value;
    setV((x) => ({ ...x, [k]: value, ...(k === "checkIn" && value && x.checkOut <= value ? { checkOut: after(value) } : {}) }));
  };
  const room = list.find((r) => r.id === v.roomId) ?? list[0];
  const nights = daysBetween(v.checkIn, v.checkOut);
  const quote = nights > 0
    ? attempt(() => hotelEstimate({ room, rooms: Number(v.rooms) || 1, guests: Number(v.adults) + Number(v.children), nights, advancePercent }))
    : { price: null, note: "Choose your dates to see an estimate." };
  const f = useRequest("hotel", (x) => requestHotel({ ...x, hotelId, acceptPolicies: x.acceptPolicies === "on", attribution: readAttribution() } as unknown as HotelBookingInput));
  return (
    <form onSubmit={f.onSubmit} noValidate className="grid gap-4 sm:grid-cols-2">
      <Select name="roomId" label="Room" className="sm:col-span-2" value={v.roomId} onChange={set("roomId")} error={f.errors.roomId}>{list.map((r) => <option key={r.id} value={r.id}>{r.name}, {inr(r.nightInr)} a night</option>)}</Select>
      <Input name="checkIn" label="Check-in" type="date" min={today()} value={v.checkIn} onChange={set("checkIn")} error={f.errors.checkIn} />
      <Input name="checkOut" label="Check-out" type="date" min={v.checkIn ? after(v.checkIn) : today()} value={v.checkOut} onChange={set("checkOut")} error={f.errors.checkOut} />
      <div className="grid grid-cols-3 gap-3 sm:col-span-2">
        <Input name="rooms" label="Rooms" type="number" inputMode="numeric" min={1} max={20} value={v.rooms} onChange={set("rooms")} error={f.errors.rooms} />
        <Input name="adults" label="Adults" type="number" inputMode="numeric" min={1} max={60} value={v.adults} onChange={set("adults")} error={f.errors.adults} />
        <Input name="children" label="Children" type="number" inputMode="numeric" min={0} max={30} value={v.children} onChange={set("children")} error={f.errors.children} />
      </div>
      <Finish contact={contact} errors={f.errors} failure={f.failure} pending={f.pending} quote={quote} isDemo={isDemo} excludes="GST is extra and is shown in your quotation." />
    </form>
  );
}

export function VehicleForm({ vehicleId, isDemo, rate, contact, advancePercent }: { vehicleId: string; isDemo: boolean; rate: VehicleRate; contact: ContactDefaults; advancePercent: number }) {
  const types = tripTypes(rate);
  const [v, setV] = useState({ trip: types[0] as TripType, startDate: "", endDate: "", km: "", vehicles: "1" });
  const set = (k: keyof typeof v) => (e: { target: { value: string } }) => {
    const value = e.target.value;
    setV((x) => ({ ...x, [k]: value, ...(k === "startDate" && value && x.endDate < value ? { endDate: value } : {}) }));
  };
  const single = v.trip === "TRANSFER";
  const days = single ? 1 : daysBetween(v.startDate, v.endDate) + 1;
  const quote: Quote = !v.startDate ? { price: null, note: "Choose your dates to see an estimate." }
    : v.trip === "OUTSTATION" && !(Number(v.km) > 0) ? { price: null, note: "Enter the approximate distance to see an estimate." }
    : attempt(() => vehicleEstimate({ vehicle: rate, trip: v.trip, days, km: Number(v.km) || 0, vehicles: Number(v.vehicles) || 1, advancePercent }));
  const f = useRequest("vehicle", (x) => requestVehicle({ ...x, vehicleId, endDate: x.endDate ?? x.startDate, km: x.km ?? 0, acceptPolicies: x.acceptPolicies === "on", attribution: readAttribution() } as unknown as VehicleBookingInput));
  return (
    <form onSubmit={f.onSubmit} noValidate className="grid gap-4 sm:grid-cols-2">
      <Select name="trip" label="Type of trip" className="sm:col-span-2" value={v.trip} onChange={set("trip")} error={f.errors.trip}>{types.map((t) => <option key={t} value={t}>{TRIP_TYPES[t]}</option>)}</Select>
      <Input name="pickup" label="Pick-up place" placeholder="Area, hotel or airport" error={f.errors.pickup} />
      <Input name="drop" label={single ? "Drop place" : "Where are you going?"} placeholder={single ? "Area, hotel or airport" : "Places to visit"} error={f.errors.drop} />
      <Input name="startDate" label={single ? "Date" : "First day"} type="date" min={today()} value={v.startDate} onChange={set("startDate")} error={f.errors.startDate} />
      {!single && <Input name="endDate" label="Last day" type="date" min={v.startDate || today()} value={v.endDate} onChange={set("endDate")} error={f.errors.endDate} />}
      <Input name="pickupTime" label="Pick-up time" type="time" defaultValue="09:00" error={f.errors.pickupTime} />
      {v.trip === "OUTSTATION" && <Input name="km" label="Total distance in km" type="number" inputMode="numeric" min={1} max={10_000} value={v.km} onChange={set("km")} hint="There and back. A rough figure is fine" error={f.errors.km} />}
      <Input name="passengers" label="Passengers" type="number" inputMode="numeric" min={1} max={200} defaultValue={2} error={f.errors.passengers} />
      <Input name="vehicles" label="Number of vehicles" type="number" inputMode="numeric" min={1} max={10} value={v.vehicles} onChange={set("vehicles")} error={f.errors.vehicles} />
      <Finish contact={contact} errors={f.errors} failure={f.failure} pending={f.pending} quote={quote} isDemo={isDemo} excludes="Tolls, parking, state entry taxes and GST are extra. Extra hours or kilometres are charged on actual use." />
    </form>
  );
}
