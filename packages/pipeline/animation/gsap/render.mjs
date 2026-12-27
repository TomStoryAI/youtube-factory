#!/usr/bin/env node
/**
 * Pictures of a GSAP film (HTML and CSS 3D), photographed in the installed Chrome. Run it in the
 * channel folder through episode:animate. The film is the channel's own tools/gsap/e<id>.tsx:
 *
 *   export const fonts = 'https://fonts.googleapis.com/css2?...';           optional
 *   export function film(root, { gsap, episode, seconds }) { return (t) => { ... }; }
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
import { closeLoop, freshFolder, manifestOf, parseJob, pictureName, sheet } from '../pictures.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const WIDTH = 1080;
const HEIGHT = 1920;
/** More pages are faster but need about 1 GB of memory each. */
const PAGES = 2;

const PAGE = `<!doctype html><meta charset="utf-8"><title>GSAP film</title><link rel="icon" href="data:,">
<style>html,body{margin:0;background:#111}#film{position:relative;width:${WIDTH}px;height:${HEIGHT}px;overflow:hidden}</style>
<div id="film"></div><script type="module" src="/film.js"></script>`;

/** The film and everything it uses as one script. */
export async function bundleFilm(file, { episode, fps }) {
  const seconds = episode?.shots.at(-1).end;
  const { outputFiles } = await build({
    stdin: {
      contents: `import { gsap } from 'gsap';
import * as own from ${JSON.stringify(resolve(file))};
const seconds = own.seconds ?? ${JSON.stringify(seconds ?? null)};
if (!seconds) throw new Error('the film needs a timeline or its own "seconds"');
if (own.fonts) {
  await new Promise((done, fail) => {
    const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: own.fonts, onload: done });
    link.onerror = () => fail(new Error('fonts not reachable: ' + own.fonts));
    document.head.append(link);
  });
  await Promise.all([...document.fonts].map((face) => face.load()));
}
gsap.ticker.sleep();
gsap.defaults({ lazy: false, overwrite: false });
const draw = own.film(document.querySelector('#film'), { gsap, episode: ${JSON.stringify(episode ?? null)}, seconds, fps: ${fps} });
window.draw = (t) => { draw(t); };
window.filmSeconds = seconds;
draw(0);
if (new URLSearchParams(location.search).has('play')) {
  const start = performance.now();
  const step = () => { draw(((performance.now() - start) / 1000) % seconds); requestAnimationFrame(step); };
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
    alias: { '@youtube-factory/pipeline/render/scene-time': join(here, 'clock.ts') },
  });
  return outputFiles[0].text;
}

async function main() {
  const { id, mode, times } = parseJob(process.argv.slice(2));
  const { fps } = JSON.parse(readFileSync('animation.json', 'utf8'));
  const file = `tools/gsap/e${id}.tsx`;
  if (!existsSync(file)) throw new Error(`missing ${file}`);
  const manifest = manifestOf(id);
  const episode = manifest && JSON.parse(readFileSync(manifest, 'utf8'));
  let script = await bundleFilm(file, { episode, fps });
  const server = createServer(async (request, response) => {
    try {
      const js = request.url === '/film.js';
      // While watching, a reload shows the last change.
      if (js && mode === 'play') script = await bundleFilm(file, { episode, fps });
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
          await page.evaluate((t) => window.draw(t), list[i]);
          const { data } = await devtools.send('Page.captureScreenshot', {
            format: 'jpeg',
            quality: 95,
          });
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
