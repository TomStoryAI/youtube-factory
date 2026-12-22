import { randomUUID } from 'node:crypto';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { promoPaths } from '../promo/paths';
import { buildAuthUrl, exchangeCode, readClientFile, saveTokenStore } from '../youtube/auth';

const SETUP_HELP = `OAuth client file not found: %PATH%

One-time setup in the Google Cloud Console:
1. Create (or pick) a project and enable "YouTube Data API v3" under APIs & Services.
2. Configure the OAuth consent screen (External is fine); add your Google account
   as a test user while the app is in Testing.
3. Credentials -> Create credentials -> OAuth client ID -> type "Desktop app".
4. Download the JSON and save it as: %PATH%
Then run: npm run promo:auth
`;

function send(res: ServerResponse, status: number, html: string): void {
  res.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(html);
}

async function main(): Promise<void> {
  const paths = promoPaths();
  let client: ReturnType<typeof readClientFile>;
  try {
    client = readClientFile(paths.clientFile);
  } catch (error) {
    console.error(SETUP_HELP.replaceAll('%PATH%', paths.clientFile));
    throw error;
  }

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
    const response = await fetch(
      'https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true',
      { headers: { Authorization: `Bearer ${store.accessToken}` } },
    );
    if (!response.ok) {
      throw new Error(`YouTube API ${response.status}: ${await response.text()}`);
    }
    const body = (await response.json()) as {
      items?: Array<{ id: string; snippet?: { title?: string } }>;
    };
    const channel = body.items?.[0];
    console.log(`authorized: ${channel?.snippet?.title ?? '(unknown)'} (${channel?.id ?? '?'})`);
    saveTokenStore(paths.tokenFile, store);
    console.log(`token saved to ${paths.tokenFile}`);
  } finally {
    server.close();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
