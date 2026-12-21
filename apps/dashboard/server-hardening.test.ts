import { request as httpRequest, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { PassThrough } from 'node:stream';
import { afterEach, expect, it } from 'vitest';
import { resolveChannel } from '@youtube-factory/factory/channels/config';
import type { DashboardData } from '@youtube-factory/factory/stats/types';
import { readJsonBody } from './server';
import { createDashboardServer } from './server';

const pageHtml = '<!doctype html><title>Dash</title>';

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

const channel = resolveChannel({
  projectRoot: 'C:/tmp/hardening-channel',
  config: { slug: 'alpha', name: 'Alpha', youtube: { channelId: 'UC_ALPHA', status: 'done' } },
});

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

async function start(server: Server): Promise<{ base: string; port: number }> {
  servers.push(server);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as AddressInfo;
  return { base: `http://127.0.0.1:${port}`, port };
}

function rawStatus(
  port: number,
  path: string,
  headers: Record<string, string>,
): Promise<number> {
  return new Promise((resolve, reject) => {
    const req = httpRequest(
      { host: '127.0.0.1', port, path, method: 'GET', headers },
      (res) => {
        res.resume();
        resolve(res.statusCode ?? 0);
      },
    );
    req.on('error', reject);
    req.end();
  });
}

it('rejects foreign Host headers on every route, not only POST', async () => {
  const server = createDashboardServer({
    pageHtml,
    channels: [channel],
    collect: async () => sample,
  });
  const { port } = await start(server);

  for (const path of ['/', '/api/channels', '/api/stats?channel=alpha']) {
    expect(await rawStatus(port, path, { Host: 'evil.example' })).toBe(403);
    expect(await rawStatus(port, path, { Host: `127.0.0.1:${port}` })).toBe(200);
  }
});

it('does not run a stats refresh for a foreign Host', async () => {
  let calls = 0;
  const server = createDashboardServer({
    pageHtml,
    channels: [channel],
    collect: async () => {
      calls += 1;
      return sample;
    },
  });
  const { port } = await start(server);

  expect(
    await rawStatus(port, '/api/stats?channel=alpha&refresh=1', { Host: 'evil.example' }),
  ).toBe(403);
  expect(calls).toBe(0);
});

it('sends hardening headers on HTML and JSON responses', async () => {
  const { base } = await start(
    createDashboardServer({ pageHtml, channels: [channel], collect: async () => sample }),
  );

  const page = await fetch(`${base}/`);
  expect(page.headers.get('content-security-policy')).toContain("frame-ancestors 'none'");
  expect(page.headers.get('x-content-type-options')).toBe('nosniff');
  expect(page.headers.get('referrer-policy')).toBe('no-referrer');

  const api = await fetch(`${base}/api/channels`);
  expect(api.headers.get('x-content-type-options')).toBe('nosniff');
  expect(api.headers.get('referrer-policy')).toBe('no-referrer');
});

it('deduplicates concurrent stats refreshes per channel', async () => {
  let calls = 0;
  const server = createDashboardServer({
    pageHtml,
    channels: [channel],
    cacheTtlMs: 0,
    collect: async () => {
      calls += 1;
      await new Promise((resolve) => setTimeout(resolve, 40));
      return sample;
    },
  });
  const { base } = await start(server);

  const [a, b] = await Promise.all([
    fetch(`${base}/api/stats?channel=alpha&refresh=1`),
    fetch(`${base}/api/stats?channel=alpha&refresh=1`),
  ]);
  expect(a.status).toBe(200);
  expect(b.status).toBe(200);
  expect(calls).toBe(1);
});

it('rejects a request body when the client aborts instead of hanging', async () => {
  const stream = new PassThrough();
  const pending = readJsonBody(stream as unknown as Parameters<typeof readJsonBody>[0]);
  stream.write('{"partial":');
  stream.destroy();
  await expect(pending).rejects.toThrow();
});
