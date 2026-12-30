#!/usr/bin/env node
/**
 * The blind jury: does an opening hold strangers? Asked before the release, checked against films whose answer we know.
 *   npm run jury -- renderbots 034            the opening of 034 among all openings we have numbers for
 *   npm run jury -- renderbots --file a.mp4   any two seconds, for example drafts of an opening; several are possible
 *
 * One reel with two seconds of every film, only letters, in a new random order each time. Gemini guesses for each how many
 * percent stayed. The known films show how much its guess is worth today; only the order counts, so a line through the known
 * films turns its guess into our scale. Private results stay in .cache/lab/jury.jsonl.
 * Limit: Gemini may remember films it advised on. New films are free of that, their results are the honest test.
 */
import { spawnSync } from 'node:child_process';
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { history } from './progress.mjs';
import { WEAK } from './rules.mjs';
import { dice, spearman } from './theories.mjs';
import { hashOf } from './viral.mjs';

const ROOT = resolve(import.meta.dirname, '..', '..', '..', '..');
export const JURY = join(ROOT, 'packages', 'platforms', '.cache', 'lab', 'jury.jsonl');
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const mean = (list) => list.reduce((sum, v) => sum + v, 0) / list.length;

export function shuffle(list, seed) {
  const out = [...list];
  const random = dice(seed);
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** "A 47" for every letter, or an error: a half answer is no answer. */
export function votes(text, count) {
  const found = new Map(
    [...text.matchAll(/^\s*([A-Z])[ :]+(\d{1,2})\s*%?\s*$/gm)].map((m) => [m[1], Number(m[2])]),
  );
  const missing = [...LETTERS.slice(0, count)].filter((l) => !found.has(l));
  if (missing.length)
    throw new Error(
      `the jury gave no number for ${missing.join(', ')}. It said: ${text.trim().slice(0, 200)}`,
    );
  return found;
}

/** Now and then Gemini declines without any number. That says nothing about the films, so it is asked again. */
export function again(ask, times = 3) {
  for (let i = 1; ; i++)
    try {
      return ask();
    } catch (error) {
      if (i >= times) throw error;
    }
}

/** What the guesses are worth, and the line that turns a guess into our own scale. */
export function weigh(known, rounds = 5000) {
  const said = known.map((k) => k.said);
  const real = known.map((k) => k.stayed);
  const link = spearman(said, real);
  let hits = 0;
  for (let r = 0; r < rounds; r++) if (spearman(said, shuffle(real, r * 31 + 7)) >= link) hits++;
  const [a, b] = [mean(said), mean(real)];
  const up = said.reduce((sum, v, i) => sum + (v - a) * (real[i] - b), 0);
  const down = said.reduce((sum, v) => sum + (v - a) ** 2, 0);
  const slope = down ? up / down : 0;
  const scale = (v) => b + slope * (v - a);
  const miss = mean(known.map((k) => Math.abs(scale(k.said) - k.stayed)));
  return { link, luck: (hits + 1) / (rounds + 1), scale, miss };
}

const question = (
  count,
) => `This reel shows the first two seconds of ${count} different vertical short videos, one after the other, each marked with a letter from A to ${LETTERS[count - 1]} at the top. The order is random. They were all shown to strangers in a Shorts feed, and for each one the platform measured how many percent of the people stayed instead of swiping away. The real values lie between 15 and 80 percent.

Judge ONLY what you see and hear in these two seconds, as an impatient stranger who knows nothing about the makers. Ignore anything you may remember from other conversations.

For every letter predict the percentage that stayed. Use the whole range, avoid equal numbers. Answer with exactly ${count} lines and nothing else, in this form:
A 47
B 63`;

function reel(films, folder) {
  const list = films.map((film, i) => {
    const out = join(folder, `${LETTERS[i]}.mp4`);
    const letter = `drawtext=fontfile='C\\:/Windows/Fonts/arialbd.ttf':text='${LETTERS[i]}':fontsize=80:fontcolor=white:x=(w-tw)/2:y=10`;
    const { status, stderr } = spawnSync(
      'ffmpeg',
      [
        ...['-v', 'error', '-nostdin', '-y', '-t', '2', '-i', film.file],
        ...['-vf', `scale=540:960,fps=30,pad=540:1060:0:100:black,${letter}`],
        ...['-c:v', 'libx264', '-preset', 'veryfast', '-threads', '3', '-pix_fmt', 'yuv420p'],
        ...['-c:a', 'aac', '-ar', '48000', '-ac', '2', '-shortest', out],
      ],
      { encoding: 'utf8' },
    );
    if (status !== 0) throw new Error(`${film.name}: ${stderr}`);
    return `file '${out.replace(/\\/g, '/')}'`;
  });
  const [index, whole] = [join(folder, 'list.txt'), join(folder, 'reel.mp4')];
  writeFileSync(index, list.join('\n'));
  const join2 = [
    '-v',
    'error',
    '-y',
    '-f',
    'concat',
    '-safe',
    '0',
    '-i',
    index,
    '-c',
    'copy',
    whole,
  ];
  if (spawnSync('ffmpeg', join2).status !== 0) throw new Error('ffmpeg could not make the reel');
  return whole;
}

function main() {
  const [channel, ...rest] = process.argv.slice(2);
  if (!/^[a-z0-9-]+$/.test(channel ?? ''))
    throw new Error('usage: npm run jury -- <channel> [episode …] [--file film.mp4]');
  const dir = join(ROOT, 'channels', channel, 'episodes');
  const film = (name) => join(dir, name, 'final.mp4');
  const known = history(channel)
    .map((f) => ({ ...f, file: film(f.name) }))
    .filter((f) => existsSync(f.file));
  if (known.length < 10)
    throw new Error('fewer than ten films with numbers: nothing to check it on');
  // --save <episode>: the pipeline keeps the answer about work/opening.mp4 in the episode.
  const saving = rest.indexOf('--save');
  const saved = saving < 0 ? undefined : rest.splice(saving, 2)[1];
  if (saving >= 0 && !readdirSync(dir).includes(saved)) throw new Error('--save needs an episode');
  const at = rest.indexOf('--file');
  const extra =
    at < 0
      ? []
      : rest
          .slice(at)
          .filter((word) => word !== '--file')
          .map((file) => resolve(process.env.INIT_CWD ?? '.', file));
  const ids = at < 0 ? rest : rest.slice(0, at);
  const fresh = [
    ...ids.map((id) => readdirSync(dir).find((n) => /^\d{3}$/.test(id) && n.startsWith(`${id}-`))),
  ].map((name) => ({ name, file: name && film(name) }));
  for (const file of extra) fresh.push({ name: file, file });
  for (const f of fresh) if (!f.file || !existsSync(f.file)) throw new Error('no such film');
  const other = known.filter((k) => !fresh.some((f) => f.name === k.name));
  const all = shuffle(
    [...other.slice(-(LETTERS.length - fresh.length)), ...fresh],
    Date.now() % 1e9,
  );
  const folder = mkdtempSync(join(tmpdir(), 'jury-'));
  try {
    const ask = join(folder, 'question.txt');
    writeFileSync(ask, question(all.length));
    const script = join(ROOT, 'packages', 'platforms', 'tools', 'consultant', 'ask.mjs');
    const args = [script, ask, '--file', reel(all, folder)];
    const said = again(() => {
      const { status, stdout, stderr } = spawnSync(process.execPath, args, {
        encoding: 'utf8',
        timeout: 420_000,
      });
      if (status !== 0) throw new Error(`the jury did not answer: ${stderr.slice(0, 200)}`);
      return votes(stdout, all.length);
    });
    const rows = all.map((f, i) => ({ ...f, said: said.get(LETTERS[i]) }));
    const { link, luck, scale, miss } = weigh(rows.filter((r) => Number.isFinite(r.stayed)));
    mkdirSync(join(JURY, '..'), { recursive: true });
    const kept = rows.map(({ name, said, stayed }) => ({ name, said, stayed }));
    const answers = fresh.map((f) => {
      const vote = rows.find((r) => r.name === f.name).said;
      return { name: f.name, said: vote, forecast: Math.round(scale(vote)) };
    });
    const t = new Date().toISOString();
    appendFileSync(JURY, `${JSON.stringify({ t, channel, link, luck, rows: kept, answers })}\n`);
    console.log(
      `The jury on ${rows.length - fresh.length} films we know: link ${link.toFixed(2)}, luck does that in ${(100 * luck).toFixed(1)} of 100 cases, off by ${miss.toFixed(0)} points.`,
    );
    if (link < WEAK) console.log('TOO WEAK today: do not decide by it.');
    for (const a of answers) {
      const beaten = rows.filter((r) => Number.isFinite(r.stayed) && r.said < a.said).length;
      console.log(
        `${a.name}: about ${a.forecast} % stay, better than ${beaten} of ${other.length} openings`,
      );
      if (saved) {
        const answer = {
          at: t,
          opening: hashOf(a.name),
          beaten,
          of: other.length,
          link: Number(link.toFixed(2)),
        };
        writeFileSync(
          join(dir, saved, 'work', 'jury.json'),
          `${JSON.stringify(answer, null, 2)}\n`,
        );
      }
    }
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    main();
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}
