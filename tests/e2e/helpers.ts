import { expect, type Browser, type Page } from "@playwright/test";
import pg from "pg";
import { TEST_ENV } from "../support/env.mjs";

export const OWNER = { email: TEST_ENV.SEED_ADMIN_EMAIL, password: TEST_ENV.SEED_ADMIN_PASSWORD };
export const day = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);
export const unique = () => Math.random().toString(36).slice(2, 8);
export const mobile = () => `9${String(Math.floor(Math.random() * 1e9)).padStart(9, "0")}`;

export async function sql<T = Record<string, unknown>>(text: string, values: unknown[] = []) {
  if (!TEST_ENV.DATABASE_URL.endsWith("_test")) throw new Error("Browser tests need the test database");
  const c = new pg.Client({ connectionString: TEST_ENV.DATABASE_URL });
  await c.connect();
  try { return (await c.query(text, values)).rows as T[]; } finally { await c.end(); }
}
export const resetLimits = () => sql('DELETE FROM "RateLimit"');

export async function signIn(page: Page, who = OWNER, to: RegExp = /\/admin/) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(who.email);
  await page.getByLabel("Password").fill(who.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(to);
}
export async function newPage(browser: Browser) { return (await browser.newContext()).newPage(); }

/** Fills the booking form up to the review step. */
export async function fillBooking(page: Page, people: [string, number][], email: string) {
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByLabel("Full name").fill(people[0][0]);
  await page.getByLabel("Mobile number").fill(mobile());
  await page.getByLabel("Email").fill(email);
  for (const [i, [name, age]] of people.entries()) {
    await page.getByLabel(`Adult ${i + 1} name`).fill(name);
    await page.getByLabel(new RegExp(`^Adult ${i + 1} age`)).fill(String(age));
  }
  await page.getByRole("button", { name: "Review booking" }).click();
  await expect(page.getByRole("heading", { name: "Review and confirm" })).toBeVisible();
}
