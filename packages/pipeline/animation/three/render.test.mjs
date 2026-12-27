import { resolve } from 'node:path';
import { expect, it } from 'vitest';
import { loops } from '../pictures.mjs';
import { fileFor } from './render.mjs';

const films = resolve('films');

it('serves only the film folder, the stage and Three.js', () => {
  expect(fileFor('/e001.js', films)).toBe(resolve(films, 'e001.js'));
  expect(fileFor('/stage/page.html?id=001', films)).toMatch(/animation.three.page\.html$/);
  expect(fileFor('/three/build/three.module.js', films)).toMatch(/three\.module\.js$/);
  for (const url of [
    '/../../package.json',
    '/%2e%2e/%2e%2e/channel.json',
    '/stage/render.mjs',
    '/three/package.json',
  ])
    expect(fileFor(url, films)).toBeUndefined();
  // Climbing out ends in the film folder, never above it; hidden steps are refused.
  expect(fileFor('/three/%2e%2e/%2e%2e/x.js', films)).toBe(resolve(films, 'x.js'));
  expect(fileFor('/stage/..%2f..%2fx.js', films)).toBeUndefined();
});

it('accepts a loop that is one normal step, not a jump', () => {
  expect(loops(0.8, 0.85)).toBe(true);
  expect(loops(1, 1)).toBe(true);
  expect(loops(0.5, 0.85)).toBe(false);
  expect(loops(0.95, 1)).toBe(false);
});
