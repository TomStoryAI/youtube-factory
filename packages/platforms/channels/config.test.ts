import { mkdirSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { tempDir } from '@youtube-factory/pipeline/testing/temp-dir';
import { expect, it } from 'vitest';
import {
  assertSharedSecretsMigrated,
  resolveChannel,
  sharedSecretsMigrationError,
  tiktokCdpPort,
} from './config';
import type { RawChannelConfig } from './types';

function tempProject(prefix = 'bf-channel-'): string {
  return tempDir(prefix);
}

it('derives slug, name, handle and configDir from defaults', () => {
  const root = tempProject();
  const channel = resolveChannel({ projectRoot: root, config: {} });
  expect(channel.slug).toBe(basename(root));
  expect(channel.name).toBe(basename(root));
  expect(channel.handle).toBe('');
  expect(channel.configDir).toBe(root);

  const explicit = resolveChannel({
    projectRoot: root,
    config: { slug: 'custom', name: 'Custom Name', handle: '@custom' },
  });
  expect(explicit.slug).toBe('custom');
  expect(explicit.name).toBe('Custom Name');
  expect(explicit.handle).toBe('@custom');
});

it('enables all capabilities for done platforms with a promo config, youtubeReplies only with an own token', () => {
  const root = tempProject();
  mkdirSync(join(root, 'content', 'promo'), { recursive: true });
  writeFileSync(join(root, 'content', 'promo', 'config.json'), '{}');
  const config: RawChannelConfig = {
    youtube: { channelId: 'UC1', status: 'done' },
    instagram: { account: 'igacc', status: 'done' },
    tiktok: { account: 'ttacc', status: 'done' },
  };
  const before = resolveChannel({ projectRoot: root, config });
  expect(before.capabilities).toEqual({
    youtube: true,
    youtubeReplies: false,
    instagram: true,
    tiktok: true,
    promo: true,
  });

  mkdirSync(join(root, '.secrets'), { recursive: true });
  writeFileSync(join(root, '.secrets', 'youtube-oauth.json'), '{}');
  const after = resolveChannel({ projectRoot: root, config });
  expect(after.capabilities.youtubeReplies).toBe(true);
});

it('disables todo platforms, empty channel ids and missing promo config', () => {
  const root = tempProject();
  const todo = resolveChannel({
    projectRoot: root,
    config: {
      youtube: { channelId: 'UC1', status: 'done' },
      instagram: { account: 'igacc', status: 'todo' },
      tiktok: { account: 'ttacc', status: 'todo' },
    },
  });
  expect(todo.capabilities).toEqual({
    youtube: true,
    youtubeReplies: false,
    instagram: false,
    tiktok: false,
    promo: false,
  });

  const emptyChannel = resolveChannel({
    projectRoot: root,
    config: { youtube: { channelId: '', status: 'done' } },
  });
  expect(emptyChannel.capabilities.youtube).toBe(false);
  expect(emptyChannel.capabilities.youtubeReplies).toBe(false);
});

it('resolves the tiktok CDP port in priority order', () => {
  const root = tempProject();
  const withBoth = resolveChannel({
    projectRoot: root,
    config: { cdpPort: 9200, tiktok: { account: 'a', status: 'done', cdpPort: 9210 } },
  });
  expect(tiktokCdpPort(withBoth, { TT_CDP_PORT: '9333' })).toBe('9333');
  expect(tiktokCdpPort(withBoth, { TT_CDP_PORT: '   ' })).toBe('9210');
  expect(tiktokCdpPort(withBoth, { TT_CDP_PORT: '' })).toBe('9210');

  const topLevel = resolveChannel({ projectRoot: root, config: { cdpPort: 9200 } });
  expect(tiktokCdpPort(topLevel, {})).toBe('9200');

  const none = resolveChannel({ projectRoot: root, config: {} });
  expect(tiktokCdpPort(none, {})).toBe('9222');

  const swapped = resolveChannel({
    projectRoot: root,
    config: { slug: 'a', cdpPort: 9200, tiktok: { account: 'a', chromeOf: 'b' } },
  });
  const home = resolveChannel({ projectRoot: root, config: { slug: 'b', cdpPort: 9201 } });
  expect(tiktokCdpPort(swapped, {}, [swapped, home])).toBe('9201');
  expect(() => tiktokCdpPort(swapped, {}, [swapped])).toThrow('unknown channel "b"');
});

it('names both paths when shared tokens exist only in the old factory package', () => {
  for (const file of ['youtube-oauth.json', 'youtube-client.json']) {
    const root = tempDir('platform-secrets-');
    const current = join(root, 'platforms', '.secrets');
    const legacy = join(root, 'factory', '.secrets');
    mkdirSync(legacy, { recursive: true });
    writeFileSync(join(legacy, file), '{}');

    const message = sharedSecretsMigrationError(current, legacy);
    expect(message).toContain(current);
    expect(message).toContain(legacy);
    expect(message).toContain(file);
    expect(() => assertSharedSecretsMigrated(current, legacy)).toThrow(message ?? '');

    mkdirSync(current, { recursive: true });
    writeFileSync(join(current, file), '{}');
    expect(sharedSecretsMigrationError(current, legacy)).toBeNull();
  }
});

it('does not report a migration when neither path has shared tokens', () => {
  const root = tempDir('platform-secrets-empty-');
  expect(sharedSecretsMigrationError(join(root, 'new'), join(root, 'old'))).toBeNull();
});
