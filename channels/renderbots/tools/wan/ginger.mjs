#!/usr/bin/env node
/** Gives brown or black fur the ginger of our cat, only inside a shape; white, eyes and nose stay. ginger.mjs <in> <out> <dark: 0|1> "<x,y x,y …>"; in and out may be folders */
import { mkdirSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

const [source, target, dark, shape] = process.argv.slice(2);
if (!shape) throw new Error('usage: ginger.mjs <in> <out> <0|1> "<shape>"');
const folder = statSync(source).isDirectory();
if (folder) mkdirSync(target, { recursive: true });
for (const f of folder ? readdirSync(source) : ['']) await tint(join(source, f), join(target, f));

async function tint(from, out) {
  const { data, info } = await sharp(from)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const mask = await sharp(
    Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%"/>${shape
        .split('|')
        .map((s) => `<polygon points="${s}" fill="#fff"/>`)
        .join('')}</svg>`,
    ),
  )
    .blur(4)
    .greyscale()
    .raw()
    .toBuffer();
  for (let i = 0; i < width * height; i++) {
    if (!mask[i]) continue;
    const [r, g, b] = data.subarray(3 * i, 3 * i + 3);
    const top = Math.max(r, g, b);
    const colour = top ? (top - Math.min(r, g, b)) / top : 0;
    // White fur is bright and grey; green eyes have more green than red.
    const brown = r > g * 1.12 && g > b && colour > 0.3 ? 1 : 0;
    const black = dark === '1' && top < 120 ? 1 : 0;
    const k = (mask[i] / 255) * Math.max(0.55 * brown, 0.85 * black);
    if (!k) continue;
    const light = Math.min(
      1,
      (dark === '1' ? 0.55 : 0.32) + 0.85 * ((0.3 * r + 0.59 * g + 0.11 * b) / 255) ** 0.8,
    );
    for (const [c, to] of [238, 140, 48].entries())
      data[3 * i + c] = Math.round(
        data[3 * i + c] * (1 - k) + Math.min(255, to * light * 1.15) * k,
      );
  }
  await sharp(data, { raw: info }).png().toFile(out);
}
