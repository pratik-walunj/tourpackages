"use client";
import { MessageCircle, Phone } from "lucide-react";
import type { ComponentProps } from "react";
import { useSite, type EnquiryContext } from "@/components/layout/client-root";
import { Button } from "@/components/ui/button";
import { track } from "@/lib/analytics";

export function EnquireButton({ context, ...props }: ComponentProps<typeof Button> & { context?: EnquiryContext }) {
  const { openEnquiry } = useSite();
  return <Button {...props} onClick={() => openEnquiry(context)} />;
}

/** Uses the configured numbers. Without a number, it offers a callback instead of showing a dead link. */
export function CallButton({ phone, context, children, ...props }: ComponentProps<typeof Button> & { phone: string; context?: EnquiryContext }) {
  if (!phone) return <EnquireButton {...props} context={{ ...context, type: "CALLBACK", title: undefined }}><Phone aria-hidden />{children ?? "Request a callback"}</EnquireButton>;
  return <Button {...props} asChild><a href={`tel:${phone.replace(/[^\d+]/g, "")}`} onClick={() => track("phone_clicked", { destination: context?.destination })}><Phone aria-hidden />{children ?? "Call us"}</a></Button>;
}

export function WhatsAppButton({ number, message, children, ...props }: ComponentProps<typeof Button> & { number: string; message: string }) {
  if (!number) return null;
  return <Button {...props} asChild><a href={`https://wa.me/${number}?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener" onClick={() => track("whatsapp_clicked", { message })}><MessageCircle aria-hidden />{children ?? "WhatsApp"}</a></Button>;
}
