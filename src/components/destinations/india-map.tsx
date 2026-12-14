"use client";
import { animate } from "motion/mini";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

export type MapPoint = [name: string, href: string, x: number, y: number, region: number];
export type MapRegion = { slug: string; name: string; summary: string; states: { slug: string; name: string }[] };

const W = 560, H = 620;

/**
 * India drawn only by the places in our guide. No boundary line is shown, so the map
 * makes no statement about borders. The region list is the keyboard and screen-reader route.
 */
export function IndiaMap({ points, regions, initial = 0, dark = false }: { points: MapPoint[]; regions: MapRegion[]; initial?: number; dark?: boolean }) {
  const [active, setActive] = useState(initial);
  const [tip, setTip] = useState<MapPoint | null>(null);
  const svg = useRef<SVGSVGElement>(null);
  const router = useRouter();

  useEffect(() => {
    const el = svg.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      el.querySelectorAll("circle[data-dot]").forEach((c, i) => animate(c, { opacity: [0, 1] }, { duration: 0.35, delay: i * 0.0035 }));
    }, { threshold: 0.2 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const r = regions[active];
  return (
    <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-14">
      <div className="order-2 lg:order-1">
        <div role="group" aria-label="Choose a region" className="flex flex-wrap gap-2">
          {regions.map((x, i) => (
            <button key={x.slug} type="button" aria-pressed={i === active} onClick={() => setActive(i)}
              className={cn("min-h-11 rounded-full border px-4 text-sm font-bold transition-colors", i === active ? "border-navy bg-navy text-white" : "border-line bg-white text-navy hover:border-navy", dark && i === active && "border-orange bg-orange text-navy")}>{x.name}</button>
          ))}
        </div>
        <div aria-live="polite" className="mt-6 min-h-64">
          <h3 className="text-2xl">{r.name}</h3>
          <p className="mt-2 max-w-prose text-muted">{r.summary}</p>
          <ul className="mt-5 grid grid-cols-2 gap-x-6 sm:grid-cols-3">
            {r.states.map((s) => <li key={s.slug} className="border-b border-line"><Link href={`/destinations/${s.slug}`} className="flex min-h-11 items-center py-1.5 font-semibold leading-tight text-navy hover:text-teal-dark hover:underline">{s.name}</Link></li>)}
          </ul>
        </div>
      </div>
      <div className="order-1 lg:order-2">
        <svg ref={svg} viewBox={`0 0 ${W} ${H}`} className="mx-auto h-auto w-full max-w-[34rem] select-none" aria-hidden onPointerLeave={() => setTip(null)}>
          {points.map((p) => {
            const on = p[4] === active;
            return (
              <g key={p[1]} onPointerEnter={() => setTip(p)} onClick={() => router.push(p[1])} className="cursor-pointer">
                <circle cx={p[2]} cy={p[3]} r={13} fill="transparent" />
                <circle data-dot cx={p[2]} cy={p[3]} r={on ? 5.5 : 3.6} className={cn("transition-[fill,r] duration-200", on ? "fill-orange" : "fill-[#9db2c6]")} />
              </g>
            );
          })}
          {tip && (
            <g pointerEvents="none" transform={`translate(${Math.min(Math.max(tip[2], 80), W - 80)} ${Math.max(tip[3] - 16, 24)})`}>
              <rect x={-tip[0].length * 3.9 - 10} y={-19} width={tip[0].length * 7.8 + 20} height={25} rx={6} className="fill-navy" />
              <text textAnchor="middle" y={-2} className="fill-white text-[13px] font-semibold">{tip[0]}</text>
            </g>
          )}
        </svg>
      </div>
    </div>
  );
}
