// Copies browser screenshots into pictures/, trims the magenta edge. Usage: node save-pictures.mjs <folder> name=id ...
import path from "node:path"; import sharp from "sharp";
const [dir, ...pairs] = process.argv.slice(2);
for (const p of pairs) { const [name, id] = p.split("="); const im = sharp(path.join(dir, `mcp-Claude_Browser-blob-${id}.jpg`)); const { width: w, height: h } = await im.metadata();
  await im.extract({ left: 0, top: 0, width: w - 4, height: h - 2 }).jpeg({ quality: 90 }).toFile(path.join(import.meta.dirname, "pictures", name + ".jpg")); }
console.log(pairs.length, "saved");
