import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import {
  appendCost,
  appendReplyHistory,
  type ReplyHistoryRecord,
  readReplyHistory,
  totalCostUsd,
} from './history';
import { commentsPaths } from './paths';

function tempRoot(): string {
  return mkdtempSync(join(tmpdir(), 'pp-comments-'));
}

function record(commentId: string, action: ReplyHistoryRecord['action']): ReplyHistoryRecord {
  return {
    ts: '2026-12-17T10:00:00.000Z',
    platform: 'youtube',
    commentId,
    videoTitle: 'Predigt 001',
    videoUrl: 'https://www.youtube.com/watch?v=vidA',
    author: 'Fan',
    commentText: 'Spargel!',
    suggestion: 'Spargel vergeht. Rind bleibt.',
    finalText: action === 'rejected' ? null : 'Spargel vergeht. Rind bleibt.',
    action,
    ...(action === 'rejected' ? {} : { replyId: `r-${commentId}` }),
  };
}

it('appends and reads reply history records in order', () => {
  const path = commentsPaths(tempRoot()).history;
  appendReplyHistory(path, record('c1', 'sent'));
  appendReplyHistory(path, record('c2', 'rejected'));

  const records = readReplyHistory(path);
  expect(records).toHaveLength(2);
  expect(records[0].commentId).toBe('c1');
  expect(records[0].action).toBe('sent');
  expect(records[1].commentId).toBe('c2');
  expect(records[1].finalText).toBeNull();
});

it('reads an empty list when the history file does not exist', () => {
  expect(readReplyHistory(commentsPaths(tempRoot()).history)).toEqual([]);
});

it('sums logged suggestion costs and treats a missing cost file as zero', () => {
  const root = tempRoot();
  const costPath = commentsPaths(root).cost;
  expect(totalCostUsd(costPath)).toBe(0);

  appendCost(costPath, {
    ts: '2026-12-17T10:00:00.000Z',
    model: 'haiku',
    count: 2,
    costUsd: 0.0012,
  });
  appendCost(costPath, {
    ts: '2026-12-17T10:05:00.000Z',
    model: 'haiku',
    count: 1,
    costUsd: 0.0008,
  });

  expect(totalCostUsd(costPath)).toBeCloseTo(0.002, 6);
});

it('builds forward-slash paths under content/comments', () => {
  const paths = commentsPaths('C:\\x');
  expect(paths.dir).toBe('C:/x/content/comments');
  expect(paths.suggestions).toBe('C:/x/content/comments/suggestions.json');
  expect(paths.history).toBe('C:/x/content/comments/history.jsonl');
  expect(paths.cost).toBe('C:/x/content/comments/cost.jsonl');
});
