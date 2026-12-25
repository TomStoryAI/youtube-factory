import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { channelDir, REPO_ROOT } from './config.mjs';
import {
  assertTiktokConfigAccount,
  assertYoutubeChannelId,
  pickTiktokHandle,
  resolveTiktokAccount,
  resolveUploadChannel,
} from './upload-guard.mjs';

describe('upload channel resolution', () => {
  it('uses the channel folder containing cwd, including nested folders', () => {
    expect(resolveUploadChannel({ cwd: channelDir('pumper-papst'), env: {} })).toBe('pumper-papst');
    expect(
      resolveUploadChannel({
        cwd: join(channelDir('wissens-walter'), 'episodes', '001-test'),
        env: {},
      }),
    ).toBe('wissens-walter');
  });

  it('throws outside a channel folder and lists the valid slugs', () => {
    expect(() => resolveUploadChannel({ cwd: REPO_ROOT, env: {} })).toThrow(/pumper-papst/);
  });

  it('throws when CHANNEL names a different channel than cwd', () => {
    expect(() =>
      resolveUploadChannel({
        cwd: channelDir('pumper-papst'),
        env: { CHANNEL: 'wissens-walter' },
      }),
    ).toThrow(/CHANNEL=wissens-walter.*pumper-papst/);
    expect(
      resolveUploadChannel({
        cwd: channelDir('pumper-papst'),
        env: { CHANNEL: 'pumper-papst' },
      }),
    ).toBe('pumper-papst');
  });
});

describe('YouTube channel id guard', () => {
  const channel = { slug: 'pumper-papst', youtube: { channelId: 'UC_A' } };

  it('accepts a matching or missing upload channelId', () => {
    expect(assertYoutubeChannelId({ metaChannelId: 'UC_A', channel })).toBe('UC_A');
    expect(assertYoutubeChannelId({ metaChannelId: undefined, channel })).toBe('UC_A');
    expect(
      assertYoutubeChannelId({
        metaChannelId: 'UC_B',
        channel: { slug: 'other', youtube: {} },
      }),
    ).toBe('UC_B');
  });

  it('throws when upload.json names a different channel', () => {
    expect(() => assertYoutubeChannelId({ metaChannelId: 'UC_B', channel })).toThrow(/UC_B.*UC_A/);
  });
});

describe('TikTok account guards', () => {
  const channel = {
    slug: 'pumper-papst',
    handle: '@pumperpapst',
    tiktok: { account: 'pumperpapst' },
  };

  it('throws when content/tiktok/config.json and channel.json name different accounts', () => {
    expect(() => assertTiktokConfigAccount({ configAccount: 'other', channel })).toThrow(
      /other.*pumperpapst/,
    );
    expect(() =>
      assertTiktokConfigAccount({ configAccount: '@PumperPapst', channel }),
    ).not.toThrow();
    expect(() => assertTiktokConfigAccount({ configAccount: '', channel })).not.toThrow();
  });

  it('throws when the logged-in TikTok account differs from the configured one', () => {
    expect(() =>
      resolveTiktokAccount({ expected: 'pumperpapst', detected: 'other', warn: () => {} }),
    ).toThrow(/@other.*@pumperpapst/);
    expect(
      resolveTiktokAccount({ expected: 'pumperpapst', detected: '@PumperPapst', warn: () => {} }),
    ).toBe('pumperpapst');
  });

  it('stops when the logged-in account cannot be detected', () => {
    expect(() => resolveTiktokAccount({ expected: 'pumperpapst', detected: '' })).toThrow(
      /could not detect.*@pumperpapst/i,
    );
  });

  it('warns when neither an expected nor a detected account is known', () => {
    const warn = vi.fn();
    expect(resolveTiktokAccount({ expected: '', detected: '', warn })).toBe('');
    expect(warn).toHaveBeenCalledWith(expect.stringMatching(/could not detect/i));
  });
});

describe('TikTok handle detection', () => {
  it("ignores another creator's avatar and picks the clearly marked own profile", () => {
    const handles = [
      {
        handle: 'creator',
        text: 'Creator',
        ariaLabel: 'Profilbild von Creator',
        dataE2e: 'video-avatar',
        hasImg: true,
      },
      { handle: 'pumperpapst', text: 'Mein Profil', ariaLabel: '', dataE2e: 'profile-icon' },
    ];
    expect(pickTiktokHandle(handles)).toBe('pumperpapst');
  });

  it('recognises own-profile markers in aria-label and data-e2e', () => {
    const aria = [
      { handle: 'creator', text: 'Creator', ariaLabel: '', dataE2e: 'video-avatar', hasImg: true },
      { handle: 'aria-own', text: '', ariaLabel: 'Your profile', dataE2e: '' },
    ];
    expect(pickTiktokHandle(aria)).toBe('aria-own');
    const e2e = [
      { handle: 'creator', text: 'Creator', ariaLabel: '', dataE2e: 'video-avatar', hasImg: true },
      { handle: 'e2e-own', text: '', ariaLabel: '', dataE2e: 'profile-icon' },
    ];
    expect(pickTiktokHandle(e2e)).toBe('e2e-own');
  });

  it('returns an empty handle when only unrelated links are present', () => {
    const handles = [
      {
        handle: 'creator',
        text: 'Creator',
        ariaLabel: 'Creator profile',
        dataE2e: 'video-avatar',
        hasImg: true,
      },
      { handle: 'other', text: 'Other', ariaLabel: '', dataE2e: 'feed-author' },
    ];
    expect(pickTiktokHandle(handles)).toBe('');
  });

  it('stops when the clearly marked own profile belongs to another account', () => {
    const detected = pickTiktokHandle([
      { handle: 'creator', text: 'Creator', ariaLabel: '', dataE2e: 'video-avatar', hasImg: true },
      { handle: 'other', text: '', ariaLabel: 'Your profile', dataE2e: 'profile-icon' },
    ]);
    expect(detected).toBe('other');
    expect(() =>
      resolveTiktokAccount({ expected: 'pumperpapst', detected, warn: () => {} }),
    ).toThrow(/@other.*@pumperpapst/);
  });
});
