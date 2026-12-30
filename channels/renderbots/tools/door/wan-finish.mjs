#!/usr/bin/env node
/**
 * Makes a clip of Wan as large and smooth as our 3D and gives it the words and sounds of draft F:
 *   node tools/door/wan-finish.mjs pop-7 1.1       1.1: second in the clip when the face comes out, read from the pictures
 * → build/race/wan/<clip>/final.mp4, 1080×1920, 60 pictures a second. Everything runs in the local ComfyUI, only while nobody else waits.
 */
import { spawnSync } from 'node:child_process';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  rmdirSync,
  statSync,
  unlinkSync,
} from 'node:fs';
import { join, resolve } from 'node:path';
import sharp from 'sharp';
import { finish } from '../race/make.mjs';
import { wav } from '../race/sound.mjs';
import { SECONDS, WORDS } from './model.mjs';
import { compose } from './sound.mjs';

const HOST = 'http://127.0.0.1:8188';
const COMFY = 'C:/Programmierung/wan/ComfyUI_windows_portable/ComfyUI';
const [name = '', free] = process.argv.slice(2);
if (!/^[a-z]+-\d+$/.test(name) || !(Number(free) > 0 && Number(free) < SECONDS))
  throw new Error('usage: wan-finish.mjs <clip>-<seed> <second when the face comes out>');
const out = resolve('build', 'race', 'wan', name);
const raw = readdirSync(join(out, 'raw')).filter((f) => /^\d+\.png$/.test(f));
const get = async (path) => (await fetch(HOST + path)).json();
const node = (class_type, inputs) => ({ class_type, inputs });

async function run(prompt) {
  const { queue_running, queue_pending } = await get('/queue');
  if (queue_running.length + queue_pending.length)
    throw new Error('somebody else is using the graphics card: try again when the queue is empty');
  const r = await fetch(`${HOST}/prompt`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ prompt }),
  });
  const { prompt_id: id, ...problem } = await r.json();
  if (!id) throw new Error(JSON.stringify(problem).slice(0, 800));
  for (;;) {
    await new Promise((done) => setTimeout(done, 2000));
    const done = await get(`/history/${id}`).then(
      (h) => h[id],
      () => undefined,
    );
    if (!done) continue;
    if (done.status.status_str !== 'success')
      throw new Error(JSON.stringify(done.status.messages.at(-1)).slice(0, 800));
    return done.outputs.keep.images.map((i) => join(COMFY, 'output', i.subfolder, i.filename));
  }
}
const load = (tag) => ({
  all: node('LoadImageDataSetFromFolder', { folder: tag }),
});

// 1. Four times as many real pictures, 2. each of them large.
const smooth = join(out, 'smooth');
mkdirSync(smooth, { recursive: true });
const wanted = (raw.length - 1) * 4 + 1;
if (readdirSync(smooth).length !== wanted) {
  const tag = `door_${name}_${Date.now()}`;
  const input = join(COMFY, 'input', tag);
  mkdirSync(input);
  for (const f of raw) copyFileSync(join(out, 'raw', f), join(input, f));
  const files = await run({
    ...load(tag),
    list: node('RebatchImages', { images: ['all', 0], batch_size: 4096 }),
    model: node('FrameInterpolationModelLoader', { model_name: 'rife_v4.26.safetensors' }),
    more: node('FrameInterpolate', {
      interp_model: ['model', 0],
      images: ['list', 0],
      multiplier: 4,
    }),
    keep: node('SaveImage', { images: ['more', 0], filename_prefix: tag }),
  });
  if (files.length !== wanted) throw new Error(`${files.length} pictures, wanted ${wanted}`);
  files.forEach((f, i) => {
    copyFileSync(f, join(smooth, `${String(i + 1).padStart(4, '0')}.png`));
  });
  for (const f of raw) unlinkSync(join(input, f));
  rmdirSync(input);
}
const large = join(out, 'large');
mkdirSync(large, { recursive: true });
for (const f of readdirSync(smooth)) {
  const to = join(large, f);
  if (existsSync(to) && statSync(to).size) continue;
  const tag = `door_${name}_${f.slice(0, 4)}_${Date.now()}`;
  const input = join(COMFY, 'input', `${tag}.png`);
  copyFileSync(join(smooth, f), input);
  const [file] = await run({
    one: node('LoadImage', { image: `${tag}.png` }),
    model: node('UpscaleModelLoader', { model_name: 'RealESRGAN_x4plus.safetensors' }),
    big: node('ImageUpscaleWithModel', { upscale_model: ['model', 0], image: ['one', 0] }),
    fit: node('ImageScale', {
      image: ['big', 0],
      upscale_method: 'lanczos',
      width: 1088,
      height: 1920,
      crop: 'center',
    }),
    keep: node('SaveImage', { images: ['fit', 0], filename_prefix: tag }),
  });
  copyFileSync(file, to);
  unlinkSync(input);
}

// 3. The words of F, 4. sounds at the moment of this clip. Wan's 2.06 seconds are stretched to the length of F.
const words = join(out, 'words.png');
const letters = WORDS.f.map(
  (word, i) =>
    `<text x="540" y="${258 + 140 * i}" text-anchor="middle" font-family="Arial Black" font-weight="900" font-size="122" stroke-linejoin="round" stroke="#0d1330" stroke-width="21" paint-order="stroke" fill="${i ? '#ffffff' : '#ffd23c'}">${word}</text>`,
);
await sharp(
  Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920">${letters.join('')}</svg>`,
  ),
)
  .png()
  .toFile(words);
const { status, stderr } = spawnSync(
  'ffmpeg',
  [
    ...['-v', 'error', '-y', '-framerate', String(wanted / SECONDS), '-i', join(large, '%04d.png')],
    ...['-i', words, '-filter_complex', '[0]crop=1080:1920,fps=60[p];[p][1]overlay=format=auto'],
    ...['-t', String(SECONDS), '-c:v', 'libx264', '-crf', '14', '-pix_fmt', 'yuv420p'],
    join(out, 'picture.mp4'),
  ],
  { encoding: 'utf8' },
);
if (status !== 0) throw new Error(stderr);
wav(join(out, 'sound.wav'), compose('f', Number(free)));
finish(out, -19);
console.log(join(out, 'final.mp4'));
