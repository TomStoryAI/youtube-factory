import { describe, expect, it } from 'vitest';
import type { DashboardData } from '../../../../packages/platforms/stats/types';
import { evaluateSuccess, type SuccessConfig } from './success';

const config: SuccessConfig = {
  episodeId: '007',
  successWindowHours: 72,
  platforms: {
    tiktok: { match: 'Jona', targets: { views: { min: 400 }, likeRatePct: { min: 6.0 } } },
    instagram: { match: 'Jona', targets: { views: { min: 260 }, shares: { min: 10 } } },
    youtube: { match: 'Jona', targets: { views: { min: 100 }, likes: { min: 5 } } },
  },
};

function dashboard(overrides: {
  yt?: { title: string; views: number; likes: number; publishedAt: string } | null;
  ig?: {
    caption: string;
    views: number;
    shares: number;
    likes: number;
    publishedAt: string;
  } | null;
  tt?: {
    episodeId: string | null;
    caption: string;
    views: number;
    likes: number;
    publishedAt: string;
  } | null;
}): DashboardData {
  return {
    generatedAt: '2026-12-22T12:00:00.000Z',
    cached: false,
    youtube: {
      channel: { id: 'c', title: 't', subscribers: 9, views: 1, videos: 1 },
      videos: overrides.yt ? [{ videoId: 'y', ...overrides.yt, comments: 0 }] : [],
      warnings: [],
    },
    instagram: {
      profile: {
        username: 'u',
        followers: 4,
        following: 0,
        posts: 0,
        biography: '',
        profilePictureUrl: null,
      },
      reels: overrides.ig
        ? [
            {
              id: 'i',
              permalink: 'p',
              publishedAt: overrides.ig.publishedAt,
              thumbnailUrl: null,
              comments: 0,
              reach: null,
              saved: null,
              interactions: null,
              caption: overrides.ig.caption,
              views: overrides.ig.views,
              shares: overrides.ig.shares,
              likes: overrides.ig.likes,
            },
          ]
        : [],
      warnings: [],
    },
    tiktok: {
      profile: {
        username: 'u',
        nickname: 'n',
        followers: 5,
        following: 0,
        likes: 0,
        videos: 0,
        biography: '',
        avatarUrl: null,
      },
      videos: overrides.tt
        ? [
            {
              videoId: 't',
              episodeId: overrides.tt.episodeId,
              permalink: 'p',
              caption: overrides.tt.caption,
              publishedAt: overrides.tt.publishedAt,
              thumbnailUrl: null,
              views: overrides.tt.views,
              likes: overrides.tt.likes,
              comments: null,
              shares: null,
              saves: null,
            },
          ]
        : [],
      warnings: [],
    },
    comments: null,
    promo: null,
    errors: { youtube: null, instagram: null, tiktok: null, comments: null, promo: null },
  };
}

const now = new Date('2026-12-22T12:00:00.000Z');
const publishedAt = '2026-12-19T12:00:00.000Z';

describe('evaluateSuccess', () => {
  it('reports not-published when the episode is not on any platform', () => {
    const report = evaluateSuccess(dashboard({}), config, now);
    expect(report.status).toBe('not-published');
    expect(report.pass).toBe(false);
  });

  it('passes when every pre-registered target is met', () => {
    const report = evaluateSuccess(
      dashboard({
        yt: { title: 'Gott sprach zu Jona | Predigt 007', views: 120, likes: 6, publishedAt },
        ig: { caption: 'Predigt 007 ... Jona', views: 300, shares: 12, likes: 20, publishedAt },
        tt: { episodeId: '007', caption: 'Jona', views: 500, likes: 35, publishedAt },
      }),
      config,
      now,
    );
    expect(report.status).toBe('evaluated');
    expect(report.hoursSincePublished).toBe(72);
    expect(report.withinWindow).toBe(true);
    expect(report.metrics).toHaveLength(6);
    expect(report.pass).toBe(true);
  });

  it('fails when a single metric misses its target and names it', () => {
    const report = evaluateSuccess(
      dashboard({
        yt: { title: 'Predigt 007: Jona', views: 120, likes: 6, publishedAt },
        ig: { caption: 'Predigt 007 Jona', views: 300, shares: 4, likes: 20, publishedAt },
        tt: { episodeId: '007', caption: 'Jona', views: 500, likes: 35, publishedAt },
      }),
      config,
      now,
    );
    expect(report.pass).toBe(false);
    const failed = report.metrics.filter((metric) => !metric.pass);
    expect(failed).toEqual([
      { platform: 'instagram', metric: 'shares', actual: 4, target: 10, pass: false },
    ]);
  });

  it('computes the TikTok like rate as a percentage', () => {
    const report = evaluateSuccess(
      dashboard({
        tt: { episodeId: '007', caption: 'Jona', views: 400, likes: 20, publishedAt },
      }),
      config,
      now,
    );
    const likeRate = report.metrics.find(
      (metric) => metric.platform === 'tiktok' && metric.metric === 'likeRatePct',
    );
    expect(likeRate).toEqual({
      platform: 'tiktok',
      metric: 'likeRatePct',
      actual: 5,
      target: 6,
      pass: false,
    });
  });

  it('matches the YouTube video by "Predigt 007" in the title without a config match', () => {
    const report = evaluateSuccess(
      dashboard({
        yt: { title: 'Irgendwas | Predigt 007', views: 100, likes: 5, publishedAt },
      }),
      { episodeId: '007', platforms: { youtube: { targets: { views: { min: 100 } } } } },
      now,
    );
    expect(report.metrics).toEqual([
      { platform: 'youtube', metric: 'views', actual: 100, target: 100, pass: true },
    ]);
  });
});
