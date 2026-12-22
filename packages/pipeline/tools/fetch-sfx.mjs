#!/usr/bin/env node
/**
 * Fetch the episode's sound effects from Openverse, CC0 only — no API key.
 *
 * Openverse's public audio API returns direct Freesound preview MP3 URLs for
 * CC0 sounds. Each preview is trimmed/faded to the cue length, converted to
 * 48 kHz stereo, and written to episodes/<id>-<slug>/work/audio/sfx/<cue>.mp3.
 * Source/license data goes to that folder's SOURCES.md.
 *
 * Usage: node tools/fetch-sfx.mjs [episode] [--cues <cues.json>]
 *
 * `--cues` points at a JSON array of `{ cue, query, min, max, out, prefer }`
 * objects; without it the default episode-001 cue list is used.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';

const API = 'https://api.openverse.org/v1/audio/';
const args = process.argv.slice(2);
const cuesIndex = args.indexOf('--cues');
const cuesPath = cuesIndex >= 0 ? args[cuesIndex + 1] : undefined;
if (cuesIndex >= 0 && !cuesPath) {
  console.error('--cues needs a JSON file');

  process.exit(1);
}
const EPISODE =
  args.find((arg, index) => index !== cuesIndex + 1 && !arg.startsWith('--')) ?? '001';
const episodeFolder = readdirSync('episodes', { withFileTypes: true })
  .filter((e) => e.isDirectory() && (e.name === EPISODE || e.name.startsWith(`${EPISODE}-`)))
  .map((e) => e.name)[0];
if (!episodeFolder) {
  console.error(`no episode folder for ${EPISODE}`);
  process.exit(1);
}
const OUT_DIR = `episodes/${episodeFolder}/work/audio/sfx`;
const TMP = '.openverse-tmp';

const ffmpeg = existsSync('node_modules/.bin/ffmpeg.exe')
  ? 'node_modules/.bin/ffmpeg.exe'
  : 'ffmpeg';
const ffprobe = existsSync('node_modules/.bin/ffprobe.exe')
  ? 'node_modules/.bin/ffprobe.exe'
  : 'ffprobe';

const defaultCues = [
  {
    cue: 'thunder',
    query: 'thunder rumbling',
    min: 1,
    max: 25,
    out: 4.5,
    prefer: 'Thunder rumbling',
  },
  { cue: 'grunt', query: 'swing grunt', min: 0.3, max: 4, out: 0.9, prefer: 'Swing grunt' },
  {
    cue: 'choir',
    query: 'choir single chord',
    min: 2,
    max: 12,
    out: 3.5,
    prefer: 'Choir of Voices',
  },
  { cue: 'slap', query: 'slap', min: 0.2, max: 3, out: 0.5, prefer: 'Slap 3' },
  {
    cue: 'sizzle',
    query: 'sizzling frying pan',
    min: 2,
    max: 35,
    out: 3.5,
    prefer: 'Frying Pan Sizzle',
  },
  {
    cue: 'footsteps',
    query: 'footsteps wooden floor',
    min: 2,
    max: 12,
    out: 2.5,
    prefer: 'Footsteps on Wooden Floor',
  },
  {
    cue: 'flood',
    query: 'rapidly flowing water',
    min: 2,
    max: 25,
    out: 4,
    prefer: 'Rapidly Flowing Water',
  },
  { cue: 'bass-drop', query: 'bass drop', min: 0.5, max: 10, out: 1.8, prefer: 'Bass Drop Huge' },
];

const cues = cuesPath ? JSON.parse(readFileSync(cuesPath, 'utf8')) : defaultCues;

mkdirSync(OUT_DIR, { recursive: true });
mkdirSync(TMP, { recursive: true });

function durationOf(file) {
  return Number(
    execFileSync(ffprobe, [
      '-v',
      'error',
      '-show_entries',
      'format=duration',
      '-of',
      'default=noprint_wrappers=1:nokey=1',
      file,
    ])
      .toString()
      .trim(),
  );
}

function peakDb(file) {
  const result = spawnSync(
    ffmpeg,
    ['-hide_banner', '-i', file, '-af', 'volumedetect', '-f', 'null', '-'],
    {
      encoding: 'utf8',
    },
  );
  const match = /max_volume:\s*(-?[\d.]+) dB/.exec(result.stderr ?? '');
  return match ? Number(match[1]) : null;
}

/** Bring every cue to the same peak so manifest gain values mean the same thing. */
function normalizePeak(file, cue) {
  const peak = peakDb(file);
  if (peak === null || !Number.isFinite(peak)) return;
  const gain = -3 - peak;
  if (Math.abs(gain) < 0.5) return;
  const temp = join(TMP, `${cue}-norm.mp3`);
  execFileSync(ffmpeg, [
    '-hide_banner',
    '-loglevel',
    'error',
    '-y',
    '-i',
    file,
    '-af',
    `volume=${gain.toFixed(1)}dB`,
    '-ar',
    '48000',
    '-ac',
    '2',
    '-c:a',
    'libmp3lame',
    '-b:a',
    '192k',
    temp,
  ]);
  renameSync(temp, file);
}

const sources = [];

for (const { cue, query, min, max, out, prefer } of cues) {
  const params = new URLSearchParams({
    q: query,
    license: 'cc0',
    source: 'freesound',
    page_size: '20',
  });

  const response = await fetch(`${API}?${params}`, {
    headers: { 'User-Agent': 'YouTubeFactoryAssetFetch/1.0 (local video project)' },
  });

  if (!response.ok) {
    console.error(`${cue}: search failed HTTP ${response.status}`);
    process.exitCode = 1;
    continue;
  }

  const data = await response.json();
  const all = (data.results ?? []).filter((r) => r.url && Number.isFinite(r.duration));
  const inRange = all.filter((r) => {
    const seconds = r.duration / 1000;
    return seconds >= min && seconds <= max;
  });
  const pool = inRange.length > 0 ? inRange : all;
  const preferred = pool.find((r) =>
    String(r.title ?? '')
      .toLowerCase()
      .includes(prefer.toLowerCase()),
  );
  const sound = preferred ?? pool[0];

  if (!sound) {
    console.error(`${cue}: no CC0 result for "${query}"`);
    process.exitCode = 1;
    continue;
  }

  const raw = join(TMP, `${cue}.mp3`);
  const audio = await fetch(sound.url);
  if (!audio.ok) {
    console.error(`${cue}: preview download failed HTTP ${audio.status}`);
    process.exitCode = 1;
    continue;
  }
  writeFileSync(raw, Buffer.from(await audio.arrayBuffer()));

  const rawDuration = durationOf(raw);
  const take = Math.min(out, rawDuration);

  const dest = join(OUT_DIR, `${cue}.mp3`);
  execFileSync(ffmpeg, [
    '-hide_banner',
    '-loglevel',
    'error',
    '-y',
    '-i',
    raw,
    '-af',
    `silenceremove=start_periods=1:start_silence=0.05:start_threshold=-45dB,afade=t=out:st=${Math.max(
      0,
      take - 0.15,
    )}:d=0.15`,
    '-t',
    String(take),
    '-ar',
    '48000',
    '-ac',
    '2',
    '-c:a',
    'libmp3lame',
    '-b:a',
    '192k',
    dest,
  ]);

  const finalDuration = durationOf(dest);
  normalizePeak(dest, cue);
  sources.push({
    cue,
    title: sound.title,
    creator: sound.creator,
    duration: finalDuration,
    license: 'CC0 1.0',
    source: sound.foreign_landing_url ?? sound.url,
  });

  console.log(
    `${cue}: "${sound.title}" by ${sound.creator} -> ${dest} (${finalDuration.toFixed(1)}s)`,
  );
  rmSync(raw, { force: true });
}

writeFileSync(
  join(OUT_DIR, 'SOURCES.md'),
  [
    `# Episode ${EPISODE} — sound effects`,
    '',
    'All effects are CC0 (Creative Commons Zero) from Freesound, found through the Openverse',
    'public API. No attribution is required; sources are listed for provenance. Files were',
    'trimmed/faded to cue length, peak-normalized to -3 dBFS, and converted to 48 kHz stereo MP3.',
    '',
    '| Cue | Sound | Author | Length | License | Source |',
    '|---|---|---|---|---|---|',
    ...sources.map(
      (s) =>
        `| ${s.cue} | ${String(s.title).replace(/\|/g, '\\|')} | ${s.creator} | ${s.duration.toFixed(
          1,
        )} s | ${s.license} | ${s.source} |`,
    ),
    '',
  ].join('\n'),
);

rmSync(TMP, { recursive: true, force: true });
console.log(`wrote ${join(OUT_DIR, 'SOURCES.md')}`);
