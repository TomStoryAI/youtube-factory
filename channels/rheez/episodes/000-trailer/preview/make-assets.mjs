// Prepares the pictures for the moving preview. Usage: node preview/make-assets.mjs <folder with the four quarters>
import { existsSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
const here = import.meta.dirname, src = process.argv[2], W = 1920, H = 1080;
const quarters = { "real-rheez": ["1798454442790-nnjurj", "1798454442790-fee6ym", "1798454442790-o046xk", "1798454442791-6hau4q"], "real-ship": ["1798454442791-niv1gb", "1798454442791-axr07l", "1798454442791-jne5og", "1798454442791-w1r5bj"] };
for (const [name, ids] of Object.entries(quarters)) {
  const files = ids.map((id) => path.join(src, `mcp-Claude_Browser-blob-${id}.jpg`));
  if (!files.every(existsSync)) throw new Error(`quarters of ${name} are missing`);
  const all = await sharp({ create: { width: 2560, height: 1440, channels: 3, background: "#000" } }).composite(files.map((input, i) => ({ input, left: (i % 2) * 1280, top: Math.floor(i / 2) * 720 }))).png().toBuffer();
  await sharp(all).resize(W, H).jpeg({ quality: 94 }).toFile(path.join(here, "assets", `${name}.jpg`));
}
for (const id of ["02", "03", "05", "08", "16", "19", "20", "21", "22"])
  await sharp(path.join(here, "../pictures", `shot-${id}.jpg`)).resize(W, H, { fit: "fill", kernel: "lanczos3" }).sharpen({ sigma: 1.1 }).jpeg({ quality: 94 }).toFile(path.join(here, "assets", `shot-${id}.jpg`));
console.log("assets ready");
