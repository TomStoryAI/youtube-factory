import { randomUUID } from 'node:crypto';
import { createServer, type ServerResponse } from 'node:http';
import { createInterface } from 'node:readline/promises';
import { channelAccount } from '../channels/discover';
import {
  buildAuthUrl,
  completeAuth,
  extractCode,
  readClientFile,
  saveTokenStore,
} from '../instagram/auth';
import { instagramPaths } from '../instagram/paths';

function setupHelp(clientFile: string, account: string): string {
  const target = account ? `@${account}` : 'your Instagram account';
  return `Instagram client file not found or invalid: ${clientFile}

One-time setup in the Meta developer dashboard:
1. Create an app at https://developers.facebook.com/apps and add the
   "Instagram" product / Instagram Login for ${target}.
2. Add ${target} (Professional/Business account) to the app and register
   the redirect URI below under the Instagram Login OAuth settings.
3. Copy the Instagram App ID and App Secret into ${clientFile}:
   { "instagramAppId": "...", "instagramAppSecret": "...", "redirectUri": "http://127.0.0.1:8723/callback" }
   If Meta rejects an HTTP loopback redirect URI, register an HTTPS URI
   (e.g. https://localhost:8723/callback) and run: npm run instagram:auth -- --manual
Then run: npm run instagram:auth
`;
}

function send(res: ServerResponse, status: number, html: string): void {
  res.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(html);
}

async function main(): Promise<void> {
  const manual = process.argv.includes('--manual');
  const paths = instagramPaths();

  let client: ReturnType<typeof readClientFile>;
  try {
    client = readClientFile(paths.clientFile);
  } catch (error) {
    console.error(setupHelp(paths.clientFile, channelAccount(process.cwd(), 'instagram')));
    throw error;
  }

  const state = randomUUID();
  const authUrl = buildAuthUrl(client, state);
  let code: string;

  if (manual) {
    console.log(
      'Open this URL, let the browser redirect to your registered redirect URI, then paste',
    );
    console.log('the full address-bar URL (or just the code):\n');
    console.log(authUrl);
    console.log('');
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    try {
      const pasted = await rl.question('Redirect URL or code: ');
      code = extractCode(pasted);
    } finally {
      rl.close();
    }
  } else {
    const redirect = new URL(client.redirectUri);
    if (redirect.protocol !== 'http:' || redirect.hostname !== '127.0.0.1' || !redirect.port) {
      throw new Error(
        `Loopback auth needs an http://127.0.0.1:<port>/... redirectUri (got ${client.redirectUri}); use --manual for an HTTPS redirect URI`,
      );
    }

    let resolveCode: (value: string) => void;
    let rejectCode: (error: Error) => void;
    const codePromise = new Promise<string>((resolve, reject) => {
      resolveCode = resolve;
      rejectCode = reject;
    });

    const server = createServer((req, res) => {
      const url = new URL(req.url ?? '/', redirect.origin);
      if (url.pathname !== redirect.pathname) {
        send(res, 404, 'Not found');
        return;
      }
      const error = url.searchParams.get('error');
      if (error) {
        const description = url.searchParams.get('error_description') ?? error;
        send(res, 400, `<p>Autorisierung abgebrochen: ${description}</p>`);
        rejectCode(new Error(`Instagram authorization failed: ${description}`));
        return;
      }
      if (url.searchParams.get('state') !== state) {
        send(res, 400, '<p>Ungültiger state.</p>');
        rejectCode(new Error('Invalid OAuth state'));
        return;
      }
      const received = url.searchParams.get('code');
      if (!received) {
        send(res, 400, '<p>Kein code erhalten.</p>');
        rejectCode(new Error('No code received from Instagram'));
        return;
      }
      send(res, 200, '<p>Autorisiert. Du kannst das Fenster schließen.</p>');
      resolveCode(received);
    });

    await new Promise<void>((resolve) =>
      server.listen(Number(redirect.port), '127.0.0.1', resolve),
    );
    console.log('Open this URL in your browser and allow access:\n');
    console.log(authUrl);

    try {
      code = await codePromise;
    } finally {
      server.close();
    }
  }

  const store = await completeAuth(client, code);
  console.log(`authorized: @${store.username} (${store.userId})`);
  saveTokenStore(paths.tokenFile, store);
  console.log(`token saved to ${paths.tokenFile}`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
