import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/account/auth-form";
import { getUser } from "@/lib/auth/session";
import { safeNext } from "@/lib/form";

export const metadata: Metadata = { title: "Sign In", robots: { index: false } };

export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next, "/account");
  const user = await getUser();
  if (user) redirect(user.role ? "/admin" : next);
  return (
    <div className="wrap max-w-lg py-12 lg:py-16"><h1 className="text-3xl">Sign in</h1><p className="mt-2 text-muted">See your enquiries, quotations, bookings and saved tours.</p>
      <div className="card mt-7 p-6 sm:p-8"><LoginForm next={next} /></div>
      <p className="mt-5">New here? <Link className="link" href={`/register?next=${encodeURIComponent(next)}`}>Create an account</Link>. You can also enquire and book as a guest.</p>
      <p className="mt-2 text-muted">Forgotten your password? <Link className="link" href="/contact-us">Contact us</Link> and we will help you back in.</p></div>
  );
}
