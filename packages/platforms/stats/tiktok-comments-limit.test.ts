import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tempDir } from '@youtube-factory/pipeline/testing/temp-dir';
import { expect, it } from 'vitest';
import type { FetchLike } from '../youtube/client';
import { collectTikTokComments } from './tiktok-comments';
import { embedResponse } from './tiktok-embed-fixture';

it('caps concurrent TikTok comment requests', async () => {
  const root = tempDir('yf-tt-limit-');
  mkdirSync(join(root, 'content', 'tiktok'), { recursive: true });
  const publishes = Array.from({ length: 10 }, (_, index) => ({
    kind: 'publish',
    videoId: `vid${index}`,
    permalink: `https://www.tiktok.com/@chan/video/vid${index}`,
    caption: 'x',
  }));
  writeFileSync(
    join(root, 'content', 'tiktok', 'history.jsonl'),
    `${publishes.map((line) => JSON.stringify(line)).join('\n')}\n`,
  );

  let inFlight = 0;
  let maxInFlight = 0;
  let requests = 0;
  const fetchImpl: FetchLike = async (input) => {
    if (input.includes('/embed/')) return embedResponse('chan', []);
    requests += 1;
    inFlight += 1;
    maxInFlight = Math.max(maxInFlight, inFlight);
    await new Promise((resolve) => setTimeout(resolve, 10));
    inFlight -= 1;
    return new Response(JSON.stringify({ status_code: 0, has_more: 0, comments: [] }), {
      status: 200,
    });
  };

  const result = await collectTikTokComments({ root, fetchImpl, account: 'chan' });
  expect(result.comments).toEqual([]);
  expect(requests).toBe(10);
  expect(maxInFlight).toBeLessThanOrEqual(4);
  expect(maxInFlight).toBeGreaterThan(1);
});
