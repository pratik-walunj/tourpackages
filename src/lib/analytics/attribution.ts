"use client";
import type { Attribution } from "@/lib/validation/common";
import { hasConsent } from "./index";

const KEY = "attribution";
const UTM = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"] as const;
const CLICK_IDS = ["gclid", "fbclid"] as const;

/** Remembers how this visit started. First touch wins for the length of the browser session. */
export function captureAttribution() {
  try {
    if (sessionStorage.getItem(KEY)) return;
    const q = new URLSearchParams(location.search);
    const a: Record<string, string> = { landingPage: location.pathname.slice(0, 500) };
    for (const k of [...UTM, ...CLICK_IDS]) { const v = q.get(k); if (v) a[k] = v.slice(0, 300); }
    if (document.referrer && new URL(document.referrer).host !== location.host) a.referrer = document.referrer.slice(0, 500);
    sessionStorage.setItem(KEY, JSON.stringify(a));
  } catch { /* storage blocked */ }
}
export function readAttribution(): Attribution {
  try {
    const a = JSON.parse(sessionStorage.getItem(KEY) ?? "null");
    if (!a) return undefined;
    // Advertising click identifiers are shared only with consent.
    if (!hasConsent()) for (const k of CLICK_IDS) delete a[k];
    return a;
  } catch { return undefined; }
}
