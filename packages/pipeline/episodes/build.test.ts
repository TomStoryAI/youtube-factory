import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { remotionCli, remotionRenderArgs } from './build';

function fixtureChannelRoot(): string {
  const dir = mkdtempSync(join(import.meta.dirname, '.tmp-remotion-'));
  writeFileSync(join(dir, 'package.json'), JSON.stringify({ name: 'fixture-channel' }));
  return dir;
}

describe('remotionCli', () => {
  it('resolves the Remotion CLI from the root node_modules for a channel folder', () => {
    const root = fixtureChannelRoot();
    try {
      const cli = remotionCli(root);
      expect(cli).toMatch(/remotion-cli\.js$/);
      expect(existsSync(cli)).toBe(true);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

it('passes the manifest explicitly to Remotion with the configured entry and composition', () => {
  const root = fixtureChannelRoot();
  try {
    const args = remotionRenderArgs(
      'episodes/002-test/work/episode.json',
      'build/out/002-visual.mp4',
      {
        root,
        renderEntry: 'src/render/index.ts',
        compositionId: 'Episode',
      },
    );
    expect(args[0]).toBe(remotionCli(root));
    expect(args.slice(1)).toEqual([
      'render',
      'src/render/index.ts',
      'Episode',
      'build/out/002-visual.mp4',
      '--props=episodes/002-test/work/episode.json',
    ]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

it('puts captions on a finished film without a second visible loss', () => {
  const options = { root: process.cwd(), renderEntry: 'index.ts', compositionId: 'Episode' };
  expect(remotionRenderArgs('e.json', 'e.mp4', { ...options, film: true })).toEqual([
    ...remotionRenderArgs('e.json', 'e.mp4', options),
    '--jpeg-quality=96',
    '--crf=12',
  ]);
});
