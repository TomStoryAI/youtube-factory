import type { FetchLike, YouTubeClient } from '../youtube/client';
import { createYouTubeClient } from '../youtube/client';
import { GRAPH_FACEBOOK_BASE, selectAssignedInstagramAccount } from './instagram';
import { collectTikTokComments } from './tiktok-comments';
import type { CommentsPlatformStats, CommentsStats, OpenComment } from './types';

export interface CollectCommentsOptions {
  youtubeToken: string | null;
  instagramToken: string | null;
  channelId: string;
  tiktokAccount: string;
  /** Channel's Instagram handle; selects the right account when the token covers several. */
  instagramAccount?: string;
  enabled: { youtube: boolean; instagram: boolean; tiktok: boolean };
  fetchImpl?: FetchLike;
  root?: string;
  youtubeClient?: Pick<
    YouTubeClient,
    'getUploadsVideoIds' | 'getVideos' | 'listVideoComments'
  >;
  /** Injectable TikTok collector for tests. */
  tiktokCollector?: () => Promise<CommentsPlatformStats>;
}

function sortNewest(comments: OpenComment[]): OpenComment[] {
  return comments.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}

function warningText(warnings: string[]): string | null {
  return warnings.length > 0 ? warnings.sort().join('; ') : null;
}

async function collectYouTubeComments(
  options: CollectCommentsOptions,
): Promise<CommentsPlatformStats> {
  if (!options.enabled.youtube) return { comments: [], warning: null };
  const token = options.youtubeToken?.trim() ?? '';
  if (!token) {
    return { comments: [], warning: 'YouTube token unavailable: comments not checked.' };
  }
  const tokenRedact = (message: string): string => message.replaceAll(token, '[redacted]');
  try {
    const fetchImpl = options.fetchImpl ?? fetch;
    const client = options.youtubeClient ?? createYouTubeClient(fetchImpl);
    const channelId = options.channelId;
    const videoIds = await client.getUploadsVideoIds(token, channelId);
    const videos = await client.getVideos(token, videoIds);
    const warnings: string[] = [];
    const comments: OpenComment[] = [];

    await Promise.all(
      videos.map(async (video) => {
        try {
          const result = await client.listVideoComments(token, video.videoId);
          if (result.disabled) return;
          for (const thread of result.threads) {
            if (thread.authorChannelId === channelId) continue;
            if (thread.replies.some((reply) => reply.authorChannelId === channelId)) continue;
            comments.push({
              id: thread.commentId,
              platform: 'youtube',
              author: thread.author,
              text: thread.text,
              publishedAt: thread.publishedAt,
              likeCount: thread.likeCount,
              videoTitle: video.title || thread.videoId,
              videoUrl: `https://www.youtube.com/watch?v=${video.videoId}`,
              commentUrl: `https://www.youtube.com/watch?v=${video.videoId}&lc=${thread.commentId}`,
            });
          }
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          warnings.push(`YouTube video ${video.videoId}: ${tokenRedact(message)}`);
        }
      }),
    );

    return { comments: sortNewest(comments), warning: warningText(warnings) };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { comments: [], warning: tokenRedact(message) };
  }
}

interface InstagramReply {
  id?: string;
  username?: string;
  text?: string;
  timestamp?: string;
}

interface InstagramMedia {
  id: string;
  permalink?: string;
  caption?: string;
  timestamp?: string;
  comments_count?: number;
}

async function collectInstagramComments(
  options: CollectCommentsOptions,
): Promise<CommentsPlatformStats> {
  if (!options.enabled.instagram) return { comments: [], warning: null };
  const token = options.instagramToken?.trim() ?? '';
  if (!token) {
    return { comments: [], warning: 'Instagram token unavailable: comments not checked.' };
  }
  const fetchImpl = options.fetchImpl ?? fetch;
  const tokenRedact = (message: string): string => message.replaceAll(token, '[redacted]');
  const get = async (path: string, query: string): Promise<unknown> => {
    const response = await fetchImpl(`${GRAPH_FACEBOOK_BASE}${path}?${query}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) {
      let message = 'request failed';
      try {
        const body = (await response.json()) as { error?: { message?: string } };
        message = body.error?.message ?? message;
      } catch {
        // non-JSON body
      }
      throw new Error(`Instagram API ${response.status}: ${tokenRedact(message)}`);
    }
    return response.json();
  };

  try {
    const assigned = (await get('/me/assigned_instagram_accounts', 'fields=id,username')) as {
      data?: Array<{ id?: string; username?: string }>;
    };
    const account = selectAssignedInstagramAccount(assigned.data, options.instagramAccount);
    if (!account?.id) {
      const wanted = (options.instagramAccount ?? '').trim().replace(/^@/, '');
      if (wanted) {
        const names = (assigned.data ?? [])
          .map((item) => item.username)
          .filter((name): name is string => Boolean(name))
          .map((name) => `@${name}`)
          .join(', ');
        throw new Error(
          `Instagram API: @${wanted} is not assigned to the token (assigned: ${names || 'none'})`,
        );
      }
      throw new Error('Instagram API: no Instagram account assigned to the token');
    }
    const ownUsername = account.username ?? '';
    const mediaBody = (await get(
      `/${account.id}/media`,
      'fields=id,permalink,caption,timestamp,comments_count&limit=50',
    )) as { data?: InstagramMedia[] };

    const warnings: string[] = [];
    const comments: OpenComment[] = [];
    await Promise.all(
      (mediaBody.data ?? [])
        .filter((media) => Number(media.comments_count ?? 0) > 0)
        .map(async (media) => {
          try {
            const commentsBody = (await get(
              `/${media.id}/comments`,
              'fields=id,text,username,timestamp,like_count&limit=50',
            )) as {
              data?: Array<{
                id: string;
                text?: string;
                username?: string;
                timestamp?: string;
                like_count?: number;
              }>;
            };
            await Promise.all(
              (commentsBody.data ?? []).map(async (comment) => {
                if (comment.username && comment.username === ownUsername) return;
                let replies: InstagramReply[] = [];
                try {
                  const repliesBody = (await get(
                    `/${comment.id}/replies`,
                    'fields=id,username,text,timestamp&limit=50',
                  )) as { data?: InstagramReply[] };
                  replies = repliesBody.data ?? [];
                } catch (error) {
                  const message = error instanceof Error ? error.message : String(error);
                  warnings.push(
                    `Instagram comment ${comment.id} replies: ${tokenRedact(message)}`,
                  );
                }
                if (ownUsername && replies.some((reply) => reply.username === ownUsername)) return;
                comments.push({
                  id: comment.id,
                  platform: 'instagram',
                  author: comment.username ?? '',
                  text: comment.text ?? '',
                  publishedAt: comment.timestamp ?? '',
                  likeCount: Number(comment.like_count ?? 0),
                  videoTitle: media.caption ?? media.id,
                  videoUrl: media.permalink ?? '',
                  commentUrl: media.permalink ?? '',
                });
              }),
            );
          } catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            warnings.push(`Instagram media ${media.id}: ${tokenRedact(message)}`);
          }
        }),
    );

    return { comments: sortNewest(comments), warning: warningText(warnings) };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { comments: [], warning: tokenRedact(message) };
  }
}

export async function collectComments(options: CollectCommentsOptions): Promise<CommentsStats> {
  const tiktokTask: Promise<CommentsPlatformStats> = !options.enabled.tiktok
    ? Promise.resolve({ comments: [], warning: null })
    : options.tiktokCollector
      ? options.tiktokCollector()
      : collectTikTokComments({
          root: options.root ?? '',
          account: options.tiktokAccount,
          fetchImpl: options.fetchImpl,
        });
  const [youtube, instagram, tiktok] = await Promise.all([
    collectYouTubeComments(options),
    collectInstagramComments(options),
    tiktokTask.catch((error: unknown): CommentsPlatformStats => ({
      comments: [],
      warning: error instanceof Error ? error.message : String(error),
    })),
  ]);
  return { youtube, instagram, tiktok };
}
