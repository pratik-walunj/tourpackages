import Image from "next/image";
import { cn } from "@/lib/utils";

/** Fills its (relative, sized) parent. Falls back to a quiet pattern when no licensed photo exists. */
export function Photo({ src, alt, sizes, priority, className, quality = 60 }: { src: string | null | undefined; alt: string; sizes: string; priority?: boolean; className?: string; quality?: number }) {
  if (!src) return <div role="img" aria-label={`${alt} (photo to be added)`} className={cn("absolute inset-0 bg-[repeating-linear-gradient(135deg,#dfe9f0_0_14px,#e8eff5_14px_28px)]", className)} />;
  return <Image src={src} alt={alt} fill sizes={sizes} quality={quality} {...(priority ? { preload: true, fetchPriority: "high" as const, loading: "eager" as const } : {})} className={cn("object-cover", className)} />;
}
