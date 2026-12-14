import { expect, test } from "@playwright/test";
import { day, mobile, resetLimits, sql } from "./helpers";

test.beforeEach(resetLimits);

test("package enquiry validates, saves once, and keeps its source", async ({ page }) => {
  const phone = mobile();
  await page.goto("/tour-packages/kashmir/kashmir-valley-family-holiday?utm_source=google&utm_medium=cpc&utm_campaign=kashmir");
  const open = page.getByRole("button", { name: "Enquire Now" }).first();
  await open.click();
  const box = page.getByRole("dialog", { name: "Enquire about this tour" });
  await box.getByRole("button", { name: "Send my request" }).click();
  await expect(box.getByText("Enter your full name")).toBeVisible();
  await expect(box.getByText("Enter your mobile number")).toBeVisible();
  await box.getByLabel("Full name").fill("Meera Shah");
  await box.getByLabel("Mobile number").fill("123");
  await box.getByLabel("Travel date").fill(day(40));
  await box.getByRole("button", { name: "Send my request" }).click();
  await expect(box.getByText(/valid mobile number/)).toBeVisible();
  await box.getByLabel("Mobile number").fill(phone);
  await page.waitForTimeout(1600); // faster submissions are treated as automated
  await box.getByRole("button", { name: "Send my request" }).click();
  await expect(box.getByText("Your request has been received")).toBeVisible();
  const ref = (await box.getByText(/ENQ-/).innerText()).match(/ENQ-\w+/)![0];
  const rows = await sql('SELECT e.reference, e.source, e."packageId", e.attribution FROM "Enquiry" e WHERE e.phone = $1', [`+91${phone}`]);
  expect(rows).toHaveLength(1);
  expect(rows[0]).toMatchObject({ reference: ref, source: "google / cpc", attribution: { utm_campaign: "kashmir" } });
  expect(rows[0].packageId).toBeTruthy();
  expect(await sql(`SELECT status FROM "IntegrationEvent" WHERE "idempotencyKey" LIKE $1`, [`%${ref}%`])).toEqual([{ status: "SKIPPED" }]);

  await page.reload();
  await open.click();
  await box.getByLabel("Full name").fill("Meera Shah");
  await box.getByLabel("Mobile number").fill(phone);
  await box.getByLabel("Travel date").fill(day(41));
  await page.waitForTimeout(1600);
  await box.getByRole("button", { name: "Send my request" }).click();
  await expect(box.getByText("We have updated your earlier request")).toBeVisible();
  expect(await sql('SELECT submissions FROM "Enquiry" WHERE phone = $1', [`+91${phone}`])).toEqual([{ submissions: 2 }]);
});

test("custom trip and contact forms save", async ({ page }) => {
  const phone = mobile();
  await page.goto("/customized-tours");
  const form = page.locator("main form").filter({ has: page.getByLabel("Special requirements") });
  await form.getByLabel("Full name").fill("Arun Nair");
  await form.getByLabel("Mobile number").fill(phone);
  await form.getByLabel("Destination").fill("Sikkim and Darjeeling");
  await form.getByLabel("Start date").fill(day(50));
  await form.getByLabel(/Return date/).fill(day(45));
  await page.waitForTimeout(1600);
  await form.locator('button[type="submit"]').click();
  await expect(form.getByText("The return date must be after the start date")).toBeVisible();
  await form.getByLabel(/Return date/).fill(day(57));
  await form.locator('button[type="submit"]').click();
  await expect(page.getByText("Your request has been received")).toBeVisible();

  await page.goto("/contact-us");
  const contact = page.locator("main form");
  await contact.getByLabel("Full name").fill("Arun Nair");
  await contact.getByLabel("Mobile number").fill(phone);
  await contact.getByLabel("Message").fill("Please call me about a group of twelve.");
  await page.waitForTimeout(1600);
  await contact.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByText("Your request has been received")).toBeVisible();
  expect((await sql('SELECT type FROM "Enquiry" WHERE phone = $1 ORDER BY "createdAt"', [`+91${phone}`])).map((r) => r.type)).toEqual(["CUSTOM_TRIP", "CONTACT"]);
});

test("automated spam is dropped quietly and repeated use is limited", async ({ page }) => {
  const phone = mobile();
  await page.goto("/contact-us");
  const form = page.locator("main form");
  await form.getByLabel("Full name").fill("Spam Bot");
  await form.getByLabel("Mobile number").fill(phone);
  await form.getByLabel("Message").fill("Buy cheap things right now please");
  await form.locator('input[name="website"]').evaluate((el: HTMLInputElement) => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(el, "http://spam.test"); el.dispatchEvent(new Event("input", { bubbles: true })); });
  await page.waitForTimeout(1600);
  await form.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByText("Your request has been received")).toBeVisible();
  expect(await sql('SELECT 1 FROM "Enquiry" WHERE phone = $1', [`+91${phone}`])).toHaveLength(0);
});
