import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseConfig } from '@youtube-factory/platforms/promo/config';
import { promoPaths } from '@youtube-factory/platforms/promo/paths';
import { expect, it } from 'vitest';

const channelRoot = resolve(import.meta.dirname, '..');

it('content/promo/config.json is valid and keeps guardrail defaults', () => {
  const cfg = parseConfig(JSON.parse(readFileSync(promoPaths(channelRoot).config, 'utf8')));
  expect(cfg.requireApproval).toBe(true);
  expect(cfg.maxCommentsPerDay).toBe(3);
  expect(cfg.minMinutesBetweenPosts).toBe(20);
  expect(cfg.maxLength).toBe(200);
  expect(cfg.ownChannelId).toBe('UCDYuYD2jEMrWHX7BQssVc0w');
});
