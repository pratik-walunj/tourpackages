import { describe, expect, it, vi } from "vitest";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { checkResetToken, resetToken } from "@/lib/auth/reset";
import { safeNext } from "@/lib/form";
import { sign, verifyCheckoutSignature, verifyWebhookSignature } from "@/lib/payments/signature";

describe("payment signatures", () => {
  const good = sign("order_1|pay_1", "secret");
  it("accepts only an exact match", () => {
    expect(verifyCheckoutSignature("order_1", "pay_1", good, "secret")).toBe(true);
    expect(verifyCheckoutSignature("order_1", "pay_2", good, "secret")).toBe(false);
    expect(verifyCheckoutSignature("order_1", "pay_1", "", "secret")).toBe(false);
  });
  it("fails closed when the secret is missing", () => {
    expect(verifyCheckoutSignature("order_1", "pay_1", sign("order_1|pay_1", ""), "")).toBe(false);
    expect(verifyWebhookSignature("{}", sign("{}", ""), "")).toBe(false);
  });
  it("rejects a changed webhook body", () => expect(verifyWebhookSignature('{"a":2}', sign('{"a":1}', "s"), "s")).toBe(false));
});
describe("passwords", () => {
  it("verifies, salts, and handles unknown users", async () => {
    const [a, b] = await Promise.all([hashPassword("correct horse"), hashPassword("correct horse")]);
    expect(a).not.toBe(b);
    expect(await verifyPassword("correct horse", a)).toBe(true);
    expect(await verifyPassword("wrong", a)).toBe(false);
    expect(await verifyPassword("anything", undefined)).toBe(false);
  });
});
describe("password reset links", () => {
  const user = { id: "user1", passwordHash: "old" };
  it("work once, expire, and need the server secret", () => {
    vi.stubEnv("AUTH_SECRET", "s");
    const token = resetToken(user)!;
    expect(checkResetToken(token, user)).toBe(true);
    expect(checkResetToken(token, { ...user, passwordHash: "new" })).toBe(false);
    expect(checkResetToken(token.replace("user1", "user2"), { ...user, id: "user2" })).toBe(false);
    vi.useFakeTimers({ now: Date.now() + 61 * 60_000 });
    expect(checkResetToken(token, user)).toBe(false);
    vi.useRealTimers();
    vi.stubEnv("AUTH_SECRET", "");
    expect(resetToken(user)).toBeNull();
    expect(checkResetToken(token, user)).toBe(false);
    vi.unstubAllEnvs();
  });
});
describe("safeNext", () => {
  it("keeps same-site paths", () => expect(safeNext("/booking/BKG-1?x=1", "/a")).toBe("/booking/BKG-1?x=1"));
  it.each(["https://evil.test", "//evil.test", "/\\evil.test", "javascript:alert(1)", "/a\nb", undefined])("rejects %s", (v) => expect(safeNext(v, "/a")).toBe("/a"));
});
