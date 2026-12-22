import { mkdirSync, writeFileSync } from 'node:fs';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { join } from 'node:path';
import { sharedTempDir } from '@youtube-factory/pipeline/testing/temp-dir';
import { resolveChannel } from '@youtube-factory/platforms/channels/config';
import type { ChannelInfo, RawChannelConfig } from '@youtube-factory/platforms/channels/types';
import { readReplyHistory } from '@youtube-factory/platforms/comments/history';
import { commentsPaths } from '@youtube-factory/platforms/comments/paths';
import type { PostReplyInput } from '@youtube-factory/platforms/comments/reply';
import type { SuggestionComment } from '@youtube-factory/platforms/comments/suggest';
import type { DashboardData, OpenComment } from '@youtube-factory/platforms/stats/types';
import { afterEach, expect, it } from 'vitest';
import { createDashboardServer } from './server';

const pageHtml = '<!doctype html><title>Dash</title><script>fetch("/api/stats")</script>';
const sample: DashboardData = {
  generatedAt: '2026-12-16T12:00:00.000Z',
  cached: false,
  youtube: null,
  instagram: null,
  tiktok: null,
  comments: null,
  promo: null,
  errors: { youtube: null, instagram: null, tiktok: null, comments: null, promo: null },
};

function tempRoot(slug: string): string {
  return sharedTempDir(`bf-server-${slug}-`);
}

function testChannel(
  root: string,
  slug: string,
  name: string,
  config: Partial<RawChannelConfig> = {},
): ChannelInfo {
  return resolveChannel({
    projectRoot: root,
    config: {
      slug,
      name,
      youtube: { channelId: `UC_${slug.toUpperCase()}`, status: 'done' },
      instagram: { account: slug, status: 'done' },
      tiktok: { account: slug, status: 'done' },
      ...config,
    },
  });
}

const pumperRoot = tempRoot('pumper');
mkdirSync(join(pumperRoot, '.secrets'), { recursive: true });
writeFileSync(
  join(pumperRoot, '.secrets', 'youtube-oauth.json'),
  JSON.stringify({ accessToken: 'own-secret-token' }),
);
writeFileSync(join(pumperRoot, '.secrets', 'instagram-token.txt'), 'EAApumper-secret');
const walterRoot = tempRoot('walter');
const channels = [
  testChannel(pumperRoot, 'pumper', 'Pumper Papst'),
  testChannel(walterRoot, 'walter', 'Wissens-Walter', {
    youtube: { channelId: 'UC_W', status: 'done' },
    instagram: { status: 'todo' },
    tiktok: { status: 'todo' },
  }),
];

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
  const { port } = server.address() as AddressInfo;
  return `http://127.0.0.1:${port}`;
}

function postJson(
  base: string,
  path: string,
  body: unknown,
  channel: string | null = 'pumper',
): Promise<Response> {
  let payload: unknown = body;
  if (typeof body !== 'string' && body && typeof body === 'object' && !Array.isArray(body)) {
    payload = channel === null ? body : { channel, ...(body as Record<string, unknown>) };
  }
  return fetch(`${base}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: typeof payload === 'string' ? payload : JSON.stringify(payload),
  });
}

it('serves the dashboard page on /', async () => {
  const base = await start(
    createDashboardServer({ pageHtml, channels, collect: async () => sample }),
  );

  const response = await fetch(`${base}/`);

  expect(response.status).toBe(200);
  expect(response.headers.get('content-type')).toContain('text/html');
  const body = await response.text();
  expect(body).toContain('<!doctype html');
  expect(body).toContain('/api/stats');
});

it('GET /api/channels lists channels, platforms and discovery errors without tokens', async () => {
  const base = await start(
    createDashboardServer({ pageHtml, channels, collect: async () => sample }),
  );

  const response = await fetch(`${base}/api/channels`);
  expect(response.status).toBe(200);
  expect(response.headers.get('cache-control')).toBe('no-store');
  const body = (await response.json()) as {
    channels: Array<{
      slug: string;
      name: string;
      handle: string;
      platforms: Record<string, boolean>;
    }>;
    errors: string[];
  };
  expect(body).toEqual({
    channels: [
      {
        slug: 'pumper',
        name: 'Pumper Papst',
        handle: '',
        platforms: {
          youtube: true,
          youtubeReplies: true,
          instagram: true,
          tiktok: true,
          promo: false,
        },
      },
      {
        slug: 'walter',
        name: 'Wissens-Walter',
        handle: '',
        platforms: {
          youtube: true,
          youtubeReplies: false,
          instagram: false,
          tiktok: false,
          promo: false,
        },
      },
    ],
    errors: [],
  });
  const serialized = JSON.stringify(body);
  expect(serialized).not.toContain('own-secret-token');
  expect(serialized).not.toContain('EAApumper-secret');

  const withErrors = await start(
    createDashboardServer({
      pageHtml,
      channels,
      channelErrors: ['broken: bad JSON'],
      collect: async () => sample,
    }),
  );
  const errorBody = (await (await fetch(`${withErrors}/api/channels`)).json()) as {
    errors: string[];
  };
  expect(errorBody.errors).toEqual(['broken: bad JSON']);

  const wrongMethod = await fetch(`${base}/api/channels`, { method: 'POST' });
  expect(wrongMethod.status).toBe(405);
  expect(wrongMethod.headers.get('allow')).toBe('GET');
});

it('caches stats per channel for the TTL, re-collects after expiry, and bypasses cache on refresh=1', async () => {
  let clock = 1_000;
  let pumperCalls = 0;
  let walterCalls = 0;
  const server = createDashboardServer({
    pageHtml,
    channels,
    cacheTtlMs: 60_000,
    now: () => clock,
    collect: async (channel) => {
      if (channel.slug === 'pumper') pumperCalls += 1;
      else walterCalls += 1;
      const calls = channel.slug === 'pumper' ? pumperCalls : walterCalls;
      return { ...sample, generatedAt: `${channel.slug}-${calls}` };
    },
  });
  const base = await start(server);

  const first = await fetch(`${base}/api/stats?channel=pumper`);
  expect(first.status).toBe(200);
  expect(first.headers.get('content-type')).toContain('application/json');
  expect(first.headers.get('cache-control')).toBe('no-store');
  expect((await first.json()).cached).toBe(false);
  expect((await (await fetch(`${base}/api/stats?channel=pumper`)).json()).cached).toBe(true);
  expect(pumperCalls).toBe(1);
  expect(walterCalls).toBe(0);

  const walter = await (await fetch(`${base}/api/stats?channel=walter`)).json();
  expect(walter.generatedAt).toBe('walter-1');
  expect(walter.cached).toBe(false);
  expect(walterCalls).toBe(1);
  expect(pumperCalls).toBe(1);

  clock += 60_001;
  const afterExpiry = await (await fetch(`${base}/api/stats?channel=pumper`)).json();
  expect(pumperCalls).toBe(2);
  expect(afterExpiry.generatedAt).toBe('pumper-2');
  expect(afterExpiry.cached).toBe(false);
  expect(walterCalls).toBe(1);

  const refreshed = await (await fetch(`${base}/api/stats?channel=walter&refresh=1`)).json();
  expect(walterCalls).toBe(2);
  expect(refreshed.generatedAt).toBe('walter-2');
  expect(refreshed.cached).toBe(false);
  expect(pumperCalls).toBe(2);

  const afterRefresh = await fetch(`${base}/api/stats?channel=pumper`);
  expect((await afterRefresh.json()).cached).toBe(true);
  expect(pumperCalls).toBe(2);
});

it('returns 500 JSON with token-like values redacted when collection throws', async () => {
  const base = await start(
    createDashboardServer({
      pageHtml,
      channels,
      collect: async () => {
        throw new Error('boom EAAsecret');
      },
    }),
  );

  const response = await fetch(`${base}/api/stats?channel=pumper`);
  expect(response.status).toBe(500);
  const body = (await response.json()) as { error: string };
  expect(body.error).toContain('boom');
  expect(body.error).not.toContain('EAAsecret');
});

it('returns 404 for unknown paths and 405 for wrong methods with Allow', async () => {
  const base = await start(
    createDashboardServer({ pageHtml, channels, collect: async () => sample }),
  );

  expect((await fetch(`${base}/nope`)).status).toBe(404);
  const statsPost = await fetch(`${base}/api/stats`, { method: 'POST' });
  expect(statsPost.status).toBe(405);
  expect(statsPost.headers.get('allow')).toBe('GET');

  const suggestGet = await fetch(`${base}/api/comments/suggest`);
  expect(suggestGet.status).toBe(405);
  expect(suggestGet.headers.get('allow')).toBe('POST');

  const replyGet = await fetch(`${base}/api/comments/reply`);
  expect(replyGet.status).toBe(405);
  expect(replyGet.headers.get('allow')).toBe('POST');
});

it('rejects missing or unknown channels on stats and POST routes without collecting', async () => {
  let collectCalls = 0;
  let suggestCalls = 0;
  let replyCalls = 0;
  const base = await start(
    createDashboardServer({
      pageHtml,
      channels,
      collect: async () => {
        collectCalls += 1;
        return sample;
      },
      suggest: async () => {
        suggestCalls += 1;
        return { suggestions: {}, errors: {}, generatedCount: 0, costUsd: 0, costTotalUsd: 0 };
      },
      reply: async () => {
        replyCalls += 1;
        return { replyId: 'r1', action: 'sent' };
      },
    }),
  );

  for (const [path, error] of [
    ['/api/stats', 'unknown channel: '],
    ['/api/stats?channel=nope', 'unknown channel: nope'],
  ] as const) {
    const response = await fetch(`${base}${path}`);
    expect(response.status).toBe(404);
    expect(((await response.json()) as { error: string }).error).toBe(error);
  }

  const missingSuggest = await postJson(base, '/api/comments/suggest', {}, null);
  expect(missingSuggest.status).toBe(400);
  expect(((await missingSuggest.json()) as { error: string }).error).toBe('invalid request body');

  const unknownSuggest = await postJson(base, '/api/comments/suggest', {}, 'nope');
  expect(unknownSuggest.status).toBe(404);
  expect(((await unknownSuggest.json()) as { error: string }).error).toBe('unknown channel: nope');

  const missingReply = await postJson(
    base,
    '/api/comments/reply',
    { platform: 'youtube', id: 'c1', text: 'Hi', suggestion: '' },
    null,
  );
  expect(missingReply.status).toBe(400);
  expect(((await missingReply.json()) as { error: string }).error).toBe('invalid request body');

  const unknownReply = await postJson(
    base,
    '/api/comments/reply',
    { platform: 'youtube', id: 'c1', text: 'Hi', suggestion: '' },
    'nope',
  );
  expect(unknownReply.status).toBe(404);
  expect(((await unknownReply.json()) as { error: string }).error).toBe('unknown channel: nope');

  expect(collectCalls).toBe(0);
  expect(suggestCalls).toBe(0);
  expect(replyCalls).toBe(0);
});

const openComment: OpenComment = {
  id: 'c1',
  platform: 'youtube',
  author: 'Fan Eins',
  text: 'Spargel ist gesund!',
  publishedAt: '2026-12-16T10:00:00.000Z',
  likeCount: 2,
  videoTitle: 'Predigt 001',
  videoUrl: 'https://www.youtube.com/watch?v=vidA',
  commentUrl: 'https://www.youtube.com/watch?v=vidA&lc=c1',
};

const withComments: DashboardData = {
  ...sample,
  comments: {
    youtube: { comments: [openComment], warning: null },
    instagram: { comments: [], warning: null },
    tiktok: { comments: [], warning: null },
  },
};

it('POST /api/comments/suggest passes all open comments to suggest and returns suggestions', async () => {
  let received: {
    channel: ChannelInfo;
    comments: SuggestionComment[];
    regenerateKeys?: string[];
  } | null = null;
  const base = await start(
    createDashboardServer({
      pageHtml,
      channels,
      collect: async () => withComments,
      suggest: async (input) => {
        received = input;
        return {
          suggestions: { 'youtube:c1': 'Spargel vergeht. Rind bleibt.' },
          errors: {},
          generatedCount: 1,
          costUsd: 0.001,
          costTotalUsd: 0.001,
        };
      },
    }),
  );

  const response = await postJson(base, '/api/comments/suggest', {});
  expect(response.status).toBe(200);
  const body = (await response.json()) as {
    suggestions: Record<string, string>;
    generatedCount: number;
    costTotalUsd: number;
  };
  expect(body.suggestions['youtube:c1']).toBe('Spargel vergeht. Rind bleibt.');
  expect(body.generatedCount).toBe(1);
  expect(body.costTotalUsd).toBeCloseTo(0.001, 6);
  expect(received).not.toBeNull();
  expect(received!.channel.slug).toBe('pumper');
  expect(received!.comments).toEqual([
    {
      platform: 'youtube',
      id: 'c1',
      author: 'Fan Eins',
      text: 'Spargel ist gesund!',
      videoTitle: 'Predigt 001',
    },
  ]);
});

it('redacts suggestion error values and rejects malformed or oversized bodies', async () => {
  const base = await start(
    createDashboardServer({
      pageHtml,
      channels,
      collect: async () => withComments,
      suggest: async () => ({
        suggestions: {},
        errors: { 'youtube:c1': 'failed EAAsecret' },
        generatedCount: 0,
        costUsd: 0,
        costTotalUsd: 0,
      }),
    }),
  );

  const errorsResponse = await postJson(base, '/api/comments/suggest', {});
  expect(errorsResponse.status).toBe(200);
  const errorBody = (await errorsResponse.json()) as { errors: Record<string, string> };
  expect(errorBody.errors['youtube:c1']).toContain('failed');
  expect(errorBody.errors['youtube:c1']).not.toContain('EAAsecret');

  const invalid = await postJson(base, '/api/comments/suggest', '{bad');
  expect(invalid.status).toBe(400);
  expect(((await invalid.json()) as { error: string }).error).toBe('invalid JSON');

  const tooBig = await postJson(base, '/api/comments/suggest', {
    regenerate: { 'youtube:c1': 'a'.repeat(70_000) },
  });
  expect(tooBig.status).toBe(413);
  expect(((await tooBig.json()) as { error: string }).error).toBe('request body too large');
});

it('logs a rejected suggestion when regenerating and passes only that key', async () => {
  let received: { comments: SuggestionComment[]; regenerateKeys?: string[] } | null = null;
  const base = await start(
    createDashboardServer({
      pageHtml,
      channels,
      collect: async () => withComments,
      suggest: async (input) => {
        received = input;
        return {
          suggestions: { 'youtube:c1': 'Neu' },
          errors: {},
          generatedCount: 1,
          costUsd: 0.0005,
          costTotalUsd: 0.0005,
        };
      },
    }),
  );

  const response = await postJson(base, '/api/comments/suggest', {
    regenerate: { 'youtube:c1': 'Alter Entwurf', 'youtube:unknown': 'x' },
  });
  expect(response.status).toBe(200);
  expect(received!.regenerateKeys).toEqual(['youtube:c1']);

  const history = readReplyHistory(commentsPaths(pumperRoot).history);
  expect(history).toHaveLength(1);
  expect(history[0]).toMatchObject({
    platform: 'youtube',
    commentId: 'c1',
    suggestion: 'Alter Entwurf',
    finalText: null,
    action: 'rejected',
  });
});

it('POST /api/comments/reply posts via the injected reply fn and drops the comment from the cache', async () => {
  let collectCalls = 0;
  let replyCalls = 0;
  let lastInput: (PostReplyInput & { channel: ChannelInfo }) | null = null;
  const base = await start(
    createDashboardServer({
      pageHtml,
      channels,
      collect: async () => {
        collectCalls += 1;
        return withComments;
      },
      reply: async (input) => {
        replyCalls += 1;
        lastInput = input;
        return { replyId: 'r1', action: 'sent' };
      },
    }),
  );

  const response = await postJson(base, '/api/comments/reply', {
    platform: 'youtube',
    id: 'c1',
    text: 'Wheymen.',
    suggestion: 'Wheymen.',
  });
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ ok: true, replyId: 'r1', action: 'sent' });
  expect(replyCalls).toBe(1);
  expect(lastInput!.channel.slug).toBe('pumper');
  expect(lastInput!.comment.id).toBe('c1');
  expect(lastInput!.text).toBe('Wheymen.');
  expect(lastInput!.suggestion).toBe('Wheymen.');

  const stats = await fetch(`${base}/api/stats?channel=pumper`);
  const statsBody = (await stats.json()) as DashboardData;
  expect(statsBody.cached).toBe(true);
  expect(statsBody.comments!.youtube.comments).toEqual([]);
  expect(collectCalls).toBe(1);

  const second = await postJson(base, '/api/comments/reply', {
    platform: 'youtube',
    id: 'c1',
    text: 'Wheymen.',
    suggestion: 'Wheymen.',
  });
  expect(second.status).toBe(404);
  expect(((await second.json()) as { error: string }).error).toBe('comment is not open');
  expect(replyCalls).toBe(1);
});

it('POST /api/comments/reply accepts TikTok comments and drops them from the cache', async () => {
  const tiktokComment: OpenComment = {
    ...openComment,
    id: 'tt1',
    platform: 'tiktok',
    author: 'ys.mdr76',
    text: 'kranker shi',
    videoUrl: 'https://www.tiktok.com/@pumperpapst/video/7721014340132064534',
    commentUrl: 'https://www.tiktok.com/@pumperpapst/video/7721014340132064534',
    videoId: '7721014340132064534',
  };
  let lastInput: (PostReplyInput & { channel: ChannelInfo }) | null = null;
  const base = await start(
    createDashboardServer({
      pageHtml,
      channels,
      collect: async () => ({
        ...sample,
        comments: {
          youtube: { comments: [], warning: null },
          instagram: { comments: [], warning: null },
          tiktok: { comments: [tiktokComment], warning: null },
        },
      }),
      reply: async (input) => {
        lastInput = input;
        return { replyId: 'tt-reply-1', action: 'sent' };
      },
    }),
  );

  const response = await postJson(base, '/api/comments/reply', {
    platform: 'tiktok',
    id: 'tt1',
    text: 'Wheymen.',
    suggestion: 'Wheymen.',
  });
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ ok: true, replyId: 'tt-reply-1', action: 'sent' });
  expect(lastInput!.comment.platform).toBe('tiktok');
  expect(lastInput!.comment.videoId).toBe('7721014340132064534');

  const statsBody = (await (
    await fetch(`${base}/api/stats?channel=pumper`)
  ).json()) as DashboardData;
  expect(statsBody.cached).toBe(true);
  expect(statsBody.comments!.tiktok.comments).toEqual([]);
});

it('refuses YouTube replies for a channel without its own token and still allows other platforms', async () => {
  const walterYoutubeComment: OpenComment = { ...openComment, id: 'wy1' };
  const walterTikTokComment: OpenComment = {
    ...openComment,
    id: 'wt1',
    platform: 'tiktok',
    videoUrl: 'https://www.tiktok.com/@wissenswalter/video/123',
    commentUrl: 'https://www.tiktok.com/@wissenswalter/video/123',
    videoId: '123',
  };
  let replyCalls = 0;
  let lastChannel: string | null = null;
  const base = await start(
    createDashboardServer({
      pageHtml,
      channels,
      collect: async (channel) =>
        channel.slug === 'walter'
          ? {
              ...sample,
              comments: {
                youtube: { comments: [walterYoutubeComment], warning: null },
                instagram: { comments: [], warning: null },
                tiktok: { comments: [walterTikTokComment], warning: null },
              },
            }
          : withComments,
      reply: async (input) => {
        replyCalls += 1;
        lastChannel = input.channel.slug;
        return { replyId: 'r-walter', action: 'sent' };
      },
    }),
  );

  const refused = await postJson(
    base,
    '/api/comments/reply',
    { platform: 'youtube', id: 'wy1', text: 'Hallo', suggestion: '' },
    'walter',
  );
  expect(refused.status).toBe(400);
  expect(((await refused.json()) as { error: string }).error).toBe(
    'YouTube replies for Wissens-Walter need their own token — run: npm run youtube:auth -- walter',
  );
  expect(replyCalls).toBe(0);

  const tiktok = await postJson(
    base,
    '/api/comments/reply',
    { platform: 'tiktok', id: 'wt1', text: 'Hallo', suggestion: '' },
    'walter',
  );
  expect(tiktok.status).toBe(200);
  expect(replyCalls).toBe(1);
  expect(lastChannel).toBe('walter');
});

it('keeps history and caches isolated between channels', async () => {
  const walterComment: OpenComment = {
    ...openComment,
    id: 'wt1',
    platform: 'tiktok',
    videoUrl: 'https://www.tiktok.com/@wissenswalter/video/123',
    commentUrl: 'https://www.tiktok.com/@wissenswalter/video/123',
    videoId: '123',
  };
  const walterData: DashboardData = {
    ...sample,
    comments: {
      youtube: { comments: [], warning: null },
      instagram: { comments: [], warning: null },
      tiktok: { comments: [walterComment], warning: null },
    },
  };
  let repliedChannel: string | null = null;
  let suggestedChannel: string | null = null;
  const base = await start(
    createDashboardServer({
      pageHtml,
      channels,
      collect: async (channel) => (channel.slug === 'walter' ? walterData : withComments),
      suggest: async (input) => {
        suggestedChannel = input.channel.slug;
        return {
          suggestions: { 'tiktok:wt1': 'Neu' },
          errors: {},
          generatedCount: 1,
          costUsd: 0,
          costTotalUsd: 0,
        };
      },
      reply: async (input) => {
        repliedChannel = input.channel.slug;
        return { replyId: 'r1', action: 'sent' };
      },
    }),
  );

  const pumperHistoryBefore = readReplyHistory(commentsPaths(pumperRoot).history);
  await fetch(`${base}/api/stats?channel=pumper`);
  await fetch(`${base}/api/stats?channel=walter`);

  const regen = await postJson(
    base,
    '/api/comments/suggest',
    { regenerate: { 'tiktok:wt1': 'Alter Entwurf' } },
    'walter',
  );
  expect(regen.status).toBe(200);
  expect(suggestedChannel).toBe('walter');
  expect(readReplyHistory(commentsPaths(walterRoot).history)).toHaveLength(1);
  expect(readReplyHistory(commentsPaths(pumperRoot).history)).toEqual(pumperHistoryBefore);

  const reply = await postJson(
    base,
    '/api/comments/reply',
    { platform: 'tiktok', id: 'wt1', text: 'Wheymen.', suggestion: 'Wheymen.' },
    'walter',
  );
  expect(reply.status).toBe(200);
  expect(repliedChannel).toBe('walter');

  const walterStats = (await (
    await fetch(`${base}/api/stats?channel=walter`)
  ).json()) as DashboardData;
  const pumperStats = (await (
    await fetch(`${base}/api/stats?channel=pumper`)
  ).json()) as DashboardData;
  expect(walterStats.comments!.tiktok.comments).toEqual([]);
  expect(pumperStats.comments!.youtube.comments.map((c) => c.id)).toEqual(['c1']);
});

it('rejects unknown comments and empty reply text without calling the reply fn', async () => {
  let replyCalls = 0;
  const base = await start(
    createDashboardServer({
      pageHtml,
      channels,
      collect: async () => withComments,
      reply: async () => {
        replyCalls += 1;
        return { replyId: 'r1', action: 'sent' };
      },
    }),
  );

  const unknown = await postJson(base, '/api/comments/reply', {
    platform: 'youtube',
    id: 'nope',
    text: 'Hallo',
    suggestion: '',
  });
  expect(unknown.status).toBe(404);

  const empty = await postJson(base, '/api/comments/reply', {
    platform: 'youtube',
    id: 'c1',
    text: '   ',
    suggestion: '',
  });
  expect(empty.status).toBe(400);
  expect(((await empty.json()) as { error: string }).error).toBe('invalid request body');
  expect(replyCalls).toBe(0);
});

it('redacts tokens when the reply fn throws', async () => {
  const base = await start(
    createDashboardServer({
      pageHtml,
      channels,
      collect: async () => withComments,
      reply: async () => {
        throw new Error('boom EAAsecret');
      },
    }),
  );

  const response = await postJson(base, '/api/comments/reply', {
    platform: 'youtube',
    id: 'c1',
    text: 'Wheymen.',
    suggestion: 'Wheymen.',
  });
  expect(response.status).toBe(500);
  const body = (await response.json()) as { error: string };
  expect(body.error).toContain('boom');
  expect(body.error).not.toContain('EAAsecret');
});

it('serializes concurrent suggestion requests so only one claude call runs at a time', async () => {
  let active = 0;
  let maxActive = 0;
  const gates: Array<() => void> = [];
  const base = await start(
    createDashboardServer({
      pageHtml,
      channels,
      collect: async () => withComments,
      suggest: async () => {
        active += 1;
        maxActive = Math.max(maxActive, active);
        await new Promise<void>((resolve) => {
          gates.push(resolve);
        });
        active -= 1;
        return {
          suggestions: { 'youtube:c1': 'x' },
          errors: {},
          generatedCount: 1,
          costUsd: 0,
          costTotalUsd: 0,
        };
      },
    }),
  );

  const first = postJson(base, '/api/comments/suggest', {});
  await new Promise((resolve) => setTimeout(resolve, 20));
  const second = postJson(base, '/api/comments/suggest', {});
  await new Promise((resolve) => setTimeout(resolve, 20));
  expect(gates).toHaveLength(1);
  gates.shift()!();
  expect((await first).status).toBe(200);
  await new Promise((resolve) => setTimeout(resolve, 20));
  expect(gates).toHaveLength(1);
  gates.shift()!();
  expect((await second).status).toBe(200);
  expect(maxActive).toBe(1);
});

it('rejects non-JSON content types and cross-origin POSTs on mutating comment routes', async () => {
  let suggestCalls = 0;
  let replyCalls = 0;
  const base = await start(
    createDashboardServer({
      pageHtml,
      channels,
      collect: async () => withComments,
      suggest: async () => {
        suggestCalls += 1;
        return { suggestions: {}, errors: {}, generatedCount: 0, costUsd: 0, costTotalUsd: 0 };
      },
      reply: async () => {
        replyCalls += 1;
        return { replyId: 'r1', action: 'sent' };
      },
    }),
  );

  const plain = await fetch(`${base}/api/comments/suggest`, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain' },
    body: '{}',
  });
  expect(plain.status).toBe(415);

  const crossSuggest = await fetch(`${base}/api/comments/suggest`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: 'http://evil.example' },
    body: '{}',
  });
  expect(crossSuggest.status).toBe(403);

  const crossReply = await fetch(`${base}/api/comments/reply`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: 'http://evil.example' },
    body: JSON.stringify({ platform: 'youtube', id: 'c1', text: 'Hi', suggestion: '' }),
  });
  expect(crossReply.status).toBe(403);
  expect(suggestCalls).toBe(0);
  expect(replyCalls).toBe(0);

  const sameOrigin = await fetch(`${base}/api/comments/suggest`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: base },
    body: JSON.stringify({ channel: 'pumper' }),
  });
  expect(sameOrigin.status).toBe(200);
  expect(suggestCalls).toBe(1);
});

it('returns 503 for suggestions and 404 for replies when comments are unavailable', async () => {
  const base = await start(
    createDashboardServer({ pageHtml, channels, collect: async () => sample }),
  );

  const suggest = await postJson(base, '/api/comments/suggest', {});
  expect(suggest.status).toBe(503);
  expect(((await suggest.json()) as { error: string }).error).toBe('Comments unavailable');

  const reply = await postJson(base, '/api/comments/reply', {
    platform: 'youtube',
    id: 'c1',
    text: 'Wheymen.',
    suggestion: 'Wheymen.',
  });
  expect(reply.status).toBe(404);
});
