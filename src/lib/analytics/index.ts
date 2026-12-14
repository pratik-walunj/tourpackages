"use client";
/**
 * Consent-aware analytics. Events are pushed only after the visitor accepts.
 * Every conversion carries an event_id, and each id is sent once, so reloads
 * and double clicks do not create duplicate conversions.
 */
export type EventName =
  | "package_viewed" | "destination_searched" | "filter_applied" | "wishlist_added" | "enquiry_started" | "enquiry_submitted"
  | "whatsapp_clicked" | "phone_clicked" | "itinerary_downloaded" | "booking_started" | "payment_completed" | "booking_confirmed";

type W = Window & { dataLayer?: unknown[]; fbq?: (...a: unknown[]) => void; clarity?: (...a: unknown[]) => void };
export const CONSENT_KEY = "consent-v1";
export const CONSENT_EVENT = "consent-change";
export const hasConsent = () => { try { return localStorage.getItem(CONSENT_KEY) === "granted"; } catch { return false; } };

const META: Partial<Record<EventName, string>> = { package_viewed: "ViewContent", destination_searched: "Search", wishlist_added: "AddToWishlist", enquiry_submitted: "Lead", booking_started: "InitiateCheckout", booking_confirmed: "Purchase" };

export function track(name: EventName, params: Record<string, string | number | undefined> = {}, eventId?: string) {
  if (!hasConsent()) return;
  if (eventId) {
    const key = `evt:${name}:${eventId}`;
    try { if (localStorage.getItem(key)) return; localStorage.setItem(key, "1"); } catch { /* storage blocked */ }
  }
  const w = window as W;
  (w.dataLayer ??= []).push({ event: name, event_id: eventId, ...params });
  // gtag-style push for GA4 without Tag Manager
  if (process.env.NEXT_PUBLIC_GA4_ID && !process.env.NEXT_PUBLIC_GTM_ID) gtag("event", name, { ...params, event_id: eventId });
  if (META[name]) w.fbq?.("track", META[name], params, eventId ? { eventID: eventId } : undefined);
  w.clarity?.("event", name);
}

// gtag requires the raw `arguments` object, not an array.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function gtag(..._args: unknown[]) {
  // eslint-disable-next-line prefer-rest-params
  ((window as W).dataLayer ??= []).push(arguments);
}
