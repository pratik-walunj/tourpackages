"use client";
import { SlidersHorizontal, X } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { track } from "@/lib/analytics";
import { cn } from "@/lib/utils";

export type Option = { value: string; label: string };
export type FilterField = { name: string; label: string; options: Option[] };

/** Real GET form. With JavaScript each change updates the URL; without it, the button submits. */
export function Filters({ fields, values, count, noun = "tours" }: { fields: FilterField[]; values: Record<string, string>; count: number; noun?: string }) {
  const router = useRouter();
  const path = usePathname();
  const form = useRef<HTMLFormElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [pending, start] = useTransition();
  const active = Object.entries(values).filter(([k, v]) => v && !["q", "sort", "page"].includes(k)).length;

  const apply = (el: HTMLFormElement, changed?: string) => {
    const q = new URLSearchParams();
    for (const [k, v] of new FormData(el)) if (typeof v === "string" && v.trim()) q.set(k, v.trim());
    start(() => router.push(`${path}${q.size ? `?${q}` : ""}`, { scroll: false }));
    if (changed === "q") track("destination_searched", { search_term: q.get("q") ?? "" });
    else track("filter_applied", { filter: changed ?? "all" });
  };
  // Keep uncontrolled inputs in step with Back and Forward navigation.
  const key = JSON.stringify(values);
  useEffect(() => { if (matchMedia("(min-width:1024px)").matches) dialog.current?.close(); }, [key]);

  const body = (
    <form key={key} ref={form} action={path} className="grid gap-4" onSubmit={(e) => { e.preventDefault(); apply(e.currentTarget, "q"); dialog.current?.close(); }}
      onChange={(e) => { const t = e.target as unknown as HTMLInputElement; if (t.name !== "q" && !dialog.current?.open) apply(e.currentTarget, t.name); }}>
      <div><label htmlFor="f-q" className="mb-1 block text-sm font-bold text-navy">Search</label><input id="f-q" name="q" type="search" defaultValue={values.q} placeholder={noun === "tours" ? "Place or tour name" : "Place name"} className="field" /></div>
      {fields.map((f) => (
        <div key={f.name}><label htmlFor={`f-${f.name}`} className="mb-1 block text-sm font-bold text-navy">{f.label}</label>
          <select id={`f-${f.name}`} name={f.name} defaultValue={values[f.name] ?? ""} className="field"><option value="">Any</option>{f.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select></div>
      ))}
      {values.sort && <input type="hidden" name="sort" value={values.sort} />}
      <Button type="submit" variant="navy">Show results</Button>
      {active > 0 && <Button variant="ghost" onClick={() => { dialog.current?.close(); start(() => router.push(path, { scroll: false })); }}>Clear all filters</Button>}
    </form>
  );
  // One form only: the same <dialog> is static on desktop and modal on mobile.
  return (
    <div className={cn("transition-opacity", pending && "opacity-60")} aria-busy={pending}>
      <Button variant="outline" className="w-full lg:hidden" onClick={() => dialog.current?.showModal()}><SlidersHorizontal aria-hidden />Filters{active > 0 && ` (${active})`}</Button>
      <dialog ref={dialog} aria-label={`Filter ${noun}`} onClick={(e) => { if (e.target === dialog.current) dialog.current?.close(); }}
        className="m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto bg-white p-5 sm:ml-auto sm:w-[24rem] lg:!static lg:!block lg:h-auto lg:w-full lg:overflow-visible lg:rounded-card lg:border lg:border-line">
        <div className="mb-4 flex items-center justify-between lg:hidden"><p className="text-lg font-extrabold text-navy">Filter {count} {noun}</p><button type="button" aria-label="Close filters" onClick={() => dialog.current?.close()} className="grid size-11 place-items-center rounded-full hover:bg-canvas"><X className="size-5" aria-hidden /></button></div>
        {body}
      </dialog>
    </div>
  );
}

export function SortSelect({ options, value }: { options: Option[]; value: string }) {
  const router = useRouter();
  const path = usePathname();
  return (
    <label className="flex items-center gap-2 text-sm font-semibold text-navy">Sort by
      <select className="field w-auto" value={value} onChange={(e) => { const q = new URLSearchParams(location.search); q.set("sort", e.target.value); q.delete("page"); router.push(`${path}?${q}`, { scroll: false }); }}>{options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
    </label>
  );
}
