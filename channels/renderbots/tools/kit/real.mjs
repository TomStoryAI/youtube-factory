/** Real recordings instead of computed tones: an orchestra, a dog, roars, cats. All CC0, see samples.json and fetch-samples.mjs. */
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { RATE } from '../race/sound.mjs';

const DIR = join('.cache', 'sounds', 'kit');
const files = () => {
  if (!existsSync(DIR)) throw new Error('no recordings: node tools/kit/fetch-samples.mjs');
  return readdirSync(DIR);
};
/** Are the recordings on this computer? They are not in the repository. */
export const recorded = () => existsSync(join(DIR, 'trex.mp3'));
const kept = new Map();
/** [left, right] at 48 kHz. low, high: what is cut off below and above, in Hz. */
export function sample(name, { low = 25, high = 16000 } = {}) {
  const key = `${name} ${low} ${high}`;
  if (kept.has(key)) return kept.get(key);
  const file = files().find((x) => x.replace(/\.(wav|mp3)$/, '') === name);
  if (!file) throw new Error(`no recording ${name}`);
  const { status, stdout, stderr } = spawnSync(
    'ffmpeg',
    // biome-ignore format: a command line reads best in one piece
    ['-v', 'error', '-i', join(DIR, file), '-af', `highpass=f=${low},lowpass=f=${high}`, '-ac', '2', '-ar', String(RATE), '-f', 'f32le', '-'],
    { maxBuffer: 1 << 28 },
  );
  if (status !== 0) throw new Error(String(stderr));
  const all = new Float32Array(
    stdout.buffer.slice(stdout.byteOffset, stdout.byteOffset + stdout.length),
  );
  const pair = [0, 1].map((s) =>
    Float32Array.from({ length: all.length / 2 }, (_, i) => all[2 * i + s]),
  );
  kept.set(key, pair);
  return pair;
}

/** Between the stored points with a windowed sinc: a slowed roar keeps its body and gets no hiss. */
function read(x, at) {
  const whole = Math.floor(at);
  if (at === whole) return x[whole] ?? 0;
  let sum = 0;
  for (let k = whole - 7; k <= whole + 8; k++) {
    const d = at - k;
    const wide = 0.5 + 0.5 * Math.cos((Math.PI * d) / 8.5);
    sum += ((x[k] ?? 0) * wide * Math.sin(Math.PI * d)) / (Math.PI * d);
  }
  return sum;
}
const strong = (pair, from, long) => {
  let [sum, n] = [0, 0];
  for (const x of pair)
    for (let i = from; i < Math.min(x.length, from + long); i++, n++) sum += x[i] ** 2;
  return Math.sqrt(sum / Math.max(1, n)) || 1;
};

/** A piece of a recording from..to in seconds, all pieces equally strong. speed below 1: bigger and deeper. */
export function cut(name, from, to, { speed = 1, soft = [0.012, 0.09], low, high } = {}) {
  const pair = sample(name, { low, high });
  const start = from * RATE;
  const n = Math.round(((to - from) * RATE) / speed);
  const level = 0.16 / strong(pair, Math.round(start), Math.round((to - from) * RATE));
  const [rise, fall] = soft.map((s) => s * RATE);
  return pair.map((x) =>
    Float32Array.from(
      { length: n },
      (_, i) =>
        read(x, start + i * speed) * level * Math.min(1, i / rise) * Math.min(1, (n - i) / fall),
    ),
  );
}

const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
/** What the files of an instrument begin with. Measured: only the harp counts its octaves as we do, the others lie one higher. */
const PLAYERS = {
  bass: ['BKCtbss_Pizz_', 12],
  viola: ['ViolaEns_pizz_', 12],
  violin: ['VlnEns_Pizz_', 12],
  shiver: ['VlnEns_Trem_', 12],
  growling: ['trem_', 12],
  harp: ['KSHarp_', 0],
  marimba: ['Marimba_hit_Outrigger_', 12],
  tuba: ['Tuba3_stac_', 12],
  slide: ['Trombone_Fall_', 12],
  bassoon: ['PSBassoon_', 12],
  clarinet: ['DCClar_stac_', 12],
};
const scores = new Map();
/** One note of a real instrument, as [left, right]. The nearest recorded note is bent to the wanted one. */
export function play(player, m, long = 1.2, { soft = 0.004, fall = 0.12, high } = {}) {
  const key = `${player} ${m} ${long} ${soft} ${fall} ${high}`;
  if (scores.has(key)) return scores.get(key);
  const [head, up] = PLAYERS[player];
  const near = files()
    .filter((f) => f.startsWith(head))
    .map((f) => {
      const [, tone, octave] = /^([A-G]#?)(\d)/.exec(f.slice(head.length));
      return { f: f.slice(0, -4), at: NAMES.indexOf(tone) + 12 * (Number(octave) + 1) + up };
    })
    .sort((a, b) => Math.abs(a.at - m) - Math.abs(b.at - m))[0];
  if (Math.abs(near.at - m) > 7) throw new Error(`${player} has no note near ${m}`);
  const pair = sample(near.f, { high });
  const peak = pair.reduce((most, x) => x.reduce((a, v) => Math.max(a, Math.abs(v)), most), 0);
  // The note begins where one hears it: a late one would drag behind the picture.
  const on = Math.max(0, pair[0].findIndex((v) => Math.abs(v) > peak * 0.12) - 0.006 * RATE);
  const speed = 2 ** ((m - near.at) / 12);
  const n = Math.min(Math.round(long * RATE), Math.floor((pair[0].length - on) / speed));
  const level = 0.2 / strong(pair, Math.round(on), Math.round(0.35 * RATE));
  const made = pair.map((x) =>
    Float32Array.from(
      { length: n },
      (_, i) =>
        read(x, on + i * speed) *
        level *
        Math.min(1, i / (soft * RATE)) *
        Math.min(1, (n - i) / (fall * RATE)),
    ),
  );
  scores.set(key, made);
  return made;
}
/**
 * One wooden thing falls against the next, like our dominoes: a dry knock, a warm bar under it, and for the big ones the floor.
 * m: note; big: 0 a chip of wood, 1 a door.
 */
export function knock(m, big = 0.3) {
  const n = Math.round((0.35 + 0.5 * big) * RATE);
  const out = [new Float32Array(n), new Float32Array(n)];
  const add = (pair, gain) =>
    pair.forEach((x, s) => {
      for (let i = 0; i < Math.min(n, x.length); i++) out[s][i] += x[i] * gain;
    });
  add(
    cut('wood_click_mp', 0.02, 0.3, {
      speed: 0.95 - 0.5 * big,
      high: 5000 - 2600 * big,
      soft: [0.002, 0.18],
    }),
    0.5,
  );
  add(play('marimba', m, n / RATE, { fall: 0.2 }), 0.42);
  if (big > 0.35)
    add(
      cut('bdrum_muted_mf_1', 0.09, 0.7, { speed: 1.3 - 0.5 * big, high: 900, soft: [0.003, 0.3] }),
      0.75 * (big - 0.2),
    );
  return out;
}
/** Many of them, each against the next: starts slowly, runs, and ends in the biggest one. */
export function tumble(
  put,
  notes,
  from,
  to,
  { gain = 0.4, pan = [-0.4, 0.4], big = [0.1, 0.5], hurry = 0.7, wet = 0.2 } = {},
) {
  notes.forEach((m, i) => {
    const k = notes.length > 1 ? i / (notes.length - 1) : 1;
    put(
      knock(m, big[0] + (big[1] - big[0]) * k),
      from + (to - from) * k ** hurry,
      gain * (0.65 + 0.35 * k),
      pan[0] + (pan[1] - pan[0]) * k,
      wet,
    );
  });
}
/** Her answer to everything: one small triangle, damped, no shrill top. */
export const ting = (speed = 0.62) =>
  cut('triangle3_hit_mp_2', 0.08, 1.7, { speed, soft: [0.001, 0.7], high: 5200 });
export const thump = (name = 'bdrum_muted_mf_1', { from = 0.09, long = 0.9, speed = 1 } = {}) =>
  cut(name, from, from + long, { speed, soft: [0.003, 0.4], high: 2500 });
/** A swell of a held tremolo or a drum roll: from quiet to loud. */
export const swell = (pair, power = 1.8) =>
  pair.map((x) => x.map((v, i) => v * (i / x.length) ** power));

const within = (m, low, high) => {
  while (m > high) m -= 12;
  while (m < low) m += 12;
  return m;
};
/** The names of the computed voices, played by people. What was too high to be pleasant is an octave lower here. */
export const PLAYED = {
  marimba: (m, s = 0.9) =>
    m < 44
      ? play('bass', within(m, 28, 46), s, { fall: s / 2 })
      : play('marimba', within(m, 44, 79), s, { fall: s / 2 }),
  harp: (m, s = 1.3) => play('harp', within(m, 38, 82), s, { fall: s / 2, high: 6000 }),
  box: (m, s = 1.5) => play('harp', within(m, 60, 79), s, { fall: s / 2, high: 4500 }),
  glass: (m, s = 2.4) => play('harp', within(m, 60, 81), s, { fall: s / 2, high: 4500 }),
  flute: (m, s = 0.42) => play('clarinet', within(m, 60, 77), s, { fall: 0.08, high: 4500 }),
  piano: (m, s = 1.1) => play('harp', within(m, 38, 76), s, { fall: s / 2, high: 4500 }),
  tiptoe: (m, s = 0.35) =>
    m < 50
      ? play('bass', within(m, 28, 49), Math.max(s, 0.4))
      : play('viola', within(m, 50, 72), Math.max(s, 0.3), { high: 6000 }),
  low: (m, s = 0.3) => play('tuba', within(m, 38, 54), s, { fall: 0.08 }),
};
/** Strings far behind everything. They come and go slowly. */
export function strings(notes, seconds) {
  const n = Math.round(seconds * RATE);
  const out = [new Float32Array(n), new Float32Array(n)];
  notes.forEach((m, k) => {
    const pair = play('shiver', within(m, 62, 76), seconds, {
      soft: Math.min(0.5, seconds / 3),
      fall: Math.min(0.6, seconds / 3),
      high: 2200,
    });
    pair.forEach((x, side) => {
      for (let i = 0; i < x.length; i++) out[side][i] += x[i] * (k % 2 === side ? 1 : 0.5);
    });
  });
  return out;
}
