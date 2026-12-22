import { expect, it } from 'vitest';
import type { HistoryRecord } from '../promo/history';
import { buildPromoComments, collectPromoStats } from './promo';

const history: HistoryRecord[] = [
  {
    kind: 'decision',
    at: '2026-12-15T10:00:00Z',
    entryId: 'a',
    videoId: 'v1',
    verdict: 'approve',
    proposedText: 'old',
    finalText: 'old',
    commentId: 'c1',
  },
  {
    kind: 'decision',
    at: '2026-12-15T10:05:00Z',
    entryId: 'b',
    videoId: 'vGone',
    verdict: 'edit',
    proposedText: 'fallback proposed',
    commentId: 'c2',
  },
  {
    kind: 'decision',
    at: '2026-12-15T10:06:00Z',
    entryId: 'c',
    videoId: 'v1',
    verdict: 'reject',
    proposedText: 'rejected',
  },
  {
    kind: 'decision',
    at: '2026-12-15T10:10:00Z',
    entryId: 'd',
    videoId: 'v1',
    verdict: 'approve',
    proposedText: 'old',
    finalText: 'edited text',
    commentId: 'c1',
  },
  {
    kind: 'stats',
    at: '2026-12-15T10:11:00Z',
    commentId: 'c1',
    likeCount: 1,
    replyCount: 1,
  },
  {
    kind: 'stats',
    at: '2026-12-16T08:00:00Z',
    commentId: 'c1',
    likeCount: 4,
    replyCount: 2,
  },
];

it('builds one promo row per posted comment with target title and latest stats', () => {
  const rows = buildPromoComments(history, [
    { videoId: 'v1', title: 'Gym Clip', url: 'https://www.youtube.com/shorts/v1' },
  ]);

  expect(rows).toEqual([
    {
      commentId: 'c1',
      videoId: 'v1',
      videoTitle: 'Gym Clip',
      videoUrl: 'https://www.youtube.com/shorts/v1',
      text: 'edited text',
      likes: 4,
      replies: 2,
      live: false,
    },
    {
      commentId: 'c2',
      videoId: 'vGone',
      videoTitle: 'vGone',
      videoUrl: 'https://www.youtube.com/watch?v=vGone',
      text: 'fallback proposed',
      likes: 0,
      replies: 0,
      live: false,
    },
  ]);
});

it('ignores decisions without a commentId', () => {
  const rows = buildPromoComments(history, []);
  expect(rows.map((row) => row.commentId)).toEqual(['c1', 'c2']);
});

it('overwrites promo counts with live comment stats when the client succeeds', async () => {
  const promo = await collectPromoStats({
    history,
    targets: [],
    token: 'tok',
    client: {
      getCommentStats: async () => ({ likeCount: 9, replyCount: 3 }),
    },
  });

  expect(promo.comments.every((row) => row.live)).toBe(true);
  expect(promo.comments.map((row) => [row.commentId, row.likes, row.replies])).toEqual([
    ['c1', 9, 3],
    ['c2', 9, 3],
  ]);
  expect(promo.warnings).toEqual([]);
});

it('keeps history counts and warns when live promo stats fail', async () => {
  const promo = await collectPromoStats({
    history,
    targets: [],
    token: 'tok',
    client: {
      getCommentStats: async () => {
        throw new Error('quota exceeded');
      },
    },
  });

  expect(promo.comments.map((row) => [row.commentId, row.likes, row.replies, row.live])).toEqual([
    ['c1', 4, 2, false],
    ['c2', 0, 0, false],
  ]);
  expect(promo.warnings[0]).toContain('Promo comment c1');
  expect(promo.warnings[0]).toContain('quota exceeded');
});

it('returns history promo counts untouched without a YouTube token', async () => {
  const promo = await collectPromoStats({ history, targets: [], token: null });
  expect(promo.comments.every((row) => row.live === false)).toBe(true);
  expect(promo.warnings).toHaveLength(1);
  expect(promo.warnings[0]).toContain('YouTube token unavailable');
});

it('redacts the token from live promo warning messages', async () => {
  const promo = await collectPromoStats({
    history,
    targets: [],
    token: 'yt-secret-token',
    client: {
      getCommentStats: async () => {
        throw new Error('failed for yt-secret-token');
      },
    },
  });

  const warnings = promo.warnings.join(' ');
  expect(warnings).not.toContain('yt-secret-token');
  expect(warnings).toContain('[redacted]');
});
