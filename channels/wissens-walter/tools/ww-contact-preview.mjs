// Builds a quick PNG overview of all raw shots (for fast visual QA):
// episodes/<id>-<slug>/work/shots/contact-preview.png
import { readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import sharp from 'sharp';

const ROOT = resolve(import.meta.dirname, '..');
const id = process.argv[2] ?? '001';
const folder = readdirSync(join(ROOT, 'episodes')).find((n) => n === id || n.startsWith(`${id}-`));
const raw = join(ROOT, 'episodes', folder, 'work/shots/raw');
const files = readdirSync(raw)
  .filter((f) => /\.(png|jpe?g)$/i.test(f))
  .sort();
const cols = 4;
const cellW = 360;
const cellH = 640;
const rows = Math.ceil(files.length / cols);
const composites = [];
for (let i = 0; i < files.length; i++) {
  const buf = await sharp(join(raw, files[i]))
    .resize(cellW, cellH, { fit: 'cover' })
    .png()
    .toBuffer();
  composites.push({ input: buf, left: (i % cols) * cellW, top: Math.floor(i / cols) * cellH });
  const label = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="90" height="44"><rect width="90" height="44" fill="#1E1B18"/><text x="10" y="32" font-family="Arial Black, Arial" font-size="30" font-weight="900" fill="#E0A526">${files[i].replace(/\..*/, '')}</text></svg>`,
  );
  composites.push({
    input: label,
    left: (i % cols) * cellW + 6,
    top: Math.floor(i / cols) * cellH + 6,
  });
}
const out = join(ROOT, 'episodes', folder, 'work/shots/contact-preview.png');
await sharp({
  create: { width: cols * cellW, height: rows * cellH, channels: 3, background: '#F4E9D2' },
})
  .composite(composites)
  .png()
  .toFile(out);
console.log(`wrote ${out} (${files.length} shots)`);
