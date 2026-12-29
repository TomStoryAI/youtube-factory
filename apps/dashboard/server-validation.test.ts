import { mkdirSync, writeFileSync } from 'node:fs';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { join } from 'node:path';
import { tempDir } from '@youtube-factory/pipeline/testing/temp-dir';
import { resolveChannel } from '@youtube-factory/platforms/channels/config';
import { ReplyValidationError, validateReplyText } from '@youtube-factory/platforms/comments/reply';
import type { DashboardData, OpenComment } from '@youtube-factory/platforms/stats/types';
import { afterEach, expect, it } from 'vitest';
import { createDashboardServer } from './server';

const servers: Server[] = [];

afterEach(async () => {
  await Promise.all(
    servers.splice(0).map(
      (server) =>
        new Promise<void>((resolve) => {
          server.close(() => resolve());
        }),
    ),
  );
});

it('throws ReplyValidationError for invalid reply text', () => {
  expect(() => validateReplyText('youtube', '   ')).toThrow(ReplyValidationError);
  expect(() => validateReplyText('tiktok', 'x'.repeat(151))).toThrow(ReplyValidationError);
});

it('maps reply validation errors to HTTP 400 instead of 500', async () => {
  const root = tempDir('yf-dash-validation-');
  mkdirSync(join(root, '.secrets'), { recursive: true });
  writeFileSync(join(root, '.secrets', 'youtube-oauth.json'), '{}');
  const channel = resolveChannel({
    projectRoot: root,
    config: {
      slug: 'alpha',
      name: 'Alpha',
      youtube: { channelId: 'UC_ALPHA', status: 'done' },
      instagram: { status: 'todo' },
      tiktok: { status: 'todo' },
    },
  });
  const comment: OpenComment = {
    id: 'c1',
    platform: 'youtube',
    author: 'Fan',
    text: 'hi',
    publishedAt: '2026-12-20T10:00:00.000Z',
    likeCount: 0,
    videoTitle: 'V',
    videoUrl: 'https://youtube.com/watch?v=v',
    commentUrl: 'https://youtube.com/watch?v=v&lc=c1',
  };
  const data: DashboardData = {
    generatedAt: '2026-12-20T10:00:00.000Z',
    cached: false,
    youtube: null,
    instagram: null,
    tiktok: null,
    comments: {
      youtube: { comments: [comment], warning: null },
      instagram: { comments: [], warning: null },
      tiktok: { comments: [], warning: null },
    },
    promo: null,
    errors: { youtube: null, instagram: null, tiktok: null, comments: null, promo: null },
  };
  const server = createDashboardServer({
    pageHtml: '<!doctype html>',
    channels: [channel],
    collect: async () => data,
  });
  servers.push(server);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as AddressInfo;

  const response = await fetch(`http://127.0.0.1:${port}/api/comments/reply`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      channel: 'alpha',
      platform: 'youtube',
      id: 'c1',
      text: 'x'.repeat(10_001),
      suggestion: '',
    }),
  });
  expect(response.status).toBe(400);
  const body = (await response.json()) as { error: string };
  expect(body.error).toContain('not sent: one line, 1 to 200 characters');
});
