import Link from "next/link";
import { Photo } from "@/components/shared/photo";
import { SeasonStrip } from "@/components/shared/season-strip";
import type { DestinationCardData } from "@/features/catalogue/queries";

export const days = (d: { minDays: number; maxDays: number }) => (d.minDays === d.maxDays ? `${d.minDays} ${d.minDays === 1 ? "day" : "days"}` : `${d.minDays} to ${d.maxDays} days`);

export function DestinationCard({ d, heading: H = "h3" }: { d: DestinationCardData; heading?: "h2" | "h3" }) {
  const n = d._count.packages;
  return (
    <article className="card group relative flex h-full flex-col overflow-hidden transition-shadow hover:shadow-card">
      <div className="relative aspect-[3/2] overflow-hidden bg-line"><Photo src={d.image} alt={`${d.name}, ${d.state.shortName}`} sizes="(min-width:1024px) 300px, (min-width:640px) 45vw, 92vw" className="transition-transform duration-500 group-hover:scale-[1.03]" /></div>
      <div className="flex flex-1 flex-col p-4">
        <p className="text-sm text-muted">{d.state.shortName} · {days(d)}</p>
        <H className="mt-0.5 text-lg"><Link href={`/destinations/${d.state.slug}/${d.slug}`} className="after:absolute after:inset-0 after:content-[''] group-hover:text-teal-dark">{d.name}</Link></H>
        <p className="mt-1.5 line-clamp-3 text-[0.9375rem] text-muted">{d.summary}</p>
        <div className="mt-auto pt-4"><SeasonStrip months={d.bestMonths} />{n > 0 && <p className="mt-3 text-sm font-bold text-teal-dark">{n} tour {n === 1 ? "package" : "packages"}</p>}</div>
      </div>
    </article>
  );
}

/** Compact picture link used for states, interests and categories. */
export function PictureLink({ href, title, text, image, sizes = "(min-width:1024px) 300px, 78vw", tall, dark }: { href: string; title: string; text?: string; image: string | null; sizes?: string; tall?: boolean; dark?: boolean }) {
  return (
    <Link href={href} className="group block">
      <span className={`relative block overflow-hidden rounded-card bg-line ${tall ? "aspect-[4/5]" : "aspect-[3/2]"}`}><Photo src={image} alt="" sizes={tall ? "(min-width:1024px) 400px, 85vw" : sizes} className="transition-transform duration-500 group-hover:scale-[1.03]" /></span>
      <span className={`mt-3 block text-[1.0625rem] font-bold leading-snug group-hover:underline ${dark ? "text-white" : "text-navy"}`}>{title}</span>
      {text && <span className={`mt-0.5 block text-[0.9375rem] leading-snug ${dark ? "text-white/80" : "text-muted"}`}>{text}</span>}
    </Link>
  );
}
