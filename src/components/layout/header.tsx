import Link from "next/link";
import { getCategories, getRegions } from "@/features/catalogue/queries";
import { getSettings } from "@/lib/settings";
import { Logo } from "./logo";
import { HeaderActions, MegaMenu, MobileNav, type NavGroup } from "./nav";

const item = "block rounded-md py-1.5 text-[0.9375rem] text-ink hover:text-teal-dark hover:underline";

export async function Header() {
  const [s, regions, styles, shrines, parks] = await Promise.all([getSettings(), getRegions(), getCategories("style"), getCategories("pilgrimage"), getCategories("wildlife")]);
  const shrineSplit = { circuits: shrines.filter((c) => !(c.guidance as { jyotirlinga?: boolean } | null)?.jyotirlinga), jyotirlingas: shrines.filter((c) => (c.guidance as { jyotirlinga?: boolean } | null)?.jyotirlinga) };
  const seasonal = ["summer", "winter", "monsoon", "weekend"];

  const menus = [
    {
      label: "Destinations", href: "/destinations", all: "Explore all destinations",
      panel: (
        <div className="columns-2 gap-8 xl:columns-4 lg:columns-3">
          {regions.map((r) => (
            <div key={r.slug} className="mb-6 break-inside-avoid">
              <Link href={`/destinations?region=${r.slug}`} className="text-sm font-extrabold text-teal-dark hover:underline">{r.name}</Link>
              <ul className="mt-1.5">{r.states.map((st) => <li key={st.slug}><Link href={`/destinations/${st.slug}`} className={item}>{st.shortName}</Link></li>)}</ul>
            </div>
          ))}
        </div>
      ),
    },
    {
      label: "Tour Packages", href: "/tour-packages", all: "View all tour packages",
      panel: (
        <div className="grid grid-cols-4 gap-8">
          <div><p className="text-sm font-extrabold text-teal-dark">India tours</p><ul className="mt-1.5">
            {[["All tour packages", "/tour-packages"], ["Fixed departures", "/fixed-departures"], ["Customized tours", "/customized-tours"], ["Pilgrimage tours", "/pilgrimage-tours"], ["Wildlife tours", "/wildlife-tours"]].map(([l, h]) => <li key={h}><Link href={h} className={item}>{l}</Link></li>)}</ul></div>
          <div className="col-span-2"><p className="text-sm font-extrabold text-teal-dark">By travel style</p><ul className="mt-1.5 columns-2 gap-8">{styles.filter((c) => !seasonal.includes(c.slug)).map((c) => <li key={c.slug}><Link href={c.path} className={item}>{c.name}</Link></li>)}</ul></div>
          <div><p className="text-sm font-extrabold text-teal-dark">By season and length</p><ul className="mt-1.5">{styles.filter((c) => seasonal.includes(c.slug)).map((c) => <li key={c.slug}><Link href={c.path} className={item}>{c.name}</Link></li>)}</ul></div>
        </div>
      ),
    },
    {
      label: "Pilgrimage", href: "/pilgrimage-tours", all: "View all pilgrimage tours",
      panel: (
        <div className="grid grid-cols-3 gap-8">
          <div className="col-span-2"><p className="text-sm font-extrabold text-teal-dark">Yatras and shrines</p><ul className="mt-1.5 columns-2 gap-8">{shrineSplit.circuits.map((c) => <li key={c.slug}><Link href={c.path} className={item}>{c.name}</Link></li>)}</ul></div>
          <div><p className="text-sm font-extrabold text-teal-dark">Jyotirlingas</p><ul className="mt-1.5">{shrineSplit.jyotirlingas.map((c) => <li key={c.slug}><Link href={c.path} className={item}>{c.name.replace(/ (Jyotirlinga )?(Tours|Yatra)$/, "")}</Link></li>)}</ul></div>
        </div>
      ),
    },
    { label: "Wildlife", href: "/wildlife-tours", all: "View all wildlife tours", panel: <ul className="columns-3 gap-8">{parks.map((c) => <li key={c.slug}><Link href={c.path} className={item}>{c.name}</Link></li>)}</ul> },
  ];

  const top = [["Fixed Departures", "/fixed-departures"], ["Customized Tours", "/customized-tours"], ["Travel Guides", "/travel-guides"], ["About Us", "/about-us"], ["Contact Us", "/contact-us"]] as const;
  const mobile: NavGroup[] = [
    { label: "Home", href: "/" },
    { label: "Destinations", href: "/destinations", children: regions.map((r) => ({ label: r.name, href: `/destinations?region=${r.slug}`, children: r.states.map((st) => ({ label: st.shortName, href: `/destinations/${st.slug}` })) })) },
    { label: "Tour Packages", href: "/tour-packages", children: styles.map((c) => ({ label: c.name, href: c.path })) },
    { label: "Pilgrimage Tours", href: "/pilgrimage-tours", children: shrines.filter((c) => c.featured).map((c) => ({ label: c.name, href: c.path })) },
    { label: "Wildlife Tours", href: "/wildlife-tours", children: parks.filter((c) => c.featured).map((c) => ({ label: c.name, href: c.path })) },
    { label: "Hotels", href: "/hotels" },
    { label: "Vehicle Hire", href: "/vehicle-rental" },
    ...top.map(([label, href]) => ({ label, href })),
  ];

  return (
    <header className="no-print sticky top-0 z-40 border-b border-line bg-white">
      <div className="hidden border-b border-line bg-canvas text-[0.8125rem] xl:block">
        <div className="wrap flex min-h-9 items-center justify-between">
          <p className="text-muted">{s.tagline}</p>
          <nav aria-label="Company" className="flex gap-5">
            {top.map(([l, h]) => <Link key={h} href={h} className="py-1.5 font-semibold text-navy hover:underline">{l}</Link>)}
            {s.phone && <a href={`tel:${s.phone.replace(/[^\d+]/g, "")}`} className="py-1.5 font-bold text-teal-dark hover:underline">{s.phone}</a>}
          </nav>
        </div>
      </div>
      <div className="wrap relative flex min-h-16 items-center gap-3 xl:gap-5">
        <Logo name={s.name} logoUrl={s.logoUrl} />
        <MegaMenu menus={menus} links={[{ label: "Hotels", href: "/hotels" }, { label: "Vehicle Hire", href: "/vehicle-rental" }]} />
        <HeaderActions />
        <MobileNav groups={mobile} />
      </div>
    </header>
  );
}
