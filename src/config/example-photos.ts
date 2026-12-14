/**
 * Real photos used on sample hotels and on vehicle types until the business adds its own.
 * `alt` says what the photo really shows. It is also the visible caption, so nobody takes it for the hotel on offer.
 * `blur` lists areas to hide (number plates, phone numbers) as fractions of the original: x, y, width, height.
 * Fetch with: npx tsx scripts/fetch-example-photos.mts
 */
export type ExamplePhoto = { file: string; alt: string; author?: string; blur?: [number, number, number, number][] };

export const hotelPhotos: Record<string, ExamplePhoto> = {
  somnath: { file: "In the room at last- it isn't as beautiful as it looks here (44223907672).jpg", alt: "Hotel room in Chandigarh" },
  dwarka: { file: "Hotel beds.jpg", alt: "Double bed in an Indian hotel" },
  ujjain: { file: "Hotel room in Gurgaon, India.jpg", alt: "Hotel room in Gurgaon" },
  omkareshwar: { file: "Deluxe room.jpg", alt: "Guest room with two beds and sofas in India" },
  srisailam: { file: "Greenarth Resort Vikramgarh.jpg", alt: "Resort courtyard in Vikramgarh, Maharashtra" },
  varanasi: { file: "Prathibaheritage.jpg", alt: "Twin room in a hotel in Thiruvananthapuram" },
  deoghar: { file: "Economy room.jpg", alt: "Simple guest room with two beds in India" },
  rameswaram: { file: "Hotel room beds at GRT Temple Bay Resorts, Mahabalipuram.jpeg", alt: "Twin beds at a resort in Mahabalipuram" },
  nashik: { file: "Greenarth Lakeview Resort Vikramgarh.jpg", alt: "Resort garden in Vikramgarh, Maharashtra" },
  "chhatrapati-sambhajinagar": { file: "Regency Suite King - Bedroom.jpg", alt: "Hotel bedroom in Delhi" },
  pune: { file: "Chandigarh, India starred hotel room 01.jpg", alt: "Hotel room with three beds in Chandigarh" },
  haridwar: { file: "Hotel Chevron Fairheavens, Nainital.jpg", alt: "Hotel veranda with flowers in Nainital" },
  shirdi: { file: "ROOM RESERVATION IN DELHI,INDIA-9811067685 - panoramio (3).jpg", alt: "Hotel room in Delhi" },
  srinagar: { file: "Hotel in India IMG 1124 (21426440982).jpg", alt: "Wood-panelled hotel room in India" },
  jaipur: { file: "Courtyard of Samode Haveli, Jaipur.jpg", alt: "Courtyard of a haveli hotel in Jaipur" },
  munnar: { file: "The Crowne Plaza Room Interiors - WikiConference India 2026 - Kochi 2026-09-03 20260903134050.jpg", alt: "Twin hotel room in Kochi" },
  manali: { file: "Cottages Simsa Manali Himachal May24 A7CR 00116.jpg", alt: "Homestay cottages in Simsa, near Manali", author: "Timothy A. Gonsalves" },
  udaipur: { file: "My Bundi hotel room (4179500275).jpg", alt: "Hotel room in Bundi, Rajasthan" },
};

export const vehiclePhotos: Record<string, ExamplePhoto> = {
  sedan: { file: "Maruti Suzuki Dzire VXi VVT - Subcompact Car - Kolkata 2018-01-17 7574.JPG", alt: "Silver Maruti Suzuki Dzire", blur: [[0.175, 0.64, 0.065, 0.12], [0.565, 0.2, 0.08, 0.08], [0.495, 0.275, 0.11, 0.08]] },
  suv: { file: "Toyota Innova Crysta 2.4 Z front right.jpg", alt: "White Toyota Innova Crysta", blur: [[0.825, 0.67, 0.12, 0.11]] },
  "tempo-traveller": { file: "Force Traveller, Leh-Manali Highway.jpg", alt: "White Force Traveller on the Leh to Manali road", blur: [[0.02, 0.665, 0.065, 0.08]] },
  "mini-coach": { file: "Truck 6.jpg", alt: "Blue and white SML minibus", blur: [[0.09, 0.72, 0.06, 0.11], [0.18, 0.11, 0.17, 0.15], [0.11, 0.38, 0.17, 0.09]] },
};

const FOLDER = "/images/examples";
export const hotelPhotoUrl = (dest: string) => `${FOLDER}/hotel-${dest}.webp`;
export const vehiclePhotoUrl = (slug: string) => `${FOLDER}/vehicle-${slug}.webp`;
const altByUrl = new Map([...Object.entries(hotelPhotos).map(([k, p]) => [hotelPhotoUrl(k), p.alt] as const), ...Object.entries(vehiclePhotos).map(([k, p]) => [vehiclePhotoUrl(k), p.alt] as const)]);
/** What an example photo shows, or undefined when the photo is the business's own. */
export const exampleAlt = (url: string | null) => (url ? altByUrl.get(url) : undefined);
