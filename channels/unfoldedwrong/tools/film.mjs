#!/usr/bin/env node
/**
 * Makes a drawn film of Unfolded Wrong. Texts live in content/thoughts.json, pictures in src/drawn/, sound in tools/audio/score.mjs.
 *
 *   node tools/film.mjs 005 --stills 0,1.5,4    single pictures in build/stills/005/
 *   node tools/film.mjs 005 --texts             only script, plan and upload texts
 *   node tools/film.mjs 005 --sound             texts and sound, keeps the pictures
 *   node tools/film.mjs 005                     everything; then episode:timeline and episode:build
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { writeScore } from './audio/score.mjs';
import { addVoice } from './audio/voice.mjs';

const [id, flag, times] = process.argv.slice(2);
const channel = JSON.parse(readFileSync('channel.json', 'utf8'));
const { fps } = JSON.parse(readFileSync('animation.json', 'utf8'));
const film = JSON.parse(readFileSync('content/thoughts.json', 'utf8')).films.find(
  (f) => f.id === id,
);
if (!film) throw new Error(`content/thoughts.json has no film ${id}`);
const folder = `episodes/${id}-${film.slug}`;
const work = `${folder}/work`;

async function pictures() {
  const { bundle } = await import('@remotion/bundler');
  const { openBrowser, renderFrames, renderStill, selectComposition } = await import(
    '@remotion/renderer'
  );
  const serveUrl = await bundle({ entryPoint: resolve('src/drawn/index.tsx') });
  const browser = await openBrowser('chrome');
  const composition = await selectComposition({
    serveUrl,
    id: `film${id}`,
    puppeteerInstance: browser,
  });
  if (composition.fps !== fps)
    throw new Error(`src/drawn/index.tsx: ${composition.fps} fps, not ${fps}`);
  const common = { serveUrl, composition, puppeteerInstance: browser, inputProps: {} };
  if (flag === '--stills') {
    const out = `build/stills/${id}`;
    rmSync(out, { recursive: true, force: true });
    mkdirSync(out, { recursive: true });
    const list = times.split(',').map(Number);
    const worker = async (w) => {
      for (let i = w; i < list.length; i += 4)
        await renderStill({
          ...common,
          frame: Math.round(list[i] * fps),
          scale: 0.4,
          output: resolve(out, `${String(i).padStart(2, '0')}.png`),
        });
    };
    await Promise.all([0, 1, 2, 3].map(worker));
  } else {
    const out = resolve(`build/public/clips/${id}`);
    rmSync(out, { recursive: true, force: true });
    mkdirSync(out, { recursive: true });
    await renderFrames({
      ...common,
      outputDir: out,
      imageFormat: 'jpeg',
      jpegQuality: 93,
      concurrency: 5,
      muted: true,
      onStart: () => {},
      onFrameUpdate: () => {},
    });
    for (const name of readdirSync(out)) {
      const n = /(\d+)\.jpe?g$/.exec(name)?.[1];
      if (n) renameSync(join(out, name), join(out, `f_${n.padStart(4, '0')}.jpg`));
    }
    console.log(`${readdirSync(out).length} pictures`);
  }
  await browser.close({ silent: true });
}

function texts() {
  const json = (file, value) =>
    writeFileSync(join(work, file), `${JSON.stringify(value, null, 2)}\n`);
  const music = `${work}/audio/music/score.wav`;
  json('plan.json', {
    id,
    title: film.title,
    slug: film.slug,
    sourceScript: `${folder}/script.md`,
    script: `${folder}/script.md`,
    targetDuration: film.seconds,
    shots: film.beats.map(([start, beat, scriptLine], k) => ({
      id: String(k + 1).padStart(2, '0'),
      beat,
      scriptLine,
      keywords: [],
      source: 'capture',
      motion: 'static',
      durationHint: Number(((film.beats[k + 1]?.[0] ?? film.seconds) - start).toFixed(3)),
    })),
    audio: { music, musicGainDb: 0, sfxDir: `${work}/audio/sfx` },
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
  const rows = film.beats.map(([t, b, s]) => `| ${t.toFixed(1)} s | ${b} | ${s} |`).join('\n');
  writeFileSync(
    `${folder}/script.md`,
    `# ${film.title}\n\n**Film ${id}** · ${film.seconds} s · ${film.voice ? `text on screen, voice: ${film.voice}` : 'text on screen, no voice'}\n\n**Thought:** ${film.thought}\n\n**Psychology:** ${film.psychology}\n\nMade from \`content/thoughts.json\`; change it there and run \`npm run film -- ${id} --texts\`.\n\n| From | Beat | What happens |\n|---|---|---|\n${rows}\n`,
  );
  writeFileSync(
    `${folder}/upload.md`,
    `# ${film.title}: upload sheet\n\n## Description\n\n${film.description}\n\n## Settings\n\n| Field | Value |\n|---|---|\n| Language | English |\n| Audience | Not made for kids |\n| Altered / synthetic content disclosure | Yes |\n| Visibility | ${film.publishAt ? `Scheduled ${film.publishAt}` : 'Public after all checks'} |\n`,
  );
}

if (flag === '--stills') await pictures();
else {
  for (const d of ['audio/music', 'audio/sfx', 'shots/picked'])
    mkdirSync(join(work, d), { recursive: true });
  texts();
  if (flag !== '--texts') {
    const track = `${work}/audio/music/score.wav`;
    writeScore(id, film.seconds, film.voice ? `build/${id}-score.wav` : track);
    if (film.voice) await addVoice({ id, folder, score: `build/${id}-score.wav`, out: track });
    if (flag !== '--sound') await pictures();
    film.beats.forEach(([start], k) => {
      const from = `build/public/clips/${id}/f_${String(Math.round(start * fps)).padStart(4, '0')}.jpg`;
      const to = `${work}/shots/picked/${String(k + 1).padStart(2, '0')}.png`;
      execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', from, to]);
    });
  }
}
console.log(`film ${id} done`);
process.exit(0);
