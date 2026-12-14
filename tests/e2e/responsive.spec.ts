import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const PAGES = ["/", "/hotels", "/hotels/sample-hotel-somnath", "/vehicle-rental", "/vehicle-rental/suv", "/pilgrimage-tours/12-jyotirlinga", "/destinations", "/destinations/kerala", "/destinations/kerala/munnar", "/tour-packages", "/tour-packages/kashmir", "/tour-packages/kashmir/kashmir-valley-family-holiday", "/tour-packages/kerala/from-ahmedabad", "/pilgrimage-tours", "/pilgrimage-tours/12-jyotirlinga", "/wildlife-tours/jim-corbett", "/honeymoon-packages", "/fixed-departures", "/customized-tours", "/travel-guides", "/travel-guides/kashmir-vs-himachal-pradesh", "/contact-us", "/privacy-policy", "/login", "/register"];

for (const width of [320, 375, 390, 430, 768, 1024, 1280, 1440, 1920]) {
  test(`no horizontal overflow or clipped header at ${width}px`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width, height: 900 });
    for (const path of PAGES) {
      await page.goto(path);
      const r = await page.evaluate(() => {
        const header = document.querySelector("header")!;
        const clipped = [...header.querySelectorAll("a,button")].filter((e) => { const b = e.getBoundingClientRect(); return b.width > 0 && getComputedStyle(e).visibility !== "hidden" && (b.right > innerWidth + 1 || b.left < -1) && !e.className.toString().includes("sr-only"); });
        return { over: document.documentElement.scrollWidth - document.documentElement.clientWidth, clipped: clipped.map((e) => e.textContent) };
      });
      expect.soft(r, `${path} at ${width}`).toEqual({ over: 0, clipped: [] });
    }
  });
}

for (const [name, width] of [["desktop", 1440], ["mobile", 375]] as const) {
  test(`no WCAG A or AA violations found by axe, ${name}`, async ({ page }) => {
    test.setTimeout(180_000);
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const path of PAGES) {
      await page.goto(path);
      const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
      expect.soft(violations.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}`), path).toEqual([]);
    }
  });
}
