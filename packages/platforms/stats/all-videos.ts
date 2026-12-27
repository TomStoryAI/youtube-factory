import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { analyticsTokenFile, connectedChannelIds } from '../analytics/store';
import { DEFAULT_SHARED_SECRETS_DIR } from '../channels/config';
import type { ChannelInfo } from '../channels/types';
import { youtubeOwnTokenFile } from '../paths';
import { ensureToken } from '../youtube/auth';
import type { FetchLike } from '../youtube/client';
import { mapLimit } from './concurrency';
import type { YouTubeStats } from './types';
import { collectYouTubeStats, type YouTubeCredential } from './youtube';

export interface RankedVideo {
  videoId: string;
  title: string;
  publishedAt: string;
  views: number;
  likes: number;
  comments: number;
  channelSlug: string;
  channelName: string;
}

export interface AllVideos {
  generatedAt: string;
  videos: RankedVideo[];
  errors: string[];
}

export interface CollectAllVideosOptions {
  channels: ChannelInfo[];
  fetchImpl?: FetchLike;
  now?: () => Date;
  sharedSecretsDir?: string;
  /** Tried in order; the first that works reads every channel. */
  credentials?: Array<() => Promise<YouTubeCredential>>;
}

function defaultCredentials(
  channels: ChannelInfo[],
  sharedSecretsDir: string,
): Array<() => Promise<YouTubeCredential>> {
  const keyFile = join(sharedSecretsDir, 'youtube-api-key.txt');
  // An API key can only read public data, so no channel login is touched when one exists.
  if (existsSync(keyFile)) {
    return [
      async () => {
        const apiKey = readFileSync(keyFile, 'utf8').trim();
        if (!apiKey) throw new Error('youtube-api-key.txt is empty');
        return { apiKey };
      },
    ];
  }
  return [
    ...channels.map((channel) => youtubeOwnTokenFile(channel.projectRoot)),
    join(sharedSecretsDir, 'youtube-oauth.json'),
    // Read-only logins of the analytics report; the video list is public data.
    ...connectedChannelIds(sharedSecretsDir).map((id) => analyticsTokenFile(sharedSecretsDir, id)),
  ]
    .filter((path) => existsSync(path))
    .map((path) => async () => ({ token: await ensureToken(path) }));
}

async function firstWorking(
  credentials: Array<() => Promise<YouTubeCredential>>,
): Promise<YouTubeCredential> {
  let reason = 'none found';
  for (const get of credentials) {
    try {
      return await get();
    } catch (error) {
      reason = error instanceof Error ? error.message : String(error);
    }
  }
  throw new Error(`No working YouTube login: ${reason}`);
}

/** Every public video of every channel with a YouTube channel ID, most viewed first. */
export async function collectAllVideos(options: CollectAllVideosOptions): Promise<AllVideos> {
  const channels = options.channels.filter((channel) => channel.config.youtube?.channelId);
  const credential = await firstWorking(
    options.credentials ??
      defaultCredentials(channels, options.sharedSecretsDir ?? DEFAULT_SHARED_SECRETS_DIR),
  );
  const errors: string[] = [];
  const perChannel = await mapLimit(channels, 4, async (channel): Promise<RankedVideo[]> => {
    let stats: YouTubeStats;
    try {
      stats = await collectYouTubeStats({
        ...credential,
        fetchImpl: options.fetchImpl,
        channelId: channel.config.youtube?.channelId ?? '',
      });
    } catch (error) {
      errors.push(`${channel.name}: ${error instanceof Error ? error.message : String(error)}`);
      return [];
    }
    return stats.videos
      .filter((video) => video.isPublic)
      .map(({ isPublic: _isPublic, ...video }) => ({
        ...video,
        channelSlug: channel.slug,
        channelName: channel.name,
      }));
  });
  return {
    generatedAt: (options.now ?? (() => new Date()))().toISOString(),
    videos: perChannel.flat().sort((a, b) => b.views - a.views),
    errors,
  };
}
