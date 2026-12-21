import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import type { CommentPlatform } from '../stats/types';

export type ReplyAction = 'sent' | 'edited' | 'rejected';

export interface ReplyHistoryRecord {
  ts: string;
  platform: CommentPlatform;
  commentId: string;
  videoTitle: string;
  videoUrl: string;
  author: string;
  commentText: string;
  suggestion: string;
  finalText: string | null;
  action: ReplyAction;
  replyId?: string;
}

export interface CostRecord {
  ts: string;
  model: string;
  count: number;
  costUsd: number;
}

function appendLine(path: string, record: unknown): void {
  mkdirSync(dirname(path), { recursive: true });
  appendFileSync(path, JSON.stringify(record) + '\n');
}

function readLines(path: string): unknown[] {
  if (!existsSync(path)) return [];
  const out: unknown[] = [];
  const lines = readFileSync(path, 'utf8').split('\n');
  for (const line of lines) {
    if (line.trim() === '') continue;
    out.push(JSON.parse(line));
  }
  return out;
}

export function appendReplyHistory(path: string, record: ReplyHistoryRecord): void {
  appendLine(path, record);
}

export function readReplyHistory(path: string): ReplyHistoryRecord[] {
  return readLines(path) as ReplyHistoryRecord[];
}

export function appendCost(path: string, record: CostRecord): void {
  appendLine(path, record);
}

export function totalCostUsd(path: string): number {
  let total = 0;
  for (const record of readLines(path) as CostRecord[]) {
    total += Number(record.costUsd) || 0;
  }
  return total;
}
