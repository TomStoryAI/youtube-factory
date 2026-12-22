import type { PromoConfig } from './config';
import { checkCommentGuards, checkRateGuards, commentTextFor } from './guardrails';
import type { DecisionRecord, HistoryRecord } from './history';
import type { QueueEntry } from './queue';

export interface QueuePreview {
  toPost: Array<{ entryId: string; videoId: string; text: string; verdict: 'approve' | 'edit' }>;
  rejected: string[];
  blocked: Array<{ entryId: string; reasons: string[] }>;
  deferredByRate: string[];
  pending: number;
}

function existingDecision(history: HistoryRecord[], entryId: string): DecisionRecord | undefined {
  return history.find(
    (record): record is DecisionRecord =>
      record.kind === 'decision' &&
      record.entryId === entryId &&
      (Boolean(record.commentId) || record.verdict === 'reject'),
  );
}

export function previewQueue(
  entries: QueueEntry[],
  history: HistoryRecord[],
  config: PromoConfig,
  now: Date,
): QueuePreview {
  let pending = 0;
  const rejected: string[] = [];
  const blocked: Array<{ entryId: string; reasons: string[] }> = [];
  const candidates: Array<{
    entryId: string;
    videoId: string;
    text: string;
    verdict: 'approve' | 'edit';
  }> = [];

  for (const entry of entries) {
    if (entry.status !== 'pending') continue;
    if (existingDecision(history, entry.id)) continue;
    if (entry.verdict.kind === 'pending') {
      pending += 1;
      continue;
    }
    if (entry.verdict.kind === 'reject') {
      rejected.push(entry.id);
      continue;
    }
    const text = commentTextFor(entry)!;
    const reasons = checkCommentGuards(text, { config, history });
    if (reasons.length > 0) {
      blocked.push({ entryId: entry.id, reasons });
      continue;
    }
    candidates.push({
      entryId: entry.id,
      videoId: entry.videoId,
      text,
      verdict: entry.verdict.kind,
    });
  }

  let toPost: QueuePreview['toPost'] = [];
  let deferredByRate: string[] = [];
  if (candidates.length > 0) {
    const rateViolations = checkRateGuards(history, config, now);
    if (rateViolations.length > 0) {
      deferredByRate = candidates.map((candidate) => candidate.entryId);
    } else {
      toPost = [candidates[0]];
      deferredByRate = candidates.slice(1).map((candidate) => candidate.entryId);
    }
  }

  return { toPost, rejected, blocked, deferredByRate, pending };
}

export interface ProcessQueueOptions {
  entries: QueueEntry[];
  history: HistoryRecord[];
  config: PromoConfig;
  now: Date;
  postComment: (videoId: string, text: string) => Promise<string>;
  checkTarget?: (videoId: string) => Promise<string[]>;
}

export interface ProcessQueueResult {
  report: QueuePreview;
  entries: QueueEntry[];
  records: DecisionRecord[];
  posted: Array<{ entryId: string; commentId: string; text: string }>;
}

export async function processQueue(opts: ProcessQueueOptions): Promise<ProcessQueueResult> {
  const { entries, history, config, now, postComment, checkTarget } = opts;
  const preview = previewQueue(entries, history, config, now);
  const next = entries.map((entry) => ({ ...entry }));
  const at = now.toISOString();
  const records: DecisionRecord[] = [];
  const posted: ProcessQueueResult['posted'] = [];
  const blocked = [...preview.blocked];
  let toPost = [...preview.toPost];

  for (const entry of next) {
    if (entry.status !== 'pending') continue;
    const existing = existingDecision(history, entry.id);
    if (!existing) continue;
    if (existing.commentId) {
      entry.status = 'posted';
      entry.commentId = existing.commentId;
    } else if (existing.verdict === 'reject') {
      entry.status = 'recorded';
    }
  }

  for (const entryId of preview.rejected) {
    const entry = next.find((item) => item.id === entryId)!;
    entry.status = 'recorded';
    if (entry.verdict.kind === 'reject') {
      records.push({
        kind: 'decision',
        at,
        entryId: entry.id,
        videoId: entry.videoId,
        verdict: 'reject',
        proposedText: entry.text,
        reason: entry.verdict.reason,
      });
    }
  }

  if (toPost.length > 0 && checkTarget) {
    const item = toPost[0];
    const reasons = await checkTarget(item.videoId);
    if (reasons.length > 0) {
      blocked.push({ entryId: item.entryId, reasons });
      toPost = [];
    }
  }

  for (const item of toPost) {
    const commentId = await postComment(item.videoId, item.text);
    const entry = next.find((candidate) => candidate.id === item.entryId)!;
    entry.status = 'posted';
    entry.commentId = commentId;
    records.push({
      kind: 'decision',
      at,
      entryId: entry.id,
      videoId: entry.videoId,
      verdict: item.verdict,
      proposedText: entry.text,
      finalText: item.text,
      commentId,
    });
    posted.push({ entryId: item.entryId, commentId, text: item.text });
  }

  return {
    report: { ...preview, blocked, toPost },
    entries: next,
    records,
    posted,
  };
}
