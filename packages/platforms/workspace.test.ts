import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tempDir } from '@youtube-factory/pipeline/testing/temp-dir';
import { expect, it } from 'vitest';
import { channelsDir, listChannelLocations, listChannelSlugs, repoRoot } from './workspace.mjs';

it('shares repo root and channel slug discovery for flat and nested layouts', () => {
  const root = tempDir('platform-workspace-');
  writeFileSync(
    join(root, 'package.json'),
    JSON.stringify({ name: 'root', workspaces: ['channels/*'] }),
  );
  mkdirSync(join(root, 'channels', 'alpha'), { recursive: true });
  writeFileSync(join(root, 'channels', 'alpha', 'channel.json'), '{}');
  mkdirSync(join(root, 'channels', 'legacy', 'channels', 'beta'), { recursive: true });
  writeFileSync(join(root, 'channels', 'legacy', 'channels', 'beta', 'channel.json'), '{}');
  mkdirSync(join(root, 'channels', 'plain'), { recursive: true });
  mkdirSync(join(root, 'channels', '.hidden'), { recursive: true });
  writeFileSync(join(root, 'channels', '.hidden', 'channel.json'), '{}');

  expect(repoRoot(join(root, 'channels', 'alpha'), {})).toBe(root);
  expect(channelsDir(root)).toBe(join(root, 'channels'));
  expect(listChannelSlugs(channelsDir(root))).toEqual(['alpha', 'beta']);
  expect(listChannelLocations(channelsDir(root))).toEqual([
    {
      slug: 'alpha',
      projectRoot: join(root, 'channels', 'alpha'),
      configDir: join(root, 'channels', 'alpha'),
      configPath: join(root, 'channels', 'alpha', 'channel.json'),
    },
    {
      slug: 'beta',
      projectRoot: join(root, 'channels', 'legacy'),
      configDir: join(root, 'channels', 'legacy', 'channels', 'beta'),
      configPath: join(root, 'channels', 'legacy', 'channels', 'beta', 'channel.json'),
    },
  ]);
});
