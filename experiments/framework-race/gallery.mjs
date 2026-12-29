#!/usr/bin/env node
/** Shows all finished clips next to each other: node gallery.mjs, then http://127.0.0.1:4390. New clips appear by themselves. */
import { execFile } from 'node:child_process';
import { copyFileSync, createReadStream, existsSync, mkdirSync, renameSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { promisify } from 'node:util';

const run = promisify(execFile);
const NAMES = {
  three: 'Three.js', babylon: 'Babylon.js', glsl: 'GLSL shader', p5: 'p5.js',
  pixi: 'PixiJS', gsap: 'GSAP + SVG', remotion: 'Remotion', canvas: 'Canvas 2D',
};
const DIR = 'build/gallery';
mkdirSync(DIR, { recursive: true });
const small = (id) => `${DIR}/${id}-small.mp4`;

/** Copies finished films (their numbers are written last) and makes a light version for the overview. */
async function collect() {
  for (const id of Object.keys(NAMES)) {
    const done = [`results/${id}.json`, `results/round1/${id}.json`, `results/round2/${id}.json`].some(existsSync);
    if (existsSync(small(id)) || !done) continue;
    copyFileSync(`build/${id}.mp4`, `${DIR}/${id}.mp4`);
    await run('ffmpeg', ['-loglevel', 'error', '-y', '-i', `${DIR}/${id}.mp4`, '-vf', 'scale=540:-2', '-c:v', 'libx264',
      '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', `${DIR}/${id}-part.mp4`]);
    renameSync(`${DIR}/${id}-part.mp4`, small(id));
  }
}
const loop = () => collect().catch((e) => console.error(e.message)).finally(() => setTimeout(loop, 3000));
loop();

const PAGE = `<!doctype html><html lang="en"><meta charset="utf-8"><title>Framework race</title><link rel="icon" href="data:,">
<style>
body{margin:0;background:#0c0f16;color:#e9edf5;font:15px/1.4 system-ui,sans-serif;padding:16px}
main{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;max-width:1500px;margin:auto}
button{all:unset;cursor:pointer;display:block;min-width:0}button:focus-visible{outline:2px solid #7fb4ff;border-radius:10px}
.box{aspect-ratio:9/16;background:#171c28;border-radius:10px;overflow:hidden;display:grid;place-items:center;color:#8e99ad}
video{width:100%;height:100%;object-fit:contain;display:block}b{display:block;padding:6px 2px;font-weight:600}
dialog{border:0;padding:0;background:#000;height:100vh;max-height:none;max-width:none;margin:auto;aspect-ratio:9/16}dialog::backdrop{background:#000d}
</style>
<main>${Object.entries(NAMES).map(([id, name]) => `<button data-id="${id}" disabled><div class="box">rendering</div><b>${name}</b></button>`).join('')}</main>
<dialog><video loop muted playsinline controls></video></dialog>
<script>
const dialog = document.querySelector('dialog'), big = dialog.querySelector('video');
async function look() {
  for (const id of await (await fetch('/list')).json()) {
    const b = document.querySelector('[data-id="' + id + '"]');
    if (!b.disabled) continue;
    b.disabled = false;
    b.querySelector('.box').innerHTML = '<video autoplay loop muted playsinline src="/' + id + '-small.mp4"></video>';
    b.onclick = () => { document.querySelectorAll('main video').forEach((v) => v.pause()); big.src = '/' + id + '.mp4'; dialog.showModal(); big.play(); };
  }
  if (document.querySelector('button:disabled')) setTimeout(look, 3000);
}
dialog.onclose = () => { big.removeAttribute('src'); big.load(); document.querySelectorAll('main video').forEach((v) => v.play()); };
dialog.onclick = (e) => { if (e.target === dialog) dialog.close(); };
look();
</script></html>`;

createServer((request, response) => {
  const path = new URL(request.url, 'http://x').pathname;
  if (path === '/') return response.writeHead(200, { 'content-type': 'text/html' }).end(PAGE);
  if (path === '/list')
    return response.writeHead(200, { 'content-type': 'application/json' })
      .end(JSON.stringify(Object.keys(NAMES).filter((id) => existsSync(small(id)))));
  const [, id, light] = /^\/([a-z0-9]+)(-small)?\.mp4$/.exec(path) ?? [];
  const file = `${DIR}/${id}${light ?? ''}.mp4`;
  if (!Object.hasOwn(NAMES, id ?? '') || !existsSync(file)) return response.writeHead(404).end();
  const { size } = statSync(file);
  const [, a, b] = /^bytes=(\d+)-(\d*)$/.exec(request.headers.range ?? '') ?? [];
  const start = a ? Number(a) : 0;
  const end = b ? Math.min(Number(b), size - 1) : size - 1;
  if (start > end) return response.writeHead(416, { 'content-range': `bytes */${size}` }).end();
  response.writeHead(a ? 206 : 200, {
    'content-type': 'video/mp4', 'accept-ranges': 'bytes', 'content-length': end - start + 1,
    ...(a ? { 'content-range': `bytes ${start}-${end}/${size}` } : {}),
  });
  const stream = createReadStream(file, { start, end });
  response.on('close', () => stream.destroy());
  stream.pipe(response);
}).listen(4390, '127.0.0.1', () => console.log('http://127.0.0.1:4390'));
