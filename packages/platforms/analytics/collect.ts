import { mapLimit } from '../stats/concurrency';
import type { FetchLike } from '../youtube/client';
import {
  biggestDrops,
  type Caption,
  type Drop,
  type RetentionPoint,
  rankAt,
  watchedAt,
} from './drops';
import type { EpisodeLink, Review } from './episodes';

const DATA = 'https://www.googleapis.com/youtube/v3';
const REPORTS = 'https://youtubeanalytics.googleapis.com/v2/reports';
const VIDEO_METRICS = [
  'views',
  'engagedViews',
  'estimatedMinutesWatched',
  'averageViewDuration',
  'averageViewPercentage',
  'likes',
  'comments',
  'shares',
  'subscribersGained',
];
// Not startedWatching/stoppedWatching: with them YouTube answers 200 without any rows (2026-12-26).
const RETENTION_METRICS = ['audienceWatchRatio', 'relativeRetentionPerformance'];

export interface VideoAnalytics {
  videoId: string;
  title: string;
  publishedAt: string;
  durationSec: number;
  privacy: string;
  /** Live public counter; the numbers in `metrics` lag behind it by up to a few days. */
  liveViews: number;
  metrics: Record<string, number> | null;
  /** Engaged views / views in percent: the closest thing the API has to "did not swipe away". */
  engagedShare: number | null;
  retention: RetentionPoint[];
  watchedAt3s: number | null;
  /** Rank against similar-length videos on YouTube after 5 s; 50 is the middle. */
  rank5s: number | null;
  drops: Drop[];
  episode: string | null;
  spoken: Caption[];
  review: Review | null;
}

export interface DailyViews {
  day: string;
  views: number;
  engagedViews: number;
  subscribersGained: number;
}

export interface NamedViews {
  name: string;
  views: number;
}

/** The daily figures, traffic sources and countries cover this many days. */
export const RECENT_DAYS = 28;

export interface ChannelAnalytics {
  channelId: string;
  title: string;
  subscribers: number;
  videos: VideoAnalytics[];
  daily: DailyViews[];
  traffic: NamedViews[];
  countries: NamedViews[];
  /** Videos whose curve was not requested because of `maxCurves`. */
  curvesSkipped: number;
  errors: string[];
}

export interface CollectOptions {
  channelId: string;
  token: string;
  episodes?: Map<string, EpisodeLink>;
  fetchImpl?: FetchLike;
  now?: Date;
  maxCurves?: number;
}

export function parseDuration(iso: string): number {
  const match = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(iso);
  if (!match) return 0;
  const [, d = 0, h = 0, m = 0, s = 0] = match;
  return Number(d) * 86400 + Number(h) * 3600 + Number(m) * 60 + Number(s);
}

interface Report {
  columnHeaders?: Array<{ name: string }>;
  rows?: Array<Array<string | number>>;
}

export function reportRows(report: Report): Array<Record<string, string | number>> {
  const names = (report.columnHeaders ?? []).map((header) => header.name);
  return (report.rows ?? []).map((row) =>
    Object.fromEntries(names.map((name, i) => [name, row[i]])),
  );
}

export async function collectChannelAnalytics(options: CollectOptions): Promise<ChannelAnalytics> {
  const { channelId, token, episodes, fetchImpl = fetch, now = new Date() } = options;
  const errors: string[] = [];

  async function get<T>(base: string, params: Record<string, string>): Promise<T> {
    const response = await fetchImpl(`${base}?${new URLSearchParams(params)}`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(20_000),
    });
    const body = (await response.json().catch(() => ({}))) as {
      error?: { message?: string };
    };
    if (!response.ok) {
      throw new Error(`YouTube API ${response.status}: ${body.error?.message ?? 'request failed'}`);
    }
    return body as T;
  }

  const report = async (params: Record<string, string>) =>
    reportRows(
      await get<Report>(REPORTS, {
        ids: `channel==${channelId}`,
        endDate: now.toISOString().slice(0, 10),
        ...params,
      }),
    );

  const channelBody = await get<{
    items?: Array<{
      id: string;
      snippet?: { title?: string };
      statistics?: { subscriberCount?: string };
      contentDetails?: { relatedPlaylists?: { uploads?: string } };
    }>;
  }>(`${DATA}/channels`, { part: 'snippet,statistics,contentDetails', mine: 'true' });
  const own = channelBody.items?.[0];
  if (own?.id !== channelId) throw new Error(`the saved login does not belong to ${channelId}`);

  const ids: string[] = [];
  const uploads = own.contentDetails?.relatedPlaylists?.uploads;
  let pageToken = '';
  while (uploads) {
    let page: {
      nextPageToken?: string;
      items?: Array<{ contentDetails?: { videoId?: string } }>;
    };
    try {
      page = await get(`${DATA}/playlistItems`, {
        part: 'contentDetails',
        playlistId: uploads,
        maxResults: '50',
        ...(pageToken ? { pageToken } : {}),
      });
    } catch (error) {
      // A channel that never uploaded has a playlist ID but no playlist.
      if (error instanceof Error && error.message.startsWith('YouTube API 404')) break;
      throw error;
    }
    for (const item of page.items ?? []) {
      if (item.contentDetails?.videoId) ids.push(item.contentDetails.videoId);
    }
    pageToken = page.nextPageToken ?? '';
    if (!pageToken) break;
  }

  const videos: VideoAnalytics[] = [];
  for (let i = 0; i < ids.length; i += 50) {
    const chunk = ids.slice(i, i + 50);
    const body = await get<{
      items?: Array<{
        id: string;
        snippet?: { title?: string; publishedAt?: string };
        contentDetails?: { duration?: string };
        statistics?: { viewCount?: string };
        status?: { privacyStatus?: string };
      }>;
    }>(`${DATA}/videos`, {
      part: 'snippet,contentDetails,statistics,status',
      id: chunk.join(','),
    });
    const byId = new Map<string, Record<string, number>>();
    try {
      const rows = await report({
        startDate: '2005-02-14',
        dimensions: 'video',
        metrics: VIDEO_METRICS.join(','),
        filters: `video==${chunk.join(',')}`,
        sort: '-views',
        maxResults: '50',
      });
      for (const { video, ...metrics } of rows) {
        byId.set(String(video), metrics as Record<string, number>);
      }
    } catch (error) {
      errors.push(`metrics: ${error instanceof Error ? error.message : error}`);
    }
    for (const item of body.items ?? []) {
      const metrics = byId.get(item.id) ?? null;
      videos.push({
        videoId: item.id,
        title: item.snippet?.title ?? '',
        publishedAt: item.snippet?.publishedAt ?? '',
        durationSec: parseDuration(item.contentDetails?.duration ?? ''),
        privacy: item.status?.privacyStatus ?? '',
        liveViews: Number(item.statistics?.viewCount ?? 0),
        metrics,
        engagedShare: metrics?.views
          ? Math.round((metrics.engagedViews / metrics.views) * 1000) / 10
          : null,
        retention: [],
        watchedAt3s: null,
        rank5s: null,
        drops: [],
        episode: episodes?.get(item.id)?.episode ?? null,
        spoken: episodes?.get(item.id)?.captions ?? [],
        review: episodes?.get(item.id)?.review ?? null,
      });
    }
  }
  videos.sort((a, b) => b.liveViews - a.liveViews);

  const measured = videos.filter((video) => (video.metrics?.views ?? 0) > 0);
  const wanted = measured.slice(0, options.maxCurves ?? 50);
  await mapLimit(wanted, 4, async (video) => {
    try {
      const rows = await report({
        startDate: video.publishedAt.slice(0, 10),
        dimensions: 'elapsedVideoTimeRatio',
        metrics: RETENTION_METRICS.join(','),
        filters: `video==${video.videoId}`,
        sort: 'elapsedVideoTimeRatio',
      });
      video.retention = rows.map((row) => ({
        ratio: Number(row.elapsedVideoTimeRatio),
        watched: Number(row.audienceWatchRatio),
        relative: Number(row.relativeRetentionPerformance),
      }));
      if (video.retention.length === 0) {
        errors.push(`${video.videoId}: YouTube has no retention curve for this video yet`);
        return;
      }
      const captions = episodes?.get(video.videoId)?.captions ?? [];
      video.watchedAt3s = watchedAt(video.retention, video.durationSec, 3);
      video.rank5s = rankAt(video.retention, video.durationSec, 5);
      video.drops = biggestDrops(video.retention, video.durationSec, captions);
    } catch (error) {
      errors.push(`${video.videoId}: ${error instanceof Error ? error.message : error}`);
    }
  });

  const recent = async (
    params: Record<string, string>,
  ): Promise<Array<Record<string, string | number>>> => {
    const start = new Date(now.getTime() - RECENT_DAYS * 86_400_000).toISOString().slice(0, 10);
    try {
      return await report({ startDate: start, ...params });
    } catch (error) {
      errors.push(`${params.dimensions}: ${error instanceof Error ? error.message : error}`);
      return [];
    }
  };
  const named = (rows: Array<Record<string, string | number>>, key: string): NamedViews[] =>
    rows.map((row) => ({ name: String(row[key]), views: Number(row.views) }));
  const [days, traffic, countries] = await Promise.all([
    recent({ dimensions: 'day', metrics: 'views,engagedViews,subscribersGained', sort: 'day' }),
    recent({ dimensions: 'insightTrafficSourceType', metrics: 'views', sort: '-views' }),
    recent({ dimensions: 'country', metrics: 'views', sort: '-views', maxResults: '25' }),
  ]);

  return {
    channelId,
    title: own.snippet?.title ?? '',
    subscribers: Number(own.statistics?.subscriberCount ?? 0),
    videos,
    daily: days.map((row) => ({
      day: String(row.day),
      views: Number(row.views),
      engagedViews: Number(row.engagedViews),
      subscribersGained: Number(row.subscribersGained),
    })),
    traffic: named(traffic, 'insightTrafficSourceType'),
    countries: named(countries, 'country'),
    curvesSkipped: measured.length - wanted.length,
    errors,
  };
}
