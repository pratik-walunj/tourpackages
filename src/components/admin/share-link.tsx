"use client";
import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";

/** A private customer link. Anyone who has it can open the record, so staff share it directly. */
export function ShareLink({ url, phone, email, message, subject }: { url: string; phone?: string | null; email?: string | null; message: string; subject: string }) {
  const [copied, setCopied] = useState(false);
  const text = `${message}\n${url}`;
  return (
    <div><p className="text-sm text-muted">Private link. Send it only to this customer.</p>
      <input readOnly value={url} aria-label="Private customer link" onFocus={(e) => e.target.select()} className="field mt-2 text-sm" />
      <div className="mt-3 flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={async () => { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000); }}>{copied ? <Check aria-hidden /> : <Copy aria-hidden />}{copied ? "Copied" : "Copy link"}</Button>
        {phone && <a className={buttonVariants({ variant: "outline", size: "sm" })} target="_blank" rel="noopener noreferrer" href={`https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`}>Send on WhatsApp</a>}
        {email && <a className={buttonVariants({ variant: "outline", size: "sm" })} href={`mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`}>Send by email</a>}
      </div></div>
  );
}
