import { cn, inr } from "@/lib/utils";

/** A price is labelled "Sample" until the business has verified it. */
export function Price({ amount, verified, large, className }: { amount: number | null; verified: boolean; large?: boolean; className?: string }) {
  if (!amount) return <p className={cn("font-bold text-navy", className)}>Price on request</p>;
  return (
    <p className={cn("leading-tight", className)}>
      <span className="block text-xs text-muted">{verified ? "From" : "Sample price from"}</span>
      <span className={cn("font-extrabold text-navy", large ? "text-3xl" : "text-xl")}>{inr(amount)}</span>
      <span className="block text-xs text-muted">per adult, twin sharing</span>
    </p>
  );
}
