import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';

export interface DecisionRecord {
  kind: 'decision';
  at: string;
  entryId: string;
  videoId: string;
  verdict: 'approve' | 'edit' | 'reject';
  proposedText: string;
  finalText?: string;
  reason?: string;
  commentId?: string;
}

export interface StatsRecord {
  kind: 'stats';
  at: string;
  commentId: string;
  likeCount: number;
  replyCount: number;
}

export type HistoryRecord = DecisionRecord | StatsRecord;

export function readHistory(path: string): HistoryRecord[] {
  if (!existsSync(path)) return [];
  const lines = readFileSync(path, 'utf8').split('\n');
  const records: HistoryRecord[] = [];
  lines.forEach((line, index) => {
    if (line.trim() === '') return;
    try {
      records.push(JSON.parse(line) as HistoryRecord);
    } catch (error) {
      throw new Error(
        `history line ${index + 1}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  });
  return records;
}

export function appendHistory(path: string, records: HistoryRecord[]): void {
  if (records.length === 0) return;
  mkdirSync(dirname(path), { recursive: true });
  appendFileSync(path, `${records.map((record) => JSON.stringify(record)).join('\n')}\n`);
}

export function postedDecisions(records: HistoryRecord[]): DecisionRecord[] {
  return records.filter(
    (record): record is DecisionRecord => record.kind === 'decision' && Boolean(record.commentId),
  );
}

export function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

function tokens(text: string): Set<string> {
  const normalized = normalizeText(text);
  return new Set(normalized ? normalized.split(' ') : []);
}

export function tokenSimilarity(a: string, b: string): number {
  const left = tokens(a);
  const right = tokens(b);
  if (left.size === 0 || right.size === 0) return 0;
  let shared = 0;
  for (const token of left) if (right.has(token)) shared += 1;
  const union = left.size + right.size - shared;
  return shared / union;
}
