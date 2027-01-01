import { describe, expect, it } from 'vitest';
import type { ChannelAnalytics } from '../analytics/collect';
import { goals, judge, median, report, uploadsToday } from './plan';

const NOW = Date.parse('2026-12-27T18:00:00Z');
const video = (hoursAgo: number, liveViews: number, o: Record<string, unknown> = {}) => ({
  videoId: `v${hoursAgo}`,
  title: `film ${liveViews}`,
  publishedAt: new Date(NOW - hoursAgo * 3_600_000).toISOString(),
  durationSec: 30,
  privacy: 'public',
  liveViews,
  metrics: null,
  ...o,
});
const channel = (videos: unknown[], subscribers = 5) =>
  ({ title: 'Test', slug: 'test', subscribers, videos }) as unknown as ChannelAnalytics;

describe('goals', () => {
  it('doubles the way to ad money on 1 February 2027 and leaves fan funding alone', () => {
    const [fanBefore, adsBefore] = goals(Date.parse('2027-01-31T23:00:00Z'));
    const [fanAfter, adsAfter] = goals(Date.parse('2027-02-01T00:00:00Z'));
    expect(adsBefore).toMatchObject({ watchHours: 4000, shortsViews: 10_000_000 });
    expect(adsAfter).toMatchObject({ watchHours: 8000, shortsViews: 20_000_000 });
    expect(fanAfter).toEqual(fanBefore);
  });
});

describe('judge', () => {
  it('scales a channel with a breakout even when it has few films', () => {
    expect(judge([8038, 600]).verdict).toBe('scale');
  });
  it('waits for three films', () => {
    expect(judge([200, 100]).verdict).toBe('wait');
    expect(judge([]).verdict).toBe('wait');
  });
  it('stops a channel that never filled its first audience', () => {
    expect(judge([723, 206, 174]).verdict).toBe('stop');
  });
  it('keeps testing in between', () => {
    expect(judge([1400, 1049, 300]).verdict).toBe('test');
  });
});

describe('report', () => {
  it('does not judge films younger than a day', () => {
    const r = report(
      channel([video(3, 10), video(30, 1200), video(40, 1100), video(50, 900)]),
      NOW,
    );
    expect(r).toMatchObject({ judged: 3, median: 1100, verdict: 'test' });
  });
  it('counts Shorts of 90 days and hours of long videos separately', () => {
    const long = video(48, 900, { durationSec: 500, metrics: { estimatedMinutesWatched: 600 } });
    const old = video(24 * 100, 5000);
    const r = report(
      channel([video(48, 1000), long, old, video(48, 7, { privacy: 'private' })]),
      NOW,
    );
    expect(r.shortsViews).toBe(1000);
    expect(r.watchHours).toBe(10);
  });
  it('counts only engaged views, and all of them while the share is unknown', () => {
    const r = report(channel([video(48, 1000, { engagedShare: 50 }), video(48, 100)]), NOW);
    expect(r.shortsViews).toBe(600);
  });
  it('measures progress by the weakest need', () => {
    const r = report(channel([video(48, 5_000_000)], 100), NOW);
    expect(r.progress).toBeCloseTo(0.1);
  });
});

it('finds the median', () => {
  expect([median([]), median([3, 1, 2]), median([1, 2, 3, 10])]).toEqual([0, 2, 2.5]);
});

it('counts uploads of the last day over all channels', () => {
  const list = [
    channel([video(2, 1), video(30, 1)]),
    channel([video(5, 0, { privacy: 'private' })]),
  ];
  expect(uploadsToday(list, NOW)).toBe(2);
});
