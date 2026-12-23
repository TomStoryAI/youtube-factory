import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tempDir } from '@youtube-factory/pipeline/testing/temp-dir';
import { expect, it } from 'vitest';
import { discoverChannels, loadProjectChannel } from './discover';

function writeConfig(dir: string, config: unknown): void {
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'channel.json'), JSON.stringify(config));
}

it('discovers a sibling with a root channel.json', () => {
  const channelsDir = tempDir('bf-discover-');
  const factoryRoot = join(channelsDir, 'youtube-factory');
  mkdirSync(factoryRoot);
  const alpha = join(channelsDir, 'alpha');
  writeConfig(alpha, { slug: 'alpha', name: 'Alpha', handle: '@alpha' });

  const result = discoverChannels({ channelsDir, factoryRoot });
  expect(result.errors).toEqual([]);
  expect(result.channels).toHaveLength(1);
  expect(result.channels[0].slug).toBe('alpha');
  expect(result.channels[0].projectRoot).toBe(alpha);
  expect(result.channels[0].configDir).toBe(alpha);
});

it('discovers nested channels/*/channel.json sharing the project root', () => {
  const channelsDir = tempDir('bf-discover-');
  const factoryRoot = join(channelsDir, 'youtube-factory');
  mkdirSync(factoryRoot);
  const gamma = join(channelsDir, 'gamma');
  writeConfig(join(gamma, 'channels', 'g1'), {
    slug: 'g1',
    name: 'G1',
    youtube: { channelId: 'UCG1', status: 'done' },
  });
  writeConfig(join(gamma, 'channels', 'g2'), {
    slug: 'g2',
    name: 'G2',
    tiktok: { account: 'g2', status: 'todo' },
  });

  const result = discoverChannels({ channelsDir, factoryRoot });
  expect(result.errors).toEqual([]);
  expect(result.channels.map((c) => c.slug)).toEqual(['g1', 'g2']);
  expect(result.channels.every((c) => c.projectRoot === gamma)).toBe(true);
  expect(result.channels[0].configDir).toBe(join(gamma, 'channels', 'g1'));
  expect(result.channels[1].configDir).toBe(join(gamma, 'channels', 'g2'));
});

it('skips node_modules, hidden folders and plain folders', () => {
  const channelsDir = tempDir('bf-discover-');
  const factoryRoot = join(channelsDir, 'youtube-factory');
  mkdirSync(factoryRoot);
  writeConfig(join(channelsDir, 'node_modules'), { slug: 'nm', name: 'NM' });
  writeConfig(join(channelsDir, '.hidden'), { slug: 'hidden', name: 'Hidden' });
  mkdirSync(join(channelsDir, 'plain'));
  writeConfig(join(channelsDir, 'real'), { slug: 'real', name: 'Real' });

  const result = discoverChannels({ channelsDir, factoryRoot });
  expect(result.errors).toEqual([]);
  expect(result.channels.map((c) => c.slug)).toEqual(['real']);
});

it('reports malformed JSON without throwing and keeps other channels', () => {
  const channelsDir = tempDir('bf-discover-');
  const factoryRoot = join(channelsDir, 'youtube-factory');
  mkdirSync(factoryRoot);
  const broken = join(channelsDir, 'broken');
  mkdirSync(broken);
  writeFileSync(join(broken, 'channel.json'), '{not json');
  writeConfig(join(channelsDir, 'good'), { slug: 'good', name: 'Good' });
  const badShape = join(channelsDir, 'badshape');
  mkdirSync(badShape);
  writeFileSync(join(badShape, 'channel.json'), '[1,2,3]');

  const result = discoverChannels({ channelsDir, factoryRoot });
  expect(result.channels.map((c) => c.slug)).toEqual(['good']);
  expect(result.errors).toHaveLength(2);
  expect(result.errors.some((e) => e.includes(broken))).toBe(true);
  expect(result.errors.some((e) => e.includes('channel.json is not a JSON object'))).toBe(true);
});

it('keeps the first channel on duplicate slugs and reports an error', () => {
  const channelsDir = tempDir('bf-discover-');
  const factoryRoot = join(channelsDir, 'youtube-factory');
  mkdirSync(factoryRoot);
  const first = join(channelsDir, 'first');
  const second = join(channelsDir, 'second');
  writeConfig(first, { slug: 'same', name: 'Same One' });
  writeConfig(second, { slug: 'same', name: 'Same Two' });

  const result = discoverChannels({ channelsDir, factoryRoot });
  expect(result.channels).toHaveLength(1);
  expect(result.channels[0].configDir).toBe(first);
  expect(result.errors).toHaveLength(1);
  expect(result.errors[0]).toMatch(/duplicate slug/);
});

it('sorts channels by display name', () => {
  const channelsDir = tempDir('bf-discover-');
  const factoryRoot = join(channelsDir, 'youtube-factory');
  mkdirSync(factoryRoot);
  writeConfig(join(channelsDir, 'a'), { slug: 'z', name: 'Zebra' });
  writeConfig(join(channelsDir, 'b'), { slug: 'a', name: 'Äpfel' });
  writeConfig(join(channelsDir, 'c'), { slug: 'm', name: 'Maus' });

  const result = discoverChannels({ channelsDir, factoryRoot });
  expect(result.channels.map((c) => c.name)).toEqual(['Äpfel', 'Maus', 'Zebra']);
});

it('places channels with an explicit order first, then sorts by display name', () => {
  const channelsDir = tempDir('bf-discover-');
  const factoryRoot = join(channelsDir, 'youtube-factory');
  mkdirSync(factoryRoot);
  writeConfig(join(channelsDir, 'z'), { slug: 'z', name: 'Zebra', order: 2 });
  writeConfig(join(channelsDir, 'a'), { slug: 'a', name: 'Äpfel' });
  writeConfig(join(channelsDir, 'p'), { slug: 'p', name: 'Pumper', order: 1 });
  writeConfig(join(channelsDir, 'm'), { slug: 'm', name: 'Maus' });

  const result = discoverChannels({ channelsDir, factoryRoot });
  expect(result.channels.map((c) => c.name)).toEqual(['Pumper', 'Zebra', 'Äpfel', 'Maus']);
});

it('loads a project channel from root, single nested config, or throws', () => {
  const root = tempDir('bf-discover-');
  writeConfig(root, { slug: 'root-ch', name: 'Root' });
  expect(loadProjectChannel(root).slug).toBe('root-ch');

  const nested = tempDir('bf-discover-');
  writeConfig(join(nested, 'channels', 'only'), { slug: 'only', name: 'Only' });
  const loaded = loadProjectChannel(nested);
  expect(loaded.slug).toBe('only');
  expect(loaded.projectRoot).toBe(nested);
  expect(loaded.configDir).toBe(join(nested, 'channels', 'only'));

  const none = tempDir('bf-discover-');
  expect(() => loadProjectChannel(none)).toThrow('no channel.json found');

  const multiple = tempDir('bf-discover-');
  writeConfig(join(multiple, 'channels', 'one'), { slug: 'one', name: 'One' });
  writeConfig(join(multiple, 'channels', 'two'), { slug: 'two', name: 'Two' });
  expect(() => loadProjectChannel(multiple)).toThrow();
});
