import { describe, expect, it } from 'vitest';
import type { PromoConfig } from './config';
import { checkCommentGuards, checkRateGuards, commentTextFor } from './guardrails';
import type { DecisionRecord, HistoryRecord } from './history';
import type { QueueEntry } from './queue';

const config: PromoConfig = {
  humanId: 'owner',
  ownChannelId: 'UCown',
  queries: ['gym humor deutsch'],
  lookbackDays: 14,
  minViews: 1000,
  blocklistChannels: [],
  blocklistVideos: [],
  maxCommentsPerDay: 3,
  minMinutesBetweenPosts: 20,
  requireApproval: true,
  bannedPhrases: ['mein kanal', 'meinen kanal', 'abonnier'],
  maxLength: 200,
};

function entry(overrides: Partial<QueueEntry>): QueueEntry {
  return {
    id: 'c-1',
    targetUrl: 'https://www.youtube.com/shorts/abcDEF12345',
    videoId: 'abcDEF12345',
    title: 'Titel',
    text: 'Iss Rind. Viel Rind.',
    verdict: { kind: 'pending' },
    status: 'pending',
    ...overrides,
  };
}

function posted(overrides: Partial<DecisionRecord> = {}): DecisionRecord {
  return {
    kind: 'decision',
    at: '2026-12-15T11:55:00Z',
    entryId: 'c-old',
    videoId: 'v',
    verdict: 'approve',
    proposedText: 'Wer Leg Day skippt, wird von Gott geskippt.',
    finalText: 'Wer Leg Day skippt, wird von Gott geskippt.',
    commentId: 'cmt-old',
    ...overrides,
  };
}

describe('commentTextFor', () => {
  it('resolves approve and edit text, null for pending and reject', () => {
    expect(commentTextFor(entry({ verdict: { kind: 'approve' } }))).toBe('Iss Rind. Viel Rind.');
    expect(commentTextFor(entry({ verdict: { kind: 'edit', text: 'Neu' } }))).toBe('Neu');
    expect(commentTextFor(entry({ verdict: { kind: 'pending' } }))).toBeNull();
    expect(commentTextFor(entry({ verdict: { kind: 'reject', reason: 'x' } }))).toBeNull();
  });
});

describe('checkCommentGuards', () => {
  const ctx = { config, history: [] as HistoryRecord[] };

  it('accepts a clean comment', () => {
    expect(checkCommentGuards('Iss Rind. Viel Rind.', ctx)).toEqual([]);
  });

  it('rejects empty and over-long comments', () => {
    expect(checkCommentGuards('   ', ctx)).toContain('empty comment');
    const long = 'Wheymen '.repeat(30);
    expect(checkCommentGuards(long, ctx).join('\n')).toMatch(/too long/);
  });

  it('rejects URLs and banned phrases case-insensitively', () => {
    expect(checkCommentGuards('Schau: https://youtu.be/x', ctx)).toContain('contains URL');
    expect(checkCommentGuards('Mehr auf www.example.de', ctx)).toContain('contains URL');
    expect(checkCommentGuards('Schaut in Mein Kanal rein', ctx)).toContain(
      'banned phrase "mein kanal"',
    );
  });

  it('blocks exact and near duplicates of posted comments', () => {
    const history: HistoryRecord[] = [posted()];
    expect(
      checkCommentGuards('Wer Leg Day skippt, wird von Gott geskippt.', { config, history }),
    ).toContain('duplicate of c-old');
    expect(
      checkCommentGuards('Wer leg day skippt wird von gott geskippt', { config, history }).join(
        '\n',
      ),
    ).toMatch(/duplicate of c-old|duplicate/);
    expect(checkCommentGuards('Salat schrumpft den Bizeps.', { config, history })).toEqual([]);
  });
});

describe('checkRateGuards', () => {
  const now = new Date('2026-12-15T12:00:00Z');

  it('requires requireApproval', () => {
    expect(checkRateGuards([], { ...config, requireApproval: false }, now)).toContain(
      'requireApproval must be true',
    );
  });

  it('enforces the daily cap', () => {
    const history: HistoryRecord[] = [
      posted({ entryId: 'a', at: '2026-12-15T08:00:00Z', commentId: 'c1' }),
      posted({ entryId: 'b', at: '2026-12-15T09:00:00Z', commentId: 'c2' }),
      posted({ entryId: 'c', at: '2026-12-15T10:00:00Z', commentId: 'c3' }),
    ];
    expect(checkRateGuards(history, config, now).join('\n')).toMatch(/daily cap reached \(3\/3\)/);
    expect(checkRateGuards(history.slice(0, 2), config, now)).toEqual([]);
  });

  it('enforces minimum spacing after the last post', () => {
    const recent: HistoryRecord[] = [posted({ at: '2026-12-15T11:45:00Z' })];
    expect(checkRateGuards(recent, config, now).join('\n')).toMatch(/spacing: wait until/);
    const old: HistoryRecord[] = [posted({ at: '2026-12-15T11:35:00Z' })];
    expect(checkRateGuards(old, config, now)).toEqual([]);
  });
});
