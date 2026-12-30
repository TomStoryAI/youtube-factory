#!/usr/bin/env node
/**
 * Makes clips of Wan large and smooth: 480×848 at 16 pictures a second → 1080×1920 at 64.
 *   node tools/wan/large.mjs [--draft] <clip folder> …   reads <clip>/raw, writes <clip>/large
 * --draft: only smooth, not sharp, a tenth of the time, writes <clip>/draft
 */
import { copyFileSync, mkdirSync, readdirSync, rmdirSync, unlinkSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { COMFY, node, run, save } from './comfy.mjs';

const MORE = 4;
/** So many pictures at once fit into the memory. */
const PIECE = 12;
const name = (i) => `${String(i + 1).padStart(4, '0')}.png`;

const draft = process.argv.includes('--draft');
const folders = process.argv.slice(2).filter((f) => f !== '--draft');
if (!folders.length) throw new Error('usage: large.mjs [--draft] <clip folder> …');
for (const folder of folders.map((f) => resolve(f))) {
  const all = readdirSync(join(folder, 'raw')).sort();
  const out = join(folder, draft ? 'draft' : 'large');
  mkdirSync(out, { recursive: true });
  for (let a = 0; a < all.length - 1; a += PIECE) {
    const part = all.slice(a, a + PIECE + 1);
    const last = (a + part.length - 1) * MORE;
    if (readdirSync(out).includes(name(last))) continue;
    const tag = `large_${basename(folder)}_${a}_${Date.now()}`;
    const input = join(COMFY, 'input', tag);
    mkdirSync(input);
    for (const f of part) copyFileSync(join(folder, 'raw', f), join(input, f));
    const { keep } = await run(
      {
        all: node('LoadImageDataSetFromFolder', { folder: tag }),
        list: node('RebatchImages', { images: ['all', 0], batch_size: 4096 }),
        ...(draft
          ? {}
          : {
              sharp: node('UpscaleModelLoader', { model_name: 'RealESRGAN_x4plus.safetensors' }),
              big: node('ImageUpscaleWithModel', {
                upscale_model: ['sharp', 0],
                image: ['list', 0],
              }),
            }),
        fit: node('ImageScale', {
          image: draft ? ['list', 0] : ['big', 0],
          upscale_method: 'lanczos',
          width: 1088,
          height: 1920,
          crop: 'center',
        }),
        rife: node('FrameInterpolationModelLoader', { model_name: 'rife_v4.26.safetensors' }),
        more: node('FrameInterpolate', {
          interp_model: ['rife', 0],
          images: ['fit', 0],
          multiplier: MORE,
        }),
        keep: save(['more', 0], tag),
      },
      `${basename(folder)} ${a + 1}-${a + part.length}`,
    );
    if (keep.images.length !== (part.length - 1) * MORE + 1)
      throw new Error(`${keep.images.length} pictures came back`);
    keep.images.forEach((im, i) => {
      const from = join(COMFY, 'output', im.subfolder, im.filename);
      copyFileSync(from, join(out, name(a * MORE + i)));
      unlinkSync(from);
    });
    for (const f of part) unlinkSync(join(input, f));
    rmdirSync(input);
  }
}
