import "server-only";
import { cache } from "react";
import { db } from "@/lib/db";

/** Central brand, contact and booking settings. Edited in Admin > Website settings. */
export const getSettings = cache(async () => {
  const rows = await db.siteSetting.findMany();
  const v = Object.fromEntries(rows.map((r) => [r.key, r.value.trim()]));
  const num = (key: string, fallback: number) => {
    const n = Number(v[key]);
    return v[key] && Number.isFinite(n) ? n : fallback;
  };
  return {
    name: v["brand.name"] || "India Tours",
    tagline: v["brand.tagline"] || "",
    logoUrl: v["brand.logoUrl"] || "",
    legalName: v["brand.legalName"] || "",
    phone: v["contact.phone"] || "",
    whatsapp: (v["contact.whatsapp"] || "").replace(/\D/g, ""),
    email: v["contact.email"] || "",
    address: v["contact.address"] || "",
    hours: v["contact.hours"] || "",
    social: ["facebook", "instagram", "youtube", "linkedin"].map((k) => ({ name: k, url: v[`social.${k}`] || "" })).filter((s) => s.url),
    registrations: (v["trust.registrations"] || "").split("\n").map((s) => s.trim()).filter(Boolean),
    demoMode: v["site.demoMode"] !== "false",
    taxPercent: num("booking.taxPercent", 5),
    advancePercent: num("booking.advancePercent", 25),
    holdMinutes: num("booking.holdMinutes", 20),
    balanceDays: num("booking.balanceDays", 21),
  };
});
export type Settings = Awaited<ReturnType<typeof getSettings>>;
