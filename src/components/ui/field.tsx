import { useId } from "react";
import { cn } from "@/lib/utils";

type Base = { label: string; error?: string; hint?: string; className?: string };

function Shell({ id, label, error, hint, className, required, children }: Base & { id: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-sm font-semibold text-navy">
        {label}{required === false && <span className="font-normal text-muted"> (optional)</span>}
      </label>
      {children}
      {hint && !error && <p id={`${id}-hint`} className="mt-1 text-sm text-muted">{hint}</p>}
      {error && <p id={`${id}-error`} role="alert" className="mt-1 text-sm font-medium text-[#b42318]">{error}</p>}
    </div>
  );
}
const aria = (id: string, error?: string, hint?: string) => ({ "aria-invalid": !!error, "aria-describedby": error ? `${id}-error` : hint ? `${id}-hint` : undefined });

export function Input({ label, error, hint, className, optional, ...props }: Base & { optional?: boolean } & React.ComponentProps<"input">) {
  const auto = useId(); const id = props.id ?? auto;
  return <Shell {...{ id, label, error, hint, className }} required={optional ? false : undefined}><input id={id} className="field" {...aria(id, error, hint)} {...props} /></Shell>;
}
export function Select({ label, error, hint, className, optional, children, ...props }: Base & { optional?: boolean } & React.ComponentProps<"select">) {
  const auto = useId(); const id = props.id ?? auto;
  return <Shell {...{ id, label, error, hint, className }} required={optional ? false : undefined}><select id={id} className={cn("field")} {...aria(id, error, hint)} {...props}>{children}</select></Shell>;
}
export function Textarea({ label, error, hint, className, optional, ...props }: Base & { optional?: boolean } & React.ComponentProps<"textarea">) {
  const auto = useId(); const id = props.id ?? auto;
  return <Shell {...{ id, label, error, hint, className }} required={optional ? false : undefined}><textarea id={id} rows={4} className="field" {...aria(id, error, hint)} {...props} /></Shell>;
}
