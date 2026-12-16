import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { FetchLike } from './config';
import {
  buildAuthUrl,
  completeAuth,
  ensureTokenStore,
  exchangeCodeForToken,
  extractCode,
  fetchMe,
  loadTokenStore,
  readClientFile,
  refreshToken,
  saveTokenStore,
  type InstagramClient,
  type InstagramTokenStore,
} from './auth';

const client: InstagramClient = {
  instagramAppId: 'app-id',
  instagramAppSecret: 'app-secret',
  redirectUri: 'http://127.0.0.1:8723/callback',
};
const now = new Date('2026-12-16T10:00:00Z');

function tempPath(name: string): string {
  return join(mkdtempSync(join(tmpdir(), 'ig-auth-')), name);
}

function tokenStore(overrides: Partial<InstagramTokenStore> = {}): InstagramTokenStore {
  return {
    accessToken: 'long-token',
    expiresAt: '2027-02-14T10:00:00.000Z',
    userId: '17841400000000000',
    username: 'pumperpapst',
    scopes: ['instagram_business_basic', 'instagram_business_content_publish'],
    ...overrides,
  };
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status });
}

describe('readClientFile', () => {
  it('parses the app id and secret and defaults the redirect URI', () => {
    const path = tempPath('instagram-client.json');
    writeFileSync(path, JSON.stringify({ instagramAppId: 'id', instagramAppSecret: 'sec' }));
    expect(readClientFile(path)).toEqual({
      instagramAppId: 'id',
      instagramAppSecret: 'sec',
      redirectUri: 'http://127.0.0.1:8723/callback',
    });
  });

  it('keeps a configured redirect URI', () => {
    const path = tempPath('instagram-client.json');
    writeFileSync(
      path,
      JSON.stringify({
        instagramAppId: 'id',
        instagramAppSecret: 'sec',
        redirectUri: 'https://localhost:8723/callback',
      }),
    );
    expect(readClientFile(path).redirectUri).toBe('https://localhost:8723/callback');
  });

  it('mentions the path when the file is missing', () => {
    const path = tempPath('missing.json');
    expect(() => readClientFile(path)).toThrow(path);
  });

  it('mentions the path when the file is invalid', () => {
    const path = tempPath('instagram-client.json');
    writeFileSync(path, JSON.stringify({ instagramAppId: 'only-id' }));
    expect(() => readClientFile(path)).toThrow(path);
  });
});

describe('buildAuthUrl', () => {
  it('builds the Instagram Login authorization URL with all scopes', () => {
    const url = new URL(buildAuthUrl(client, 'state-1'));
    expect(`${url.origin}${url.pathname}`).toBe('https://www.instagram.com/oauth/authorize');
    expect(url.searchParams.get('client_id')).toBe('app-id');
    expect(url.searchParams.get('redirect_uri')).toBe('http://127.0.0.1:8723/callback');
    expect(url.searchParams.get('response_type')).toBe('code');
    expect(url.searchParams.get('scope')).toBe(
      'instagram_business_basic,instagram_business_content_publish,instagram_business_manage_insights',
    );
    expect(url.searchParams.get('state')).toBe('state-1');
  });
});

describe('extractCode', () => {
  it('extracts code from a redirect URL', () => {
    expect(extractCode('https://localhost:8723/callback?code=abc&state=s')).toBe('abc');
  });

  it('accepts a raw code', () => {
    expect(extractCode('xyz')).toBe('xyz');
  });

  it('throws on an OAuth error redirect', () => {
    expect(() =>
      extractCode('https://localhost:8723/callback?error=access_denied&error_description=nope'),
    ).toThrow();
  });

  it('throws on an empty input', () => {
    expect(() => extractCode('   ')).toThrow();
  });
});

describe('exchangeCodeForToken', () => {
  it('exchanges the code for a short-lived token and then a long-lived token', async () => {
    const seen: Array<{ url: string; method: string; params: URLSearchParams }> = [];
    const fetchImpl: FetchLike = async (url, init) => {
      const target = new URL(url);
      const params =
        init?.method === 'POST'
          ? new URLSearchParams(String(init.body))
          : target.searchParams;
      seen.push({ url, method: init?.method ?? 'GET', params });
      if (init?.method === 'POST') {
        return jsonResponse({ access_token: 'short-token', expires_in: 3600 });
      }
      return jsonResponse({ access_token: 'long-token', expires_in: 5184000 });
    };

    const result = await exchangeCodeForToken(client, 'code-123', fetchImpl, now);

    expect(seen).toHaveLength(2);
    expect(seen[0].url).toBe('https://api.instagram.com/oauth/access_token');
    expect(seen[0].method).toBe('POST');
    expect(seen[0].params.get('grant_type')).toBe('authorization_code');
    expect(seen[0].params.get('code')).toBe('code-123');
    expect(seen[0].params.get('redirect_uri')).toBe(client.redirectUri);
    expect(seen[0].params.get('client_id')).toBe('app-id');
    expect(seen[0].params.get('client_secret')).toBe('app-secret');

    expect(seen[1].url.startsWith('https://graph.instagram.com/access_token')).toBe(true);
    expect(seen[1].params.get('grant_type')).toBe('ig_exchange_token');
    expect(seen[1].params.get('access_token')).toBe('short-token');
    expect(seen[1].params.get('client_secret')).toBe('app-secret');

    expect(result).toEqual({
      accessToken: 'long-token',
      expiresAt: new Date(now.getTime() + 5184000 * 1000).toISOString(),
    });
  });
});

describe('fetchMe', () => {
  it('reads the user id and username with a bearer token', async () => {
    let seenUrl = '';
    let seenAuth: string | null = null;
    const fetchImpl: FetchLike = async (url, init) => {
      seenUrl = url;
      seenAuth = new Headers(init?.headers).get('Authorization');
      return jsonResponse({ user_id: '17841400000000000', username: 'pumperpapst' });
    };
    await expect(fetchMe('tok', fetchImpl)).resolves.toEqual({
      userId: '17841400000000000',
      username: 'pumperpapst',
    });
    expect(seenUrl).toBe('https://graph.instagram.com/v25.0/me?fields=user_id,username');
    expect(seenAuth).toBe('Bearer tok');
  });

  it('accepts id when user_id is absent', async () => {
    const fetchImpl: FetchLike = async () =>
      jsonResponse({ id: '123', username: 'pumperpapst' });
    await expect(fetchMe('tok', fetchImpl)).resolves.toEqual({
      userId: '123',
      username: 'pumperpapst',
    });
  });
});

describe('completeAuth', () => {
  it('returns a token store with identity and scopes', async () => {
    let calls = 0;
    const fetchImpl: FetchLike = async (url) => {
      calls += 1;
      if (url === 'https://api.instagram.com/oauth/access_token') {
        return jsonResponse({ access_token: 'short-token', expires_in: 3600 });
      }
      if (url.startsWith('https://graph.instagram.com/access_token')) {
        return jsonResponse({ access_token: 'long-token', expires_in: 5184000 });
      }
      return jsonResponse({ user_id: '17841400000000000', username: 'pumperpapst' });
    };
    const store = await completeAuth(client, 'code-123', fetchImpl, now);
    expect(calls).toBe(3);
    expect(store).toMatchObject({
      accessToken: 'long-token',
      userId: '17841400000000000',
      username: 'pumperpapst',
      scopes: [
        'instagram_business_basic',
        'instagram_business_content_publish',
        'instagram_business_manage_insights',
      ],
    });
  });
});

describe('refreshToken', () => {
  it('refreshes the long-lived token and keeps identity', async () => {
    let seenUrl = '';
    const fetchImpl: FetchLike = async (url) => {
      seenUrl = url;
      return jsonResponse({ access_token: 'new-token', expires_in: 5184000 });
    };
    const result = await refreshToken(tokenStore(), fetchImpl, now);
    const url = new URL(seenUrl);
    expect(`${url.origin}${url.pathname}`).toBe('https://graph.instagram.com/refresh_access_token');
    expect(url.searchParams.get('grant_type')).toBe('ig_refresh_token');
    expect(url.searchParams.get('access_token')).toBe('long-token');
    expect(result).toEqual({
      ...tokenStore(),
      accessToken: 'new-token',
      expiresAt: new Date(now.getTime() + 5184000 * 1000).toISOString(),
    });
  });
});

describe('ensureTokenStore', () => {
  it('does not refresh a token that is valid for more than 7 days', async () => {
    const path = tempPath('oauth.json');
    saveTokenStore(path, tokenStore({ expiresAt: '2027-03-01T00:00:00.000Z' }));
    let calls = 0;
    const fetchImpl: FetchLike = async () => {
      calls += 1;
      return jsonResponse({ access_token: 'should-not-happen', expires_in: 5184000 });
    };
    const store = await ensureTokenStore(path, fetchImpl, now);
    expect(calls).toBe(0);
    expect(store.accessToken).toBe('long-token');
  });

  it('refreshes a token expiring within 7 days and saves it', async () => {
    const path = tempPath('oauth.json');
    saveTokenStore(path, tokenStore({ expiresAt: '2026-12-19T10:00:00.000Z' }));
    const fetchImpl: FetchLike = async () =>
      jsonResponse({ access_token: 'new-token', expires_in: 5184000 });
    const store = await ensureTokenStore(path, fetchImpl, now);
    expect(store.accessToken).toBe('new-token');
    expect(loadTokenStore(path).accessToken).toBe('new-token');
    expect(JSON.parse(readFileSync(path, 'utf8')).accessToken).toBe('new-token');
  });

  it('points to instagram:auth when refreshing fails', async () => {
    const path = tempPath('oauth.json');
    saveTokenStore(path, tokenStore({ expiresAt: '2026-12-19T10:00:00.000Z' }));
    const fetchImpl: FetchLike = async () =>
      jsonResponse({ error: { message: 'expired' } }, 400);
    await expect(ensureTokenStore(path, fetchImpl, now)).rejects.toThrow('npm run instagram:auth');
  });

  it('points to instagram:auth when the token file is missing', () => {
    const path = tempPath('missing-oauth.json');
    expect(() => loadTokenStore(path)).toThrow('npm run instagram:auth');
  });
});
