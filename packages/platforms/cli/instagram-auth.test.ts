import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { expect, it } from 'vitest';

const require = createRequire(import.meta.url);

function runIn(
  cwd: string,
  args: string[],
): Promise<{ code: number | null; stdout: string; stderr: string }> {
  return new Promise((resolveRun) => {
    const child = spawn(
      process.execPath,
      [
        '--import',
        pathToFileURL(require.resolve('tsx')).href,
        resolve(import.meta.dirname, 'instagram-auth.ts'),
        ...args,
      ],
      { cwd, env: { ...process.env } },
    );
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk) => {
      stdout += String(chunk);
    });
    child.stderr.on('data', (chunk) => {
      stderr += String(chunk);
    });
    child.on('close', (code) => resolveRun({ code, stdout, stderr }));
  });
}

it('prints the Instagram account from channel.json in the setup help', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'ig-auth-cli-'));
  try {
    writeFileSync(
      join(dir, 'channel.json'),
      JSON.stringify({
        slug: 'custom-channel',
        name: 'Custom',
        handle: '@fallback',
        instagram: { account: 'customaccount', status: 'done' },
      }),
    );
    const result = await runIn(dir, []);
    expect(result.code).toBe(1);
    expect(result.stderr).toContain('@customaccount');
    expect(result.stderr).not.toContain('@pumperpapst');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
