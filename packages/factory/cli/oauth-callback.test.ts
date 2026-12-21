import { request as httpRequest } from 'node:http';
import { describe, expect, it } from 'vitest';
import { startOAuthCallback } from './youtube-auth';

function rawGet(
  port: number,
  path: string,
  headers: Record<string, string>,
): Promise<{ status: number; body: string }> {
  return new Promise((resolve, reject) => {
    const req = httpRequest({ host: '127.0.0.1', port, path, headers }, (res) => {
      let body = '';
      res.setEncoding('utf8');
      res.on('data', (chunk) => {
        body += chunk;
      });
      res.on('end', () => resolve({ status: res.statusCode ?? 0, body }));
    });
    req.on('error', reject);
    req.end();
  });
}

describe('startOAuthCallback', () => {
  it('rejects a wrong state before looking at the error parameter and never reflects it', async () => {
    const cb = await startOAuthCallback({ state: 'good-state', timeoutMs: 5_000 });
    try {
      const path =
        '/oauth2/callback?state=wrong&error=' + encodeURIComponent('<script>alert(1)</script>');
      const res = await rawGet(cb.port, path, { Host: `127.0.0.1:${cb.port}` });
      expect(res.status).toBe(400);
      expect(res.body).not.toContain('<script>');
      expect(res.body).toContain('state');
    } finally {
      cb.close();
    }
  });

  it('renders a static error page for an OAuth error with matching state', async () => {
    const cb = await startOAuthCallback({ state: 'good-state', timeoutMs: 5_000 });
    const outcome = cb.code.then(
      () => 'resolved',
      (error: Error) => error.message,
    );
    try {
      const res = await rawGet(
        cb.port,
        '/oauth2/callback?state=good-state&error=' + encodeURIComponent('<script>x</script>'),
        { Host: `127.0.0.1:${cb.port}` },
      );
      expect(res.status).toBe(400);
      expect(res.body).not.toContain('<script>');
      expect(await outcome).toContain('OAuth error');
    } finally {
      cb.close();
    }
  });

  it('resolves the code for a valid callback', async () => {
    const cb = await startOAuthCallback({ state: 'good-state', timeoutMs: 5_000 });
    try {
      const res = await rawGet(cb.port, '/oauth2/callback?state=good-state&code=abc123', {
        Host: `127.0.0.1:${cb.port}`,
      });
      expect(res.status).toBe(200);
      expect(await cb.code).toBe('abc123');
    } finally {
      cb.close();
    }
  });

  it('rejects non-loopback Host headers', async () => {
    const cb = await startOAuthCallback({ state: 'good-state', timeoutMs: 5_000 });
    try {
      const res = await rawGet(cb.port, '/oauth2/callback?state=good-state&code=abc', {
        Host: 'evil.example',
      });
      expect(res.status).toBe(403);
    } finally {
      cb.close();
    }
  });

  it('times out and closes when no callback arrives', async () => {
    const cb = await startOAuthCallback({ state: 'good-state', timeoutMs: 30 });
    await expect(cb.code).rejects.toThrow(/timed out/);
    cb.close();
  });
});
