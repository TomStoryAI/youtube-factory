import { readFileSync } from 'node:fs';
import { instagramPaths } from '../instagram/paths';
import { ensureToken } from '../promo/auth';
import { loadConfig } from '../promo/config';
import { promoPaths } from '../promo/paths';
import { createYouTubeClient, type FetchLike, type YouTubeClient } from '../promo/youtube';
import { GRAPH_FACEBOOK_BASE } from '../stats/instagram';
import type { OpenComment } from '../stats/types';
import { appendReplyHistory } from './history';
import { commentsPaths } from './paths';

export const YOUTUBE_REPLY_MAX = 10_000;
export const INSTAGRAM_REPLY_MAX = 2_200;

export interface PostReplyInput {
  comment: OpenComment;
  text: string;
  suggestion: string;
}

export interface PostReplyResult {
  replyId: string;
  action: 'sent' | 'edited';
}

export interface ReplyDeps {
  root?: string;
  now?: () => Date;
  youtubeToken?: string | null;
  instagramToken?: string | null;
  ownChannelId?: string;
  youtubeClient?: Pick<YouTubeClient, 'getCommentChannelId' | 'replyToComment'>;
  fetchImpl?: FetchLike;
}

export function validateReplyText(platform: 'youtube' | 'instagram', text: string): string {
  const trimmed = text.trim();
  if (!trimmed) throw new Error('reply text is empty');
  const max = platform === 'youtube' ? YOUTUBE_REPLY_MAX : INSTAGRAM_REPLY_MAX;
  if (trimmed.length > max) {
    throw new Error(`reply text is ${trimmed.length} chars (${platform} max ${max})`);
  }
  return trimmed;
}

async function postInstagramReply(
  token: string,
  commentId: string,
  text: string,
  fetchImpl: FetchLike,
): Promise<string> {
  const response = await fetchImpl(
    `${GRAPH_FACEBOOK_BASE}/${encodeURIComponent(commentId)}/replies`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({ message: text }),
    },
  );
  if (!response.ok) {
    let message = 'request failed';
    try {
      const body = (await response.json()) as { error?: { message?: string } };
      message = body.error?.message ?? message;
    } catch {
      // non-JSON body
    }
    throw new Error(`Instagram API ${response.status}: ${message}`);
  }
  const body = (await response.json()) as { id?: string };
  if (!body.id) throw new Error('Instagram API: reply returned no id');
  return body.id;
}

export async function postCommentReply(
  input: PostReplyInput,
  deps: ReplyDeps = {},
): Promise<PostReplyResult> {
  const root = deps.root ?? '';
  const now = deps.now ?? (() => new Date());
  const comment = input.comment;
  const text = validateReplyText(comment.platform, input.text);
  const suggestion = input.suggestion.trim();
  const action: 'sent' | 'edited' = text === suggestion ? 'sent' : 'edited';

  const tokens: string[] = [];
  let replyId: string;
  try {
    if (comment.platform === 'youtube') {
      const token =
        deps.youtubeToken === undefined
          ? await ensureToken(promoPaths(root).tokenFile)
          : deps.youtubeToken;
      if (!token) throw new Error('YouTube token unavailable');
      tokens.push(token);
      const ownChannelId =
        deps.ownChannelId ?? loadConfig(promoPaths(root).config).ownChannelId;
      const client = deps.youtubeClient ?? createYouTubeClient(deps.fetchImpl);
      const channelId = await client.getCommentChannelId(token, comment.id);
      if (channelId !== ownChannelId) {
        throw new Error(
          `refusing to reply: comment ${comment.id} belongs to channel ${channelId}, not ${ownChannelId}`,
        );
      }
      replyId = await client.replyToComment(token, comment.id, text);
    } else {
      let token: string;
      if (deps.instagramToken === undefined) {
        const path = instagramPaths(root).unifiedTokenFile;
        let raw = '';
        try {
          raw = readFileSync(path, 'utf8');
        } catch {
          raw = '';
        }
        token = raw.trim();
        if (!token) throw new Error(`Instagram token missing at ${path}`);
      } else {
        token = (deps.instagramToken ?? '').trim();
        if (!token) throw new Error('Instagram token unavailable');
      }
      tokens.push(token);
      replyId = await postInstagramReply(token, comment.id, text, deps.fetchImpl ?? fetch);
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const redacted = tokens.reduce(
      (value, token) => value.replaceAll(token, '[redacted]'),
      message,
    );
    throw new Error(redacted);
  }

  appendReplyHistory(commentsPaths(root).history, {
    ts: now().toISOString(),
    platform: comment.platform,
    commentId: comment.id,
    videoTitle: comment.videoTitle,
    videoUrl: comment.videoUrl,
    author: comment.author,
    commentText: comment.text,
    suggestion,
    finalText: text,
    action,
    replyId,
  });
  return { replyId, action };
}
