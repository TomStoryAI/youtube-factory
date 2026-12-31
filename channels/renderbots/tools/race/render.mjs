#!/usr/bin/env node
/**
 * Pictures of a baked show, drawn and encoded by the installed Chrome on the graphics card.
 *
 *   node tools/race/render.mjs <show> stills 0,12,60     build/race/<show>/still-*.jpg
 *   node tools/race/render.mjs <show> film [from] [to]   build/race/<show>/picture.mp4
 *   node tools/race/render.mjs <show> clean 1.5,3      build/race/<show>/clean-*.jpg, the picture without its big words
 *   node tools/race/render.mjs <show> thumbnail          build/race/<show>/thumbnail.jpg
 *   node tools/race/render.mjs <show> measure            what window.measure() of the film finds, for example air between things
 *   node tools/race/render.mjs <show> play               address for watching it live
 */
import { spawnSync } from 'node:child_process';
import { createWriteStream, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const here = dirname(fileURLToPath(import.meta.url));
const three = resolve(dirname(createRequire(import.meta.url).resolve('three')), '..');
const TYPES = { '.js': 'text/javascript', '.mjs': 'text/javascript' };
const PAGE = `<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#111}</style>
<script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"}}</script>
<script type="module" src="/film.js"></script>`;

/** Only the scripts of the film's folder, of this folder, of the domino, table and last films and Three.js can be read. */
export function fileFor(url, folder = here) {
  const path = decodeURIComponent(new URL(url, 'http://localhost').pathname);
  const [, name, inside] =
    /^\/(three|race|domino|table|last|snow|wheel|nap|kit|boss|magnet|zoo|loaf|bed)\/(.*)$/.exec(
      path,
    ) ?? [];
  const root =
    {
      three,
      race: here,
      domino: resolve(here, '..', 'domino'),
      table: resolve(here, '..', 'table'),
      last: resolve(here, '..', 'last'),
      snow: resolve(here, '..', 'snow'),
      wheel: resolve(here, '..', 'wheel'),
      kit: resolve(here, '..', 'kit'),
      boss: resolve(here, '..', 'boss'),
      magnet: resolve(here, '..', 'magnet'),
      zoo: resolve(here, '..', 'zoo'),
      loaf: resolve(here, '..', 'loaf'),
      nap: resolve(here, '..', 'nap'),
      bed: resolve(here, '..', 'bed'),
    }[name] ?? folder;
  const rest = name ? inside : path.slice(1);
  const file = resolve(root, rest);
  return file.startsWith(root + sep) && TYPES[extname(file)] ? file : undefined;
}

const made = (file) => statSync(file, { throwIfNoEntry: false })?.mtimeMs ?? 0;

/** Runs the command line for the film.js of a folder. */
export async function draw(folder = here) {
  const [id, mode, a, b] = process.argv.slice(2);
  if (
    !/^[a-z0-9]+$/.test(id ?? '') ||
    !['stills', 'clean', 'film', 'thumbnail', 'measure', 'play'].includes(mode)
  )
    throw new Error(
      'usage: render.mjs <show> stills <seconds,…> | clean <seconds,…> | film [from] [to] | thumbnail | measure | play',
    );
  // A preview is quick and small, and never touches the pieces of the real film.
  const draft = Boolean(process.env.PREVIEW);
  const out = resolve('build', 'race', id, draft ? 'preview' : '');
  const server = createServer(async (request, response) => {
    try {
      const path = request.url.split('?')[0];
      if (request.method === 'POST' && /^\/part\/[a-z0-9]+$/.test(path)) {
        await pipeline(request, createWriteStream(join(out, `${path.slice(6)}.h264`)));
        response.end('ok');
      } else if (path === '/') response.writeHead(200, { 'content-type': 'text/html' }).end(PAGE);
      else if (path === '/show.json' || path === '/show.bin')
        response.end(readFileSync(join(out, path)));
      else {
        const file = fileFor(request.url, folder);
        const content = readFileSync(file);
        response.writeHead(200, { 'content-type': TYPES[extname(file)] }).end(content);
      }
    } catch {
      response.writeHead(404).end();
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
    args: [
      '--use-angle=d3d11',
      '--enable-gpu',
      '--ignore-gpu-blocklist',
      // Without it a laptop draws on the slow graphics inside the processor.
      '--force_high_performance_gpu',
    ],
  });
  try {
    const page = await browser.newPage();
    page.setDefaultTimeout(0);
    page.on('pageerror', (e) => console.error(`page: ${e.message}`));
    // When another program needs the graphics card, ours can crash, and the page would wait for ever.
    let lost;
    const crash = new Promise((_, no) => {
      lost = no;
    });
    crash.catch(() => {});
    page.on('console', (m) => /context lost/i.test(m.text()) && lost(new Error('graphics lost')));
    page.on(
      'console',
      (m) =>
        m.type() === 'error' &&
        !m.location().url.endsWith('favicon.ico') &&
        console.error(`page: ${m.text()}`),
    );
    if (draft)
      await page.addInitScript(() => {
        window.draft = true;
      });
    // Signs inside the scene stay; only words written on the finished picture are left out.
    if (mode === 'clean')
      await page.addInitScript(() => {
        window.wordless = true;
        const pen = CanvasRenderingContext2D.prototype;
        for (const name of ['fillText', 'strokeText']) {
          const old = pen[name];
          pen[name] = function (...words) {
            // The finished picture is 1080 by 1920 or twice as fine.
            const { width, height } = this.canvas;
            if (width % 1080 || height !== (width / 1080) * 1920) old.apply(this, words);
          };
        }
      });
    await page.goto(address);
    await page.waitForFunction(() => window.ready, undefined, { timeout: 60_000 });
    if (mode === 'measure') {
      console.log(JSON.stringify(await page.evaluate(() => window.measure()), null, 1));
      return;
    }
    if (mode === 'thumbnail') {
      const file = join(out, 'thumbnail.jpg');
      writeFileSync(file, Buffer.from(await page.evaluate(() => window.thumbnail()), 'base64'));
      console.log(file);
      return;
    }
    if (mode === 'stills' || mode === 'clean') {
      for (const t of a.split(',').map(Number)) {
        const file = join(out, `${mode === 'clean' ? 'clean' : 'still'}-${t}.jpg`);
        writeFileSync(file, Buffer.from(await page.evaluate((s) => window.still(s), t), 'base64'));
        console.log(file);
      }
      return;
    }
    const seconds = await page.evaluate(() => window.seconds);
    const first = Math.round(Number(a ?? 0) * 60);
    const last = Math.round(Math.min(seconds, Number(b ?? seconds)) * 60);
    const names = [];
    const whole = a === undefined && b === undefined;
    const piece = (await page.evaluate(() => window.piece)) ?? 1800;
    const started = Date.now();
    // Pieces keep the memory small, and a crash costs only one of them.
    for (let from = first; from < last; from += piece) {
      const to = Math.min(last, from + piece);
      const name = whole ? `p${String(names.length).padStart(3, '0')}` : `x${from}to${to}`;
      names.push(name);
      // After a crash the finished pieces of the same baked show are used again.
      if (made(join(out, `${name}.h264`)) > made(join(out, 'show.json'))) continue;
      const late = setTimeout(() => lost(new Error('no picture for ten minutes')), 600_000);
      const info = await Promise.race([
        page.evaluate(([x, y, n]) => window.encode(x, y, n), [from, to, name]),
        crash,
      ]);
      clearTimeout(late);
      const rate = (to - first) / ((Date.now() - started) / 1000);
      console.log(
        `${to - first}/${last - first} pictures, ${rate.toFixed(0)}/s, ${info.hardware ? 'graphics card' : 'processor'}`,
      );
    }
    const stream = join(out, 'picture.h264');
    writeFileSync(stream, '');
    for (const name of names)
      writeFileSync(stream, readFileSync(join(out, `${name}.h264`)), { flag: 'a' });
    const mux = spawnSync(
      'ffmpeg',
      [
        '-y',
        '-v',
        'error',
        '-r',
        '60',
        '-i',
        stream,
        '-c',
        'copy',
        '-movflags',
        '+faststart',
        join(out, 'picture.mp4'),
      ],
      { encoding: 'utf8' },
    );
    if (mux.status !== 0) throw new Error(`ffmpeg: ${mux.stderr ?? mux.error}`);
  } finally {
    await browser.close();
    server.close();
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await draw();
