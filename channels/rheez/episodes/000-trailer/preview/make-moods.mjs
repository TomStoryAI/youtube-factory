// His face very close, twice at exactly the same place: sad and angry. Saved in two halves from the browser, 800 of 1344 points each, the right half starts at 544.
import path from "node:path";
import sharp from "sharp";
const src = process.env.PICTURES ?? ".", here = import.meta.dirname;
for (const [name, ids] of Object.entries({ "real-sad": ["1798543198389-b0zf31", "1798543198389-wpqaxj"], "real-angry": ["1798543129506-ijj3xm", "1798543129506-p8xnwj"] })) {
  const files = ids.map((id) => path.join(src, `mcp-Claude_Browser-blob-${id}.jpg`)), { width } = await sharp(files[0]).metadata(), s = width / 800;
  const [left, right] = await Promise.all(files.map((f) => sharp(f).extract({ left: 0, top: 0, width: Math.floor(798 * s), height: Math.floor(754 * s) }).toBuffer()));
  const w = Math.floor(1342 * s), h = Math.floor(754 * s);
  const { data, info } = await sharp({ create: { width: w, height: h, channels: 3, background: "#000" } }).composite([{ input: right, left: Math.round(544 * s), top: 0 }, { input: left, left: 0, top: 0 }]).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  // it is night outside: no daylight in the window
  for (let y = 0; y < h * 0.7; y++) for (let x = 0; x < w * 0.13; x++) { const i = (y * w + x) * 3, l = (data[i] + data[i + 1] + data[i + 2]) / 3; if (l > 48 && data[i + 2] >= data[i] - 4) { const k = 34 + (l - 48) * 0.05; data[i] = (data[i] / l) * k * 0.7; data[i + 1] = (data[i + 1] / l) * k * 0.9; data[i + 2] = (data[i + 2] / l) * k * 1.15; } }
  console.log(name, width, w, h);
  for (const folder of ["assets", "../pictures"]) await sharp(data, { raw: info }).resize(1920, 1080, { fit: "fill", kernel: "lanczos3" }).sharpen({ sigma: 0.7 }).jpeg({ quality: 94 }).toFile(path.join(here, folder, `${name}.jpg`));
}
