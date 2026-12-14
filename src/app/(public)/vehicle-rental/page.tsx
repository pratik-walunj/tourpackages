import type { Metadata } from "next";
import { SampleNotice, VehicleCard } from "@/components/services/service-cards";
import { Bullets, EnquiryBand } from "@/components/shared/blocks";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { getVehicles } from "@/features/services/queries";
import { buildMetadata } from "@/lib/seo/metadata";
import { inr } from "@/lib/utils";

export const revalidate = 3600;
const PATH = "/vehicle-rental";

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata({ title: "Vehicle Hire with Driver in India", description: "Hire a car, SUV, Tempo Traveller or mini coach with a driver for a yatra, an outstation trip, local sightseeing or an airport transfer.", path: PATH, noindex: (await getVehicles()).every((v) => v.isDemo) });
}

export default async function Vehicles() {
  const list = await getVehicles();
  const cell = (n: number | null) => (n ? inr(n) : "Not offered");
  return (
    <>
      <div className="wrap pb-14 pt-5">
        <Breadcrumbs items={[{ label: "Vehicle hire", href: PATH }]} />
        <h1 className="mt-3">Book a vehicle with a driver</h1>
        <p className="lede mt-2">For a yatra, an outstation trip, local sightseeing or an airport transfer. Send your route and dates, and we will check that a vehicle is free before you pay anything.</p>
        {list.some((v) => v.isDemo) && <div className="mt-6"><SampleNotice what="rates" /></div>}
        {list.length ? (
          <>
            <div className="mt-7 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">{list.map((v) => <VehicleCard key={v.id} v={v} heading="h2" />)}</div>
            <section className="mt-12"><h2>Compare rates</h2>
              <div className="table-scroll mt-4" tabIndex={0} role="region" aria-label="Vehicle rates"><table>
                <thead><tr><th scope="col">Vehicle</th><th scope="col">Outstation, per km</th><th scope="col">Minimum a day</th><th scope="col">Driver allowance a day</th><th scope="col">Local, 8 hours or 80 km</th><th scope="col">One-way transfer</th></tr></thead>
                <tbody>{list.map((v) => <tr key={v.id}><th scope="row">{v.name}</th><td>{cell(v.perKmInr)}</td><td>{v.perKmInr ? `${v.minKmPerDay} km` : "–"}</td><td>{v.perKmInr ? (v.driverDayInr ? inr(v.driverDayInr) : "Included") : "–"}</td><td>{cell(v.localDayInr)}</td><td>{cell(v.transferInr)}</td></tr>)}</tbody>
              </table></div>
            </section>
          </>
        ) : <div className="card mt-8 p-7"><h2 className="text-xl">Vehicles are arranged on request</h2><p className="mt-1 text-muted">Send your route and dates below and we will reply with a price.</p></div>}
        <section className="mt-12"><h2>What the rate covers</h2>
          <div className="mt-4 grid gap-8 md:grid-cols-2">
            <div><h3>Included</h3><Bullets className="mt-2" items={["Vehicle, driver and fuel", "Pick-up from your address, hotel, station or airport"]} /></div>
            <div><h3>Paid separately</h3><Bullets className="mt-2" items={["Tolls, parking and state entry taxes", "GST, shown in your quotation", "Extra hours or kilometres, on actual use"]} /></div>
          </div>
        </section>
      </div>
      <EnquiryBand title="Not sure which vehicle you need?" text="Tell us your route, dates and how many people are travelling. We will suggest a vehicle and send a dated price." destination="Vehicle hire" type="QUOTE" />
    </>
  );
}
