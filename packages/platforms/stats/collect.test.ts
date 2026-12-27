import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tempDir } from '@youtube-factory/pipeline/testing/temp-dir';
import { expect, it } from 'vitest';
import { resolveChannel } from '../channels/config';
import type { ChannelInfo, RawChannelConfig } from '../channels/types';
import type { FetchLike } from '../youtube/client';
import { collectDashboard } from './collect';
import { embedResponse } from './tiktok-embed-fixture';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status });
}

function fixtureRoot(
  historyLines: unknown[] = [],
  targetsContent: string | null = '[]',
  tiktokHistory: unknown[] = [],
): string {
  const root = tempDir('dashboard-');
  mkdirSync(join(root, 'content', 'promo'), { recursive: true });
  writeFileSync(
    join(root, 'content', 'promo', 'history.jsonl'),
    historyLines.map((line) => JSON.stringify(line)).join('\n') + (historyLines.length ? '\n' : ''),
  );
  writeFileSync(join(root, 'content', 'promo', 'config.json'), '{}');
  if (targetsContent !== null) {
    writeFileSync(join(root, 'content', 'promo', 'targets.json'), targetsContent);
  }
  if (tiktokHistory.length > 0) {
    mkdirSync(join(root, 'content', 'tiktok'), { recursive: true });
    writeFileSync(
      join(root, 'content', 'tiktok', 'history.jsonl'),
      `${tiktokHistory.map((line) => JSON.stringify(line)).join('\n')}\n`,
    );
  }
  return root;
}

function tempSharedSecrets(): string {
  return tempDir('shared-secrets-');
}

function fixtureChannel(root: string, patch: Partial<RawChannelConfig> = {}): ChannelInfo {
  return resolveChannel({
    projectRoot: root,
    config: {
      slug: 'pumper-papst',
      name: 'Pumper Papst',
      youtube: { channelId: 'UC1', status: 'done' },
      instagram: { account: 'pumperpapst', status: 'done' },
      tiktok: { account: 'pumperpapst', status: 'done' },
      ...patch,
    },
  });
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
    channel: fixtureChannel(root),

    sharedSecretsDir: tempSharedSecrets(),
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
    channel: fixtureChannel(root),

    sharedSecretsDir: tempSharedSecrets(),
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
    channel: fixtureChannel(root),

    sharedSecretsDir: tempSharedSecrets(),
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
    `${JSON.stringify({
      kind: 'publish',
      at: '2026-12-16T14:33:00.145Z',
      episodeId: '001',
      videoId: '7719909067963043094',
      permalink: 'https://www.tiktok.com/@pumperpapst/video/7719909067963043094',
      caption: 'Predigt 001',
    })}\n`,
  );
  const fetchImpl: FetchLike = async (input) => {
    const url = new URL(input);
    if (url.hostname === 'www.tiktok.com' && url.pathname === '/@pumperpapst') {
      return tiktokPage({
        'webapp.user-detail': {
          userInfo: {
            user: {
              uniqueId: 'pumperpapst',
              nickname: 'Pumper Papst',
              signature: '',
              avatarLarger: null,
            },
            stats: { followerCount: 4, followingCount: 0, heartCount: 2, videoCount: 1 },
          },
        },
      });
    }
    if (url.hostname === 'www.tiktok.com' && url.pathname === '/api/comment/list/') {
      return jsonResponse({ status_code: 0, comments: [], has_more: 0, cursor: 20 });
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
              stats: {
                playCount: 31,
                diggCount: 2,
                commentCount: 0,
                shareCount: 0,
                collectCount: '0',
              },
            },
          },
        },
      });
    }
    if (url.pathname === '/embed/@pumperpapst') return embedResponse('pumperpapst', []);
    throw new Error(`unexpected ${url}`);
  };

  const data = await collectDashboard({
    channel: fixtureChannel(root),

    sharedSecretsDir: tempSharedSecrets(),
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

it('collects unanswered comments for YouTube, Instagram and TikTok', async () => {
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
            {
              id: 'm1',
              permalink: 'https://ig/1',
              caption: 'Reel',
              timestamp: '2026-12-16T10:00:00+0000',
              comments_count: 1,
            },
          ],
        });
      }
      return jsonResponse({ data: [] });
    }
    if (url.pathname.endsWith('/m1/comments')) {
      return jsonResponse({
        data: [
          {
            id: 'ic1',
            text: 'IG offen',
            username: 'viewer',
            timestamp: '2026-12-16T12:00:00+0000',
            like_count: 0,
          },
        ],
      });
    }
    if (url.pathname.endsWith('/ic1/replies')) return jsonResponse({ data: [] });
    if (url.pathname === '/embed/@pumperpapst') return embedResponse('pumperpapst', []);
    throw new Error(`unexpected ${url}`);
  };

  const data = await collectDashboard({
    channel: fixtureChannel(root),

    sharedSecretsDir: tempSharedSecrets(),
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
  expect(data.comments?.tiktok.comments).toEqual([]);
  expect(data.comments?.tiktok.warning).toBeNull();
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
      channel: fixtureChannel(root),

      sharedSecretsDir: tempSharedSecrets(),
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

it('never collects todo platforms even with stale tokens and history on disk', async () => {
  const root = fixtureRoot([decision], '[]', [
    {
      kind: 'publish',
      at: '2026-12-16T14:33:00.145Z',
      episodeId: '001',
      videoId: '7719909067963043094',
      permalink: 'https://www.tiktok.com/@pumperpapst/video/7719909067963043094',
      caption: 'Predigt 001',
    },
  ]);
  mkdirSync(join(root, '.secrets'), { recursive: true });
  writeFileSync(join(root, '.secrets', 'instagram-token.txt'), 'stale-ig-token');
  const fetchedUrls: string[] = [];
  const fetchImpl: FetchLike = async (input) => {
    const url = new URL(input);
    fetchedUrls.push(url.toString());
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
  const channel = fixtureChannel(root, {
    instagram: { account: 'pumperpapst', status: 'todo' },
    tiktok: { account: 'pumperpapst', status: 'todo' },
  });

  const data = await collectDashboard({
    channel,
    sharedSecretsDir: tempSharedSecrets(),
    fetchImpl,
    getYouTubeToken: async () => 'yt-tok',
  });

  expect(data.instagram).toBeNull();
  expect(data.tiktok).toBeNull();
  expect(data.errors.instagram).toBeNull();
  expect(data.errors.tiktok).toBeNull();
  expect(data.comments?.instagram).toEqual({ comments: [], warning: null });
  expect(data.comments?.tiktok).toEqual({ comments: [], warning: null });
  expect(data.youtube?.channel.title).toBe('Pumper Papst');
  expect(
    fetchedUrls.some((url) => url.includes('graph.facebook.com') || url.includes('tiktok.com')),
  ).toBe(false);
});

it('skips promo when content/promo/config.json is missing', async () => {
  const root = fixtureRoot([decision]);
  rmSync(join(root, 'content', 'promo', 'config.json'));
  const channel = fixtureChannel(root, {
    instagram: { account: 'pumperpapst', status: 'todo' },
    tiktok: { account: 'pumperpapst', status: 'todo' },
  });

  const data = await collectDashboard({
    channel,
    sharedSecretsDir: tempSharedSecrets(),
    fetchImpl: async () => {
      throw new Error('unexpected fetch');
    },
    getYouTubeToken: async () => {
      throw new Error('no yt token');
    },
  });

  expect(data.promo).toBeNull();
  expect(data.errors.promo).toBeNull();
  expect(data.errors.youtube).toContain('no yt token');
});

function freshStore(accessToken: string): string {
  return JSON.stringify({
    clientId: 'client-id',
    clientSecret: 'client-secret',
    refreshToken: 'refresh-token',
    accessToken,
    accessTokenExpiresAt: new Date(Date.now() + 3_600_000).toISOString(),
    scope: 'https://www.googleapis.com/auth/youtube.force-ssl',
  });
}

it('resolves the YouTube read token own → shared → YOUTUBE_TOKEN_FILE override', async () => {
  const root = fixtureRoot();
  const shared = tempSharedSecrets();
  mkdirSync(join(root, '.secrets'), { recursive: true });
  const ownPath = join(root, '.secrets', 'youtube-oauth.json');
  const sharedPath = join(shared, 'youtube-oauth.json');
  writeFileSync(sharedPath, freshStore('shared-tok'));
  writeFileSync(ownPath, freshStore('own-tok'));
  const envPath = join(tempSharedSecrets(), 'env-oauth.json');
  writeFileSync(envPath, freshStore('env-tok'));
  const channel = fixtureChannel(root, {
    instagram: { account: 'pumperpapst', status: 'todo' },
    tiktok: { account: 'pumperpapst', status: 'todo' },
  });

  const capturedTokens: string[] = [];
  const fetchImpl: FetchLike = async (input, init) => {
    const url = new URL(input);
    const auth = new Headers(init?.headers).get('Authorization');
    if (auth) capturedTokens.push(auth);
    if (url.hostname === 'www.googleapis.com' && url.pathname.endsWith('/channels')) {
      return jsonResponse({
        items: [
          {
            id: 'UC1',
            snippet: { title: 'T' },
            statistics: { subscriberCount: '0', viewCount: '0', videoCount: '0' },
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

  const run = async () => {
    capturedTokens.length = 0;
    await collectDashboard({ channel, sharedSecretsDir: shared, fetchImpl });
    return capturedTokens;
  };

  try {
    expect((await run()).every((auth) => auth === 'Bearer own-tok')).toBe(true);
    expect(capturedTokens.length).toBeGreaterThan(0);

    rmSync(ownPath);
    const sharedRun = await run();
    expect(sharedRun.length).toBeGreaterThan(0);
    expect(sharedRun.every((auth) => auth === 'Bearer shared-tok')).toBe(true);

    const previous = process.env.YOUTUBE_TOKEN_FILE;
    process.env.YOUTUBE_TOKEN_FILE = envPath;
    try {
      const envRun = await run();
      expect(envRun.length).toBeGreaterThan(0);
      expect(envRun.every((auth) => auth === 'Bearer env-tok')).toBe(true);
    } finally {
      if (previous === undefined) delete process.env.YOUTUBE_TOKEN_FILE;
      else process.env.YOUTUBE_TOKEN_FILE = previous;
    }
  } finally {
    if (process.env.YOUTUBE_TOKEN_FILE === envPath) delete process.env.YOUTUBE_TOKEN_FILE;
  }
});

it('reports shared tokens left in the old factory path with both paths named', async () => {
  const root = fixtureRoot();
  const shared = tempSharedSecrets();
  const legacy = tempSharedSecrets();
  writeFileSync(join(legacy, 'youtube-oauth.json'), freshStore('legacy-tok'));
  const previous = process.env.YOUTUBE_TOKEN_FILE;
  delete process.env.YOUTUBE_TOKEN_FILE;
  const channel = fixtureChannel(root, {
    instagram: { account: 'pumperpapst', status: 'todo' },
    tiktok: { account: 'pumperpapst', status: 'todo' },
  });
  try {
    const data = await collectDashboard({
      channel,
      sharedSecretsDir: shared,
      legacySharedSecretsDir: legacy,
      fetchImpl: async () => {
        throw new Error('no network expected');
      },
    });
    expect(data.errors.youtube).toContain(shared);
    expect(data.errors.youtube).toContain(legacy);
    expect(data.errors.youtube).toContain('youtube-oauth.json');
  } finally {
    if (previous !== undefined) process.env.YOUTUBE_TOKEN_FILE = previous;
  }
});
