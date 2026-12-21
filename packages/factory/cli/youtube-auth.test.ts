import { spawn } from 'node:child_process';
import { expect, it } from 'vitest';

function run(args: string[]): Promise<{ code: number | null; stdout: string; stderr: string }> {
  return new Promise((resolve) => {
    const child = spawn(
      process.execPath,
      ['--import', 'tsx', 'cli/youtube-auth.ts', ...args],
      { cwd: process.cwd(), env: { ...process.env } },
    );
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk) => {
      stdout += String(chunk);
    });
    child.stderr.on('data', (chunk) => {
      stderr += String(chunk);
    });
    child.on('close', (code) => resolve({ code, stdout, stderr }));
  });
}

it('prints usage and exits 1 without a slug', async () => {
  const result = await run([]);
  expect(result.code).toBe(1);
  expect(result.stderr).toContain('usage: npm run youtube:auth -- <slug>');
});

it('refuses an unknown channel slug', async () => {
  const result = await run(['nope']);
  expect(result.code).toBe(1);
  expect(result.stderr).toContain('Unknown channel: nope');
});
