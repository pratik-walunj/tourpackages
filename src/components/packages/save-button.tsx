"use client";
import { Heart } from "lucide-react";
import { useSite } from "@/components/layout/client-root";
import { cn } from "@/lib/utils";

export function SaveButton({ id, title, withLabel }: { id: string; title: string; withLabel?: boolean }) {
  const { saved, toggleSaved } = useSite();
  const on = saved.includes(id);
  return (
    <button type="button" aria-pressed={on} aria-label={withLabel ? undefined : `Save ${title}`} onClick={() => toggleSaved(id)}
      className={withLabel ? "inline-flex min-h-11 items-center gap-2 font-bold text-navy hover:underline" : "grid size-11 place-items-center rounded-full bg-white text-navy shadow-card hover:text-orange-dark"}>
      <Heart aria-hidden className={cn("size-5", on && "fill-orange text-orange")} />{withLabel && (on ? "Saved" : "Save")}
    </button>
  );
}
