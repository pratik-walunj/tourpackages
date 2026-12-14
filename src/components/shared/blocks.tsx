import { CallButton, WhatsAppButton } from "@/components/enquiry/buttons";
import { LazyEnquiryForm } from "@/components/enquiry/lazy-form";
import { getSettings } from "@/lib/settings";
import { cn } from "@/lib/utils";
import { Breadcrumbs, type Crumb } from "./breadcrumbs";
import { Photo } from "./photo";

/** Photo hero with the title on a solid navy panel, so text contrast never depends on the photo. */
export function PageHero({ crumbs, title, text, image, alt, children }: { crumbs: Crumb[]; title: string; text?: string; image?: string | null; alt?: string; children?: React.ReactNode }) {
  return (
    <section className="on-dark bg-navy">
      <div className={cn("mx-auto grid max-w-[100rem]", image !== undefined && "lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]")}>
        <div className="order-2 px-4 py-8 sm:px-6 lg:order-1 lg:py-16 lg:pl-[max(1.5rem,calc((100vw-80rem)/2+1.5rem))] lg:pr-12">
          <Breadcrumbs items={crumbs} dark />
          <h1 className="mt-4 text-white">{title}</h1>
          {text && <p className="mt-3 max-w-prose text-lg text-white/90">{text}</p>}
          {children && <div className="mt-6">{children}</div>}
        </div>
        {image !== undefined && <div className="relative order-1 min-h-56 sm:min-h-72 lg:order-2 lg:min-h-[27rem]"><Photo src={image} alt={alt ?? title} sizes="(min-width:1024px) 50vw, 100vw" priority /></div>}
      </div>
    </section>
  );
}

export function Facts({ items, dark }: { items: [label: string, value: React.ReactNode][]; dark?: boolean }) {
  return (
    <dl className={cn("grid grid-cols-2 gap-x-6 gap-y-4", dark ? "text-white" : "sm:grid-cols-3 lg:grid-cols-4")}>
      {items.filter(([, v]) => v).map(([k, v]) => <div key={k} className={cn("border-t pt-2", dark ? "border-white/25" : "border-line")}><dt className={cn("text-sm", dark ? "text-white/75" : "text-muted")}>{k}</dt><dd className={cn("font-bold leading-snug", !dark && "text-navy")}>{v}</dd></div>)}
    </dl>
  );
}

export const Bullets = ({ items, className }: { items: string[]; className?: string }) => (
  <ul className={cn("space-y-2", className)}>{items.map((t) => <li key={t} className="relative pl-5 before:absolute before:left-0 before:top-[0.7em] before:h-0.5 before:w-2.5 before:bg-orange before:content-['']">{t}</li>)}</ul>
);

/** Enquiry form with direct contact options. Used at the end of every landing page. */
export async function EnquiryBand({ title, text, destination, packageId, type = "QUICK" }: { title: string; text?: string; destination?: string; packageId?: string; type?: "QUICK" | "PACKAGE" | "QUOTE" }) {
  const s = await getSettings();
  return (
    <section id="enquire" className="section border-t border-line bg-teal-tint">
      <div className="wrap grid gap-8 lg:grid-cols-2 lg:gap-16">
        <div>
          <h2>{title}</h2>
          <p className="mt-3 max-w-prose text-lg text-ink">{text ?? "Share your dates and who is travelling. A planner will reply with options and a dated price. There is nothing to pay at this stage."}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <CallButton phone={s.phone} variant="navy" context={{ destination }} />
            <WhatsAppButton number={s.whatsapp} variant="outline" message={`Hello, I would like to plan a trip${destination ? ` to ${destination}` : ""}.`} />
          </div>
        </div>
        <div className="card p-5 sm:p-7"><LazyEnquiryForm type={type} destination={destination} packageId={packageId} minHeight={430} /></div>
      </div>
    </section>
  );
}

/** Visible provenance line for editorial content. */
export function Provenance({ references, reviewedBy, reviewedAt, updated }: { references: string[]; reviewedBy?: string | null; reviewedAt?: Date | null; updated: Date }) {
  const day = new Intl.DateTimeFormat("en-IN", { dateStyle: "long", timeZone: "Asia/Kolkata" });
  return (
    <div className="border-t border-line pt-4 text-sm text-muted">
      <p>Last updated {day.format(updated)}. {reviewedBy && reviewedAt ? `Reviewed by ${reviewedBy} on ${day.format(reviewedAt)}.` : "Not yet reviewed by a destination specialist. Please confirm timings, permits and road conditions before you travel."}</p>
      {references.length > 0 && <p className="mt-1">References: {references.map((r, i) => <span key={r}>{i > 0 && ", "}{/^https?:/.test(r) ? <a href={r} rel="noopener" className="link break-words">{new URL(r).hostname.replace(/^www\./, "")}</a> : r}</span>)}</p>}
    </div>
  );
}
