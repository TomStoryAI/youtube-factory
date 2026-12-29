#!/usr/bin/env node
/**
 * Pictures of a film made with GSAP, p5.js or PixiJS, drawn by the installed Chrome. Run it in the
 * channel folder through episode:animate. The film is the channel's own tools/<engine>/e<id>:
 *
 *   gsap (.tsx)  film(root, { gsap, episode, seconds })      HTML and CSS 3D inside root
 *   p5 (.js)     film(p, { p5, episode, seconds })           calls p.createCanvas(1080, 1920) itself
 *   pixi (.js)   film(stage, { app, PIXI, episode, seconds })
 *
 * Each returns (t) => { ... }, which draws the moment t in seconds. A film may also export
 * `seconds` and `fonts` (address of a style sheet).
 *
 *   npm run episode:animate -- 001 stills 0,1.5,4   build/stills/001/ and one sheet
 *   npm run episode:animate -- 001 film             every picture in build/public/clips/001/, then a sheet
 *   npm run episode:animate -- 001 draft            the same pictures in build/draft/001/, without the loop check
 *   npm run episode:animate -- 001 play             address for watching it live
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { chromium } from 'playwright-core';
import {
  closeLoop,
  freshFolder,
  manifestOf,
  PROTOTYPE_SECONDS,
  parseJob,
  pictureName,
  sheet,
} from '../pictures.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const WIDTH = 1080;
const HEIGHT = 1920;
/** More pages are faster but need about 1 GB of memory each. */
const PAGES = 2;

/** How each engine starts. `draw` shows one moment; with `canvas` the picture is read from there. */
const KINDS = {
  gsap: {
    file: (id) => `tools/gsap/e${id}.tsx`,
    imports: "import { gsap } from 'gsap';",
    // A film may return its timeline. That has a then() which leads to itself: awaiting it never ends.
    start: `gsap.ticker.sleep();
gsap.defaults({ lazy: false, overwrite: false });
const pose = own.film(root, { gsap, ...info });
const draw = (t) => { pose(t); };`,
  },
  p5: {
    file: (id) => `tools/p5/e${id}.js`,
    imports: "import p5 from 'p5';",
    // p5 resets its brush and its camera only inside redraw().
    start: `p5.disableFriendlyErrors = true;
let now = 0;
const sketch = await new Promise((done, fail) => new p5((p) => {
  let pose;
  p.setup = async () => {
    try {
      p.pixelDensity(1);
      p.noLoop();
      p.randomSeed(1);
      p.noiseSeed(1);
      pose = await own.film(p, { p5, ...info });
      done(p);
    } catch (error) { fail(error); }
  };
  p.draw = () => pose?.(now);
}, root));
const canvas = sketch.drawingContext.canvas;
const draw = async (t) => { now = t; await sketch.redraw(); };`,
  },
  pixi: {
    file: (id) => `tools/pixi/e${id}.js`,
    imports: "import * as PIXI from 'pixi.js';",
    start: `const app = new PIXI.Application();
await app.init({ width: ${WIDTH}, height: ${HEIGHT}, resolution: 1, antialias: true, preference: 'webgl', preserveDrawingBuffer: true, autoStart: false, sharedTicker: false });
root.append(app.canvas);
const canvas = app.canvas;
const pose = await own.film(app.stage, { app, PIXI, ...info });
const draw = (t) => { pose(t); app.render(); };`,
  },
};

const PAGE = `<!doctype html><meta charset="utf-8"><title>Film</title><link rel="icon" href="data:,">
<style>html,body{margin:0;background:#111}#film{position:relative;width:${WIDTH}px;height:${HEIGHT}px;overflow:hidden}canvas{display:block}</style>
<div id="film"></div><script type="module" src="/film.js"></script>`;

/** Reads the drawing itself; a photo of the page could still show the picture before. */
const READ_CANVAS = `window.picture = async (t) => {
  await draw(t);
  const blob = await new Promise((done) => canvas.toBlob(done, 'image/jpeg', 0.95));
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let text = '';
  for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode(...bytes.subarray(i, i + 32768));
  return btoa(text);
};`;

/** The film and everything it uses as one script. */
export async function bundleFilm(engine, file, { episode, fps }) {
  if (!Object.hasOwn(KINDS, engine)) throw new Error(`no web engine "${engine}"`);
  const { imports, start } = KINDS[engine];
  const seconds = episode?.shots.at(-1).end;
  const { outputFiles } = await build({
    stdin: {
      contents: `${imports}
import * as own from ${JSON.stringify(resolve(file))};
const seconds = own.seconds ?? ${seconds ?? PROTOTYPE_SECONDS};
if (own.fonts) {
  await new Promise((done, fail) => {
    const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: own.fonts, onload: done });
    link.onerror = () => fail(new Error('fonts not reachable: ' + own.fonts));
    document.head.append(link);
  });
  await Promise.all([...document.fonts].map((face) => face.load()));
}
const root = document.querySelector('#film');
const info = { episode: ${JSON.stringify(episode ?? null)}, seconds, fps: ${fps} };
${start}
window.draw = async (t) => { await draw(t); };
${engine === 'gsap' ? '' : READ_CANVAS}
window.filmSeconds = seconds;
await draw(0);
if (new URLSearchParams(location.search).has('play')) {
  const start = performance.now();
  const step = async () => { await draw(((performance.now() - start) / 1000) % seconds); requestAnimationFrame(step); };
  step();
}
window.ready = true;`,
      resolveDir: here,
    },
    bundle: true,
    format: 'esm',
    target: 'chrome130',
    jsx: 'automatic',
    write: false,
    logLevel: 'silent',
    define: { 'process.env.NODE_ENV': '"production"' },
    // Figures drawn for Remotion ask this module for the time.
    alias: { '@youtube-factory/pipeline/render/scene-time': join(here, '../gsap/clock.ts') },
  });
  return outputFiles[0].text;
}

async function main() {
  const [engine, ...job] = process.argv.slice(2);
  if (!Object.hasOwn(KINDS, engine)) throw new Error(`no web engine "${engine}"`);
  const { id, mode, times } = parseJob(job);
  const { fps } = JSON.parse(readFileSync('animation.json', 'utf8'));
  const file = KINDS[engine].file(id);
  if (!existsSync(file)) throw new Error(`missing ${file}`);
  const manifest = manifestOf(id);
  const episode = manifest && JSON.parse(readFileSync(manifest, 'utf8'));
  let script = await bundleFilm(engine, file, { episode, fps });
  const server = createServer(async (request, response) => {
    try {
      const js = request.url === '/film.js';
      // While watching, a reload shows the last change.
      if (js && mode === 'play') script = await bundleFilm(engine, file, { episode, fps });
      response.writeHead(200, { 'content-type': js ? 'text/javascript' : 'text/html' });
      response.end(js ? script : PAGE);
    } catch (error) {
      console.error(error.message);
      response.writeHead(500).end();
    }
  });
  await new Promise((done) => server.listen(mode === 'play' ? 4392 : 0, '127.0.0.1', done));
  const address = `http://127.0.0.1:${server.address().port}/`;
  if (mode === 'play') {
    console.log(`${address}?play`);
    return;
  }
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'],
  });
  const errors = [];
  const open = async () => {
    const page = await browser.newPage({ viewport: { width: WIDTH, height: HEIGHT } });
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(address);
    await page
      .waitForFunction(() => window.ready, undefined, { timeout: 60000 })
      .catch((e) => {
        throw new Error(errors[0] ?? e.message);
      });
    return { page, devtools: await page.context().newCDPSession(page) };
  };
  try {
    const pages = [await open()];
    const seconds = await pages[0].page.evaluate(() => window.filmSeconds);
    const film = mode !== 'stills';
    const out = freshFolder(id, mode);
    const list = film
      ? Array.from({ length: Math.round(seconds * fps) }, (_, i) => i / fps)
      : times;
    while (film && pages.length < PAGES) pages.push(await open());
    const start = Date.now();
    let next = 0;
    await Promise.all(
      pages.map(async ({ page, devtools }) => {
        while (next < list.length) {
          const i = next++;
          let data = await page.evaluate(
            (t) => (window.picture ? window.picture(t) : window.draw(t)),
            list[i],
          );
          if (!data) {
            const photo = { format: 'jpeg', quality: 95 };
            ({ data } = await devtools.send('Page.captureScreenshot', photo));
          }
          writeFileSync(join(out, pictureName(i)), Buffer.from(data, 'base64'));
        }
      }),
    );
    if (errors.length > 0) throw new Error(errors[0]);
    if (mode === 'film') closeLoop(out, list.length);
    const overview = sheet(out, { id, mode, count: list.length, fps });
    console.log(
      `${list.length} pictures in ${((Date.now() - start) / 1000).toFixed(0)} s, sheet: ${overview}`,
    );
  } finally {
    await browser.close();
    server.close();
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
