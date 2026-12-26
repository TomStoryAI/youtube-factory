import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ensurePrivateDir } from './private-dir';

let dir: string;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'private-'));
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

it('drops inherited rights on Windows and grants only the user and SYSTEM', () => {
  const run = vi.fn();
  ensurePrivateDir(dir, 'win32', run);
  const [command, args] = run.mock.calls[0];
  expect(command).toBe('icacls');
  expect(args.slice(0, 3)).toEqual([dir, '/inheritance:r', '/grant:r']);
  expect(args).toHaveLength(5);
  expect(args[4]).toBe('*S-1-5-18:(OI)(CI)F');
});

it('throws when Windows refuses', () => {
  const run = () => {
    throw new Error('denied');
  };
  expect(() => ensurePrivateDir(dir, 'win32', run)).toThrow('nothing was saved');
});
