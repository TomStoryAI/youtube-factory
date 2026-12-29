import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { sharedTempDir } from '../testing/temp-dir';
import { checkMotion, parseChanges, reportMotion, stepOf } from './motion';

const pattern = (step: number, length = 30) =>
  Array.from({ length }, (_, i) => i % step === step - 1);

it('recognises doubled pictures and stop motion', () => {
  expect(stepOf(pattern(2))).toBe(2);
  expect(stepOf(pattern(5))).toBe(5);
  expect(stepOf(pattern(1))).toBe(1);
});

it('does not mind a still picture whose text changes now and then', () => {
  const words = Array.from({ length: 30 }, (_, i) => i === 4 || i === 21);
  expect(stepOf(words)).toBe(1);
  expect(reportMotion(new Array(121).fill(0))).toEqual({ moving: 0, stepped: [] });
});

const dir = sharedTempDir('motion-');
const clip = (name: string, filter: string) => {
  const file = join(dir, name);
  const source = ['-f', 'lavfi', '-i', `testsrc2=s=270x480:r=60:d=2,${filter}`];
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', ...source, '-pix_fmt', 'yuv420p', file]);
  return file;
};

it('accepts real 60 fps and refuses 30 fps in a 60 fps file', async () => {
  expect(await checkMotion(clip('smooth.mp4', 'null'), 60)).toEqual({ ok: true, failures: [] });
  const doubled = await checkMotion(clip('doubled.mp4', 'fps=30,fps=60'), 60);
  expect(doubled.ok).toBe(false);
  expect(doubled.failures[0]).toMatch(/not smooth.*0\.0 s/);
});

it('sees through encoder noise and a cut', () => {
  const doubled: number[] = Array.from({ length: 60 }, (_, i) => (i % 2 ? 2.8 : 0.03));
  doubled[11] = 60;
  expect(reportMotion(doubled)).toEqual({ moving: 2, stepped: [0, 30] });
  const smooth = Array.from({ length: 60 }, (_, i) => 1 + Math.sin(i / 4) * 0.7);
  expect(reportMotion(smooth)).toEqual({ moving: 2, stepped: [] });
});

it('reads tiny numbers the way ffmpeg writes them', () => {
  const line = 'lavfi.signalstats.YAVG=';
  expect(parseChanges(`${line}5.3e-06\n${line}2.25\n`)).toEqual([0.0000053, 2.25]);
});
