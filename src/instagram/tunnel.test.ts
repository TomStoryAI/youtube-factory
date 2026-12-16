import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import type { FetchLike } from './config';
import {
  findCloudflared,
  parseTunnelUrl,
  startVideoServer,
  verifyPublicUrl,
  type VideoServer,
} from './tunnel';

const servers: VideoServer[] = [];

afterEach(async () => {
  while (servers.length > 0) {
    await servers.pop()!.close();
  }
});

function tempDir(prefix: string): string {
  return mkdtempSync(join(tmpdir(), prefix));
}

describe('startVideoServer', () => {
  it('serves only GET/HEAD on the random video path with correct headers and bytes', async () => {
    const dir = tempDir('ig-server-');
    const file = join(dir, 'video.mp4');
    const content = Buffer.from('hello');
    writeFileSync(file, content);

    const server = await startVideoServer(file, 'final.mp4');
    servers.push(server);
    const url = new URL(server.localUrl);
    expect(url.hostname).toBe('127.0.0.1');
    expect(url.pathname).toMatch(/^\/v\/[a-f0-9]{32}\/final\.mp4$/);

    const head = await fetch(server.localUrl, { method: 'HEAD' });
    expect(head.status).toBe(200);
    expect(head.headers.get('content-type')).toBe('video/mp4');
    expect(head.headers.get('content-length')).toBe(String(content.length));

    const get = await fetch(server.localUrl);
    expect(get.status).toBe(200);
    expect(Buffer.from(await get.arrayBuffer())).toEqual(content);

    const other = await fetch(new URL('/other', server.localUrl));
    expect(other.status).toBe(404);

    const wrongToken = await fetch(
      new URL(url.pathname.replace(/\/v\/[a-f0-9]{32}\//, '/v/' + '0'.repeat(32) + '/'), server.localUrl),
    );
    expect(wrongToken.status).toBe(404);

    const wrongMethod = await fetch(server.localUrl, { method: 'POST' });
    expect(wrongMethod.status).toBe(405);
  });

  it('refuses connections after close', async () => {
    const dir = tempDir('ig-server-');
    const file = join(dir, 'video.mp4');
    writeFileSync(file, 'hello');
    const server = await startVideoServer(file);
    const url = server.localUrl;
    await server.close();
    await expect(fetch(url)).rejects.toThrow();
  });
});

describe('parseTunnelUrl', () => {
  it('finds the quick tunnel URL in cloudflared log output', () => {
    const output = [
      '\u001b[32m2026-12-16T10:00:00Z INF\u001b[0m Thank you for trying Cloudflare Tunnel.',
      '\u001b[32mINF\u001b[0m |  https://bright-sun-1234.trycloudflare.com  |',
    ].join('\n');
    expect(parseTunnelUrl(output)).toBe('https://bright-sun-1234.trycloudflare.com');
  });

  it('returns undefined when no tunnel URL is present', () => {
    expect(parseTunnelUrl('INF starting tunnel\nINF connection registered')).toBeUndefined();
  });
});

describe('findCloudflared', () => {
  it('finds cloudflared on PATH', () => {
    const dir = tempDir('ig-bin-');
    const exe = process.platform === 'win32' ? 'cloudflared.exe' : 'cloudflared';
    writeFileSync(join(dir, exe), '');
    expect(findCloudflared({ PATH: dir })).toBe(true);
  });

  it('returns false when cloudflared is not on PATH', () => {
    expect(findCloudflared({ PATH: tempDir('ig-empty-') })).toBe(false);
  });
});

describe('verifyPublicUrl', () => {
  it('passes on HEAD 200 with matching content-length', async () => {
    let seenMethod = '';
    const fetchImpl: FetchLike = async (_url, init) => {
      seenMethod = init?.method ?? 'GET';
      return new Response(null, { status: 200, headers: { 'content-length': '42' } });
    };
    await expect(verifyPublicUrl('https://x.trycloudflare.com/v/t/v.mp4', 42, fetchImpl)).resolves.toBeUndefined();
    expect(seenMethod).toBe('HEAD');
  });

  it('rejects on 404', async () => {
    const fetchImpl: FetchLike = async () => new Response(null, { status: 404 });
    await expect(verifyPublicUrl('https://x.trycloudflare.com/v/t/v.mp4', 42, fetchImpl)).rejects.toThrow(/404/);
  });

  it('rejects on a content-length mismatch', async () => {
    const fetchImpl: FetchLike = async () =>
      new Response(null, { status: 200, headers: { 'content-length': '41' } });
    await expect(verifyPublicUrl('https://x.trycloudflare.com/v/t/v.mp4', 42, fetchImpl)).rejects.toThrow(/content-length/i);
  });
});
