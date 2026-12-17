import { mkdtempSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, expect, it } from 'vitest';
import { readReplyHistory } from '../comments/history';
import { commentsPaths } from '../comments/paths';
import type { PostReplyInput } from '../comments/reply';
import type { SuggestionComment } from '../comments/suggest';
import type { DashboardData, OpenComment } from '../stats/types';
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

it('serves the dashboard page on /', async () => {
  const base = await start(createDashboardServer({ pageHtml, collect: async () => sample }));

  const response = await fetch(`${base}/`);

  expect(response.status).toBe(200);
  expect(response.headers.get('content-type')).toContain('text/html');
  const body = await response.text();
  expect(body).toContain('<!doctype html');
  expect(body).toContain('/api/stats');
});

it('caches stats for the TTL, re-collects after expiry, and bypasses cache on refresh=1', async () => {
  let clock = 1_000;
  let calls = 0;
  const server = createDashboardServer({
    pageHtml,
    cacheTtlMs: 60_000,
    now: () => clock,
    collect: async () => {
      calls += 1;
      return { ...sample, generatedAt: `call-${calls}` };
    },
  });
  const base = await start(server);

  const first = await fetch(`${base}/api/stats`);
  expect(first.status).toBe(200);
  expect(first.headers.get('content-type')).toContain('application/json');
  expect(first.headers.get('cache-control')).toBe('no-store');
  expect((await first.json()).cached).toBe(false);
  expect((await (await fetch(`${base}/api/stats`)).json()).cached).toBe(true);
  expect(calls).toBe(1);

  clock += 60_001;
  const afterExpiry = await fetch(`${base}/api/stats`);
  const afterExpiryBody = await afterExpiry.json();
  expect(calls).toBe(2);
  expect(afterExpiryBody.generatedAt).toBe('call-2');
  expect(afterExpiryBody.cached).toBe(false);

  const refreshed = await fetch(`${base}/api/stats?refresh=1`);
  const refreshedBody = await refreshed.json();
  expect(calls).toBe(3);
  expect(refreshedBody.generatedAt).toBe('call-3');
  expect(refreshedBody.cached).toBe(false);

  const afterRefresh = await fetch(`${base}/api/stats`);
  expect((await afterRefresh.json()).cached).toBe(true);
  expect(calls).toBe(3);
});

it('returns 500 JSON with token-like values redacted when collection throws', async () => {
  const base = await start(
    createDashboardServer({
      pageHtml,
      collect: async () => {
        throw new Error('boom EAAsecret');
      },
    }),
  );

  const response = await fetch(`${base}/api/stats`);
  expect(response.status).toBe(500);
  const body = (await response.json()) as { error: string };
  expect(body.error).toContain('boom');
  expect(body.error).not.toContain('EAAsecret');
});

it('returns 404 for unknown paths and 405 for wrong methods with Allow', async () => {
  const base = await start(createDashboardServer({ pageHtml, collect: async () => sample }));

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
    tiktok: { comments: null, warning: 'TikTok comments are not checked.' },
  },
};

function postJson(url: string, body: unknown): Promise<Response> {
  return fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

it('POST /api/comments/suggest passes all open comments to suggest and returns suggestions', async () => {
  let received: { comments: SuggestionComment[]; regenerateKeys?: string[] } | null = null;
  const base = await start(
    createDashboardServer({
      pageHtml,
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

  const response = await postJson(`${base}/api/comments/suggest`, {});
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

  const errorsResponse = await postJson(`${base}/api/comments/suggest`, {});
  expect(errorsResponse.status).toBe(200);
  const errorBody = (await errorsResponse.json()) as { errors: Record<string, string> };
  expect(errorBody.errors['youtube:c1']).toContain('failed');
  expect(errorBody.errors['youtube:c1']).not.toContain('EAAsecret');

  const invalid = await postJson(`${base}/api/comments/suggest`, '{bad');
  expect(invalid.status).toBe(400);
  expect(((await invalid.json()) as { error: string }).error).toBe('invalid JSON');

  const tooBig = await postJson(`${base}/api/comments/suggest`, {
    regenerate: { 'youtube:c1': 'a'.repeat(70_000) },
  });
  expect(tooBig.status).toBe(413);
  expect(((await tooBig.json()) as { error: string }).error).toBe('request body too large');
});

it('logs a rejected suggestion when regenerating and passes only that key', async () => {
  const root = mkdtempSync(join(tmpdir(), 'pp-server-'));
  let received: { comments: SuggestionComment[]; regenerateKeys?: string[] } | null = null;
  const base = await start(
    createDashboardServer({
      pageHtml,
      root,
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

  const response = await postJson(`${base}/api/comments/suggest`, {
    regenerate: { 'youtube:c1': 'Alter Entwurf', 'youtube:unknown': 'x' },
  });
  expect(response.status).toBe(200);
  expect(received!.regenerateKeys).toEqual(['youtube:c1']);

  const history = readReplyHistory(commentsPaths(root).history);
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
  let lastInput: PostReplyInput | null = null;
  const base = await start(
    createDashboardServer({
      pageHtml,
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

  const response = await postJson(`${base}/api/comments/reply`, {
    platform: 'youtube',
    id: 'c1',
    text: 'Wheymen.',
    suggestion: 'Wheymen.',
  });
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ ok: true, replyId: 'r1', action: 'sent' });
  expect(replyCalls).toBe(1);
  expect(lastInput!.comment.id).toBe('c1');
  expect(lastInput!.text).toBe('Wheymen.');
  expect(lastInput!.suggestion).toBe('Wheymen.');

  const stats = await fetch(`${base}/api/stats`);
  const statsBody = (await stats.json()) as DashboardData;
  expect(statsBody.cached).toBe(true);
  expect(statsBody.comments!.youtube.comments).toEqual([]);
  expect(collectCalls).toBe(1);

  const second = await postJson(`${base}/api/comments/reply`, {
    platform: 'youtube',
    id: 'c1',
    text: 'Wheymen.',
    suggestion: 'Wheymen.',
  });
  expect(second.status).toBe(404);
  expect(((await second.json()) as { error: string }).error).toBe('comment is not open');
  expect(replyCalls).toBe(1);
});

it('rejects unknown comments and empty reply text without calling the reply fn', async () => {
  let replyCalls = 0;
  const base = await start(
    createDashboardServer({
      pageHtml,
      collect: async () => withComments,
      reply: async () => {
        replyCalls += 1;
        return { replyId: 'r1', action: 'sent' };
      },
    }),
  );

  const unknown = await postJson(`${base}/api/comments/reply`, {
    platform: 'youtube',
    id: 'nope',
    text: 'Hallo',
    suggestion: '',
  });
  expect(unknown.status).toBe(404);

  const empty = await postJson(`${base}/api/comments/reply`, {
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
      collect: async () => withComments,
      reply: async () => {
        throw new Error('boom EAAsecret');
      },
    }),
  );

  const response = await postJson(`${base}/api/comments/reply`, {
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

  const first = postJson(`${base}/api/comments/suggest`, {});
  await new Promise((resolve) => setTimeout(resolve, 20));
  const second = postJson(`${base}/api/comments/suggest`, {});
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
    body: '{}',
  });
  expect(sameOrigin.status).toBe(200);
  expect(suggestCalls).toBe(1);
});

it('returns 503 for suggestions and 404 for replies when comments are unavailable', async () => {
  const base = await start(createDashboardServer({ pageHtml, collect: async () => sample }));

  const suggest = await postJson(`${base}/api/comments/suggest`, {});
  expect(suggest.status).toBe(503);
  expect(((await suggest.json()) as { error: string }).error).toBe('Comments unavailable');

  const reply = await postJson(`${base}/api/comments/reply`, {
    platform: 'youtube',
    id: 'c1',
    text: 'Wheymen.',
    suggestion: 'Wheymen.',
  });
  expect(reply.status).toBe(404);
});
