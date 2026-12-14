"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { CONSENT_EVENT, CONSENT_KEY, gtag } from "@/lib/analytics";

const env = { gtm: process.env.NEXT_PUBLIC_GTM_ID, ga4: process.env.NEXT_PUBLIC_GA4_ID, ads: process.env.NEXT_PUBLIC_GOOGLE_ADS_ID, meta: process.env.NEXT_PUBLIC_META_PIXEL_ID, clarity: process.env.NEXT_PUBLIC_CLARITY_ID };
const configured = Object.values(env).some(Boolean);

function inject(src: string) {
  if (document.querySelector(`script[src="${src}"]`)) return;
  const s = document.createElement("script");
  s.async = true; s.src = src;
  document.head.appendChild(s);
}
function loadTags() {
  gtag("consent", "default", { ad_storage: "granted", analytics_storage: "granted", ad_user_data: "granted", ad_personalization: "granted" });
  if (env.gtm) {
    gtag("js", new Date());
    inject(`https://www.googletagmanager.com/gtm.js?id=${env.gtm}`);
  } else if (env.ga4 || env.ads) {
    gtag("js", new Date());
    if (env.ga4) gtag("config", env.ga4);
    if (env.ads) gtag("config", env.ads);
    inject(`https://www.googletagmanager.com/gtag/js?id=${env.ga4 || env.ads}`);
  }
  type Q = { (...a: unknown[]): void; queue?: unknown[]; q?: unknown[]; loaded?: boolean; version?: string };
  const w = window as unknown as { fbq?: Q; _fbq?: Q; clarity?: Q };
  if (env.meta && !w.fbq) {
    const f: Q = (...a) => { f.queue!.push(a); };
    f.queue = []; f.loaded = true; f.version = "2.0"; w.fbq = f; w._fbq = f;
    inject("https://connect.facebook.net/en_US/fbevents.js");
    f("init", env.meta); f("track", "PageView");
  }
  if (env.clarity && !w.clarity) {
    const c: Q = (...a) => { c.q!.push(a); };
    c.q = []; w.clarity = c;
    inject(`https://www.clarity.ms/tag/${env.clarity}`);
  }
}

/** Shown only when at least one analytics or advertising tag is configured. */
export function Consent() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const read = () => { try { return localStorage.getItem(CONSENT_KEY); } catch { return null; } };
    const sync = () => {
      const v = read();
      if (v === "granted") loadTags();
      setOpen(configured && !v);
    };
    sync();
    window.addEventListener(CONSENT_EVENT, sync);
    return () => window.removeEventListener(CONSENT_EVENT, sync);
  }, []);
  if (!open) return null;
  const choose = (v: "granted" | "denied") => { try { localStorage.setItem(CONSENT_KEY, v); } catch { /* storage blocked */ } window.dispatchEvent(new Event(CONSENT_EVENT)); };
  return (
    <section aria-label="Cookie choices" className="card fixed inset-x-3 bottom-20 z-50 p-4 shadow-lift sm:bottom-4 sm:left-4 sm:right-auto sm:max-w-sm">
      <p className="text-sm">We would like to use analytics cookies to see which pages help travellers. Nothing is loaded until you choose. <Link href="/cookie-policy" className="link">Cookie policy</Link></p>
      <div className="mt-3 flex gap-2">
        <Button size="sm" variant="navy" onClick={() => choose("granted")}>Accept</Button>
        <Button size="sm" variant="outline" onClick={() => choose("denied")}>Reject</Button>
      </div>
    </section>
  );
}

export function CookieSettings() {
  if (!configured) return null;
  return <button type="button" className="min-h-11 text-left hover:underline" onClick={() => { localStorage.removeItem(CONSENT_KEY); window.dispatchEvent(new Event(CONSENT_EVENT)); }}>Cookie settings</button>;
}
