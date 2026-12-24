// Freesound-direct SFX fetch for episode 012 (CC0 only).
// Openverse returned HTTP 429 for every query, so this follows the wiki fallback:
// search freesound.org (CC0 filter) or a direct sound-page `url` -> sound page ->
// -hq.mp3 preview -> trim/fade/convert/normalize (same recipe as tools/fetch-sfx.mjs)
// -> work/audio/sfx/<cue>.mp3. Merges SOURCES.md rows; skips existing cues unless --force.
// usage (cwd = channels/pumper-papst): node <this> <cues.json> [--force]
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const epDir = resolve(here, '../..');
const OUT_DIR = join(epDir, 'work/audio/sfx');
const TMP = join(here, '_fs-tmp');
const SOURCES = join(OUT_DIR, 'SOURCES.md');
const argv = process.argv.slice(2);
const force = argv.includes('--force');
const cuesArg = argv.find((a) => a.endsWith('.json'));
if (!cuesArg) throw new Error('usage: fetch-freesound.mjs <cues.json> [--force]');
const cues = JSON.parse(readFileSync(resolve(cuesArg), 'utf8'));
mkdirSync(OUT_DIR, { recursive: true });
mkdirSync(TMP, { recursive: true });

const UA = { 'User-Agent': 'Mozilla/5.0 (YouTubeFactory local video project)' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function get(url) {
  const res = await fetch(url, { headers: UA });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.text();
}
function durationOf(file) {
  return Number(
    execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', file])
      .toString()
      .trim(),
  );
}
function peakDb(file) {
  const result = spawnSync('ffmpeg', ['-hide_banner', '-i', file, '-af', 'volumedetect', '-f', 'null', '-'], { encoding: 'utf8' });
  const match = /max_volume:\s*(-?[\d.]+) dB/.exec(result.stderr ?? '');
  return match ? Number(match[1]) : null;
}
function normalizePeak(file, cue) {
  const peak = peakDb(file);
  if (peak === null || !Number.isFinite(peak)) return;
  const gain = -3 - peak;
  if (Math.abs(gain) < 0.5) return;
  const temp = join(TMP, `${cue}-norm.mp3`);
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', file, '-af', `volume=${gain.toFixed(1)}dB`, '-ar', '48000', '-ac', '2', '-c:a', 'libmp3lame', '-b:a', '192k', temp]);
  renameSync(temp, file);
}
async function searchCandidates(query) {
  const url = `https://freesound.org/search/?q=${encodeURIComponent(query)}&f=${encodeURIComponent('license:"Creative Commons 0"')}`;
  const html = await get(url);
  const links = [...html.matchAll(/href="(\/people\/[^/"]+\/sounds\/(\d+)\/)"/g)].map((m) => m[1]);
  return [...new Set(links)];
}
function parsePage(html) {
  const titleM = /<title>Freesound - (.*?) by (.*?)<\/title>/.exec(html);
  const hq = /https:\/\/cdn\.freesound\.org\/previews\/[^"\s]+?-hq\.mp3/.exec(html)?.[0] ?? null;
  const dur = /duration="([\d.]+)"/.exec(html)?.[1];
  const cc0 = /Creative Commons 0|creative commons zero|\bCC0\b/i.test(html);
  return { title: titleM?.[1] ?? '', author: titleM?.[2] ?? '', hq, dur: dur ? Number(dur) : null, cc0 };
}

// existing SOURCES rows, keyed by cue
const rows = new Map();
if (existsSync(SOURCES)) {
  for (const line of readFileSync(SOURCES, 'utf8').split(/\r?\n/)) {
    if (!line.startsWith('| ')) continue;
    const cells = line.split('|').slice(1, -1).map((c) => c.trim());
    if (cells.length < 6 || cells[0] === 'Cue' || /^[-:]+$/.test(cells[0])) continue;
    rows.set(cells[0], line);
  }
}

const failed = [];
for (const cueDef of cues) {
  const { cue, query, min, max, out } = cueDef;
  const dest = join(OUT_DIR, `${cue}.mp3`);
  if (!force && existsSync(dest)) {
    console.log(`${cue}: exists, skipped`);
    continue;
  }
  try {
    const cands = cueDef.url
      ? [new URL(cueDef.url).pathname]
      : (await searchCandidates(query)).slice(0, 6);
    if (cands.length === 0) throw new Error('no CC0 search results');
    let chosen = null;
    for (const path of cands) {
      const pageUrl = `https://freesound.org${path}`;
      const html = await get(pageUrl);
      const info = parsePage(html);
      await sleep(350);
      if (!info.hq || !info.cc0 || info.dur === null) continue;
      const inRange = info.dur >= Math.max(0.2, min * 0.6) && info.dur <= max * 1.6;
      if (inRange || !chosen) chosen = { ...info, pageUrl, weak: !inRange };
      if (inRange) break;
    }
    if (!chosen) throw new Error('no usable CC0 candidate');
    const audioRes = await fetch(chosen.hq, { headers: UA });
    if (!audioRes.ok) throw new Error(`preview HTTP ${audioRes.status}`);
    const raw = join(TMP, `${cue}.mp3`);
    writeFileSync(raw, Buffer.from(await audioRes.arrayBuffer()));
    const rawDur = durationOf(raw);
    const take = Math.min(out, rawDur);
    execFileSync('ffmpeg', [
      '-hide_banner', '-loglevel', 'error', '-y', '-i', raw,
      '-af', `silenceremove=start_periods=1:start_silence=0.05:start_threshold=-45dB,afade=t=out:st=${Math.max(0, take - 0.15)}:d=0.15`,
      '-t', String(take), '-ar', '48000', '-ac', '2', '-c:a', 'libmp3lame', '-b:a', '192k', dest,
    ]);
    const finalDur = durationOf(dest);
    normalizePeak(dest, cue);
    rmSync(raw, { force: true });
    rows.set(cue, `| ${cue} | ${String(chosen.title).replace(/\|/g, '\\|')} | ${chosen.author} | ${finalDur.toFixed(1)} s | CC0 1.0 | ${chosen.pageUrl} |`);
    console.log(`${cue}: "${chosen.title}" by ${chosen.author} (${chosen.dur}s raw) -> ${dest} (${finalDur.toFixed(1)}s)${chosen.weak ? ' [loose range]' : ''}`);
    await sleep(500);
  } catch (error) {
    failed.push(`${cue}: ${error.message}`);
    console.error(`${cue}: FAILED ${error.message}`);
    await sleep(800);
  }
}

writeFileSync(
  SOURCES,
  [
    '# Episode 012 — sound effects',
    '',
    'All effects are CC0 (Creative Commons Zero) from Freesound, fetched directly from the',
    'freesound.org preview pages (Openverse returned HTTP 429). No attribution is required;',
    'sources are listed for provenance. Files were trimmed/faded to cue length,',
    'peak-normalized to -3 dBFS, and converted to 48 kHz stereo MP3.',
    '',
    '| Cue | Sound | Author | Length | License | Source |',
    '|---|---|---|---|---|---|',
    ...[...rows.values()],
    '',
    'Hinweis: `bass-drop` ist der Signatur-Cue am Ende (aus der bestehenden Bibliothek, nicht neu);',
    'die übrigen Standarddateien im Ordner (thunder, grunt, choir, …) sind Scaffold-Kopien der',
    'Bibliothek und werden in Predigt 012 nicht eingesetzt.',
    '',
  ].join('\n'),
);
rmSync(TMP, { recursive: true, force: true });
console.log(`SOURCES rows: ${rows.size}, failed: ${failed.length}`);
if (failed.length) process.exitCode = 1;
