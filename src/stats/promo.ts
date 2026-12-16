import { postedDecisions, type HistoryRecord } from '../promo/history';
import type { PromoCommentStats } from './types';

export interface PromoTarget {
  videoId: string;
  title?: string;
  url?: string;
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
