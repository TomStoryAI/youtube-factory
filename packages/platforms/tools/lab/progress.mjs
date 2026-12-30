#!/usr/bin/env node
/**
 * Are we getting better, and do we know why? Three answers that cannot flatter:
 *   npm run better -- renderbots
 *
 * 1. Films: do the newest five keep more people than the five before, and how often would shuffled films look like that?
 * 2. Knowledge: `forecast` in bet.json is what we expected before the release, and the
 *    blind jury (jury.mjs) speaks too. Each has to miss by less than somebody who
 *    always says "like our average film so far". Until then we are guessing.
 * 3. Measuring: how many films a property needs before a difference of ten points can be seen at all.
 * The numbers are private: only for this screen.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { dice } from './theories.mjs';

const ROOT = resolve(import.meta.dirname, '..', '..', '..', '..');
const CACHE = join(ROOT, 'packages', 'platforms', '.cache');
const STAY = join(CACHE, 'loop', 'stay.jsonl');
const JURY = join(CACHE, 'lab', 'jury.jsonl');
const mean = (list) => list.reduce((sum, v) => sum + v, 0) / list.length;
export const spread = (list) => {
  const m = mean(list);
  return Math.sqrt(list.reduce((sum, v) => sum + (v - m) ** 2, 0) / (list.length - 1));
};

/** The newest `size` films against the `size` before them. `luck`: share of shuffles with at least this gain. */
export function trend(values, size = 5, rounds = 5000) {
  if (values.length < 2 * size) return null;
  const gain = (list) => mean(list.slice(-size)) - mean(list.slice(-2 * size, -size));
  const real = gain(values);
  const random = dice(values.length * 101 + size);
  const list = values.slice(-2 * size);
  let hits = 0;
  for (let r = 0; r < rounds; r++) {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    if (gain(list) >= real - 1e-9) hits++;
  }
  return {
    before: mean(values.slice(-2 * size, -size)),
    now: mean(values.slice(-size)),
    gain: real,
    luck: (hits + 1) / (rounds + 1),
  };
}

/** Films in the order of their release, `forecast` only where it was written. */
export function knowledge(films) {
  const rows = films.flatMap((film, i) => {
    if (i < 3 || !Number.isFinite(film.forecast)) return [];
    const usual = mean(films.slice(0, i).map((f) => f.stayed));
    return [{ ours: Math.abs(film.forecast - film.stayed), dull: Math.abs(usual - film.stayed) }];
  });
  if (!rows.length) return { films: 0 };
  const ours = mean(rows.map((r) => r.ours));
  const dull = mean(rows.map((r) => r.dull));
  const verdict =
    rows.length < 8 ? 'too few' : ours < dull ? 'we know something' : 'we are guessing';
  return { films: rows.length, ours, dull, verdict };
}

/** The first word of the jury on a film without numbers, put in the place of our own forecast. */
export function juryFilms(films, lines) {
  const said = new Map();
  for (const { answers } of lines)
    for (const a of answers) if (!said.has(a.name)) said.set(a.name, a.forecast);
  return films.map((f) => ({ ...f, forecast: said.get(f.name) }));
}

/** Films needed with and without a property, to see `points` of difference in four of five cases. */
export const needed = (sd, points = 10) => Math.ceil((15.7 * sd ** 2) / points ** 2);

export function history(channel) {
  const dir = join(ROOT, 'channels', channel, 'episodes');
  const newest = new Map();
  for (const line of readFileSync(STAY, 'utf8').split('\n').filter(Boolean)) {
    const row = JSON.parse(line);
    newest.set(row.episode, row);
  }
  const read = (file) => (existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {});
  return readdirSync(dir)
    .filter((name) => newest.has(name))
    .map((name) => {
      const release = read(join(dir, name, 'work', 'release.json'));
      const { forecast } = read(join(dir, name, 'work', 'bet.json'));
      const at = Date.parse(release.publishAt ?? release.releasedAt);
      return { name, at, forecast, stayed: newest.get(name).stayed };
    })
    .filter((f) => Number.isFinite(f.stayed) && Number.isFinite(f.at))
    .sort((a, b) => a.at - b.at);
}

const told = (k) =>
  k.films
    ? `${k.verdict.toUpperCase()}. ${k.films} forecasts miss by ${k.ours.toFixed(1)} points, "like the average" by ${k.dull.toFixed(1)}. Eight are needed.`
    : 'UNKNOWN. No film with a forecast has numbers yet.';

function main() {
  const channel = process.argv[2] ?? '';
  if (!/^[a-z0-9-]+$/.test(channel)) throw new Error('usage: npm run better -- <channel>');
  const films = history(channel);
  const stayed = films.map((f) => f.stayed);
  const t = trend(stayed);
  if (t) {
    const word = t.gain > 0 && t.luck < 0.05 ? 'BETTER' : t.gain > 0 ? 'NOT PROVEN' : 'NOT BETTER';
    console.log(
      `Films:     ${word}. Newest five keep ${t.now.toFixed(1)} %, the five before ${t.before.toFixed(1)} %. Luck alone does that in ${Math.round(100 * t.luck)} of 100 cases.`,
    );
  }
  const lines = existsSync(JURY) ? readFileSync(JURY, 'utf8').split('\n').filter(Boolean) : [];
  const jury = juryFilms(
    films,
    lines.map((l) => JSON.parse(l)).filter((l) => l.channel === channel),
  );
  for (const [who, list] of [
    ['Manager:  ', films],
    ['Jury:     ', jury],
  ])
    console.log(`${who} ${told(knowledge(list))}`);
  const sd = spread(stayed);
  console.log(
    `Measuring: our films differ by ${sd.toFixed(0)} points. One property needs about ${needed(sd)} films with it and ${needed(sd)} without before ten points can be seen.`,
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
