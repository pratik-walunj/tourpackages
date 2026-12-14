import type { Metadata } from "next";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import PublicLayout from "./(public)/layout";

export const metadata: Metadata = { title: "Page not found", robots: { index: false } };

export default function NotFound() {
  return (
    <PublicLayout>
      <div className="wrap py-20 lg:py-28">
        <p className="font-bold text-teal-dark">Error 404</p>
        <h1 className="mt-2">We could not find that page</h1>
        <p className="mt-3 max-w-prose text-lg">It may have moved, or the address may be mistyped.</p>
        <form action="/search" role="search" className="mt-7 flex max-w-xl gap-2"><label htmlFor="nf-q" className="sr-only">Search the site</label><input id="nf-q" name="q" type="search" placeholder="Search a place or tour" className="field" /><button className={buttonVariants()}>Search</button></form>
        <ul className="mt-8 flex flex-wrap gap-x-8 gap-y-2">{[["Explore India", "/destinations"], ["Tour packages", "/tour-packages"], ["Travel guides", "/travel-guides"], ["Contact us", "/contact-us"]].map(([l, h]) => <li key={h}><Link href={h} className="link inline-flex min-h-11 items-center">{l}</Link></li>)}</ul>
      </div>
    </PublicLayout>
  );
}
