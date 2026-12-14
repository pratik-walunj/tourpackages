import { createHmac } from "node:crypto";
import { expect, test } from "@playwright/test";
import { TEST_ENV } from "../support/env.mjs";
import { fillBooking, newPage, resetLimits, sql, unique } from "./helpers";

test.describe.configure({ mode: "serial" });
test.beforeEach(resetLimits);
const people: [string, number][] = [["Nisha Verma", 34], ["Karan Verma", 36]];

async function startInstant(page: import("@playwright/test").Page) {
  const [d] = await sql<{ id: string; slug: string }>(`SELECT d.id, p.slug FROM "DepartureDate" d JOIN "TourPackage" p ON p.id = d."packageId" JOIN "Availability" a ON a."departureId" = d.id WHERE d.status = 'PUBLISHED' AND d."bookingCloses" > now() AND p."bookingMode" = 'INSTANT' AND a."seatsTotal" - a."seatsHeld" - a."seatsBooked" >= 4 ORDER BY d."startDate" DESC LIMIT 1`);
  await page.goto(`/booking?package=${d.slug}&departure=${d.id}`);
  await fillBooking(page, people, `${unique()}@example.test`);
  await page.getByRole("button", { name: "Hold seats and go to payment" }).click();
  await expect(page.getByText(/accept the booking policies/)).toBeVisible();
  await page.getByRole("checkbox").last().check();
  await page.getByRole("button", { name: "Hold seats and go to payment" }).click();
  await expect(page).toHaveURL(/\/booking\/BKG-/);
  const ref = page.url().split("/").pop()!;
  return { ref, departure: d.id };
}
const seats = async (id: string) => (await sql<{ seatsHeld: number; seatsBooked: number }>('SELECT "seatsHeld", "seatsBooked" FROM "Availability" WHERE "departureId" = $1', [id]))[0];
const status = async (ref: string) => (await sql<{ status: string; paymentState: string }>('SELECT status, "paymentState" FROM "Booking" WHERE reference = $1', [ref]))[0];

test("instant booking confirms only after server verification", async ({ page, browser }) => {
  const { ref, departure } = await startInstant(page);
  const held = await seats(departure);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Complete your payment");

  await page.getByRole("button", { name: /^Pay advance/ }).click();
  await page.getByRole("button", { name: "Simulate failure" }).click();
  await expect(page.getByText("Payment was not completed")).toBeVisible();
  expect((await status(ref)).status).toBe("AWAITING_PAYMENT");

  // A forged success message from the browser changes nothing.
  const [order] = await sql<{ providerOrderId: string }>('SELECT "providerOrderId" FROM "Payment" p JOIN "Booking" b ON b.id = p."bookingId" WHERE b.reference = $1', [ref]);
  const forged = await page.evaluate(async (orderId) => (await fetch("/api/payments/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderId, paymentId: "pay_fake", signature: "0".repeat(64) }) })).status, order.providerOrderId);
  expect(forged).toBe(400);
  expect((await status(ref)).status).toBe("AWAITING_PAYMENT");

  await page.getByRole("button", { name: /^Pay advance/ }).click();
  await page.getByRole("button", { name: "Simulate success" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Your booking is confirmed");
  expect(await status(ref)).toEqual({ status: "CONFIRMED", paymentState: "ADVANCE_PAID" });
  expect(await seats(departure)).toEqual({ seatsHeld: held.seatsHeld - 2, seatsBooked: held.seatsBooked + 2 });

  await page.getByRole("button", { name: /^Pay balance/ }).click();
  await page.getByRole("button", { name: "Simulate success" }).click();
  await expect(page.getByRole("button", { name: /^Pay/ })).toHaveCount(0);
  expect((await status(ref)).paymentState).toBe("PAID");

  const type = await page.evaluate(async (r) => (await fetch(`/api/bookings/${r}/statement`)).headers.get("content-type"), ref);
  expect(type).toBe("application/pdf");

  // Nobody else can open it without the private link.
  const other = await newPage(browser);
  expect((await other.goto(`/booking/${ref}`))!.status()).toBe(404);
  expect(await other.evaluate(async (r) => (await fetch(`/api/bookings/${r}/statement`)).status, ref)).toBe(404);
  const [{ accessToken }] = await sql<{ accessToken: string }>('SELECT "accessToken" FROM "Booking" WHERE reference = $1', [ref]);
  await other.goto(`/booking/${ref}?token=${accessToken}`);
  await expect(other).toHaveURL(`/booking/${ref}`);
  await expect(other.getByRole("heading", { level: 1 })).toHaveText("Your booking is confirmed");
});

test("signed webhook settles a payment once and a bad signature is refused", async ({ page, request }) => {
  const { ref } = await startInstant(page);
  await page.getByRole("button", { name: /^Pay in full/ }).click();
  await expect(page.getByRole("button", { name: "Simulate success" })).toBeVisible();
  const [p] = await sql<{ providerOrderId: string; amountInr: number }>('SELECT "providerOrderId", "amountInr" FROM "Payment" p JOIN "Booking" b ON b.id = p."bookingId" WHERE b.reference = $1', [ref]);
  const body = JSON.stringify({ event: "payment.captured", payload: { payment: { entity: { id: `pay_${unique()}`, order_id: p.providerOrderId, amount: p.amountInr * 100, currency: "INR" } } } });
  const send = (signature: string) => request.post("/api/webhooks/razorpay", { data: body, headers: { "Content-Type": "application/json", "x-razorpay-signature": signature, "x-razorpay-event-id": `evt_${ref}` } });
  expect((await send("bad")).status()).toBe(400);
  expect((await status(ref)).status).toBe("AWAITING_PAYMENT");
  const good = createHmac("sha256", TEST_ENV.RAZORPAY_WEBHOOK_SECRET).update(body).digest("hex");
  expect(await (await send(good)).json()).toEqual({ ok: true });
  expect(await (await send(good)).json()).toEqual({ ok: true, duplicate: true });
  expect(await status(ref)).toEqual({ status: "CONFIRMED", paymentState: "PAID" });
});

test("expired holds release seats through the protected cron route", async ({ page, request }) => {
  const { ref, departure } = await startInstant(page);
  const before = await seats(departure);
  await sql(`UPDATE "Booking" SET "holdExpiresAt" = timezone('utc', now()) - interval '1 minute' WHERE reference = $1`, [ref]);
  expect((await request.get("/api/cron/jobs")).status()).toBe(401);
  expect((await request.get("/api/cron/jobs", { headers: { Authorization: `Bearer ${TEST_ENV.CRON_SECRET}` } })).ok()).toBe(true);
  expect((await seats(departure)).seatsHeld).toBe(before.seatsHeld - 2);
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("The hold on your seats has ended");
});
