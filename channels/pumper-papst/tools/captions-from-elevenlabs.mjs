import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * Builds episodes/<id>-<slug>/work/captions.json from ElevenLabs native word
 * timings. Input: work/elevenlabs-words.json = [[text, startSec, endSec], ...]
 * in the same order as the words of spoken.md.
 */
const episodeId = process.argv[2];
if (!episodeId) {
  console.error('usage: node tools/captions-from-elevenlabs.mjs <episodeId>');
  process.exit(1);
}

const root = process.cwd();
const episodeDir = readdirSync(resolve(root, 'episodes'), { withFileTypes: true })
  .filter((e) => e.isDirectory() && (e.name === episodeId || e.name.startsWith(`${episodeId}-`)))
  .map((e) => `episodes/${e.name}`)[0];
if (!episodeDir) {
  console.error(`no episode folder for ${episodeId}`);
  process.exit(1);
}
const scriptPath = resolve(root, episodeDir, 'spoken.md');
const wordsPath = resolve(root, episodeDir, 'work', 'elevenlabs-words.json');
const outPath = resolve(root, episodeDir, 'work', 'captions.json');

if (!existsSync(scriptPath)) throw new Error(`missing ${scriptPath}`);
if (!existsSync(wordsPath)) throw new Error(`missing ${wordsPath}`);

function cleanSpokenScript(text) {
  return text
    .replace(/<!--[\s\S]*?-->/g, '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith('#'))
    .join('\n');
}

function scriptWords(text) {
  return text
    .split(/\s+/)
    .map((token) => token.replace(/^[„“"'»«]+|[„“"'»«]+$/g, '').trim())
    .filter((token) => token.length > 0);
}

function normalize(text) {
  return text.toLowerCase().replace(/[^a-z0-9äöüß]/g, '');
}

const wordsText = scriptWords(cleanSpokenScript(readFileSync(scriptPath, 'utf8')));
const raw = JSON.parse(readFileSync(wordsPath, 'utf8'));
if (!Array.isArray(raw)) throw new Error('elevenlabs-words.json must be an array');
if (wordsText.length !== raw.length) {
  throw new Error(`word count mismatch: script ${wordsText.length}, elevenlabs ${raw.length}`);
}

const words = raw.map(([heardText, start, end], i) => {
  const text = wordsText[i];
  if (normalize(heardText) !== normalize(text)) {
    console.warn(`word ${i}: script "${text}" vs heard "${heardText}" - using script text`);
  }
  return {
    text,
    startMs: Math.round(start * 1000),
    endMs: Math.round(end * 1000),
  };
});

function groupWords(input, maxWords = 4, maxDurationMs = 1200, maxGapMs = 150) {
  const pages = [];
  let current = [];
  const flush = () => {
    if (current.length === 0) return;
    pages.push({
      text: current.map((word) => word.text).join(' '),
      startMs: current[0].startMs,
      endMs: current[current.length - 1].endMs,
      tokens: current,
    });
    current = [];
  };
  for (const word of input) {
    if (current.length > 0) {
      const previous = current[current.length - 1];
      const gap = word.startMs - previous.endMs;
      const duration = word.endMs - current[0].startMs;
      if (current.length >= maxWords || gap > maxGapMs || duration > maxDurationMs) {
        flush();
      }
    }
    current.push(word);
  }
  flush();
  return pages;
}

const pages = groupWords(words);
writeFileSync(outPath, JSON.stringify(pages, null, 2));
console.log(
  `wrote ${outPath.replace(`${root}/`, '').replace(/\\/g, '/')}: ${words.length} words, ${pages.length} pages`,
);
