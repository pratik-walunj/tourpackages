import { SITE_URL } from "@/config/site";
import type { Settings } from "@/lib/settings";

// Structured data mirrors what the page shows. Empty business fields are left out, never invented.
const abs = (p?: string | null) => (p ? (p.startsWith("http") ? p : SITE_URL + p) : undefined);
export const ORG_ID = `${SITE_URL}/#organization`;

export const organizationSchema = (s: Settings) => ({
  "@context": "https://schema.org", "@type": "TravelAgency", "@id": ORG_ID, name: s.name, url: SITE_URL, legalName: s.legalName || undefined, logo: abs(s.logoUrl), description: s.tagline || undefined,
  telephone: s.phone || undefined, email: s.email || undefined, address: s.address ? { "@type": "PostalAddress", streetAddress: s.address, addressCountry: "IN" } : undefined, sameAs: s.social.length ? s.social.map((x) => x.url) : undefined, areaServed: { "@type": "Country", name: "India" },
});
export const websiteSchema = (s: Settings) => ({ "@context": "https://schema.org", "@type": "WebSite", "@id": `${SITE_URL}/#website`, url: SITE_URL, name: s.name, inLanguage: "en-IN", publisher: { "@id": ORG_ID } });
export const webPageSchema = (p: { path: string; name: string; description: string; modified?: Date; type?: string }) => ({ "@context": "https://schema.org", "@type": p.type ?? "WebPage", url: SITE_URL + p.path, name: p.name, description: p.description, inLanguage: "en-IN", isPartOf: { "@id": `${SITE_URL}/#website` }, dateModified: p.modified?.toISOString() });
export const faqSchema = (faqs: { question: string; answer: string }[]) => ({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.question, acceptedAnswer: { "@type": "Answer", text: f.answer } })) });
export const destinationSchema = (d: { path: string; name: string; description: string; image?: string | null; lat?: number; lng?: number; within?: string; attractions?: string[] }) => ({
  "@context": "https://schema.org", "@type": "TouristDestination", name: d.name, description: d.description, url: SITE_URL + d.path, image: abs(d.image),
  geo: d.lat ? { "@type": "GeoCoordinates", latitude: d.lat, longitude: d.lng } : undefined, containedInPlace: d.within ? { "@type": "AdministrativeArea", name: d.within, containedInPlace: { "@type": "Country", name: "India" } } : { "@type": "Country", name: "India" },
  includesAttraction: d.attractions?.map((name) => ({ "@type": "TouristAttraction", name })),
});
export const tripSchema = (p: { path: string; name: string; description: string; image?: string | null; days: { title: string; description: string }[]; price?: number | null }) => ({
  "@context": "https://schema.org", "@type": "TouristTrip", name: p.name, description: p.description, url: SITE_URL + p.path, image: abs(p.image), provider: { "@id": ORG_ID },
  itinerary: { "@type": "ItemList", itemListElement: p.days.map((d, i) => ({ "@type": "ListItem", position: i + 1, name: d.title, description: d.description })) },
  offers: p.price ? { "@type": "Offer", price: p.price, priceCurrency: "INR", url: SITE_URL + p.path } : undefined, // verified prices only
});
export const articleSchema = (a: { path: string; title: string; description: string; image?: string | null; author: string; reviewer?: string | null; published?: Date | null; modified: Date; references: string[] }) => ({
  "@context": "https://schema.org", "@type": "Article", headline: a.title, description: a.description, image: abs(a.image), author: { "@type": "Organization", name: a.author }, publisher: { "@id": ORG_ID }, reviewedBy: a.reviewer ? { "@type": "Person", name: a.reviewer } : undefined,
  datePublished: a.published?.toISOString(), dateModified: a.modified.toISOString(), mainEntityOfPage: SITE_URL + a.path, citation: a.references.length ? a.references : undefined, inLanguage: "en-IN",
});
