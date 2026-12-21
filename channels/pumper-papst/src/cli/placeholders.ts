import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import sharp from 'sharp';

/** Writes a numbered 9:16 placeholder still for the dry run. */
export async function makePlaceholderImage(
  index: number,
  width: number,
  height: number,
  out: string,
): Promise<void> {
  mkdirSync(dirname(out), { recursive: true });

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#2b241c"/>
      <stop offset="100%" stop-color="#6b4a2a"/>
    </linearGradient>
  </defs>
  <rect width="100%" height="100%" fill="url(#bg)"/>
  <text x="50%" y="46%" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="${Math.round(
    width * 0.34,
  )}" fill="#d4af5a">${index}</text>
  <text x="50%" y="58%" text-anchor="middle" font-family="sans-serif" font-size="${Math.round(
    width * 0.055,
  )}" letter-spacing="10" fill="#f5f0e6">DRY RUN</text>
</svg>`;

  await sharp(Buffer.from(svg)).png().toFile(out);
}
