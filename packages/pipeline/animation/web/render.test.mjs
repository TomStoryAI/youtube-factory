import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { expect, it } from 'vitest';
import { sharedTempDir } from '../../testing/temp-dir';
import { parseJob } from '../pictures.mjs';
import { gsapStarter, p5Starter, pixiStarter } from '../starter';
import { bundleFilm } from './render.mjs';

const episode = { shots: [{ id: '01', start: 0, end: 2.5 }] };
const filmFile = (name, text, file = 'e001.tsx') => {
  const folder = join(sharedTempDir('gsap-'), name);
  mkdirSync(folder, { recursive: true });
  writeFileSync(join(folder, file), text);
  return join(folder, file);
};

it.each([
  ['gsap', gsapStarter, 'e001.tsx'],
  ['p5', p5Starter, 'e001.js'],
  ['pixi', pixiStarter, 'e001.js'],
])(
  'bundles the starter film of %s together with its timeline',
  async (engine, starter, name) => {
    const file = filmFile(`starter-${engine}`, starter('001'), name);
    const script = await bundleFilm(engine, file, { episode, fps: 60 });
    expect(script).toContain('2.5');
    expect(script).toContain('filmSeconds');
  },
  30_000,
);

it('runs a prototype of 8 seconds before there is a timeline', async () => {
  const file = filmFile('prototype', p5Starter('001'), 'e001.js');
  expect(await bundleFilm('p5', file, { fps: 60 })).toMatch(/\?\? 8;/);
}, 30_000);

it('refuses an engine it does not know', async () => {
  await expect(bundleFilm('flash', 'e001.js', { episode, fps: 60 })).rejects.toThrow(/flash/);
});

it('never hands the timeline of GSAP on, because awaiting it hangs the page', async () => {
  const file = filmFile('timeline', gsapStarter('001'));
  const script = await bundleFilm('gsap', file, { episode, fps: 60 });
  expect(script).toMatch(/draw\d* = \(t\) => \{\s*pose\d*\(t\);\s*\}/);
}, 30_000);

it('gives figures drawn for Remotion the clock of the film', async () => {
  const diver = resolve(
    import.meta.dirname,
    '../../../../channels/deepbuildlab/src/render/scenes/story/Diver.tsx',
  );
  const text = `import { Diver } from ${JSON.stringify(diver)};\nexport const film = () => () => Diver({ x: 0, y: 0 });`;
  const script = await bundleFilm('gsap', filmFile('figure', text), { episode, fps: 60 });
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
