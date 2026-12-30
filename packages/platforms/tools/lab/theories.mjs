#!/usr/bin/env node
/**
 * Which properties of our films go with staying? Measures every released film and ranks the properties honestly.
 *
 *   npm run lab -- renderbots            who stayed (swipe rate)
 *   npm run lab -- renderbots --watched  how long they watched
 *
 * With many properties and few films something always looks like a pattern. So every property gets two chances of being luck:
 * `alone`, and `among all`, which counts how often shuffled films give ANY property such a strong pattern.
 * Only `among all` below 5 % is a finding; everything else is a hint for the next bet.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { facts } from './facts.mjs';

const ROOT = resolve(import.meta.dirname, '..', '..', '..', '..');
const CACHE = join(ROOT, 'packages', 'platforms', '.cache', 'lab');
const STAY = join(ROOT, 'packages', 'platforms', '.cache', 'loop', 'stay.jsonl');

export function ranks(values) {
  const order = values.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]);
  const out = new Array(values.length);
  for (let i = 0; i < order.length; ) {
    let j = i;
    while (j < order.length && order[j][0] === order[i][0]) j++;
    for (let k = i; k < j; k++) out[order[k][1]] = (i + j - 1) / 2;
    i = j;
  }
  return out;
}

/** Spearman: +1 means the order is the same, -1 means it is reversed. */
export function spearman(a, b) {
  const x = ranks(a);
  const y = ranks(b);
  const m = (a.length - 1) / 2;
  let xy = 0;
  let xx = 0;
  let yy = 0;
  for (let i = 0; i < x.length; i++) {
    xy += (x[i] - m) * (y[i] - m);
    xx += (x[i] - m) ** 2;
    yy += (y[i] - m) ** 2;
  }
  return xx && yy ? xy / Math.sqrt(xx * yy) : 0;
}

/** A fixed dice, so that the same films always give the same answer. */
export function dice(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}

export function rankTheories(films, outcome, rounds = 4000) {
  const names = [...new Set(films.flatMap((f) => Object.keys(f.facts)))].filter(
    (name) =>
      films.every((f) => Number.isFinite(f.facts[name])) &&
      new Set(films.map((f) => f.facts[name])).size > 1,
  );
  const columns = names.map((name) => films.map((f) => f.facts[name]));
  const real = columns.map((c) => spearman(c, outcome));
  const alone = names.map(() => 0);
  const among = names.map(() => 0);
  const random = dice(films.length * 7919 + names.length);
  const shuffled = [...outcome];
  for (let r = 0; r < rounds; r++) {
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    const luck = columns.map((c) => Math.abs(spearman(c, shuffled)));
    const best = Math.max(...luck);
    for (let k = 0; k < names.length; k++) {
      if (luck[k] >= Math.abs(real[k]) - 1e-9) alone[k]++;
      if (best >= Math.abs(real[k]) - 1e-9) among[k]++;
    }
  }
  return names
    .map((name, k) => ({
      name,
      r: real[k],
      alone: (alone[k] + 1) / (rounds + 1),
      among: (among[k] + 1) / (rounds + 1),
    }))
    .sort((a, b) => Math.abs(b.r) - Math.abs(a.r));
}

export async function measured(film) {
  const { size, mtimeMs } = statSync(film);
  const version = statSync(join(import.meta.dirname, 'facts.mjs')).mtimeMs;
  mkdirSync(CACHE, { recursive: true });
  const file = join(CACHE, `${film.replace(/[^a-z0-9]+/gi, '-').slice(-80)}.json`);
  const key = `${size}-${mtimeMs}-${version}`;
  if (existsSync(file)) {
    const kept = JSON.parse(readFileSync(file, 'utf8'));
    if (kept.key === key) return kept.facts;
  }
  const got = await facts(film);
  writeFileSync(file, JSON.stringify({ key, facts: got }));
  return got;
}

/** Every film of the channel with its facts, its ingredients (0 or 1) and its newest reading from Studio. */
export async function films(channel) {
  const dir = join(ROOT, 'channels', channel, 'episodes');
  const newest = new Map();
  for (const line of readFileSync(STAY, 'utf8').split('\n').filter(Boolean)) {
    const row = JSON.parse(line);
    newest.set(row.episode, { ...newest.get(row.episode), ...row });
  }
  // Without a reading a film teaches nothing, and the eight-minute ones would take minutes to measure.
  const queue = readdirSync(dir).filter(
    (name) => newest.has(name) && existsSync(join(dir, name, 'final.mp4')),
  );
  const out = [];
  const worker = async () => {
    for (let name = queue.shift(); name; name = queue.shift()) {
      const bet = join(dir, name, 'work', 'bet.json');
      const levers = existsSync(bet) ? (JSON.parse(readFileSync(bet, 'utf8')).levers ?? []) : [];
      const got = await measured(join(dir, name, 'final.mp4'));
      out.push({ name, facts: got, levers, ...newest.get(name) });
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, Math.min(4, cpus().length >> 2)) }, worker));
  return out.sort((a, b) => a.name.localeCompare(b.name));
}

/** The first picture and the ones after 0.4 and 1 second of every film, best film left: what numbers cannot hold. */
function firstPictures(channel, sorted) {
  const out = join(CACHE, 'first.jpg');
  const inputs = sorted.flatMap((f) => [
    '-t',
    '1.2',
    '-i',
    join(ROOT, 'channels', channel, 'episodes', f.name, 'final.mp4'),
  ]);
  const cells = sorted.map(
    (_, i) => `[${i}:v]select='eq(n,0)+eq(n,24)+eq(n,60)',scale=150:267,setsar=1,tile=1x3[c${i}]`,
  );
  const row = `${sorted.map((_, i) => `[c${i}]`).join('')}hstack=inputs=${sorted.length}`;
  const { status } = spawnSync('ffmpeg', [
    ...['-v', 'error', '-nostdin', '-y', ...inputs],
    ...['-filter_complex', [...cells, row].join(';'), '-frames:v', '1', out],
  ]);
  if (status !== 0) throw new Error('no sheet of the first pictures');
  console.log(`\nfirst pictures, best film left (look at them!): ${out}`);
}

async function main() {
  const [channel, ...flags] = process.argv.slice(2);
  if (!/^[a-z0-9-]+$/.test(channel ?? ''))
    throw new Error('usage: npm run lab -- <channel> [--watched] [--sheet]');
  const what = flags.includes('--watched') ? 'watched' : 'stayed';
  const all = (await films(channel)).filter((f) => Number.isFinite(f[what]));
  if (all.length < 8) throw new Error(`only ${all.length} measured films: too few to compare`);
  const table = rankTheories(
    all,
    all.map((f) => f[what]),
  );
  console.log(`${all.length} films, ${table.length} properties, compared with "${what}"\n`);
  console.log('  link  alone  among all  property');
  for (const t of table)
    console.log(
      `${t.r.toFixed(2).padStart(6)} ${(100 * t.alone).toFixed(1).padStart(5)}% ${(100 * t.among).toFixed(0).padStart(9)}%  ${t.name}${t.among < 0.05 ? '   <- FINDING' : t.alone < 0.05 ? '   <- hint' : ''}`,
    );
  const show = table.slice(0, 5).map((t) => t.name);
  if (flags.includes('--sheet'))
    firstPictures(
      channel,
      [...all].sort((a, b) => b[what] - a[what]),
    );
  console.log(`\n${what.padStart(7)}  ${show.join(' | ')}`);
  for (const f of [...all].sort((a, b) => b[what] - a[what]))
    console.log(
      `${String(f[what]).padStart(7)}  ${show.map((n) => f.facts[n]).join(' | ')}  ${f.name}`,
    );
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url))
  main().catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
