import { describe, expect, it } from "vitest";
import { readForm, SITE_PATH, slugify, type Field } from "@/features/admin/fields";
import { filterWhere, isFiltered, parseFilters, withParams } from "@/features/catalogue/search";
import { durationSlug, monthRanges } from "@/lib/utils";
import { bookingInput } from "@/lib/validation/booking";
import { phone } from "@/lib/validation/common";
import { enquiryInput } from "@/lib/validation/enquiry";

const soon = new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10);

describe("phone", () => {
  it.each(["9876543210", "+91 98765 43210", "098765-43210", "0091 9876543210"])("normalises %s", (v) => expect(phone.parse(v)).toBe("+919876543210"));
  it("accepts an overseas number", () => expect(phone.parse("+44 7911 123456")).toBe("+447911123456"));
  it.each(["", "12345", "1234567890", "+915555555555"])("rejects %s", (v) => expect(phone.safeParse(v).success).toBe(false));
});
describe("enquiry", () => {
  const ok = { type: "QUICK", name: "Asha Rao", phone: "9876543210", destination: "Kerala", travelDate: soon, travellers: "2" };
  it("accepts the six-field form", () => expect(enquiryInput.safeParse(ok).success).toBe(true));
  it.each([{ travelDate: "2020-01-01" }, { travellers: 0 }, { name: "x" }, { name: "Visit www.spam.test" }, { destination: "" }])("rejects %o", (bad) => expect(enquiryInput.safeParse({ ...ok, ...bad }).success).toBe(false));
  it("needs the return date after the start date", () => expect(enquiryInput.safeParse({ ...ok, type: "CUSTOM_TRIP", returnDate: new Date(Date.now() + 86_400_000).toISOString().slice(0, 10) }).success).toBe(false));
});
describe("booking", () => {
  const ok = { packageId: "p", travelDate: soon, adults: 2, children: 0, infants: 0, rooms: 1, childBeds: false, hotelCategory: "STANDARD", addOnIds: [], name: "Asha Rao", email: "asha@example.test", phone: "9876543210", travellers: [{ fullName: "Asha Rao", age: 40 }, { fullName: "Ravi Rao", age: 42 }], acceptPolicies: true };
  it("accepts matching travellers", () => expect(bookingInput.safeParse(ok).success).toBe(true));
  it("rejects ages that do not match the price", () => expect(bookingInput.safeParse({ ...ok, travellers: [ok.travellers[0], { fullName: "Mini Rao", age: 8 }] }).success).toBe(false));
  it("needs policies and a date", () => {
    expect(bookingInput.safeParse({ ...ok, acceptPolicies: false }).success).toBe(false);
    expect(bookingInput.safeParse({ ...ok, travelDate: undefined }).success).toBe(false);
  });
});
describe("filters", () => {
  it("ignores malformed values", () => expect(parseFilters({ state: "'; DROP TABLE", hotel: "toString", sort: "constructor", page: "-4", budget: "x", month: "13" })).toMatchObject({ state: undefined, hotel: undefined, sort: "recommended", page: 1, min: undefined, month: undefined }));
  it("reads ranges", () => expect(parseFilters({ budget: "40000-", nights: "3-4" })).toMatchObject({ min: 40_000, max: undefined, nightsMin: 3, nightsMax: 4 }));
  it("always limits to published packages", () => expect(filterWhere(parseFilters({}))).toEqual({ AND: [{ status: "PUBLISHED" }] }));
  it("marks filtered URLs but not plain pages", () => { expect(isFiltered({ page: "2" })).toBe(false); expect(isFiltered({ state: "kerala" })).toBe(true); });
  it("builds links", () => expect(withParams({ state: "goa", page: "3" }, { page: undefined })).toBe("?state=goa"));
});
describe("helpers", () => {
  it("writes month ranges across the year end", () => { expect(monthRanges([10, 11, 12, 1, 2, 3])).toBe("October to March"); expect(monthRanges([4, 5, 9])).toBe("April to May, and September"); });
  it("makes slugs", () => { expect(durationSlug(5)).toBe("5-nights-6-days"); expect(slugify("Daman & Diu, Pāṇḍav!")).toBe("daman-and-diu-pandav"); });
  it.each(["//evil.test", "https://evil.test", "javascript:x", "/\\evil"])("keeps redirects on this site: %s", (v) => expect(SITE_PATH.test(v)).toBe(false));
});
describe("admin form reader", () => {
  const fields: Field[] = [{ name: "title", label: "Title", kind: "text", required: true }, { name: "nights", label: "Nights", kind: "number", min: 1, required: true }, { name: "image", label: "Image", kind: "image" }, { name: "days", label: "Days", kind: "rows", fields: [{ name: "title", label: "Title", kind: "text", required: true }] }];
  const form = (o: Record<string, string>) => { const f = new FormData(); for (const [k, v] of Object.entries(o)) f.set(k, v); return f; };
  it("returns typed values", () => expect(readForm(fields, form({ title: " A ", nights: "3", days: '[{"title":"Day"}]' }))).toEqual({ data: { title: "A", nights: 3, image: null, days: [{ title: "Day" }] }, errors: {} }));
  it("reports every problem and ignores unknown fields", () => {
    const r = readForm(fields, form({ nights: "0", image: "javascript:alert(1)", days: '[{"title":""}]', passwordHash: "x" }));
    expect(Object.keys(r.errors).sort()).toEqual(["days", "image", "nights", "title"]);
    expect(r.data).not.toHaveProperty("passwordHash");
  });
});
