"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const ITEMS = [["Overview", "/account"], ["Bookings", "/account/bookings"], ["Quotations", "/account/quotations"], ["Enquiries", "/account/enquiries"], ["Payments", "/account/payments"], ["Saved tours", "/account/saved"], ["Travellers", "/account/travellers"], ["Support", "/account/support"], ["Profile", "/account/profile"]];
export function AccountNav() {
  const path = usePathname();
  return <nav aria-label="Account" className="-mx-4 mt-4 overflow-x-auto px-4 lg:mx-0 lg:overflow-visible lg:px-0"><ul className="flex gap-1 lg:block">{ITEMS.map(([l, h]) => <li key={h}><Link href={h} aria-current={path === h ? "page" : undefined} className={cn("flex min-h-11 items-center whitespace-nowrap rounded-control px-3 font-semibold", path === h ? "bg-navy text-white" : "text-navy hover:bg-navy/5")}>{l}</Link></li>)}</ul></nav>;
}
