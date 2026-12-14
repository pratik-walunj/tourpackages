// Settings for automated tests. The test database is separate from the development one and is recreated each time.
import "dotenv/config";
const dev = new URL(process.env.DATABASE_URL);
const test = new URL(dev);
test.pathname = `${dev.pathname.replace(/_test$/, "")}_test`;
export const ADMIN_DATABASE_URL = (() => { const u = new URL(dev); u.pathname = "/postgres"; return u.href; })();
export const PORT = 3102;
export const BASE_URL = `http://localhost:${PORT}`;
export const TEST_ENV = {
  DATABASE_URL: test.href, NEXT_PUBLIC_SITE_URL: BASE_URL, SITE_INDEXABLE: "true", NEXT_DIST_DIR: ".next-e2e", UPLOAD_DIR: "./.uploads-test",
  SEED_ADMIN_EMAIL: "owner@example.test", SEED_ADMIN_PASSWORD: "test-owner-password", AUTH_SECRET: "test-auth-secret", CRON_SECRET: "test-cron-secret",
  PAYMENTS_PROVIDER: "mock", ALLOW_MOCK_PAYMENTS: "true", RAZORPAY_KEY_ID: "", RAZORPAY_KEY_SECRET: "test-key-secret", RAZORPAY_WEBHOOK_SECRET: "test-webhook-secret", CRM_PROVIDER: "none",
  NEXT_PUBLIC_GTM_ID: "", NEXT_PUBLIC_GA4_ID: "", NEXT_PUBLIC_GOOGLE_ADS_ID: "", NEXT_PUBLIC_META_PIXEL_ID: "", NEXT_PUBLIC_CLARITY_ID: "",
};
