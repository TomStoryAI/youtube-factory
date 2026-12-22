import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tempDir } from '@youtube-factory/pipeline/testing/temp-dir';
import { describe, expect, it } from 'vitest';
import { avatarSvg, bannerSvg } from './assets.mjs';

const CLI = resolve(import.meta.dirname, 'cli.mjs');
const REPO_ROOT = resolve(import.meta.dirname, '../../../..');

function tempRepo() {
  const root = tempDir('channel-assets-');
  const dir = join(root, 'channels', 'test-channel');
  mkdirSync(dir, { recursive: true });
  writeFileSync(
    join(dir, 'channel.json'),
    JSON.stringify({
      slug: 'test-channel',
      name: 'Test Kanal',
      handle: '@testkanal',
      cdpPort: 9240,
      youtube: { channelId: '', status: 'todo' },
      instagram: { account: 'testkanal', status: 'todo' },
      tiktok: { account: 'testkanal', status: 'todo' },
    }),
  );
  return root;
}

function runCli(root, args) {
  return spawnSync(process.execPath, [CLI, ...args], {
    cwd: REPO_ROOT,
    env: { ...process.env, YOUTUBE_FACTORY_ROOT: root },
    encoding: 'utf8',
  });
}

describe('channel art text', () => {
  it('uses letters or digits as initials, not punctuation', () => {
    expect(avatarSvg({ name: 'Tom\'s "Big" Show' })).toContain('>TB</text>');
    expect(avatarSvg({ name: 'Solo' })).toContain('>SO</text>');
    expect(avatarSvg({ name: '!!!' })).toContain('>C</text>');
  });

  it('shrinks long names on the banner', () => {
    const size = (name) => Number(bannerSvg({ name }).match(/font-size="(\d+)"/)[1]);
    expect(size('Demo')).toBe(118);
    expect(size('A Really Long Channel Name')).toBeLessThan(70);
  });
});

describe('channel assets', () => {
  it('creates neutral avatar and banner from the channel name and theme', () => {
    const root = tempRepo();
    const result = runCli(root, ['assets', 'test-channel']);
    expect(result.status).toBe(0);
    const dir = join(root, 'channels', 'test-channel', 'assets');
    const avatar = readFileSync(join(dir, 'avatar.svg'), 'utf8');
    const banner = readFileSync(join(dir, 'banner.svg'), 'utf8');
    expect(banner).toContain('TEST KANAL');
    expect(avatar).toContain('TK');
    for (const svg of [avatar, banner]) {
      expect(svg).not.toMatch(/wissens-walter|wissenswalter|walrus|walross|der wahre grund/i);
    }
  }, 60000);

  it('refuses to overwrite existing images without --force, then overwrites with it', () => {
    const root = tempRepo();
    expect(runCli(root, ['assets', 'test-channel']).status).toBe(0);
    const dir = join(root, 'channels', 'test-channel', 'assets');
    const avatarPng = join(dir, 'avatar.png');
    const bannerPng = join(dir, 'banner.png');
    const beforeAvatar = readFileSync(avatarPng);
    const beforeBanner = readFileSync(bannerPng);

    const refused = runCli(root, ['assets', 'test-channel']);
    expect(refused.status).toBe(1);
    expect(refused.stderr).toContain('--force');
    expect(readFileSync(avatarPng)).toEqual(beforeAvatar);
    expect(readFileSync(bannerPng)).toEqual(beforeBanner);

    writeFileSync(avatarPng, 'sentinel');
    const forced = runCli(root, ['assets', 'test-channel', '--force']);
    expect(forced.status).toBe(0);
    expect(readFileSync(avatarPng).toString('utf8')).not.toBe('sentinel');
  }, 60000);
});
