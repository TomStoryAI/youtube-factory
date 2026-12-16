import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import type { FetchLike } from '../instagram/config';
import { collectDashboard } from './collect';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status });
}

function fixtureRoot(
  historyLines: unknown[] = [],
  targetsContent: string | null = '[]',
  tiktokHistory: unknown[] = [],
): string {
  const root = mkdtempSync(join(tmpdir(), 'dashboard-'));
  mkdirSync(join(root, 'content', 'promo'), { recursive: true });
  writeFileSync(
    join(root, 'content', 'promo', 'history.jsonl'),
    historyLines.map((line) => JSON.stringify(line)).join('\n') + (historyLines.length ? '\n' : ''),
  );
  if (targetsContent !== null) {
    writeFileSync(join(root, 'content', 'promo', 'targets.json'), targetsContent);
  }
  if (tiktokHistory.length > 0) {
    mkdirSync(join(root, 'content', 'tiktok'), { recursive: true });
    writeFileSync(
      join(root, 'content', 'tiktok', 'history.jsonl'),
      tiktokHistory.map((line) => JSON.stringify(line)).join('\n') + '\n',
    );
  }
  return root;
}

function tiktokPage(scope: Record<string, unknown>): Response {
  return new Response(
    `<html><script id="__UNIVERSAL_DATA_FOR_REHYDRATION__" type="application/json">${JSON.stringify(
      { __DEFAULT_SCOPE__: scope },
    )}</script></html>`,
    { status: 200, headers: { 'Content-Type': 'text/html' } },
  );
}

const decision = {
  kind: 'decision',
  at: '2026-12-15T10:00:00Z',
  entryId: 'a',
  videoId: 'v1',
  verdict: 'approve',
  proposedText: 'Wheymen',
  finalText: 'Wheymen',
  commentId: 'c1',
};
const statsRecord = {
  kind: 'stats',
  at: '2026-12-16T08:00:00Z',
  commentId: 'c1',
  likeCount: 4,
  replyCount: 2,
};

it('keeps Instagram and promo rows when YouTube fails', async () => {
  const root = fixtureRoot([decision, statsRecord]);
  const fetchImpl: FetchLike = async (input) => {
    const url = new URL(input);
    if (url.hostname === 'www.googleapis.com') {
      return jsonResponse({ error: { message: 'bad token' } }, 401);
    }
    if (url.pathname.endsWith('/me/assigned_instagram_accounts')) {
      return jsonResponse({ data: [{ id: 'IG1', username: 'pumperpapst' }] });
    }
    if (url.pathname.endsWith('/IG1')) {
      return jsonResponse({
        username: 'pumperpapst',
        followers_count: 1,
        follows_count: 0,
        media_count: 1,
        biography: '',
        profile_picture_url: null,
      });
    }
    if (url.pathname.endsWith('/IG1/media')) {
      return jsonResponse({ data: [] });
    }
    throw new Error(`unexpected ${url}`);
  };

  const data = await collectDashboard({
    root,
    fetchImpl,
    now: () => new Date('2026-12-16T12:00:00Z'),
    getYouTubeToken: async () => 'yt-tok',
    readInstagramToken: () => 'ig-tok',
  });

  expect(data.youtube).toBeNull();
  expect(data.errors.youtube).toContain('YouTube API 401');
  expect(data.errors.youtube).toContain('bad token');
  expect(data.instagram?.profile.username).toBe('pumperpapst');
  expect(data.errors.instagram).toBeNull();
  expect(data.promo?.comments).toEqual([
    {
      commentId: 'c1',
      videoId: 'v1',
      videoTitle: 'v1',
      videoUrl: 'https://www.youtube.com/watch?v=v1',
      text: 'Wheymen',
      likes: 4,
      replies: 2,
      live: false,
    },
  ]);
  expect(data.promo?.warnings.length).toBeGreaterThan(0);
  expect(data.generatedAt).toBe('2026-12-16T12:00:00.000Z');
  expect(data.cached).toBe(false);
  expect(JSON.stringify(data)).not.toContain('yt-tok');
  expect(JSON.stringify(data)).not.toContain('ig-tok');
});

it('reports a missing Instagram token without breaking YouTube or promo', async () => {
  const root = fixtureRoot([decision]);
  const fetchImpl: FetchLike = async (input) => {
    const url = new URL(input);
    if (url.hostname === 'www.googleapis.com' && url.pathname.endsWith('/channels')) {
      return jsonResponse({
        items: [
          {
            id: 'UC1',
            snippet: { title: 'Pumper Papst' },
            statistics: { subscriberCount: '5', viewCount: '100', videoCount: '0' },
            contentDetails: { relatedPlaylists: { uploads: 'UU1' } },
          },
        ],
      });
    }
    if (url.hostname === 'www.googleapis.com' && url.pathname.endsWith('/playlistItems')) {
      return jsonResponse({ items: [] });
    }
    throw new Error(`unexpected ${url}`);
  };

  const data = await collectDashboard({
    root,
    fetchImpl,
    now: () => new Date('2026-12-16T12:00:00Z'),
    getYouTubeToken: async () => 'yt-tok',
  });

  expect(data.errors.instagram).toContain('Instagram token missing');
  expect(data.instagram).toBeNull();
  expect(data.youtube?.channel.title).toBe('Pumper Papst');
  expect(data.promo?.comments[0].commentId).toBe('c1');
});

it('redacts tokens echoed by API errors including promo warnings', async () => {
  const root = fixtureRoot([decision]);
  const fetchImpl: FetchLike = async (input) => {
    const url = new URL(input);
    if (url.hostname === 'www.googleapis.com') {
      return jsonResponse({ error: { message: 'bad yt-secret' } }, 401);
    }
    return jsonResponse({ error: { message: 'bad ig-secret' } }, 400);
  };

  const data = await collectDashboard({
    root,
    fetchImpl,
    now: () => new Date('2026-12-16T12:00:00Z'),
    getYouTubeToken: async () => 'yt-secret',
    readInstagramToken: () => 'ig-secret',
  });

  const serialized = JSON.stringify(data);
  expect(serialized).not.toContain('yt-secret');
  expect(serialized).not.toContain('ig-secret');
  expect(data.errors.youtube).toContain('[redacted]');
  expect(data.errors.instagram).toContain('[redacted]');
  expect(data.promo?.warnings.join(' ')).toContain('[redacted]');
});

it('collects TikTok stats even when YouTube and Instagram fail', async () => {
  const root = fixtureRoot();
  mkdirSync(join(root, 'content', 'tiktok'), { recursive: true });
  writeFileSync(
    join(root, 'content', 'tiktok', 'history.jsonl'),
    JSON.stringify({
      kind: 'publish',
      at: '2026-12-16T14:33:00.145Z',
      episodeId: '001',
      videoId: '7719909067963043094',
      permalink: 'https://www.tiktok.com/@pumperpapst/video/7719909067963043094',
      caption: 'Predigt 001',
    }) + '\n',
  );
  const fetchImpl: FetchLike = async (input) => {
    const url = new URL(input);
    if (url.hostname === 'www.tiktok.com' && url.pathname === '/@pumperpapst') {
      return tiktokPage({
        'webapp.user-detail': {
          userInfo: {
            user: { uniqueId: 'pumperpapst', nickname: 'Pumper Papst', signature: '', avatarLarger: null },
            stats: { followerCount: 4, followingCount: 0, heartCount: 2, videoCount: 1 },
          },
        },
      });
    }
    if (url.hostname === 'www.tiktok.com' && url.pathname.endsWith('/video/7719909067963043094')) {
      return tiktokPage({
        'webapp.video-detail': {
          statusCode: 0,
          itemInfo: {
            itemStruct: {
              id: '7719909067963043094',
              desc: 'Predigt 001',
              createTime: '1797431404',
              video: { cover: 'https://cdn/cover.jpg' },
              stats: { playCount: 31, diggCount: 2, commentCount: 0, shareCount: 0, collectCount: '0' },
            },
          },
        },
      });
    }
    throw new Error(`unexpected ${url}`);
  };

  const data = await collectDashboard({
    root,
    fetchImpl,
    now: () => new Date('2026-12-16T12:00:00Z'),
    getYouTubeToken: async () => {
      throw new Error('no yt token');
    },
    readInstagramToken: () => '',
  });

  expect(data.youtube).toBeNull();
  expect(data.tiktok?.profile.followers).toBe(4);
  expect(data.tiktok?.videos[0]).toMatchObject({
    videoId: '7719909067963043094',
    views: 31,
    likes: 2,
    comments: 0,
    shares: 0,
    saves: 0,
  });
  expect(data.errors.tiktok).toBeNull();
});

it('collects unanswered comments for YouTube and Instagram and warns about TikTok', async () => {
  const root = fixtureRoot();
  const fetchImpl: FetchLike = async (input) => {
    const url = new URL(input);
    if (url.hostname === 'www.googleapis.com' && url.pathname.endsWith('/channels')) {
      return jsonResponse({
        items: [
          {
            id: 'UC1',
            snippet: { title: 'Pumper Papst' },
            statistics: { subscriberCount: '5', viewCount: '100', videoCount: '1' },
            contentDetails: { relatedPlaylists: { uploads: 'UU1' } },
          },
        ],
      });
    }
    if (url.hostname === 'www.googleapis.com' && url.pathname.endsWith('/playlistItems')) {
      return jsonResponse({ items: [{ contentDetails: { videoId: 'vid1' } }] });
    }
    if (url.hostname === 'www.googleapis.com' && url.pathname.endsWith('/videos')) {
      return jsonResponse({
        items: [
          {
            id: 'vid1',
            snippet: { title: 'Predigt 001', publishedAt: '2026-12-16T10:00:00Z' },
            statistics: { viewCount: '100', likeCount: '5', commentCount: '1' },
          },
        ],
      });
    }
    if (url.hostname === 'www.googleapis.com' && url.pathname.endsWith('/commentThreads')) {
      return jsonResponse({
        items: [
          {
            snippet: {
              topLevelComment: {
                id: 'yc1',
                snippet: {
                  videoId: 'vid1',
                  authorDisplayName: 'Fan',
                  authorChannelId: { value: 'UC_FAN' },
                  textDisplay: 'Offen!',
                  publishedAt: '2026-12-16T11:00:00Z',
                  likeCount: 1,
                },
              },
              totalReplyCount: 0,
            },
          },
        ],
      });
    }
    if (url.pathname.endsWith('/me/assigned_instagram_accounts')) {
      return jsonResponse({ data: [{ id: 'IG1', username: 'pumperpapst' }] });
    }
    if (url.pathname.endsWith('/IG1')) {
      return jsonResponse({
        username: 'pumperpapst',
        followers_count: 1,
        follows_count: 0,
        media_count: 1,
        biography: '',
        profile_picture_url: null,
      });
    }
    if (url.pathname.endsWith('/IG1/media')) {
      if (url.searchParams.get('fields')?.includes('comments_count')) {
        return jsonResponse({
          data: [
            { id: 'm1', permalink: 'https://ig/1', caption: 'Reel', timestamp: '2026-12-16T10:00:00+0000', comments_count: 1 },
          ],
        });
      }
      return jsonResponse({ data: [] });
    }
    if (url.pathname.endsWith('/m1/comments')) {
      return jsonResponse({
        data: [
          { id: 'ic1', text: 'IG offen', username: 'viewer', timestamp: '2026-12-16T12:00:00+0000', like_count: 0 },
        ],
      });
    }
    if (url.pathname.endsWith('/ic1/replies')) return jsonResponse({ data: [] });
    throw new Error(`unexpected ${url}`);
  };

  const data = await collectDashboard({
    root,
    fetchImpl,
    now: () => new Date('2026-12-16T12:00:00Z'),
    getYouTubeToken: async () => 'yt-tok',
    readInstagramToken: () => 'ig-tok',
  });

  expect(data.errors.comments).toBeNull();
  expect(data.comments?.youtube.warning).toBeNull();
  expect(data.comments?.youtube.comments.map((c) => c.id)).toEqual(['yc1']);
  expect(data.comments?.instagram.warning).toBeNull();
  expect(data.comments?.instagram.comments.map((c) => c.id)).toEqual(['ic1']);
  expect(data.comments?.tiktok.comments).toBeNull();
  expect(data.comments?.tiktok.warning).toMatch(/TikTok.*not checked/i);
  expect(data.errors.youtube).toBeNull();
  expect(data.errors.instagram).toBeNull();
  expect(JSON.stringify(data)).not.toContain('yt-tok');
  expect(JSON.stringify(data)).not.toContain('ig-tok');
});

it('falls back to videoId when targets.json is missing or malformed while YouTube token is unavailable', async () => {
  for (const targetsContent of [null, '{ not json']) {
    const root = fixtureRoot([decision, statsRecord], targetsContent);
    const fetchImpl: FetchLike = async () => {
      throw new Error('unexpected fetch');
    };

    const data = await collectDashboard({
      root,
      fetchImpl,
      now: () => new Date('2026-12-16T12:00:00Z'),
      getYouTubeToken: async () => {
        throw new Error('refresh token expired');
      },
      readInstagramToken: () => 'ig-secret',
    });

    expect(data.youtube).toBeNull();
    expect(data.errors.youtube).toContain('refresh token expired');
    expect(data.instagram).toBeNull();
    expect(data.promo?.comments).toEqual([
      {
        commentId: 'c1',
        videoId: 'v1',
        videoTitle: 'v1',
        videoUrl: 'https://www.youtube.com/watch?v=v1',
        text: 'Wheymen',
        likes: 4,
        replies: 2,
        live: false,
      },
    ]);
    expect(data.promo?.warnings.join(' ')).toContain('YouTube token unavailable');
    expect(JSON.stringify(data)).not.toContain('ig-secret');
  }
});
