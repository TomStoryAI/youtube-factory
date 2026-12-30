#!/usr/bin/env node
/**
 * The one number we optimise, and what it promises:
 *
 *   E = stay × watched                      how much of the film one showing is worth (stay and watched as shares, watched may pass 1)
 *   log10(views) = a + b · E                the line through our own films, drawn anew every time
 *   P(22,000)  = share of the bell curve around that line above the first gate
 *   P(100,000) = P(22,000) · g              g: how many films of small channels go on from there (market, 2026-12-30)
 *   P(at least one of n) = 1 − (1 − P)^n
 *
 *   npm run formula -- renderbots --film 034                   the same for a film before its release: its bet, and look and sound
 *   npm run formula -- renderbots                              the line, how well it holds, our films
 *   npm run formula -- renderbots --stay 58 --watched 105      what a film like that may expect; with --subs 1500 on a bigger channel
 *
 * The line counts only as long as it predicts films it has not seen better than "like our average" does.
 * The numbers are private: only for this screen.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { history, spread } from './progress.mjs';
import { grade, sensesFaults, tells } from './rules.mjs';
import { spearman } from './theories.mjs';

const CACHE = resolve(import.meta.dirname, '..', '..', '.cache');
const mean = (list) => list.reduce((sum, v) => sum + v, 0) / list.length;
const root = (list) => Math.sqrt(mean(list.map((v) => v * v)));
/** Where films pile up a second time; of those past it, this share reaches 100,000 (wiki/formel.md). */
export const GATE = 22_000;
export const BAR = 100_000;
export const onwards = (subscribers) => (subscribers < 1000 ? 0.1 : 0.33);
/** Views of the first day say little about a film that is younger. */
const SETTLED = 20;

export function line(points) {
  const [x, y] = [mean(points.map((p) => p.x)), mean(points.map((p) => p.y))];
  const down = points.reduce((sum, p) => sum + (p.x - x) ** 2, 0);
  const b = down ? points.reduce((sum, p) => sum + (p.x - x) * (p.y - y), 0) / down : 0;
  return { a: y - b * x, b };
}

/** How far the line misses a film it was drawn without, and how far the average of the others does. */
export function check(points) {
  const [ours, dull] = [[], []];
  points.forEach((p, i) => {
    const others = points.filter((_, j) => j !== i);
    const { a, b } = line(others);
    ours.push(p.y - a - b * p.x);
    dull.push(p.y - mean(others.map((o) => o.y)));
  });
  return { miss: root(ours), dull: root(dull) };
}

/** Share of a bell curve above z. */
export function above(z) {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const tail =
    (Math.exp((-z * z) / 2) / Math.sqrt(2 * Math.PI)) *
    t *
    (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return z >= 0 ? tail : 1 - tail;
}

/**
 * stay and watched as shares. `blurStay`, `blurWatched`: how far those two are usually off when they are only expected;
 * a film that has its numbers has no blur.
 */
export function expect({ stay, watched, blurStay = 0, blurWatched = 0, subscribers = 0 }, model) {
  const e = stay * watched;
  const blur = Math.hypot(watched * blurStay, stay * blurWatched);
  const middle = model.a + model.b * e;
  const wide = Math.hypot(model.miss, model.b * blur);
  const gate = above((Math.log10(GATE) - middle) / wide);
  return { e, views: 10 ** middle, gate, bar: gate * onwards(subscribers) };
}

/** Films until the chance of at least one hit is `chance`. */
export const films = (p, chance = 0.5) => Math.ceil(Math.log(1 - chance) / Math.log(1 - p));

/** Two drafts differ for the jury only when their mean guesses are further apart than this (two standard errors). */
export const apart = (noise, rounds) => 2 * noise * Math.sqrt(2 / rounds);

const rows = (file) =>
  readFileSync(join(CACHE, file), 'utf8')
    .split('\n')
    .filter(Boolean)
    .map((l) => JSON.parse(l));

/** Every film with all three numbers. */
export function measured(channel) {
  const seen = new Map();
  for (const row of rows('loop/stay.jsonl')) {
    const old = seen.get(row.episode);
    seen.set(row.episode, { id: row.id, watched: row.watched ?? old?.watched });
  }
  const views = new Map();
  for (const row of rows('loop/views.jsonl')) views.set(row.id, row);
  return history(channel).flatMap(({ name, stayed }) => {
    const { id, watched } = seen.get(name);
    const last = views.get(id);
    const hours = last ? (Date.parse(last.t) - Date.parse(last.published)) / 3_600_000 : 0;
    if (!watched || !last?.views || hours < SETTLED) return [];
    return [{ name, stay: stayed / 100, watched: watched / 100, views: last.views }];
  });
}

/** Look and sound of our films, as the blind judge sees them: name → grade, the mean of the rounds that count. */
export function grades(rounds) {
  const all = new Map();
  for (const { rows } of rounds)
    if (tells(rows, 'look') && tells(rows, 'sound'))
      for (const { name } of rows) all.set(name, [...(all.get(name) ?? []), grade(rows, name)]);
  return new Map([...all].map(([name, list]) => [name, mean(list)]));
}
/**
 * What look and sound are worth in E. They move the forecast only when they predict films they have not seen better than the
 * average does; until then a bad film is stopped by the gate and a good one promises nothing extra.
 */
export function worth(points) {
  if (points.length < 8) return { counts: false, films: points.length, shift: () => 0 };
  const { b } = line(points);
  const { miss, dull } = check(points);
  const middle = mean(points.map((p) => p.x));
  const counts = b > 0 && miss < dull;
  return {
    counts,
    films: points.length,
    b,
    miss,
    dull,
    shift: (g) => (counts ? b * (g - middle) : 0),
  };
}

/** How much the jury's guess about the same opening jumps from round to round. */
function juryNoise(channel) {
  const said = new Map();
  for (const round of rows('lab/jury.jsonl').filter((r) => r.channel === channel))
    for (const { name, said: guess, stayed } of round.rows)
      if (Number.isFinite(stayed)) said.set(name, [...(said.get(name) ?? []), guess]);
  const lists = [...said.values()].filter((l) => l.length > 1);
  return lists.length ? root(lists.map(spread)) : undefined;
}

function main() {
  const [channel = '', ...flags] = process.argv.slice(2);
  if (!/^[a-z0-9-]+$/.test(channel))
    throw new Error('usage: npm run formula -- <channel> [--stay 58 --watched 105] [--subs 54]');
  const flag = (name) => {
    const at = flags.indexOf(`--${name}`);
    if (at < 0) return undefined;
    const value = Number(flags[at + 1]);
    if (!Number.isFinite(value) || value < 0) throw new Error(`--${name} needs a number`);
    return value;
  };
  const list = measured(channel);
  if (list.length < 8)
    throw new Error(`only ${list.length} films have all numbers, eight are needed`);
  const points = list.map((f) => ({ x: f.stay * f.watched, y: Math.log10(f.views) }));
  const model = { ...line(points), ...check(points) };
  const percent = (p) => `${(100 * p).toFixed(p < 0.1 ? 1 : 0)} %`;
  const link = spearman(
    points.map((p) => p.x),
    points.map((p) => p.y),
  );
  console.log(
    `log10(views) = ${model.a.toFixed(2)} + ${model.b.toFixed(2)} × E, from ${list.length} films, link ${link.toFixed(2)}`,
  );
  console.log(
    `${model.miss < model.dull ? 'HOLDS' : 'DOES NOT HOLD'}: a film it has not seen is off by factor ${(10 ** model.miss).toFixed(1)}, "like the average" by ${(10 ** model.dull).toFixed(1)}. Plus 0.1 E: views × ${(10 ** (0.1 * model.b)).toFixed(1)}.`,
  );
  const noise = juryNoise(channel);
  if (noise)
    console.log(
      `Jury: the same opening jumps by ${noise.toFixed(0)} points. Two drafts are really different from ${Math.ceil(apart(noise, 2))} points on after two rounds, ${Math.ceil(apart(noise, 4))} after four.`,
    );
  const subscribers = flag('subs') ?? 0;
  const tell = (name, r) =>
    console.log(
      `${name.slice(0, 36).padEnd(37)} E ${r.e.toFixed(2)}  about ${Math.round(r.views)} views  past 22,000: ${percent(r.gate)}  past 100,000: ${percent(r.bar)}`,
    );
  const file = join(CACHE, 'lab', 'senses.jsonl');
  const seen = grades(
    existsSync(file) ? rows('lab/senses.jsonl').filter((r) => r.channel === channel) : [],
  );
  const craft = worth(
    list.flatMap((f) => (seen.has(f.name) ? [{ x: seen.get(f.name), y: f.stay * f.watched }] : [])),
  );
  console.log(
    craft.miss
      ? `Look and sound: ${craft.counts ? 'COUNT' : 'NO WEIGHT YET'}, ${craft.films} films, off by ${craft.miss.toFixed(2)} E, "like the average" by ${craft.dull.toFixed(2)}.`
      : `Look and sound: NO WEIGHT YET, ${craft.films} films judged and measured, eight are needed.`,
  );
  const number = flag('film');
  let [stay, planned] = [flag('stay'), flag('watched')];
  let more = 0;
  if (number !== undefined) {
    const dir = resolve(import.meta.dirname, '../../../../channels', channel, 'episodes');
    const name = readdirSync(dir).find((n) => n.startsWith(`${String(number).padStart(3, '0')}-`));
    if (!name) throw new Error('no such episode');
    const read = (f) => {
      const path = join(dir, name, 'work', f);
      return existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : undefined;
    };
    const expected = read('bet.json')?.expected;
    if (!expected) throw new Error('bet.json has no expected stay and watched');
    [stay, planned] = [expected.stay, expected.watched];
    const sheet = read('senses.json');
    const bad = sensesFaults(sheet, sheet?.film);
    console.log(
      bad.length ? `LOOK AND SOUND: NOT YET. ${bad.join('; ')}` : 'LOOK AND SOUND: PASSED',
    );
    if (bad.length) console.log('The odds below count only for a film that passes.');
    if (seen.has(name)) more = craft.shift(seen.get(name));
  }
  if (stay === undefined) {
    for (const f of [...list].sort((p, q) => q.stay * q.watched - p.stay * p.watched))
      console.log(
        `${f.name.slice(0, 36).padEnd(37)} E ${(f.stay * f.watched).toFixed(2)}  real ${f.views}, line ${Math.round(10 ** (model.a + model.b * f.stay * f.watched))}`,
      );
    return;
  }
  const watched = planned ?? 100 * mean(list.map((f) => f.watched));
  const plan = {
    stay: stay / 100 + more / (watched / 100),
    watched: watched / 100,
    subscribers,
    // Nothing is known before the release: both are guesses as wide as our films differ.
    blurStay: spread(list.map((f) => f.stay)),
    blurWatched: spread(list.map((f) => f.watched)),
  };
  const now = expect(plan, model);
  tell('as expected', now);
  tell('stay + 10 points', expect({ ...plan, stay: plan.stay + 0.1 }, model));
  tell('watched + 10 points', expect({ ...plan, watched: plan.watched + 0.1 }, model));
  tell('the same with 1,000 subscribers', expect({ ...plan, subscribers: 1000 }, model));
  console.log(
    `Different films like this until an even chance of one past 100,000: ${films(now.bar)}.`,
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
