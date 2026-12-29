#!/usr/bin/env node
/**
 * One harness for all clips, so that the numbers can be compared.
 *
 *   bash race.sh <id> stills 0,1.5,4   single moments as one sheet: build/<id>/sheet.jpg
 *   bash race.sh <id> check            same picture twice? loop closed? moving?
 *   bash race.sh <id> film             1080x1920, 60 fps, 10 s: build/<id>.mp4, numbers in results/<id>.json
 *
 * A clip is clips/<id>/clip.js with `export async function setup({ width, height, seconds, fps })`
 * that returns { draw(t), canvas }. Without a canvas (DOM, SVG) the page itself is photographed.
 * Remotion brings its own renderer: clips/remotion/index.tsx registers a composition called "clip".
 * Only one Chrome runs at a time; others wait for the lock.
 */
import { execFileSync, spawn } from 'node:child_process';
import {
  appendFileSync, existsSync, globSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync,
} from 'node:fs';
import { createServer } from 'node:http';
import { join, resolve } from 'node:path';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';

const WIDTH = 1080;
const HEIGHT = 1920;
const FPS = 60;
const SECONDS = 10;
const FRAMES = FPS * SECONDS;
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const LOCK = 'build/.lock';
const now = () => performance.now();
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const ffmpeg = (args) => execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args]);

const [id, mode, times = '0,1,2,3,4,5,6,7,8,9'] = process.argv.slice(2);
if (!id || !['stills', 'check', 'film'].includes(mode)) {
  console.error('usage: bash race.sh <id> stills 0,1.5,4 | check | film');
  process.exit(1);
}

async function lock() {
  mkdirSync('build', { recursive: true });
  const start = now();
  for (;;) {
    try {
      mkdirSync(LOCK);
      writeFileSync(join(LOCK, 'pid'), String(process.pid));
      break;
    } catch {
      try {
        process.kill(Number(readFileSync(join(LOCK, 'pid'), 'utf8')), 0);
      } catch {
        // The owner is gone (or has not written its number yet).
        if (existsSync(LOCK) && Date.now() - statSync(LOCK).mtimeMs > 5000)
          rmSync(LOCK, { recursive: true, force: true });
      }
      await sleep(400);
    }
  }
  process.on('exit', () => rmSync(LOCK, { recursive: true, force: true }));
  return now() - start;
}

/** Pictures of a clip in the installed Chrome. `take(t)` returns a JPEG. */
async function openPage(unlimited = false) {
  const file = `clips/${id}/clip.js`;
  if (!existsSync(file)) throw new Error(`${file} is missing`);
  const t0 = now();
  const bundle = await build({
    stdin: {
      contents: `import { setup } from './${file}';
window.start = async (o) => { window.clip = await setup(o); return !!window.clip.canvas; };
window.take = async (t) => {
  await window.clip.draw(t);
  const blob = await new Promise((done) => window.clip.canvas.toBlob(done, 'image/jpeg', 0.95));
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let text = '';
  for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode(...bytes.subarray(i, i + 32768));
  return btoa(text);
};
window.live = (ms) => new Promise((done) => {
  let n = 0; const from = performance.now();
  const step = async () => {
    const at = performance.now() - from;
    if (at > ms) return done((n * 1000) / at);
    await window.clip.draw((at / 1000) % ${SECONDS}); n++; requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
});`,
      resolveDir: process.cwd(),
    },
    bundle: true, format: 'esm', target: 'chrome130', write: false, minify: true, logLevel: 'error',
    loader: { '.glsl': 'text', '.vert': 'text', '.frag': 'text', '.wgsl': 'text', '.wasm': 'dataurl' },
  });
  const code = bundle.outputFiles[0].contents;
  const bundleMs = now() - t0;
  const html = `<!doctype html><meta charset="utf-8"><link rel="icon" href="data:,"><style>html,body{margin:0;background:#000;width:${WIDTH}px;height:${HEIGHT}px;overflow:hidden}canvas{display:block}</style><body><script type="module" src="/clip.js"></script>`;
  const server = createServer((request, response) => {
    const js = request.url === '/clip.js';
    response.writeHead(200, { 'content-type': js ? 'text/javascript' : 'text/html' });
    response.end(js ? code : html);
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  const browser = await chromium.launch({
    executablePath: CHROME,
    headless: true,
    args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist',
      // Only for measuring live speed; screenshots get stuck with it.
      ...(unlimited ? ['--disable-frame-rate-limit', '--disable-gpu-vsync'] : [])],
  });
  const page = await browser.newPage({ viewport: { width: WIDTH, height: HEIGHT }, deviceScaleFactor: 1 });
  const devtools = await page.context().newCDPSession(page);
  const errors = [];
  const note = (text) => {
    if (errors.length < 8 && !errors.includes(text)) console.error(`page: ${text.slice(0, 600)}`);
    errors.push(text);
  };
  page.on('pageerror', (error) => note(error.stack ?? error.message));
  page.on('console', (m) => m.type() === 'error' && note(m.text()));
  const t1 = now();
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.waitForFunction(() => window.start, undefined, { timeout: 20000 });
  const canvas = await page.evaluate((o) => window.start(o), { width: WIDTH, height: HEIGHT, seconds: SECONDS, fps: FPS });
  const setupMs = now() - t1;
  const take = async (t) => {
    if (canvas) return Buffer.from(await page.evaluate((at) => window.take(at), t), 'base64');
    await page.evaluate((at) => window.clip.draw(at), t);
    const { data } = await devtools.send('Page.captureScreenshot', { format: 'jpeg', quality: 95, captureBeyondViewport: false });
    return Buffer.from(data, 'base64');
  };
  const close = async () => {
    await browser.close();
    server.close();
  };
  return { take, close, page, canvas, bundleMs, setupMs, bundleKb: Math.round(code.length / 1024) };
}

/** Remotion's own renderer, one tab like everybody else. */
async function openRemotion() {
  const { bundle } = await import('@remotion/bundler');
  const { openBrowser, renderMedia, renderStill, selectComposition } = await import('@remotion/renderer');
  const browserExecutable = resolve(globSync('../../channels/*/node_modules/.remotion/**/chrome-headless-shell.exe')[0]);
  const t0 = now();
  const serveUrl = await bundle({ entryPoint: resolve('clips/remotion/index.tsx') });
  const bundleMs = now() - t0;
  const chromiumOptions = { gl: 'angle' };
  const t1 = now();
  const puppeteerInstance = await openBrowser('chrome', { browserExecutable, chromiumOptions });
  const common = { serveUrl, puppeteerInstance, inputProps: {}, browserExecutable, chromiumOptions };
  const composition = await selectComposition({ ...common, id: 'clip' });
  if (composition.fps !== FPS || composition.durationInFrames !== FRAMES || composition.width !== WIDTH)
    throw new Error(`composition must be ${WIDTH}x${HEIGHT}, ${FPS} fps, ${FRAMES} frames`);
  const setupMs = now() - t1;
  const kb = globSync(join(serveUrl, '*.js')).reduce((all, f) => all + statSync(f).size, 0) / 1024;
  return {
    bundleMs, setupMs, bundleKb: Math.round(kb),
    take: async (t) =>
      (await renderStill({ ...common, composition, frame: Math.round(t * FPS) % FRAMES, imageFormat: 'jpeg', jpegQuality: 95 })).buffer,
    film: (out) =>
      renderMedia({ ...common, composition, codec: 'h264', crf: 16, x264Preset: 'medium', imageFormat: 'jpeg', jpegQuality: 95, concurrency: 1, muted: true, outputLocation: out }),
    close: () => puppeteerInstance.close({ silent: true }),
  };
}

const difference = (a, b) => {
  mkdirSync(`build/${id}`, { recursive: true });
  const [x, y] = [`build/${id}/a.jpg`, `build/${id}/b.jpg`];
  writeFileSync(x, a);
  writeFileSync(y, b);
  const out = execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-i', x, '-i', y, '-lavfi',
    '[0][1]blend=all_mode=difference,format=gray,signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=-', '-f', 'null', '-'], { encoding: 'utf8' });
  return Number(/YAVG=([\d.e+-]+)/.exec(out)[1]);
};

const waited = await lock();
const began = now();
const clip = id === 'remotion' ? await openRemotion() : await openPage();
let failed = false;
try {
  if (mode === 'stills') {
    const folder = `build/${id}/stills`;
    rmSync(folder, { recursive: true, force: true });
    mkdirSync(folder, { recursive: true });
    const list = times.split(',').map(Number).slice(0, 12);
    for (const [i, t] of list.entries()) writeFileSync(join(folder, `${String(i).padStart(2, '0')}.jpg`), await clip.take(t));
    const wide = Math.min(6, list.length);
    ffmpeg(['-framerate', '1', '-i', join(folder, '%02d.jpg'), '-vf', `scale=250:-2,tile=${wide}x${Math.ceil(list.length / wide)}:padding=4`, '-frames:v', '1', `build/${id}/sheet.jpg`]);
    console.log(`sheet: ${resolve(`build/${id}/sheet.jpg`)}`);
  } else if (mode === 'check') {
    const a = await clip.take(3.5);
    const last = await clip.take(SECONDS - 1 / FPS);
    const first = await clip.take(0);
    const second = await clip.take(1 / FPS);
    const again = await clip.take(3.5);
    const next = await clip.take(3.5 + 1 / FPS);
    const same = difference(a, again);
    const seam = difference(last, first);
    const normal = difference(first, second);
    const moving = difference(again, next);
    const say = (ok, text) => {
      if (!ok) failed = true;
      console.log(`${ok ? 'ok  ' : 'FAIL'} ${text}`);
    };
    say(same < 0.05, `the same moment twice differs by ${same.toFixed(3)} (must be under 0.05)`);
    say(seam <= normal * 2.5 + 0.15, `step over the loop ${seam.toFixed(3)}, normal step ${normal.toFixed(3)}`);
    say(moving > 0.02, `change from frame to frame ${moving.toFixed(3)} (must be over 0.02)`);
  } else {
    const out = `build/${id}.mp4`;
    const t0 = now();
    let liveFps = null;
    if (clip.film) await clip.film(out);
    else {
      const encoder = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS), '-i', '-',
        '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '16',
        '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
      const ended = new Promise((done, fail) => encoder.on('close', (c) => (c ? fail(new Error(`ffmpeg ${c}`)) : done())));
      for (let i = 0; i < FRAMES; i++) {
        const picture = await clip.take(i / FPS);
        if (!encoder.stdin.write(picture)) await new Promise((done) => encoder.stdin.once('drain', done));
      }
      encoder.stdin.end();
      await ended;
    }
    const renderMs = now() - t0;
    if (clip.page) {
      const live = await openPage(true);
      liveFps = await live.page.evaluate(() => window.live(3000));
      await live.close();
    }
    const result = {
      id, frames: FRAMES,
      bundleMs: Math.round(clip.bundleMs), setupMs: Math.round(clip.setupMs), renderMs: Math.round(renderMs),
      msPerFrame: Number((renderMs / FRAMES).toFixed(1)),
      liveFps: liveFps && Math.round(liveFps), bundleKb: clip.bundleKb,
      capture: clip.film ? 'remotion renderer' : clip.canvas ? 'canvas.toBlob' : 'page screenshot',
      mp4Mb: Number((statSync(out).size / 1e6).toFixed(1)),
    };
    mkdirSync('results', { recursive: true });
    writeFileSync(`results/${id}.json`, `${JSON.stringify(result, null, 2)}\n`);
    console.log(JSON.stringify(result));
  }
} catch (error) {
  failed = true;
  console.error(error.stack ?? error);
} finally {
  await clip.close();
}
appendFileSync('build/runs.jsonl', `${JSON.stringify({ id, mode, at: new Date().toISOString(), waitedMs: Math.round(waited), ranMs: Math.round(now() - began), failed })}\n`);
process.exit(failed ? 1 : 0);
