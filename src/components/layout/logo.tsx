import Link from "next/link";
import { cn } from "@/lib/utils";

export function Logo({ name, logoUrl, dark }: { name: string; logoUrl: string; dark?: boolean }) {
  const [first, ...rest] = name.split(" ");
  return (
    <Link href="/" className="flex min-h-11 shrink-0 items-center gap-2.5">
      {/* eslint-disable-next-line @next/next/no-img-element -- admin-supplied logo, unknown dimensions */}
      {logoUrl ? <img src={logoUrl} alt={name} className="h-9 w-auto" /> : (
        <>
          {/* Placeholder mark: a route between three stops. Replace it from Admin > Website settings. */}
          <svg viewBox="0 0 32 32" className="size-8" aria-hidden><path d="M7 25C7 16 25 18 25 8" fill="none" stroke={dark ? "#fff" : "#0f2742"} strokeWidth="2.5" strokeDasharray="1 4.6" strokeLinecap="round" /><circle cx="7" cy="25" r="4" fill="#087f8c" /><circle cx="25" cy="7" r="5" fill="#f97316" /></svg>
          <span className={cn("leading-none", dark ? "text-white" : "text-navy")}><span className="block text-lg font-extrabold tracking-tight">{rest.length > 1 ? `${first} ${rest[0]}` : first}</span><span className="block text-xs font-semibold opacity-80">{(rest.length > 1 ? rest.slice(1) : rest).join(" ")}</span></span>
        </>
      )}
    </Link>
  );
}
