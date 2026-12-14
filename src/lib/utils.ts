import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));

const inrFormat = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
export const inr = (n: number) => inrFormat.format(n);

export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** [10,11,12,1,2,3] -> "October to March" */
export function monthRanges(months: number[]): string {
  if (!months.length) return "";
  if (months.length === 12) return "All year";
  const set = new Set(months);
  const starts = months.filter((m) => !set.has(m === 1 ? 12 : m - 1));
  return starts
    .map((s) => {
      let e = s;
      while (set.has((e % 12) + 1)) e = (e % 12) + 1;
      return s === e ? MONTHS[s - 1] : `${MONTHS[s - 1]} to ${MONTHS[e - 1]}`;
    })
    .join(", and ");
}

export const duration = (nights: number) => `${nights} ${nights === 1 ? "Night" : "Nights"} / ${nights + 1} Days`;
export const durationSlug = (nights: number) => `${nights}-nights-${nights + 1}-days`;

const dateFormat = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
/** For date-only columns, which are stored at UTC midnight. */
export const formatDay = (d: Date | string) => dateFormat.format(new Date(d));
const stampFormat = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });
export const formatStamp = (d: Date | string) => stampFormat.format(new Date(d));

/** Today's date in India as a UTC-midnight Date, comparable with @db.Date columns. */
export function todayInIndia(): Date {
  return new Date(`${new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date())}T00:00:00Z`);
}
export const isoDay = (d: Date) => d.toISOString().slice(0, 10);
export const addDays = (d: Date, n: number) => new Date(d.getTime() + n * 86_400_000);

/** Great-circle distance in km */
export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const r = Math.PI / 180;
  const h = Math.sin(((b.lat - a.lat) * r) / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lng - a.lng) * r) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

export const titleCase = (s: string) => s.toLowerCase().replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());
