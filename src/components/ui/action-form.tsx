"use client";
import { useRouter } from "next/navigation";
import { createContext, useContext, useRef, useState, useTransition, type ComponentProps } from "react";
import type { FormResult } from "@/lib/form";
import { Button } from "./button";
import { Input, Select, Textarea } from "./field";

export const Errors = createContext<Record<string, string>>({});

/** Sends a form to a Server Action, keeps what was typed on error, and moves focus to the first problem. */
export function ActionForm({ action, children, submit, variant, className = "grid gap-4", confirm: question, resetOnSuccess, extra, inline }: {
  action: (data: FormData) => Promise<FormResult>; children?: React.ReactNode; submit: string; variant?: ComponentProps<typeof Button>["variant"]; className?: string; confirm?: string; resetOnSuccess?: boolean; extra?: () => Record<string, string>; inline?: boolean;
}) {
  const router = useRouter();
  const ref = useRef<HTMLFormElement>(null);
  const [result, setResult] = useState<FormResult | null>(null);
  const [pending, start] = useTransition();
  return (
    <Errors value={result?.fields ?? {}}>
      <form ref={ref} className={className} noValidate onSubmit={(e) => {
        e.preventDefault();
        if (question && !window.confirm(question)) return;
        const data = new FormData(e.currentTarget);
        for (const [k, v] of Object.entries(extra?.() ?? {})) data.set(k, v);
        start(async () => {
          const r = await action(data).catch((): FormResult => ({ ok: false, message: "Something went wrong. Please try again." }));
          if (r.redirect) return router.push(r.redirect);
          setResult(r);
          if (r.ok) { if (resetOnSuccess) ref.current?.reset(); router.refresh(); }
          else setTimeout(() => ref.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(), 0);
        });
      }}>
        {children}
        <div className={inline ? "" : "flex flex-wrap items-center gap-x-4 gap-y-2"}>
          <Button type="submit" variant={variant} size={inline ? "sm" : "md"} disabled={pending}>{pending ? "Saving…" : submit}</Button>
          {result?.message && <p role={result.ok ? "status" : "alert"} className={result.ok ? "text-sm font-semibold text-teal-dark" : "text-sm font-semibold text-[#b42318]"}>{result.message}</p>}
        </div>
      </form>
    </Errors>
  );
}
type Named = { name: string };
export function FInput(p: ComponentProps<typeof Input> & Named) { const e = useContext(Errors); return <Input {...p} error={e[p.name]} />; }
export function FSelect(p: ComponentProps<typeof Select> & Named) { const e = useContext(Errors); return <Select {...p} error={e[p.name]} />; }
export function FTextarea(p: ComponentProps<typeof Textarea> & Named) { const e = useContext(Errors); return <Textarea {...p} error={e[p.name]} />; }
export function FCheck({ name, label, defaultChecked, hint }: Named & { label: string; defaultChecked?: boolean; hint?: string }) {
  return <label className="flex min-h-11 cursor-pointer items-start gap-3 py-2"><input type="checkbox" name={name} defaultChecked={defaultChecked} className="mt-0.5 size-5 shrink-0 accent-navy" /><span className="font-semibold text-navy">{label}{hint && <span className="block text-sm font-normal text-muted">{hint}</span>}</span></label>;
}
