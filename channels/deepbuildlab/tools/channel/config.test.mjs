import { describe, expect, it } from 'vitest';
import {
  channelFile,
  listChannelSlugs,
  loadChannel,
  newChannelTemplate,
  platformSession,
} from './config.mjs';

const channel = {
  slug: 'deepbuildlab',
  name: 'Deep Build Lab',
  handle: '@deepbuildlab',
  cdpPort: 9232,
  profileDir: '.chrome-profiles/deepbuildlab',
  youtube: {
    channelId: '',
    useSharedGoogleProfile: true,
    cdpPort: 9222,
    profileDir: 'C:\\Temp\\gemini-cdp-profile',
  },
  instagram: { account: 'deepbuildlab', status: 'todo' },
  tiktok: { account: 'deepbuildlab', status: 'todo' },
};

describe('channel config', () => {
  it('loads the repo-root channel.json for deepbuildlab and keeps platforms todo', () => {
    const loaded = loadChannel();
    expect(loaded.slug).toBe('deepbuildlab');
    expect(loaded.handle).toBe('@deepbuildlab');
    expect(loaded.youtube.channelId).toBe('');
    expect(loaded.youtube.status).toBe('todo');
    expect(loaded.instagram.status).toBe('todo');
    expect(loaded.tiktok.status).toBe('todo');
  });

  it('profile root points at the repo .chrome-profiles folder', () => {
    expect(
      newChannelTemplate({ slug: 'x', name: 'X', handle: '@x', port: 9231 }).profileDir,
    ).toMatch(/youtube[\\/]\.chrome-profiles[\\/]x$/);
  });

  it('gives every new channel its own profile and port outside the Gemini scan range', () => {
    const created = newChannelTemplate({
      slug: 'test-kanal',
      name: 'Test',
      handle: '@Test.Kanal!',
      port: 9231,
    });
    expect(created.cdpPort).toBe(9231);
    expect(created.handle).toBe('@testkanal');
    expect(created.youtube.useSharedGoogleProfile).toBe(true);
  });

  it('routes YouTube through the shared Google profile and IG/TikTok through the channel profile', () => {
    const yt = platformSession(channel, 'youtube', {});
    expect(yt.port).toBe(9222);
    expect(yt.profileDir).toContain('gemini-cdp-profile');
    expect(yt.account).toBe('');

    const ig = platformSession(channel, 'instagram', {});
    expect(ig.port).toBe(9232);
    expect(ig.profileDir).toContain('deepbuildlab');
    expect(ig.account).toBe('deepbuildlab');
  });

  it('finds channels/<slug>/channel.json at the monorepo level', () => {
    expect(channelFile('deepbuildlab')).toMatch(/channels[\\/]deepbuildlab[\\/]channel\.json$/);
    expect(listChannelSlugs()).toContain('deepbuildlab');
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
