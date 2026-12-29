#!/usr/bin/env node
/** Films a clip (clips/<id>.js) at 1080x1920 and 60 fps. Every picture is a function of the time alone. */
import { execFileSync, spawn } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { resolve } from 'node:path';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';

const [id, mode, times] = process.argv.slice(2);
const FPS = 60, SECONDS = 18.6;
const MUSIC = '../../channels/deepbuildlab/content/library/audio/music/lab-pulse.mp3';
const ffmpeg = (args) => execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args]);
mkdirSync(`build/${id}`, { recursive: true });

const { outputFiles } = await build({
  stdin: {
    contents: `import { setup } from './clips/${id}.js'; import { fonts } from './clips/shared.js';
window.start = async () => { await fonts(); window.clip = await setup(); return !!window.clip.canvas; };
window.take = async (t) => { window.clip.draw(t);
  const blob = await new Promise((d) => window.clip.canvas.toBlob(d, 'image/jpeg', 0.96));
  return new Promise((d) => { const r = new FileReader(); r.onload = () => d(r.result.split(',')[1]); r.readAsDataURL(blob); }); };`,
    resolveDir: process.cwd(),
  },
  bundle: true, format: 'esm', target: 'chrome130', write: false, minify: true, logLevel: 'error',
  nodePaths: [resolve('../framework-race/node_modules')],
});
const html = `<!doctype html><meta charset="utf-8"><link rel="icon" href="data:,"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,800&family=JetBrains+Mono:wght@700&display=block"><style>html,body{margin:0;background:#050716;width:1080px;height:1920px;overflow:hidden}canvas{display:block;position:absolute;left:0;top:0}</style><body><script type="module" src="/clip.js"></script>`;
const server = createServer((q, r) => {
  const js = q.url === '/clip.js';
  r.writeHead(200, { 'content-type': js ? 'text/javascript' : 'text/html' });
  r.end(js ? outputFiles[0].contents : html);
});
await new Promise((d) => server.listen(0, '127.0.0.1', d));
const browser = await chromium.launch({
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true,
  args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'],
});
let failed = false;
try {
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  const cdp = await page.context().newCDPSession(page);
  const seen = new Set();
  const note = (x) => { failed = true; if (seen.size < 6 && !seen.has(x)) { seen.add(x); console.error('page:', x.slice(0, 900)); } };
  page.on('pageerror', (e) => note(e.stack ?? e.message));
  page.on('console', (m) => m.type() === 'error' && !/p5@.*translations/.test(m.location().url) && note(m.text()));
  page.on('response', (r) => r.status() >= 400 && !/p5@.*translations/.test(r.url()) && console.error('page:', r.status(), r.url()));
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.waitForFunction(() => window.start, undefined, { timeout: 20000 });
  const canvas = await page.evaluate(() => window.start());
  const take = async (t) => {
    if (canvas) return Buffer.from(await page.evaluate((at) => window.take(at), t), 'base64');
    await page.evaluate((at) => window.clip.draw(at), t);
    return Buffer.from((await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 96 })).data, 'base64');
  };
  if (mode === 'stills') {
    const dir = `build/${id}/stills`;
    rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
    const list = times.split(',').map(Number);
    for (const [i, t] of list.entries()) writeFileSync(`${dir}/${String(i).padStart(2, '0')}.jpg`, await take(t));
    const wide = Math.min(6, list.length);
    ffmpeg(['-framerate', '1', '-i', `${dir}/%02d.jpg`, '-vf', `scale=320:-2,tile=${wide}x${Math.ceil(list.length / wide)}:padding=4`, '-frames:v', '1', `build/${id}/sheet.jpg`]);
  } else {
    // Only the first GSAP version blends two photographs per picture (motion blur).
    const sub = id === 'gsap' ? 2 : 1, began = Date.now(), frames = Math.round(SECONDS * FPS);
    const blend = sub === 2 ? 'tmix=frames=2,select=mod(n\\,2),setpts=N/60/TB,' : '';
    const enc = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS * sub), '-i', '-', '-i', MUSIC,
      '-vf', `${blend}scale=out_color_matrix=bt709:out_range=tv,format=yuv420p`, '-r', '60', '-af', `volume=-9dB,afade=t=out:st=${SECONDS - 0.8}:d=0.8`, '-t', String(SECONDS),
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-c:a', 'aac', '-b:a', '192k', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-movflags', '+faststart', `build/${id}.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] });
    const ended = new Promise((d, f) => enc.on('close', (c) => (c ? f(new Error(`ffmpeg ${c}`)) : d())));
    for (let i = 0; i < frames * sub; i++) {
      const at = Math.floor(i / sub) / FPS + (sub === 2 ? ((i % 2) - 0.5) * 0.25 / FPS : 0);
      const pic = await take(Math.max(0, at));
      if (!enc.stdin.write(pic)) await new Promise((d) => enc.stdin.once('drain', d));
    }
    enc.stdin.end(); await ended;
    console.log(`${id}: ${frames} pictures in ${Math.round((Date.now() - began) / 1000)} s`);
  }
} catch (e) { failed = true; console.error(e.stack ?? e); } finally { await browser.close(); server.close(); }
process.exit(failed ? 1 : 0);
