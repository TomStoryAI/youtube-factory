import { appendFileSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import {
  appendHistory,
  type HistoryRecord,
  normalizeText,
  postedDecisions,
  readHistory,
  tokenSimilarity,
} from './history';

it('reads a missing history file as empty', () => {
  expect(readHistory(join(mkdtempSync(join(tmpdir(), 'hist-')), 'missing.jsonl'))).toEqual([]);
});

it('appends and reads jsonl records without writing empty batches', () => {
  const path = join(mkdtempSync(join(tmpdir(), 'hist-')), 'history.jsonl');
  appendHistory(path, []);
  expect(() => readFileSync(path)).toThrow();
  const records: HistoryRecord[] = [
    {
      kind: 'decision',
      at: '2026-12-15T10:00:00Z',
      entryId: 'c-1',
      videoId: 'abcDEF12345',
      verdict: 'approve',
      proposedText: 'Wheymen.',
      finalText: 'Wheymen.',
      commentId: 'cmt-1',
    },
    { kind: 'stats', at: '2026-12-16T10:00:00Z', commentId: 'cmt-1', likeCount: 3, replyCount: 1 },
  ];
  appendHistory(path, records.slice(0, 1));
  appendHistory(path, records.slice(1));
  expect(readHistory(path)).toEqual(records);
  expect(readFileSync(path, 'utf8').trim().split('\n')).toHaveLength(2);
});

it('throws with the line number on malformed json', () => {
  const path = join(mkdtempSync(join(tmpdir(), 'hist-')), 'history.jsonl');
  appendHistory(path, [
    { kind: 'stats', at: '2026-12-16T10:00:00Z', commentId: 'c', likeCount: 0, replyCount: 0 },
  ]);
  appendFileSync(path, 'not json\n');
  expect(() => readHistory(path)).toThrow(/line 2/);
});

it('filters posted decisions', () => {
  const history: HistoryRecord[] = [
    {
      kind: 'decision',
      at: '2026-12-15T10:00:00Z',
      entryId: 'a',
      videoId: 'v',
      verdict: 'reject',
      proposedText: 'x',
      reason: 'nein',
    },
    {
      kind: 'decision',
      at: '2026-12-15T10:01:00Z',
      entryId: 'b',
      videoId: 'v',
      verdict: 'approve',
      proposedText: 'y',
      finalText: 'y',
      commentId: 'c1',
    },
    { kind: 'stats', at: '2026-12-16T10:00:00Z', commentId: 'c1', likeCount: 1, replyCount: 0 },
  ];
  expect(postedDecisions(history).map((d) => d.entryId)).toEqual(['b']);
});

it('normalizes text and computes token similarity', () => {
  expect(normalizeText('Wer   Leg-Day skippt!')).toBe('wer leg day skippt');
  expect(normalizeText('Böse Größe')).toBe('böse größe');
  expect(tokenSimilarity('Wer Leg Day skippt', 'Wer leg day skippt!')).toBe(1);
  expect(tokenSimilarity('Iss Rind viel Rind', 'Wheymen')).toBe(0);
  expect(tokenSimilarity('', '')).toBe(0);
});
