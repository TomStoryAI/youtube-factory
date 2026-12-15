import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { parseConfig } from './config';
import { promoPaths } from './paths';

const base = {
  humanId: 'owner',
  ownChannelId: 'UCDYuYD2jEMrWHX7BQssVc0w',
  queries: ['gym humor deutsch'],
  lookbackDays: 14,
  minViews: 1000,
  blocklistChannels: [],
  blocklistVideos: [],
  maxCommentsPerDay: 3,
  minMinutesBetweenPosts: 20,
  requireApproval: true,
  bannedPhrases: ['mein kanal'],
  maxLength: 200,
};

it('parses a valid config', () => {
  expect(parseConfig(base).maxCommentsPerDay).toBe(3);
});

it('rejects an empty queries list and negative caps', () => {
  expect(() => parseConfig({ ...base, queries: [] })).toThrow(/queries/);
  expect(() => parseConfig({ ...base, maxCommentsPerDay: -1 })).toThrow();
});

it('content/promo/config.json is valid and keeps guardrail defaults', () => {
  const cfg = parseConfig(JSON.parse(readFileSync(promoPaths().config, 'utf8')));
  expect(cfg.requireApproval).toBe(true);
  expect(cfg.maxCommentsPerDay).toBe(3);
  expect(cfg.minMinutesBetweenPosts).toBe(20);
  expect(cfg.maxLength).toBe(200);
  expect(cfg.ownChannelId).toBe('UCDYuYD2jEMrWHX7BQssVc0w');
});
