import type { Metadata } from "next";
import { Heading, Panel, Details } from "@/components/admin/ui";
import { ActionForm, FInput, FSelect, FTextarea } from "@/components/ui/action-form";
import { SITE_INDEXABLE } from "@/config/site";
import { saveSettings } from "@/features/admin/operations";
import { requireStaff } from "@/lib/auth/session";
import { crmAdapter } from "@/lib/crm";
import { db } from "@/lib/db";
import { paymentProvider } from "@/lib/payments";

export const metadata: Metadata = { title: "Website settings" };
const GROUPS: Record<string, string> = { brand: "Brand", contact: "Contact details", social: "Social media", trust: "Registrations and memberships", site: "Website", booking: "Booking rules" };
const LONG = ["trust.registrations", "contact.address"];
export default async function SettingsPage() {
  await requireStaff("settings.manage");
  const rows = await db.siteSetting.findMany({ orderBy: { key: "asc" } });
  const groups = [...new Set([...Object.keys(GROUPS), ...rows.map((r) => r.group)])].filter((g) => rows.some((r) => r.group === g));
  const provider = paymentProvider()?.name;
  return (
    <><Heading title="Website settings" />
      <ActionForm action={saveSettings} submit="Save settings" className="space-y-6">
        {groups.map((g) => <Panel key={g} title={GROUPS[g] ?? g}>{g === "trust" && <p className="mb-4 text-muted">List only registrations you can prove. They appear on the website exactly as written.</p>}
          <div className="grid items-start gap-4 sm:grid-cols-2">{rows.filter((r) => r.group === g).map((r) => r.key === "site.demoMode"
            ? <FSelect key={r.key} name={r.key} label="Sample-data notice" defaultValue={r.value}><option value="true">Show</option><option value="false">Hide</option></FSelect>
            : LONG.includes(r.key) ? <FTextarea key={r.key} name={r.key} label={r.label} defaultValue={r.value} rows={3} className="sm:col-span-2" /> : <FInput key={r.key} name={r.key} label={r.label} defaultValue={r.value} />)}</div></Panel>)}
      </ActionForm>
      <div className="mt-8"><Panel title="Set on the server"><p className="mb-4 text-muted">These come from environment variables, so keys never reach a browser.</p><Details items={[["Search engine indexing", SITE_INDEXABLE ? "Allowed" : "Blocked"], ["Payment gateway", provider === "mock" ? "Test gateway, no real money" : provider === "razorpay" ? "Razorpay" : "Not connected"], ["Travel CRM", crmAdapter()?.name ?? "Not connected"], ["Password reset links", process.env.AUTH_SECRET ? "Available" : "AUTH_SECRET is missing"]]} /></Panel></div></>
  );
}
