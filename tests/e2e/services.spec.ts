import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { day, mobile, newPage, resetLimits, signIn, sql, unique } from "./helpers";

test.describe.configure({ mode: "serial" });
test.beforeEach(resetLimits);

async function contact(page: Page, name: string) {
  await page.getByLabel("Full name").fill(name);
  await page.getByLabel("Mobile number").fill(mobile());
  await page.getByLabel("Email").fill(`${unique()}@example.test`);
}
const booking = async (ref: string) => (await sql<{ id: string; kind: string; status: string; totalInr: number; isDemo: boolean; accessToken: string }>('SELECT id, kind, status, "totalInr", "isDemo", "accessToken" FROM "Booking" WHERE reference = $1', [ref]))[0];

test("all twelve Jyotirlingas have a tour", async ({ page }) => {
  await page.goto("/pilgrimage-tours/12-jyotirlinga");
  const rows = page.getByRole("region", { name: "Tours by Jyotirlinga" }).locator("tbody > tr");
  await expect(rows).toHaveCount(12);
  for (const row of await rows.all()) {
    expect(await row.locator("li a").count()).toBeGreaterThan(0);
    await expect(row).toContainText("Complete 12 Jyotirlinga Yatra");
  }
  await page.goto("/tour-packages/uttarakhand/12-jyotirlinga-yatra");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Complete 12 Jyotirlinga Yatra");
  await expect(page.locator("main")).toContainText("Nageshwar and Dwarka");
});

test("hotel search carries dates, and a request becomes a paid booking", async ({ page, browser }) => {
  test.setTimeout(120_000);
  await page.goto("/hotels");
  await page.getByLabel("Place").fill("Somnath");
  await page.getByLabel("Check-in").fill(day(40));
  await page.getByLabel("Check-out").fill(day(42));
  await page.getByRole("button", { name: "Find hotels" }).click();
  await expect(page.getByText("1 hotel for “Somnath”")).toBeVisible();
  await page.getByRole("link", { name: /^View rooms/ }).click();
  await expect(page.getByText("This is not the hotel you are booking.")).toBeVisible();
  await expect(page.getByLabel("Check-in")).toHaveValue(day(40));
  await expect(page.getByText("Estimated total")).toBeVisible();

  // Nothing is stored until the form is complete.
  await page.getByRole("button", { name: "Request to book" }).click();
  await expect(page.getByText("Enter your full name")).toBeVisible();
  await expect(page.getByText(/accept the booking policies to continue/)).toBeVisible();
  await page.getByLabel("Adults").fill("5");
  await expect(page.getByText("Add another room for this number of guests")).toBeVisible();
  await page.getByRole("spinbutton", { name: "Rooms" }).fill("2");
  await contact(page, "Meera Joshi");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Request to book" }).click();
  await expect(page).toHaveURL(/\/booking\/BKG-/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("We have received your request");
  await expect(page.locator("main")).toContainText("Standard double room × 2");
  await expect(page.locator("main")).toContainText("Sample prices");
  const ref = page.url().split("/").pop()!, b = await booking(ref);
  expect(b).toMatchObject({ kind: "HOTEL", status: "REQUESTED", isDemo: true, totalInr: 2 * 2 * 2400 + 2 * 700 });
  expect(await page.evaluate(async (r) => (await fetch(`/api/bookings/${r}/statement`)).headers.get("content-type"), ref)).toBe("application/pdf");

  const staff = await newPage(browser);
  await signIn(staff);
  await staff.goto("/admin/bookings");
  await expect(staff.getByRole("row", { name: new RegExp(ref) })).toContainText("Sample Hotel, Somnath");
  await staff.goto(`/admin/bookings/${b.id}`);
  await expect(staff.getByText("This estimate does not include GST")).toBeVisible();
  await staff.getByRole("link", { name: "Create quotation" }).click();
  await staff.getByLabel(/^Total/).fill("11500");
  await staff.getByLabel(/^Advance/).fill("3000");
  await staff.getByRole("button", { name: "Save draft" }).click();
  await staff.waitForURL(/\/admin\/quotations\/c/);
  staff.on("dialog", (d) => d.accept());
  await staff.getByRole("button", { name: "Activate customer link" }).click();
  await expect(staff.getByRole("button", { name: "Withdraw quotation" })).toBeVisible();

  await page.reload();
  await page.getByRole("link", { name: "View your quotation" }).click();
  page.on("dialog", (d) => d.accept());
  await page.getByRole("button", { name: /^Accept/ }).click();
  await expect(async () => expect((await booking(ref)).status).toBe("AWAITING_PAYMENT")).toPass();
  await page.goto(`/booking/${ref}`);
  await page.getByRole("button", { name: /^Pay advance/ }).click();
  await page.getByRole("button", { name: "Simulate success" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Your booking is confirmed");
  expect((await booking(ref)).status).toBe("CONFIRMED");

  const other = await newPage(browser);
  expect((await other.goto(`/booking/${ref}`))!.status()).toBe(404);
});

test("a vehicle request is priced on the server", async ({ page }) => {
  await page.goto("/vehicle-rental");
  await page.getByRole("link", { name: "Book: SUV (Innova or similar)" }).click();
  await page.getByLabel("Pick-up place").fill("Rajkot airport");
  await page.getByLabel("Where are you going?").fill("Dwarka and Somnath");
  await page.getByLabel("First day").fill(day(30));
  await page.getByLabel("Last day").fill(day(32));
  await page.getByLabel("Total distance in km").fill("600");
  await expect(page.getByText(/minimum of 250 km a day/)).toBeVisible();
  await page.getByLabel("Passengers").fill("9");
  await contact(page, "Vikram Shah");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Request to book" }).click();
  await expect(page.getByText(/This vehicle seats 6/)).toBeVisible();
  await page.getByLabel("Passengers").fill("5");
  await page.getByRole("button", { name: "Request to book" }).click();
  await expect(page).toHaveURL(/\/booking\/BKG-/);
  await expect(page.locator("main")).toContainText("Rajkot airport");
  expect(await booking(page.url().split("/").pop()!)).toMatchObject({ kind: "VEHICLE", status: "REQUESTED", totalInr: 750 * 18 + 3 * 400 });
});

test("a one-way transfer needs one date and no distance", async ({ page }) => {
  await page.goto("/vehicle-rental/sedan");
  await page.getByLabel("Type of trip").selectOption("TRANSFER");
  await expect(page.getByLabel("Last day")).toHaveCount(0);
  await page.getByLabel("Pick-up place").fill("Indore airport");
  await page.getByLabel("Drop place").fill("Ujjain");
  await page.getByLabel("Date", { exact: true }).fill(day(12));
  await contact(page, "Leela Nair");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Request to book" }).click();
  await expect(page).toHaveURL(/\/booking\/BKG-/);
  expect((await booking(page.url().split("/").pop()!)).totalInr).toBe(1200);
});

test("a hotel stops taking bookings when staff switch it off", async ({ page }) => {
  await signIn(page);
  const [h] = await sql<{ id: string }>(`SELECT id FROM "Hotel" WHERE slug = 'sample-hotel-shirdi'`);
  expect((await page.goto("/hotels/sample-hotel-shirdi"))!.status()).toBe(200);
  await page.goto(`/admin/hotels/${h.id}`);
  await page.getByLabel("Take bookings on the website").uncheck();
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Saved. The website has been updated.")).toBeVisible();
  expect((await page.goto("/hotels/sample-hotel-shirdi"))!.status()).toBe(404);
  const rooms = await sql('SELECT id FROM "HotelRoom" WHERE "hotelId" = $1', [h.id]);
  expect(rooms).toHaveLength(3);
});

test("hotel and vehicle pages pass accessibility checks and stay out of search while they are samples", async ({ page }) => {
  for (const p of ["/hotels", "/hotels/sample-hotel-ujjain", "/vehicle-rental", "/vehicle-rental/suv", "/pilgrimage-tours/12-jyotirlinga"]) {
    await page.goto(p);
    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
    expect(violations.map((v) => `${p} ${v.id}: ${v.nodes[0].html.slice(0, 120)}`)).toEqual([]);
  }
  for (const p of ["/hotels", "/hotels/sample-hotel-ujjain", "/vehicle-rental", "/vehicle-rental/suv"]) expect(await (await page.request.get(p)).text(), p).toMatch(/<meta name="robots" content="noindex/);
  expect(await (await page.request.get("/sitemaps/pages.xml")).text()).not.toMatch(/\/hotels|\/vehicle-rental/);
});
