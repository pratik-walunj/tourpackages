import "server-only";
import { cache } from "react";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";

const LIVE = { bookable: true, status: "PUBLISHED", slug: { not: null } } as const;
const hotelInclude = { rooms: { orderBy: { sortOrder: "asc" } }, destination: { select: { name: true, slug: true, state: { select: { slug: true, shortName: true } } } } } satisfies Prisma.HotelInclude;
export type HotelData = Prisma.HotelGetPayload<{ include: typeof hotelInclude }>;

/** A hotel without any room rate cannot be priced, so it is not listed. */
export const getHotels = cache((take = 200) => db.hotel.findMany({ where: { ...LIVE, rooms: { some: {} } }, include: hotelInclude, orderBy: [{ isDemo: "asc" }, { createdAt: "asc" }], take }));
export const getHotel = cache((slug: string) => db.hotel.findFirst({ where: { ...LIVE, slug, rooms: { some: {} } }, include: hotelInclude }));
export const getVehicles = cache(() => db.vehicle.findMany({ where: LIVE, orderBy: { seats: "asc" } }));
export const getVehicle = cache((slug: string) => db.vehicle.findFirst({ where: { ...LIVE, slug } }));
