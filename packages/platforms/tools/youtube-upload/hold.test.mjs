import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { holdStudio } from './hold.mjs';

const fresh = () => join(mkdtempSync(join(tmpdir(), 'hold-')), 'studio.lock');

test('a free Chrome is taken, and the same program may ask again', async () => {
  const file = fresh();
  await holdStudio({ file });
  await holdStudio({ file, waitMs: 0 });
  expect(Number(readFileSync(file, 'utf8'))).toBe(process.pid);
});

test('a running program keeps it', async () => {
  const file = fresh();
  writeFileSync(file, String(process.ppid));
  await expect(holdStudio({ file, waitMs: 0 })).rejects.toThrow(/busy/);
});

test('a dead program loses it', async () => {
  const file = fresh();
  writeFileSync(file, '999999999');
  await holdStudio({ file, waitMs: 0 });
  expect(Number(readFileSync(file, 'utf8'))).toBe(process.pid);
});
