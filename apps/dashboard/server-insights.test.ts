import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { AllAnalytics } from '@youtube-factory/platforms/analytics/all';
import { afterEach, expect, it } from 'vitest';
import { createDashboardServer } from './server';

let server: Server | undefined;
afterEach(async () => {
  await new Promise<void>((resolve) => {
    if (server) server.close(() => resolve());
    else resolve();
  });
  server = undefined;
});

const round = (checkedAt: string): AllAnalytics => ({
  version: 2,
  checkedAt,
  channels: [],
  failed: [],
  notConnected: [],
  reviewsDue: [],
});

async function start(
  saved: AllAnalytics | null,
  collectInsights: () => Promise<AllAnalytics>,
): Promise<string> {
  const created = createDashboardServer({
    channels: [],
    collectInsights,
    savedInsights: () => saved,
    now: () => Date.parse('2026-12-26T12:00:00Z'),
  });
  server = created;
  await new Promise<void>((resolve) => created.listen(0, '127.0.0.1', resolve));
  return `http://127.0.0.1:${(created.address() as AddressInfo).port}/api/insights`;
}

it('serves a fresh saved round and collects on refresh', async () => {
  let calls = 0;
  const url = await start(round('2026-12-26T08:00:00Z'), async () => {
    calls += 1;
    return round('2026-12-26T12:00:00Z');
  });
  expect((await (await fetch(url)).json()).cached).toBe(true);
  expect(calls).toBe(0);
  const fresh = await (await fetch(`${url}?refresh=1`)).json();
  expect([fresh.cached, fresh.checkedAt, calls]).toEqual([false, '2026-12-26T12:00:00Z', 1]);
});

it('collects again when the saved round is older than six hours', async () => {
  const url = await start(round('2026-12-26T05:59:00Z'), async () => round('new'));
  expect((await (await fetch(url)).json()).checkedAt).toBe('new');
});

it('rejects other methods and foreign origins, and redacts errors', async () => {
  const url = await start(null, async () => {
    throw new Error('failed with ya29.secret-token');
  });
  expect((await fetch(url, { method: 'POST' })).status).toBe(405);
  expect((await fetch(url, { headers: { Origin: 'https://evil.example' } })).status).toBe(403);
  const failed = await fetch(url);
  expect(failed.status).toBe(500);
  expect(await failed.text()).not.toContain('secret-token');
});
