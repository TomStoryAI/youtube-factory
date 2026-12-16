import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { afterEach, expect, it } from 'vitest';
import type { DashboardData } from '../stats/types';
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

it('returns 404 for unknown paths and 405 for non-GET methods', async () => {
  const base = await start(createDashboardServer({ pageHtml, collect: async () => sample }));

  expect((await fetch(`${base}/nope`)).status).toBe(404);
  expect((await fetch(`${base}/api/stats`, { method: 'POST' })).status).toBe(405);
});
