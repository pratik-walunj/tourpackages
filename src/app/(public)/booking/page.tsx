import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BookingWizard } from "@/components/booking/booking-wizard";
import { packageHref } from "@/components/packages/package-card";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { buttonVariants } from "@/components/ui/button";
import { canBookInstantly } from "@/features/bookings/rules";
import { expireHolds } from "@/features/bookings/service";
import { getPackage, seatsLeft } from "@/features/catalogue/queries";
import { getUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { paymentProvider } from "@/lib/payments";
import { buildMetadata } from "@/lib/seo/metadata";
import { getSettings } from "@/lib/settings";
import { duration } from "@/lib/utils";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
export const generateMetadata = (): Promise<Metadata> => buildMetadata({ title: "Book Your Tour", description: "Choose your date, travellers and hotels.", path: "/booking", noindex: true });

export default async function Booking({ searchParams }: Props) {
  const q = await searchParams;
  const slug = typeof q.package === "string" ? q.package : "";
  if (!slug) return (
    <div className="wrap pb-16 pt-5"><Breadcrumbs items={[{ label: "Booking", href: "/booking" }]} /><h1 className="mt-3">Choose a tour first</h1><p className="lede mt-2">Open a tour you like and select “Request to book”. To see a booking you already made, use the private link we gave you or sign in.</p>
      <div className="mt-6 flex flex-wrap gap-3"><Link href="/tour-packages" className={buttonVariants()}>Browse tour packages</Link><Link href="/account" className={buttonVariants({ variant: "outline" })}>Open my account</Link></div></div>
  );
  await expireHolds(); // show seats that have just been released
  const [p, s, user] = await Promise.all([getPackage(slug), getSettings(), getUser()]);
  if (!p) notFound();
  const customer = user?.customer;
  const saved = customer ? await db.traveller.findMany({ where: { customerId: customer.id }, orderBy: { createdAt: "asc" }, select: { fullName: true, age: true } }) : [];
  const provider = paymentProvider()?.name;
  return (
    <div className="wrap pb-16 pt-5">
      <Breadcrumbs items={[{ label: p.title, href: packageHref(p) }, { label: "Booking", href: "/booking" }]} />
      <h1 className="mb-1 mt-3">{p.bookingMode === "INSTANT" ? "Book your seats" : "Request to book"}</h1>
      <p className="mb-8 text-lg text-muted">{p.title}, {duration(p.nights)}</p>
      {p.pricing.length ? (
        <BookingWizard departureId={typeof q.departure === "string" ? q.departure : undefined} taxPercent={s.taxPercent} advancePercent={s.advancePercent} saved={saved.map((t) => ({ fullName: t.fullName, age: String(t.age) }))}
          contact={{ name: customer?.name ?? "", email: customer?.email ?? "", phone: customer?.phone ?? "" }}
          pkg={{
            id: p.id, slug: p.slug, title: p.title, isDemo: p.isDemo, fixedDeparture: p.fixedDeparture, instant: p.pricing.some((r) => canBookInstantly(p, r, provider)),
            pricing: p.pricing.map(({ hotelCategory, twinInr, tripleInr, singleInr, childWithBedInr, childNoBedInr }) => ({ hotelCategory, twinInr, tripleInr, singleInr, childWithBedInr, childNoBedInr })),
            departures: p.departures.map((d) => ({ id: d.id, startDate: d.startDate.toISOString(), seats: seatsLeft(d.availability), isDemo: d.isDemo })),
            addOns: p.addOns.map(({ id, name, description, priceInr, perPerson }) => ({ id, name, description, priceInr, perPerson })),
          }} />
      ) : <p>This tour is priced on request. <Link href="/contact-us" className="link">Contact us</Link> for a quotation.</p>}
    </div>
  );
}
