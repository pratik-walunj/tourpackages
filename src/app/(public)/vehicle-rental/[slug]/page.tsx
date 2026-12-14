import type { Metadata } from "next";
import Link from "next/link";
import { SampleNotice } from "@/components/services/service-cards";
import { VehicleForm } from "@/components/services/service-forms";
import { Bullets, Facts } from "@/components/shared/blocks";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { Photo } from "@/components/shared/photo";
import { exampleAlt } from "@/config/example-photos";
import { tripTypes } from "@/features/services/pricing";
import { getVehicle } from "@/features/services/queries";
import { getUser } from "@/lib/auth/session";
import { buildMetadata, redirectOrNotFound } from "@/lib/seo/metadata";
import { getSettings } from "@/lib/settings";
import { inr } from "@/lib/utils";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const v = await getVehicle(slug);
  if (!v) return redirectOrNotFound(`/vehicle-rental/${slug}`);
  return buildMetadata({ title: `${v.name} Hire with Driver`, description: v.summary || `Hire a ${v.name} with a driver for up to ${v.seats} passengers.`, path: `/vehicle-rental/${slug}`, image: v.image, noindex: v.isDemo });
}

export default async function VehiclePage({ params }: Props) {
  const { slug } = await params;
  const [v, s, user] = await Promise.all([getVehicle(slug), getSettings(), getUser()]);
  if (!v) return redirectOrNotFound(`/vehicle-rental/${slug}`);
  const c = user?.customer;
  return (
    <div className="wrap pb-16 pt-5">
      <Breadcrumbs items={[{ label: "Vehicle hire", href: "/vehicle-rental" }, { label: v.name, href: `/vehicle-rental/${slug}` }]} />
      <h1 className="mt-3">{v.name}</h1>
      <p className="mt-1 text-lg text-muted">With driver, for up to {v.seats} passengers</p>
      {v.isDemo && <div className="mt-4"><SampleNotice what="rates" /></div>}
      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] items-start gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-12">
        <div className="space-y-8">
          {v.image && (
            <figure>
              <div className="relative aspect-[16/10] overflow-hidden rounded-card bg-line"><Photo src={v.image} alt={exampleAlt(v.image) ?? v.name} sizes="(min-width:1024px) 560px, 92vw" priority /></div>
              {exampleAlt(v.image) && <figcaption className="mt-2 text-sm text-muted">Example photo: {exampleAlt(v.image)}. Your vehicle may be a different colour or a similar model.</figcaption>}
            </figure>
          )}
          {v.summary && <p className="text-lg">{v.summary}</p>}
          <Facts items={[["Passengers", v.seats], ["Bags", v.bags || null], ["Outstation", v.perKmInr && `${inr(v.perKmInr)} per km`], ["Minimum a day", v.perKmInr && `${v.minKmPerDay} km`], ["Driver allowance", v.perKmInr && v.driverDayInr > 0 && `${inr(v.driverDayInr)} a day`], ["Local day", v.localDayInr && inr(v.localDayInr)], ["One-way transfer", v.transferInr && inr(v.transferInr)]]} />
          {v.features.length > 0 && <section><h2 className="text-2xl">About this vehicle</h2><Bullets className="mt-3" items={v.features} /></section>}
          <section><h2 className="text-2xl">Please note</h2><Bullets className="mt-3" items={["You may receive a similar model of the same size.", "Driving hours depend on the driver's rest time, and some hill roads close at night.", "Tolls, parking, state entry taxes and GST are extra."]} /></section>
        </div>
        <section className="card p-5 sm:p-7" aria-labelledby="book-title">
          <h2 id="book-title" className="mb-4 text-xl">Request this vehicle</h2>
          {tripTypes(v).length > 0
            ? <VehicleForm vehicleId={v.id} isDemo={v.isDemo} advancePercent={s.advancePercent} contact={{ name: c?.name ?? "", email: c?.email ?? "", phone: c?.phone ?? "" }}
                rate={{ seats: v.seats, perKmInr: v.perKmInr, minKmPerDay: v.minKmPerDay, driverDayInr: v.driverDayInr, localDayInr: v.localDayInr, transferInr: v.transferInr }} />
            : <p>This vehicle is priced on request. <Link href="/contact-us" className="link">Contact us</Link> with your route and dates.</p>}
        </section>
      </div>
    </div>
  );
}
