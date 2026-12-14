/** Review aid: puts several screenshots side by side. Usage: tsx scripts/montage.mts <out.jpg> <colWidth> <maxHeight> <offsetTop> <png...> */
import sharp from "sharp";
const [out, cw, mh, off, ...files] = process.argv.slice(2);
const W = Number(cw), H = Number(mh), O = Number(off);
const parts = await Promise.all(files.map(async (f) => { const m = await sharp(f).metadata(); const s = m.width! / W; const top = Math.min(Math.round(O * s), m.height! - 10); return sharp(f).extract({ left: 0, top, width: m.width!, height: Math.min(m.height! - top, Math.round(H * s)) }).resize(W).toBuffer(); }));
await sharp({ create: { width: (W + 12) * files.length, height: H, channels: 3, background: "#888" } }).composite(parts.map((input, i) => ({ input, left: i * (W + 12), top: 0 }))).jpeg({ quality: 78 }).toFile(out);
