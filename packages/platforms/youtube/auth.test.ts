import { statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { tempDir } from '@youtube-factory/pipeline/testing/temp-dir';
import { describe, expect, it } from 'vitest';
import {
  buildAuthUrl,
  createPkce,
  ensureToken,
  exchangeCode,
  loadTokenStore,
  readClientFile,
  refreshAccessToken,
  saveTokenStore,
  type TokenStore,
} from './auth';
import type { FetchLike } from './client';

const client = { clientId: 'cid', clientSecret: 'sec' };
const now = new Date('2026-12-15T10:00:00Z');

function store(overrides: Partial<TokenStore> = {}): TokenStore {
  return {
    ...client,
    refreshToken: 'rt',
    accessToken: 'at',
    accessTokenExpiresAt: '2026-12-15T11:00:00.000Z',
    scope: 'scope',
    ...overrides,
  };
}

describe('readClientFile', () => {
  it('parses a Google desktop client JSON', () => {
    const path = join(tempDir('auth-'), 'client.json');
    writeFileSync(path, JSON.stringify({ installed: { client_id: 'cid', client_secret: 'sec' } }));
    expect(readClientFile(path)).toEqual({ clientId: 'cid', clientSecret: 'sec' });
  });

  it('mentions the path when the file is missing', () => {
    const path = join(tempDir('auth-'), 'missing.json');
    expect(() => readClientFile(path)).toThrow(path);
  });
});

it('ties the login to this program with PKCE and asks only for the given scopes', async () => {
  const pkce = createPkce();
  const url = new URL(
    buildAuthUrl(client, 'http://127.0.0.1:1/oauth2/callback', 'st', { scopes: ['a', 'b'], pkce }),
  );
  expect(url.searchParams.get('scope')).toBe('a b');
  expect(url.searchParams.get('code_challenge_method')).toBe('S256');
  expect(url.searchParams.get('code_challenge')).toBe(pkce.challenge);
  expect(url.href).not.toContain(pkce.verifier);
  let sent = '';
  await exchangeCode(
    client,
    'code',
    'http://127.0.0.1:1/oauth2/callback',
    async (_url, init) => {
      sent = String(init?.body);
      return new Response(JSON.stringify({ access_token: 'x', refresh_token: 'y', expires_in: 1 }));
    },
    new Date(),
    pkce,
  );
  expect(new URLSearchParams(sent).get('code_verifier')).toBe(pkce.verifier);
});

describe('buildAuthUrl', () => {
  it('includes the required OAuth parameters', () => {
    const url = new URL(buildAuthUrl(client, 'http://127.0.0.1:1234/oauth2/callback', 'st'));
    expect(`${url.origin}${url.pathname}`).toBe('https://accounts.google.com/o/oauth2/v2/auth');
    expect(url.searchParams.get('client_id')).toBe('cid');
    expect(url.searchParams.get('redirect_uri')).toBe('http://127.0.0.1:1234/oauth2/callback');
    expect(url.searchParams.get('response_type')).toBe('code');
    expect(url.searchParams.get('scope')).toBe('https://www.googleapis.com/auth/youtube.force-ssl');
    expect(url.searchParams.get('access_type')).toBe('offline');
    expect(url.searchParams.get('prompt')).toBe('consent');
    expect(url.searchParams.get('state')).toBe('st');
  });
});

describe('exchangeCode', () => {
  it('sends the form body and computes the token expiry', async () => {
    let seen: { url: string; params: URLSearchParams } | null = null;
    const fetchImpl: FetchLike = async (url, init) => {
      seen = { url, params: new URLSearchParams(String(init?.body)) };
      return new Response(
        JSON.stringify({ access_token: 'at', refresh_token: 'rt', expires_in: 3600, scope: 's' }),
        { status: 200 },
      );
    };
    const result = await exchangeCode(
      client,
      'code1',
      'http://127.0.0.1:1234/oauth2/callback',
      fetchImpl,
      now,
    );
    expect(seen!.url).toBe('https://oauth2.googleapis.com/token');
    expect(seen!.params.get('grant_type')).toBe('authorization_code');
    expect(seen!.params.get('code')).toBe('code1');
    expect(seen!.params.get('client_id')).toBe('cid');
    expect(seen!.params.get('client_secret')).toBe('sec');
    expect(seen!.params.get('redirect_uri')).toBe('http://127.0.0.1:1234/oauth2/callback');
    expect(result).toEqual({
      ...client,
      refreshToken: 'rt',
      accessToken: 'at',
      accessTokenExpiresAt: '2026-12-15T11:00:00.000Z',
      scope: 's',
    });
  });
});

describe('refreshAccessToken', () => {
  it('refreshes with the refresh grant and keeps the refresh token', async () => {
    let params: URLSearchParams | null = null;
    const fetchImpl: FetchLike = async (_url, init) => {
      params = new URLSearchParams(String(init?.body));
      return new Response(JSON.stringify({ access_token: 'at2', expires_in: 3600 }), {
        status: 200,
      });
    };
    const result = await refreshAccessToken(store(), fetchImpl, now);
    expect(params!.get('grant_type')).toBe('refresh_token');
    expect(params!.get('refresh_token')).toBe('rt');
    expect(result.accessToken).toBe('at2');
    expect(result.refreshToken).toBe('rt');
    expect(result.accessTokenExpiresAt).toBe('2026-12-15T11:00:00.000Z');
  });

  it('throws a clear error on a failed refresh', async () => {
    const fetchImpl: FetchLike = async () =>
      new Response('{"error":"invalid_grant"}', { status: 400 });
    await expect(refreshAccessToken(store(), fetchImpl, now)).rejects.toThrow(
      /YouTube auth refresh failed: 400/,
    );
  });
});

describe('ensureToken', () => {
  it('returns the cached token while unexpired without calling fetch', async () => {
    const path = join(tempDir('auth-'), 'token.json');
    saveTokenStore(path, store());
    const fetchImpl: FetchLike = async () => {
      throw new Error('should not fetch');
    };
    expect(await ensureToken(path, fetchImpl, new Date('2026-12-15T10:30:00Z'))).toBe('at');
  });

  it('refreshes when the token is expired or inside the 60s buffer', async () => {
    const path = join(tempDir('auth-'), 'token.json');
    saveTokenStore(path, store({ accessTokenExpiresAt: '2026-12-15T10:59:30.000Z' }));
    const fetchImpl: FetchLike = async () =>
      new Response(JSON.stringify({ access_token: 'at3', expires_in: 3600 }), { status: 200 });
    expect(await ensureToken(path, fetchImpl, new Date('2026-12-15T11:00:00Z'))).toBe('at3');
  });

  it('writes the token file with owner-only permissions', () => {
    const path = join(tempDir('auth-'), 'secrets', 'token.json');
    saveTokenStore(path, store());
    if (process.platform !== 'win32') {
      expect(statSync(path).mode & 0o777).toBe(0o600);
      expect(statSync(dirname(path)).mode & 0o777).toBe(0o700);
    }
  });

  it('persists the refreshed store and returns the new token', async () => {
    const path = join(tempDir('auth-'), 'token.json');
    saveTokenStore(path, store({ accessTokenExpiresAt: '2026-12-15T09:00:00.000Z' }));
    const fetchImpl: FetchLike = async () =>
      new Response(JSON.stringify({ access_token: 'fresh', expires_in: 3600 }), { status: 200 });
    const token = await ensureToken(path, fetchImpl, now);
    expect(token).toBe('fresh');
    expect(loadTokenStore(path).accessToken).toBe('fresh');
  });

  it('reports the missing token file path without pumper-specific hints', async () => {
    const path = join(tempDir('auth-'), 'missing-token.json');
    await expect(ensureToken(path)).rejects.toThrow(`YouTube token file missing at ${path}`);
    await expect(ensureToken(path)).rejects.not.toThrow(/promo:auth/);
  });
});
