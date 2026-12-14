import Link from "next/link";
import { BOOKING_STATUS, bookingTitle } from "@/features/bookings/labels";
import type { BookingStatus } from "@/generated/prisma/enums";
import { formatDay, inr } from "@/lib/utils";

export const Status = ({ children, tone = "plain" }: { children: React.ReactNode; tone?: "good" | "warn" | "bad" | "plain" }) => (
  <span className={`inline-block whitespace-nowrap rounded-md px-2 py-0.5 text-sm font-bold ${{ good: "bg-teal-tint text-teal-dark", warn: "bg-[#fff3d6] text-[#5c3d00]", bad: "bg-[#fef3f2] text-[#b42318]", plain: "bg-[#eef3f8] text-navy" }[tone]}`}>{children}</span>
);
export const bookingTone = (s: BookingStatus) => (s === "CONFIRMED" || s === "COMPLETED" ? "good" : s === "AWAITING_PAYMENT" || s === "CANCELLATION_REQUESTED" ? "warn" : s === "CANCELLED" || s === "EXPIRED" ? "bad" : "plain");
export const Empty = ({ title, text, href, label }: { title: string; text: string; href?: string; label?: string }) => <div className="card p-7"><h2 className="text-xl">{title}</h2><p className="mt-1 max-w-prose text-muted">{text}</p>{href && <Link href={href} className="link mt-3 inline-flex min-h-11 items-center">{label}</Link>}</div>;

export type BookingRow = { id: string; reference: string; status: BookingStatus; travelDate: Date; totalInr: number; paidInr: number; title: string; package: { title: string } | null };
export const BookingList = ({ items }: { items: BookingRow[] }) => (
  <ul className="divide-y divide-line border-y border-line">{items.map((b) => <li key={b.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-4"><div><Link href={`/booking/${b.reference}`} className="font-bold text-navy hover:underline">{bookingTitle(b)}</Link><p className="text-sm text-muted">{b.reference} · {formatDay(b.travelDate)} · {inr(b.totalInr)}{b.paidInr > 0 && `, ${inr(b.paidInr)} paid`}</p></div><Status tone={bookingTone(b.status)}>{BOOKING_STATUS[b.status].short}</Status></li>)}</ul>
);
