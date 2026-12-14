import type { Metadata } from "next";
import { ResetForm } from "@/components/account/auth-form";

export const metadata: Metadata = { title: "Set a New Password", robots: { index: false } };
export default function ResetPassword() {
  return <div className="wrap max-w-lg py-12 lg:py-16"><h1 className="text-3xl">Set a new password</h1><p className="mt-2 text-muted">This signs you out on every device.</p><div className="card mt-7 p-6 sm:p-8"><ResetForm /></div></div>;
}
