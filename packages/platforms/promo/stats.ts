import type { YouTubeClient } from '../youtube/client';
import { type HistoryRecord, postedDecisions, type StatsRecord } from './history';

export async function collectStats(
  history: HistoryRecord[],
  client: Pick<YouTubeClient, 'getCommentStats'>,
  token: string,
  now: Date,
): Promise<StatsRecord[]> {
  const seen = new Set<string>();
  const commentIds: string[] = [];
  for (const decision of postedDecisions(history)) {
    const commentId = decision.commentId!;
    if (seen.has(commentId)) continue;
    seen.add(commentId);
    commentIds.push(commentId);
  }
  const records: StatsRecord[] = [];
  for (const commentId of commentIds) {
    const stats = await client.getCommentStats(token, commentId);
    records.push({
      kind: 'stats',
      at: now.toISOString(),
      commentId,
      likeCount: stats.likeCount,
      replyCount: stats.replyCount,
    });
  }
  return records;
}
