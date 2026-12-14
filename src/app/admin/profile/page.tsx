import type { Metadata } from "next";
import { Details, Heading, Panel } from "@/components/admin/ui";
import { ActionForm, FInput } from "@/components/ui/action-form";
import { changePassword } from "@/features/customers/actions";
import { requireStaff } from "@/lib/auth/session";

export const metadata: Metadata = { title: "My profile" };
export default async function Profile() {
  const user = await requireStaff();
  return <><Heading title="My profile" /><div className="max-w-xl space-y-6"><Panel title="Account"><Details items={[["Name", user.name], ["Email", user.email], ["Role", user.role]]} /></Panel><Panel title="Change password"><ActionForm action={changePassword} submit="Change password" variant="navy" resetOnSuccess><FInput name="current" label="Current password" type="password" autoComplete="current-password" /><FInput name="password" label="New password" type="password" autoComplete="new-password" hint="At least 12 characters" /></ActionForm></Panel></div></>;
}
