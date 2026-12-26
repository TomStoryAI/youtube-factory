import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { DEFAULT_SHARED_SECRETS_DIR, FACTORY_ROOT } from '../channels/config';
import type { ChannelInfo } from '../channels/types';
import { redactSecrets } from '../security/redact';
import { mapLimit } from '../stats/concurrency';
import { ensureToken } from '../youtube/auth';
import { type ChannelAnalytics, collectChannelAnalytics } from './collect';
import { episodesByVideoId } from './episodes';
import { type DueReview, reviewsDue } from './reviews';
import { analyticsTokenFile, connectedChannelIds } from './store';

/** Raise when the saved shape changes, so an older file is not shown. */
const VERSION = 2;

export interface AllAnalytics {
  version: number;
  checkedAt: string;
  /** `slug` is null for a channel of the account that has no folder in `channels/`. */
  channels: Array<ChannelAnalytics & { slug: string | null }>;
  failed: string[];
  notConnected: string[];
  reviewsDue: DueReview[];
}

export interface AllAnalyticsOptions {
  channels: ChannelInfo[];
  sharedSecretsDir?: string;
  cacheDir?: string;
  now?: () => Date;
  collect?: typeof collectChannelAnalytics;
  token?: (file: string) => Promise<string>;
}

// .cache/ is not committed: these are private channel numbers.
const defaultCacheDir = (): string => join(FACTORY_ROOT, '.cache', 'analytics');

export async function collectAllAnalytics(
  options: AllAnalyticsOptions,
): Promise<AllAnalytics & { file: string }> {
  const {
    channels: factory,
    sharedSecretsDir = DEFAULT_SHARED_SECRETS_DIR,
    cacheDir = defaultCacheDir(),
    now = () => new Date(),
    collect = collectChannelAnalytics,
    token = (file: string) => ensureToken(file),
  } = options;
  const ids = connectedChannelIds(sharedSecretsDir);
  if (ids.length === 0) throw new Error('no channel connected yet: npm run analytics:connect');
  const episodes = episodesByVideoId(factory);
  const slugs = new Map(factory.map((c) => [c.config.youtube?.channelId, c.slug]));
  const failed: string[] = [];
  const results = await mapLimit(ids, 4, async (channelId) => {
    try {
      const accessToken = await token(analyticsTokenFile(sharedSecretsDir, channelId));
      const channel = await collect({ channelId, token: accessToken, episodes });
      return { ...channel, slug: slugs.get(channelId) ?? null };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      failed.push(`${channelId}: ${redactSecrets(message)}`);
      return null;
    }
  });
  const channels = results.filter((result) => result !== null);
  const checkedAt = now().toISOString();
  const data: AllAnalytics = {
    version: VERSION,
    checkedAt,
    channels,
    failed,
    notConnected: factory
      .filter(({ config }) => config.youtube?.channelId && !ids.includes(config.youtube.channelId))
      .map(({ name }) => name),
    reviewsDue: reviewsDue(channels, episodes, now()),
  };
  const file = join(cacheDir, `${checkedAt.slice(0, 10)}.json`);
  // A failed round must not replace good numbers.
  if (channels.length > 0) {
    mkdirSync(cacheDir, { recursive: true });
    writeFileSync(file, JSON.stringify(data, null, 2));
  }
  return { ...data, file };
}

/** The newest saved round, or null. */
export function savedAnalytics(cacheDir = defaultCacheDir()): AllAnalytics | null {
  if (!existsSync(cacheDir)) return null;
  const files = readdirSync(cacheDir).filter((name) => /^\d{4}-\d{2}-\d{2}\.json$/.test(name));
  for (const name of files.sort().reverse()) {
    try {
      const data = JSON.parse(readFileSync(join(cacheDir, name), 'utf8')) as AllAnalytics;
      if (data.version === VERSION) return data;
    } catch {
      // A damaged file is skipped, the next older one is tried.
    }
  }
  return null;
}
