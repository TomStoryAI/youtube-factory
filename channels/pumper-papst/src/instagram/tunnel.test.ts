import type { spawn } from 'node:child_process';
import { EventEmitter } from 'node:events';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PassThrough } from 'node:stream';
import { afterEach, describe, expect, it } from 'vitest';
import type { FetchLike } from './config';
import {
  findCloudflared,
  parseTunnelUrl,
  startQuickTunnel,
  startVideoServer,
  type VideoServer,
  verifyPublicUrl,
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
      new URL(
        url.pathname.replace(/\/v\/[a-f0-9]{32}\//, '/v/' + '0'.repeat(32) + '/'),
        server.localUrl,
      ),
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

interface FakeChild extends EventEmitter {
  stdout: PassThrough;
  stderr: PassThrough;
  exitCode: number | null;
  signalCode: NodeJS.Signals | null;
  killCalls: number;
  kill(signal?: NodeJS.Signals | number): boolean;
}

function makeFakeChild(): FakeChild {
  const child = new EventEmitter() as FakeChild;
  child.stdout = new PassThrough();
  child.stderr = new PassThrough();
  child.exitCode = null;
  child.signalCode = null;
  child.killCalls = 0;
  child.kill = () => {
    child.killCalls += 1;
    child.exitCode = 0;
    queueMicrotask(() => child.emit('exit', 0, null));
    return true;
  };
  return child;
}

function fakeSpawn(child: FakeChild): {
  spawnImpl: typeof spawn;
  seen: { bin?: string; args?: string[]; opts?: { shell?: boolean; stdio?: unknown } };
} {
  const seen: { bin?: string; args?: string[]; opts?: { shell?: boolean; stdio?: unknown } } = {};
  const spawnImpl = ((bin: string, args: string[], opts: typeof seen.opts) => {
    seen.bin = bin;
    seen.args = args;
    seen.opts = opts;
    return child;
  }) as unknown as typeof spawn;
  return { spawnImpl, seen };
}

describe('startQuickTunnel', () => {
  it('spawns cloudflared on the local URL and resolves when the URL spans stdout and stderr chunks', async () => {
    const child = makeFakeChild();
    const { spawnImpl, seen } = fakeSpawn(child);

    const promise = startQuickTunnel('http://127.0.0.1:1234', { spawnImpl });
    child.stdout.write('INF | https://abc.try');
    child.stderr.write('cloudflare.com | ready\n');
    const handle = await promise;

    expect(handle.publicUrl).toBe('https://abc.trycloudflare.com');
    expect(seen.bin).toBe('cloudflared');
    expect(seen.args).toEqual(['tunnel', '--url', 'http://127.0.0.1:1234', '--no-autoupdate']);
    expect(seen.opts?.shell).toBe(false);
  });

  it('close kills the process and resolves once it exits, and is idempotent', async () => {
    const child = makeFakeChild();
    const { spawnImpl } = fakeSpawn(child);
    const promise = startQuickTunnel('http://127.0.0.1:1234', { spawnImpl });
    child.stdout.write('https://abc.trycloudflare.com\n');
    const handle = await promise;

    await handle.close();
    expect(child.killCalls).toBe(1);
    await handle.close();
    expect(child.killCalls).toBe(1);
  });

  it('rejects when cloudflared exits before printing a URL', async () => {
    const child = makeFakeChild();
    const { spawnImpl } = fakeSpawn(child);
    const promise = startQuickTunnel('http://127.0.0.1:1234', { spawnImpl });

    child.emit('exit', 1, null);
    await expect(promise).rejects.toThrow(/exited before providing a tunnel URL/);
  });

  it('rejects and kills cloudflared when no URL appears before the timeout', async () => {
    const child = makeFakeChild();
    const { spawnImpl } = fakeSpawn(child);

    await expect(
      startQuickTunnel('http://127.0.0.1:1234', { spawnImpl, timeoutMs: 20 }),
    ).rejects.toThrow(/within 20 ms/);
    expect(child.killCalls).toBe(1);
  });

  it('rejects cleanly when the process fails to spawn', async () => {
    const child = makeFakeChild();
    const { spawnImpl } = fakeSpawn(child);
    const promise = startQuickTunnel('http://127.0.0.1:1234', { spawnImpl });

    child.emit('error', new Error('ENOENT'));
    await expect(promise).rejects.toThrow(/cloudflared failed to start: ENOENT/);
  });
});

describe('verifyPublicUrl', () => {
  it('passes on HEAD 200 with matching content-length', async () => {
    let seenMethod = '';
    const fetchImpl: FetchLike = async (_url, init) => {
      seenMethod = init?.method ?? 'GET';
      return new Response(null, { status: 200, headers: { 'content-length': '42' } });
    };
    await expect(
      verifyPublicUrl('https://x.trycloudflare.com/v/t/v.mp4', 42, fetchImpl),
    ).resolves.toBeUndefined();
    expect(seenMethod).toBe('HEAD');
  });

  it('rejects on 404', async () => {
    const fetchImpl: FetchLike = async () => new Response(null, { status: 404 });
    await expect(
      verifyPublicUrl('https://x.trycloudflare.com/v/t/v.mp4', 42, fetchImpl),
    ).rejects.toThrow(/404/);
  });

  it('rejects on a content-length mismatch', async () => {
    const fetchImpl: FetchLike = async () =>
      new Response(null, { status: 200, headers: { 'content-length': '41' } });
    await expect(
      verifyPublicUrl('https://x.trycloudflare.com/v/t/v.mp4', 42, fetchImpl),
    ).rejects.toThrow(/content-length/i);
  });
});
