import { spawn as nodeSpawn, type ChildProcess } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { delimiter, join } from 'node:path';
import type { FetchLike } from './config';

export interface VideoServer {
  localUrl: string;
  close(): Promise<void>;
}

export async function startVideoServer(
  filePath: string,
  fileName = 'final.mp4',
  port = 0,
): Promise<VideoServer> {
  const token = randomBytes(16).toString('hex');
  const videoPath = `/v/${token}/${fileName}`;
  const fileSize = statSync(filePath).size;

  const server = createServer((req, res) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, { Allow: 'GET, HEAD' });
      res.end();
      return;
    }
    const url = new URL(req.url ?? '/', 'http://127.0.0.1');
    if (url.pathname !== videoPath) {
      res.writeHead(404);
      res.end();
      return;
    }
    res.writeHead(200, {
      'Content-Type': 'video/mp4',
      'Content-Length': fileSize,
    });
    if (req.method === 'HEAD') {
      res.end();
      return;
    }
    const stream = createReadStream(filePath);
    stream.on('error', () => res.destroy());
    stream.pipe(res);
  });

  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', () => resolve());
  });
  const address = server.address() as AddressInfo;

  return {
    localUrl: `http://127.0.0.1:${address.port}${videoPath}`,
    close: () =>
      new Promise<void>((resolve, reject) => {
        server.closeAllConnections?.();
        server.close((error) => (error ? reject(error) : resolve()));
      }),
  };
}

export function findCloudflared(env: NodeJS.ProcessEnv = process.env): boolean {
  const pathValue = env.PATH ?? env.Path ?? '';
  const names = process.platform === 'win32' ? ['cloudflared.exe', 'cloudflared'] : ['cloudflared'];
  for (const dir of pathValue.split(delimiter)) {
    if (!dir) continue;
    for (const name of names) {
      if (existsSync(join(dir, name))) return true;
    }
  }
  return false;
}

export function parseTunnelUrl(output: string): string | undefined {
  const match = output.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/i);
  return match?.[0];
}

export interface TunnelHandle {
  publicUrl: string;
  close(): Promise<void>;
}

export interface QuickTunnelOptions {
  bin?: string;
  timeoutMs?: number;
  spawnImpl?: typeof nodeSpawn;
}

export function startQuickTunnel(
  localUrl: string,
  opts: QuickTunnelOptions = {},
): Promise<TunnelHandle> {
  const bin = opts.bin ?? 'cloudflared';
  const timeoutMs = opts.timeoutMs ?? 30_000;
  const spawnImpl = opts.spawnImpl ?? nodeSpawn;

  return new Promise<TunnelHandle>((resolve, reject) => {
    const child: ChildProcess = spawnImpl(
      bin,
      ['tunnel', '--url', localUrl, '--no-autoupdate'],
      { stdio: ['ignore', 'pipe', 'pipe'], shell: false },
    );
    let output = '';
    let settled = false;
    let timer: NodeJS.Timeout | undefined;

    const cleanup = () => {
      if (timer) clearTimeout(timer);
      child.stdout?.off('data', onData);
      child.stderr?.off('data', onData);
      child.off('error', onError);
      child.off('exit', onExit);
    };

    const fail = (error: Error) => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(error);
    };

    const onData = (chunk: Buffer | string) => {
      if (settled) return;
      output += chunk.toString();
      const url = parseTunnelUrl(output);
      if (!url) return;
      settled = true;
      cleanup();
      resolve({
        publicUrl: url,
        close: async () => {
          if (child.exitCode !== null || child.signalCode !== null) return;
          await new Promise<void>((done) => {
            const killTimer = setTimeout(() => {
              try {
                child.kill('SIGKILL');
              } catch {
                // already dead
              }
              done();
            }, 2000);
            child.once('exit', () => {
              clearTimeout(killTimer);
              done();
            });
            try {
              child.kill();
            } catch {
              clearTimeout(killTimer);
              done();
            }
          });
        },
      });
    };

    const onError = (error: Error) => fail(new Error(`cloudflared failed to start: ${error.message}`));
    const onExit = (code: number | null, signal: NodeJS.Signals | null) =>
      fail(
        new Error(
          `cloudflared exited before providing a tunnel URL (code ${code ?? 'null'}, signal ${signal ?? 'null'})`,
        ),
      );

    timer = setTimeout(() => {
      try {
        child.kill();
      } catch {
        // ignore
      }
      fail(new Error(`cloudflared did not provide a tunnel URL within ${timeoutMs} ms`));
    }, timeoutMs);
    timer.unref?.();

    child.stdout?.on('data', onData);
    child.stderr?.on('data', onData);
    child.once('error', onError);
    child.once('exit', onExit);
  });
}

export async function verifyPublicUrl(
  url: string,
  expectedBytes: number,
  fetchImpl: FetchLike = fetch,
): Promise<void> {
  const response = await fetchImpl(url, { method: 'HEAD' });
  if (!response.ok) {
    throw new Error(`public video URL check failed: HTTP ${response.status}`);
  }
  const header = response.headers.get('content-length');
  if (header !== null && Number(header) !== expectedBytes) {
    throw new Error(
      `public video URL content-length mismatch: expected ${expectedBytes}, got ${header}`,
    );
  }
}
