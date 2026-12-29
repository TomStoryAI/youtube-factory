#!/usr/bin/env node
/**
 * Pictures of a Three.js film, drawn by the installed Chrome. Works for every channel; run it in the
 * channel folder through episode:animate. The film is the channel's own tools/three/e<id>.js.
 *
 *   npm run episode:animate -- 001 stills 0,1.5,4   build/stills/001/ and one sheet
 *   npm run episode:animate -- 001 film             every picture in build/public/clips/001/, then a sheet
 *   npm run episode:animate -- 001 draft            the same with less motion blur
 *   npm run episode:animate -- 001 play             address for watching it live
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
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
const three = resolve(dirname(createRequire(import.meta.url).resolve('three')), '..');
const TYPES = { '.js': 'text/javascript', '.html': 'text/html' };

/** File behind an address; only the film folder of the channel, the stage and Three.js can be read. */
export function fileFor(url, films = resolve('tools/three')) {
  const path = decodeURIComponent(new URL(url, 'http://localhost').pathname);
  const [root, rest] = path.startsWith('/three/')
    ? [three, path.slice(7)]
    : path.startsWith('/stage/')
      ? [here, path.slice(7)]
      : [films, path.slice(1)];
  const file = resolve(root, rest);
  return file.startsWith(root + sep) && TYPES[extname(file)] ? file : undefined;
}

async function main() {
  const { id, mode, times } = parseJob(process.argv.slice(2));
  const { fps } = JSON.parse(readFileSync('animation.json', 'utf8'));
  const manifest = manifestOf(id);
  const server = createServer((request, response) => {
    try {
      if (request.url === '/episode.json' && manifest) {
        response.writeHead(200, { 'content-type': 'application/json' }).end(readFileSync(manifest));
        return;
      }
      const file = fileFor(request.url);
      const data = readFileSync(file);
      response.writeHead(200, { 'content-type': TYPES[extname(file)] }).end(data);
    } catch {
      response.writeHead(404).end();
    }
  });
  await new Promise((done) => server.listen(mode === 'play' ? 4391 : 0, '127.0.0.1', done));
  const address = `http://127.0.0.1:${server.address().port}/stage/page.html?id=${id}&fps=${fps}&prototype=${PROTOTYPE_SECONDS}`;
  if (mode === 'play') {
    console.log(`${address}&play`);
    return;
  }
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'],
  });
  const open = async () => {
    const page = await browser.newPage();
    page.on('pageerror', (e) => console.error(`page: ${e.message}`));
    page.on('console', (m) => {
      // The first run of a film has no timeline yet.
      if (m.type() === 'error' && !m.location().url.endsWith('/episode.json')) {
        console.error(`page: ${m.text()}`);
      }
    });
    await page.goto(address);
    await page.waitForFunction(() => window.ready, undefined, { timeout: 60000 });
    return page;
  };
  try {
    const first = await open();
    const seconds = await first.evaluate(() => window.filmSeconds);
    const film = mode !== 'stills';
    const blur = mode === 'film' ? 8 : 3;
    const out = freshFolder(id, mode);
    const list = film
      ? Array.from({ length: Math.round(seconds * fps) }, (_, i) => i / fps)
      : times;
    const pages = [first];
    while (film && pages.length < 3) pages.push(await open());
    const start = Date.now();
    let next = 0;
    await Promise.all(
      pages.map(async (page) => {
        while (next < list.length) {
          const i = next++;
          const data = await page.evaluate(
            ([t, blur, quality]) => window.picture(t, blur, quality),
            [list[i], blur, film ? 0.95 : 0.9],
          );
          writeFileSync(join(out, pictureName(i)), Buffer.from(data, 'base64'));
        }
      }),
    );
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
