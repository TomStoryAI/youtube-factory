import { expect, it } from 'vitest';
import { collectChannelAnalytics, parseDuration, reportRows } from './collect';

const ID = 'UCVMo2gqfmk0GSqnB_TKU8YA';
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

function api(overrides: { channelId?: string; curveStatus?: number } = {}) {
  const calls: URL[] = [];
  const fetchImpl = async (input: string, init?: RequestInit) => {
    const url = new URL(input);
    calls.push(url);
    expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer tok');
    expect(init?.method ?? 'GET').toBe('GET');
    if (url.pathname.endsWith('/channels'))
      return json({
        items: [
          {
            id: overrides.channelId ?? ID,
            snippet: { title: 'Clanker Studio' },
            statistics: { subscriberCount: '4' },
            contentDetails: { relatedPlaylists: { uploads: 'UU1' } },
          },
        ],
      });
    if (url.pathname.endsWith('/playlistItems'))
      return url.searchParams.get('pageToken')
        ? json({ items: [{ contentDetails: { videoId: 'new' } }] })
        : json({ nextPageToken: 'p2', items: [{ contentDetails: { videoId: 'old' } }] });
    if (url.pathname.endsWith('/videos'))
      return json({
        items: ['new', 'old'].map((id, i) => ({
          id,
          snippet: { title: id, publishedAt: '2026-12-24T13:00:00Z' },
          contentDetails: { duration: 'PT30S' },
          statistics: { viewCount: String(5 + i * 100) },
          status: { privacyStatus: 'public' },
        })),
      });
    if (url.searchParams.get('dimensions') === 'video')
      return json({
        columnHeaders: [{ name: 'video' }, { name: 'views' }, { name: 'engagedViews' }],
        rows: [['old', 100, 60]],
      });
    const recent = url.searchParams.get('dimensions') ?? '';
    if (recent === 'day')
      return json({
        columnHeaders: ['day', 'views', 'engagedViews', 'subscribersGained'].map((name) => ({
          name,
        })),
        rows: [['2026-12-23', 100, 60, 2]],
      });
    if (recent === 'insightTrafficSourceType' || recent === 'country')
      return json({
        columnHeaders: [{ name: recent }, { name: 'views' }],
        rows: [[recent === 'country' ? 'US' : 'SHORTS', 100]],
      });
    if (overrides.curveStatus) return json({ error: { message: 'quota' } }, overrides.curveStatus);
    return json({
      columnHeaders: [{ name: 'elapsedVideoTimeRatio' }, { name: 'audienceWatchRatio' }],
      rows: Array.from({ length: 100 }, (_, i) => [(i + 1) / 100, i < 20 ? 1 : 0.5]),
    });
  };
  return { fetchImpl, calls };
}

it('joins metrics, curve and the words spoken at the drop', async () => {
  const { fetchImpl, calls } = api();
  const captions = [{ text: 'boring part', startMs: 5500, endMs: 7000 }];
  const episodes = new Map([
    ['old', { channelSlug: 'renderbots', episode: '002-x', captions, reviewed: false }],
  ]);
  const result = await collectChannelAnalytics({
    channelId: ID,
    token: 'tok',
    fetchImpl,
    episodes,
    now: new Date('2026-12-26T12:00:00Z'),
  });
  expect(result.videos.map((video) => video.videoId)).toEqual(['old', 'new']);
  const [old, fresh] = result.videos;
  expect(old.engagedShare).toBe(60);
  expect(old.episode).toBe('002-x');
  expect(old.watchedAt3s).toBe(100);
  expect(old.drops[0]).toMatchObject({ lost: 50, said: 'boring part' });
  expect(fresh.metrics).toBeNull();
  expect(result.errors).toEqual([]);
  expect(result.daily).toEqual([
    { day: '2026-12-23', views: 100, engagedViews: 60, subscribersGained: 2 },
  ]);
  expect(result.traffic).toEqual([{ name: 'SHORTS', views: 100 }]);
  expect(result.countries).toEqual([{ name: 'US', views: 100 }]);
  expect(old.spoken).toEqual(captions);
  const curves = calls.filter(
    (url) => url.searchParams.get('dimensions') === 'elapsedVideoTimeRatio',
  );
  expect(curves).toHaveLength(1);
  expect(curves[0].searchParams.get('filters')).toBe('video==old');
  // startedWatching/stoppedWatching make YouTube return an empty report.
  expect(curves[0].searchParams.get('metrics')).toBe(
    'audienceWatchRatio,relativeRetentionPerformance',
  );
});

it('keeps the numbers when one curve fails', async () => {
  const { fetchImpl } = api({ curveStatus: 403 });
  const result = await collectChannelAnalytics({ channelId: ID, token: 'tok', fetchImpl });
  expect(result.videos).toHaveLength(2);
  expect(result.errors).toEqual(['old: YouTube API 403: quota']);
});

it('says how many curves it left out', async () => {
  const { fetchImpl } = api();
  const result = await collectChannelAnalytics({
    channelId: ID,
    token: 'tok',
    fetchImpl,
    maxCurves: 0,
  });
  expect(result.curvesSkipped).toBe(1);
});

it('refuses a login of another channel', async () => {
  const { fetchImpl } = api({ channelId: 'UCother' });
  await expect(collectChannelAnalytics({ channelId: ID, token: 'tok', fetchImpl })).rejects.toThrow(
    'does not belong',
  );
});

it('reads durations and report columns', () => {
  expect(parseDuration('PT1M44S')).toBe(104);
  expect(parseDuration('PT1H')).toBe(3600);
  expect(reportRows({})).toEqual([]);
});
