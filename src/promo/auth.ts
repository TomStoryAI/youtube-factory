import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import type { FetchLike } from './youtube';

const AUTH_ENDPOINT = 'https://accounts.google.com/o/oauth2/v2/auth';
const TOKEN_ENDPOINT = 'https://oauth2.googleapis.com/token';
const SCOPE = 'https://www.googleapis.com/auth/youtube.force-ssl';

export interface OAuthClient {
  clientId: string;
  clientSecret: string;
}

export interface TokenStore extends OAuthClient {
  refreshToken: string;
  accessToken: string;
  accessTokenExpiresAt: string;
  scope: string;
}

export function readClientFile(path: string): OAuthClient {
  if (!existsSync(path)) {
    throw new Error(`OAuth client file not found: ${path}`);
  }
  const raw = JSON.parse(readFileSync(path, 'utf8')) as {
    installed?: { client_id?: string; client_secret?: string };
  };
  const clientId = raw.installed?.client_id;
  const clientSecret = raw.installed?.client_secret;
  if (!clientId || !clientSecret) {
    throw new Error(`OAuth client file ${path} is missing installed.client_id/client_secret`);
  }
  return { clientId, clientSecret };
}

export function buildAuthUrl(client: OAuthClient, redirectUri: string, state: string): string {
  const params = new URLSearchParams({
    client_id: client.clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: SCOPE,
    access_type: 'offline',
    prompt: 'consent',
    state,
  });
  return `${AUTH_ENDPOINT}?${params.toString()}`;
}

export async function exchangeCode(
  client: OAuthClient,
  code: string,
  redirectUri: string,
  fetchImpl: FetchLike = fetch,
  now: Date = new Date(),
): Promise<TokenStore> {
  const response = await fetchImpl(TOKEN_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      client_id: client.clientId,
      client_secret: client.clientSecret,
      redirect_uri: redirectUri,
    }).toString(),
  });
  if (!response.ok) {
    throw new Error(`YouTube auth failed: ${response.status} ${await response.text()}`);
  }
  const body = (await response.json()) as {
    access_token: string;
    refresh_token?: string;
    expires_in: number;
    scope?: string;
  };
  if (!body.refresh_token) {
    throw new Error('YouTube auth failed: no refresh_token returned (revoke and retry with prompt=consent)');
  }
  return {
    ...client,
    refreshToken: body.refresh_token,
    accessToken: body.access_token,
    accessTokenExpiresAt: new Date(now.getTime() + body.expires_in * 1000).toISOString(),
    scope: body.scope ?? SCOPE,
  };
}

export async function refreshAccessToken(
  store: TokenStore,
  fetchImpl: FetchLike = fetch,
  now: Date = new Date(),
): Promise<TokenStore> {
  const response = await fetchImpl(TOKEN_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: store.refreshToken,
      client_id: store.clientId,
      client_secret: store.clientSecret,
    }).toString(),
  });
  if (!response.ok) {
    throw new Error(`YouTube auth refresh failed: ${response.status} ${await response.text()}`);
  }
  const body = (await response.json()) as {
    access_token: string;
    refresh_token?: string;
    expires_in: number;
    scope?: string;
  };
  return {
    ...store,
    refreshToken: body.refresh_token ?? store.refreshToken,
    accessToken: body.access_token,
    accessTokenExpiresAt: new Date(now.getTime() + body.expires_in * 1000).toISOString(),
    scope: body.scope ?? store.scope,
  };
}

function isFresh(store: TokenStore, now: Date): boolean {
  return Date.parse(store.accessTokenExpiresAt) - 60_000 > now.getTime();
}

export async function getAccessToken(
  store: TokenStore,
  fetchImpl: FetchLike = fetch,
  now: Date = new Date(),
): Promise<string> {
  if (isFresh(store, now)) return store.accessToken;
  const refreshed = await refreshAccessToken(store, fetchImpl, now);
  return refreshed.accessToken;
}

export function saveTokenStore(path: string, store: TokenStore): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(store, null, 2) + '\n');
}

export function loadTokenStore(path: string): TokenStore {
  if (!existsSync(path)) {
    throw new Error(`YouTube token file missing at ${path} - run: npm run promo:auth`);
  }
  return JSON.parse(readFileSync(path, 'utf8')) as TokenStore;
}

export async function ensureToken(
  path: string,
  fetchImpl: FetchLike = fetch,
  now: Date = new Date(),
): Promise<string> {
  const store = loadTokenStore(path);
  if (isFresh(store, now)) return store.accessToken;
  const refreshed = await refreshAccessToken(store, fetchImpl, now);
  saveTokenStore(path, refreshed);
  return refreshed.accessToken;
}
