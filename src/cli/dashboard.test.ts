import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { expect, it } from 'vitest';

it('exits non-zero with a clear message when the port is in use', async () => {
  const blocker = createServer((_req, res) => res.end('busy'));
  await new Promise<void>((resolve) => blocker.listen(0, '127.0.0.1', resolve));
  const { port } = blocker.address() as AddressInfo;

  try {
    const result = await new Promise<{ code: number | null; stdout: string; stderr: string }>(
      (resolve) => {
        const child = spawn(
          process.execPath,
          ['--import', 'tsx', 'src/cli/dashboard.ts', '--port', String(port), '--no-open'],
          { cwd: process.cwd(), env: { ...process.env, DASHBOARD_PORT: '' } },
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
      },
    );

    expect(result.code).toBe(1);
    expect(result.stderr).toContain(
      `Port ${port} is already in use. Pass --port <n> to choose another.`,
    );
  } finally {
    await new Promise<void>((resolve) => blocker.close(() => resolve()));
  }
});
