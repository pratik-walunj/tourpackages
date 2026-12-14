"use client";
import { ChevronDown, Heart, Menu, Search, User, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useSite } from "./client-root";

type MenuItem = { label: string; href: string; all: string; panel: React.ReactNode };
export type NavGroup = { label: string; href: string; children?: NavGroup[] };

/** Click or Enter opens a panel, Escape or focus leaving closes it. Hover works as a shortcut with a mouse. */
export function MegaMenu({ menus, links }: { menus: MenuItem[]; links: { label: string; href: string }[] }) {
  const [open, setOpen] = useState<string | null>(null);
  const ref = useRef<HTMLElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const path = usePathname();
  const [lastPath, setLastPath] = useState(path);
  if (path !== lastPath) { setLastPath(path); setOpen(null); }
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(null); };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);
  const later = (v: string | null, ms: number) => { clearTimeout(timer.current); timer.current = setTimeout(() => setOpen(v), ms); };
  const item = "flex min-h-11 items-center gap-1 whitespace-nowrap rounded-md px-2 text-[0.9rem] font-bold text-navy hover:text-teal-dark xl:px-2.5";
  return (
    <nav ref={ref} aria-label="Main" className="hidden flex-1 xl:block" onPointerLeave={(e) => e.pointerType === "mouse" && later(null, 250)}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(null); }}
      onKeyDown={(e) => { if (e.key === "Escape" && open) { setOpen(null); ref.current?.querySelector<HTMLElement>(`[data-menu="${open}"]`)?.focus(); } }}>
      <ul className="flex items-center">
        {menus.map((m) => (
          <li key={m.label} onPointerEnter={(e) => e.pointerType === "mouse" && later(m.label, open ? 80 : 160)}>
            <button type="button" data-menu={m.label} aria-expanded={open === m.label} aria-controls={`menu-${m.label.replace(/\W/g, "")}`} className={cn(item, path.startsWith(m.href) && "text-teal-dark")}
              onClick={() => { clearTimeout(timer.current); setOpen(open === m.label ? null : m.label); }}>
              {m.label}<ChevronDown aria-hidden className={cn("size-4 transition-transform", open === m.label && "rotate-180")} />
            </button>
            <div id={`menu-${m.label.replace(/\W/g, "")}`} hidden={open !== m.label} className="absolute inset-x-4 top-full max-h-[min(36rem,calc(100dvh-8rem))] overflow-y-auto rounded-b-card border border-line bg-white p-7 shadow-lift sm:inset-x-6">
              {m.panel}
              <Link href={m.href} className="mt-5 inline-flex min-h-11 items-center font-bold text-teal-dark hover:underline">{m.all}</Link>
            </div>
          </li>
        ))}
        {links.map((l) => <li key={l.href}><Link href={l.href} aria-current={path === l.href ? "page" : undefined} className={cn(item, path === l.href && "text-teal-dark")}>{l.label}</Link></li>)}
      </ul>
    </nav>
  );
}

export function HeaderActions() {
  const { saved, openEnquiry } = useSite();
  const icon = "relative grid size-11 place-items-center rounded-full text-navy hover:bg-canvas";
  return (
    <div className="ml-auto flex items-center">
      <Link href="/search" aria-label="Search" className={icon}><Search className="size-5" aria-hidden /></Link>
      <Link href="/wishlist" aria-label={`Wishlist, ${saved.length} saved`} className={icon}>
        <Heart className="size-5" aria-hidden />
        {saved.length > 0 && <span aria-hidden className="absolute right-0.5 top-0.5 grid min-w-5 place-items-center rounded-full bg-teal px-1 text-[0.6875rem] font-bold text-white">{saved.length}</span>}
      </Link>
      <Link href="/account" aria-label="Customer login" className={cn(icon, "hidden sm:grid")}><User className="size-5" aria-hidden /></Link>
      <Button size="sm" className="ml-2 hidden sm:inline-flex" onClick={() => openEnquiry({ type: "QUOTE", title: "Request a quote" })}>Request a Quote</Button>
    </div>
  );
}

export function MobileNav({ groups }: { groups: NavGroup[] }) {
  const ref = useRef<HTMLDialogElement>(null);
  const { openEnquiry } = useSite();
  const path = usePathname();
  const [ready, setReady] = useState(false); // the menu is built on first use, which keeps page start-up light on phones
  useEffect(() => { ref.current?.close(); }, [path]);
  const close = () => ref.current?.close();
  const row = "flex min-h-12 w-full items-center justify-between gap-3 text-left";
  return (
    <div className="xl:hidden">
      <button type="button" aria-label="Open menu" className="grid size-11 place-items-center rounded-full text-navy hover:bg-canvas" onClick={() => { setReady(true); ref.current?.showModal(); }}><Menu className="size-6" aria-hidden /></button>
      <dialog ref={ref} aria-label="Menu" onClick={(e) => { if (e.target === ref.current) close(); }} className="m-0 ml-auto h-dvh max-h-none w-[min(22rem,88vw)] max-w-none bg-white p-0">
        <div className="flex min-h-full flex-col p-4">
          <div className="flex items-center justify-between"><p className="text-lg font-extrabold text-navy">Menu</p><button type="button" aria-label="Close menu" onClick={close} className="grid size-11 place-items-center rounded-full hover:bg-canvas"><X className="size-5" aria-hidden /></button></div>
          <nav aria-label="Mobile" className="mt-2 flex-1 divide-y divide-line">
            {ready && groups.map((g) => g.children ? (
              <details key={g.href} className="group/a">
                <summary className={cn(row, "font-bold text-navy")}>{g.label}<ChevronDown aria-hidden className="size-5 transition-transform group-open/a:rotate-180" /></summary>
                <ul className="pb-3 pl-3">
                  <li><Link href={g.href} onClick={close} className={cn(row, "font-semibold text-teal-dark")}>All {g.label.toLowerCase()}</Link></li>
                  {g.children.map((c) => (
                    <li key={c.href}>{c.children ? (
                      <details className="group/b"><summary className={row}>{c.label}<ChevronDown aria-hidden className="size-4 transition-transform group-open/b:rotate-180" /></summary><ul className="border-l border-line pb-2 pl-4">{c.children.map((d) => <li key={d.href}><Link href={d.href} onClick={close} className={row}>{d.label}</Link></li>)}</ul></details>
                    ) : <Link href={c.href} onClick={close} className={row}>{c.label}</Link>}</li>
                  ))}
                </ul>
              </details>
            ) : <Link key={g.href} href={g.href} onClick={close} className={cn(row, "font-bold text-navy")}>{g.label}</Link>)}
          </nav>
          <div className="mt-5 grid gap-2">
            <Button onClick={() => { close(); openEnquiry({ type: "QUOTE", title: "Request a quote" }); }}>Request a Quote</Button>
            <Link href="/account" onClick={close} className={buttonVariants({ variant: "outline" })}>Customer Login</Link>
          </div>
        </div>
      </dialog>
    </div>
  );
}
