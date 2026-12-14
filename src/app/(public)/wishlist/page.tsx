import type { Metadata } from "next";
import { WishlistView } from "@/components/packages/saved-list";
import { Breadcrumbs } from "@/components/shared/breadcrumbs";
import { buildMetadata } from "@/lib/seo/metadata";

export const generateMetadata = (): Promise<Metadata> => buildMetadata({ title: "Saved Tours", description: "Tours you have saved on this device.", path: "/wishlist", noindex: true });

export default function Wishlist() {
  return <div className="wrap pb-16 pt-5"><Breadcrumbs items={[{ label: "Saved tours", href: "/wishlist" }]} /><h1 className="mt-3">Saved tours</h1><p className="lede mb-8 mt-2">Saved on this device. Sign in to keep them in your account too.</p><WishlistView /></div>;
}
