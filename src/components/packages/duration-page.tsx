import Link from "next/link";
import { EnquiryBand } from "@/components/shared/blocks";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { getPackages } from "@/features/catalogue/queries";
import { resolveScope } from "@/features/catalogue/scope";
import { db } from "@/lib/db";
import { duration, durationSlug } from "@/lib/utils";
import { PackageGrid, packageHref } from "./package-card";

export async function loadDuration(state: string, slug: string) {
  const nights = Number(slug.split("-")[0]);
  if (slug !== durationSlug(nights)) return null;
  const scope = await resolveScope(state);
  if (scope?.kind !== "state") return null;
  const all = await getPackages(scope.where, 50);
  const packages = all.filter((p) => p.nights === nights);
  // An empty duration page would be thin content, so it does not exist.
  return packages.length ? { scope, nights, packages, lengths: [...new Set(all.map((p) => p.nights))].sort((a, b) => a - b) } : null;
}

export async function DurationPage({ scope, nights, packages, lengths }: NonNullable<Awaited<ReturnType<typeof loadDuration>>>) {
  const path = `/tour-packages/${scope.slug}`;
  const days = await db.itineraryDay.findMany({ where: { packageId: packages[0].id }, orderBy: { dayNumber: "asc" }, select: { dayNumber: true, title: true, overnight: true } });
  return (
    <>
      <div className="wrap pb-12 pt-5">
        <Breadcrumbs items={[{ label: "Tour packages", href: "/tour-packages" }, { label: scope.name, href: path }, { label: duration(nights), href: `${path}/${durationSlug(nights)}` }]} />
        <h1 className="mt-3">{scope.name} packages for {nights} nights and {nights + 1} days</h1>
        <p className="lede mt-2">{packages.length === 1 ? "One route fits" : `${packages.length} routes fit`} this length. A shorter or longer version can be planned on request.</p>
        <ul className="mt-5 flex flex-wrap gap-2" aria-label="Other lengths">
          {lengths.map((n) => <li key={n}><Link href={`${path}/${durationSlug(n)}`} aria-current={n === nights ? "page" : undefined} className="inline-flex min-h-11 items-center rounded-full border border-line bg-white px-4 text-sm font-bold text-navy hover:border-navy aria-[current]:border-navy aria-[current]:bg-navy aria-[current]:text-white">{duration(n)}</Link></li>)}
        </ul>
        <div className="mt-8"><PackageGrid items={packages} heading="h2" /></div>
        <section className="mt-12">
          <h2>How {nights} nights in {scope.name} can look</h2>
          <p className="mt-2 text-muted">Day plan of <Link href={packageHref(packages[0])} className="link">{packages[0].title}</Link></p>
          <div className="table-scroll mt-4 max-w-3xl" tabIndex={0} role="region" aria-label="Day plan">
            <table><thead><tr><th scope="col">Day</th><th scope="col">Plan</th><th scope="col">Overnight</th></tr></thead>
              <tbody>{days.map((d) => <tr key={d.dayNumber}><td>{d.dayNumber}</td><td>{d.title}</td><td>{d.overnight || "Departure"}</td></tr>)}</tbody></table>
          </div>
        </section>
      </div>
      <EnquiryBand title={`Plan ${nights} nights in ${scope.name}`} destination={scope.name} type="QUOTE" />
    </>
  );
}
