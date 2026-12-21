import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { resolveChannel } from '../channels/config';
import type { ChannelInfo } from '../channels/types';
import type { FetchLike } from './client';
import {
  channelYouTubeTokenFile,
  findYouTubeClientFile,
  verifyGrantedChannel,
} from './oauth-grant';

function tempDir(prefix: string): string {
  return mkdtempSync(join(tmpdir(), prefix));
}

function channelAt(root: string): ChannelInfo {
  return resolveChannel({
    projectRoot: root,
    config: { slug: 'demo', name: 'Demo', youtube: { channelId: 'UC1', status: 'done' } },
  });
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status });
}

it('returns the channel token path under the channel project .secrets', () => {
  const root = tempDir('bf-grant-');
  expect(channelYouTubeTokenFile(channelAt(root))).toBe(
    join(root, '.secrets', 'youtube-oauth.json'),
  );
});

it('prefers the shared client file, falls back to the channel project, else throws', () => {
  const root = tempDir('bf-grant-proj-');
  const shared = tempDir('bf-grant-shared-');
  const channel = channelAt(root);

  expect(() => findYouTubeClientFile(channel, shared)).toThrow('OAuth client file not found');

  mkdirSync(join(root, '.secrets'), { recursive: true });
  writeFileSync(join(root, '.secrets', 'youtube-client.json'), '{}');
  expect(findYouTubeClientFile(channel, shared)).toBe(
    join(root, '.secrets', 'youtube-client.json'),
  );

  writeFileSync(join(shared, 'youtube-client.json'), '{}');
  expect(findYouTubeClientFile(channel, shared)).toBe(join(shared, 'youtube-client.json'));
});

it('verifies the granted channel matches the expected channel id', async () => {
  const seen: Array<{ url: string; auth: string | null }> = [];
  const fetchImpl: FetchLike = async (input, init) => {
    seen.push({ url: String(input), auth: new Headers(init?.headers).get('Authorization') });
    return jsonResponse({ items: [{ id: 'UC1', snippet: { title: 'Demo Kanal' } }] });
  };

  const granted = await verifyGrantedChannel(fetchImpl, 'tok-1', 'UC1');

  expect(granted).toEqual({ id: 'UC1', title: 'Demo Kanal' });
  expect(seen).toEqual([
    {
      url: 'https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true',
      auth: 'Bearer tok-1',
    },
  ]);
});

it('rejects a mismatched channel, an empty response and HTTP errors', async () => {
  const mismatch: FetchLike = async () =>
    jsonResponse({ items: [{ id: 'UC_OTHER', snippet: { title: 'Anderer' } }] });
  await expect(verifyGrantedChannel(mismatch, 'tok', 'UC1')).rejects.toThrow(
    'authorized channel Anderer (UC_OTHER) does not match channel.json youtube.channelId (UC1)',
  );

  const empty: FetchLike = async () => jsonResponse({ items: [] });
  await expect(verifyGrantedChannel(empty, 'tok', 'UC1')).rejects.toThrow(
    'authorized token has no YouTube channel',
  );

  const httpError: FetchLike = async () =>
    jsonResponse({ error: { message: 'bad request' } }, 401);
  await expect(verifyGrantedChannel(httpError, 'tok', 'UC1')).rejects.toThrow(
    'YouTube API 401: bad request',
  );
});
