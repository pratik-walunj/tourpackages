import { cn, MONTHS, monthRanges } from "@/lib/utils";

/** Twelve cells, one per month. Filled cells are the recommended months. */
export function SeasonStrip({ months, className, dark = false, labels = true }: { months: number[]; className?: string; dark?: boolean; labels?: boolean }) {
  return (
    <div role="img" aria-label={`Best months: ${monthRanges(months)}`} className={cn("grid grid-cols-12 gap-[3px]", className)}>
      {MONTHS.map((m, i) => {
        const on = months.includes(i + 1);
        return (
          <span key={m} aria-hidden className="text-center">
            <span className={cn("block h-1.5 rounded-full", on ? "bg-orange" : dark ? "bg-white/20" : "bg-line")} />
            {labels && <span className={cn("mt-1 block text-[0.6875rem] leading-none", on ? (dark ? "font-bold text-white" : "font-bold text-navy") : dark ? "text-white/75" : "text-muted")}>{m[0]}</span>}
          </span>
        );
      })}
    </div>
  );
}
