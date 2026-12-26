import { randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { ANALYTICS_SCOPES, connectedChannelIds, saveAnalyticsToken } from '../analytics/store';
import { DEFAULT_SHARED_SECRETS_DIR } from '../channels/config';
import { discoverChannels } from '../channels/discover';
import { ensurePrivateDir } from '../security/private-dir';
import { redactSecrets } from '../security/redact';
import { buildAuthUrl, createPkce, exchangeCode, readClientFile } from '../youtube/auth';
import { readGrantedChannel } from '../youtube/oauth-grant';
import { startOAuthCallback } from './youtube-auth';

/** Connects one channel after the other until nobody answers for five minutes. */
async function main(): Promise<void> {
  const client = readClientFile(join(DEFAULT_SHARED_SECRETS_DIR, 'youtube-client.json'));
  ensurePrivateDir(DEFAULT_SHARED_SECRETS_DIR);
  const factory = discoverChannels().channels;

  for (;;) {
    const connected = connectedChannelIds(DEFAULT_SHARED_SECRETS_DIR);
    const missing = factory.filter(
      ({ config }) => config.youtube?.channelId && !connected.includes(config.youtube.channelId),
    );
    console.log(
      `\n${connected.length} connected. Factory channels missing: ${missing.map((c) => c.name).join(', ') || 'none'}`,
    );
    const state = randomUUID();
    const pkce = createPkce();
    const callback = await startOAuthCallback({ state });
    const redirectUri = `http://127.0.0.1:${callback.port}/oauth2/callback`;
    console.log('Open this link, pick ONE channel and allow both read-only permissions:');
    console.log(buildAuthUrl(client, redirectUri, state, { scopes: ANALYTICS_SCOPES, pkce }));
    try {
      const code = await callback.code;
      const store = await exchangeCode(client, code, redirectUri, fetch, new Date(), pkce);
      const granted = await readGrantedChannel(fetch, store.accessToken);
      saveAnalyticsToken(DEFAULT_SHARED_SECRETS_DIR, granted.id, store);
      console.log(`connected: ${granted.title} (${granted.id})`);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (message.includes('timed out')) {
        console.log('No answer for five minutes, stopping.');
        return;
      }
      console.error(`not connected: ${redactSecrets(message)}`);
    } finally {
      callback.close();
    }
  }
}

main().catch((error) => {
  console.error(redactSecrets(error instanceof Error ? error.message : String(error)));
  process.exit(1);
});
