#!/usr/bin/env node
/**
 * Lets the local Wan 2.2 move our own pictures: the first and the last picture come from the 3D scene, so hole, door and cat stay ours.
 *   node tools/door/wan.mjs pop [seed]   → build/race/wan/<clip>-<seed>/raw.mp4, 480×848, 16 pictures a second
 * The graphics card is shared: it never starts while somebody else has work in the queue.
 */
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import sharp from 'sharp';

const HOST = 'http://127.0.0.1:8188';
const COMFY = 'C:/Programmierung/wan/ComfyUI_windows_portable/ComfyUI';
const STYLE =
  'Polished 3D animated feature film, soft dense fur, real weight, squash and stretch, soft light. The camera does not move at all. The wall, the round hole and the doorway stay exactly as they are.';
const NEVER =
  'camera movement, zoom, cut, morphing, melting, liquid, extra legs, extra tail, second cat, deformed face, growing hole, moving wall, flicker, blurry, text, subtitles, watermark, people, static, frozen';
/** The words of Wan: only what moves, one action. */
const CLIPS = {
  pop: {
    from: 'buttd/clean-0.jpg',
    to: 'buttd/clean-1.25.jpg',
    text: 'A chubby orange cat pushes its face through a round hole that is much too small. The cheeks are squashed all round, the head wriggles and strains, then the whole head pops out towards us, the ears spring up, the fur puffs out and wobbles, and it stares at us, unimpressed.',
  },
  stuck: {
    from: 'buttc/clean-0.jpg',
    to: 'buttc/clean-1.4.jpg',
    text: 'The big round behind of a chubby orange cat is stuck in a small round hole in the wall. It wiggles heavily from side to side, the fat and the fur wobble, the hind paws push against the wooden floor, the tail swings. The head of the same cat, seen through the open doorway on the right, turns round and stares at us.',
  },
};
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const get = async (path) => (await fetch(HOST + path)).json();
async function run(prompt, label) {
  const began = Date.now();
  const r = await fetch(`${HOST}/prompt`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ prompt }),
  });
  const { prompt_id: id, ...problem } = await r.json();
  if (!id) throw new Error(`${label}: ${JSON.stringify(problem).slice(0, 800)}`);
  for (;;) {
    await wait(3000);
    const done = await get(`/history/${id}`).then(
      (h) => h[id],
      () => undefined,
    );
    if (!done) continue;
    if (done.status.status_str !== 'success')
      throw new Error(`${label}: ${JSON.stringify(done.status.messages.at(-1)).slice(0, 800)}`);
    console.log(`${label}: ${Math.round((Date.now() - began) / 1000)} s`);
    return done.outputs;
  }
}
const node = (class_type, inputs) => ({ class_type, inputs });

const [name, seed = '7'] = process.argv.slice(2);
const clip = CLIPS[name];
if (!clip || !/^\d+$/.test(seed))
  throw new Error(`usage: wan.mjs ${Object.keys(CLIPS).join('|')} [seed]`);
const { queue_running, queue_pending } = await get('/queue');
if (queue_running.length + queue_pending.length)
  throw new Error('somebody else is using the graphics card: try again when the queue is empty');

const race = resolve('build', 'race');
const out = join(race, 'wan', `${name}-${seed}`);
mkdirSync(out, { recursive: true });
const tag = `cat_${name}_${seed}_${Date.now()}`;
for (const [part, file] of [
  ['a', clip.from],
  ['b', clip.to],
])
  await sharp(join(race, file))
    .resize(480, 848, { fit: 'cover', kernel: 'lanczos3' })
    .png()
    .toFile(join(COMFY, 'input', `${tag}_${part}.png`));

const base = {
  clip: node('CLIPLoaderGGUF', { clip_name: 'umt5-xxl-encoder-Q4_K_M.gguf', type: 'wan' }),
  vae: node('VAELoader', { vae_name: 'Wan2.1_VAE.safetensors' }),
  yes: node('CLIPTextEncode', { clip: ['clip', 0], text: `${clip.text} ${STYLE}` }),
  no: node('CLIPTextEncode', { clip: ['clip', 0], text: NEVER }),
  first: node('LoadImage', { image: `${tag}_a.png` }),
  last: node('LoadImage', { image: `${tag}_b.png` }),
  go: node('WanFirstLastFrameToVideo', {
    positive: ['yes', 0],
    negative: ['no', 0],
    vae: ['vae', 0],
    width: 480,
    height: 848,
    length: 33,
    batch_size: 1,
    start_image: ['first', 0],
    end_image: ['last', 0],
  }),
};
const model = (part) => ({
  unet: node('UnetLoaderGGUF', { unet_name: `${part}_Q4_K_S.gguf` }),
  lora: node('LoraLoaderModelOnly', {
    model: ['unet', 0],
    lora_name: `${part}_4step.safetensors`,
    strength_model: 1,
  }),
  shift: node('ModelSamplingSD3', { model: ['lora', 0], shift: 5 }),
});
const sampler = (latent, from, to, early) =>
  node('KSamplerAdvanced', {
    model: ['shift', 0],
    add_noise: early ? 'enable' : 'disable',
    noise_seed: Number(seed),
    steps: 4,
    cfg: 1,
    sampler_name: 'euler',
    scheduler: 'simple',
    positive: ['go', 0],
    negative: ['go', 1],
    latent_image: latent,
    start_at_step: from,
    end_at_step: to,
    return_with_leftover_noise: early ? 'enable' : 'disable',
  });
// The two halves of the model never lie in memory together.
await run(
  {
    ...base,
    ...model('high'),
    k: sampler(['go', 2], 0, 2, true),
    keep: node('SaveLatent', { samples: ['k', 0], filename_prefix: `latents/${tag}` }),
  },
  'movement',
);
const latent = readdirSync(join(COMFY, 'output', 'latents')).find((f) => f.startsWith(tag));
copyFileSync(join(COMFY, 'output', 'latents', latent), join(COMFY, 'input', latent));
const save = (images, prefix) => node('SaveImage', { images, filename_prefix: prefix });
const small = await run(
  {
    ...base,
    ...model('low'),
    from: node('LoadLatent', { latent }),
    k: sampler(['from', 0], 2, 10000, false),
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
const collect = (images, folder) => {
  mkdirSync(join(out, folder), { recursive: true });
  images.forEach((im, i) => {
    copyFileSync(
      join(COMFY, 'output', im.subfolder, im.filename),
      join(out, folder, `${String(i + 1).padStart(4, '0')}.png`),
    );
  });
};
collect(small.keep.images, 'raw');
writeFileSync(join(out, 'clip.json'), JSON.stringify({ ...clip, seed: Number(seed) }, null, 2));
const film = (folder, rate, file) => {
  const args = [
    '-v',
    'error',
    '-y',
    '-framerate',
    String(rate),
    '-i',
    join(out, folder, '%04d.png'),
  ];
  const { status, stderr } = spawnSync(
    'ffmpeg',
    [...args, '-c:v', 'libx264', '-crf', '14', '-pix_fmt', 'yuv420p', join(out, file)],
    { encoding: 'utf8' },
  );
  if (status !== 0) throw new Error(stderr);
};
film('raw', 16, 'raw.mp4');
if (!existsSync(join(out, 'raw.mp4'))) throw new Error('no film');
console.log(join(out, 'raw.mp4'));
