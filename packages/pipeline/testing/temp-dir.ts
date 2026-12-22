import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, afterEach, expect } from 'vitest';

const perTest: string[] = [];
const perFile: string[] = [];

function create(prefix: string, list: string[]): string {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  list.push(dir);
  return dir;
}

function removeAll(list: string[]): void {
  const errors: unknown[] = [];
  for (const dir of list.splice(0)) {
    try {
      rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
    } catch (error) {
      errors.push(error);
    }
  }
  if (errors.length > 0) throw new AggregateError(errors, 'could not delete test temp folders');
}

/**
 * Creates a temp folder for the current test and deletes it afterwards, even when
 * the test fails. Only folders created here are deleted.
 */
export function tempDir(prefix: string): string {
  if (!expect.getState().currentTestName) {
    throw new Error('tempDir() must run inside a test; use sharedTempDir() for a whole file');
  }
  return create(prefix, perTest);
}

/** Creates a temp folder shared by all tests of a file and deletes it after the last one. */
export function sharedTempDir(prefix: string): string {
  return create(prefix, perFile);
}

afterEach(() => removeAll(perTest));
afterAll(() => removeAll(perFile));
