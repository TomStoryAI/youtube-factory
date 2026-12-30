#!/usr/bin/env node
/** The slip of 034: the good second of Wan, then our own ring snaps shut and wobbles. Also gives the ring next to the door its colour. */
import { copyFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

const [from, end, out, door, doorOut] = process.argv.slice(2);
if (!doorOut)
  throw new Error('usage: slip.mjs <clip folder> <end.png> <out folder> <door.png> <door out.png>');
const name = (i) => `${String(i).padStart(4, '0')}.png`;
/** Until here her tail is still going into the hole. */
const GOOD = 20;
const CLOSING = 13;
mkdirSync(join(out, 'raw'), { recursive: true });
for (let i = 1; i <= GOOD; i++) copyFileSync(join(from, 'raw', name(i)), join(out, 'raw', name(i)));
const { data } = await sharp(end).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const wall = `rgb(${[0, 1, 2].map((c) => data[3 * (480 * 300 + 200) + c]).join()})`;
for (let i = 0; i < CLOSING; i++) {
  const t = i / 16;
  const a = 0.42 * Math.exp(-t * 5.5) * Math.cos(t * 26);
  const [rx, ry] = [37 * (1 + a), 105 * (1 - 0.35 * a)];
  const [hx, hy] = [13 * (1 + 1.6 * a), 38 * (1 + 1.3 * a)];
  const [x, y] = [258, 508];
  const ring = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="848">
    <rect x="196" y="380" width="101" height="182" fill="${wall}"/>
    <ellipse cx="${x + 4}" cy="${y + 4}" rx="${rx}" ry="${ry}" fill="#056f8c"/><ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#f0608c"/>
    <ellipse cx="${x - 1}" cy="${y - 5}" rx="${rx * 0.8}" ry="${ry * 0.88}" fill="none" stroke="#ffa6c2" stroke-width="6"/>
    <ellipse cx="${x - 5}" cy="${y}" rx="${Math.max(3, hx)}" ry="${Math.max(6, hy)}" fill="#3a1420"/></svg>`;
  await sharp(end)
    .composite([{ input: Buffer.from(ring) }])
    // The same kind of picture as those of Wan, or ffmpeg starts again in the middle.
    .removeAlpha()
    .png()
    .toFile(join(out, 'raw', name(GOOD + 1 + i)));
}
const pic = await sharp(door).removeAlpha().raw().toBuffer({ resolveWithObject: true });
for (let y = 600; y < 920; y++)
  for (let x = 0; x < 250; x++) {
    const i = 3 * (y * pic.info.width + x);
    const [r, g, b] = pic.data.subarray(i, i + 3);
    if (!(r > g * 1.35 && b > g)) continue;
    const light = (0.45 * r + 0.55 * g) / 92;
    for (const [c, to] of [236, 94, 136].entries())
      pic.data[i + c] = Math.min(255, to * light ** 0.5);
  }
await sharp(pic.data, { raw: pic.info }).png().toFile(doorOut);
