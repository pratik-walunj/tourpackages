/** Review aid: full-page screenshots. Usage: tsx scripts/shots.mts <outdir> <width> <base> <path...> */
import { chromium } from "@playwright/test";
const [out, width, base, ...paths] = process.argv.slice(2);
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: Number(width), height: Number(width) < 700 ? 800 : 900 }, reducedMotion: "reduce" });
p.on("console", (m) => { if (m.type() === "error") console.log("console:", m.text().slice(0, 300)); });
p.on("pageerror", (e) => console.log("pageerror:", String(e).slice(0, 300)));
await p.addInitScript(() => localStorage.setItem("consent-v1", "denied"));
for (const path of paths) {
  await p.goto(base + path, { waitUntil: "load" });
  const h = await p.evaluate(() => document.body.scrollHeight);
  for (let y = 0; y < h; y += 700) { await p.evaluate((v) => scrollTo(0, v), y); await p.waitForTimeout(60); }
  await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(500);
  const overflow = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  const name = `${path.replace(/^\//, "").replace(/\W+/g, "_") || "home"}-${width}`;
  await p.screenshot({ path: `${out}/${name}.png`, fullPage: true });
  console.log(name, "height", h, overflow > 0 ? `OVERFLOW ${overflow}` : "ok");
}
await b.close();
