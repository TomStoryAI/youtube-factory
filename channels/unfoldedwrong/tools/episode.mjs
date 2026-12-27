#!/usr/bin/env node
/**
 * Writes the working folder of a film without a voice from content/films.json: script, plan, sounds, music, upload texts.
 * Works for every channel with the silent film format; run it in the channel folder:
 *
 *   node ../unfoldedwrong/tools/episode.mjs 001
 *
 * Then: npm run episode:timeline -- 001 && npm run episode:build -- 001
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { music, RATE, SOUNDS } from './audio/foley.mjs';

const id = process.argv[2];
const channel = JSON.parse(readFileSync('channel.json', 'utf8'));
const { fps } = JSON.parse(readFileSync('animation.json', 'utf8'));
const film = JSON.parse(readFileSync('content/films.json', 'utf8')).films.find((f) => f.id === id);
if (!film) throw new Error(`content/films.json has no film ${id}`);

const folder = `episodes/${id}-${film.slug}`;
const work = `${folder}/work`;
const audio = `${work}/audio`;
for (const d of [`${audio}/sfx`, `${audio}/music`, `${work}/shots/picked`])
  mkdirSync(d, { recursive: true });

/** The loudest 100 ms of a sound; the ear judges by this, not by the highest peak. */
function loudest(samples) {
  const size = RATE / 10;
  let best = 0;
  for (let from = 0; from < samples.length; from += size / 2) {
    let sum = 0;
    for (let i = from; i < Math.min(from + size, samples.length); i++) sum += samples[i] ** 2;
    best = Math.max(best, Math.sqrt(sum / size));
  }
  return best;
}

/** Long whistling tones stand out more than noise of the same strength. */
const SOFTER = {
  creak: 0.45,
  drill: 0.45,
  slidedown: 0.5,
  slideup: 0.5,
  squeak: 0.6,
  tick: 0.7,
  tada: 0.75,
  hugegull: 0.8,
  wail: 0.7,
};

function writeSound(samples, file, level) {
  const top = samples.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
  const gain = Math.min(level / loudest(samples), 0.9 / top) * 32767;
  if (!(gain > 0 && gain < 1e9)) throw new Error(`${file}: no level`);
  const raw = `${file}.pcm`;
  writeFileSync(raw, Buffer.from(Int16Array.from(samples, (v) => v * gain).buffer));
  const input = ['-f', 's16le', '-ar', String(RATE), '-ac', '1', '-i', raw];
  execFileSync('ffmpeg', [
    '-loglevel',
    'error',
    '-y',
    ...input,
    '-af',
    'lowpass=f=12000',
    '-ac',
    '2',
    '-b:a',
    '192k',
    file,
  ]);
  rmSync(raw);
}

const { bars, beats, chords, instrument, key, seed, quiet } = film.tune;
writeSound(
  music({ seconds: film.seconds, bars, beats, chords, instrument, key, seed, quiet }),
  `${audio}/music/tune.mp3`,
  0.17,
);

// Every cue gets its own file, so that no two sounds in a film are exactly the same.
const cues = film.cues.map(([at, name, gainDb, seconds], k) => {
  const cue = `${String(k + 1).padStart(2, '0')}-${name}`;
  if (!SOUNDS[name]) throw new Error(`unknown sound ${name}`);
  writeSound(
    SOUNDS[name](seconds, Number(id) * 100 + k),
    `${audio}/sfx/${cue}.mp3`,
    0.2 * (SOFTER[name] ?? 1),
  );
  return { at, cue, gainDb };
});

const shots = film.beats.map(([start, beat, scriptLine], k) => {
  const end = film.beats[k + 1]?.[0] ?? film.seconds;
  const shot = String(k + 1).padStart(2, '0');
  const picture = `build/public/clips/${id}/f_${String(Math.round(start * fps)).padStart(4, '0')}.jpg`;
  if (existsSync(picture))
    execFileSync('ffmpeg', [
      '-loglevel',
      'error',
      '-y',
      '-i',
      picture,
      `${work}/shots/picked/${shot}.png`,
    ]);
  return {
    id: shot,
    beat,
    scriptLine,
    keywords: [],
    source: 'capture',
    motion: 'static',
    durationHint: Number((end - start).toFixed(3)),
    sfx: cues
      .filter((c) => c.at >= start && c.at < end)
      .map((c) => ({ cue: c.cue, at: `+${(c.at - start).toFixed(2)}`, gainDb: c.gainDb })),
  };
});

const json = (file, value) =>
  writeFileSync(join(work, file), `${JSON.stringify(value, null, 2)}\n`);
json('plan.json', {
  id,
  title: film.title,
  slug: film.slug,
  sourceScript: `${folder}/script.md`,
  script: `${folder}/script.md`,
  targetDuration: film.seconds,
  shots,
  audio: { music: `${audio}/music/tune.mp3`, musicGainDb: -3, sfxDir: `${audio}/sfx` },
});
json('upload.json', {
  title: film.title,
  description: film.description,
  tags: [...film.tags, channel.name],
  category: 'Comedy',
  language: 'Englisch',
  madeForKids: false,
  paidPromotion: false,
  alteredContent: true,
  visibility: film.publishAt ? 'scheduled' : 'public',
  ...(film.publishAt ? { publishAt: film.publishAt } : {}),
  channelId: channel.youtube.channelId,
  video: 'final.mp4',
});
writeFileSync(
  `${folder}/script.md`,
  `# ${film.title}\n\n**Film ${id}** · ${film.seconds} s · no voice · pictures: \`tools/blender/e${id}.py\`\n\nMade from \`content/films.json\`; change it there and run \`node ../unfoldedwrong/tools/episode.mjs ${id}\`.\n\n| From | Beat | What happens |\n|---|---|---|\n${film.beats.map(([t, b, s]) => `| ${t.toFixed(1)} s | ${b} | ${s} |`).join('\n')}\n`,
);
writeFileSync(
  `${folder}/upload.md`,
  `# ${film.title}: upload sheet\n\n## Description\n\n${film.description}\n\n## Settings\n\n| Field | Value |\n|---|---|\n| Category | Comedy |\n| Language | English |\n| Audience | Not made for kids |\n| Altered / synthetic content disclosure | Yes |\n| Visibility | ${film.publishAt ? `Scheduled ${film.publishAt}` : 'Public after all checks'} |\n`,
);
writeFileSync(
  `${audio}/sfx/SOURCES.md`,
  `# Sounds\n\nEvery sound and the music are computed by our own \`channels/unfoldedwrong/tools/audio/foley.mjs\`. No recordings, no samples, no third-party rights.\n\n${cues.map((c) => `- ${c.cue}: ${c.at.toFixed(2)} s`).join('\n')}\n`,
);
console.log(`${folder}: ${shots.length} beats, ${cues.length} sounds`);
