import type { VideoDetails, YouTubeClient } from '../youtube/client';
import type { PromoConfig } from './config';

export interface TargetCandidate {
  videoId: string;
  url: string;
  title: string;
  channelId: string;
  channelTitle: string;
  publishedAt: string;
  viewCount: number;
  commentCount: number;
  description: string;
  query: string;
}

const DAY_MS = 86_400_000;

export function filterCandidates(
  videos: Array<VideoDetails & { query: string }>,
  opts: { config: PromoConfig; now: Date; excludeVideoIds: Set<string> },
): TargetCandidate[] {
  const { config, now, excludeVideoIds } = opts;
  const cutoff = now.getTime() - config.lookbackDays * DAY_MS;
  return videos
    .filter((video) => {
      if (video.channelId === config.ownChannelId) return false;
      if (config.blocklistChannels.includes(video.channelId)) return false;
      if (config.blocklistVideos.includes(video.videoId)) return false;
      if (excludeVideoIds.has(video.videoId)) return false;
      if (video.viewCount < config.minViews) return false;
      const published = Date.parse(video.publishedAt);
      return !Number.isNaN(published) && published >= cutoff;
    })
    .map((video) => ({
      videoId: video.videoId,
      url: `https://www.youtube.com/shorts/${video.videoId}`,
      title: video.title,
      channelId: video.channelId,
      channelTitle: video.channelTitle,
      publishedAt: video.publishedAt,
      viewCount: video.viewCount,
      commentCount: video.commentCount,
      description: video.description,
      query: video.query,
    }))
    .sort((a, b) => b.viewCount - a.viewCount);
}

export async function findTargets(
  client: Pick<YouTubeClient, 'searchVideoIds' | 'getVideos'>,
  config: PromoConfig,
  token: string,
  now: Date,
  excludeVideoIds: Set<string>,
): Promise<TargetCandidate[]> {
  const publishedAfter = new Date(now.getTime() - config.lookbackDays * DAY_MS).toISOString();
  const ordered: Array<{ videoId: string; query: string }> = [];
  const seen = new Set<string>();

  for (const query of config.queries) {
    const ids = await client.searchVideoIds(token, { query, publishedAfter, maxResults: 25 });
    for (const videoId of ids) {
      if (seen.has(videoId)) continue;
      seen.add(videoId);
      ordered.push({ videoId, query });
    }
  }
  if (ordered.length === 0) return [];

  const queryById = new Map(ordered.map((item) => [item.videoId, item.query]));
  const details = await client.getVideos(
    token,
    ordered.map((item) => item.videoId),
  );
  const enriched = details.map((video) => ({
    ...video,
    query: queryById.get(video.videoId) ?? config.queries[0],
  }));
  return filterCandidates(enriched, { config, now, excludeVideoIds });
}
