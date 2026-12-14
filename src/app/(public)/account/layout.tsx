import type { Metadata } from "next";
import { AccountNav } from "@/components/account/account-nav";
import { ActionForm } from "@/components/ui/action-form";
import { logout } from "@/features/customers/actions";
import { requireCustomer } from "@/lib/auth/session";

export const metadata: Metadata = { title: "My Account", robots: { index: false, follow: false } };

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const user = await requireCustomer();
  return (
    <div className="wrap grid gap-8 py-8 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-12 lg:py-12">
      <aside><p className="text-sm text-muted">Signed in as</p><p className="break-words font-extrabold text-navy">{user.name}</p><AccountNav /><ActionForm action={logout} submit="Sign out" variant="ghost" className="mt-2" /></aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
