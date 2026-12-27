/**
 * Render time of both looks of episode 005 under the same conditions: the same moments, spread over the
 * whole film, 1080x1920, JPEG 95, one browser tab, the same Chrome, in turns. Only drawing is timed.
 *   node episodes/006-…/work/evidence/render-time.mjs <manifest.json> [every nth picture] [rounds]
 * Measured with the shared web engine in packages/pipeline/animation/web; it does not run with the older animation/gsap/render.mjs.
 */
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { bundle } from '@remotion/bundler';
import { renderFrames, selectComposition } from '@remotion/renderer';
import { chromium } from 'playwright-core';
import { bundleFilm } from '../../../../../../packages/pipeline/animation/web/render.mjs';

const [manifestFile, nth = '10', rounds = '2'] = process.argv.slice(2);
const episode = { ...JSON.parse(readFileSync(manifestFile, 'utf8')), captions: [] }; // captions exist in one of the two only
const total = Math.round(episode.shots.at(-1).end * episode.fps);
const every = Number(nth);
const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const out = mkdtempSync(join(tmpdir(), 'render-time-'));

const serveUrl = await bundle({ entryPoint: resolve('src/render/index.ts'), publicDir: resolve('build/public') });
const chromiumOptions = { gl: 'angle' };
const base = { serveUrl, inputProps: episode, chromiumOptions, browserExecutable: chrome, chromeMode: 'chrome-for-testing', logLevel: 'error' };
const composition = await selectComposition({ ...base, id: 'Episode' });

async function remotion() {
  let start = 0;
  let count = 0;
  await renderFrames({
    ...base,
    composition,
    outputDir: out,
    imageFormat: 'jpeg',
    jpegQuality: 95,
    concurrency: 1,
    everyNthFrame: every,
    onStart: () => { start = Date.now(); },
    onFrameUpdate: (n) => { count = n; },
  });
  return { ms: (Date.now() - start) / count, count };
}

const script = await bundleFilm('gsap', 'tools/gsap/e005.tsx', { episode, fps: episode.fps });
const page = '<!doctype html><meta charset="utf-8"><style>html,body{margin:0}#film{position:relative;width:1080px;height:1920px;overflow:hidden}</style><div id="film"></div><script type="module" src="/film.js"></script>';
async function gsap() {
  const server = createServer((request, response) => {
    const js = request.url === '/film.js';
    response.writeHead(200, { 'content-type': js ? 'text/javascript' : 'text/html' });
    response.end(js ? script : page);
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
  try {
    const tab = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
    await tab.goto(`http://127.0.0.1:${server.address().port}/`);
    await tab.waitForFunction(() => window.ready, undefined, { timeout: 60000 });
    const devtools = await tab.context().newCDPSession(tab);
    const start = Date.now();
    let count = 0;
    for (let f = 0; f < total; f += every) {
      await tab.evaluate((t) => window.draw(t), f / episode.fps);
      const { data } = await devtools.send('Page.captureScreenshot', { format: 'jpeg', quality: 95 });
      writeFileSync(join(out, `${count++}.jpg`), Buffer.from(data, 'base64'));
    }
    return { ms: (Date.now() - start) / count, count };
  } finally {
    await browser.close();
    server.close();
  }
}

try {
  for (let i = 0; i < Number(rounds); i++) {
    for (const [name, run] of [['remotion', remotion], ['gsap', gsap]]) {
      const { ms, count } = await run();
      console.log(`${name}: ${ms.toFixed(0)} ms per picture (${count} pictures)`);
    }
  }
} finally {
  rmSync(out, { recursive: true, force: true });
}
