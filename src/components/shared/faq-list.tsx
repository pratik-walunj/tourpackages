import { Plus } from "lucide-react";

export function FaqList({ items }: { items: { question: string; answer: string }[] }) {
  return (
    <div className="divide-y divide-line border-y border-line">
      {items.map((f) => (
        <details key={f.question} className="group">
          <summary className="flex min-h-14 items-center justify-between gap-4 py-3 font-bold text-navy">
            {f.question}<Plus aria-hidden className="size-5 shrink-0 text-teal transition-transform group-open:rotate-45" />
          </summary>
          <p className="max-w-[70ch] pb-5 text-ink">{f.answer}</p>
        </details>
      ))}
    </div>
  );
}
