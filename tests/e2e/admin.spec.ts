import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import sharp from "sharp";
import { newPage, OWNER, resetLimits, signIn, sql, unique } from "./helpers";

test.describe.configure({ mode: "serial" });
test.beforeEach(resetLimits);
const SECTIONS = ["", "/enquiries", "/quotations", "/support", "/customers", "/bookings", "/payments", "/departures", "/coupons", "/packages", "/categories", "/hotels", "/vehicles", "/add-ons", "/cities", "/destinations", "/states", "/regions", "/homepage", "/guides", "/pages", "/origin-pages", "/faqs", "/reviews", "/media", "/seo", "/redirects", "/settings", "/staff", "/integrations", "/audit", "/profile"];

test("every admin screen opens, fits a phone, and passes axe", async ({ page }) => {
  test.setTimeout(240_000);
  await signIn(page);
  for (const s of SECTIONS) {
    await page.setViewportSize({ width: 1440, height: 900 });
    const r = await page.goto(`/admin${s}`);
    expect.soft(r!.status(), s).toBe(200);
    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
    expect.soft(violations.map((v) => `${v.id}: ${v.nodes[0].target}`), s).toEqual([]);
    await page.setViewportSize({ width: 375, height: 800 });
    expect.soft(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${s} at 375`).toBe(0);
  }
});

test("every kind of record opens for editing and saves unchanged", async ({ page }) => {
  test.setTimeout(240_000);
  await signIn(page);
  for (const s of ["departures", "packages", "categories", "hotels", "vehicles", "add-ons", "cities", "destinations", "states", "regions", "homepage", "guides", "pages", "origin-pages", "faqs"]) {
    await page.goto(`/admin/${s}`);
    const first = page.locator("table tbody a").first();
    if (!(await first.count())) continue;
    await first.click();
    await page.waitForURL(new RegExp(`/admin/${s}/c`));
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect.soft(page.getByText("Saved. The website has been updated."), s).toBeVisible();
  }
});

test("a destination edit reaches the website, and a new slug redirects", async ({ page }) => {
  await signIn(page);
  const [d] = await sql<{ id: string }>(`SELECT d.id FROM "Destination" d JOIN "State" s ON s.id = d."stateId" WHERE s.slug = 'kerala' AND d.slug = 'munnar'`);
  const text = `Tea-covered hills around a quiet town, checked ${unique()}, with cool weather and gentle walks for families.`;
  await page.goto("/destinations/kerala/munnar");
  await page.goto(`/admin/destinations/${d.id}`);
  await page.getByLabel("Summary").fill(text);
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Saved. The website has been updated.")).toBeVisible();
  await page.goto("/destinations/kerala/munnar");
  await expect(page.locator("main")).toContainText(text);

  await page.goto(`/admin/destinations/${d.id}`);
  await page.getByLabel("URL slug").fill("munnar-hills");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Saved. The website has been updated.")).toBeVisible();
  const r = await page.request.get("/destinations/kerala/munnar", { maxRedirects: 0 });
  expect([r.status(), r.headers().location]).toEqual([308, "/destinations/kerala/munnar-hills"]);
  await page.getByLabel("URL slug").fill("munnar");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(async () => expect((await page.request.get("/destinations/kerala/munnar", { maxRedirects: 0 })).status()).toBe(200)).toPass();
});

test("package editor keeps prices, rows and links together", async ({ page }) => {
  await signIn(page);
  const [p] = await sql<{ id: string }>(`SELECT id FROM "TourPackage" WHERE slug = 'kashmir-valley-family-holiday'`);
  await page.goto(`/admin/packages/${p.id}`);
  await page.getByLabel("Twin sharing (₹)").first().fill("1234");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Saved. The website has been updated.")).toBeVisible();
  expect(await sql('SELECT "fromPriceInr", "priceVerified" FROM "TourPackage" WHERE id = $1', [p.id])).toEqual([{ fromPriceInr: 1234, priceVerified: false }]);
  await page.getByRole("button", { name: "Add day" }).click();
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText(/Row \d+, Title: Title is required/)).toBeVisible();
});

test("draft packages stay hidden until published", async ({ page }) => {
  await signIn(page);
  const slug = `test-tour-${unique()}`;
  await page.goto("/admin/packages/new");
  await page.getByLabel("Title", { exact: true }).first().fill("Test tour");
  await page.getByLabel("URL slug").fill(slug);
  await page.getByLabel("Package code").fill(slug.toUpperCase());
  await page.getByLabel("State", { exact: true }).selectOption({ label: "Goa" });
  await page.getByLabel("Nights", { exact: true }).first().fill("1");
  await page.getByLabel("Summary").fill("A short test tour.");
  await page.getByRole("button", { name: "Create package" }).click();
  await expect(page.getByText("Created.")).toBeVisible();
  expect((await page.request.get(`/tour-packages/goa/${slug}`)).status()).toBe(404);
  await page.getByLabel("Status", { exact: true }).selectOption("PUBLISHED");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText(/needs 2 days before it can be published/)).toBeVisible();
  page.on("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Delete package" }).click();
  await expect(page).toHaveURL("/admin/packages");
  expect(await sql('SELECT 1 FROM "TourPackage" WHERE slug = $1', [slug])).toHaveLength(0);
});

test("seats cannot go below those already sold", async ({ page }) => {
  await signIn(page);
  const [a] = await sql<{ departureId: string; seatsTotal: number }>('SELECT "departureId", "seatsTotal" FROM "Availability" ORDER BY "departureId" LIMIT 1');
  await sql('UPDATE "Availability" SET "seatsBooked" = "seatsBooked" + 3 WHERE "departureId" = $1', [a.departureId]);
  await page.goto(`/admin/departures/${a.departureId}`);
  await page.getByLabel("Total seats").fill("2");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText(/seats are already booked or held/)).toBeVisible();
  await sql('UPDATE "Availability" SET "seatsBooked" = "seatsBooked" - 3 WHERE "departureId" = $1', [a.departureId]);
});

test("settings update the website and reject bad values", async ({ page }) => {
  await signIn(page);
  await page.goto("/admin/settings");
  await page.getByLabel(/WhatsApp number/).fill("12 abc");
  await page.getByRole("button", { name: "Save settings" }).click();
  await expect(page.getByText(/Digits only/)).toBeVisible();
  await page.getByLabel(/WhatsApp number/).fill("919800000000");
  await page.getByRole("button", { name: "Save settings" }).click();
  await expect(page.getByText("Settings saved.")).toBeVisible();
  await page.goto("/tour-packages/kashmir/kashmir-valley-family-holiday");
  const href = await page.locator('a[href*="wa.me/919800000000"]').first().getAttribute("href");
  expect(decodeURIComponent(href!)).toContain("Kashmir");
});

test("uploads are re-encoded and other files are refused", async ({ page }) => {
  await signIn(page);
  await page.goto("/admin/media");
  await page.getByText("Upload an image").first().click();
  await page.getByLabel("Description").fill("A plain teal square");
  await page.getByLabel("Image file").setInputFiles({ name: "x.png", mimeType: "image/png", buffer: Buffer.from("<script>alert(1)</script>") });
  await page.getByRole("button", { name: "Upload", exact: true }).click();
  await expect(page.getByText("Use a JPG, PNG, WebP or AVIF image")).toBeVisible();
  const png = await sharp({ create: { width: 900, height: 600, channels: 3, background: "#087f8c" } }).withExif({ IFD0: { Copyright: "secret-location" } }).png().toBuffer();
  await page.getByLabel("Image file").setInputFiles({ name: "x.png", mimeType: "image/png", buffer: png });
  await page.getByRole("button", { name: "Upload", exact: true }).click();
  const path = (await page.getByText(/Path: \/media\//).innerText()).match(/\/media\/\S+/)![0];
  const r = await page.request.get(path);
  expect(r.headers()["content-type"]).toBe("image/webp");
  expect((await r.body()).includes("secret-location")).toBe(false);
});

test("permissions are enforced on the server for every role", async ({ page, browser }) => {
  test.setTimeout(120_000);
  await signIn(page);
  const who = { email: `${unique()}@example.test`, password: "editor-password-1" };
  await page.goto("/admin/staff");
  await page.getByLabel("Full name").fill("Edit Person");
  await page.getByLabel("Work email").fill(who.email);
  await page.getByLabel("Role", { exact: true }).selectOption({ label: "Content editor" });
  await page.getByLabel("Temporary password").fill(who.password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("Staff account created")).toBeVisible();

  const editor = await newPage(browser);
  await signIn(editor, who);
  await expect(editor.getByRole("link", { name: "Bookings", exact: true })).toHaveCount(0);
  for (const s of ["bookings", "payments", "customers", "enquiries", "quotations", "settings", "staff", "audit", "integrations", "departures", "coupons", "add-ons"]) expect((await editor.goto(`/admin/${s}`))!.status(), s).toBe(404);
  const [p] = await sql<{ id: string; fromPriceInr: number }>(`SELECT id, "fromPriceInr" FROM "TourPackage" WHERE slug = 'kashmir-valley-family-holiday'`);
  await editor.goto(`/admin/packages/${p.id}`);
  await expect(editor.getByLabel("Twin sharing (₹)")).toHaveCount(0);
  // Adding the hidden price fields by hand must not change anything.
  await editor.evaluate(() => { const f = document.querySelector("main form")!; for (const [n, v] of [["pricing", "[]"], ["isDemo", ""], ["bookingMode", "INSTANT"]]) { const i = document.createElement("input"); i.type = "hidden"; i.name = n; i.value = v; f.append(i); } });
  await editor.getByRole("button", { name: "Save changes" }).click();
  await expect(editor.getByText("Saved. The website has been updated.")).toBeVisible();
  expect(await sql('SELECT "fromPriceInr", "isDemo", "bookingMode" FROM "TourPackage" WHERE id = $1', [p.id])).toEqual([{ fromPriceInr: p.fromPriceInr, isDemo: true, bookingMode: "REQUEST" }]);

  // Deactivation signs the person out at once.
  await page.reload();
  const row = page.getByRole("listitem").filter({ hasText: who.email });
  await row.getByLabel("Active").uncheck();
  await row.getByRole("button", { name: "Save" }).click();
  await expect(row.getByText("Saved.")).toBeVisible();
  await editor.goto("/admin");
  await expect(editor).toHaveURL(/\/login/);

  // The last person who can manage staff cannot lock everyone out.
  const own = page.getByRole("listitem").filter({ hasText: OWNER.email });
  await own.getByLabel("Active").uncheck();
  await own.getByRole("button", { name: "Save" }).click();
  await expect(own.getByText(/At least one active person/)).toBeVisible();
  const guest = await newPage(browser);
  await guest.goto("/admin/packages");
  await expect(guest).toHaveURL(/\/login/);
  expect((await sql(`SELECT 1 FROM "AuditLog" WHERE action IN ('staff.create', 'staff.update', 'record.update')`)).length).toBeGreaterThan(2);
});
