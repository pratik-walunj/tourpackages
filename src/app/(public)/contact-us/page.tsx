import type { Metadata } from "next";
import Link from "next/link";
import { CallButton, WhatsAppButton } from "@/components/enquiry/buttons";
import { LazyEnquiryForm } from "@/components/enquiry/lazy-form";
import { JsonLd } from "@/components/seo/json-ld";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { buildMetadata } from "@/lib/seo/metadata";
import { organizationSchema, webPageSchema } from "@/lib/seo/schema";
import { getSettings } from "@/lib/settings";

export const revalidate = 3600;
const PATH = "/contact-us";
export const generateMetadata = (): Promise<Metadata> => buildMetadata({ title: "Contact Us", description: "Send a message, request a callback or get help with an existing booking.", path: PATH });

export default async function Contact() {
  const s = await getSettings();
  const rows = [["Phone", s.phone], ["Email", s.email], ["Office", s.address], ["Hours", s.hours]].filter(([, v]) => v);
  return (
    <div className="wrap pb-16 pt-5">
      <Breadcrumbs items={[{ label: "Contact us", href: PATH }]} />
      <div className="mt-3 grid grid-cols-[minmax(0,1fr)] gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] lg:gap-16">
        <div>
          <h1>Contact us</h1>
          <p className="mt-3 text-lg">Ask about a new trip, or get help with a booking you already have.</p>
          {rows.length > 0 ? <dl className="mt-8">{rows.map(([k, v]) => <div key={k} className="border-t border-line py-3"><dt className="text-sm text-muted">{k}</dt><dd className="whitespace-pre-line font-bold text-navy">{v}</dd></div>)}</dl>
            : <p className="mt-6 rounded-control bg-teal-tint p-4">Our phone number, email and office address will appear here once they are confirmed. Until then, please use the form or request a callback.</p>}
          <div className="mt-6 flex flex-wrap gap-3"><CallButton phone={s.phone} variant="navy" /><WhatsAppButton number={s.whatsapp} variant="outline" message="Hello, I have a question about a trip." /></div>
          <p className="mt-8">Already booked? <Link href="/account" className="link">Open your account</Link> or read <Link href="/customer-support" className="link">customer support</Link>.</p>
        </div>
        <div className="card h-fit p-5 sm:p-8"><h2 className="mb-5 text-2xl">Send a message</h2><LazyEnquiryForm type="CONTACT" minHeight={430} /></div>
      </div>
      <JsonLd data={[webPageSchema({ path: PATH, name: "Contact us", description: "Contact details and enquiry form", type: "ContactPage" }), organizationSchema(s)]} />
    </div>
  );
}
