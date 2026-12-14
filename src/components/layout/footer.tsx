import Link from "next/link";
import { getSettings } from "@/lib/settings";
import { titleCase } from "@/lib/utils";
import { CookieSettings } from "./consent";
import { Logo } from "./logo";

const columns: [string, [string, string][]][] = [
  ["Destinations", [["Kashmir", "/destinations/kashmir"], ["Rajasthan", "/destinations/rajasthan"], ["Kerala", "/destinations/kerala"], ["Himachal Pradesh", "/destinations/himachal-pradesh"], ["Andaman Islands", "/destinations/andaman-nicobar"], ["Uttarakhand", "/destinations/uttarakhand"], ["All of India", "/destinations"]]],
  ["Tours", [["All tour packages", "/tour-packages"], ["Family tours", "/family-tour-packages"], ["Honeymoon packages", "/honeymoon-packages"], ["Pilgrimage tours", "/pilgrimage-tours"], ["Wildlife tours", "/wildlife-tours"], ["Fixed departures", "/fixed-departures"], ["Customized tours", "/customized-tours"], ["Hotels", "/hotels"], ["Vehicle hire", "/vehicle-rental"]]],
  ["Company", [["About us", "/about-us"], ["Contact us", "/contact-us"], ["Customer support", "/customer-support"], ["Travel guides", "/travel-guides"], ["My account", "/account"], ["Image credits", "/image-credits"]]],
  ["Policies", [["Booking policy", "/booking-policy"], ["Cancellation and refunds", "/cancellation-and-refund-policy"], ["Payment policy", "/payment-policy"], ["Privacy policy", "/privacy-policy"], ["Terms and conditions", "/terms-and-conditions"], ["Cookie policy", "/cookie-policy"], ["Travel disclaimer", "/travel-disclaimer"]]],
];

export async function Footer() {
  const s = await getSettings();
  return (
    <footer className="no-print on-dark bg-navy text-white/85">
      <div className="wrap grid grid-cols-[minmax(0,1fr)] gap-10 py-14 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,3fr)]">
        <div>
          <Logo name={s.name} logoUrl={s.logoUrl} dark />
          <p className="mt-4 max-w-xs">{s.tagline}</p>
          <address className="mt-4 space-y-1 not-italic">
            {s.phone && <p><a className="hover:underline" href={`tel:${s.phone.replace(/[^\d+]/g, "")}`}>{s.phone}</a></p>}
            {s.email && <p><a className="hover:underline" href={`mailto:${s.email}`}>{s.email}</a></p>}
            {s.address && <p className="whitespace-pre-line">{s.address}</p>}
            {s.hours && <p>{s.hours}</p>}
            {!s.phone && !s.email && <p><Link href="/contact-us" className="underline">Send us a message</Link></p>}
          </address>
          {s.social.length > 0 && <ul className="mt-4 flex flex-wrap gap-4">{s.social.map((x) => <li key={x.name}><a href={x.url} rel="noopener" className="inline-flex min-h-11 items-center underline">{titleCase(x.name)}</a></li>)}</ul>}
        </div>
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
          {columns.map(([title, links]) => (
            <nav key={title} aria-label={title}>
              <p className="font-extrabold text-white">{title}</p>
              <ul className="mt-2 text-[0.9375rem]">{links.map(([l, h]) => <li key={h}><Link href={h} className="inline-block py-1.5 hover:text-white hover:underline">{l}</Link></li>)}</ul>
            </nav>
          ))}
        </div>
      </div>
      <div className="border-t border-white/15">
        <div className="wrap flex flex-wrap items-center justify-between gap-x-8 gap-y-2 py-5 text-sm">
          <p>© {new Date().getFullYear()} {s.legalName || s.name}</p>
          {s.registrations.length > 0 && <p>{s.registrations.join(" · ")}</p>}
          <CookieSettings />
        </div>
      </div>
    </footer>
  );
}
