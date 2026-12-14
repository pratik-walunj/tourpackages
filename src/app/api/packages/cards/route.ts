import { cardSelect } from "@/features/catalogue/queries";
import { db } from "@/lib/db";

/** Cards for the wishlist and recently viewed lists, in the order requested. */
export async function GET(req: Request) {
  const ids = (new URL(req.url).searchParams.get("ids") ?? "").split(",").filter((x) => /^[a-z0-9]{10,40}$/.test(x)).slice(0, 50);
  const rows = ids.length ? await db.tourPackage.findMany({ where: { id: { in: ids }, status: "PUBLISHED" }, select: cardSelect }) : [];
  return Response.json(rows.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id)), { headers: { "Cache-Control": "private, max-age=60" } });
}
