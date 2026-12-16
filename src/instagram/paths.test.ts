import { describe, expect, it } from 'vitest';
import { instagramPaths } from './paths';

describe('instagramPaths', () => {
  it('returns the content and secrets paths with forward slashes', () => {
    expect(instagramPaths('')).toEqual({
      dir: 'content/instagram',
      history: 'content/instagram/history.jsonl',
      secretsDir: '.secrets',
      clientFile: '.secrets/instagram-client.json',
      tokenFile: '.secrets/instagram-oauth.json',
      unifiedTokenFile: '.secrets/instagram-token.txt',
    });
  });

  it('normalizes Windows roots to forward slashes', () => {
    expect(instagramPaths('E:\\x').dir).toBe('E:/x/content/instagram');
  });
});
