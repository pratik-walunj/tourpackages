"use client";
import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { cn } from "@/lib/utils";

export type NavGroup = { title: string; items: { label: string; href: string }[] };

export function AdminNav({ groups }: { groups: NavGroup[] }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const active = (h: string) => path === h || (h !== "/admin" && path.startsWith(`${h}/`));
  return (
    <>
      <button type="button" aria-expanded={open} aria-controls="admin-nav" onClick={() => setOpen(!open)} className="flex min-h-11 w-full items-center justify-between font-bold text-white lg:hidden">Menu {open ? <X aria-hidden /> : <Menu aria-hidden />}</button>
      <nav id="admin-nav" aria-label="Admin" className={cn("pb-6 lg:block", !open && "hidden")}>
        {groups.map((g) => (
          <div key={g.title} className="mt-5">
            <p className="mb-1 px-3 text-sm text-white/65">{g.title}</p>
            <ul>{g.items.map((i) => <li key={i.href}><Link href={i.href} onClick={() => setOpen(false)} aria-current={active(i.href) ? "page" : undefined} className={cn("flex min-h-10 items-center rounded-control px-3 text-[0.9375rem] font-semibold text-white hover:bg-white/10", active(i.href) && "bg-white !text-navy hover:bg-white")}>{i.label}</Link></li>)}</ul>
          </div>
        ))}
      </nav>
    </>
  );
}
