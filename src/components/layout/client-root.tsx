"use client";
import dynamic from "next/dynamic";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { X } from "lucide-react";
import { captureAttribution } from "@/lib/analytics/attribution";
import { track } from "@/lib/analytics";
import { Consent } from "./consent";

const EnquiryForm = dynamic(() => import("@/components/enquiry/enquiry-form").then((m) => m.EnquiryForm), { ssr: false, loading: () => <div className="h-96 animate-pulse rounded-card bg-canvas" aria-label="Loading form" /> });

export type EnquiryContext = { type?: "QUICK" | "PACKAGE" | "QUOTE" | "CALLBACK"; destination?: string; packageId?: string; title?: string };
type Ctx = { openEnquiry: (c?: EnquiryContext) => void; saved: string[]; toggleSaved: (id: string) => void };
const ClientCtx = createContext<Ctx>({ openEnquiry: () => {}, saved: [], toggleSaved: () => {} });
export const useSite = () => useContext(ClientCtx);

const SAVED = "saved-packages";
const read = () => { try { const v = JSON.parse(localStorage.getItem(SAVED) ?? "[]"); return Array.isArray(v) ? (v as string[]) : []; } catch { return []; } };

export function ClientRoot({ children }: { children: React.ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [ctx, setCtx] = useState<EnquiryContext | null>(null);
  const [saved, setSaved] = useState<string[]>([]);

  useEffect(() => {
    captureAttribution();
    const sync = () => setSaved(read());
    sync();
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  const openEnquiry = useCallback((c: EnquiryContext = {}) => {
    setCtx({ ...c });
    dialog.current?.showModal();
    track("enquiry_started", { destination: c.destination, type: c.type ?? "QUICK" });
  }, []);
  const toggleSaved = useCallback((id: string) => {
    const now = read();
    const adding = !now.includes(id);
    const next = adding ? [id, ...now].slice(0, 60) : now.filter((x) => x !== id);
    try { localStorage.setItem(SAVED, JSON.stringify(next)); } catch { /* storage blocked */ }
    setSaved(next);
    if (adding) track("wishlist_added", { package_id: id });
    // Signed-in customers also keep the change in their account. Guests receive a 204.
    void fetch("/api/wishlist", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, saved: adding }) }).catch(() => {});
  }, []);

  const value = useMemo(() => ({ openEnquiry, saved, toggleSaved }), [openEnquiry, saved, toggleSaved]);
  const heading = ctx?.title ?? (ctx?.type === "CALLBACK" ? "Request a callback" : ctx?.type === "QUOTE" ? "Get a free quote" : "Plan your trip with us");
  return (
    <ClientCtx value={value}>
      {children}
      <dialog ref={dialog} aria-labelledby="enquiry-title" onClose={() => setCtx(null)} onClick={(e) => { if (e.target === dialog.current) dialog.current?.close(); }}
        className="max-h-[92dvh] w-[min(34rem,calc(100vw-1.5rem))] overflow-y-auto rounded-card bg-white p-0 shadow-lift">
        <div className="p-5 sm:p-7">
          <div className="mb-4 flex items-start justify-between gap-4">
            <h2 id="enquiry-title" className="text-xl">{heading}</h2>
            <button type="button" aria-label="Close" onClick={() => dialog.current?.close()} className="-mr-2 -mt-2 grid size-11 shrink-0 place-items-center rounded-full hover:bg-canvas"><X className="size-5" aria-hidden /></button>
          </div>
          {ctx && <EnquiryForm type={ctx.type ?? "QUICK"} destination={ctx.destination} packageId={ctx.packageId} />}
        </div>
      </dialog>
      <Consent />
    </ClientCtx>
  );
}
