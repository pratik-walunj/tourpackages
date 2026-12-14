import { CallButton, EnquireButton, WhatsAppButton } from "@/components/enquiry/buttons";
import type { EnquiryContext } from "@/components/layout/client-root";

/** Fixed contact bar on phones. The spacer keeps the footer readable above it. */
export function MobileBar({ phone, whatsapp, message, context }: { phone: string; whatsapp: string; message: string; context: EnquiryContext }) {
  return (
    <>
      <div data-mobile-bar className="no-print fixed inset-x-0 bottom-0 z-30 flex gap-2 border-t border-line bg-white px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] lg:hidden">
        <CallButton phone={phone} variant="outline" className="flex-1 px-2" context={context}>{phone ? "Call" : "Callback"}</CallButton>
        <WhatsAppButton number={whatsapp} variant="outline" className="flex-1 px-2" message={message} />
        <EnquireButton className="flex-[1.4] px-2" context={context}>Enquire Now</EnquireButton>
      </div>
    </>
  );
}
