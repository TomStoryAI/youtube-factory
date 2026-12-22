import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { z } from 'zod';
import {
  API_VERSION,
  AUTH_SCOPES,
  DEFAULT_REDIRECT_URI,
  type FetchLike,
  GRAPH_BASE,
} from './config';

const AUTH_ENDPOINT = 'https://www.instagram.com/oauth/authorize';
const SHORT_TOKEN_ENDPOINT = 'https://api.instagram.com/oauth/access_token';
const REFRESH_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

const clientSchema = z.object({
  instagramAppId: z.string().min(1),
  instagramAppSecret: z.string().min(1),
  redirectUri: z.string().url().default(DEFAULT_REDIRECT_URI),
});

export interface InstagramClient {
  instagramAppId: string;
  instagramAppSecret: string;
  redirectUri: string;
}

export interface InstagramTokenStore {
  accessToken: string;
  expiresAt: string;
  userId: string;
  username: string;
  scopes: string[];
}

interface OAuthErrorBody {
  error?: { message?: string } | string;
  error_message?: string;
  error_description?: string;
}

async function errorMessage(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as OAuthErrorBody;
    if (typeof body.error === 'object' && body.error?.message) return body.error.message;
    if (typeof body.error === 'string') return body.error_description ?? body.error;
    if (body.error_message) return body.error_message;
    if (body.error_description) return body.error_description;
  } catch {
    // non-JSON error body
  }
  return 'request failed';
}

export function readClientFile(path: string): InstagramClient {
  if (!existsSync(path)) {
    throw new Error(`Instagram client file not found: ${path}`);
  }
  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(path, 'utf8'));
  } catch (error) {
    throw new Error(
      `Invalid Instagram client file ${path}: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
  const result = clientSchema.safeParse(raw);
  if (!result.success) {
    const issues = result.error.issues
      .map((issue) => `${issue.path.join('.') || '(root)'}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid Instagram client file ${path}: ${issues}`);
  }
  return result.data;
}

export function buildAuthUrl(client: InstagramClient, state: string): string {
  const params = new URLSearchParams({
    client_id: client.instagramAppId,
    redirect_uri: client.redirectUri,
    response_type: 'code',
    scope: AUTH_SCOPES.join(','),
    state,
  });
  return `${AUTH_ENDPOINT}?${params.toString()}`;
}

export function extractCode(input: string): string {
  const value = input.trim();
  if (!value) throw new Error('No Instagram authorization code provided');
  if (value.includes('://')) {
    let url: URL;
    try {
      url = new URL(value);
    } catch {
      throw new Error('Invalid Instagram redirect URL');
    }
    const error = url.searchParams.get('error');
    if (error) {
      const description = url.searchParams.get('error_description');
      throw new Error(`Instagram authorization failed: ${description ?? error}`);
    }
    const code = url.searchParams.get('code');
    if (!code) throw new Error('No code parameter in Instagram redirect URL');
    return code;
  }
  return value;
}

export async function exchangeCodeForToken(
  client: InstagramClient,
  code: string,
  fetchImpl: FetchLike = fetch,
  now: Date = new Date(),
): Promise<{ accessToken: string; expiresAt: string }> {
  const shortResponse = await fetchImpl(SHORT_TOKEN_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: client.instagramAppId,
      client_secret: client.instagramAppSecret,
      grant_type: 'authorization_code',
      redirect_uri: client.redirectUri,
      code,
    }).toString(),
  });
  if (!shortResponse.ok) {
    throw new Error(
      `Instagram token exchange failed: ${shortResponse.status} ${await errorMessage(shortResponse)}`,
    );
  }
  const shortBody = (await shortResponse.json()) as { access_token?: string };
  if (!shortBody.access_token) {
    throw new Error('Instagram token exchange failed: no access_token returned');
  }

  const longUrl = new URL(`${GRAPH_BASE}/access_token`);
  longUrl.searchParams.set('grant_type', 'ig_exchange_token');
  longUrl.searchParams.set('client_secret', client.instagramAppSecret);
  longUrl.searchParams.set('access_token', shortBody.access_token);
  const longResponse = await fetchImpl(longUrl.toString());
  if (!longResponse.ok) {
    throw new Error(
      `Instagram long-lived token exchange failed: ${longResponse.status} ${await errorMessage(longResponse)}`,
    );
  }
  const longBody = (await longResponse.json()) as { access_token?: string; expires_in?: number };
  if (!longBody.access_token) {
    throw new Error('Instagram long-lived token exchange failed: no access_token returned');
  }
  const expiresIn = Number(longBody.expires_in ?? 0);
  return {
    accessToken: longBody.access_token,
    expiresAt: new Date(now.getTime() + expiresIn * 1000).toISOString(),
  };
}

export async function fetchMe(
  accessToken: string,
  fetchImpl: FetchLike = fetch,
): Promise<{ userId: string; username: string }> {
  const response = await fetchImpl(`${GRAPH_BASE}/${API_VERSION}/me?fields=user_id,username`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!response.ok) {
    throw new Error(`Instagram /me failed: ${response.status} ${await errorMessage(response)}`);
  }
  const body = (await response.json()) as {
    user_id?: string;
    id?: string;
    username?: string;
  };
  const userId = body.user_id ?? body.id;
  if (!userId || !body.username) {
    throw new Error('Instagram /me failed: missing user_id or username');
  }
  return { userId, username: body.username };
}

export async function completeAuth(
  client: InstagramClient,
  code: string,
  fetchImpl: FetchLike = fetch,
  now: Date = new Date(),
): Promise<InstagramTokenStore> {
  const token = await exchangeCodeForToken(client, code, fetchImpl, now);
  const me = await fetchMe(token.accessToken, fetchImpl);
  return {
    accessToken: token.accessToken,
    expiresAt: token.expiresAt,
    userId: me.userId,
    username: me.username,
    scopes: [...AUTH_SCOPES],
  };
}

export async function refreshToken(
  store: InstagramTokenStore,
  fetchImpl: FetchLike = fetch,
  now: Date = new Date(),
): Promise<InstagramTokenStore> {
  const url = new URL(`${GRAPH_BASE}/refresh_access_token`);
  url.searchParams.set('grant_type', 'ig_refresh_token');
  url.searchParams.set('access_token', store.accessToken);
  const response = await fetchImpl(url.toString());
  if (!response.ok) {
    throw new Error(
      `Instagram token refresh failed: ${response.status} ${await errorMessage(response)}`,
    );
  }
  const body = (await response.json()) as { access_token?: string; expires_in?: number };
  if (!body.access_token) {
    throw new Error('Instagram token refresh failed: no access_token returned');
  }
  const expiresIn = Number(body.expires_in ?? 0);
  return {
    ...store,
    accessToken: body.access_token,
    expiresAt: new Date(now.getTime() + expiresIn * 1000).toISOString(),
  };
}

export function saveTokenStore(path: string, store: InstagramTokenStore): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${JSON.stringify(store, null, 2)}\n`);
}

export function loadTokenStore(path: string): InstagramTokenStore {
  if (!existsSync(path)) {
    throw new Error(`Instagram token file missing at ${path} - run: npm run instagram:auth`);
  }
  return JSON.parse(readFileSync(path, 'utf8')) as InstagramTokenStore;
}

export async function ensureTokenStore(
  path: string,
  fetchImpl: FetchLike = fetch,
  now: Date = new Date(),
): Promise<InstagramTokenStore> {
  const store = loadTokenStore(path);
  if (Date.parse(store.expiresAt) - now.getTime() > REFRESH_WINDOW_MS) {
    return store;
  }
  try {
    const refreshed = await refreshToken(store, fetchImpl, now);
    saveTokenStore(path, refreshed);
    return refreshed;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`Instagram token refresh failed - run: npm run instagram:auth (${message})`);
  }
}
