/** Business view of the factory: how far each channel is from money, and whether it deserves more films. */
import type { ChannelAnalytics } from '../analytics/collect';

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
/** Shorts may be up to three minutes long. */
const SHORT_SECONDS = 180;
/** From this day new channels need twice as much: support.google.com/youtube/answer/12843009 */
export const NEW_RULES = Date.parse('2027-02-01T00:00:00Z');
/** YouTube shows a new Short to about this many people before it decides. Seen on our own channels. */
export const FIRST_AUDIENCE = 1000;
/** Uploads a day over all channels of the login before YouTube stopped us on 2026-12-26. */
export const UPLOADS_PER_DAY = 10;

export interface Goal {
  name: string;
  subscribers: number;
  watchHours: number;
  shortsViews: number;
}

/** Subscribers and one of the two others are needed. */
export function goals(now: number): Goal[] {
  const late = now >= NEW_RULES;
  return [
    { name: 'fan funding', subscribers: 500, watchHours: 3000, shortsViews: 3_000_000 },
    {
      name: 'ad money',
      subscribers: 1000,
      watchHours: late ? 8000 : 4000,
      shortsViews: late ? 20_000_000 : 10_000_000,
    },
  ];
}

export type Verdict = 'scale' | 'test' | 'wait' | 'stop';

export interface ChannelReport {
  title: string;
  slug: string | null;
  subscribers: number;
  /** Engaged views of the last 90 days: only these count for the Partner Program. Films without that share yet count in full. */
  shortsViews: number;
  /** Watch hours of long videos of the last year, as far as YouTube Analytics has them. */
  watchHours: number;
  best: { title: string; views: number } | null;
  median: number;
  judged: number;
  verdict: Verdict;
  why: string;
  /** Share of the way to ad money, by the better of the two routes, 0 to 1. */
  progress: number;
}

export function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const half = sorted.length / 2;
  return sorted.length % 2
    ? (sorted[Math.floor(half)] ?? 0)
    : ((sorted[half - 1] ?? 0) + (sorted[half] ?? 0)) / 2;
}

/** A film is judged after a day; before that the counter still runs through its first audience. */
export function judge(views: number[]): { verdict: Verdict; why: string } {
  const best = Math.max(0, ...views);
  if (best >= FIRST_AUDIENCE * 5) {
    return { verdict: 'scale', why: 'one film went far beyond its first audience' };
  }
  if (views.length < 3) return { verdict: 'wait', why: 'fewer than 3 films older than a day' };
  const passed = views.filter((v) => v >= FIRST_AUDIENCE).length;
  if (passed === 0) return { verdict: 'stop', why: 'no film reached a full first audience' };
  return { verdict: 'test', why: `${passed} of ${views.length} reached a full first audience` };
}

export function report(
  channel: ChannelAnalytics & { slug?: string | null },
  now: number,
): ChannelReport {
  const open = channel.videos.filter((v) => v.privacy === 'public');
  const age = (v: { publishedAt: string }) => now - Date.parse(v.publishedAt);
  const shorts = open.filter((v) => v.durationSec <= SHORT_SECONDS);
  const shortsViews = shorts
    .filter((v) => age(v) <= 90 * DAY)
    .reduce((sum, v) => sum + Math.round((v.liveViews * (v.engagedShare ?? 100)) / 100), 0);
  const watchHours =
    open
      .filter((v) => v.durationSec > SHORT_SECONDS && age(v) <= 365 * DAY)
      .reduce((sum, v) => sum + (v.metrics?.estimatedMinutesWatched ?? 0), 0) / 60;
  const settled = open.filter((v) => age(v) >= DAY).map((v) => v.liveViews);
  const top = [...open].sort((a, b) => b.liveViews - a.liveViews)[0];
  const ads = goals(now)[1] as Goal;
  const route = Math.max(shortsViews / ads.shortsViews, watchHours / ads.watchHours);
  return {
    title: channel.title,
    slug: channel.slug ?? null,
    subscribers: channel.subscribers,
    shortsViews,
    watchHours,
    best: top ? { title: top.title, views: top.liveViews } : null,
    median: median(settled),
    judged: settled.length,
    ...judge(settled),
    progress: Math.min(1, channel.subscribers / ads.subscribers, route),
  };
}

/** Uploads of the last 24 hours that count against the shared limit, private ones included. */
export function uploadsToday(channels: ChannelAnalytics[], now: number): number {
  return channels
    .flatMap((c) => c.videos)
    .filter((v) => now - Date.parse(v.publishedAt) < DAY && now >= Date.parse(v.publishedAt))
    .length;
}
