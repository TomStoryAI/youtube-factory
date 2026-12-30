/**
 * Which films of the channels around us ran far above their own channel's normal? Big channels hide this: a million is
 * nothing special there. A film with ten times its own channel's middle won by its idea, not by its subscribers.
 *
 *   npm run rivals -- renderbots [--days 90] [--top 30]
 *
 * Starts from the newest trend report (`npm run trends -- <channel>`), looks up who made the strongest Shorts there and
 * reads their last 50 uploads through the official API. Only reads. The report stays local in channels/<slug>/build/trends/.
 */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { ensureToken } from '../youtube/auth';

const ROOT = resolve(import.meta.dirname, '..', '..', '..');
const DAY = 86_400_000;

export type Film = { id: string; title: string; views: number; seconds: number; published: string };
export type Rival = { channel: string; subscribers: number; films: Film[] };

export const seconds = (iso: string): number => {
  const [, h, m, s] = /^P(?:\d+D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(iso) ?? [];
  return Number(h ?? 0) * 3600 + Number(m ?? 0) * 60 + Number(s ?? 0);
};

export const middle = (values: number[]): number => {
  const sorted = [...values].sort((a, b) => a - b);
  const half = sorted.length >> 1;
  return sorted.length % 2
    ? (sorted[half] ?? 0)
    : ((sorted[half - 1] ?? 0) + (sorted[half] ?? 0)) / 2;
};

/** Shorts of 2 to `days` days compared with the middle of their own channel; younger films have not finished yet. */
export function outliers(rivals: Rival[], { days = 90, now = Date.now() } = {}) {
  return rivals
    .flatMap(({ channel, subscribers, films }) => {
      const shorts = films.filter((f) => {
        const age = (now - Date.parse(f.published)) / DAY;
        return f.seconds > 0 && f.seconds <= 90 && age >= 2 && age <= days;
      });
      if (shorts.length < 6) return [];
      const usual = Math.max(1, middle(shorts.map((f) => f.views)));
      return shorts.map((f) => ({ ...f, channel, subscribers, usual, times: f.views / usual }));
    })
    .filter((f) => f.times >= 4 && f.views >= 100_000)
    .sort((a, b) => b.times - a.times);
}

async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { days: { type: 'string', default: '90' }, top: { type: 'string', default: '30' } },
  });
  const slug = positionals[0] ?? '';
  if (!/^[a-z0-9-]+$/.test(slug)) throw new Error('usage: npm run rivals -- <channel>');
  const folder = join(ROOT, 'channels', slug, 'build', 'trends');
  const newest = readdirSync(folder)
    .filter((f) => /^\d{4}-\d\d-\d\d\.json$/.test(f))
    .sort()
    .at(-1);
  if (!newest) throw new Error(`run first: npm run trends -- ${slug}`);
  const report = JSON.parse(readFileSync(join(folder, newest), 'utf8')) as { shorts: Film[] };
  const strong = [...report.shorts].sort((a, b) => b.views - a.views).slice(0, 100);
  const auth = (await ensureToken(
    join(ROOT, 'channels', slug, '.secrets', 'youtube-oauth.json') as never,
  )) as string | { access_token: string };
  const token = typeof auth === 'string' ? auth : auth.access_token;
  // biome-ignore lint/suspicious/noExplicitAny: the answers of the YouTube API
  const get = async (path: string): Promise<any> => {
    const answer = await fetch(`https://www.googleapis.com/youtube/v3/${path}`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(15_000),
    });
    if (!answer.ok) throw new Error(`YouTube API: HTTP ${answer.status}`);
    return answer.json();
  };
  const owners = new Set<string>();
  for (let i = 0; i < strong.length; i += 50) {
    const ids = strong.slice(i, i + 50).map((v) => v.id);
    for (const v of (await get(`videos?part=snippet&maxResults=50&id=${ids.join(',')}`)).items)
      owners.add(v.snippet.channelId);
  }
  const rivals: Rival[] = [];
  const channels = [...owners].slice(0, 50);
  const about = await get(
    `channels?part=snippet,statistics,contentDetails&maxResults=50&id=${channels.join(',')}`,
  );
  const queue = [...about.items];
  const worker = async () => {
    for (let c = queue.shift(); c; c = queue.shift()) {
      try {
        const list = await get(
          `playlistItems?part=contentDetails&maxResults=50&playlistId=${c.contentDetails.relatedPlaylists.uploads}`,
        );
        // biome-ignore lint/suspicious/noExplicitAny: the answers of the YouTube API
        const ids = list.items.map((i: any) => i.contentDetails.videoId).join(',');
        const got = await get(
          `videos?part=snippet,statistics,contentDetails&maxResults=50&id=${ids}`,
        );
        rivals.push({
          channel: c.snippet.title,
          subscribers: Number(c.statistics.subscriberCount ?? 0),
          // biome-ignore lint/suspicious/noExplicitAny: the answers of the YouTube API
          films: got.items.map((v: any) => ({
            id: v.id,
            title: v.snippet.title,
            views: Number(v.statistics.viewCount ?? 0),
            seconds: seconds(v.contentDetails.duration ?? ''),
            published: v.snippet.publishedAt,
          })),
        });
      } catch (error) {
        console.error(`! ${c.snippet.title}: ${(error as Error).message}`);
      }
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));
  const found = outliers(rivals, { days: Number(values.days) });
  mkdirSync(folder, { recursive: true });
  const file = join(folder, newest.replace('.json', '-rivals.json'));
  writeFileSync(
    file,
    JSON.stringify({ checkedAt: new Date().toISOString(), rivals, found }, null, 2),
  );
  console.log(
    `${rivals.length} channels read, ${found.length} films far above their own channel. ${file}`,
  );
  console.log('  times      views     usual     subs  sec  title | channel | link');
  for (const f of found.slice(0, Number(values.top)))
    console.log(
      `${f.times.toFixed(0).padStart(6)}x ${String(f.views).padStart(10)} ${String(Math.round(f.usual)).padStart(9)} ${String(f.subscribers).padStart(8)} ${String(f.seconds).padStart(4)}  ${f.title.slice(0, 80)} | ${f.channel} | https://youtu.be/${f.id}`,
    );
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url))
  main().catch((error: Error) => {
    console.error(`error: ${error.message}`);
    process.exit(1);
  });
