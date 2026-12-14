import type { Faq } from "./states";

/** slug | name | state | airport | railway */
export const cities = `
mumbai | Mumbai | Maharashtra | Mumbai (BOM) and Navi Mumbai (NMI) | Mumbai Central, Bandra Terminus, CSMT and LTT
pune | Pune | Maharashtra | Pune (PNQ) | Pune Junction
delhi | Delhi | Delhi | Delhi (DEL) | New Delhi, Old Delhi, Hazrat Nizamuddin and Anand Vihar
ahmedabad | Ahmedabad | Gujarat | Ahmedabad (AMD) | Ahmedabad Junction and Sabarmati
surat | Surat | Gujarat | Surat (STV) | Surat and Udhna
vadodara | Vadodara | Gujarat | Vadodara (BDQ) | Vadodara Junction
rajkot | Rajkot | Gujarat | Rajkot, Hirasar (HSR) | Rajkot Junction
nashik | Nashik | Maharashtra | Nashik, Ozar (ISK) | Nashik Road
nagpur | Nagpur | Maharashtra | Nagpur (NAG) | Nagpur Junction
indore | Indore | Madhya Pradesh | Indore (IDR) | Indore Junction
bhopal | Bhopal | Madhya Pradesh | Bhopal (BHO) | Bhopal Junction and Rani Kamalapati
jabalpur | Jabalpur | Madhya Pradesh | Jabalpur (JLR) | Jabalpur
raipur | Raipur | Chhattisgarh | Raipur (RPR) | Raipur Junction
hyderabad | Hyderabad | Telangana | Hyderabad (HYD) | Secunderabad, Kacheguda and Hyderabad Deccan
bengaluru | Bengaluru | Karnataka | Bengaluru (BLR) | KSR Bengaluru, SMVT and Yesvantpur
mysuru | Mysuru | Karnataka | Mysuru (MYQ), limited services | Mysuru Junction
chennai | Chennai | Tamil Nadu | Chennai (MAA) | Chennai Central, Egmore and Tambaram
coimbatore | Coimbatore | Tamil Nadu | Coimbatore (CJB) | Coimbatore Junction
kochi | Kochi | Kerala | Kochi (COK) | Ernakulam Junction and Ernakulam Town
kolkata | Kolkata | West Bengal | Kolkata (CCU) | Howrah, Sealdah and Kolkata
bhubaneswar | Bhubaneswar | Odisha | Bhubaneswar (BBI) | Bhubaneswar
patna | Patna | Bihar | Patna (PAT) | Patna Junction and Rajendra Nagar
ranchi | Ranchi | Jharkhand | Ranchi (IXR) | Ranchi Junction and Hatia
lucknow | Lucknow | Uttar Pradesh | Lucknow (LKO) | Lucknow Charbagh and Gomti Nagar
kanpur | Kanpur | Uttar Pradesh | Kanpur (KNU) | Kanpur Central
varanasi | Varanasi | Uttar Pradesh | Varanasi (VNS) | Varanasi Junction, Banaras and DDU Junction
gorakhpur | Gorakhpur | Uttar Pradesh | Gorakhpur (GOP) | Gorakhpur Junction
jaipur | Jaipur | Rajasthan | Jaipur (JAI) | Jaipur Junction and Gandhinagar
chandigarh | Chandigarh | Chandigarh | Chandigarh (IXC) | Chandigarh Junction
`;

export type OriginSeed = { city: string; scope: string; title: string; intro: string; logistics: [mode: string, detail: string][]; tips: string[]; faqs: Faq[] };

export const originPages: OriginSeed[] = [
  { city: "mumbai", scope: "kashmir", title: "Kashmir Tour Packages from Mumbai",
    intro: "Mumbai has direct flights to Srinagar of about two and three-quarter hours, so a five-night Kashmir holiday needs only six days of leave. Morning departures are best, because they let you take a shikara ride on arrival day.",
    logistics: [["By air", "Direct flights from Mumbai to Srinagar take about 2 h 45 min. One-stop flights through Delhi are often cheaper in May and June."], ["By train", "Swaraj Express runs from Bandra Terminus to Katra in about 30 hours or more. From Katra, trains continue to Srinagar on a separate ticket."], ["Meeting point", "Your Kashmir driver meets you outside Srinagar airport arrivals. Mumbai airport transfers are not included unless requested."]],
    tips: ["Summer-vacation flights from Mumbai are cheapest when booked 60 to 90 days ahead.", "Allow three hours at Srinagar airport on the way back for the extra security checks.", "Pack a light jacket even in May. The change from Mumbai's humidity is sharp."],
    faqs: [["Is airfare from Mumbai included in the Kashmir package?", "Land-only prices are shown because airfares change daily. We can quote flights from Mumbai separately on the day you confirm."], ["How many days should I plan from Mumbai?", "Six days and five nights including travel is comfortable with a direct flight each way."]] },
  { city: "pune", scope: "rajasthan", title: "Rajasthan Tour Packages from Pune",
    intro: "From Pune, the simplest Rajasthan plan is to fly into Jaipur and out of Udaipur or Jodhpur, which avoids a long return drive. Overnight trains are a lower-cost option for groups and families.",
    logistics: [["By air", "Pune to Jaipur takes about two hours on direct services, when operating. Udaipur and Jodhpur may need a connection through Mumbai or Delhi."], ["By train", "Weekly and multi-weekly trains link Pune with Jaipur and Jodhpur in roughly 20 to 26 hours. Check the running days before fixing your dates."], ["Open-jaw tip", "Arrive in Jaipur and leave from Udaipur to save around 400 km of driving."]],
    tips: ["Diwali and Christmas fares from Pune rise early, so book by September.", "Carry warm clothing from December to February. Desert nights can be near freezing."],
    faqs: [["Can we drive from Pune to Rajasthan?", "Yes. Udaipur is about 900 km from Pune by Ahmedabad, so plan an overnight halt in Gujarat each way and allow at least nine days."]] },
  { city: "ahmedabad", scope: "kerala", title: "Kerala Tour Packages from Ahmedabad",
    intro: "Ahmedabad travellers usually fly to Kochi and return from Kochi or Thiruvananthapuram. Jain and pure-vegetarian meals can be arranged at most Munnar and Thekkady hotels if we know in advance.",
    logistics: [["By air", "Direct Ahmedabad–Kochi flights take about 2 h 20 min when scheduled. One-stop options run through Mumbai or Bengaluru."], ["By train", "Trains on the Konkan route take around 30 to 36 hours to Ernakulam."], ["Food", "Tell us about Jain meals when you enquire. Houseboat kitchens need at least two days' notice."]],
    tips: ["For Diwali vacation, book houseboats by August.", "Choose a Kochi-to-Thiruvananthapuram route if you want a beach finish without backtracking."],
    faqs: [["Is Jain food available on Kerala houseboats?", "Yes on many boats, when requested in advance. The cook needs to know before boarding, because provisions are bought that morning."]] },
  { city: "delhi", scope: "north-east", title: "North East Tour Packages from Delhi",
    intro: "Delhi has the widest choice of flights to the North East. Fly to Guwahati for Assam, Meghalaya and Arunachal, or to Bagdogra for Sikkim and Darjeeling.",
    logistics: [["By air", "Delhi to Guwahati takes about 2 h 30 min and Delhi to Bagdogra about 2 h 10 min, with many daily departures."], ["By train", "Rajdhani trains reach New Jalpaiguri in about 21 hours and Guwahati in about 28 hours."], ["Which gateway", "Guwahati for Shillong, Kaziranga and Tawang, Bagdogra for Gangtok and Darjeeling, and Dibrugarh for eastern Assam and Roing."]],
    tips: ["The sun rises and sets early, so start days by 7 am.", "Apply for Inner Line Permits a week ahead for Arunachal, Nagaland, Mizoram and Manipur.", "Winter fog in Delhi delays morning flights, so avoid tight onward plans."],
    faqs: [["Which North East state is best for a first visit from Delhi?", "Meghalaya with Kaziranga is the most varied short trip. Sikkim with Darjeeling is best for Himalayan views."]] },
  { city: "hyderabad", scope: "andaman-nicobar", title: "Andaman Tour Packages from Hyderabad",
    intro: "Hyderabad to Sri Vijaya Puram usually involves a direct flight of about two and a half hours or a short stop in Chennai or Bengaluru. Morning arrivals let you see the Cellular Jail the same day.",
    logistics: [["By air", "Direct services operate on selected schedules. Otherwise connect through Chennai, with a total travel time of about five to six hours."], ["Ferries", "Private ferries to Swaraj Dweep leave in the morning and early afternoon, so most travellers spend the first night in Sri Vijaya Puram."], ["Baggage", "Ferries have baggage limits similar to those of domestic flights."]],
    tips: ["Keep the last night in Sri Vijaya Puram to protect your return flight.", "Book December and January ferries together with your flights."],
    faqs: [["Can the Andamans be done in four days from Hyderabad?", "Yes, with Sri Vijaya Puram and Swaraj Dweep only. Five to six days let you add Shaheed Dweep."]] },
  { city: "bengaluru", scope: "yatra-12-jyotirlinga", title: "Jyotirlinga Tour Packages from Bengaluru",
    intro: "From Bengaluru, start with the shrines that are easiest to reach: Rameswaram by train or road, Srisailam by road, and Ujjain–Omkareshwar with a direct flight to Indore.",
    logistics: [["Ujjain and Omkareshwar", "Fly to Indore in about two hours. A four-day trip covers both Jyotirlingas."], ["Rameswaram", "Overnight train to Madurai, then about four hours by road. It is also possible to drive about 570 km."], ["Srisailam", "About 530 km by road via Kurnool. Arrive before the forest gates close in the evening."], ["Maharashtra group", "Fly to Pune, Nashik or Shirdi and combine Trimbakeshwar, Bhimashankar and Grishneshwar."]],
    tips: ["Avoid Shravan and Mahashivratri if you are travelling with elderly parents.", "Keep Kedarnath for a separate trip between May and October."],
    faqs: [["Which Jyotirlinga is closest to Bengaluru?", "Mallikarjuna at Srisailam, at about 530 km, and Ramanathaswamy at Rameswaram, at about 570 km, are the closest by road."]] },
  { city: "chennai", scope: "yatra-shirdi", title: "Shirdi Tour Packages from Chennai",
    intro: "Chennai devotees can fly to Shirdi or take a weekly train. A two-night plan leaves time for an evening aarti, a calm morning darshan and Shani Shingnapur.",
    logistics: [["By air", "Direct Chennai–Shirdi flights take about two hours when scheduled. Pune and Hyderabad are the usual alternatives."], ["By train", "A weekly Chennai–Sainagar Shirdi express takes about 26 hours. Daily trains also reach Manmad and Kopargaon."], ["Local transfer", "Shirdi airport is about 14 km from the temple, and Kopargaon station about 16 km."]],
    tips: ["Avoid Thursdays if you want shorter queues.", "Pack a light sweater for December and January mornings."],
    faqs: [["Can we complete Shirdi from Chennai in two days?", "Yes with direct flights both ways, but one night leaves little margin if darshan queues are long. Two nights are more comfortable."]] },
];

export type PostSeed = { slug: string; title: string; type: string; excerpt: string; image: string; states: string[]; dests: string[]; body: string; faqs?: Faq[]; refs: string[] };

export const posts: PostSeed[] = [
  { slug: "best-time-to-visit-kashmir", title: "Best Time to Visit Kashmir", type: "best-time", image: "pahalgam", states: ["kashmir"], dests: ["srinagar", "gulmarg", "pahalgam", "sonamarg"],
    excerpt: "April to October is best for sightseeing and late December to February is best for snow. Here is what each month is really like.",
    refs: ["https://www.jktourism.jk.gov.in/", "https://mausam.imd.gov.in/"],
    body: `The best time to visit Kashmir is **April to June** for flowers and mild days, **September and October** for clear skies and autumn colour, and **late December to February** for snow. July and August are green and busy, with the Amarnath Yatra under way.

## Month by month

| Months | Srinagar by day | What you get | Good for |
| --- | --- | --- | --- |
| March – April | 13–20°C | Tulips, blossom, some rain | Photographers, couples |
| May – June | 24–30°C | Green meadows, high roads opening | Families |
| July – August | 29–31°C | Alpine flowers, trekking, crowds | Trekkers, pilgrims |
| September – October | 22–28°C | Harvest, chinar colour, clear air | Everyone |
| November | 10–16°C | Quiet, bare trees, cold nights | Budget travellers |
| December – February | 5–8°C | Snow in Gulmarg and Pahalgam | Snow lovers, skiers |

Temperatures are typical averages. Gulmarg, Pahalgam and Sonamarg are several degrees colder than Srinagar.

## When can I see tulips?

The Indira Gandhi Memorial Tulip Garden in Srinagar usually opens in the last week of March and stays in bloom for around three weeks. The exact dates change with the weather, so keep your plan flexible by a few days.

## When is there snow in Gulmarg?

Reliable snow usually arrives in the second half of December and lasts to early March. January and February are the safest months for skiing. Roads may need chains or 4x4 vehicles after a heavy fall.

## When should I avoid Kashmir?

There is no single bad month, but November and early March are between seasons, with neither flowers nor dependable snow. If crowds worry you, avoid mid-May to mid-June and the last week of December.

## How we would choose

- **With children:** late April to mid-June, or September.
- **Honeymoon with snow:** the second week of January to mid-February.
- **Autumn colour:** the last ten days of October.
- **Lower prices:** early April, late September and November.` ,
    faqs: [["Which month has the best weather in Kashmir?", "May, June and September usually have the most comfortable combination of warm days, cool nights and open roads."], ["Is December good for Kashmir?", "Yes, if you want snow and are prepared for cold. Choose the last ten days of December or later, because early December can be dry."]] },
  { slug: "kashmir-vs-himachal-pradesh", title: "Kashmir vs Himachal Pradesh: Which Should You Choose?", type: "comparison", image: "manali", states: ["kashmir", "himachal-pradesh"], dests: ["srinagar", "gulmarg", "manali", "shimla"],
    excerpt: "Choose Kashmir for lakes, meadows and one easy base. Choose Himachal for variety, road trips and lower travel costs from Delhi.",
    refs: ["https://www.jktourism.jk.gov.in/", "https://himachaltourism.gov.in/"],
    body: `Choose **Kashmir** if you want lakes, meadows and houseboats with short drives from a single airport. Choose **Himachal Pradesh** if you want hill towns, adventure and an affordable road trip from Delhi or Chandigarh.

## Side by side

| | Kashmir | Himachal Pradesh |
| --- | --- | --- |
| Best for | Scenery, honeymoons, families | Adventure, road trips, backpacking |
| Ideal length | 5–6 nights | 5–7 nights |
| Arrival | Fly to Srinagar | Road or train from Delhi or Chandigarh |
| Driving | 1.5–3 hours between stops | 3–8 hours between stops |
| Snow | Gulmarg, December to March | Solang, Sissu and Rohtang, season varies |
| Signature stay | Houseboat on Dal Lake | Orchard homestay or heritage hotel |
| Adventure | Skiing, trekking | Rafting, paragliding, trekking, biking |

## Which is better for a honeymoon?

Kashmir has the edge for a first honeymoon, because the drives are short and a houseboat feels special. Himachal suits couples who like cafés, activities and moving around.

## Which costs less?

Himachal is usually cheaper from north India, because you can reach it by road. From the south and west, the difference is smaller, as you need a flight either way.

## Which is easier with elderly parents?

Srinagar with a day trip to Pahalgam is gentle. In Himachal, choose Shimla or Dharamshala and avoid the long Shimla–Manali drive.

## Can you visit both?

It is possible in 10 to 11 days through Jammu and Pathankot, with Dalhousie or Dharamshala as a link. Most people enjoy each more as a separate trip.` },
  { slug: "rajasthan-7-day-itinerary", title: "Rajasthan 7-Day Tour Itinerary", type: "itinerary", image: "jodhpur", states: ["rajasthan"], dests: ["jaipur", "jodhpur", "jaisalmer", "udaipur"],
    excerpt: "A realistic week in Rajasthan with driving times: Jaipur, Jodhpur, Jaisalmer and Udaipur, plus a shorter version without the desert.",
    refs: ["https://www.tourism.rajasthan.gov.in/"],
    body: `In seven days you can see **Jaipur, Jodhpur and Udaipur comfortably**, or add **Jaisalmer** if you accept two long drives. Arrive in Jaipur and leave from Udaipur, so that you never retrace your route.

## The plan with Jaisalmer

| Day | Route | Drive | Night |
| --- | --- | --- | --- |
| 1 | Arrive in Jaipur | – | Jaipur |
| 2 | Amber, City Palace, Hawa Mahal | – | Jaipur |
| 3 | Jaipur to Jodhpur | 6 h | Jodhpur |
| 4 | Mehrangarh, then Jaisalmer | 5 h | Jaisalmer |
| 5 | Fort, havelis, Sam dunes | 1 h | Desert camp |
| 6 | Jaisalmer to Udaipur | 8–9 h | Udaipur |
| 7 | City Palace, boat ride, depart | – | – |

## The easier version

Skip Jaisalmer and spend two nights in Jodhpur, with a half-day trip to the dunes at Osian. On the way to Udaipur, stop at Ranakpur. This removes about nine hours of driving.

## What should I book in advance?

- Mehrangarh needs no reservation, but arrive at opening time.
- Choose a desert camp that limits loud music, if you want to see the stars.
- Lake Pichola's last boats sell out in December.

## What does a week cost?

Costs depend on hotel class, season and group size. A private car shared by four people is the biggest saving. Ask us for a dated quotation, because hotel rates change sharply around Diwali and New Year.

## Is a week enough?

For a first visit, yes. With ten days, add Ranthambore after Jaipur or Bikaner before Jaisalmer.` },
  { slug: "kerala-family-tour-cost", title: "Kerala Tour Cost for a Family: What You Actually Pay For", type: "cost", image: "alappuzha", states: ["kerala"], dests: ["munnar", "thekkady", "alappuzha"],
    excerpt: "How the cost of a family trip to Kerala is built up, what changes it most, and where you can save without spoiling the holiday.",
    refs: ["https://www.keralatourism.org/"],
    body: `A Kerala family trip has four main costs: **flights, hotels, a private vehicle and the houseboat**. The travel month and the hotel class change the total more than anything else.

## What makes up the cost?

| Item | Charged per | What changes it |
| --- | --- | --- |
| Flights | Person | Booking date, school holidays |
| Hotels | Room per night | Season, hotel class, location in Munnar |
| Vehicle and driver | Day | Car size, total distance |
| Houseboat | Boat per night | Number of bedrooms, AC hours, December peak |
| Entry tickets and activities | Person | What you choose |
| Meals outside the package | Person | Restaurant type |

## How can a family of four save?

- Travel in September, early October or February rather than in late December.
- Take a two-bedroom houseboat with another family.
- Stay in an apartment or homestay in Kochi.
- Keep the route to three places. Every extra stop adds vehicle days.

## What is usually not included?

Airfare, lunches, entry tickets, camera fees, tips and personal expenses are normally extra. Every package on this site lists its inclusions and exclusions, so compare these before you compare prices.

## Is an AC houseboat worth it?

From March to May, yes. In many standard boats the air-conditioning runs only at night, from about 9 pm to 6 am. Ask for full-time AC if it matters to you.

> Prices on this site marked "sample" are for demonstration. Please request a dated quotation.` },
  { slug: "best-wildlife-safaris-in-india", title: "Best Wildlife Safaris in India", type: "wildlife", image: "ranthambore", states: ["madhya-pradesh", "rajasthan", "assam", "gujarat", "uttarakhand", "maharashtra"], dests: ["ranthambore", "kaziranga", "kanha", "bandhavgarh", "jim-corbett", "tadoba", "gir-national-park"],
    excerpt: "Which park to choose for tigers, rhinos, lions or a first family safari, with seasons and nearest airports.",
    refs: ["https://ntca.gov.in/", "https://whc.unesco.org/en/list/337/"],
    body: `For tigers, consider **Bandhavgarh, Ranthambore, Tadoba or Kanha**. For rhinos, go to **Kaziranga**, and for Asiatic lions, **Gir** is the only choice. Corbett is the most scenic safari close to Delhi. No park can guarantee a sighting.

## Compare the main parks

| Park | Known for | Core season | Gateway |
| --- | --- | --- | --- |
| Jim Corbett | Elephants, tigers, birds | Mid-Nov to mid-June | Ramnagar |
| Ranthambore | Tigers among ruins | October to June | Jaipur, 160 km |
| Bandhavgarh | High tiger density | October to June | Jabalpur, 190 km |
| Kanha | Barasingha, meadows | October to June | Jabalpur, 160 km |
| Tadoba | Many gates, buffer safaris | October to June | Nagpur, 140 km |
| Gir | Asiatic lion | 16 Oct to 15 June | Rajkot, 165 km |
| Kaziranga | One-horned rhino | Nov to April | Jorhat, 95 km |
| Sundarbans | Mangroves by boat | September to March | Kolkata, 110 km |

## When are sightings most likely?

March to May is hot, but animals come to water and the undergrowth is thin. November to February is more comfortable and better for birds.

## How many safaris should we book?

Three or four safaris over two nights give you a fair chance and time to enjoy the forest itself. Choose different zones.

## What should we carry?

Original photo identity, muted clothing, a scarf for dust, warm layers for winter mornings, and binoculars. Keep phones silent.

## Are safaris suitable for young children?

Jeep safaris last three to four hours without toilet stops. Children over six usually cope well. Periyar's boat ride and the Devalia bus at Gir are easier first experiences.` },
  { slug: "12-jyotirlinga-travel-guide", title: "Complete 12 Jyotirlinga Travel Guide", type: "pilgrimage", image: "somnath", states: ["gujarat", "madhya-pradesh", "maharashtra", "uttarakhand", "uttar-pradesh", "jharkhand", "tamil-nadu", "andhra-pradesh"], dests: ["somnath", "srisailam", "ujjain", "omkareshwar", "kedarnath", "varanasi", "nashik", "deoghar", "dwarka", "rameswaram"],
    excerpt: "Where each Jyotirlinga is, which can be combined, how long to allow, and how different traditions identify three of them.",
    refs: ["https://shrikashivishwanath.org/", "https://somnath.org/"],
    body: `The twelve Jyotirlingas are spread across eight states. Plan them as **four or five regional trips** rather than one long tour, and keep Kedarnath for May to June or September to October.

## The twelve shrines

| Jyotirlinga | Place | Nearest airport | Combine with |
| --- | --- | --- | --- |
| Somnath | Veraval, Gujarat | Keshod or Diu | Nageshwar, Gir |
| Mallikarjuna | Srisailam, Andhra Pradesh | Hyderabad | Hyderabad |
| Mahakaleshwar | Ujjain, Madhya Pradesh | Indore | Omkareshwar |
| Omkareshwar | Mandhata, Madhya Pradesh | Indore | Mahakaleshwar |
| Kedarnath | Uttarakhand | Dehradun | Badrinath |
| Bhimashankar | Pune district, Maharashtra | Pune | Trimbakeshwar |
| Kashi Vishwanath | Varanasi, Uttar Pradesh | Varanasi | Baidyanath |
| Trimbakeshwar | Nashik, Maharashtra | Nashik | Shirdi, Grishneshwar |
| Vaidyanath | Deoghar, Jharkhand | Deoghar | Varanasi |
| Nageshwar | Near Dwarka, Gujarat | Jamnagar | Somnath |
| Ramanathaswamy | Rameswaram, Tamil Nadu | Madurai | Kanyakumari |
| Grishneshwar | Verul, Maharashtra | Chhatrapati Sambhajinagar | Ellora |

## Do traditions differ on the locations?

Yes. Vaidyanath is honoured at Deoghar and at Parli in Maharashtra. Nageshwar is honoured near Dwarka, at Aundha Nagnath in Maharashtra and at Jageshwar in Uttarakhand. Bhimashankar is also honoured in Assam. We list the most visited sites without judging between traditions.

## How long does the full journey take?

About 22 to 28 days in one go. In separate trips, allow four nights for Gujarat, three for Madhya Pradesh, four for Maharashtra, four for Varanasi and Deoghar, three for Rameswaram, two for Srisailam and five for Kedarnath.

## How do I book special darshan?

Use each temple's official website or counter. Passes such as Bhasma Aarti at Ujjain are limited, and no travel company can guarantee them.

## Is it suitable for senior citizens?

Most shrines are, outside Shravan and Mahashivratri. Kedarnath needs a trek, pony, palki or helicopter, and Bhimashankar has around 230 steps.` },
  { slug: "shirdi-shani-shingnapur-itinerary", title: "Shirdi and Shani Shingnapur Tour Itinerary", type: "itinerary", image: "shirdi", states: ["maharashtra"], dests: ["shirdi", "shani-shingnapur", "nashik"],
    excerpt: "A simple two-day plan with timings, plus a three-day version that adds Trimbakeshwar.",
    refs: ["https://sai.org.in/"],
    body: `Two days and one night are enough for **Shirdi and Shani Shingnapur**. Add a third day for **Nashik and Trimbakeshwar**.

## Two-day plan

| Time | Plan |
| --- | --- |
| Day 1, by 2 pm | Reach Shirdi and check in |
| Day 1, 4 pm | Darshan at Samadhi Mandir, Dwarkamai and Chavadi |
| Day 1, evening | Dhoop aarti or Shej aarti, with a pass |
| Day 2, 6 am | Second, quieter darshan |
| Day 2, 9 am | Leave for Shani Shingnapur, 75 km |
| Day 2, 11.30 am | Darshan, then lunch |
| Day 2, 2 pm | Return to Shirdi, Pune or Nashik |

## Which day is least crowded?

Tuesday and Wednesday are usually calmer. Thursday is Sai Baba's day, and Saturday is the busiest at Shani Shingnapur.

## How do I get darshan passes?

Book only through the Shri Saibaba Sansthan Trust's website. Carry the same identity card that you used for booking.

## How do I add Trimbakeshwar?

Drive from Shirdi to Nashik (90 km), stay overnight, and reach Trimbakeshwar early the next morning. During the Kumbh period in 2026–27, check for traffic restrictions first.` },
  { slug: "tirupati-balaji-travel-guide", title: "Tirupati Balaji Travel Guide", type: "pilgrimage", image: "tirupati-balaji", states: ["andhra-pradesh"], dests: ["tirupati-balaji", "srikalahasti"],
    excerpt: "Darshan types, dress code, how to reach Tirumala and what to plan for elderly parents.",
    refs: ["https://ttdevasthanams.ap.gov.in/"],
    body: `Plan **one night and two days** for Tirupati, and book darshan on the official **Tirumala Tirupati Devasthanams (TTD)** website before you arrange travel.

## What types of darshan are there?

- **Sarva Darshan:** free, with a waiting time that can stretch to many hours on busy days. Time-slot tokens may be issued in Tirupati.
- **Special Entry Darshan:** a paid, time-slotted ticket released online by TTD.
- **Senior citizen and disability darshan:** a separate quota with its own eligibility rules.
- **Arjitha sevas:** rituals booked online or by electronic draw.

Quotas and prices are changed by TTD from time to time, so check the official site.

## What is the dress code?

Traditional dress is needed for special-entry darshan and sevas: dhoti or kurta-pyjama for men, and sari, half-sari or salwar kameez with dupatta for women.

## How do I reach Tirumala?

Tirupati has an airport and a major railway station. Tirumala is about 22 km up the ghat road by bus or taxi. Pilgrims who walk use the Alipiri path (about 3,550 steps) or the shorter, steeper Srivari Mettu path.

## Can I trust agents who promise VIP darshan?

No. TTD is the only authority that issues tickets. Avoid anyone asking for payment in exchange for guaranteed darshan.

## What else is nearby?

Visit Padmavathi Temple at Tiruchanur, Kapila Theertham and Srikalahasti, which is about 36 km from Tirupati.` },
  { slug: "best-places-to-visit-in-north-east-india", title: "Best Places to Visit in North East India", type: "guide", image: "cherrapunji", states: ["assam", "meghalaya", "sikkim", "arunachal-pradesh", "nagaland", "manipur", "mizoram", "tripura"], dests: ["kaziranga", "cherrapunji", "gangtok", "tawang", "ziro-valley"],
    excerpt: "Eight states, two main gateways and how to choose a route for your first trip, with permit rules explained.",
    refs: ["https://www.meghalayatourism.in/", "https://tourism.assam.gov.in/"],
    body: `For a first trip, choose **Meghalaya with Kaziranga** from Guwahati, or **Sikkim with Darjeeling** from Bagdogra. Each takes six to seven days. The other states reward a second, slower visit.

## Choose by what you enjoy

| You like | Go to | Days |
| --- | --- | --- |
| Waterfalls and caves | Cherrapunji and Dawki, Meghalaya | 4–5 |
| Wildlife | Kaziranga and Manas, Assam | 3–5 |
| Himalayan views | Gangtok and Pelling, Sikkim | 5–7 |
| High passes and monasteries | Tawang, Arunachal Pradesh | 7–8 |
| Festivals and village life | Kohima and Mon, Nagaland | 4–6 |
| Lakes and dance | Loktak, Manipur | 3 |
| Quiet hills | Aizawl and Champhai, Mizoram | 4–6 |
| Palaces and rock art | Agartala and Unakoti, Tripura | 3–4 |

## Who needs a permit?

Indian citizens need an **Inner Line Permit** for Arunachal Pradesh, Nagaland, Mizoram and Manipur. Assam, Meghalaya and Tripura need none. In Sikkim, permits apply to Tsomgo, Nathula and the north. Foreign nationals should check Protected Area rules for each state.

## When should I go?

October to April suits most of the region. Sikkim and Arunachal are also lovely in April and May. The monsoon, from June to September, brings landslides but also Meghalaya's waterfalls at their best.

## Can I see all eight states in one trip?

It takes more than three weeks, with long road days. Two states per trip is a better plan.` },
  { slug: "andaman-honeymoon-guide", title: "Andaman Honeymoon Travel Guide", type: "honeymoon", image: "swaraj-dweep", states: ["andaman-nicobar"], dests: ["swaraj-dweep", "shaheed-dweep", "radhanagar-beach"],
    excerpt: "A five-night island plan for couples, with ferry tips, the best beaches and honest advice on water sports.",
    refs: ["https://www.andamantourism.gov.in/"],
    body: `Plan **five nights**: one in Sri Vijaya Puram, two or three on Swaraj Dweep (Havelock), one on Shaheed Dweep (Neil), and the last near the airport. The best months are **November to April**.

## A five-night plan

- **Night 1:** Sri Vijaya Puram, with the Cellular Jail.
- **Nights 2 and 3:** Swaraj Dweep, with Radhanagar sunset, snorkelling and a free afternoon.
- **Night 4:** Shaheed Dweep, with cycling and Laxmanpur sunset.
- **Night 5:** Back to Sri Vijaya Puram, in case ferries are delayed.

## Which beach is the most romantic?

Radhanagar for sunset, and Kalapathar for a quiet sunrise. Laxmanpur on Shaheed Dweep has fewer people than either.

## Are water sports safe?

Use licensed operators. Introductory dives are done with an instructor and need a medical declaration. Leave at least 24 hours between scuba diving and flying.

## What should couples know before booking?

- Sunset is as early as 5 pm in December.
- Nightlife is minimal, and many kitchens close by 10 pm.
- Choose a resort on beach 3 or 5 for the widest choice of restaurants nearby.
- Ferries can be cancelled for weather, even in season.

## Is it cheaper to book ferries on our own?

You can reserve directly with ferry companies. A package adds value mainly through coordinated transfers and rescheduling when the weather changes.` },
];

export const homeFaqs: Faq[] = [
  ["How do I choose the right tour package?", "Start with your travel month and the number of nights you have. Use the search to filter by budget and interest, then compare the route, hotel category and inclusions. If nothing fits, send us a customised trip request."],
  ["Can I change the itinerary of a listed package?", "Yes. Private tours can be adjusted for hotels, nights, sightseeing and pace. Fixed departures follow a set plan because the group travels together."],
  ["Are flights and trains included?", "Package prices are for land arrangements unless the inclusions say otherwise. Fares change daily, so we quote them separately on the day you confirm."],
  ["How does request-to-book work?", "You send your dates and traveller details without paying. Our team checks hotels and transport, then shares a confirmed quotation. You pay only after you accept it."],
  ["Do I need to create an account to enquire?", "No. You can enquire and request a booking as a guest. An account lets you save packages and see your enquiries, quotations and bookings in one place."],
];

export const homeSections: [key: string, title: string, subtitle: string][] = [
  ["regions", "Explore India by region", "Every dot is a place in our destination guide. Choose a region to see where it can take you."],
  ["trending", "Destinations to consider now", "Places that suit the coming weeks, chosen by season."],
  ["bestsellers", "Popular tour packages", "Routes that suit a first visit."],
  ["interests", "Explore by travel interest", "Start with how you like to travel."],
  ["pilgrimage", "Pilgrimage journeys", "Clear guidance on timings, darshan and access, without false promises."],
  ["wildlife", "Wildlife and jungle safaris", "Permits, zones and seasons explained before you book."],
  ["honeymoon", "Honeymoon and romantic holidays", "Fewer hotels, better rooms and time together."],
  ["departures", "Upcoming fixed departures", "Join a small group on a set date."],
  ["seasonal", "Where to go this season", "Good weather this month and in the next two."],
  ["why", "What you can expect from us", "How we work, in plain words."],
  ["how", "How booking works", "From first question to departure."],
  ["custom", "Cannot find the right trip?", "Tell us your dates, budget and who is travelling. We will plan around you."],
  ["reviews", "Traveller reviews", "Published only after we verify the trip."],
  ["guides", "Travel guides", "Practical answers before you plan."],
  ["faq", "Frequently asked questions", ""],
  ["final", "Ready to plan your holiday?", "Send a short request and a travel planner will reply with options."],
];

export const settings: [key: string, value: string, label: string, group: string][] = [
  ["brand.name", "Bharat Yatri Holidays", "Brand name (working title)", "brand"],
  ["brand.tagline", "India tours, planned with care", "Tagline", "brand"],
  ["brand.logoUrl", "", "Logo image URL (blank shows the wordmark)", "brand"],
  ["brand.legalName", "", "Registered company name", "brand"],
  ["contact.phone", "", "Phone number with country code", "contact"],
  ["contact.whatsapp", "", "WhatsApp number, digits only with country code", "contact"],
  ["contact.email", "", "Public email address", "contact"],
  ["contact.address", "", "Office address", "contact"],
  ["contact.hours", "", "Working hours", "contact"],
  ["social.facebook", "", "Facebook URL", "social"],
  ["social.instagram", "", "Instagram URL", "social"],
  ["social.youtube", "", "YouTube URL", "social"],
  ["social.linkedin", "", "LinkedIn URL", "social"],
  ["trust.registrations", "", "Verified registrations and memberships, one per line", "trust"],
  ["site.demoMode", "true", "Show the sample-data notice (true or false)", "site"],
  ["booking.taxPercent", "5", "GST percentage on tour packages (confirm with your accountant)", "booking"],
  ["booking.advancePercent", "25", "Advance payment percentage", "booking"],
  ["booking.holdMinutes", "20", "Minutes to hold seats during payment", "booking"],
  ["booking.balanceDays", "21", "Balance is due this many days before travel", "booking"],
];

const draft = "This is draft text for review. It must be approved by the business, and by a qualified adviser where needed, before it is relied on.";

export const pages: [slug: string, title: string, summary: string, body: string][] = [
  ["about-us", "About Us", "Who we are and how we plan holidays in India.", `We plan private and small-group holidays across India. Our work is simple: understand who is travelling, suggest a route that is realistic, and be clear about what is and is not included.

## How we work

- We publish driving times, altitude and walking distances, because these decide whether a trip is enjoyable.
- We show what is excluded as clearly as what is included.
- We never promise wildlife sightings, VIP darshan or permits that are issued by someone else.

## Company details

Registration numbers, memberships and office details will appear here after they have been verified by the business.`],
  ["customer-support", "Customer Support", "Help before, during and after your trip.", `## Before you travel

Use the contact page or your account to ask about an enquiry, quotation or booking. Keep your reference number ready.

## During your trip

Your travel voucher carries your driver's and local coordinator's numbers. In a medical or safety emergency, call **112**, India's national emergency number, before contacting us.

## After your trip

Send feedback from your account. We publish a review only after matching it with a completed trip.`],
  ["privacy-policy", "Privacy Policy", "What we collect, why, and how you can control it.", `## What we collect

Your name, phone number, email, travel dates, traveller names and ages, preferences and messages. We do not ask for Aadhaar, passport or card numbers on this website. Payments are handled by the payment gateway.

## Why we use it

To answer enquiries, prepare quotations, make bookings, send travel updates and meet legal duties. Analytics and advertising tags run only if you accept them.

## Who receives it

Hotels, transport providers, guides and permit authorities receive only what they need for your trip. Our hosting, payment and CRM providers process data for us.

## Your choices

You may ask for access, correction or deletion, or withdraw consent, by writing to us. Some booking and tax records must be kept for the period required by law.

## Retention and grievance contact

Retention periods and the name of the grievance officer are to be confirmed by the business.`],
  ["terms-and-conditions", "Terms and Conditions", "The terms for using this website and our services.", `## Using this website

Information is provided for planning. Timings, permits, road conditions and entry rules change, and you should check official sources before travel.

## Quotations and contracts

An enquiry or booking request is not a confirmed booking. A contract begins only when we confirm in writing and receive the payment stated in the quotation.

## Suppliers

Hotels, airlines, railways and activity operators have their own terms, which also apply to you.

## Liability and law

Liability limits, governing law and jurisdiction are to be completed by the business.`],
  ["booking-policy", "Booking Policy", "How requests, confirmations and changes work.", `## Request-to-book packages

Send your dates and travellers. We check availability and share a quotation that is valid until the date shown. No payment is taken with the request.

## Instant booking

Available only on selected fixed departures with confirmed seats. Seats are held for a short time while you pay. Your booking is confirmed only after the payment is verified by our server.

## Traveller details

Names must match the identity document used for travel. Some permits need details several days in advance.

## Changes

Changes depend on hotel and transport availability and may alter the price.`],
  ["cancellation-and-refund-policy", "Cancellation and Refund Policy", "What happens if plans change.", `## Proposed cancellation charges

| Notice before departure | Proposed charge |
| --- | --- |
| More than 30 days | Advance amount |
| 30 to 16 days | 50% of the package price |
| 15 to 8 days | 75% of the package price |
| 7 days or less, or no-show | 100% of the package price |

These figures are placeholders. The business must approve the final charges, and peak-season or non-refundable hotels may have stricter terms, which will be stated in the quotation.

## Refunds

Approved refunds go to the original payment method. Banks usually take several working days.

## Weather and restrictions

If a road, park, temple or ferry closes, we will offer the best available alternative. Refunds then depend on what suppliers return.`],
  ["payment-policy", "Payment Policy", "Advance, balance and payment security.", `## Payment schedule

A booking normally needs an advance, with the balance due before departure. The exact amounts and dates are shown before you pay.

## How to pay

Online payments are processed by the payment gateway named at checkout. We do not see or store your card details. Never share an OTP with anyone who says they are calling from us.

## Taxes

GST and other taxes are shown separately in the price breakdown. The rate shown must be confirmed by the business's tax adviser.`],
  ["cookie-policy", "Cookie Policy", "Cookies and similar storage used on this site.", `## Essential

We use a secure session cookie when you log in, and local storage to remember saved packages, recently viewed trips and your consent choice. These are needed for the features you use.

## Analytics and advertising

Google Analytics, Google Ads, Meta and Microsoft Clarity run only if they are configured and you choose "Accept". You can change your choice at any time with "Cookie settings" in the footer.`],
  ["travel-disclaimer", "Travel Disclaimer", "Important limits on the information we provide.", `## Changing conditions

Weather, road closures, security advice, permits and opening hours can change without notice. Check official government advisories before you travel.

## Health and altitude

Parts of Ladakh, Sikkim, Himachal Pradesh, Uttarakhand and Arunachal Pradesh are above 3,000 m. Consult a doctor if you are pregnant, elderly, or have a heart, lung or blood-pressure condition.

## Wildlife and temples

Wildlife sightings, safari zones and permits cannot be guaranteed. Darshan, aarti and temple entry are controlled by temple authorities.

## Photographs

Photographs show the destination in general and may not represent your hotel, room or season. Credits are listed on the image credits page.`],
];

export const draftNotice = draft;
