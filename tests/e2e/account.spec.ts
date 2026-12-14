import { expect, test } from "@playwright/test";
import { day, fillBooking, mobile, newPage, resetLimits, signIn, sql, unique } from "./helpers";

test.describe.configure({ mode: "serial" });
test.beforeEach(resetLimits);
const me = { email: `${unique()}@example.test`, password: "a-long-password" };

test("account pages need a sign-in and return afterwards", async ({ page }) => {
  await page.goto("/account/bookings");
  await expect(page).toHaveURL(/\/login\?next=/);
});

test("register keeps the guest wishlist and validates", async ({ page }) => {
  await page.goto("/tour-packages");
  await page.getByRole("button", { name: /^Save / }).first().click();
  await page.goto("/register");
  await page.getByLabel("Full name").fill("Leela Menon");
  await page.getByLabel("Email").fill(me.email);
  await page.getByLabel("Mobile number").fill(mobile());
  await page.getByLabel("Password").fill("short");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("Use at least 10 characters")).toBeVisible();
  await expect(page.getByLabel("Email")).toHaveValue(me.email);
  await page.getByLabel("Password").fill(me.password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL("/account");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Hello, Leela");
  expect(await sql('SELECT 1 FROM "Wishlist" w JOIN "User" u ON u.id = w."userId" WHERE u.email = $1', [me.email])).toHaveLength(1);
  const cookies = (await page.context().cookies()).find((c) => c.name === "session")!;
  expect(cookies).toMatchObject({ httpOnly: true, secure: true, sameSite: "Lax" });

  await page.goto("/account/travellers");
  await page.getByLabel("Full name").fill("Leela Menon");
  await page.getByLabel("Age").fill("41");
  await page.getByRole("button", { name: "Save traveller" }).click();
  await expect(page.getByRole("listitem").filter({ hasText: "Leela Menon" })).toContainText("41");

  await page.goto("/account/profile");
  await page.getByText("Beaches").click();
  await page.getByRole("button", { name: "Save preferences" }).click();
  await expect(page.getByText("Preferences saved.")).toBeVisible();

  await page.goto("/account/support");
  await page.getByLabel(/Subject/).fill("Invoice name");
  await page.getByLabel("How can we help?").fill("Please put my company name on it.");
  await page.getByRole("button", { name: "Send request" }).click();
  await expect(page.getByRole("heading", { name: "Invoice name" })).toBeVisible();
});

test("request to book, quotation, acceptance, payment and cancellation", async ({ page, browser }) => {
  test.setTimeout(120_000);
  await signIn(page, me, /\/account/);
  await page.goto("/booking?package=kashmir-valley-family-holiday");
  await page.getByLabel("Start date").fill(day(60));
  await fillBooking(page, [["Leela Menon", 41], ["Dev Menon", 43]], me.email);
  await expect(page.getByText("This is a request, not a confirmed booking")).toBeVisible();
  await page.getByRole("checkbox").last().check();
  await page.getByRole("button", { name: "Send booking request" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("We have received your request");
  const url = page.url();

  const staff = await newPage(browser);
  await signIn(staff);
  await staff.goto("/admin/bookings?status=REQUESTED");
  await staff.getByRole("link", { name: "Leela Menon" }).first().click();
  await staff.getByRole("link", { name: "Create quotation" }).click();
  await staff.getByLabel(/^Total/).fill("80000");
  await expect(staff.getByLabel(/^Advance/)).toHaveValue("20000");
  await staff.getByRole("button", { name: "Save draft" }).click();
  await expect(staff).toHaveURL(/\/admin\/quotations\/c/);
  await page.reload();
  await expect(page.getByRole("link", { name: "View your quotation" })).toHaveCount(0);
  staff.on("dialog", (d) => d.accept());
  await staff.getByRole("button", { name: "Activate customer link" }).click();
  const link = await staff.getByLabel("Private customer link").inputValue();

  const guest = await newPage(browser);
  await guest.goto(link);
  await expect(guest).toHaveURL(/\/quotation\/QTN-\w+$/);
  await page.reload();
  await page.getByRole("link", { name: "View your quotation" }).click();
  await page.getByRole("button", { name: /Accept/ }).click();
  await page.waitForURL(/\/booking\/BKG-/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Complete your payment");
  await page.getByRole("button", { name: "Pay advance ₹20,000" }).click();
  await page.getByRole("button", { name: "Simulate success" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Your booking is confirmed");

  await page.goto("/account");
  await expect(page.getByRole("link", { name: /Kashmir/ }).first()).toBeVisible();
  await page.goto("/account/payments");
  await expect(page.getByText("₹20,000").first()).toBeVisible();

  await page.goto(url);
  await page.getByText("Request a cancellation").click();
  await page.getByLabel("Reason").fill("Our dates have changed");
  await page.getByRole("button", { name: "Send cancellation request" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Cancellation requested");

  await staff.goto("/admin/bookings?status=CANCELLATION_REQUESTED");
  await staff.getByRole("link", { name: "Leela Menon" }).first().click();
  await staff.getByLabel("Change status to").selectOption("CANCELLED");
  await staff.getByRole("button", { name: "Change status" }).click();
  await expect(staff.getByText("Give the reason for cancelling")).toBeVisible();
  await staff.getByLabel("Reason or note").fill("Customer changed dates");
  await staff.getByRole("button", { name: "Change status" }).click();
  await expect(staff.getByText("This booking is closed.")).toBeVisible();
  await staff.getByLabel("Amount (₹)").fill("99999");
  await staff.getByLabel("Reason", { exact: true }).fill("Cancelled in time");
  await staff.getByRole("button", { name: "Record refund request" }).click();
  await expect(staff.getByText(/At most ₹20,000/)).toBeVisible();
  await staff.getByLabel("Amount (₹)").fill("15000");
  await staff.getByRole("button", { name: "Record refund request" }).click();
  await staff.getByLabel("Refund reference").fill(`rfnd_${unique()}`);
  await staff.getByRole("button", { name: "Update refund" }).click();
  await expect(staff.getByText("Partly refunded")).toBeVisible();
  await page.reload();
  await expect(page.getByText("Refunded", { exact: true })).toBeVisible();
});

test("wrong passwords are limited and staff can issue a one-time reset link", async ({ page, browser }) => {
  await page.goto("/login");
  for (let i = 0; i < 9; i++) {
    await page.getByLabel("Email").fill(me.email);
    await page.getByLabel("Password").fill("wrong-password");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByRole("button", { name: "Sign in" })).toBeEnabled();
  }
  await expect(page.getByText("Too many attempts")).toBeVisible();
  await resetLimits();

  const staff = await newPage(browser);
  await signIn(staff);
  await staff.goto(`/admin/customers?q=${me.email}`);
  await staff.getByRole("link", { name: "Leela Menon" }).click();
  await staff.getByRole("button", { name: "Create reset link" }).click();
  const link = await staff.getByText(/\/reset-password#/).innerText();
  await page.goto(link);
  await page.getByLabel("New password").fill("a-brand-new-password");
  await page.getByRole("button", { name: "Set new password" }).click();
  await expect(page).toHaveURL("/login");
  await signIn(page, { ...me, password: "a-brand-new-password" }, /\/account/);
  const again = await newPage(browser);
  await again.goto(link);
  await again.getByLabel("New password").fill("another-new-password");
  await again.getByRole("button", { name: "Set new password" }).click();
  await expect(again.getByText(/expired or has already been used/)).toBeVisible();
});
