/** Review aid: writes numbered contact sheets of destination photos. Usage: tsx scripts/contact-sheet.mts <outdir> [slug...] */
import { readdirSync } from "node:fs";
import sharp from "sharp";
const [out, ...only] = process.argv.slice(2);
const files = readdirSync("public/images/destinations").filter((f) => f.endsWith(".webp") && (!only.length || only.includes(f.replace(".webp", "")))).sort();
const C = 9, R = 7, W = 210, H = 160;
for (let s = 0; s * C * R < files.length; s++) {
  const part = files.slice(s * C * R, (s + 1) * C * R);
  const layers = await Promise.all(part.map(async (f, i) => [
    { input: await sharp(`public/images/destinations/${f}`).resize(W - 4, H - 24, { fit: "cover" }).toBuffer(), left: (i % C) * W + 2, top: Math.floor(i / C) * H },
    { input: Buffer.from(`<svg width="${W}" height="22"><text x="4" y="15" font-size="13" font-family="Arial">${f.replace(".webp", "")}</text></svg>`), left: (i % C) * W, top: Math.floor(i / C) * H + H - 23 },
  ]));
  await sharp({ create: { width: C * W, height: Math.ceil(part.length / C) * H, channels: 3, background: "#fff" } }).composite(layers.flat()).jpeg({ quality: 80 }).toFile(`${out}/sheet-${s + 1}.jpg`);
}
console.log(files.length);
