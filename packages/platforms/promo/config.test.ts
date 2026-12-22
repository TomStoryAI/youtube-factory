import { expect, it } from 'vitest';
import { parseConfig } from './config';

const base = {
  humanId: 'owner',
  ownChannelId: 'UCFIXTURE000000000000000',
  queries: ['topic'],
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
