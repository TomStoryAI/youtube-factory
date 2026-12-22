import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tempDir } from '@youtube-factory/pipeline/testing/temp-dir';
import { expect, it } from 'vitest';
import { commentsVoiceFile, instagramTokenFile, repoRoot, youtubeOwnTokenFile } from './paths';

it('returns expected posix paths for root variants', () => {
  for (const [root, prefix] of [
    ['', ''],
    ['/repo', '/repo/'],
    ['C:\\repo', 'C:/repo/'],
  ] as const) {
    expect(instagramTokenFile(root)).toBe(`${prefix}.secrets/instagram-token.txt`);
    expect(youtubeOwnTokenFile(root)).toBe(`${prefix}.secrets/youtube-oauth.json`);
    expect(commentsVoiceFile(root)).toBe(`${prefix}content/comments/voice.md`);
  }
});

it('walks up to the directory whose package.json declares workspaces', () => {
  const root = tempDir('yf-repo-');
  writeFileSync(
    join(root, 'package.json'),
    JSON.stringify({ name: 'root', workspaces: ['apps/*'] }),
  );
  const nested = join(root, 'apps', 'dashboard', 'src');
  mkdirSync(nested, { recursive: true });

  expect(repoRoot(nested, {})).toBe(root);
});

it('prefers YOUTUBE_FACTORY_ROOT over the walk-up lookup', () => {
  const override = tempDir('yf-env-');
  expect(repoRoot(process.cwd(), { YOUTUBE_FACTORY_ROOT: override })).toBe(override);
});
