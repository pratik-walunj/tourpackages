"use client";
import { useEffect } from "react";
import { Button, buttonVariants } from "@/components/ui/button";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <main className="wrap py-24">
      <h1>Something went wrong</h1>
      <p className="mt-3 max-w-prose text-lg">The page could not be loaded. Please try again in a moment.{error.digest && <span className="mt-2 block text-sm text-muted">Reference: {error.digest}</span>}</p>
      {/* A full page load is intended here, to leave the broken state. */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <div className="mt-6 flex gap-3"><Button onClick={reset}>Try again</Button><a href="/" className={buttonVariants({ variant: "outline" })}>Go to homepage</a></div>
    </main>
  );
}
