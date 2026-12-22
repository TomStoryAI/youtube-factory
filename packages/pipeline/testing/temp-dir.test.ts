import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { sharedTempDir, tempDir } from './temp-dir';

const shared = sharedTempDir('yf-shared-temp-dir-');
const outsideError = (() => {
  try {
    tempDir('yf-temp-dir-');
    return '';
  } catch (error) {
    return String(error);
  }
})();

it('rejects tempDir outside a test', () => {
  expect(outsideError).toMatch(/must run inside a test/);
});

describe('tempDir', () => {
  const seen: string[] = [];
  let fromHook = '';

  beforeEach(() => {
    fromHook = tempDir('yf-temp-dir-');
    seen.push(fromHook);
  });

  afterAll(() => {
    expect(seen).toHaveLength(4);
    expect(seen.filter((dir) => existsSync(dir))).toEqual([]);
    expect(existsSync(shared)).toBe(true);
  });

  it('creates a separate folder per call', () => {
    const dir = tempDir('yf-temp-dir-');
    seen.push(dir);
    expect(dir).not.toBe(fromHook);
    mkdirSync(join(dir, 'nested'));
    writeFileSync(join(dir, 'nested', 'file.txt'), 'x');
  });

  it('deletes the folders of the previous test but keeps shared ones', () => {
    expect(seen.slice(0, 2).map((dir) => existsSync(dir))).toEqual([false, false]);
    expect(existsSync(fromHook)).toBe(true);
    expect(existsSync(shared)).toBe(true);
    seen.push(tempDir('yf-temp-dir-'));
  });
});
