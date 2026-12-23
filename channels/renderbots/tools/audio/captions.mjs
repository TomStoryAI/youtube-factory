#!/usr/bin/env node
// Captions from the word times ElevenLabs reports, moved onto the normalised
// voice: normalising trims pauses, so both files are matched pause by pause.
// Usage: node tools/audio/captions.mjs <episode folder>   (needs work/words.txt)
// words.txt: one word per line, "text start end", times in seconds.
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/** Moves a time from the raw voice to the normalised one. */
export function mapper(raw, clean) {
  if (raw.length !== clean.length) {
    throw new Error(`pauses differ: ${raw.length} in the raw voice, ${clean.length} after`);
  }
  const from = [0, ...raw];
  const to = [0, ...clean];
  return (time) => {
    let i = from.findIndex((edge) => edge > time) - 1;
    if (i < 0) i = from.length - 2;
    const share = (time - from[i]) / (from[i + 1] - from[i]);
    return to[i] + share * (to[i + 1] - to[i]);
  };
}

/** Pages end with a sentence and hold at most four words. */
export function pages(words, max = 4) {
  const out = [];
  let page = [];
  for (const word of words) {
    page.push(word);
    if (page.length === max || /[.?!:,]$/.test(word.text)) {
      out.push(page);
      page = [];
    }
  }
  if (page.length > 0) out.push(page);
  return out.map((tokens, i) => {
    const next = out[i + 1]?.[0].startMs ?? Number.POSITIVE_INFINITY;
    const endMs = Math.min(tokens.at(-1).endMs + 180, next);
    return { text: tokens.map((t) => t.text).join(' '), startMs: tokens[0].startMs, endMs, tokens };
  });
}

/** Largest difference in length between the same stretch of speech in both files, in seconds. */
export function speechDrift(raw, clean) {
  if (raw.length !== clean.length || raw.length < 2) return Number.POSITIVE_INFINITY;
  let worst = 0;
  // Edges alternate: pause start, pause end. Speech runs from an end to the next start.
  for (let i = 1; i + 1 < raw.length; i += 2) {
    worst = Math.max(worst, Math.abs(raw[i + 1] - raw[i] - (clean[i + 1] - clean[i])));
  }
  return worst;
}

/** The pair of pause lists whose speech stretches agree best; fails when none agree. */
export function matchPauses(raws, cleans, limit = 0.08) {
  let best = { drift: Number.POSITIVE_INFINITY };
  for (const raw of raws) {
    for (const clean of cleans) {
      const drift = speechDrift(raw, clean);
      if (drift < best.drift || (drift <= limit && raw.length > best.raw.length)) {
        best = { drift, raw, clean };
      }
    }
  }
  if (best.drift > limit) throw new Error(`pauses do not match (best drift ${best.drift} s)`);
  return best;
}

function pauses(file, noise, length) {
  const filter = `silencedetect=noise=${noise}dB:d=${length}`;
  const args = ['-hide_banner', '-i', file, '-af', filter, '-f', 'null', '-'];
  const { stderr } = spawnSync('ffmpeg', args);
  return [...String(stderr).matchAll(/silence_(?:start|end): ([\d.]+)/g)].map((m) => Number(m[1]));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const work = join(resolve(process.argv[2]), 'work');
  const vo = join(work, 'audio', 'vo');
  const lists = (file) =>
    [-34, -38, -42].flatMap((noise) =>
      [0.12, 0.16, 0.2, 0.26].map((length) => pauses(join(vo, file), noise, length)),
    );
  const { raw, clean, drift } = matchPauses(lists('raw.mp3'), lists('vo.mp3'));
  console.log(`matched ${raw.length / 2} pauses, largest drift ${Math.round(drift * 1000)} ms`);
  const move = mapper(raw, clean);
  const words = readFileSync(join(work, 'words.txt'), 'utf8')
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line) => {
      const [text, start, end] = line.split(' ');
      const ms = (time) => Math.round(move(Number(time)) * 1000);
      return { text, startMs: ms(start), endMs: ms(end) };
    });
  const result = pages(words);
  writeFileSync(join(work, 'captions.json'), `${JSON.stringify(result, null, 2)}\n`);
  console.log(result.map((p) => `${(p.startMs / 1000).toFixed(2)} ${p.text}`).join('\n'));
}
