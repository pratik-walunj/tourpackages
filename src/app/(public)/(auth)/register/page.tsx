import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { RegisterForm } from "@/components/account/auth-form";
import { getUser } from "@/lib/auth/session";
import { safeNext } from "@/lib/form";

export const metadata: Metadata = { title: "Create an Account", robots: { index: false } };

export default async function Register({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next, "/account");
  if (await getUser()) redirect(next);
  return (
    <div className="wrap max-w-lg py-12 lg:py-16"><h1 className="text-3xl">Create an account</h1><p className="mt-2 text-muted">Keep your saved tours, travellers and bookings together.</p>
      <div className="card mt-7 p-6 sm:p-8"><RegisterForm next={next} /></div>
      <p className="mt-5">Already registered? <Link className="link" href={`/login?next=${encodeURIComponent(next)}`}>Sign in</Link>. See our <Link className="link" href="/privacy-policy">privacy policy</Link>.</p></div>
  );
}
