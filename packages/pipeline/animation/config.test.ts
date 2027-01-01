import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  ANIMATION_FILE,
  ENGINE_IDS,
  engineFor,
  engineOf,
  hasOwnPipeline,
  loadAnimation,
  missingFiles,
  parseAnimation,
} from './config';

const repo = resolve(import.meta.dirname, '../../..');
const channels = readdirSync(join(repo, 'channels')).filter(
  (slug) =>
    existsSync(join(repo, 'channels', slug, 'channel.json')) &&
    !hasOwnPipeline(join(repo, 'channels', slug)),
);

describe('parseAnimation', () => {
  const good = { engine: 'three', fps: 60 };

  it('moves with every picture unless the channel asks for fewer poses', () => {
    expect(parseAnimation(good)).toEqual({ engine: 'three', fps: 60, poses: 60 });
    expect(parseAnimation({ ...good, poses: 12 }).poses).toBe(12);
  });

  it('refuses everything below 60 fps', () => {
    for (const fps of [30, 24, 59.94, '60', undefined]) {
      expect(() => parseAnimation({ ...good, fps })).toThrow(/needs 60 fps/);
    }
  });

  it('refuses poses that do not fit evenly into the pictures', () => {
    for (const poses of [0, 25, 24, 120, 7.5, '12']) {
      expect(() => parseAnimation({ ...good, poses })).toThrow(/divide 60/);
    }
  });

  it('names unknown engines and settings', () => {
    expect(() => parseAnimation({ ...good, engine: 'flash' })).toThrow(/flash.*remotion/);
    expect(() => parseAnimation({ ...good, engine: 'toString' })).toThrow(/unknown engine/);
    expect(() => parseAnimation({ ...good, episodes: { '006': 'flash' } })).toThrow(/006.*flash/);
    expect(() => parseAnimation({ ...good, frames: 30 })).toThrow(/unknown setting "frames"/);
  });

  it('lets one episode use another engine', () => {
    const animation = parseAnimation({ ...good, episodes: { '001': 'blender' } });
    expect(engineFor(animation, '001')).toBe('blender');
    expect(engineFor(animation, '002')).toBe('three');
  });
});

describe('the channels of this repo', () => {
  it.each(channels)('%s plays 60 fps with an engine it can use', (slug) => {
    const root = join(repo, 'channels', slug);
    const animation = loadAnimation(root);
    expect(animation.fps).toBe(60);
    expect(missingFiles(root, animation.engine)).toEqual([]);
    for (const [id, engine] of Object.entries(animation.episodes ?? {})) {
      expect(missingFiles(root, engine, id)).toEqual([]);
    }
  });

  it.each([...channels.map((slug) => `channels/${slug}`), 'templates/channel'])(
    '%s has the settings file and the command',
    (folder) => {
      expect(existsSync(join(repo, folder, ANIMATION_FILE))).toBe(true);
      const { scripts } = JSON.parse(readFileSync(join(repo, folder, 'package.json'), 'utf8'));
      expect(scripts['episode:animate']).toContain('cli/episode-animate.ts');
    },
  );

  it('leaves out only the channels that say they have their own tools', () => {
    expect(hasOwnPipeline(join(repo, 'channels/pysio'))).toBe(true);
    expect(hasOwnPipeline(join(repo, 'channels/renderbots'))).toBe(false);
    expect(channels).not.toContain('pysio');
    expect(channels.length).toBeGreaterThan(5);
  });

  it.each([
    ['p5', 'tools/p5/e001.js'],
    ['pixi', 'tools/pixi/e001.js'],
  ] as const)('can draw one episode with %s', (id, script) => {
    const engine = engineOf(id);
    expect(engine.output).toBe('pictures');
    expect(engine.filmScript?.('001')).toBe(script);
    const job = { slug: 'x', id: '001', folder: 'episodes/001-x', args: [] };
    expect(engine.command?.(job).slice(-3)).toEqual([id, '001', 'film']);
  });

  it('has all shared programs that the engines start', () => {
    const job = { slug: 'x', id: '001', folder: 'episodes/001-x', args: [] };
    for (const id of ENGINE_IDS) {
      const [, script] = engineOf(id).command?.(job) ?? [];
      if (script?.startsWith('..')) expect(existsSync(join(repo, 'channels/x', script))).toBe(true);
    }
  });
});
