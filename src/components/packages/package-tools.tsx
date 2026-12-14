"use client";
import { Download, Share2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { track } from "@/lib/analytics";

const KEY = "recent-packages";
export const readRecent = () => { try { const v = JSON.parse(localStorage.getItem(KEY) ?? "[]"); return Array.isArray(v) ? (v as string[]) : []; } catch { return []; } };

/** Records the visit for "Recently viewed". Stays on this device. */
export function RecordView({ id, title }: { id: string; title: string }) {
  const sent = useRef("");
  useEffect(() => {
    if (sent.current === id) return;
    sent.current = id;
    try { localStorage.setItem(KEY, JSON.stringify([id, ...readRecent().filter((x) => x !== id)].slice(0, 8))); } catch { /* storage blocked */ }
    track("package_viewed", { package_id: id, package_name: title });
  }, [id, title]);
  return null;
}

export function ShareButton({ title }: { title: string }) {
  const [done, setDone] = useState(false);
  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ title, url: location.href });
      else { await navigator.clipboard.writeText(location.href); setDone(true); setTimeout(() => setDone(false), 2500); }
    } catch { /* share sheet closed */ }
  };
  return <button type="button" className="inline-flex min-h-11 items-center gap-2 font-bold text-navy hover:underline" onClick={share}><Share2 aria-hidden className="size-5" /><span aria-live="polite">{done ? "Link copied" : "Share"}</span></button>;
}

export function DownloadItinerary({ slug, className }: { slug: string; className?: string }) {
  return <Button asChild variant="outline" className={className}><a href={`/api/packages/${slug}/itinerary`} download onClick={() => track("itinerary_downloaded", { package: slug })}><Download aria-hidden />Download itinerary (PDF)</a></Button>;
}
