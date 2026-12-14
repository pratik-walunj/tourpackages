// SAMPLE HOTELS AND VEHICLES. Names, rates and amenities are demonstration data and are labelled on the website.
// Replace them in Admin > Hotels and Admin > Vehicles with contracted suppliers.
export type HotelSeed = { dest: string; category: "BUDGET" | "STANDARD" | "DELUXE" | "PREMIUM"; night: number; yatra?: true; note: string };

const y = (dest: string, night: number, note: string, category: HotelSeed["category"] = "STANDARD"): HotelSeed => ({ dest, category, night, yatra: true, note });
const h = (dest: string, night: number, note: string, category: HotelSeed["category"] = "DELUXE"): HotelSeed => ({ dest, category, night, note });
export const hotelSeeds: HotelSeed[] = [
  y("somnath", 2400, "For an evening aarti at Somnath and an early darshan the next morning."),
  y("dwarka", 2300, "A base for Dwarkadhish Temple, Nageshwar and Bet Dwarka."),
  y("ujjain", 2600, "For Mahakaleshwar darshan and an evening at Mahakal Lok."),
  y("omkareshwar", 2200, "For one night between Omkareshwar and Mamleshwar darshan."),
  y("srisailam", 2100, "Arrive before the forest road closes in the evening."),
  y("varanasi", 3200, "For Kashi Vishwanath darshan, the ghats and a dawn boat ride.", "DELUXE"),
  y("deoghar", 2000, "For Baidyanath Dham darshan. July and August are very busy."),
  y("rameswaram", 2500, "For the temple wells, darshan and a drive to Dhanushkodi."),
  y("nashik", 2700, "For Trimbakeshwar, 28 km away, and Panchavati."),
  y("chhatrapati-sambhajinagar", 2800, "For Grishneshwar and the Ellora and Ajanta caves.", "DELUXE"),
  y("pune", 2900, "For an early start to Bhimashankar, 110 km away."),
  y("haridwar", 2400, "For the Ganga aarti and the start of a Kedarnath journey."),
  y("shirdi", 2200, "For Sai Baba darshan and a trip to Shani Shingnapur."),
  h("srinagar", 4200, "For Dal Lake, the Mughal gardens and day trips to Gulmarg."),
  h("jaipur", 3600, "For Amber Fort and the old-city bazaars."),
  h("munnar", 3900, "For tea-garden walks and cool evenings."),
  h("manali", 3400, "For Solang, Old Manali and the Atal Tunnel."),
  h("udaipur", 4100, "For the City Palace and evenings by Lake Pichola."),
];

export const vehicleSeeds = [
  { match: "Sedan (Dzire or similar)", slug: "sedan", bags: 2, perKmInr: 12, driverDayInr: 350, localDayInr: 2400, transferInr: 1200, summary: "Comfortable for up to four people with light luggage. A good choice for airport transfers and short trips." },
  { match: "SUV (Innova or similar)", slug: "suv", bags: 4, perKmInr: 18, driverDayInr: 400, localDayInr: 3600, transferInr: 1900, summary: "More room for families and hill roads. Suits most yatra routes." },
  { match: "Tempo Traveller", slug: "tempo-traveller", bags: 10, perKmInr: 26, driverDayInr: 500, localDayInr: 5500, transferInr: 3200, summary: "For groups of up to twelve who want to travel together." },
  { match: "Mini coach", slug: "mini-coach", bags: 18, perKmInr: 36, driverDayInr: 700, localDayInr: 8500, transferInr: 5200, summary: "For larger family groups and temple committees." },
];
export const vehicleFeatures = ["Air conditioning, which may be switched off on steep hill roads", "Driver included", "Pick-up from your address"];
