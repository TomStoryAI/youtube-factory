import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { remotionCli, remotionRenderArgs } from './build';

const channelRoot = resolve(import.meta.dirname, '../../../channels/pumper-papst');

describe('remotionCli', () => {
  it('resolves the Remotion CLI from the root node_modules for a channel folder', () => {
    const cli = remotionCli(channelRoot);
    expect(cli).toMatch(/remotion-cli\.js$/);
    expect(existsSync(cli)).toBe(true);
  });
});

it('passes the manifest explicitly to Remotion with the configured entry and composition', () => {
  const args = remotionRenderArgs(
    'episodes/002-test/work/episode.json',
    'build/out/002-visual.mp4',
    {
      root: channelRoot,
      renderEntry: 'src/render/index.ts',
      compositionId: 'Episode',
    },
  );
  expect(args[0]).toBe(remotionCli(channelRoot));
  expect(args.slice(1)).toEqual([
    'render',
    'src/render/index.ts',
    'Episode',
    'build/out/002-visual.mp4',
    '--props=episodes/002-test/work/episode.json',
  ]);
});
