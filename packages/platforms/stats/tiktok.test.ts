import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tempDir } from '@youtube-factory/pipeline/testing/temp-dir';
import { expect, it } from 'vitest';
import type { FetchLike } from '../youtube/client';
import { collectTikTokStats } from './tiktok';
import { embedResponse } from './tiktok-embed-fixture';

function pageResponse(scope: Record<string, unknown>, status = 200): Response {
  const html = `<!doctype html><html><head><script id="__UNIVERSAL_DATA_FOR_REHYDRATION__" type="application/json">${JSON.stringify(
    { __DEFAULT_SCOPE__: scope },
  )}</script></head><body>ok</body></html>`;
  return new Response(html, { status, headers: { 'Content-Type': 'text/html' } });
}

function fixtureRoot(
  history: unknown[],
  config: string | null = '{"account":"pumperpapst"}',
): string {
  const root = tempDir('tiktok-stats-');
  mkdirSync(join(root, 'content', 'tiktok'), { recursive: true });
  writeFileSync(
    join(root, 'content', 'tiktok', 'history.jsonl'),
    history.map((line) => JSON.stringify(line)).join('\n') + (history.length ? '\n' : ''),
  );
  if (config !== null) writeFileSync(join(root, 'content', 'tiktok', 'config.json'), config);
  return root;
}

const publishOld = {
  kind: 'publish',
  at: '2026-12-16T14:33:00.145Z',
  episodeId: '001',
  slug: 'die-arche-des-bizeps',
  videoId: '7719909067963043094',
  permalink: 'https://www.tiktok.com/@pumperpapst/video/7719909067963043094',
  username: 'pumperpapst',
  caption: 'Predigt 001 Caption',
};
const publishNew = {
  kind: 'publish',
  at: '2026-12-16T14:36:59.060Z',
  episodeId: '002',
  slug: 'broses-und-die-kreatinisierung-der-muskeln',
  videoId: '7719910824998980886',
  permalink: 'https://www.tiktok.com/@pumperpapst/video/7719910824998980886',
  username: 'pumperpapst',
  caption: 'Predigt 002 Caption',
};

const profileScope = {
  'webapp.user-detail': {
    statusCode: 0,
    userInfo: {
      user: {
        uniqueId: 'pumperpapst',
        nickname: 'Pumper Papst',
        signature: 'Keine Pose. Nur Hingabe.',
        avatarLarger: 'https://cdn/avatar.jpg',
      },
      stats: {
        followerCount: 4,
        followingCount: 0,
        heartCount: 2,
        videoCount: 2,
      },
    },
  },
};

function videoScope(id: string, createTime: string, desc: string) {
  return {
    'webapp.video-detail': {
      statusCode: 0,
      itemInfo: {
        itemStruct: {
          id,
          desc,
          createTime,
          video: { cover: `https://cdn/${id}.jpg`, originCover: `https://cdn/${id}-orig.jpg` },
          stats: {
            diggCount: 2,
            shareCount: '1',
            commentCount: 0,
            playCount: 31,
            collectCount: '3',
          },
        },
      },
    },
  };
}

it('collects TikTok profile and published video stats sorted newest first', async () => {
  const root = fixtureRoot([
    { kind: 'publish-intent', at: '2026-12-16T14:26:05.797Z', episodeId: '001' },
    publishOld,
    publishNew,
    // duplicate publish for the same video: latest record wins
    { ...publishOld, caption: 'Predigt 001 neu' },
  ]);
  const seen: Array<{ url: string; userAgent: string | null }> = [];
  const fetchImpl: FetchLike = async (input, init) => {
    seen.push({ url: input, userAgent: new Headers(init?.headers).get('User-Agent') });
    const url = new URL(input);
    if (url.pathname === '/embed/@pumperpapst') return embedResponse('pumperpapst', []);
    if (url.pathname === '/@pumperpapst') return pageResponse(profileScope);
    if (url.pathname.endsWith('/video/7719909067963043094')) {
      return pageResponse(videoScope('7719909067963043094', '1797431404', 'Predigt 001 Caption'));
    }
    if (url.pathname.endsWith('/video/7719910824998980886')) {
      return pageResponse(videoScope('7719910824998980886', '1797432000', 'Predigt 002 Caption'));
    }
    throw new Error(`unexpected ${input}`);
  };

  const stats = await collectTikTokStats({ root, account: 'pumperpapst', fetchImpl });

  expect(stats.profile).toEqual({
    username: 'pumperpapst',
    nickname: 'Pumper Papst',
    followers: 4,
    following: 0,
    likes: 2,
    videos: 2,
    biography: 'Keine Pose. Nur Hingabe.',
    avatarUrl: 'https://cdn/avatar.jpg',
  });
  expect(stats.videos.map((video) => video.videoId)).toEqual([
    '7719910824998980886',
    '7719909067963043094',
  ]);
  expect(stats.videos[0]).toEqual({
    videoId: '7719910824998980886',
    episodeId: '002',
    permalink: 'https://www.tiktok.com/@pumperpapst/video/7719910824998980886',
    caption: 'Predigt 002 Caption',
    publishedAt: new Date(1797432000 * 1000).toISOString(),
    thumbnailUrl: 'https://cdn/7719910824998980886.jpg',
    views: 31,
    likes: 2,
    comments: 0,
    shares: 1,
    saves: 3,
  });
  expect(stats.videos[1].caption).toBe('Predigt 001 Caption');
  expect(stats.warnings).toEqual([]);
  expect(seen).toHaveLength(4);
  expect(seen.every((entry) => /Mozilla\/5\.0/.test(entry.userAgent ?? ''))).toBe(true);
});

it('keeps a row with null metrics and a warning when a video page fails', async () => {
  const root = fixtureRoot([publishOld, publishNew]);
  const fetchImpl: FetchLike = async (input) => {
    const url = new URL(input);
    if (url.pathname === '/embed/@pumperpapst') return embedResponse('pumperpapst', []);
    if (url.pathname === '/@pumperpapst') return pageResponse(profileScope);
    if (url.pathname.endsWith('/video/7719909067963043094')) return pageResponse(profileScope, 500);
    if (url.pathname.endsWith('/video/7719910824998980886')) {
      return new Response('<html>captcha</html>', { status: 200 });
    }
    throw new Error(`unexpected ${input}`);
  };

  const stats = await collectTikTokStats({ root, account: 'pumperpapst', fetchImpl });

  expect(stats.videos).toHaveLength(2);
  expect(stats.videos.every((video) => video.views === null)).toBe(true);
  expect(stats.videos[0].caption).toBe('Predigt 002 Caption');
  expect(stats.videos[0].publishedAt).toBe('2026-12-16T14:36:59.060Z');
  expect(stats.warnings).toHaveLength(2);
  expect(stats.warnings[0]).toContain('7719909067963043094');
});

it('lists public videos that are missing from the local history', async () => {
  const root = fixtureRoot([
    { kind: 'schedule', episodeId: '002', publishAt: '2026-12-16T14:40:00Z' },
    { ...publishOld, videoId: 'unknown', permalink: '' },
    publishOld,
  ]);
  const fetchImpl: FetchLike = async (input) => {
    const url = new URL(input);
    if (url.pathname === '/embed/@pumperpapst') {
      return embedResponse('pumperpapst', [
        { id: '7719910824998980886', desc: 'Predigt 002 Caption' },
        { id: '7719909067963043094', desc: 'Predigt 001 Caption' },
        { id: '1', desc: 'private', privateItem: true },
      ]);
    }
    if (url.pathname === '/@pumperpapst') return pageResponse(profileScope);
    if (url.pathname.endsWith('/video/7719909067963043094')) {
      return pageResponse(videoScope('7719909067963043094', '1797431404', 'Predigt 001 Caption'));
    }
    if (url.pathname.endsWith('/video/7719910824998980886')) {
      return pageResponse(videoScope('7719910824998980886', '1797432000', 'Predigt 002 Caption'));
    }
    throw new Error(`unexpected ${input}`);
  };

  const stats = await collectTikTokStats({ root, account: 'pumperpapst', fetchImpl });

  expect(stats.videos.map((video) => [video.videoId, video.episodeId, video.views])).toEqual([
    ['7719910824998980886', null, 31],
    ['7719909067963043094', '001', 31],
  ]);
  expect(stats.warnings).toEqual([]);
});

it('says so when the public video list cannot be read', async () => {
  const root = tempDir('tiktok-empty-');
  const fetchImpl: FetchLike = async () => pageResponse(profileScope);

  const stats = await collectTikTokStats({ root, account: 'pumperpapst', fetchImpl });

  expect(stats.profile.username).toBe('pumperpapst');
  expect(stats.videos).toEqual([]);
  expect(stats.warnings).toEqual([
    'TikTok video list @pumperpapst: embed JSON not found; showing only locally logged uploads',
  ]);
});

it('throws a readable error when the profile page has no stats JSON', async () => {
  const root = fixtureRoot([]);
  const fetchImpl: FetchLike = async () => new Response('<html>nope</html>', { status: 200 });

  await expect(collectTikTokStats({ root, account: 'pumperpapst', fetchImpl })).rejects.toThrow(
    'TikTok page @pumperpapst: stats JSON not found',
  );
});
