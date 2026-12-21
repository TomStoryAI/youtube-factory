import type { FetchLike } from '../youtube/client';
import { readTikTokPublishes } from './tiktok';
import type { CommentsPlatformStats, OpenComment } from './types';

const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const COMMENT_PAGE_SIZE = 20;
const MAX_PAGES = 50;

export interface CollectTikTokCommentsOptions {
  root?: string;
  fetchImpl?: FetchLike;
  account: string;
}

interface TikTokUser {
  unique_id?: string;
  nickname?: string;
}

interface TikTokComment {
  cid?: string;
  text?: string;
  create_time?: unknown;
  digg_count?: unknown;
  reply_id?: string;
  reply_to_reply_id?: string;
  reply_comment_total?: unknown;
  reply_comment?: TikTokComment[];
  user?: TikTokUser;
}

interface TikTokCommentListResponse {
  status_code?: number;
  status_msg?: string;
  comments?: TikTokComment[];
  has_more?: number | boolean;
  cursor?: number;
}

function toNumber(value: unknown): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function unixSecondsToIso(value: unknown): string {
  const seconds = toNumber(value);
  if (seconds === null || seconds <= 0) return '';
  return new Date(seconds * 1000).toISOString();
}

function authorOf(comment: TikTokComment): string {
  return comment.user?.unique_id || comment.user?.nickname || '';
}

function isOwn(comment: TikTokComment, ownAccount: string): boolean {
  const uniqueId = (comment.user?.unique_id ?? '').toLowerCase();
  return ownAccount !== '' && uniqueId === ownAccount.toLowerCase();
}

async function fetchCommentPage(
  fetchImpl: FetchLike,
  url: string,
  label: string,
): Promise<TikTokCommentListResponse> {
  const response = await fetchImpl(url, {
    headers: {
      'User-Agent': USER_AGENT,
      Accept: 'application/json, text/plain, */*',
      Referer: 'https://www.tiktok.com/',
    },
  });
  if (!response.ok) throw new Error(`TikTok API ${response.status} (${label})`);
  const body = (await response.json()) as TikTokCommentListResponse;
  if (body.status_code !== 0) {
    throw new Error(
      `TikTok API error ${body.status_code ?? 'unknown'} (${label})${body.status_msg ? `: ${body.status_msg}` : ''}`,
    );
  }
  return body;
}

function commentApiUrl(kind: 'list' | 'reply', params: Record<string, string>): string {
  const query = new URLSearchParams({ ...params, count: String(COMMENT_PAGE_SIZE), aid: '1988' });
  return `https://www.tiktok.com/api/comment/${kind === 'list' ? 'list' : 'list/reply'}/?${query.toString()}`;
}

async function fetchTopLevelComments(
  fetchImpl: FetchLike,
  videoId: string,
): Promise<TikTokComment[]> {
  const comments: TikTokComment[] = [];
  const seen = new Set<string>();
  let cursor = 0;
  for (let page = 0; page < MAX_PAGES; page += 1) {
    const body = await fetchCommentPage(
      fetchImpl,
      commentApiUrl('list', { aweme_id: videoId, cursor: String(cursor) }),
      `video ${videoId}`,
    );
    for (const comment of body.comments ?? []) {
      if (!comment.cid || seen.has(comment.cid)) continue;
      seen.add(comment.cid);
      comments.push(comment);
    }
    if (!body.has_more || body.cursor === undefined || body.cursor === cursor) break;
    cursor = body.cursor;
  }
  return comments;
}

async function fetchReplies(
  fetchImpl: FetchLike,
  videoId: string,
  commentId: string,
  fallback: TikTokComment[] | undefined,
): Promise<{ replies: TikTokComment[]; warning: string | null }> {
  const replies: TikTokComment[] = [];
  const seen = new Set<string>();
  let cursor = 0;
  try {
    for (let page = 0; page < MAX_PAGES; page += 1) {
      const body = await fetchCommentPage(
        fetchImpl,
        commentApiUrl('reply', {
          aweme_id: videoId,
          comment_id: commentId,
          cursor: String(cursor),
        }),
        `video ${videoId} comment ${commentId} replies`,
      );
      for (const reply of body.comments ?? []) {
        if (!reply.cid || seen.has(reply.cid)) continue;
        seen.add(reply.cid);
        replies.push(reply);
      }
      if (!body.has_more || body.cursor === undefined || body.cursor === cursor) break;
      cursor = body.cursor;
    }
    return { replies, warning: null };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const fallbackReplies = (fallback ?? []).filter(
      (reply) => typeof reply.cid === 'string' && reply.cid !== '',
    );
    return { replies: fallbackReplies, warning: message };
  }
}

function isDirectReplyToTop(reply: TikTokComment): boolean {
  const target = String(reply.reply_to_reply_id ?? '').trim();
  return target === '' || target === '0';
}

function toOpenComment(
  comment: TikTokComment,
  video: { videoId: string; caption: string; permalink: string },
  parent?: TikTokComment,
): OpenComment {
  const base: OpenComment = {
    id: comment.cid ?? '',
    platform: 'tiktok',
    author: authorOf(comment),
    text: comment.text ?? '',
    publishedAt: unixSecondsToIso(comment.create_time),
    likeCount: toNumber(comment.digg_count) ?? 0,
    videoTitle: video.caption,
    videoUrl: video.permalink,
    commentUrl: video.permalink,
    videoId: video.videoId,
  };
  if (parent) {
    base.parentId = parent.cid;
    base.parentAuthor = authorOf(parent);
    base.parentText = parent.text ?? '';
  }
  return base;
}

function warningText(warnings: string[]): string | null {
  return warnings.length > 0 ? warnings.sort().join('; ') : null;
}

export async function collectTikTokComments(
  options: CollectTikTokCommentsOptions,
): Promise<CommentsPlatformStats> {
  const fetchImpl = options.fetchImpl ?? fetch;
  const root = options.root ?? '';
  const ownAccount = options.account;

  let publishes: ReturnType<typeof readTikTokPublishes>;
  try {
    publishes = readTikTokPublishes(root);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { comments: [], warning: message };
  }

  const warnings: string[] = [];
  const comments: OpenComment[] = [];

  await Promise.all(
    publishes.map(async (record) => {
      const videoId = record.videoId;
      if (!videoId || videoId === 'unknown') return;
      const permalink =
        record.permalink ||
        `https://www.tiktok.com/@${ownAccount}/video/${record.videoId}`;
      const video = { videoId, caption: record.caption ?? '', permalink };
      try {
        const topLevel = await fetchTopLevelComments(fetchImpl, videoId);
        await Promise.all(
          topLevel.map(async (comment) => {
            if (!comment.cid) return;
            const needsReplies = (toNumber(comment.reply_comment_total) ?? 0) > 0;
            let replies: TikTokComment[] = [];
            if (needsReplies) {
              const result = await fetchReplies(
                fetchImpl,
                videoId,
                comment.cid,
                comment.reply_comment,
              );
              replies = result.replies;
              if (result.warning) warnings.push(result.warning);
            }
            const ownReplies = replies.filter((reply) => isOwn(reply, ownAccount));

            if (!isOwn(comment, ownAccount)) {
              const answered = ownReplies.some(isDirectReplyToTop);
              if (!answered) comments.push(toOpenComment(comment, video));
            }

            for (const reply of replies) {
              if (!reply.cid || isOwn(reply, ownAccount)) continue;
              const answeredByOwn = ownReplies.some(
                (own) => String(own.reply_to_reply_id ?? '') === reply.cid,
              );
              if (answeredByOwn) continue;
              comments.push(toOpenComment(reply, video, comment));
            }
          }),
        );
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        warnings.push(`TikTok video ${videoId}: ${message}`);
      }
    }),
  );

  comments.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  return { comments, warning: warningText(warnings) };
}
