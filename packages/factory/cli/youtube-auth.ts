import { randomUUID } from 'node:crypto';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { DEFAULT_SHARED_SECRETS_DIR } from '../channels/config';
import { discoverChannels } from '../channels/discover';
import { buildAuthUrl, exchangeCode, readClientFile, saveTokenStore } from '../youtube/auth';
import {
  channelYouTubeTokenFile,
  findYouTubeClientFile,
  verifyGrantedChannel,
} from '../youtube/oauth-grant';

function send(res: ServerResponse, status: number, html: string): void {
  res.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(html);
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

  const expectedId = channel.config.youtube?.channelId;
  if (!expectedId) {
    console.error(`set youtube.channelId in channel.json for ${slug} first`);
    process.exit(1);
  }

  const client = readClientFile(findYouTubeClientFile(channel, DEFAULT_SHARED_SECRETS_DIR));

  const state = randomUUID();
  let resolveCode: (code: string) => void;
  let rejectCode: (error: Error) => void;
  const codePromise = new Promise<string>((resolve, reject) => {
    resolveCode = resolve;
    rejectCode = reject;
  });

  const server = createServer((req: IncomingMessage, res: ServerResponse) => {
    const url = new URL(req.url ?? '/', 'http://127.0.0.1');
    if (url.pathname !== '/oauth2/callback') {
      send(res, 404, 'Not found');
      return;
    }
    const error = url.searchParams.get('error');
    const code = url.searchParams.get('code');
    if (error) {
      send(res, 400, `<p>Autorisierung abgebrochen: ${error}</p>`);
      rejectCode(new Error(`OAuth error: ${error}`));
      return;
    }
    if (url.searchParams.get('state') !== state) {
      send(res, 400, '<p>Ungültiger state.</p>');
      return;
    }
    if (!code) {
      send(res, 400, '<p>Kein code erhalten.</p>');
      return;
    }
    send(res, 200, '<p>Autorisiert. Du kannst das Fenster schließen.</p>');
    resolveCode(code);
  });

  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = (server.address() as AddressInfo).port;
  const redirectUri = `http://127.0.0.1:${port}/oauth2/callback`;

  console.log('Open this URL in your browser and allow access:\n');
  console.log(buildAuthUrl(client, redirectUri, state));

  try {
    const code = await codePromise;
    const store = await exchangeCode(client, code, redirectUri);
    const granted = await verifyGrantedChannel(fetch, store.accessToken, expectedId);
    const tokenFile = channelYouTubeTokenFile(channel);
    saveTokenStore(tokenFile, store);
    console.log(`authorized: ${granted.title} (${granted.id})`);
    console.log(`token saved to ${tokenFile}`);
  } finally {
    server.close();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
