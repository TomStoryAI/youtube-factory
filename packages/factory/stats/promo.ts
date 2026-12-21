import { type HistoryRecord, postedDecisions } from '../promo/history';
import { createYouTubeClient } from '../youtube/client';
import type { PromoCommentStats, PromoStats } from './types';

export interface PromoTarget {
  videoId: string;
  title?: string;
  url?: string;
}

export interface PromoClient {
  getCommentStats(
    token: string,
    commentId: string,
  ): Promise<{ likeCount: number; replyCount: number }>;
}

export function buildPromoComments(
  history: HistoryRecord[],
  targets: PromoTarget[],
): PromoCommentStats[] {
  const byVideo = new Map(targets.map((target) => [target.videoId, target]));
  const latestStats = new Map<string, { likes: number; replies: number }>();
  for (const record of history) {
    if (record.kind !== 'stats') continue;
    latestStats.set(record.commentId, { likes: record.likeCount, replies: record.replyCount });
  }

  const rows = new Map<string, PromoCommentStats>();
  for (const decision of postedDecisions(history)) {
    const commentId = decision.commentId!;
    const target = byVideo.get(decision.videoId);
    const stats = latestStats.get(commentId);
    rows.set(commentId, {
      commentId,
      videoId: decision.videoId,
      videoTitle: target?.title ?? decision.videoId,
      videoUrl: target?.url ?? `https://www.youtube.com/watch?v=${decision.videoId}`,
      text: decision.finalText ?? decision.proposedText,
      likes: stats?.likes ?? 0,
      replies: stats?.replies ?? 0,
      live: false,
    });
  }
  return [...rows.values()];
}

export async function collectPromoStats(input: {
  history: HistoryRecord[];
  targets: PromoTarget[];
  token: string | null;
  client?: PromoClient;
}): Promise<PromoStats> {
  const comments = buildPromoComments(input.history, input.targets);
  const warnings: string[] = [];
  if (!input.token) {
    return {
      comments,
      warnings: ['YouTube token unavailable: showing last known promo stats.'],
    };
  }

  const client = input.client ?? createYouTubeClient();
  const token = input.token;
  await Promise.all(
    comments.map(async (row) => {
      try {
        const stats = await client.getCommentStats(token, row.commentId);
        row.likes = stats.likeCount;
        row.replies = stats.replyCount;
        row.live = true;
      } catch (error) {
        const raw = error instanceof Error ? error.message : String(error);
        const message = raw.replaceAll(token, '[redacted]');
        warnings.push(`Promo comment ${row.commentId}: ${message}`);
      }
    }),
  );
  warnings.sort();
  return { comments, warnings };
}
