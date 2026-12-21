import { expect, it } from 'vitest';
import type { HistoryRecord } from './history';
import { collectStats } from './stats';

const now = new Date('2026-12-16T10:00:00Z');

it('collects one stats record per distinct posted comment id', async () => {
  const history: HistoryRecord[] = [
    {
      kind: 'decision',
      at: '2026-12-15T10:00:00Z',
      entryId: 'a',
      videoId: 'v',
      verdict: 'approve',
      proposedText: 'x',
      finalText: 'x',
      commentId: 'c1',
    },
    {
      kind: 'decision',
      at: '2026-12-15T10:05:00Z',
      entryId: 'b',
      videoId: 'v',
      verdict: 'approve',
      proposedText: 'y',
      finalText: 'y',
      commentId: 'c2',
    },
    {
      kind: 'decision',
      at: '2026-12-15T10:10:00Z',
      entryId: 'c',
      videoId: 'v',
      verdict: 'approve',
      proposedText: 'z',
      finalText: 'z',
      commentId: 'c1',
    },
    {
      kind: 'decision',
      at: '2026-12-15T10:15:00Z',
      entryId: 'd',
      videoId: 'v',
      verdict: 'reject',
      proposedText: 'w',
      reason: 'nein',
    },
    { kind: 'stats', at: '2026-12-15T12:00:00Z', commentId: 'c1', likeCount: 0, replyCount: 0 },
  ];
  const stub = {
    async getCommentStats(_token: string, commentId: string) {
      return commentId === 'c1' ? { likeCount: 5, replyCount: 2 } : { likeCount: 1, replyCount: 0 };
    },
  };
  const records = await collectStats(history, stub, 'tok', now);
  expect(records).toEqual([
    { kind: 'stats', at: '2026-12-16T10:00:00.000Z', commentId: 'c1', likeCount: 5, replyCount: 2 },
    { kind: 'stats', at: '2026-12-16T10:00:00.000Z', commentId: 'c2', likeCount: 1, replyCount: 0 },
  ]);
});

it('returns [] when nothing was posted', async () => {
  const records = await collectStats(
    [{ kind: 'stats', at: '2026-12-16T10:00:00Z', commentId: 'c1', likeCount: 0, replyCount: 0 }],
    {
      async getCommentStats() {
        return { likeCount: 0, replyCount: 0 };
      },
    },
    'tok',
    now,
  );
  expect(records).toEqual([]);
});
