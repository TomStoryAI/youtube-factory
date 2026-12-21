import { describe, expect, it } from 'vitest';
import { remotionRenderArgs } from './build';

it('passes the manifest explicitly to Remotion', () => {
  expect(
    remotionRenderArgs(
      'episodes/002-test/work/episode.json',
      'build/out/002-visual.mp4',
    ),
  ).toEqual([
    'node_modules/@remotion/cli/remotion-cli.js',
    'render', 'src/render/index.ts', 'Episode', 'build/out/002-visual.mp4',
    '--props=episodes/002-test/work/episode.json',
  ]);
});
