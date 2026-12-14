"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useSite } from "@/components/layout/client-root";
import { buttonVariants } from "@/components/ui/button";
import type { PackageCardData } from "@/features/catalogue/queries";
import { PackageGrid } from "./package-card";
import { readRecent } from "./package-tools";

async function cards(ids: string[]): Promise<PackageCardData[]> {
  if (!ids.length) return [];
  const r = await fetch(`/api/packages/cards?ids=${ids.join(",")}`);
  if (!r.ok) throw new Error(String(r.status));
  return r.json();
}

export function WishlistView() {
  const { saved } = useSite();
  const [items, setItems] = useState<PackageCardData[] | null>(null);
  const [failed, setFailed] = useState(false);
  const key = saved.join(",");
  useEffect(() => {
    let live = true;
    cards(key ? key.split(",") : []).then((x) => { if (live) setItems(x); }, () => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [key]);
  if (failed) return <p role="alert">We could not load your saved tours. Please refresh the page.</p>;
  if (!items) return <p role="status" className="min-h-72 text-muted">Loading your saved tours…</p>;
  if (!items.length) return (
    <div className="card p-8">
      <h2 className="text-xl">Nothing saved yet</h2>
      <p className="mt-2 max-w-prose text-muted">Use the heart on any tour to keep it here while you compare.</p>
      <Link href="/tour-packages" className={`${buttonVariants()} mt-5`}>Browse tour packages</Link>
    </div>
  );
  return <PackageGrid items={items} heading="h2" />;
}

export function RecentlyViewed({ exclude }: { exclude?: string }) {
  const [items, setItems] = useState<PackageCardData[]>([]);
  useEffect(() => { cards(readRecent().filter((x) => x !== exclude).slice(0, 3)).then(setItems, () => {}); }, [exclude]);
  if (!items.length) return null;
  return <section className="section wrap"><h2 className="mb-7">Recently viewed</h2><PackageGrid items={items} /></section>;
}
