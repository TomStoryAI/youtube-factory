import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { ensurePrivateDir } from '../security/private-dir';
import { saveTokenStore, type TokenStore } from '../youtube/auth';

/** Read-only on purpose: this login can never upload, comment, change or delete anything. */
export const ANALYTICS_SCOPES = [
  'https://www.googleapis.com/auth/yt-analytics.readonly',
  'https://www.googleapis.com/auth/youtube.readonly',
] as const;

const CHANNEL_ID = /^UC[\w-]{22}$/;

export function analyticsDir(sharedSecretsDir: string): string {
  return join(sharedSecretsDir, 'analytics');
}

export function analyticsTokenFile(sharedSecretsDir: string, channelId: string): string {
  if (!CHANNEL_ID.test(channelId)) throw new Error('invalid YouTube channel ID');
  return join(analyticsDir(sharedSecretsDir), `${channelId}.json`);
}

export function connectedChannelIds(sharedSecretsDir: string): string[] {
  const dir = analyticsDir(sharedSecretsDir);
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .map((name) => name.replace(/\.json$/, ''))
    .filter((id) => CHANNEL_ID.test(id))
    .sort();
}

/** Refuses a login that misses a permission or carries more than the read-only ones. */
export function assertReadOnlyScopes(scope: string): void {
  const granted = scope.split(/\s+/).filter(Boolean);
  const allowed: readonly string[] = ANALYTICS_SCOPES;
  const missing = allowed.filter((item) => !granted.includes(item));
  if (missing.length > 0) {
    throw new Error('a permission was not ticked in the Google window; connect this channel again');
  }
  if (granted.some((item) => !allowed.includes(item))) {
    throw new Error('Google granted more than read-only access; nothing was saved');
  }
}

export function saveAnalyticsToken(
  sharedSecretsDir: string,
  channelId: string,
  store: TokenStore,
  protect: (dir: string) => void = ensurePrivateDir,
): string {
  assertReadOnlyScopes(store.scope);
  const file = analyticsTokenFile(sharedSecretsDir, channelId);
  protect(sharedSecretsDir);
  saveTokenStore(file, store);
  return file;
}
