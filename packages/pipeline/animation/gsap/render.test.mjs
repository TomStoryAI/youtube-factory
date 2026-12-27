import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { expect, it } from 'vitest';
import { sharedTempDir } from '../../testing/temp-dir';
import { parseJob } from '../pictures.mjs';
import { gsapStarter } from '../starter';
import { bundleFilm } from './render.mjs';

const episode = { shots: [{ id: '01', start: 0, end: 2.5 }] };
const filmFile = (name, text) => {
  const folder = join(sharedTempDir('gsap-'), name);
  mkdirSync(folder, { recursive: true });
  const file = join(folder, 'e001.tsx');
  writeFileSync(file, text);
  return file;
};

it('bundles the starter film together with its timeline', async () => {
  const script = await bundleFilm(filmFile('starter', gsapStarter('001')), { episode, fps: 60 });
  expect(script).toContain('2.5');
  expect(script).toContain('filmSeconds');
}, 30_000);

it('gives figures drawn for Remotion the clock of the film', async () => {
  const diver = resolve(
    import.meta.dirname,
    '../../../../channels/deepbuildlab/src/render/scenes/story/Diver.tsx',
  );
  const text = `import { Diver } from ${JSON.stringify(diver)};\nexport const film = () => () => Diver({ x: 0, y: 0 });`;
  const script = await bundleFilm(filmFile('figure', text), { episode, fps: 60 });
  expect(script).toContain('animation/gsap/clock.ts');
  expect(script).not.toContain('render/scene-time.ts');
}, 30_000);

it('refuses jobs it does not know', () => {
  expect(parseJob(['005', 'stills', '0,1.5'])).toEqual({
    id: '005',
    mode: 'stills',
    times: [0, 1.5],
  });
  expect(parseJob(['005', 'film']).times).toEqual([]);
  for (const job of [[], ['5', 'film'], ['005', 'gif'], ['005', 'stills']])
    expect(() => parseJob(job)).toThrow(/usage/);
});
