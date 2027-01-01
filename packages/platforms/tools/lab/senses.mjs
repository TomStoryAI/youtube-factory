#!/usr/bin/env node
/**
 * Look and sound of a film before it goes out.
 *   npm run senses -- renderbots 034 --eyes report.json   what somebody saw who did not build it: { "by", "seconds", "open": [{ "second", "what", "bad" }], "fixed": [] }
 *   npm run senses -- renderbots 034      one blind round of Gemini, as a note; it decides nothing
 *   npm run senses -- renderbots 034 --look good --sound bad --said "…"   what the owner himself said about this version
 *   npm run senses -- renderbots --all    one round about all our films, to see what look and sound are worth
 *
 * The judge gets letters only: of every film the three fastest moments close to three times slower, then six seconds with sound.
 * Slowly, because a body that is slammed through a hole looks fine in a still and in a formula, and terrible in motion.
 * Among them are films the owner has judged himself (content/taste.json). A judge who does not tell
 * his good ones from his bad ones has no say, and over 34 rounds he did not (2027-01-01). Film 034 went out although Gemini had named its fault twice, film 042
 * with a paw that vanished in an ear: that is why somebody has to look at every second, and why this is a gate.
 * Plain measurements (share of noise, sudden jumps) were tried first on 26 films and did not tell good from bad.
 */
import { spawnSync } from 'node:child_process';
import {
  appendFileSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { again, shuffle } from './jury.mjs';
import { sensesFaults, tells } from './rules.mjs';
import { hashOf } from './viral.mjs';

const ROOT = resolve(import.meta.dirname, '..', '..', '..', '..');
export const SENSES = join(ROOT, 'packages', 'platforms', '.cache', 'lab', 'senses.jsonl');
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const EYE = { w: 90, h: 160, fps: 30, block: 10 };

/** The moments with the fastest movement in one place; a cut moves everything and does not count. */
export function moments(raw, count = 3, { w, h, fps, block } = EYE) {
  const size = w * h;
  const frames = Math.floor(raw.length / size);
  const fast = [];
  for (let n = 1; n < frames; n++) {
    const parts = [];
    // The big words stand in the top quarter; when they jump, no body has moved.
    for (let by = h / 4; by < h; by += block)
      for (let bx = 0; bx < w; bx += block) {
        let sum = 0;
        for (let y = by; y < by + block; y++)
          for (let x = bx; x < bx + block; x++)
            sum += Math.abs(raw[n * size + y * w + x] - raw[(n - 1) * size + y * w + x]);
        parts.push(sum / block ** 2);
      }
    parts.sort((a, b) => b - a);
    fast.push({ t: n / fps, k: parts[2] - 3 * parts[Math.floor(parts.length / 2)] });
  }
  const found = [];
  for (const { t } of fast.sort((a, b) => b.k - a.k)) {
    if (found.every((f) => Math.abs(f - t) > 1.6)) found.push(t);
    if (found.length === count) break;
  }
  return found.sort((a, b) => a - b);
}

/** "A 47 63 legs pass through the wall" for every letter, or an error. */
export function marks(text, count) {
  const found = new Map(
    [...text.matchAll(/^\s*([A-Z])[ :]+(\d{1,3})[ ,/]+(\d{1,3})\b[ :,.-]*(.*)$/gm)].map((m) => [
      m[1],
      { look: Number(m[2]), sound: Number(m[3]), fault: m[4].trim().slice(0, 160) },
    ]),
  );
  const missing = [...LETTERS.slice(0, count)].filter((l) => !found.has(l));
  if (missing.length)
    throw new Error(`no marks for ${missing.join(', ')}. It said: ${text.trim().slice(0, 200)}`);
  return found;
}

const question = (
  count,
) => `This reel shows ${count} different vertical 3D animations, each marked with a letter from A to ${LETTERS[count - 1]} at the top, in random order. For each one you first see three of its fastest moments in slow motion without sound, then six seconds at normal speed with its sound.

Judge the CRAFT, as a picky viewer who watches a lot of animation. Not the idea, not the story, and nothing you may remember from other conversations.
LOOK, 0 to 100: do bodies keep their shape and weight? Does something really touch and give way where things meet, or do they pass through each other, get flattened, snap, or slide? Do limbs, hair and small parts stay whole? Below 40: you would be embarrassed to publish it.
SOUND, 0 to 100: is it pleasant, soothing and a little funny, and does it fit what happens? Scratching, dull rubbing, hum, shrill tones or a tune that keeps stopping go below 40.

Use the whole range and avoid equal numbers. Then name the worst fault you really saw or heard in at most 12 words.
Answer with exactly ${count} lines and nothing else, look first, then sound:
A 47 63 the hind legs fold flat across the body
B 71 38 the rubbing noise covers the music`;

const ff = (args, name) => {
  const { status, stderr, stdout } = spawnSync('ffmpeg', ['-v', 'error', '-nostdin', ...args], {
    maxBuffer: 2 ** 30,
  });
  if (status !== 0) throw new Error(`${name}: ${String(stderr).slice(0, 300)}`);
  return stdout;
};

function sample(film, letter, folder, short) {
  const { w, h, fps } = EYE;
  const grey = `fps=${fps},scale=${w}:${h},format=gray`;
  const at = moments(
    ff(['-i', film, '-an', '-vf', grey, '-f', 'rawvideo', '-'], film),
    short ? 2 : 3,
  );
  const sign = `scale=540:960,pad=540:1060:0:100:black,drawtext=fontfile='C\\:/Windows/Fonts/arialbd.ttf':text='${letter}':fontsize=80:fontcolor=white:x=(w-tw)/2:y=10`;
  const last = Math.max(...at);
  const from = Math.max(0, last - 3);
  const slow = at.map(
    (t, i) =>
      `[0:v]trim=${Math.max(0, t - 0.4).toFixed(2)}:${(t + 0.4).toFixed(2)},setpts=3*(PTS-STARTPTS),fps=30,${sign}[s${i}]`,
  );
  const long = short ? 4 : 6;
  const graph = [
    ...slow,
    `[0:v]trim=${from.toFixed(2)}:${(from + long).toFixed(2)},setpts=PTS-STARTPTS,fps=30,${sign}[n]`,
    `[0:a]atrim=${from.toFixed(2)}:${(from + long).toFixed(2)},asetpts=PTS-STARTPTS,aresample=48000,aformat=channel_layouts=stereo[a]`,
    `anullsrc=r=48000:cl=stereo,atrim=0:${(2.4 * at.length).toFixed(2)}[q]`,
    `${at.map((_, i) => `[s${i}]`).join('')}concat=n=${at.length}:v=1:a=0[s]`,
    '[s][q][n][a]concat=n=2:v=1:a=1[v][o]',
  ].join(';');
  const out = join(folder, `${letter}.mp4`);
  const code = ['-c:v', 'libx264', '-preset', 'veryfast', '-threads', '4', '-pix_fmt', 'yuv420p'];
  const args = ['-y', '-i', film, '-filter_complex', graph, '-map', '[v]', '-map', '[o]', ...code];
  ff([...args, '-c:a', 'aac', '-ar', '48000', out], film);
  return out;
}

/** One round: `films` are { name, file, look?, sound? }; the last two are the owner's verdict. */
export function round(films, seed = Date.now() % 1e9, short = films.length > 10) {
  const all = shuffle(films, seed);
  const folder = mkdtempSync(join(tmpdir(), 'senses-'));
  try {
    const list = all.map((f, i) => sample(f.file, LETTERS[i], folder, short));
    const [index, reel, ask] = ['list.txt', 'reel.mp4', 'question.txt'].map((n) => join(folder, n));
    writeFileSync(index, list.map((f) => `file '${f.replace(/\\/g, '/')}'`).join('\n'));
    ff(['-y', '-f', 'concat', '-safe', '0', '-i', index, '-c', 'copy', reel], 'reel');
    writeFileSync(ask, question(all.length));
    const script = join(ROOT, 'packages', 'platforms', 'tools', 'consultant', 'ask.mjs');
    const said = again(() => {
      const { status, stdout, stderr } = spawnSync(
        process.execPath,
        [script, ask, '--file', reel],
        {
          encoding: 'utf8',
          timeout: 420_000,
        },
      );
      if (status !== 0) throw new Error(`the judge did not answer: ${stderr.slice(0, 200)}`);
      return marks(stdout, all.length);
    });
    return all.map((f, i) => {
      const { look, sound, fault } = said.get(LETTERS[i]);
      return { name: f.name, owner: { look: f.look, sound: f.sound }, look, sound, fault };
    });
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

export function taste(channel) {
  const root = join(ROOT, 'channels', channel);
  const file = join(root, 'content', 'taste.json');
  if (!existsSync(file)) return [];
  return JSON.parse(readFileSync(file, 'utf8'))
    .map((t) => ({
      ...t,
      name: /^episodes.([^/]+)/.exec(t.film)?.[1] ?? t.film,
      file: join(root, t.film),
    }))
    .filter((t) => existsSync(t.file));
}

const keep = (channel, rows) => {
  mkdirSync(join(SENSES, '..'), { recursive: true });
  appendFileSync(SENSES, `${JSON.stringify({ t: new Date().toISOString(), channel, rows })}\n`);
};

/** The owner's word: into the sheet of the film, and with a copy of the film into the examples the judge is measured by. */
function owner(channel, id, { look, sound, said }) {
  // What he did not mention stays open: never put a verdict into his mouth.
  const given = [look, sound].filter((v) => v !== undefined);
  if (!given.length || !given.every((v) => v === 'good' || v === 'bad') || !said)
    throw new Error('--look good|bad and/or --sound good|bad, and --said "his words"');
  const root = join(ROOT, 'channels', channel);
  const name = readdirSync(join(root, 'episodes')).find((n) => n.startsWith(`${id}-`));
  if (!name) throw new Error('no such episode');
  const film = join(root, 'episodes', name, 'final.mp4');
  const hash = hashOf(film);
  const copy = `build/taste/${id}-${hash}.mp4`;
  mkdirSync(join(root, 'build', 'taste'), { recursive: true });
  copyFileSync(film, join(root, copy));
  const list = join(root, 'content', 'taste.json');
  const all = JSON.parse(readFileSync(list, 'utf8')).filter((t) => t.film !== copy);
  writeFileSync(list, `${JSON.stringify([...all, { film: copy, look, sound, said }], null, 2)}\n`);
  const file = join(root, 'episodes', name, 'work', 'senses.json');
  const old = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
  const sheet = {
    film: hash,
    owner: { look, sound, said },
    rounds: old.film === hash ? old.rounds : [],
  };
  writeFileSync(file, `${JSON.stringify(sheet, null, 2)}\n`);
  console.log(sensesFaults(sheet, hash).join('\n') || 'PASSED: the owner likes it');
}

/** What the eyes saw in this very file. Grave faults that are still open stop the film. */
function eyes(channel, id, report) {
  const dir = join(ROOT, 'channels', channel, 'episodes');
  const name = readdirSync(dir).find((n) => n.startsWith(`${id}-`));
  if (!name) throw new Error('no such episode');
  const { by, seconds, open, fixed = [] } = JSON.parse(readFileSync(report, 'utf8'));
  const hash = hashOf(join(dir, name, 'final.mp4'));
  const file = join(dir, name, 'work', 'senses.json');
  const old = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
  const sheet = {
    ...(old.film === hash ? old : { film: hash, rounds: [] }),
    eyes: { at: new Date().toISOString(), by, seconds, open, fixed },
  };
  writeFileSync(file, `${JSON.stringify(sheet, null, 2)}\n`);
  console.log(sensesFaults(sheet, hash).join('\n') || 'PASSED: no grave fault is open');
}

function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      all: { type: 'boolean' },
      look: { type: 'string' },
      sound: { type: 'string' },
      said: { type: 'string' },
      eyes: { type: 'string' },
    },
  });
  const [channel = '', episode = ''] = positionals;
  const id = values.all ? '--all' : episode;
  if (!/^[a-z0-9-]+$/.test(channel) || !(id === '--all' || /^\d{3}$/.test(id)))
    throw new Error('usage: npm run senses -- <channel> <episode>|--all');
  if (values.look || values.sound) return owner(channel, id, values);
  if (values.eyes) return eyes(channel, id, values.eyes);
  const dir = join(ROOT, 'channels', channel, 'episodes');
  const known = taste(channel);
  for (const kind of ['good', 'bad'])
    if (!known.some((k) => k.look === kind) || !known.some((k) => k.sound === kind))
      throw new Error(
        `content/taste.json needs a film the owner called ${kind}, with its file here`,
      );
  const names = readdirSync(dir).filter(
    (n) => /^\d{3}-/.test(n) && existsSync(join(dir, n, 'final.mp4')),
  );
  const ours = names
    .map((name) => ({ name, file: join(dir, name, 'final.mp4') }))
    .filter((f) => !known.some((k) => resolve(k.file) === resolve(f.file)));
  if (id === '--all') {
    // As many as there are letters: the newest ones.
    const rows = round([...ours.slice(known.length - LETTERS.length), ...known]);
    keep(channel, rows);
    for (const r of [...rows].sort((a, b) => b.look + b.sound - a.look - a.sound))
      console.log(`${r.name.slice(0, 44).padEnd(45)} look ${r.look}  sound ${r.sound}  ${r.fault}`);
    console.log(tells(rows, 'look') && tells(rows, 'sound') ? 'COUNTS' : 'DOES NOT COUNT');
    return;
  }
  const film = ours.find((f) => f.name.startsWith(`${id}-`));
  if (!film) throw new Error('no final.mp4 for this episode');
  // Three more of ours, so the judge does not only see the best and the worst.
  const others = shuffle(
    ours.filter((f) => f !== film),
    Date.now() % 1e9,
  ).slice(0, 3);
  const rows = round([film, ...others, ...known]);
  keep(channel, rows);
  const file = join(dir, film.name, 'work', 'senses.json');
  const hash = hashOf(film.file);
  const old = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
  const rounds = old.film === hash ? old.rounds : [];
  const mine = rows.find((r) => r.name === film.name);
  const of = (kind, sense) => rows.filter((r) => r.owner[sense] === kind).map((r) => r[sense]);
  const entry = { at: new Date().toISOString(), fault: mine.fault };
  for (const sense of ['look', 'sound']) {
    entry[sense] = {
      film: mine[sense],
      good: of('good', sense),
      bad: of('bad', sense),
      counts: tells(rows, sense),
    };
    console.log(
      `${sense}: ${mine[sense]}, the owner's good ones ${entry[sense].good}, his bad ones ${entry[sense].bad}${entry[sense].counts ? '' : '  (does not count: the judge missed what the owner sees)'}`,
    );
  }
  console.log(`worst: ${mine.fault}`);
  const sheet = { ...(old.film === hash ? old : {}), film: hash, rounds: [...rounds, entry] };
  writeFileSync(file, `${JSON.stringify(sheet, null, 2)}\n`);
  console.log(
    `noted, ${sheet.rounds.length} rounds. This decides nothing; the eyes and the owner do.`,
  );
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    main();
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}
