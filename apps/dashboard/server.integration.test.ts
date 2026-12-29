import { mkdirSync, writeFileSync } from 'node:fs';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { join } from 'node:path';
import { tempDir } from '@youtube-factory/pipeline/testing/temp-dir';
import { resolveChannel } from '@youtube-factory/platforms/channels/config';
import { discoverChannels } from '@youtube-factory/platforms/channels/discover';
import type { ChannelInfo, RawChannelConfig } from '@youtube-factory/platforms/channels/types';
import { readReplyHistory } from '@youtube-factory/platforms/comments/history';
import { commentsPaths } from '@youtube-factory/platforms/comments/paths';
import type { DashboardData } from '@youtube-factory/platforms/stats/types';
import { afterEach, expect, it } from 'vitest';
import { createDashboardServer } from './server';

const pageHtml = '<!doctype html><title>Dash</title>';
const servers: Server[] = [];

afterEach(async () => {
  await Promise.all(
    servers.splice(0).map(
      (server) =>
        new Promise<void>((resolve) => {
          server.close(() => resolve());
        }),
    ),
  );
});

async function start(server: Server): Promise<string> {
  servers.push(server);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
}

function tempProject(slug: string): string {
  return tempDir(`bf-int-${slug}-`);
}

function disabledConfig(slug: string, name: string): RawChannelConfig {
  return {
    slug,
    name,
    youtube: { channelId: 'UC_UNUSED', status: 'todo' },
    instagram: { account: slug, status: 'todo' },
    tiktok: { account: slug, status: 'todo' },
  };
}

function freshStore(accessToken: string): string {
  return JSON.stringify({
    clientId: 'cid',
    clientSecret: 'secret',
    refreshToken: 'refresh',
    accessToken,
    accessTokenExpiresAt: new Date(Date.now() + 3_600_000).toISOString(),
    scope: 'https://www.googleapis.com/auth/youtube.force-ssl',
  });
}

it('default collect serves two channels with separate roots without external fetches', async () => {
  const rootA = tempProject('a');
  const rootB = tempProject('b');
  const channels = [
    resolveChannel({ projectRoot: rootA, config: disabledConfig('a', 'Alpha') }),
    resolveChannel({ projectRoot: rootB, config: disabledConfig('b', 'Beta') }),
  ];
  const realFetch = globalThis.fetch;
  const external: string[] = [];
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    if (!url.startsWith('http://127.0.0.1')) {
      external.push(url);
      throw new Error(`unexpected external fetch ${url}`);
    }
    return realFetch(input, init);
  }) as typeof fetch;
  try {
    const base = await start(createDashboardServer({ pageHtml, channels }));
    for (const slug of ['a', 'b']) {
      const response = await fetch(`${base}/api/stats?channel=${slug}`);
      expect(response.status).toBe(200);
      const data = (await response.json()) as DashboardData;
      expect(data.youtube).toBeNull();
      expect(data.instagram).toBeNull();
      expect(data.tiktok).toBeNull();
      expect(data.promo).toBeNull();
      expect(data.errors).toEqual({
        youtube: null,
        instagram: null,
        tiktok: null,
        comments: null,
        promo: null,
      });
      expect(data.comments).toEqual({
        youtube: { comments: [], warning: null },
        instagram: { comments: [], warning: null },
        tiktok: { comments: [], warning: null },
      });
    }
    expect(external).toEqual([]);
  } finally {
    globalThis.fetch = realFetch;
  }
});

it('default collect works for a project with multiple nested channel configs', async () => {
  const channelsDir = tempProject('parent');
  const factoryRoot = join(channelsDir, 'youtube-factory');
  mkdirSync(factoryRoot);
  const project = join(channelsDir, 'studio');
  for (const [slug, name] of [
    ['g1', 'G1'],
    ['g2', 'G2'],
  ] as const) {
    mkdirSync(join(project, 'channels', slug), { recursive: true });
    writeFileSync(
      join(project, 'channels', slug, 'channel.json'),
      JSON.stringify(disabledConfig(slug, name)),
    );
  }

  const discovered = discoverChannels({ channelsDir, factoryRoot });
  expect(discovered.errors).toEqual([]);
  expect(discovered.channels.map((c) => c.slug)).toEqual(['g1', 'g2']);

  const base = await start(createDashboardServer({ pageHtml, channels: discovered.channels }));
  for (const slug of ['g1', 'g2']) {
    const response = await fetch(`${base}/api/stats?channel=${slug}`);
    expect(response.status).toBe(200);
    const data = (await response.json()) as DashboardData;
    expect(data.errors).toEqual({
      youtube: null,
      instagram: null,
      tiktok: null,
      comments: null,
      promo: null,
    });
  }
});

function youtubeFetchFixture(
  realFetch: typeof fetch,
  calls: Array<{ method: string; url: string; auth: string | null }>,
): typeof fetch {
  return (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    if (url.startsWith('http://127.0.0.1')) return realFetch(input, init);
    calls.push({
      method: init?.method ?? 'GET',
      url,
      auth: new Headers(init?.headers).get('Authorization'),
    });
    const parsed = new URL(url);
    const response = (body: unknown, status = 200) =>
      new Response(JSON.stringify(body), { status });
    if (parsed.hostname !== 'www.googleapis.com') {
      throw new Error(`unexpected external fetch ${url}`);
    }
    if (parsed.pathname.endsWith('/channels')) {
      return response({
        items: [
          {
            id: 'UC_B',
            snippet: { title: 'Beta' },
            statistics: { subscriberCount: '1', viewCount: '10', videoCount: '1' },
            contentDetails: { relatedPlaylists: { uploads: 'UU_B' } },
          },
        ],
      });
    }
    if (parsed.pathname.endsWith('/playlistItems')) {
      return response({ items: [{ contentDetails: { videoId: 'vidB' } }] });
    }
    if (parsed.pathname.endsWith('/videos')) {
      return response({
        items: [
          {
            id: 'vidB',
            snippet: { title: 'Video B', publishedAt: '2026-12-16T10:00:00Z' },
            statistics: { viewCount: '10', likeCount: '1', commentCount: '1' },
          },
        ],
      });
    }
    if (parsed.pathname.endsWith('/commentThreads') && (init?.method ?? 'GET') === 'GET') {
      return response({
        items: [
          {
            snippet: {
              totalReplyCount: 0,
              topLevelComment: {
                id: 'yb1',
                snippet: {
                  videoId: 'vidB',
                  authorDisplayName: 'Fan B',
                  authorChannelId: { value: 'UC_FAN' },
                  textDisplay: 'Offen B',
                  publishedAt: '2026-12-16T11:00:00Z',
                  likeCount: 1,
                },
              },
            },
          },
        ],
      });
    }
    if (parsed.pathname.endsWith('/comments') && (init?.method ?? 'GET') === 'POST') {
      return response({ id: 'reply-b1' });
    }
    if (parsed.pathname.endsWith('/comments') && parsed.searchParams.get('id')) {
      return response({ items: [{ id: 'yb1', snippet: { channelId: 'UC_B', likeCount: 1 } }] });
    }
    if (parsed.pathname.endsWith('/comments') && parsed.searchParams.get('parentId')) {
      return response({ items: [] });
    }
    throw new Error(`unexpected googleapis call ${url}`);
  }) as typeof fetch;
}

it('default suggest and reply use the requesting channel root and its own token', async () => {
  const rootA = tempProject('sa');
  const rootB = tempProject('sb');
  mkdirSync(join(rootB, '.secrets'), { recursive: true });
  writeFileSync(join(rootB, '.secrets', 'youtube-oauth.json'), freshStore('tok-b'));
  const channelA = resolveChannel({ projectRoot: rootA, config: disabledConfig('sa', 'Alpha S') });
  const channelB: ChannelInfo = resolveChannel({
    projectRoot: rootB,
    config: {
      slug: 'sb',
      name: 'Beta S',
      youtube: { channelId: 'UC_B', status: 'done' },
      instagram: { account: 'sb', status: 'todo' },
      tiktok: { account: 'sb', status: 'todo' },
    },
  });

  const realFetch = globalThis.fetch;
  const calls: Array<{ method: string; url: string; auth: string | null }> = [];
  globalThis.fetch = youtubeFetchFixture(realFetch, calls);
  const previousClaude = process.env.CLAUDE_CLI_PATH;
  process.env.CLAUDE_CLI_PATH = join(rootA, 'no-such-claude-cli');
  try {
    const base = await start(createDashboardServer({ pageHtml, channels: [channelA, channelB] }));

    const suggest = await fetch(`${base}/api/comments/suggest`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        channel: 'sb',
        regenerate: { 'youtube:yb1': 'Alter Entwurf B' },
      }),
    });
    expect(suggest.status).toBe(200);
    const suggestBody = (await suggest.json()) as { errors: Record<string, string> };
    expect(suggestBody.errors['youtube:yb1']).toBeTruthy();
    const historyB = readReplyHistory(commentsPaths(rootB).history);
    expect(historyB).toHaveLength(1);
    expect(historyB[0]).toMatchObject({
      platform: 'youtube',
      commentId: 'yb1',
      suggestion: 'Alter Entwurf B',
      action: 'rejected',
    });
    expect(readReplyHistory(commentsPaths(rootA).history)).toEqual([]);
    expect(calls.every((call) => call.auth === 'Bearer tok-b')).toBe(true);

    const reply = await fetch(`${base}/api/comments/reply`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        channel: 'sb',
        platform: 'youtube',
        id: 'yb1',
        text: 'Antwort B',
        suggestion: 'Antwort B',
      }),
    });
    expect(reply.status).toBe(200);
    expect(await reply.json()).toEqual({ ok: true, replyId: 'reply-b1', action: 'sent' });
    const afterReplyB = readReplyHistory(commentsPaths(rootB).history);
    expect(afterReplyB.map((r) => r.action)).toEqual(['rejected', 'sending', 'sent']);
    expect(afterReplyB[2]).toMatchObject({
      commentId: 'yb1',
      finalText: 'Antwort B',
      replyId: 'reply-b1',
      action: 'sent',
    });
    expect(readReplyHistory(commentsPaths(rootA).history)).toEqual([]);
    const replyCall = calls.find(
      (call) => call.method === 'POST' && call.url.includes('/youtube/v3/comments'),
    );
    expect(replyCall?.auth).toBe('Bearer tok-b');
  } finally {
    globalThis.fetch = realFetch;
    if (previousClaude === undefined) delete process.env.CLAUDE_CLI_PATH;
    else process.env.CLAUDE_CLI_PATH = previousClaude;
  }
});

it('reads and saves the persona of the asked channel only, as plain text and not too long', async () => {
  const rootA = tempProject('pa');
  const rootB = tempProject('pb');
  const at = (slug: string, projectRoot: string) =>
    resolveChannel({ projectRoot, config: disabledConfig(slug, slug) });
  const base = await start(
    createDashboardServer({ pageHtml, channels: [at('pa', rootA), at('pb', rootB)] }),
  );
  const url = `${base}/api/comments/persona`;
  const save = (body: unknown, headers: Record<string, string> = {}) =>
    fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(body),
    });
  const read = async (slug: string) =>
    ((await (await fetch(`${url}?channel=${slug}`)).json()) as { text: string }).text;

  expect(await read('pa')).toBe('');
  expect((await save({ channel: 'pa', text: 'Dry and short.' })).status).toBe(200);
  expect(await read('pa')).toBe('Dry and short.\n');
  expect(await read('pb')).toBe('');
  expect((await save({ channel: 'pa', text: ' ' })).status).toBe(400);
  expect((await save({ channel: 'pa', text: 'x'.repeat(6001) })).status).toBe(400);
  expect((await save({ channel: '../pa', text: 'x' })).status).toBe(404);
  expect(
    (await save({ channel: 'pa', text: 'x' }, { Origin: 'https://evil.example' })).status,
  ).toBe(403);
  expect(await read('pa')).toBe('Dry and short.\n');
});
