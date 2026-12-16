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
  return root;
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
