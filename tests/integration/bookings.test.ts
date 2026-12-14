import { randomBytes } from "node:crypto";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { changeBookingStatus, createPayment, expireHolds, holdSeats, settlePayment } from "@/features/bookings/service";
import { db } from "@/lib/db";

let departureId = "", packageId = "", staffId = "";
const id = () => randomBytes(6).toString("hex");
const pay = (orderId: string, amountInr: number, paymentId = `pay_${id()}`) => settlePayment({ orderId, paymentId, amountPaise: amountInr * 100, currency: "INR" });
const seats = () => db.availability.findUniqueOrThrow({ where: { departureId } });

beforeEach(async () => {
  if (!process.env.DATABASE_URL!.endsWith("_test")) throw new Error("Integration tests need the test database");
  packageId = (await db.tourPackage.findFirstOrThrow({ where: { fixedDeparture: true } })).id;
  staffId = (await db.user.findFirstOrThrow({ where: { roleId: { not: null } } })).id;
  const start = new Date(Date.UTC(2031, 0, 1 + Math.floor(Math.random() * 3000)));
  departureId = (await db.departureDate.create({ data: { packageId, startDate: start, bookingCloses: start, status: "DRAFT", isDemo: true, availability: { create: { seatsTotal: 4 } } } })).id;
});
afterAll(() => db.$disconnect());

async function booking(over: object = {}, hold = true) {
  if (hold) expect(await db.$transaction((tx) => holdSeats(tx, departureId, 2))).toBe(true);
  return db.booking.create({ data: { reference: `BKG-${id()}`, accessToken: id() + id(), mode: "INSTANT", status: "AWAITING_PAYMENT", packageId, departureId, contactName: "Test", contactEmail: "t@example.test", contactPhone: "+919876543210", travelDate: new Date("2031-01-01"), adults: 2, seats: 2, hotelCategory: "STANDARD", priceBreakdown: [], subtotalInr: 1000, totalInr: 1000, advanceInr: 250, policiesAcceptedAt: new Date(), holdExpiresAt: new Date(Date.now() + 600_000), ...over } });
}
const expire = (bookingId: string) => db.booking.update({ where: { id: bookingId }, data: { holdExpiresAt: new Date(Date.now() - 1000) } });

describe("seat holds", () => {
  it("never oversells when many people book at once", async () => {
    const r = await Promise.all(Array.from({ length: 10 }, () => db.$transaction((tx) => holdSeats(tx, departureId, 1), { maxWait: 20_000 })));
    expect(r.filter(Boolean)).toHaveLength(4);
    expect((await seats()).seatsHeld).toBe(4);
  });
  it("returns seats once when a hold ends", async () => {
    const b = await booking();
    await expire(b.id);
    await Promise.all([expireHolds(), expireHolds()]);
    expect(await seats()).toMatchObject({ seatsHeld: 0, seatsBooked: 0 });
    expect((await db.booking.findUniqueOrThrow({ where: { id: b.id } })).status).toBe("EXPIRED");
  });
});
describe("settlement", () => {
  it("confirms once, even when the callback and webhook arrive together", async () => {
    const b = await booking(), o = await createPayment(b.id, "ADVANCE"), paymentId = `pay_${id()}`;
    const r = await Promise.all([pay(o.orderId, 250, paymentId), pay(o.orderId, 250, paymentId)]);
    expect(r.sort()).toEqual(["already", "confirmed"]);
    expect(await db.booking.findUniqueOrThrow({ where: { id: b.id } })).toMatchObject({ status: "CONFIRMED", paidInr: 250, paymentState: "ADVANCE_PAID" });
    expect(await seats()).toMatchObject({ seatsHeld: 0, seatsBooked: 2 });
    const rest = await createPayment(b.id, "BALANCE");
    expect(rest.amountInr).toBe(750);
    expect(await pay(rest.orderId, 750)).toBe("confirmed");
    expect((await db.booking.findUniqueOrThrow({ where: { id: b.id } })).paymentState).toBe("PAID");
    expect((await seats()).seatsBooked).toBe(2);
  });
  it("holds a wrong amount or currency for review without confirming", async () => {
    const b = await booking(), o = await createPayment(b.id, "ADVANCE");
    expect(await pay(o.orderId, 1)).toBe("review");
    expect(await db.booking.findUniqueOrThrow({ where: { id: b.id } })).toMatchObject({ status: "AWAITING_PAYMENT", paidInr: 0 });
    const c = await createPayment(b.id, "FULL");
    expect(await settlePayment({ orderId: c.orderId, paymentId: `pay_${id()}`, amountPaise: 100_000, currency: "USD" })).toBe("review");
  });
  it("sends a late payment to review when the seats have gone, and confirms when they are free", async () => {
    const b = await booking(), o = await createPayment(b.id, "FULL");
    await expire(b.id); await expireHolds();
    await db.$transaction((tx) => holdSeats(tx, departureId, 3));
    expect(await pay(o.orderId, 1000)).toBe("review");
    await db.availability.update({ where: { departureId }, data: { seatsHeld: 0 } });
    const c = await booking(), p = await createPayment(c.id, "FULL");
    await expire(c.id); await expireHolds();
    expect(await pay(p.orderId, 1000)).toBe("confirmed");
    expect(await seats()).toMatchObject({ seatsHeld: 0, seatsBooked: 2 });
  });
  it("ignores unknown orders", async () => expect(await pay("order_none", 1)).toBe("unknown"));
});
describe("staff changes", () => {
  it("returns booked seats on cancellation and cannot confirm by hand", async () => {
    const b = await booking(), o = await createPayment(b.id, "FULL");
    await expect(changeBookingStatus(b.id, "CONFIRMED", staffId)).rejects.toThrow("cannot be changed");
    await pay(o.orderId, 1000);
    await changeBookingStatus(b.id, "CANCELLED", staffId, "Customer asked");
    expect(await seats()).toMatchObject({ seatsHeld: 0, seatsBooked: 0 });
    await expect(changeBookingStatus(b.id, "CANCELLED", staffId)).rejects.toThrow();
  });
});
