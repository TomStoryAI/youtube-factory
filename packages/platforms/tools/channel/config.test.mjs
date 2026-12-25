import { tmpdir } from 'node:os';
import { join, resolve, sep } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  channelDir,
  channelFile,
  expandProfileDir,
  listChannelSlugs,
  loadChannel,
  newChannelTemplate,
  platformSession,
  REPO_ROOT,
  resolveChannelSlug,
} from './config.mjs';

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
    expect(created.profileDir).toBeUndefined();
    expect(created.youtube.profileDir).toBeUndefined();
    expect(created.handle).toBe('@testkanal');
    expect(created.youtube.useSharedGoogleProfile).toBe(true);
    expect(created.youtube.status).toBe('todo');
    expect(created.instagram.status).toBe('todo');
    expect(created.tiktok.status).toBe('todo');

    const ig = platformSession(created, 'instagram', {});
    expect(ig.profileDir).toContain('.chrome-profiles');
    expect(ig.profileDir).toContain('test-kanal');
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

  it('reuses the Chrome login of another channel with youtube.profileOf', () => {
    const borrower = {
      slug: 'borrower',
      cdpPort: 9299,
      youtube: { channelId: 'UCx', useSharedGoogleProfile: false, profileOf: 'renderbots' },
    };
    const owner = platformSession(loadChannel('renderbots'), 'youtube', {});
    const yt = platformSession(borrower, 'youtube', {});
    expect(yt).toEqual({ port: owner.port, profileDir: owner.profileDir, account: 'UCx' });
    expect(platformSession(borrower, 'tiktok', {}).port).toBe(9299);
  });

  it('uses the Chrome window of another channel with chromeOf, also when two channels swap', () => {
    const swapped = {
      slug: 'deepbuildlab',
      cdpPort: 9232,
      tiktok: { account: 'deepbuildlab', chromeOf: 'renderbots' },
    };
    const host = loadChannel('renderbots');
    const tt = platformSession(swapped, 'tiktok', {});
    expect(tt.port).toBe(host.cdpPort);
    expect(tt.profileDir).toMatch(/[\\/]renderbots$/);
    expect(tt.account).toBe('deepbuildlab');
    expect(platformSession(swapped, 'instagram', {}).port).toBe(9232);
    expect(platformSession(swapped, 'tiktok', { TT_CDP_PORT: '9999' }).port).toBe(9999);
  });

  it('keeps the TikTok windows of Clanker Studio and Deep Build Lab apart', () => {
    const a = platformSession(loadChannel('renderbots'), 'tiktok', {});
    const b = platformSession(loadChannel('deepbuildlab'), 'tiktok', {});
    expect(a.account).toBe('clankerstudio');
    expect(b.account).toBe('deepbuildlab');
    expect(a.profileDir).toMatch(/[\\/]deepbuildlab$/);
    expect(b.profileDir).toMatch(/[\\/]renderbots$/);
    expect(a.port).not.toBe(b.port);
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

  it('resolves every channel folder and nested folders from cwd', () => {
    const slugs = listChannelSlugs();
    expect(slugs).toEqual(
      expect.arrayContaining(['pumper-papst', 'wissens-walter', 'deepbuildlab']),
    );
    for (const slug of slugs) {
      expect(resolveChannelSlug({ cwd: channelDir(slug), env: {} })).toBe(slug);
      expect(
        resolveChannelSlug({
          cwd: join(channelDir(slug), 'episodes', '001-test', 'work'),
          env: {},
        }),
      ).toBe(slug);
    }
  });

  it('prefers explicit slug, then CHANNEL, then cwd', () => {
    const cwd = channelDir('wissens-walter');
    expect(
      resolveChannelSlug({ slug: 'pumper-papst', env: { CHANNEL: 'deepbuildlab' }, cwd }),
    ).toBe('pumper-papst');
    expect(resolveChannelSlug({ env: { CHANNEL: 'deepbuildlab' }, cwd })).toBe('deepbuildlab');
    expect(resolveChannelSlug({ env: {}, cwd })).toBe('wissens-walter');
  });

  it('throws at the repo root and lists the valid slugs', () => {
    let message = '';
    try {
      resolveChannelSlug({ env: {}, cwd: REPO_ROOT });
    } catch (error) {
      message = String(error);
    }
    expect(message).toContain('cannot resolve channel');
    for (const slug of listChannelSlugs()) {
      expect(message).toContain(slug);
    }
  });

  it('expands %NAME% variables in profileDir', () => {
    expect(
      expandProfileDir('%TEMP%\\gemini-cdp-profile', {
        env: { TEMP: 'C:\\Users\\test\\Temp' },
        platform: 'win32',
      }),
    ).toBe('C:\\Users\\test\\Temp\\gemini-cdp-profile');
    const root = resolve('profile-root');
    const expanded = platformSession(
      { ...channel, profileDir: `%PROFILE_ROOT%${sep}gemini-cdp-profile` },
      'instagram',
      { PROFILE_ROOT: root },
    );
    expect(expanded.profileDir).toBe(join(root, 'gemini-cdp-profile'));
  });

  it('maps %TEMP% to os.tmpdir() on Linux and macOS', () => {
    for (const platform of ['linux', 'darwin']) {
      expect(expandProfileDir('%TEMP%\\gemini-cdp-profile', { env: {}, platform })).toBe(
        `${tmpdir()}/gemini-cdp-profile`,
      );
      expect(expandProfileDir('%TEMP%/gemini-cdp-profile', { env: {}, platform })).toBe(
        `${tmpdir()}/gemini-cdp-profile`,
      );
    }
  });

  it('throws when a profileDir variable is missing', () => {
    expect(() =>
      expandProfileDir('%MISSING_PROFILE_VAR%\\profile', { env: {}, platform: 'win32' }),
    ).toThrow(/MISSING_PROFILE_VAR/);
    expect(() =>
      platformSession(
        { ...channel, profileDir: `%MISSING_PROFILE_VAR%${sep}profile` },
        'instagram',
        {},
      ),
    ).toThrow(/MISSING_PROFILE_VAR/);
  });

  it('still lets an env profile override win and expands it too', () => {
    const root = resolve('override-root');
    const ig = platformSession(channel, 'instagram', {
      IG_CDP_PROFILE: `%PROFILE_ROOT%${sep}override`,
      PROFILE_ROOT: root,
    });
    expect(ig.profileDir).toBe(join(root, 'override'));
  });
});
