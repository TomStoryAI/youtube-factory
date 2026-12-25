import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { AllVideos } from '@youtube-factory/platforms/stats/all-videos';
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

async function start(collectVideos: () => Promise<AllVideos>): Promise<string> {
  const created = createDashboardServer({ channels: [], collectVideos });
  server = created;
  await new Promise<void>((resolve) => created.listen(0, '127.0.0.1', resolve));
  return `http://127.0.0.1:${(created.address() as AddressInfo).port}/api/videos`;
}

const sample: AllVideos = { generatedAt: '2026-12-25T12:00:00.000Z', videos: [], errors: [] };

it('caches the list until a refresh is requested', async () => {
  let calls = 0;
  const url = await start(async () => {
    calls += 1;
    return sample;
  });
  expect(await (await fetch(url)).json()).toEqual({ ...sample, cached: false });
  expect(await (await fetch(url)).json()).toEqual({ ...sample, cached: true });
  expect(calls).toBe(1);
  await fetch(`${url}?refresh=1`);
  expect(calls).toBe(2);
});

it('rejects other methods and foreign origins, and redacts errors', async () => {
  const url = await start(async () => {
    throw new Error('failed with ya29.secret-token');
  });
  expect((await fetch(url, { method: 'POST' })).status).toBe(405);
  expect((await fetch(url, { headers: { Origin: 'https://evil.example' } })).status).toBe(403);
  const failed = await fetch(url);
  expect(failed.status).toBe(500);
  expect(await failed.text()).not.toContain('secret-token');
});
