#!/usr/bin/env node
/**
 * Working folder of a film: script, plan, sounds and upload texts come from the shared generator, the music from our own
 * tools/audio/score.mjs (film 001) or tools/audio/score<id>.mjs. Run in the channel folder: npm run episode:make -- 001
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const id = process.argv[2];
const film = JSON.parse(readFileSync('content/films.json', 'utf8')).films.find((f) => f.id === id);
if (!film) throw new Error(`content/films.json has no film ${id}`);
execFileSync(process.execPath, ['../unfoldedwrong/tools/episode.mjs', id], { stdio: 'inherit' });

const score = id === '001' ? 'score.mjs' : `score${id}.mjs`;
const { writeScore } = await import(`./audio/${score}`);
const folder = `episodes/${id}-${film.slug}`;
writeScore(`${folder}/work/audio/music/tune.mp3`);

/** The shared generator writes for English Blender films. */
const change = (file, pairs) => {
  let text = readFileSync(`${folder}/${file}`, 'utf8');
  for (const [from, to] of pairs) {
    if (!text.includes(from)) throw new Error(`${file}: "${from}" is missing`);
    text = text.replaceAll(from, to);
  }
  writeFileSync(`${folder}/${file}`, text);
};
change('script.md', [
  [`tools/blender/e${id}.py`, `tools/three/e${id}.js`],
  [`node ../unfoldedwrong/tools/episode.mjs ${id}`, `npm run episode:make -- ${id}`],
]);
change('work/plan.json', [['"musicGainDb": -3', '"musicGainDb": -2']]);
change('work/audio/sfx/SOURCES.md', [
  [
    'Every sound and the music are computed by our own `channels/unfoldedwrong/tools/audio/foley.mjs`.',
    `Every sound is computed by our own \`channels/unfoldedwrong/tools/audio/foley.mjs\`, the music by \`tools/audio/${score}\`. The melody is our own.`,
  ],
]);
