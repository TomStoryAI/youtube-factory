import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, it } from 'vitest';
import type { ChannelInfo } from '../channels/types';
import { collectAllAnalytics, savedAnalytics } from './all';
import type { ChannelAnalytics } from './collect';
import { parseReview } from './episodes';

const A = 'UCVMo2gqfmk0GSqnB_TKU8YA';
const B = 'UCldBCb1S99qVu0XgFY_UTcQ';
let dir: string;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'all-'));
  mkdirSync(join(dir, 'analytics'));
  for (const id of [A, B]) writeFileSync(join(dir, 'analytics', `${id}.json`), '{}');
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

const factory = [
  {
    slug: 'renderbots',
    name: 'Clanker',
    projectRoot: 'nowhere',
    config: { youtube: { channelId: A } },
  },
  { slug: 'x', name: 'Missing', projectRoot: 'nowhere', config: { youtube: { channelId: 'UCx' } } },
] as unknown as ChannelInfo[];
const options = (collect: (id: string) => Promise<ChannelAnalytics>) => ({
  channels: factory,
  sharedSecretsDir: dir,
  cacheDir: join(dir, 'cache'),
  now: () => new Date('2026-12-26T12:00:00Z'),
  token: async () => 'tok',
  collect: ({ channelId }: { channelId: string }) => collect(channelId),
});

it('keeps the channels that worked, redacts the rest and saves the round', async () => {
  const data = await collectAllAnalytics(
    options(async (channelId) => {
      if (channelId === B) throw new Error('bad ya29.secret-token');
      return { channelId, videos: [] } as unknown as ChannelAnalytics;
    }),
  );
  expect(data.channels.map((c) => [c.channelId, c.slug])).toEqual([[A, 'renderbots']]);
  expect(data.failed).toHaveLength(1);
  expect(data.failed[0]).not.toContain('secret-token');
  expect(data.notConnected).toEqual(['Missing']);
  expect(savedAnalytics(join(dir, 'cache'))?.checkedAt).toBe('2026-12-26T12:00:00.000Z');
});

it('does not replace saved numbers when every channel fails, and skips old formats', async () => {
  const cache = join(dir, 'cache');
  mkdirSync(cache);
  writeFileSync(join(cache, '2026-12-25.json'), JSON.stringify({ version: 2, checkedAt: 'good' }));
  writeFileSync(join(cache, '2026-12-27.json'), JSON.stringify({ checkedAt: 'old format' }));
  await collectAllAnalytics(
    options(async () => {
      throw new Error('offline');
    }),
  );
  expect(savedAnalytics(cache)?.checkedAt).toBe('good');
});

it('reads the three lines of a review', () => {
  expect(parseReview('# Review\n\n- **Held:** a\n- **Lost:** b\n- **Next:** c\n')).toEqual({
    held: 'a',
    lost: 'b',
    next: 'c',
  });
  expect(parseReview('nothing')).toBeNull();
});
