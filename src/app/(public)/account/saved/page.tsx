import { Empty } from "@/components/account/lists";
import { PackageGrid } from "@/components/packages/package-card";
import { cardSelect } from "@/features/catalogue/queries";
import { requireCustomer } from "@/lib/auth/session";
import { db } from "@/lib/db";

export default async function Saved() {
  const user = await requireCustomer("/account/saved");
  const items = await db.wishlist.findMany({ where: { userId: user.id, package: { status: "PUBLISHED" } }, orderBy: { createdAt: "desc" }, select: { package: { select: cardSelect } } });
  return <><h1 className="mb-6 text-3xl">Saved tours</h1>{items.length ? <PackageGrid items={items.map((x) => x.package)} heading="h2" /> : <Empty title="Nothing saved yet" text="Use the heart on any tour to keep it here." href="/tour-packages" label="Browse tour packages" />}</>;
}
