import { existsSync, readFileSync } from 'node:fs';
import { instagramTokenFile, youtubeOwnTokenFile } from '../paths';
import { GRAPH_FACEBOOK_BASE } from '../stats/instagram';
import type { CommentPlatform, OpenComment } from '../stats/types';
import { replyProblem } from '../tools/comments/rules.mjs';
import { ensureToken } from '../youtube/auth';
import { createYouTubeClient, type FetchLike, type YouTubeClient } from '../youtube/client';
import { appendReplyHistory, type ReplyAction, readReplyHistory } from './history';
import { postInstagramChromeReply } from './instagram-chrome';
import { commentsPaths } from './paths';
import { REPLY_LIMIT } from './suggest';
import { postTikTokReply } from './tiktok-reply';
import { trace } from './trace';

export const MAX_REPLIES_A_DAY = 30;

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
  tiktokReply?: BrowserReply;
  tiktokCdpPort?: string;
  /** Used when the channel has no Instagram API token: its own signed-in Chrome window. */
  instagramReply?: BrowserReply;
  instagramCdpPort?: string;
  instagramAccount?: string;
  allowedLinks?: readonly string[];
}

type BrowserReply = (input: {
  comment: OpenComment;
  text: string;
  onSending: () => void;
}) => Promise<string>;

export class ReplyValidationError extends Error {
  override readonly name = 'ReplyValidationError';
}

/** The last check before a text leaves this computer. It holds for what a person typed as well. */
export function validateReplyText(
  platform: CommentPlatform,
  text: string,
  allowedLinks: readonly string[] = [],
): string {
  const problem = replyProblem(text, { max: REPLY_LIMIT[platform], allowedLinks });
  if (problem) throw new ReplyValidationError(`not sent: ${problem}`);
  return text.trim();
}

function checkHistory(root: string, comment: OpenComment, text: string, now: Date): void {
  const history = readReplyHistory(commentsPaths(root).history);
  const last = history
    .filter(
      (r) =>
        r.platform === comment.platform && r.commentId === comment.id && r.action !== 'rejected',
    )
    .at(-1);
  if (last?.action === 'sent' || last?.action === 'edited')
    throw new ReplyValidationError('not sent: this comment already has our reply');
  if (last?.action === 'sending')
    throw new ReplyValidationError(
      'not sent: the last try may have worked. Please look at the comment on the platform',
    );
  const sent = history.filter((r) => r.action === 'sent' || r.action === 'edited');
  const dayAgo = now.getTime() - 86_400_000;
  if (sent.filter((r) => Date.parse(r.ts) > dayAgo).length >= MAX_REPLIES_A_DAY)
    throw new ReplyValidationError(`not sent: ${MAX_REPLIES_A_DAY} replies in 24 hours are enough`);
  if (sent.some((r) => r.finalText?.toLowerCase() === text.toLowerCase()))
    throw new ReplyValidationError('not sent: exactly this reply was already used');
}

const hasInstagramToken = (root: string): boolean => existsSync(instagramTokenFile(root));

const underway = new Set<string>();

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
  const key = `${deps.root ?? ''}|${input.comment.platform}:${input.comment.id}`;
  if (underway.has(key)) throw new ReplyValidationError('not sent: this reply is on its way');
  underway.add(key);
  try {
    return await post(input, deps);
  } finally {
    underway.delete(key);
  }
}

async function post(input: PostReplyInput, deps: ReplyDeps): Promise<PostReplyResult> {
  const root = deps.root ?? '';
  const now = deps.now ?? (() => new Date());
  const comment = input.comment;
  const text = validateReplyText(comment.platform, input.text, deps.allowedLinks);
  checkHistory(root, comment, text, now());
  const suggestion = input.suggestion.trim();
  const action: 'sent' | 'edited' = text === suggestion ? 'sent' : 'edited';

  const record = (what: ReplyAction, replyId?: string) => {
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
      action: what,
      replyId,
    });
    trace(root, comment, { step: 'send', result: what }, now());
  };
  let sending = false;
  const onSending = () => {
    sending = true;
    record('sending');
  };

  const tokens: string[] = [];
  let replyId: string;
  try {
    if (comment.platform === 'youtube') {
      const ownChannelId = deps.ownChannelId;
      if (!ownChannelId) throw new Error('ownChannelId is required for YouTube replies');
      const token =
        deps.youtubeToken === undefined
          ? await ensureToken(youtubeOwnTokenFile(root))
          : deps.youtubeToken;
      if (!token) throw new Error('YouTube token unavailable');
      tokens.push(token);
      const client = deps.youtubeClient ?? createYouTubeClient(deps.fetchImpl);
      const channelId = await client.getCommentChannelId(token, comment.id);
      if (channelId !== ownChannelId) {
        throw new Error(
          `refusing to reply: comment ${comment.id} belongs to channel ${channelId}, not ${ownChannelId}`,
        );
      }
      onSending();
      replyId = await client.replyToComment(token, comment.id, text);
    } else if (comment.platform === 'tiktok') {
      const reply =
        deps.tiktokReply ??
        ((arg: Parameters<BrowserReply>[0]) =>
          postTikTokReply(arg, { port: deps.tiktokCdpPort, onSending: arg.onSending }));
      replyId = await reply({ comment, text, onSending });
    } else if (deps.instagramReply || (deps.instagramCdpPort && !hasInstagramToken(root))) {
      const reply =
        deps.instagramReply ??
        ((arg: Parameters<BrowserReply>[0]) =>
          postInstagramChromeReply(arg, {
            port: String(deps.instagramCdpPort),
            account: deps.instagramAccount ?? '',
            onSending: arg.onSending,
          }));
      replyId = await reply({ comment, text, onSending });
    } else {
      let token: string;
      if (deps.instagramToken === undefined) {
        const path = instagramTokenFile(root);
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
      onSending();
      replyId = await postInstagramReply(token, comment.id, text, deps.fetchImpl ?? fetch);
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const redacted = tokens.reduce(
      (value, token) => value.replaceAll(token, '[redacted]'),
      message,
    );
    // The platform said no, so nothing is out and another try is fine. After a silence nobody knows.
    if (sending && /API 4\d\d\b|publish failed(?:: HTTP 4| \(status)/.test(message))
      record('failed');
    throw new Error(redacted);
  }

  record(action, replyId);
  return { replyId, action };
}
