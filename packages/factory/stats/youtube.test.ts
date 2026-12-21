import { expect, it } from 'vitest';
import type { FetchLike } from '../youtube/client';
import { collectYouTubeStats } from './youtube';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status });
}

it('collects channel totals and paginated uploads statistics sorted newest first', async () => {
  const seen: Array<{ url: URL; auth: string | null }> = [];
  const fetchImpl: FetchLike = async (input, init) => {
    const url = new URL(input);
    seen.push({ url, auth: new Headers(init?.headers).get('Authorization') });
    if (url.pathname.endsWith('/channels')) {
      expect(url.searchParams.get('id')).toBe('UC1');
      return jsonResponse({
        items: [
          {
            id: 'UC1',
            snippet: { title: 'Pumper Papst' },
            statistics: { subscriberCount: '12', viewCount: '340', videoCount: '2' },
            contentDetails: { relatedPlaylists: { uploads: 'UU1' } },
          },
        ],
      });
    }
    if (url.pathname.endsWith('/playlistItems')) {
      expect(url.searchParams.get('playlistId')).toBe('UU1');
      if (!url.searchParams.get('pageToken')) {
        return jsonResponse({
          nextPageToken: 'page2',
          items: [{ contentDetails: { videoId: 'vidOld' } }],
        });
      }
      return jsonResponse({ items: [{ contentDetails: { videoId: 'vidNew' } }] });
    }
    if (url.pathname.endsWith('/videos')) {
      expect(url.searchParams.get('id')).toBe('vidOld,vidNew');
      return jsonResponse({
        items: [
          {
            id: 'vidOld',
            snippet: { title: 'Alte Predigt', publishedAt: '2026-12-14T10:00:00Z' },
            statistics: { viewCount: '240', likeCount: '9', commentCount: '3' },
          },
          {
            id: 'vidNew',
            snippet: { title: 'Neue Predigt', publishedAt: '2026-12-16T10:00:00Z' },
            statistics: { viewCount: '100', likeCount: '7', commentCount: '1' },
          },
        ],
      });
    }
    throw new Error(`unexpected ${url}`);
  };

  const stats = await collectYouTubeStats({ token: 'tok', fetchImpl, channelId: 'UC1' });

  expect(stats.channel).toEqual({
    id: 'UC1',
    title: 'Pumper Papst',
    subscribers: 12,
    views: 340,
    videos: 2,
  });
  expect(stats.videos.map((v) => [v.videoId, v.title, v.views, v.likes, v.comments])).toEqual([
    ['vidNew', 'Neue Predigt', 100, 7, 1],
    ['vidOld', 'Alte Predigt', 240, 9, 3],
  ]);
  expect(stats.warnings).toEqual([]);
  expect(seen.every((entry) => entry.auth === 'Bearer tok')).toBe(true);
});

it('throws a readable error when the channel request fails', async () => {
  const fetchImpl: FetchLike = async () =>
    jsonResponse({ error: { message: 'bad token' } }, 401);

  await expect(collectYouTubeStats({ token: 'yt-secret-token', fetchImpl, channelId: 'UC1' })).rejects.toThrow(
    'YouTube API 401: bad token',
  );
});

it('redacts the token from error messages', async () => {
  const fetchImpl: FetchLike = async () =>
    jsonResponse({ error: { message: 'bad yt-secret-token' } }, 401);

  await expect(
    collectYouTubeStats({ token: 'yt-secret-token', fetchImpl, channelId: 'UC1' }),
  ).rejects.toThrow('YouTube API 401: bad [redacted]');
});

it('throws when the channel has no uploads playlist', async () => {
  const fetchImpl: FetchLike = async () =>
    jsonResponse({
      items: [{ id: 'UC1', snippet: { title: 'x' }, statistics: {} }],
    });

  await expect(
    collectYouTubeStats({ token: 'tok', fetchImpl, channelId: 'UC1' }),
  ).rejects.toThrow('YouTube API: no uploads playlist for channel UC1');
});
