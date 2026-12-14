import { expect, test } from "@playwright/test";

test("mega menu works with mouse, keyboard and links", async ({ page }) => {
  await page.goto("/");
  const button = page.getByRole("navigation", { name: "Main" }).getByRole("button", { name: "Destinations" });
  await button.focus();
  await page.keyboard.press("Enter");
  await expect(button).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Escape");
  await expect(button).toHaveAttribute("aria-expanded", "false");
  await expect(button).toBeFocused();
  await button.click();
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Kerala", exact: true }).first().click();
  await expect(page).toHaveURL("/destinations/kerala");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Kerala");
});

test("mobile menu opens, navigates and closes", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/");
  await page.getByRole("button", { name: "Open menu" }).click();
  const menu = page.getByRole("dialog", { name: "Menu" });
  await menu.getByRole("link", { name: "Fixed Departures" }).click();
  await expect(page).toHaveURL("/fixed-departures");
  await expect(menu).toBeHidden();
});

test("homepage search leads to matching tours", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Explore India");
  await page.getByLabel("Where would you like to go?").fill("Kerala");
  await page.getByRole("button", { name: "Find My Perfect Holiday" }).click();
  await expect(page).toHaveURL(/\/tour-packages\?.*q=Kerala/);
  await expect(page.locator("article h2, article h3").first()).toContainText(/Kerala|Munnar|Alleppey/);
});

test("filters and sorting live in the URL, survive Back, and are not indexed", async ({ page }) => {
  await page.goto("/tour-packages");
  await page.getByLabel("State or Union Territory").selectOption("kerala");
  await expect(page).toHaveURL(/state=kerala/);
  // Crawlers load the address directly, so check the server response.
  const html = await (await page.request.get(page.url())).text();
  expect(html).toContain('<meta name="robots" content="noindex, follow"/>');
  expect(html).toMatch(/<link rel="canonical" href="[^"]+\/tour-packages"\/>/);
  await page.goBack();
  await expect(page).not.toHaveURL(/state=/);
  await expect(page.getByLabel("State or Union Territory")).toHaveValue("");
  await page.getByLabel("Sort by").selectOption("price-asc");
  await expect(page).toHaveURL(/sort=price-asc/);
  await expect(async () => {
    const prices = (await page.locator("main").getByText(/^₹[\d,]+$/).allInnerTexts()).map((t) => Number(t.replace(/\D/g, "")));
    expect(prices.length).toBeGreaterThan(3);
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
  }).toPass();
  await page.goto("/tour-packages?sort=constructor&hotel=toString&page=zzz");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.goto("/tour-packages?q=zzzzqqq");
  await expect(page.locator("main")).toContainText(/no tours|no packages|nothing|not find/i);
});

test("package page shows the itinerary, honest sample labels and a PDF", async ({ page }) => {
  await page.goto("/tour-packages/kashmir/kashmir-valley-family-holiday");
  await expect(page.getByText("Day 1", { exact: false }).first()).toBeVisible();
  await expect(page.getByText(/sample price/i).first()).toBeVisible();
  const html = await page.content();
  expect(html).not.toContain('"@type":"Offer"');
  expect(html).not.toContain("aggregateRating");
  const pdf = await page.request.get("/api/packages/kashmir-valley-family-holiday/itinerary");
  expect(pdf.headers()["content-type"]).toBe("application/pdf");
  expect((await pdf.body()).subarray(0, 4).toString()).toBe("%PDF");
});

test("guest wishlist survives a reload", async ({ page }) => {
  await page.goto("/tour-packages");
  const heart = page.getByRole("button", { name: /^Save / }).first();
  await heart.click();
  await expect(heart).toHaveAttribute("aria-pressed", "true");
  await page.reload();
  await expect(page.getByRole("link", { name: "Wishlist, 1 saved" })).toBeVisible();
  await page.goto("/wishlist");
  await expect(page.locator("main").getByRole("heading", { level: 3 }).or(page.locator("main").getByRole("heading", { level: 2 })).first()).toBeVisible();
});
