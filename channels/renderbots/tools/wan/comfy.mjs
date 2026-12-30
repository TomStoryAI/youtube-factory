/** Talks to the local ComfyUI with Wan 2.2. The graphics card is shared: nothing starts while somebody else has work in the queue. */
import { copyFileSync, mkdirSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

const HOST = 'http://127.0.0.1:8188';
export const COMFY = 'C:/Programmierung/wan/ComfyUI_windows_portable/ComfyUI';
export const node = (class_type, inputs) => ({ class_type, inputs });
export const save = (images, prefix) => node('SaveImage', { images, filename_prefix: prefix });
const get = async (path) => (await fetch(HOST + path)).json();
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

/** Somebody else's film comes in many short jobs with small gaps: only a card that stays quiet for a while is really free. */
async function free(quiet) {
  for (let since = Date.now(), told = false; ; await wait(3000)) {
    const { queue_running, queue_pending } = await get('/queue');
    if (queue_running.length + queue_pending.length) {
      if (!told) console.log('somebody else is using the graphics card, waiting');
      told = true;
      since = Date.now();
    } else if (Date.now() - since >= quiet) return;
  }
}
let started = false;

export async function run(prompt, label) {
  // WAN_FIRST=1: agreed with the other session that ours go first. Otherwise wait until nobody needs the card.
  const front = process.env.WAN_FIRST === '1';
  if (!front) await free(started ? 0 : 45_000);
  started = true;
  const began = Date.now();
  const r = await fetch(`${HOST}/prompt`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ prompt, front }),
  });
  const { prompt_id: id, ...problem } = await r.json();
  if (!id) throw new Error(`${label}: ${JSON.stringify(problem).slice(0, 800)}`);
  for (;;) {
    await wait(1500);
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
/** Puts a picture into the input folder in exactly this size and returns the name ComfyUI knows it by. */
export async function put(file, name, width, height) {
  await sharp(file)
    .resize(width, height, { fit: 'cover', kernel: 'lanczos3' })
    .png()
    .toFile(join(COMFY, 'input', `${name}.png`));
  return `${name}.png`;
}
export function collect(images, folder) {
  mkdirSync(folder, { recursive: true });
  return images.map((im, i) => {
    const to = join(folder, `${String(i + 1).padStart(4, '0')}.png`);
    copyFileSync(join(COMFY, 'output', im.subfolder, im.filename), to);
    return to;
  });
}
const LATENTS = join(COMFY, 'output', 'latents');
const kept = (tag) => readdirSync(LATENTS).find((f) => f.startsWith(tag));
export const halfDone = (tag) => kept(tag) !== undefined;
/** A saved latent can only be read from the input folder. */
export function handOver(tag) {
  const latent = kept(tag);
  copyFileSync(join(LATENTS, latent), join(COMFY, 'input', latent));
  return latent;
}
export const words = (yes, no) => ({
  clip: node('CLIPLoaderGGUF', { clip_name: 'umt5-xxl-encoder-Q4_K_M.gguf', type: 'wan' }),
  vae: node('VAELoader', { vae_name: 'Wan2.1_VAE.safetensors' }),
  yes: node('CLIPTextEncode', { clip: ['clip', 0], text: yes }),
  no: node('CLIPTextEncode', { clip: ['clip', 0], text: no }),
});
/** `part`: high moves, low draws. The two never lie in memory together. */
export const model = (part) => ({
  unet: node('UnetLoaderGGUF', { unet_name: `${part}_Q4_K_S.gguf` }),
  lora: node('LoraLoaderModelOnly', {
    model: ['unet', 0],
    lora_name: `${part}_4step.safetensors`,
    strength_model: 1,
  }),
  shift: node('ModelSamplingSD3', { model: ['lora', 0], shift: 5 }),
});
export const sampler = ({ latent, seed, steps, from, to, noise, rest, yes, no }) =>
  node('KSamplerAdvanced', {
    model: ['shift', 0],
    add_noise: noise ? 'enable' : 'disable',
    noise_seed: seed,
    steps,
    cfg: 1,
    sampler_name: 'euler',
    scheduler: 'simple',
    positive: yes,
    negative: no,
    latent_image: latent,
    start_at_step: from,
    end_at_step: to,
    return_with_leftover_noise: rest ? 'enable' : 'disable',
  });
