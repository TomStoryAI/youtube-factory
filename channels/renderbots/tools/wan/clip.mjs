#!/usr/bin/env node
/**
 * Lets Wan 2.2 move one picture, or go from one picture to another. The order lies in a small file:
 *   node tools/wan/clip.mjs <shot.json>
 * { "from": "a.png", "to": "b.png" (optional), "text": "what moves", "seconds": 3, "seed": 7 }, paths next to the file.
 * → <shot>/raw/0001.png … and <shot>/raw.mp4, 480×848, 16 pictures a second
 */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import {
  collect,
  halfDone,
  handOver,
  model,
  node,
  put,
  run,
  sampler,
  save,
  words,
} from './comfy.mjs';

const file = resolve(process.argv[2] ?? '');
if (!file.endsWith('.json')) throw new Error('usage: clip.mjs <shot.json>');
const shot = JSON.parse(readFileSync(file, 'utf8'));
const out = file.slice(0, -5);
const STYLE =
  shot.style ??
  'Photorealistic, real soft fur, real weight, natural cat movement, soft daylight. The camera does not move at all. Wall, ring, door and floor stay exactly as they are.';
const NEVER =
  'camera movement, zoom, cut, morphing, melting, extra legs, extra tail, second cat, deformed face, moving wall, flicker, blurry, text, subtitles, watermark, people, static, frozen';
const seed = shot.seed ?? 7;
const steps = 6;
const size = { width: 480, height: 848 };
const length = Math.round((shot.seconds * 16) / 4) * 4 + 1;
if (!(length >= 17 && length <= 81)) throw new Error('between 1 and 5 seconds');
if (!existsSync(join(out, 'raw.mp4'))) {
  const at = (name) => join(dirname(file), name);
  // The same order has the same name: a run that was stopped goes on where it was.
  const sum = createHash('sha256')
    .update(JSON.stringify(shot))
    .update(readFileSync(at(shot.from)));
  if (shot.to) sum.update(readFileSync(at(shot.to)));
  const tag = `shot_${sum.digest('hex').slice(0, 12)}`;
  const first = await put(at(shot.from), `${tag}_a`, size.width, size.height);
  const last = shot.to && (await put(at(shot.to), `${tag}_b`, size.width, size.height));
  const base = {
    ...words(`${shot.text} ${STYLE}`, NEVER),
    first: node('LoadImage', { image: first }),
    ...(last ? { last: node('LoadImage', { image: last }) } : {}),
    go: node(last ? 'WanFirstLastFrameToVideo' : 'WanImageToVideo', {
      positive: ['yes', 0],
      negative: ['no', 0],
      vae: ['vae', 0],
      ...size,
      length,
      batch_size: 1,
      start_image: ['first', 0],
      ...(last ? { end_image: ['last', 0] } : {}),
    }),
  };
  const how = { seed, steps, yes: ['go', 0], no: ['go', 1] };
  if (!halfDone(tag))
    await run(
      {
        ...base,
        ...model('high'),
        k: sampler({ ...how, latent: ['go', 2], from: 0, to: steps / 2, noise: true, rest: true }),
        keep: node('SaveLatent', { samples: ['k', 0], filename_prefix: `latents/${tag}` }),
      },
      'movement',
    );
  const { keep } = await run(
    {
      ...base,
      ...model('low'),
      start: node('LoadLatent', { latent: handOver(tag) }),
      k: sampler({ ...how, latent: ['start', 0], from: steps / 2, to: 10000 }),
      see: node('VAEDecodeTiled', {
        samples: ['k', 0],
        vae: ['vae', 0],
        tile_size: 416,
        overlap: 64,
        temporal_size: 64,
        temporal_overlap: 8,
      }),
      keep: save(['see', 0], tag),
    },
    'detail',
  );
  collect(keep.images, join(out, 'raw'));
}
const { status, stderr } = spawnSync(
  'ffmpeg',
  [
    ...['-v', 'error', '-y', '-framerate', '16', '-i', join(out, 'raw', '%04d.png')],
    ...['-c:v', 'libx264', '-crf', '14', '-pix_fmt', 'yuv420p', join(out, 'raw.mp4')],
  ],
  { encoding: 'utf8' },
);
if (status !== 0) throw new Error(stderr);
console.log(join(out, 'raw.mp4'));
