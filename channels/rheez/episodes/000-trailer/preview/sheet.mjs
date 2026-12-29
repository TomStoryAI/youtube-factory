// node sheet.mjs folder out.jpg [columns] [width] [every]: the pictures of a folder on one sheet, every nth
import { readdirSync } from "node:fs";
import sharp from "sharp";
const [, , dir, out, cols = 4, w = 480, every = 1] = process.argv, list = readdirSync(dir).filter((f) => /\.(jpg|png)$/.test(f)).filter((_, i, a) => i % every === 0 || i === a.length - 1), p = []; let h = 0;
for (const [i, f] of list.entries()) { const m = await sharp(`${dir}/${f}`).metadata(); h ||= Math.round((w * m.height) / m.width); p.push({ input: await sharp(`${dir}/${f}`).resize(+w, h).toBuffer(), left: (i % cols) * w, top: Math.floor(i / cols) * h }); }
await sharp({ create: { width: cols * w, height: Math.ceil(list.length / cols) * h, channels: 3, background: "#222" } }).composite(p).jpeg({ quality: 90 }).toFile(out);
