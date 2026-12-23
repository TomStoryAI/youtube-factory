#!/usr/bin/env node
// Trend check: what gets views right now inside a channel's fixed subject.
// Reads public YouTube pages, needs no login and writes nothing to YouTube.
//
// Usage (repo root):  npm run trends -- <channel-slug> [--days 30] [--top 20]
// Searches come from channels/<slug>/content/trends.json.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const ROOT = resolve(import.meta.dirname, '../../..');
const DAY_MS = 86_400_000;
const TIME_LIMIT_MS = 50_000;
const HEADERS = {
  'Accept-Language': 'en-US',
  'User-Agent': 'Mozilla/5.0',
  Cookie: 'SOCS=CAI',
};
/** YouTube's own search filters: this month; Shorts of this month. */
const FILTERS = ['CAMSAggE', 'EgQIBBAJ'];

export function loadTrendConfig(slug, root = ROOT) {
  if (!/^[a-z0-9-]+$/.test(slug ?? '')) throw new Error('usage: npm run trends -- <channel-slug>');
  const file = join(root, 'channels', slug, 'content', 'trends.json');
  const config = JSON.parse(readFileSync(file, 'utf8'));
  if (!config.subject || !Array.isArray(config.queries) || config.queries.length === 0) {
    throw new Error(`${file} needs "subject" and "queries"`);
  }
  return config;
}

/** Video ids of a search result page, in page order. */
export function idsFromSearch(html) {
  const ids = [...html.matchAll(/"(?:videoId|entityId)":"(?:shorts-shelf-item-)?([\w-]{11})"/g)];
  return [...new Set(ids.map((match) => match[1]))];
}

/** Facts of one watch page, or null when YouTube did not send them. */
export function factsFromWatch(html, id) {
  const field = (name) => new RegExp(`"${name}":"((?:[^"\\\\]|\\\\.)*)"`).exec(html)?.[1];
  const details = html.slice(Math.max(0, html.indexOf('"videoDetails"')));
  const title = /"title":("(?:[^"\\]|\\.)*")/.exec(details)?.[1];
  const views = field('viewCount');
  const published = field('publishDate');
  if (views === undefined || !published || !title) return null;
  const channel = /"ownerChannelName":("(?:[^"\\]|\\.)*")/.exec(html)?.[1];
  return {
    id,
    title: JSON.parse(title),
    channel: channel ? JSON.parse(channel) : '',
    views: Number(views),
    seconds: Number(field('lengthSeconds') ?? 0),
    published: published.slice(0, 10),
  };
}

/** Recent videos, fastest first. Views per day keep old and new ones comparable. */
export function rank(videos, { days, now = Date.now() }) {
  return videos
    .map((video) => {
      const age = Math.max(1, (now - Date.parse(video.published)) / DAY_MS);
      return { ...video, age: Math.round(age), perDay: Math.round(video.views / age) };
    })
    .filter((video) => video.age <= days)
    .sort((a, b) => b.perDay - a.perDay);
}

async function page(url) {
  const response = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(15_000) });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.text();
}

async function pool(items, size, work) {
  let next = 0;
  const worker = async () => {
    while (next < items.length) await work(items[next++]);
  };
  await Promise.all(Array.from({ length: size }, worker));
}

export async function scan(config, { days = 30, getPage = page, now = Date.now() } = {}) {
  const started = Date.now();
  const byQuery = new Map();
  const problems = [];
  const searches = config.queries.flatMap((query) => FILTERS.map((filter) => ({ query, filter })));
  await pool(searches, 6, async ({ query, filter }) => {
    const params = new URLSearchParams({ search_query: query, sp: filter, hl: 'en', gl: 'US' });
    try {
      const ids = idsFromSearch(await getPage(`https://www.youtube.com/results?${params}`));
      if (ids.length === 0) problems.push(`no results: ${query}`);
      for (const id of ids.slice(0, 25)) if (!byQuery.has(id)) byQuery.set(id, query);
    } catch (error) {
      problems.push(`search "${query}": ${error.message}`);
    }
  });
  const videos = [];
  let unread = 0;
  await pool([...byQuery], 8, async ([id, query]) => {
    if (Date.now() - started > TIME_LIMIT_MS) {
      unread++;
      return;
    }
    try {
      const facts = factsFromWatch(
        await getPage(`https://www.youtube.com/watch?v=${id}&hl=en`),
        id,
      );
      if (facts) videos.push({ ...facts, query });
      else unread++;
    } catch {
      unread++;
    }
  });
  const ranked = rank(videos, { days, now });
  return {
    subject: config.subject,
    checkedAt: new Date(now).toISOString(),
    days,
    found: byQuery.size,
    unread,
    problems,
    shorts: ranked.filter((video) => video.seconds > 0 && video.seconds <= 180),
    long: ranked.filter((video) => video.seconds > 180),
  };
}

function print(title, videos, top) {
  console.log(`\n${title}\n  views     per day   age  sec  title | channel | link`);
  for (const v of videos.slice(0, top)) {
    const numbers = `${String(v.views).padStart(9)} ${String(v.perDay).padStart(9)} ${String(v.age).padStart(4)}d ${String(v.seconds).padStart(4)}`;
    console.log(`${numbers}  ${v.title.slice(0, 90)} | ${v.channel} | https://youtu.be/${v.id}`);
  }
}

async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { days: { type: 'string', default: '30' }, top: { type: 'string', default: '20' } },
  });
  const slug = positionals[0];
  const report = await scan(loadTrendConfig(slug), { days: Number(values.days) });
  // build/ is not committed: the report holds other people's titles and numbers.
  const file = join(
    ROOT,
    'channels',
    slug,
    'build',
    'trends',
    `${report.checkedAt.slice(0, 10)}.json`,
  );
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(report, null, 2));
  console.log(`Fixed subject: ${report.subject}`);
  console.log(`${report.found} videos found, ${report.unread} not read. Full list: ${file}`);
  for (const problem of report.problems) console.log(`! ${problem}`);
  print('SHORTS', report.shorts, Number(values.top));
  print('LONG VIDEOS', report.long, Math.ceil(Number(values.top) / 2));
  if (report.shorts.length + report.long.length === 0) process.exitCode = 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(`error: ${error.message}`);
    process.exit(1);
  });
}
