#!/usr/bin/env node
/**
 * The cover of a film: one big face, one thing, two lines. Rules and reasons: wiki/vorschaubild.md in the repo root
 *
 *   node tools/cover/make.mjs 024 [025 …]     episodes/<id>-…/work/cover.json → work/thumbnail.jpg
 *
 * cover.json: { "from": "clean:snow:12.7" | "film:6.2" | "live:oar1", "crop": [x, y, width], "words": ["IT CAME", "BACK"], "y": 330 }
 *   clean: a picture of tools/<show>/film.js without its words, film: a picture of final.mp4, live: what YouTube has of the film
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';

/** The grid of a channel cuts a Short to 3:4: nothing important above or below these lines (of 1920). */
export const SAFE = [250, 1670];

/** What is wrong with a cover, in words; an empty list is a good one. */
export function check({ from, crop, words, y = 330 }) {
  const bad = [];
  if (!/^(clean:[a-z0-9]+:[\d.]+|film:[\d.]+|live:[a-z0-9]+)$/.test(from ?? ''))
    bad.push('from: clean:<show>:<seconds>, film:<seconds> or live:<name>');
  if (
    crop?.length !== 3 ||
    crop[2] < 420 ||
    crop[0] < 0 ||
    crop[1] < -400 ||
    crop[0] + crop[2] > 1080 ||
    crop[1] + (crop[2] * 16) / 9 > 1921
  )
    bad.push(
      'crop: [x, y, width] inside 1080 x 1920, at least 420 wide; y down to -400 adds sky for the words',
    );
  if (words?.length !== 2 || words.some((w) => !w || w.length > 13))
    bad.push('words: two lines of at most 13 letters');
  else if (words.join(' ').split(' ').length > 5) bad.push('words: at most five');
  if (y < SAFE[0] + 60 || y > SAFE[1] - 220) bad.push('y: outside of what the grid shows');
  return bad;
}

const run = (command, args) => {
  const { status, stderr } = spawnSync(command, args, { encoding: 'utf8' });
  if (status !== 0) throw new Error(`${command} ${args.join(' ')}\n${stderr}`);
};

async function source(folder, from) {
  const [kind, a, b] = from.split(':');
  if (kind === 'clean') {
    const file = join('build', 'race', a, `clean-${Number(b)}.jpg`);
    if (!existsSync(file)) run(process.execPath, [join('tools', a, 'render.mjs'), a, 'clean', b]);
    return readFileSync(file);
  }
  if (kind === 'film') {
    mkdirSync(join('build', 'covers'), { recursive: true });
    const file = join('build', 'covers', 'frame.png');
    run('ffmpeg', [
      '-v',
      'error',
      '-y',
      '-ss',
      a,
      '-i',
      join(folder, 'final.mp4'),
      '-frames:v',
      '1',
      file,
    ]);
    return readFileSync(file);
  }
  const { videoId } = JSON.parse(readFileSync(join(folder, 'work', 'release.json'), 'utf8'));
  const answer = await fetch(`https://i.ytimg.com/vi/${encodeURIComponent(videoId)}/${a}.jpg`);
  if (!answer.ok) throw new Error(`${a}: ${answer.status}`);
  return Buffer.from(await answer.arrayBuffer());
}

/** Runs inside the page. */
async function draw({ data, crop: [x, y, w], words, top, shade, most }) {
  const picture = new Image();
  picture.src = data;
  await picture.decode();
  const c = document.createElement('canvas');
  c.width = 1080;
  c.height = 1920;
  const g = c.getContext('2d');
  g.imageSmoothingQuality = 'high';
  g.filter = 'saturate(1.12) contrast(1.04)';
  const zoom = 1080 / w;
  const place = () => g.drawImage(picture, -x * zoom, -y * zoom, 1080 * zoom, 1920 * zoom);
  if (y < 0) {
    // More room above: the top of the picture, mirrored and out of focus.
    g.save();
    g.translate(0, -2 * y * zoom);
    g.scale(1, -1);
    // Twice: the first one stays solid where the blur fades out at the seam.
    place();
    g.filter = 'saturate(1.12) contrast(1.04) blur(14px)';
    place();
    g.restore();
    g.beginPath();
    g.rect(0, -y * zoom, 1080, 1920);
    g.save();
    g.clip();
    place();
    g.restore();
  } else place();
  g.filter = 'none';
  if (shade) {
    // Quiet behind the words, where the picture is busy.
    const f = g.createLinearGradient(0, top - 330, 0, top + 420);
    f.addColorStop(0, `rgba(10,14,40,${shade})`);
    f.addColorStop(0.6, `rgba(10,14,40,${shade * 0.8})`);
    f.addColorStop(1, 'rgba(10,14,40,0)');
    g.fillStyle = f;
    g.fillRect(0, 0, 1080, top + 420);
  }
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  let at = top;
  words.forEach((line, i) => {
    const font = (size) => `900 ${size}px "Arial Black", Arial`;
    g.font = font(100);
    const size = Math.min(most, (100 * 930) / g.measureText(line).width);
    g.font = font(size);
    if (i) at += size * 0.52;
    g.lineWidth = size * 0.2;
    g.strokeStyle = '#141a3c';
    g.shadowColor = 'rgba(0,0,0,.45)';
    g.shadowBlur = 24;
    g.shadowOffsetY = 10;
    g.strokeText(line, 540, at);
    g.shadowColor = 'transparent';
    g.fillStyle = i ? '#ffd23c' : '#ffffff';
    g.fillText(line, 540, at);
    at += size * 0.52;
  });
  return c.toDataURL('image/jpeg', 0.9).split(',')[1];
}

export async function covers(ids) {
  const jobs = [];
  for (const id of ids) {
    const name = readdirSync('episodes').find((n) => n.startsWith(`${id}-`));
    if (!name) throw new Error(`episode ${id} not found`);
    const folder = join('episodes', name);
    const cover = JSON.parse(readFileSync(join(folder, 'work', 'cover.json'), 'utf8'));
    const bad = check(cover);
    if (bad.length) throw new Error(`${id}: ${bad.join('; ')}`);
    const image = await source(folder, cover.from);
    const kind = image[0] === 0x89 ? 'png' : 'jpeg';
    jobs.push({ id, folder, cover, data: `data:image/${kind};base64,${image.toString('base64')}` });
  }
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const page = await browser.newPage();
    for (const { id, folder, cover, data } of jobs) {
      const out = await page.evaluate(draw, {
        data,
        crop: cover.crop,
        words: cover.words,
        top: cover.y ?? 330,
        shade: cover.shade,
        most: cover.size ?? 205,
      });
      writeFileSync(join(folder, 'work', 'thumbnail.jpg'), Buffer.from(out, 'base64'));
      console.log(`${id} ${cover.words.join(' / ')}`);
    }
  } finally {
    await browser.close();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv.length < 3) throw new Error('usage: node tools/cover/make.mjs <episode> …');
  await covers(process.argv.slice(2));
}
