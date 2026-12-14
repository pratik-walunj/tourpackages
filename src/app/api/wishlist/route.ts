import { z } from "zod";
import { sameOrigin } from "@/lib/api";
import { getUser } from "@/lib/auth/session";
import { db } from "@/lib/db";

const body = z.object({ id: z.string().min(1).max(40), saved: z.boolean() });

export async function POST(req: Request) {
  if (!sameOrigin(req)) return new Response(null, { status: 403 });
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return new Response(null, { status: 400 });
  const user = await getUser();
  if (!user) return new Response(null, { status: 204 });
  const { id: packageId, saved } = parsed.data;
  if (!saved) await db.wishlist.deleteMany({ where: { userId: user.id, packageId } });
  else if (await db.tourPackage.count({ where: { id: packageId, status: "PUBLISHED" } }))
    await db.wishlist.upsert({ where: { userId_packageId: { userId: user.id, packageId } }, update: {}, create: { userId: user.id, packageId } });
  return new Response(null, { status: 204 });
}
