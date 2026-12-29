/** npm run loop: settles the bet of every film and prints what to do next. Private numbers: only for this screen. */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { savedAnalytics } from '../analytics/all';
import { FACTORY_ROOT } from '../channels/config';
import { discoverChannels } from '../channels/discover';
import {
  type Bet,
  born,
  type Film,
  levers,
  orders,
  parseBet,
  readSnapshots,
  score,
} from '../manager/loop';

const VIEWS = join(FACTORY_ROOT, '.cache', 'loop', 'views.jsonl');
const STAY = join(FACTORY_ROOT, '.cache', 'loop', 'stay.jsonl');

/** Newest stay rate per film that `npm run stay` read in Studio. */
function stayRates(): Map<string, number> {
  if (!existsSync(STAY)) return new Map();
  const rows = readFileSync(STAY, 'utf8').split('\n').filter(Boolean);
  return new Map(
    rows
      .map((line) => JSON.parse(line) as { id: string; stayed: number })
      .map((r) => [r.id, r.stayed]),
  );
}

interface Release {
  bet: Bet | null;
  publishAt?: string;
}

/** Uploads that a newer version took the place of; they are private and nobody can see them. */
const replaced = new Set<string>();

function releases(root: string): Map<string, Release> {
  const out = new Map<string, Release>();
  const dir = join(root, 'episodes');
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    const work = join(dir, name, 'work');
    if (!existsSync(join(work, 'release.json'))) continue;
    const {
      videoId,
      publishAt,
      replaces = [],
    } = JSON.parse(readFileSync(join(work, 'release.json'), 'utf8')) as {
      videoId?: string;
      publishAt?: string;
      replaces?: string[];
    };
    for (const id of replaces) replaced.add(id);
    const file = join(work, 'bet.json');
    if (videoId)
      out.set(videoId, {
        bet: existsSync(file) ? parseBet(readFileSync(file, 'utf8')) : null,
        publishAt,
      });
  }
  return out;
}

function main(): void {
  const { values } = parseArgs({
    options: { skip: { type: 'string', default: '' }, days: { type: 'string', default: '14' } },
  });
  const skip = new Set(values.skip.split(',').filter(Boolean));
  const now = Date.now();
  const snapshots = readSnapshots(VIEWS);
  const newest = new Map(snapshots.map((s) => [s.id, s]));
  const saved = savedAnalytics();
  const stayed = stayRates();
  const details = new Map(
    (saved?.channels ?? []).flatMap((c) => c.videos.map((v) => [v.videoId, v] as const)),
  );
  console.log(
    `Views: every 30 min, newest ${snapshots.at(-1)?.t ?? 'none yet'}. Watch time: ${saved?.checkedAt ?? 'none'}, about 3 days behind (refresh: npm run analytics)`,
  );
  for (const channel of discoverChannels().channels) {
    if (skip.has(channel.slug)) continue;
    const released = releases(channel.projectRoot);
    const films: Film[] = [...newest.values()]
      .map((s) => ({ ...s, published: born(s.published, released.get(s.id)?.publishAt) }))
      .filter(
        (s) =>
          s.channel === channel.slug &&
          !replaced.has(s.id) &&
          // Still waiting for its hour: nobody could see it yet.
          Date.parse(s.published) <= now &&
          now - Date.parse(s.published) < Number(values.days) * 86_400_000,
      )
      .map((s) => {
        const v = details.get(s.id);
        return {
          id: s.id,
          title: s.title,
          channel: s.channel,
          published: s.published,
          views: s.views,
          stayed: stayed.get(s.id) ?? null,
          watched: v?.metrics?.averageViewPercentage ?? null,
          bet: released.get(s.id)?.bet ?? null,
        };
      });
    if (!films.length) continue;
    const rows = score(films, snapshots, now).sort((a, b) => a.hours - b.hours);
    console.log(
      `\n=== ${channel.name}\n   age   views   3 h    24 h  stay watched  verdict      bet    film`,
    );
    const n = (value: number | null, width: number) =>
      (value === null ? '-' : String(Math.round(value))).padStart(width);
    for (const r of rows)
      console.log(
        `${n(r.hours, 5)}h ${n(r.views, 6)} ${n(r.after3h, 6)} ${n(r.score, 6)} ${n(r.stayed, 4)}% ${n(r.watched, 5)}%  ${r.verdict.padEnd(12)} ${r.bettor.padEnd(5)}  ${r.title.slice(0, 48)}`,
      );
    const found = levers(rows);
    if (found.length) {
      console.log('   ingredient       films  median  factor');
      for (const l of found)
        console.log(
          `   ${l.name.padEnd(16)} ${n(l.films, 5)} ${n(l.median, 7)}  ${(l.factor?.toFixed(2) ?? '-').padStart(6)}  ${l.verdict}`,
        );
    }
    for (const order of orders(rows, found)) console.log(`   > ${order}`);
  }
}

try {
  main();
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
