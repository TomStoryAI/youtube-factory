#!/usr/bin/env node
/**
 * How many people stayed and how many swiped away, read from YouTube Studio in the channel's signed-in Chrome.
 * The API brings this number days later, Studio within hours. Only reads, changes nothing.
 *
 *   npm run stay -- renderbots              every released film
 *   npm run stay -- renderbots 029 030      only these films
 *
 * Each reading is kept in packages/platforms/.cache/loop/stay.jsonl (private), and `npm run loop` shows the newest one.
 */
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..');
export const STAY = join(ROOT, 'packages', 'platforms', '.cache', 'loop', 'stay.jsonl');

const number = (text) => (text === undefined ? null : Number(text.replace(',', '.')));

/** Reads the engagement page of one film; null for everything Studio does not know yet. */
export function parseStay(page) {
  const text = page.replace(/\s*\n\s*/g, ' | ');
  const find = (pattern) => text.match(pattern)?.[1];
  const stayed = number(
    find(/([\d.,]+)\s*%\s*\| (?:Bis zum Ende angesehen|Stayed to watch|Viewed)/),
  );
  const engaged = number(find(/Engaged Views \| ([\d.,]+)/i)?.replace(/[.,]/g, ''));
  return {
    stayed,
    engaged,
    /** How many people YouTube has tried the film on, roughly: a small number with a good rate means it is still being tried. */
    shown: stayed && engaged !== null ? Math.round((100 * engaged) / stayed) : null,
    watched: number(
      find(
        /([\d.,]+)\s*%\s*\| (?:Durchschnittliche Wiedergabedauer in Prozent|Average percentage)/,
      ),
    ),
  };
}

/** The films of a channel that are public by now, without the ones that are gone. */
export function released(channelRoot, wanted = [], now = Date.now()) {
  const dir = join(channelRoot, 'episodes');
  return readdirSync(dir)
    .filter((name) => !wanted.length || wanted.includes(name.slice(0, 3)))
    .flatMap((name) => {
      const file = join(dir, name, 'work', 'release.json');
      if (!existsSync(file)) return [];
      const { videoId, publishAt, gone } = JSON.parse(readFileSync(file, 'utf8'));
      if (!videoId || gone || (publishAt && Date.parse(publishAt) > now)) return [];
      return [{ name, videoId }];
    });
}

async function main() {
  const [channel, ...wanted] = process.argv.slice(2);
  if (!/^[a-z0-9-]+$/.test(channel ?? ''))
    throw new Error('usage: npm run stay -- <channel> [episode …]');
  const root = join(ROOT, 'channels', channel);
  const { cdpHttp, launchChrome } = await import('../channel/browser.mjs');
  const port = 9233;
  if (channel !== 'renderbots') throw new Error('only renderbots is signed in to Studio here');
  await launchChrome({ port, profileDir: join(ROOT, '.chrome-profiles', channel) });
  const { chromium } = await import('playwright-core');
  const context = (await chromium.connectOverCDP(cdpHttp(port))).contexts()[0];
  const films = released(root, wanted);
  const rows = [];
  const queue = [...films];
  const worker = async () => {
    for (let film = queue.shift(); film; film = queue.shift()) {
      const page = await context.newPage();
      try {
        await page.goto(
          `https://studio.youtube.com/video/${film.videoId}/analytics/hub_engagement`,
          { timeout: 30_000, waitUntil: 'domcontentloaded' },
        );
        await page
          .waitForFunction(
            // biome-ignore lint/performance/useDomNodeTextContent: only the visible text has line breaks
            () => /Weggewischt|Swiped away/.test(document.body.innerText),
            undefined,
            {
              timeout: 16_000,
            },
          )
          .catch(() => {});
        // biome-ignore lint/performance/useDomNodeTextContent: only the visible text has line breaks
        const got = parseStay(await page.evaluate(() => document.body.innerText));
        rows.push({ t: new Date().toISOString(), id: film.videoId, episode: film.name, ...got });
      } catch (error) {
        console.error(`${film.name}: ${String(error).split('\n')[0]}`);
        process.exitCode = 1;
      } finally {
        await page.close();
      }
    }
  };
  await Promise.all(Array.from({ length: 5 }, worker));
  rows.sort((a, b) => (b.stayed ?? -1) - (a.stayed ?? -1));
  const known = rows.filter((r) => r.stayed !== null);
  if (known.length) {
    mkdirSync(dirname(STAY), { recursive: true });
    appendFileSync(STAY, known.map((r) => `${JSON.stringify(r)}\n`).join(''));
  }
  console.log(' stayed    shown  engaged  watched  film');
  for (const r of rows)
    console.log(
      `${`${r.stayed ?? '-'}%`.padStart(7)} ${String(r.shown ?? '-').padStart(8)} ${String(r.engaged ?? '-').padStart(8)} ${`${r.watched ?? '-'}%`.padStart(8)}  ${r.episode}`,
    );
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url))
  main().then(
    // The shared Chrome stays open; only this program ends.
    () => process.exit(),
    (error) => {
      console.error(error.message);
      process.exit(1);
    },
  );
