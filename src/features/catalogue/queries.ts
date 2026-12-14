import "server-only";
import { cache } from "react";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { todayInIndia } from "@/lib/utils";

const PUB = { status: "PUBLISHED" } as const;
export const faqSelect = { where: PUB, orderBy: { sortOrder: "asc" }, select: { question: true, answer: true } } as const;

export const cardSelect = {
  id: true, slug: true, title: true, nights: true, summary: true, image: true, meals: true, transport: true, hotelCategory: true, style: true, fromPriceInr: true, priceVerified: true, isDemo: true,
  fixedDeparture: true, bestMonths: true, updatedAt: true,
  state: { select: { slug: true, shortName: true } },
  destinations: { orderBy: { position: "asc" }, select: { nights: true, destination: { select: { name: true, slug: true } } } },
  categories: { where: { group: "style" }, orderBy: { sortOrder: "asc" }, take: 1, select: { name: true } },
} satisfies Prisma.TourPackageSelect;
export type PackageCardData = Prisma.TourPackageGetPayload<{ select: typeof cardSelect }>;

export const destinationCard = {
  id: true, slug: true, name: true, summary: true, image: true, bestMonths: true, minDays: true, maxDays: true, interests: true, lat: true, lng: true,
  state: { select: { slug: true, shortName: true, region: { select: { slug: true } } } },
  _count: { select: { packages: { where: { package: PUB } } } },
} satisfies Prisma.DestinationSelect;
export type DestinationCardData = Prisma.DestinationGetPayload<{ select: typeof destinationCard }>;

const livePlace = { status: "PUBLISHED", state: PUB } as const;

export const getRegions = cache(() =>
  db.region.findMany({ where: PUB, orderBy: { sortOrder: "asc" }, include: { states: { where: PUB, orderBy: [{ featured: "desc" }, { name: "asc" }], select: { slug: true, name: true, shortName: true, kind: true, tagline: true, image: true, featured: true, _count: { select: { destinations: { where: PUB } } } } } } }));

export const getCategories = cache((group: string) =>
  db.tourCategory.findMany({ where: { ...PUB, group }, orderBy: { sortOrder: "asc" }, select: { slug: true, name: true, path: true, tagline: true, image: true, featured: true, guidance: true, _count: { select: { packages: { where: PUB } } } } }));

export const getCategoryByPath = cache((path: string) =>
  db.tourCategory.findFirst({ where: { ...PUB, path }, include: { faqs: faqSelect } }));

export const getState = cache((slug: string) =>
  db.state.findFirst({ where: { ...PUB, slug }, include: { region: true, faqs: faqSelect, destinations: { where: PUB, orderBy: { priority: "desc" }, select: destinationCard } } }));

export const getDestination = cache((state: string, slug: string) =>
  db.destination.findFirst({
    where: { ...livePlace, slug, state: { ...PUB, slug: state } },
    include: { state: { include: { region: true } }, attractions: { where: PUB, orderBy: { sortOrder: "asc" } }, faqs: faqSelect, posts: { where: PUB, select: { slug: true, title: true, excerpt: true } } },
  }));

export const getAllPlaces = cache(() => db.destination.findMany({ where: livePlace, orderBy: [{ trending: "desc" }, { packages: { _count: "desc" } }, { priority: "desc" }, { name: "asc" }], select: destinationCard }));

export const getPackages = cache((where: Prisma.TourPackageWhereInput, take = 12) =>
  db.tourPackage.findMany({ where: { AND: [PUB, where] }, orderBy: [{ featured: "desc" }, { publishedAt: "desc" }], take, select: cardSelect }));

export const getPackage = cache((slug: string) =>
  db.tourPackage.findFirst({
    where: { ...PUB, slug },
    include: {
      state: true, faqs: faqSelect, hotels: { where: PUB, orderBy: { location: "asc" } }, vehicles: { where: PUB, orderBy: { seats: "asc" } }, addOns: { where: PUB, orderBy: { priceInr: "asc" } },
      destinations: { orderBy: { position: "asc" }, include: { destination: { include: { state: true } } } }, days: { orderBy: { dayNumber: "asc" } }, categories: { where: PUB }, pricing: { orderBy: { twinInr: "asc" } },
      departures: { where: { ...PUB, bookingCloses: { gte: todayInIndia() } }, orderBy: { startDate: "asc" }, include: { availability: true } },
      reviews: { where: { status: "APPROVED" }, orderBy: { createdAt: "desc" }, take: 10 }, departureCities: { where: PUB, select: { name: true } },
    },
  }));
export type PackageDetail = NonNullable<Awaited<ReturnType<typeof getPackage>>>;

export const getDepartures = cache((take = 50) =>
  db.departureDate.findMany({ where: { ...PUB, bookingCloses: { gte: todayInIndia() }, package: PUB }, orderBy: { startDate: "asc" }, take, include: { availability: true, package: { select: cardSelect } } }));

export const getPosts = cache((where: Prisma.BlogPostWhereInput = {}, take = 50) =>
  db.blogPost.findMany({ where: { AND: [PUB, where] }, orderBy: [{ publishedAt: "desc" }, { title: "asc" }], take, select: { slug: true, title: true, excerpt: true, image: true, type: true, updatedAt: true } }));

export const getDepartureCities = cache(() => db.departureCity.findMany({ where: PUB, orderBy: { name: "asc" } }));

export const getOriginPages = cache((where: Prisma.OriginPageWhereInput = {}) =>
  db.originPage.findMany({ where: { AND: [PUB, where] }, include: { city: true }, orderBy: { title: "asc" } }));

export const seatsLeft = (a: { seatsTotal: number; seatsHeld: number; seatsBooked: number } | null) => (a ? Math.max(0, a.seatsTotal - a.seatsHeld - a.seatsBooked) : 0);
