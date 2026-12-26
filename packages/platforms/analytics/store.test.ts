import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ANALYTICS_SCOPES,
  analyticsTokenFile,
  assertReadOnlyScopes,
  connectedChannelIds,
  saveAnalyticsToken,
} from './store';

const ID = 'UCVMo2gqfmk0GSqnB_TKU8YA';
const store = {
  clientId: 'c',
  clientSecret: 's',
  refreshToken: 'r',
  accessToken: 'a',
  accessTokenExpiresAt: '2026-01-01T00:00:00.000Z',
  scope: ANALYTICS_SCOPES.join(' '),
};
let dir: string;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'analytics-'));
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

describe('assertReadOnlyScopes', () => {
  it('accepts exactly the read-only permissions', () => {
    expect(() => assertReadOnlyScopes([...ANALYTICS_SCOPES].reverse().join(' '))).not.toThrow();
    expect(ANALYTICS_SCOPES.every((scope) => scope.endsWith('.readonly'))).toBe(true);
  });
  it('refuses missing and wider permissions', () => {
    expect(() => assertReadOnlyScopes(ANALYTICS_SCOPES[0])).toThrow('not ticked');
    expect(() =>
      assertReadOnlyScopes(`${store.scope} https://www.googleapis.com/auth/youtube.force-ssl`),
    ).toThrow('more than read-only');
  });
});

it('protects the folder before the token is written and lists the channel', () => {
  const protect = vi.fn(() => expect(existsSync(join(dir, 'analytics'))).toBe(false));
  const file = saveAnalyticsToken(dir, ID, store, protect);
  expect(protect).toHaveBeenCalledWith(dir);
  expect(JSON.parse(readFileSync(file, 'utf8')).refreshToken).toBe('r');
  expect(connectedChannelIds(dir)).toEqual([ID]);
});

it('saves nothing when the folder cannot be protected', () => {
  expect(() =>
    saveAnalyticsToken(dir, ID, store, () => {
      throw new Error('no');
    }),
  ).toThrow('no');
  expect(connectedChannelIds(dir)).toEqual([]);
});

it('never builds a path from a strange channel ID', () => {
  expect(() => analyticsTokenFile(dir, '../../evil')).toThrow('invalid');
});
