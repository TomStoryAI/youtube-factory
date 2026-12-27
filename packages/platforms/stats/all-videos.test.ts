import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { resolveChannel } from '../channels/config';
import { redactSecrets } from '../security/redact';
import type { FetchLike } from '../youtube/client';
import { collectAllVideos } from './all-videos';

const channel = (slug: string) =>
  resolveChannel({
    projectRoot: `/tmp/${slug}`,
    config: {
      slug,
      name: slug.toUpperCase(),
      youtube: { channelId: `UC_${slug}`, status: 'ready' },
    },
  });

type Video = { id: string; views: number; privacy?: string };

function api(byChannel: Record<string, Video[]>, seen: Headers[] = []): FetchLike {
  return async (input, init) => {
    const url = new URL(input);
    seen.push(new Headers(init?.headers));
    const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
    if (url.pathname.endsWith('/channels')) {
      const id = url.searchParams.get('id') ?? '';
      if (!byChannel[id]) return json({ error: { message: 'boom' } }, 500);
      return json({ items: [{ id, contentDetails: { relatedPlaylists: { uploads: id } } }] });
    }
    if (url.pathname.endsWith('/playlistItems')) {
      const videos = byChannel[url.searchParams.get('playlistId') ?? ''];
      return json({ items: videos.map((v) => ({ contentDetails: { videoId: v.id } })) });
    }
    const ids = (url.searchParams.get('id') ?? '').split(',');
    return json({
      items: Object.values(byChannel)
        .flat()
        .filter((v) => ids.includes(v.id))
        .map((v) => ({
          id: v.id,
          snippet: { title: v.id, publishedAt: '2026-12-24T10:00:00Z' },
          statistics: { viewCount: String(v.views) },
          status: { privacyStatus: v.privacy ?? 'public' },
        })),
    });
  };
}

const expired = async () => {
  throw new Error('expired');
};

it('ranks public videos of all channels by views', async () => {
  const result = await collectAllVideos({
    channels: [channel('a'), channel('b')],
    fetchImpl: api({
      UC_a: [
        { id: 'a1', views: 10 },
        { id: 'a2', views: 900 },
        { id: 'scheduled', views: 0, privacy: 'private' },
      ],
      UC_b: [{ id: 'b1', views: 300 }],
    }),
    credentials: [async () => ({ token: 'tok' })],
  });
  expect(result.videos.map((v) => [v.videoId, v.channelName, v.views])).toEqual([
    ['a2', 'A', 900],
    ['b1', 'B', 300],
    ['a1', 'A', 10],
  ]);
  expect(result.errors).toEqual([]);
});

it('keeps the other channels when one fails', async () => {
  const result = await collectAllVideos({
    channels: [channel('a'), channel('broken')],
    fetchImpl: api({ UC_a: [{ id: 'a1', views: 1 }] }),
    credentials: [async () => ({ token: 'tok' })],
  });
  expect(result.videos).toHaveLength(1);
  expect(result.errors).toEqual(['BROKEN: YouTube API 500: boom']);
});

it('falls back to the next login and reads every channel with it', async () => {
  const seen: Headers[] = [];
  const result = await collectAllVideos({
    channels: [channel('a')],
    fetchImpl: api({ UC_a: [{ id: 'a1', views: 1 }] }, seen),
    credentials: [expired, async () => ({ token: 'second' })],
  });
  expect(result.videos).toHaveLength(1);
  expect(seen.every((h) => h.get('Authorization') === 'Bearer second')).toBe(true);
});

it('sends an API key as a header and no login', async () => {
  const seen: Headers[] = [];
  await collectAllVideos({
    channels: [channel('a')],
    fetchImpl: api({ UC_a: [{ id: 'a1', views: 1 }] }, seen),
    credentials: [async () => ({ apiKey: 'key' })],
  });
  expect(seen.length).toBeGreaterThan(0);
  expect(seen.every((h) => h.get('X-Goog-Api-Key') === 'key' && !h.has('Authorization'))).toBe(
    true,
  );
});

it('explains when no login works', async () => {
  await expect(
    collectAllVideos({ channels: [channel('a')], credentials: [expired] }),
  ).rejects.toThrow('No working YouTube login');
});

it('redacts Google API keys', () => {
  expect(redactSecrets('bad key AIzaSyExample_123-x!')).toBe('bad key [redacted]!');
});

it('falls back to a read-only analytics login', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'videos-'));
  mkdirSync(join(dir, 'analytics'));
  writeFileSync(
    join(dir, 'analytics', 'UCVMo2gqfmk0GSqnB_TKU8YA.json'),
    JSON.stringify({
      clientId: 'id',
      clientSecret: 'secret',
      refreshToken: 'refresh',
      accessToken: 'read-only',
      accessTokenExpiresAt: '2099-01-01T00:00:00Z',
      scope: '',
    }),
  );
  const seen: Headers[] = [];
  const result = await collectAllVideos({
    channels: [channel('a')],
    sharedSecretsDir: dir,
    fetchImpl: api({ UC_a: [{ id: 'a1', views: 1 }] }, seen),
  });
  rmSync(dir, { recursive: true, force: true });
  expect(result.videos).toHaveLength(1);
  expect(seen[0].get('authorization')).toBe('Bearer read-only');
});
