import type { Metadata } from "next";
import Link from "next/link";
import { AdminNav, type NavGroup } from "@/components/admin/admin-nav";
import { ActionForm } from "@/components/ui/action-form";
import { RESOURCES } from "@/features/admin/resources";
import { logout } from "@/features/customers/actions";
import type { Permission } from "@/lib/auth/permissions";
import { requireStaff } from "@/lib/auth/session";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: { default: "Admin", template: "%s | Admin" }, robots: { index: false, follow: false } };

type Link3 = [string, string, Permission];
const MENU: [string, (string | Link3)[]][] = [
  ["Sales", [["Enquiries", "enquiries", "leads.manage"], ["Quotations", "quotations", "quotes.manage"], ["Support", "support", "leads.manage"], ["Customers", "customers", "customers.view"]]],
  ["Bookings", [["Bookings", "bookings", "bookings.manage"], ["Payments and refunds", "payments", "payments.manage"], "departures", "coupons"]],
  ["Tours", ["packages", "categories", "hotels", "vehicles", "add-ons", "cities"]],
  ["Places", ["destinations", "states", "regions"]],
  ["Content", ["homepage", "guides", "pages", "origin-pages", "faqs", "reviews", ["Media", "media", "content.manage"]]],
  ["Search", ["seo", "redirects"]],
  ["System", [["Website settings", "settings", "settings.manage"], ["Staff and roles", "staff", "staff.manage"], ["CRM and webhooks", "integrations", "audit.view"], ["Audit log", "audit", "audit.view"]]],
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const [user, s] = await Promise.all([requireStaff(), getSettings()]);
  const groups: NavGroup[] = [{ title: "Overview", items: [{ label: "Dashboard", href: "/admin" }] }];
  for (const [title, entries] of MENU) {
    const items = entries.map((e): Link3 => (typeof e === "string" ? [RESOURCES[e].label, e, RESOURCES[e].permission] : e)).filter(([, , p]) => user.permissions.has(p)).map(([label, path]) => ({ label, href: `/admin/${path}` }));
    if (items.length) groups.push({ title, items });
  }
  return (
    <div className="lg:grid lg:min-h-dvh lg:grid-cols-[15rem_minmax(0,1fr)]">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded-control focus:bg-white focus:px-4 focus:py-2">Skip to content</a>
      <aside className="on-dark bg-navy px-3 py-3 lg:sticky lg:top-0 lg:h-dvh lg:overflow-y-auto">
        <Link href="/admin" className="block px-3 pt-2 font-extrabold text-white">{s.name}</Link>
        <AdminNav groups={groups} />
      </aside>
      <div className="min-w-0">
        <header className="flex flex-wrap items-center justify-end gap-x-5 border-b border-line bg-white px-4 py-1.5 sm:px-8">
          <Link href="/" className="link">View website</Link><Link href="/admin/profile" className="link">{user.name}</Link><span className="text-sm text-muted">{user.role}</span><ActionForm action={logout} submit="Sign out" variant="ghost" inline />
        </header>
        <main id="main" className="px-4 py-6 sm:px-8 sm:py-8">{children}</main>
      </div>
    </div>
  );
}
