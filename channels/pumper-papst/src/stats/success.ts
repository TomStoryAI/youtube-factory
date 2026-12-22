import type { DashboardData } from '../../../../packages/platforms/stats/types';

export interface MetricTarget {
  min: number;
}

export interface PlatformSuccessTargets {
  /** Substring matched against the video title (YouTube) or caption (Instagram/TikTok). */
  match?: string;
  targets: Record<string, MetricTarget>;
}

export interface SuccessConfig {
  episodeId: string;
  successWindowHours?: number;
  platforms: {
    youtube?: PlatformSuccessTargets;
    instagram?: PlatformSuccessTargets;
    tiktok?: PlatformSuccessTargets;
  };
}

export interface SuccessMetric {
  platform: 'youtube' | 'instagram' | 'tiktok';
  metric: string;
  actual: number | null;
  target: number;
  pass: boolean;
}

export interface SuccessReport {
  status: 'not-published' | 'evaluated';
  hoursSincePublished: number | null;
  withinWindow: boolean;
  metrics: SuccessMetric[];
  pass: boolean;
}

interface Findings {
  publishedAt: string | null;
  values: Record<string, number | null>;
}

const HOUR_MS = 3_600_000;

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function likeRatePct(
  likes: number | null | undefined,
  views: number | null | undefined,
): number | null {
  if (likes == null || views == null || views <= 0) return null;
  return round2((likes / views) * 100);
}

function matches(text: string | null | undefined, needle: string | undefined): boolean {
  if (!needle) return true;
  return (text ?? '').toLowerCase().includes(needle.toLowerCase());
}

function findYouTube(data: DashboardData, config: SuccessConfig): Findings {
  const target = config.platforms.youtube;
  const videos = data.youtube?.videos ?? [];
  const video =
    videos.find(
      (item) =>
        item.title.toLowerCase().includes(`predigt ${config.episodeId}`.toLowerCase()) ||
        matches(item.title, target?.match),
    ) ?? null;
  if (!video) return { publishedAt: null, values: {} };
  return {
    publishedAt: video.publishedAt,
    values: { views: video.views, likes: video.likes },
  };
}

function findInstagram(data: DashboardData, config: SuccessConfig): Findings {
  const target = config.platforms.instagram;
  const reels = data.instagram?.reels ?? [];
  const reel =
    reels.find(
      (item) =>
        matches(item.caption, `predigt ${config.episodeId}`) ||
        matches(item.caption, target?.match),
    ) ?? null;
  if (!reel) return { publishedAt: null, values: {} };
  return {
    publishedAt: reel.publishedAt,
    values: {
      views: reel.views,
      shares: reel.shares,
      likeRatePct: likeRatePct(reel.likes, reel.views),
    },
  };
}

function findTikTok(data: DashboardData, config: SuccessConfig): Findings {
  const target = config.platforms.tiktok;
  const videos = data.tiktok?.videos ?? [];
  const video =
    videos.find(
      (item) => item.episodeId === config.episodeId || matches(item.caption, target?.match),
    ) ?? null;
  if (!video) return { publishedAt: null, values: {} };
  return {
    publishedAt: video.publishedAt,
    values: {
      views: video.views,
      likes: video.likes,
      likeRatePct: likeRatePct(video.likes, video.views),
    },
  };
}

/**
 * Compares live dashboard data against the pre-registered success targets of
 * an episode (episodes/<id>-<slug>/work/success.json). Pure: no I/O, no clock.
 */
export function evaluateSuccess(
  data: DashboardData,
  config: SuccessConfig,
  now: Date = new Date(),
): SuccessReport {
  const finders = {
    youtube: findYouTube,
    instagram: findInstagram,
    tiktok: findTikTok,
  } as const;
  const metrics: SuccessMetric[] = [];
  let publishedAt: string | null = null;

  for (const platform of ['youtube', 'instagram', 'tiktok'] as const) {
    const target = config.platforms[platform];
    if (!target) continue;
    const findings = finders[platform](data, config);
    if (findings.publishedAt) publishedAt = findings.publishedAt;
    if (!findings.publishedAt) continue;
    for (const [metric, { min }] of Object.entries(target.targets)) {
      const actual = findings.values[metric] ?? null;
      metrics.push({
        platform,
        metric,
        actual,
        target: min,
        pass: actual !== null && actual >= min,
      });
    }
  }

  if (!publishedAt || metrics.length === 0) {
    return {
      status: 'not-published',
      hoursSincePublished: null,
      withinWindow: false,
      metrics: [],
      pass: false,
    };
  }

  const publishedMs = Date.parse(publishedAt);
  const hoursSincePublished = Number.isFinite(publishedMs)
    ? round2((now.getTime() - publishedMs) / HOUR_MS)
    : null;
  const windowHours = config.successWindowHours ?? 72;

  return {
    status: 'evaluated',
    hoursSincePublished,
    withinWindow: hoursSincePublished !== null && hoursSincePublished <= windowHours,
    metrics,
    pass: metrics.every((metric) => metric.pass),
  };
}
