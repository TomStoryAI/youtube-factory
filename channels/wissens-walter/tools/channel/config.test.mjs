import { describe, expect, it } from 'vitest';
import { channelFile, listChannelSlugs, newChannelTemplate, platformSession } from './config.mjs';

const channel = {
  slug: 'wissens-walter',
  name: 'Wissens-Walter',
  handle: '@wissenswalter',
  cdpPort: 9230,
  profileDir: '.chrome-profiles/wissens-walter',
  youtube: {
    channelId: 'UC1234567890123456789012',
    useSharedGoogleProfile: true,
    cdpPort: 9222,
    profileDir: 'C:\\Temp\\gemini-cdp-profile',
  },
  instagram: { account: 'wissenswalter', status: 'todo' },
  tiktok: { account: 'wissenswalter', status: 'todo' },
};

describe('channel config', () => {
  it('gives every new channel its own profile and port outside the Gemini scan range', () => {
    const created = newChannelTemplate({
      slug: 'test-kanal',
      name: 'Test',
      handle: '@Test.Kanal!',
      port: 9231,
    });
    expect(created.cdpPort).toBe(9231);
    expect(created.cdpPort).toBeGreaterThanOrEqual(9230);
    expect(created.profileDir).toContain('.chrome-profiles');
    expect(created.handle).toBe('@testkanal');
    expect(created.youtube.useSharedGoogleProfile).toBe(true);
  });

  it('routes YouTube through the shared Google profile and IG/TikTok through the channel profile', () => {
    const yt = platformSession(channel, 'youtube', {});
    expect(yt.port).toBe(9222);
    expect(yt.profileDir).toContain('gemini-cdp-profile');
    expect(yt.account).toBe('UC1234567890123456789012');

    const ig = platformSession(channel, 'instagram', {});
    expect(ig.port).toBe(9230);
    expect(ig.profileDir).toContain('wissens-walter');
    expect(ig.account).toBe('wissenswalter');

    const tt = platformSession(channel, 'tiktok', {});
    expect(tt.port).toBe(9230);
    expect(tt.account).toBe('wissenswalter');
  });

  it('finds channels/<slug>/channel.json at the monorepo level', () => {
    expect(channelFile('wissens-walter')).toMatch(/channels[\\/]wissens-walter[\\/]channel\.json$/);
    expect(listChannelSlugs()).toContain('wissens-walter');
  });

  it('lets IG_*/TT_*/YT_* env overrides win', () => {
    const ig = platformSession(channel, 'instagram', {
      IG_CDP_PORT: '9999',
      IG_CDP_PROFILE: 'X',
      IG_ACCOUNT: '@other',
    });
    expect(ig).toEqual({ port: 9999, profileDir: 'X', account: 'other' });
    const yt = platformSession(channel, 'youtube', { YT_CDP_PORT: '9333' });
    expect(yt.port).toBe(9333);
  });
});
