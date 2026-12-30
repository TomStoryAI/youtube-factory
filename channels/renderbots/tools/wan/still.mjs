#!/usr/bin/env node
/**
 * Redraws one of our own pictures: same place and pose, but fur, light and weight come from Wan.
 *   node tools/wan/still.mjs <picture.jpg> <strength 1-7> <seed> <out.png> "<what is to be seen>"
 * Strength 3 keeps the shapes, 5 redraws them.
 */
import { copyFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { COMFY, model, node, put, run, sampler, save, words } from './comfy.mjs';

const [file, strength, seed, out, text] = process.argv.slice(2);
if (!text || !/^[1-7]$/.test(strength) || !/^\d+$/.test(seed))
  throw new Error('usage: still.mjs <picture> <strength 1-7> <seed> <out.png> "<text>"');
const NEVER =
  'plastic toy, crochet, clay, doll, low quality 3D, hard edges, extra legs, extra tail, second cat, deformed face, blurry, text, watermark, people';
const tag = `still_${Date.now()}`;
const image = await put(file, tag, 720, 1280);
const { keep } = await run(
  {
    ...words(text, NEVER),
    ...model('low'),
    img: node('LoadImage', { image }),
    lat: node('VAEEncode', { pixels: ['img', 0], vae: ['vae', 0] }),
    k: sampler({
      latent: ['lat', 0],
      seed: Number(seed),
      steps: 8,
      from: 8 - Number(strength),
      to: 10000,
      noise: true,
      rest: false,
      yes: ['yes', 0],
      no: ['no', 0],
    }),
    see: node('VAEDecode', { samples: ['k', 0], vae: ['vae', 0] }),
    keep: save(['see', 0], tag),
  },
  `strength ${strength}`,
);
mkdirSync(dirname(out), { recursive: true });
copyFileSync(join(COMFY, 'output', keep.images[0].subfolder, keep.images[0].filename), out);
