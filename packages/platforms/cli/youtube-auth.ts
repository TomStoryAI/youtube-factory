import { randomUUID } from 'node:crypto';
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { assertSharedSecretsMigrated, DEFAULT_SHARED_SECRETS_DIR } from '../channels/config';
import { discoverChannels } from '../channels/discover';
import type { ChannelInfo } from '../channels/types';
import { buildAuthUrl, exchangeCode, readClientFile, saveTokenStore } from '../youtube/auth';
import {
  channelYouTubeTokenFile,
  findYouTubeClientFile,
  verifyGrantedChannel,
} from '../youtube/oauth-grant';

const DEFAULT_CALLBACK_TIMEOUT_MS = 5 * 60_000;

const CALLBACK_HEADERS = {
  'Content-Type': 'text/html; charset=utf-8',
  'Cache-Control': 'no-store',
  'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'; base-uri 'none'",
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
} as const;

function send(res: ServerResponse, status: number, html: string): void {
  res.writeHead(status, CALLBACK_HEADERS);
  res.end(`<!doctype html><meta charset="utf-8"><p>${html}</p>`);
}

export interface OAuthCallbackOptions {
  state: string;
  timeoutMs?: number;
}

export interface OAuthCallback {
  port: number;
  code: Promise<string>;
  close(): void;
}

/**
 * Loopback callback server for the YouTube OAuth code flow. Validates the
 * Host header and the state parameter before looking at anything else, never
 * reflects query values into HTML, and rejects after `timeoutMs`.
 */
export async function startOAuthCallback(options: OAuthCallbackOptions): Promise<OAuthCallback> {
  const timeoutMs = options.timeoutMs ?? DEFAULT_CALLBACK_TIMEOUT_MS;
  let resolveCode!: (code: string) => void;
  let rejectCode!: (error: Error) => void;
  let settled = false;
  let timer: NodeJS.Timeout | undefined;
  const code = new Promise<string>((resolve, reject) => {
    resolveCode = resolve;
    rejectCode = reject;
  });

  const settle = (fn: () => void) => {
    if (settled) return;
    settled = true;
    if (timer) clearTimeout(timer);
    fn();
  };

  const server: Server = createServer((req: IncomingMessage, res: ServerResponse) => {
    const host = String(req.headers.host ?? '');
    const hostname = host.replace(/:\d+$/, '').toLowerCase();
    if (hostname !== '127.0.0.1' && hostname !== 'localhost') {
      send(res, 403, 'Forbidden.');
      return;
    }
    const url = new URL(req.url ?? '/', 'http://127.0.0.1');
    if (url.pathname !== '/oauth2/callback') {
      send(res, 404, 'Not found.');
      return;
    }
    if (url.searchParams.get('state') !== options.state) {
      send(res, 400, 'Ungueltiger state.');
      return;
    }
    const error = url.searchParams.get('error');
    if (error) {
      send(res, 400, 'Autorisierung abgebrochen. Du kannst das Fenster schliessen.');
      settle(() => rejectCode(new Error(`OAuth error: ${error}`)));
      return;
    }
    const received = url.searchParams.get('code');
    if (!received) {
      send(res, 400, 'Kein code erhalten.');
      return;
    }
    send(res, 200, 'Autorisiert. Du kannst das Fenster schliessen.');
    settle(() => resolveCode(received));
  });

  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = (server.address() as AddressInfo).port;

  timer = setTimeout(() => {
    settle(() => rejectCode(new Error(`OAuth callback timed out after ${timeoutMs} ms`)));
  }, timeoutMs);
  timer.unref?.();

  const close = () => {
    if (timer) clearTimeout(timer);
    server.close();
  };
  void code.catch(() => undefined);
  return { port, code, close };
}

/** Signs one channel in. `show` gets the address the owner has to open; only the owner can allow the access there. */
export async function connectYouTube(
  channel: ChannelInfo,
  show: (url: string) => void | Promise<void>,
): Promise<string> {
  const slug = channel.slug;
  const expectedId = channel.config.youtube?.channelId;
  if (!expectedId) throw new Error(`set youtube.channelId in channel.json for ${slug} first`);

  let client: ReturnType<typeof readClientFile>;
  try {
    client = readClientFile(findYouTubeClientFile(channel, DEFAULT_SHARED_SECRETS_DIR));
  } catch (error) {
    assertSharedSecretsMigrated();
    throw error;
  }
  const state = randomUUID();
  const callback = await startOAuthCallback({ state });
  const redirectUri = `http://127.0.0.1:${callback.port}/oauth2/callback`;
  try {
    await show(buildAuthUrl(client, redirectUri, state));
    const store = await exchangeCode(client, await callback.code, redirectUri);
    const granted = await verifyGrantedChannel(fetch, store.accessToken, expectedId);
    saveTokenStore(channelYouTubeTokenFile(channel), store);
    return `${granted.title} (${granted.id})`;
  } finally {
    callback.close();
  }
}

async function main(): Promise<void> {
  const slug = process.argv[2];
  if (!slug) {
    console.error('usage: npm run youtube:auth -- <slug>');
    process.exit(1);
  }

  const { channels } = discoverChannels();
  const channel = channels.find((candidate) => candidate.slug === slug);
  if (!channel) {
    console.error(
      `Unknown channel: ${slug}. Known: ${channels.map((candidate) => candidate.slug).join(', ')}`,
    );
    process.exit(1);
  }

  const granted = await connectYouTube(channel, (url) => {
    console.log(`Open this URL in your browser and allow access:\n\n${url}`);
  });
  console.log(`authorized: ${granted}`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
}
