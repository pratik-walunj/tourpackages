"use client";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useRef, useState } from "react";
import { Photo } from "@/components/shared/photo";
import { cn } from "@/lib/utils";

export function Gallery({ images }: { images: { src: string; alt: string }[] }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [i, setI] = useState(0);
  const [open, setOpen] = useState(false);
  if (!images.length) return <div className="relative aspect-[16/7] overflow-hidden rounded-card"><Photo src={null} alt="Tour" sizes="100vw" /></div>;
  const shown = images.slice(0, images.length >= 5 ? 5 : Math.min(images.length, 3));
  const step = (n: number) => setI((x) => (x + n + images.length) % images.length);
  const nav = "grid size-12 place-items-center rounded-full bg-white text-navy";
  return (
    <>
      <div className={cn("grid h-64 gap-2 overflow-hidden rounded-card sm:h-96 sm:grid-rows-2", shown.length === 2 && "sm:grid-cols-2", shown.length === 3 && "sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]", shown.length === 5 && "sm:grid-cols-[2fr_1fr_1fr]")}>
        {shown.map((m, k) => (
          <button key={m.src} type="button" aria-label={`View photo of ${m.alt}`} onClick={() => { setI(k); setOpen(true); ref.current?.showModal(); }}
            className={cn("relative overflow-hidden bg-line focus-visible:-outline-offset-4", (k === 0 || shown.length === 2) && "row-span-2", k > 0 && "hidden sm:block")}>
            <Photo src={m.src} alt={m.alt} priority={k === 0} sizes={k === 0 ? "(min-width:1280px) 640px, (min-width:640px) 60vw, 100vw" : "(min-width:640px) 25vw, 1px"} />
          </button>
        ))}
      </div>
      <dialog ref={ref} aria-label="Photos" onClose={() => setOpen(false)} onKeyDown={(e) => { if (e.key === "ArrowRight") step(1); if (e.key === "ArrowLeft") step(-1); }} className="m-0 h-dvh max-h-none w-full max-w-none bg-navy p-0 text-white">
        {open && (
          <div className="on-dark flex h-full flex-col">
            <div className="flex items-center justify-between p-3"><p aria-live="polite" className="px-2 font-semibold">{images[i].alt} ({i + 1} of {images.length})</p><button type="button" aria-label="Close photos" className={nav} onClick={() => ref.current?.close()}><X aria-hidden /></button></div>
            <div className="relative flex-1"><Photo src={images[i].src} alt={images[i].alt} sizes="100vw" quality={75} className="object-contain" /></div>
            {images.length > 1 && <div className="flex justify-center gap-4 p-3"><button type="button" aria-label="Previous photo" className={nav} onClick={() => step(-1)}><ChevronLeft aria-hidden /></button><button type="button" aria-label="Next photo" className={nav} onClick={() => step(1)}><ChevronRight aria-hidden /></button></div>}
          </div>
        )}
      </dialog>
    </>
  );
}
