import { expect, it } from 'vitest';
import type { HistoryRecord } from '../promo/history';
import { buildPromoComments } from './promo';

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
