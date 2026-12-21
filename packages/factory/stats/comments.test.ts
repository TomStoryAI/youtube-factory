import { expect, it } from 'vitest';
import type { FetchLike } from '../youtube/client';
import { collectComments } from './comments';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status });
}

it('lists open YouTube comments, skipping own comments and threads answered by the channel', async () => {
  const fetchImpl: FetchLike = async (input) => {
    const url = new URL(input);
    if (url.pathname.endsWith('/channels')) {
      return jsonResponse({
        items: [
          {
            contentDetails: {
              relatedPlaylists: { uploads: 'UU1' },
            },
          },
        ],
      });
    }
    if (url.pathname.endsWith('/playlistItems')) {
      return jsonResponse({
        items: [{ contentDetails: { videoId: 'vidA' } }, { contentDetails: { videoId: 'vidB' } }],
      });
    }
    if (url.pathname.endsWith('/videos')) {
      return jsonResponse({
        items: [
          {
            id: 'vidA',
            snippet: { title: 'Predigt 001', publishedAt: '2026-12-14T10:00:00Z' },
            statistics: { viewCount: '10' },
          },
          {
            id: 'vidB',
            snippet: { title: 'Predigt 002', publishedAt: '2026-12-16T10:00:00Z' },
            statistics: { viewCount: '20' },
          },
        ],
      });
    }
    if (url.pathname.endsWith('/commentThreads') && url.searchParams.get('videoId') === 'vidA') {
      return jsonResponse({
        items: [
          {
            snippet: {
              topLevelComment: {
                id: 'c1',
                snippet: {
                  videoId: 'vidA',
                  authorDisplayName: 'Fan Eins',
                  authorChannelId: { value: 'UC_FAN1' },
                  textDisplay: 'Erste Predigt!',
                  publishedAt: '2026-12-15T10:00:00Z',
                  likeCount: 4,
                },
              },
              totalReplyCount: 0,
            },
          },
          {
            snippet: {
              topLevelComment: {
                id: 'c2',
                snippet: {
                  videoId: 'vidA',
                  authorDisplayName: 'Fan Zwei',
                  authorChannelId: { value: 'UC_FAN2' },
                  textDisplay: 'Schon beantwortet',
                  publishedAt: '2026-12-15T11:00:00Z',
                  likeCount: 1,
                },
              },
              totalReplyCount: 1,
            },
            replies: {
              comments: [
                {
                  id: 'r2',
                  snippet: {
                    authorDisplayName: 'Pumper Papst',
                    authorChannelId: { value: 'UC1' },
                    textDisplay: 'Wheymen',
                    publishedAt: '2026-12-15T12:00:00Z',
                  },
                },
              ],
            },
          },
          {
            snippet: {
              topLevelComment: {
                id: 'c3',
                snippet: {
                  videoId: 'vidA',
                  authorDisplayName: 'Pumper Papst',
                  authorChannelId: { value: 'UC1' },
                  textDisplay: 'Eigener Kommentar',
                  publishedAt: '2026-12-15T13:00:00Z',
                  likeCount: 0,
                },
              },
              totalReplyCount: 0,
            },
          },
        ],
      });
    }
    if (url.pathname.endsWith('/commentThreads') && url.searchParams.get('videoId') === 'vidB') {
      return jsonResponse({
        items: [
          {
            snippet: {
              topLevelComment: {
                id: 'c4',
                snippet: {
                  videoId: 'vidB',
                  authorDisplayName: 'Fan Drei',
                  authorChannelId: { value: 'UC_FAN3' },
                  textDisplay: 'Noch offen',
                  publishedAt: '2026-12-16T09:00:00Z',
                  likeCount: 2,
                },
              },
              totalReplyCount: 1,
            },
            replies: {
              comments: [
                {
                  id: 'r4',
                  snippet: {
                    authorDisplayName: 'Anderer Fan',
                    authorChannelId: { value: 'UC_OTHER' },
                    textDisplay: 'Stimmt',
                    publishedAt: '2026-12-16T09:30:00Z',
                  },
                },
              ],
            },
          },
        ],
      });
    }
    throw new Error(`unexpected ${url}`);
  };

  const stats = await collectComments({
    youtubeToken: 'yt-tok',
    instagramToken: '',
    fetchImpl,
    channelId: 'UC1',
    tiktokAccount: 'pumperpapst',
    enabled: { youtube: true, instagram: true, tiktok: true },
    tiktokCollector: async () => ({ comments: [], warning: null }),
  });

  expect(stats.youtube.warning).toBeNull();
  expect(stats.youtube.comments.map((c) => c.id)).toEqual(['c4', 'c1']);
  expect(stats.youtube.comments[1]).toEqual({
    id: 'c1',
    platform: 'youtube',
    author: 'Fan Eins',
    text: 'Erste Predigt!',
    publishedAt: '2026-12-15T10:00:00Z',
    likeCount: 4,
    videoTitle: 'Predigt 001',
    videoUrl: 'https://www.youtube.com/watch?v=vidA',
    commentUrl: 'https://www.youtube.com/watch?v=vidA&lc=c1',
  });
  expect(stats.instagram.warning).toContain('Instagram token unavailable');
  expect(stats.instagram.comments).toEqual([]);
  expect(stats.tiktok.comments).toEqual([]);
  expect(stats.tiktok.warning).toBeNull();
});

it('lists open Instagram comments and skips media without comments', async () => {
  const seen: string[] = [];
  const fetchImpl: FetchLike = async (input) => {
    const url = new URL(input);
    seen.push(url.pathname);
    if (url.pathname.endsWith('/me/assigned_instagram_accounts')) {
      return jsonResponse({ data: [{ id: 'IG1', username: 'pumperpapst' }] });
    }
    if (url.pathname.endsWith('/IG1/media')) {
      return jsonResponse({
        data: [
          {
            id: 'm1',
            permalink: 'https://www.instagram.com/reel/one/',
            caption: 'Predigt 001\nZeile zwei',
            timestamp: '2026-12-16T09:27:10+0000',
            comments_count: 3,
          },
          {
            id: 'm2',
            permalink: 'https://www.instagram.com/reel/two/',
            caption: 'Ohne Kommentare',
            timestamp: '2026-12-16T10:00:00+0000',
            comments_count: 0,
          },
        ],
      });
    }
    if (url.pathname.endsWith('/m1/comments')) {
      return jsonResponse({
        data: [
          {
            id: 'c10',
            text: 'Antwort erhalten',
            username: 'fan',
            timestamp: '2026-12-16T11:00:00+0000',
            like_count: 5,
          },
          {
            id: 'c11',
            text: 'Eigener IG Kommentar',
            username: 'pumperpapst',
            timestamp: '2026-12-16T11:01:00+0000',
            like_count: 0,
          },
          {
            id: 'c12',
            text: 'Noch offen IG',
            username: 'viewer',
            timestamp: '2026-12-16T12:00:00+0000',
            like_count: 2,
          },
        ],
      });
    }
    if (url.pathname.endsWith('/c10/replies')) {
      return jsonResponse({
        data: [
          {
            id: 'r10',
            username: 'pumperpapst',
            text: 'Wheymen',
            timestamp: '2026-12-16T11:30:00+0000',
          },
        ],
      });
    }
    if (url.pathname.endsWith('/c12/replies')) {
      return jsonResponse({
        data: [
          { id: 'r12', username: 'someone', text: 'Stimmt', timestamp: '2026-12-16T12:30:00+0000' },
        ],
      });
    }
    throw new Error(`unexpected ${url}`);
  };

  const stats = await collectComments({
    youtubeToken: '',
    instagramToken: 'ig-tok',
    fetchImpl,
    channelId: 'UC1',
    tiktokAccount: 'pumperpapst',
    enabled: { youtube: true, instagram: true, tiktok: true },
    tiktokCollector: async () => ({ comments: [], warning: null }),
  });

  expect(stats.instagram.warning).toBeNull();
  expect(stats.instagram.comments.map((c) => c.id)).toEqual(['c12']);
  expect(stats.instagram.comments[0]).toEqual({
    id: 'c12',
    platform: 'instagram',
    author: 'viewer',
    text: 'Noch offen IG',
    publishedAt: '2026-12-16T12:00:00+0000',
    likeCount: 2,
    videoTitle: 'Predigt 001\nZeile zwei',
    videoUrl: 'https://www.instagram.com/reel/one/',
    commentUrl: 'https://www.instagram.com/reel/one/',
  });
  expect(seen.some((path) => path.includes('/m2/comments'))).toBe(false);
  expect(stats.youtube.warning).toContain('YouTube token unavailable');
});

it('picks the channel Instagram account when the token covers several accounts', async () => {
  const seen: string[] = [];
  const fetchImpl: FetchLike = async (input) => {
    const url = new URL(input);
    seen.push(url.pathname);
    if (url.pathname.endsWith('/me/assigned_instagram_accounts')) {
      return jsonResponse({
        data: [
          { id: 'IG1', username: 'pumperpapst' },
          { id: 'IG2', username: 'wissenswalter' },
        ],
      });
    }
    if (url.pathname.endsWith('/IG2/media')) {
      return jsonResponse({
        data: [
          {
            id: 'm9',
            permalink: 'https://www.instagram.com/reel/nine/',
            caption: 'Tür-Effekt',
            timestamp: '2026-12-21T10:38:50+0000',
            comments_count: 1,
          },
        ],
      });
    }
    if (url.pathname.endsWith('/m9/comments')) {
      return jsonResponse({
        data: [
          {
            id: 'c90',
            text: 'Stimmt',
            username: 'fan',
            timestamp: '2026-12-21T11:00:00+0000',
            like_count: 1,
          },
          {
            id: 'c91',
            text: 'Eigener Kommentar',
            username: 'wissenswalter',
            timestamp: '2026-12-21T11:01:00+0000',
            like_count: 0,
          },
        ],
      });
    }
    if (url.pathname.endsWith('/c90/replies')) {
      return jsonResponse({ data: [] });
    }
    throw new Error(`unexpected ${url}`);
  };

  const stats = await collectComments({
    youtubeToken: null,
    instagramToken: 'ig-tok',
    fetchImpl,
    channelId: 'UC1',
    tiktokAccount: 'wissenswalter',
    instagramAccount: 'wissenswalter',
    enabled: { youtube: false, instagram: true, tiktok: false },
    tiktokCollector: async () => ({ comments: [], warning: null }),
  });

  expect(stats.instagram.warning).toBeNull();
  expect(stats.instagram.comments.map((c) => c.id)).toEqual(['c90']);
  expect(seen.some((path) => path.startsWith('/IG1'))).toBe(false);
});

it('reports per-platform warnings when tokens are missing and never throws', async () => {
  const fetchImpl: FetchLike = async () => {
    throw new Error('should not fetch');
  };

  const stats = await collectComments({
    youtubeToken: null,
    instagramToken: null,
    fetchImpl,
    channelId: 'UC1',
    tiktokAccount: 'pumperpapst',
    enabled: { youtube: true, instagram: true, tiktok: true },
    tiktokCollector: async () => ({ comments: [], warning: 'TikTok token unavailable' }),
  });

  expect(stats.youtube.comments).toEqual([]);
  expect(stats.youtube.warning).toContain('YouTube token unavailable');
  expect(stats.instagram.comments).toEqual([]);
  expect(stats.instagram.warning).toContain('Instagram token unavailable');
  expect(stats.tiktok.warning).toContain('TikTok token unavailable');
});

it('includes TikTok comments from the TikTok collector', async () => {
  const fetchImpl: FetchLike = async () => {
    throw new Error('should not fetch');
  };
  const stats = await collectComments({
    youtubeToken: null,
    instagramToken: null,
    fetchImpl,
    channelId: 'UC1',
    tiktokAccount: 'pumperpapst',
    enabled: { youtube: true, instagram: true, tiktok: true },
    tiktokCollector: async () => ({
      comments: [
        {
          id: 'tt1',
          platform: 'tiktok',
          author: 'ys.mdr76',
          text: 'kranker shi',
          publishedAt: '2026-12-19T15:33:22.000Z',
          likeCount: 1,
          videoTitle: 'Gain und Able',
          videoUrl: 'https://www.tiktok.com/@pumperpapst/video/7721014340132064534',
          commentUrl: 'https://www.tiktok.com/@pumperpapst/video/7721014340132064534',
          videoId: '7721014340132064534',
        },
      ],
      warning: null,
    }),
  });

  expect(stats.tiktok.warning).toBeNull();
  expect(stats.tiktok.comments.map((c) => c.id)).toEqual(['tt1']);
});

it('keeps other comments when one Instagram comments call fails and redacts tokens', async () => {
  const fetchImpl: FetchLike = async (input) => {
    const url = new URL(input);
    if (url.pathname.endsWith('/me/assigned_instagram_accounts')) {
      return jsonResponse({ data: [{ id: 'IG1', username: 'pumperpapst' }] });
    }
    if (url.pathname.endsWith('/IG1/media')) {
      return jsonResponse({
        data: [
          { id: 'm1', permalink: 'https://ig/1', caption: 'A', comments_count: 1 },
          { id: 'm2', permalink: 'https://ig/2', caption: 'B', comments_count: 1 },
        ],
      });
    }
    if (url.pathname.endsWith('/m1/comments')) {
      return jsonResponse({ error: { message: 'bad ig-tok' } }, 400);
    }
    if (url.pathname.endsWith('/m2/comments')) {
      return jsonResponse({
        data: [
          {
            id: 'c2',
            text: 'Offen',
            username: 'viewer',
            timestamp: '2026-12-16T12:00:00+0000',
            like_count: 0,
          },
        ],
      });
    }
    if (url.pathname.endsWith('/c2/replies')) return jsonResponse({ data: [] });
    throw new Error(`unexpected ${url}`);
  };

  const stats = await collectComments({
    youtubeToken: null,
    instagramToken: 'ig-tok',
    fetchImpl,
    channelId: 'UC1',
    tiktokAccount: 'pumperpapst',
    enabled: { youtube: true, instagram: true, tiktok: true },
    tiktokCollector: async () => ({ comments: [], warning: null }),
  });

  expect(stats.instagram.comments.map((c) => c.id)).toEqual(['c2']);
  expect(stats.instagram.warning).toContain('m1');
  expect(stats.instagram.warning).not.toContain('ig-tok');
  expect(JSON.stringify(stats)).not.toContain('ig-tok');
});

it('skips disabled platforms without reading tokens, fetching, or calling the TikTok collector', async () => {
  let fetched = false;
  let tiktokCalled = false;
  const stats = await collectComments({
    youtubeToken: null,
    instagramToken: null,
    channelId: 'UC1',
    tiktokAccount: 'pumperpapst',
    enabled: { youtube: false, instagram: false, tiktok: false },
    fetchImpl: async () => {
      fetched = true;
      throw new Error('should not fetch');
    },
    tiktokCollector: async () => {
      tiktokCalled = true;
      return { comments: [], warning: 'should not run' };
    },
  });

  expect(stats).toEqual({
    youtube: { comments: [], warning: null },
    instagram: { comments: [], warning: null },
    tiktok: { comments: [], warning: null },
  });
  expect(fetched).toBe(false);
  expect(tiktokCalled).toBe(false);
});
