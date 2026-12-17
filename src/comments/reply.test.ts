import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import type { FetchLike } from '../promo/youtube';
import type { OpenComment } from '../stats/types';
import { commentsPaths } from './paths';
import { readReplyHistory } from './history';
import {
  INSTAGRAM_REPLY_MAX,
  YOUTUBE_REPLY_MAX,
  postCommentReply,
  validateReplyText,
} from './reply';

function tempRoot(): string {
  return mkdtempSync(join(tmpdir(), 'pp-reply-'));
}

const ytComment: OpenComment = {
  id: 'c1',
  platform: 'youtube',
  author: 'Fan Eins',
  text: 'Spargel ist gesund!',
  publishedAt: '2026-12-16T10:00:00.000Z',
  likeCount: 2,
  videoTitle: 'Predigt 001',
  videoUrl: 'https://www.youtube.com/watch?v=vidA',
  commentUrl: 'https://www.youtube.com/watch?v=vidA&lc=c1',
};

const igComment: OpenComment = {
  ...ytComment,
  id: 'ig1',
  platform: 'instagram',
  commentUrl: 'https://www.instagram.com/reel/abc/',
};

it('validates reply text per platform', () => {
  expect(validateReplyText('youtube', '  Wheymen.  ')).toBe('Wheymen.');
  expect(() => validateReplyText('youtube', '   ')).toThrow('reply text is empty');
  expect(() => validateReplyText('instagram', 'a'.repeat(INSTAGRAM_REPLY_MAX + 1))).toThrow(
    'reply text is 2201 chars (instagram max 2200)',
  );
  expect(() => validateReplyText('youtube', 'a'.repeat(YOUTUBE_REPLY_MAX + 1))).toThrow(
    'reply text is 10001 chars (youtube max 10000)',
  );
});

it('refuses to reply on YouTube when the comment belongs to another channel', async () => {
  let replied = false;
  const deps = {
    root: tempRoot(),
    youtubeToken: 'yt-token',
    ownChannelId: 'UC_OWN',
    youtubeClient: {
      getCommentChannelId: async () => 'UC_OTHER',
      replyToComment: async () => {
        replied = true;
        return 'r1';
      },
    },
  };

  await expect(
    postCommentReply({ comment: ytComment, text: 'Wheymen.', suggestion: 'Wheymen.' }, deps),
  ).rejects.toThrow('refusing to reply: comment c1 belongs to channel UC_OTHER, not UC_OWN');
  expect(replied).toBe(false);
  expect(readReplyHistory(commentsPaths(deps.root).history)).toEqual([]);
});

it('posts a YouTube reply and records an unchanged suggestion as sent', async () => {
  const root = tempRoot();
  const calls: Array<[string, string, string]> = [];
  const result = await postCommentReply(
    { comment: ytComment, text: '  Wheymen.  ', suggestion: 'Wheymen.' },
    {
      root,
      now: () => new Date('2026-12-17T10:00:00.000Z'),
      youtubeToken: 'yt-token',
      ownChannelId: 'UC_OWN',
      youtubeClient: {
        getCommentChannelId: async () => 'UC_OWN',
        replyToComment: async (token, parentId, text) => {
          calls.push([token, parentId, text]);
          return 'reply-1';
        },
      },
    },
  );

  expect(result).toEqual({ replyId: 'reply-1', action: 'sent' });
  expect(calls).toEqual([['yt-token', 'c1', 'Wheymen.']]);
  const history = readReplyHistory(commentsPaths(root).history);
  expect(history).toHaveLength(1);
  const [record] = history;
  expect(record).toMatchObject({
    ts: '2026-12-17T10:00:00.000Z',
    platform: 'youtube',
    commentId: 'c1',
    videoTitle: 'Predigt 001',
    videoUrl: 'https://www.youtube.com/watch?v=vidA',
    author: 'Fan Eins',
    commentText: 'Spargel ist gesund!',
    suggestion: 'Wheymen.',
    finalText: 'Wheymen.',
    action: 'sent',
    replyId: 'reply-1',
  });
});

it('records an edited suggestion when the final text differs', async () => {
  const root = tempRoot();
  const result = await postCommentReply(
    { comment: ytComment, text: 'Wheymen. Iss Rind.', suggestion: 'Wheymen.' },
    {
      root,
      youtubeToken: 'yt-token',
      ownChannelId: 'UC_OWN',
      youtubeClient: {
        getCommentChannelId: async () => 'UC_OWN',
        replyToComment: async () => 'reply-2',
      },
    },
  );

  expect(result.action).toBe('edited');
  const [record] = readReplyHistory(commentsPaths(root).history);
  expect(record.suggestion).toBe('Wheymen.');
  expect(record.finalText).toBe('Wheymen. Iss Rind.');
  expect(record.action).toBe('edited');
});

it('posts an Instagram reply through the Graph API and logs it', async () => {
  const root = tempRoot();
  const requests: Array<{ url: string; init?: RequestInit }> = [];
  const fetchImpl: FetchLike = async (url, init) => {
    requests.push({ url, init });
    return new Response(JSON.stringify({ id: 'ig-reply-1' }), { status: 200 });
  };

  const result = await postCommentReply(
    { comment: igComment, text: 'Iss Rind. Viel Rind.', suggestion: 'Iss Rind. Viel Rind.' },
    {
      root,
      instagramToken: 'ig-token',
      fetchImpl,
    },
  );

  expect(result).toEqual({ replyId: 'ig-reply-1', action: 'sent' });
  expect(requests).toHaveLength(1);
  expect(requests[0].url).toBe('https://graph.facebook.com/v27.0/ig1/replies');
  expect(requests[0].init?.method).toBe('POST');
  const headers = requests[0].init?.headers as Record<string, string>;
  expect(headers.Authorization).toBe('Bearer ig-token');
  expect(headers['Content-Type']).toBe('application/x-www-form-urlencoded');
  const body = requests[0].init?.body as URLSearchParams;
  expect(body.get('message')).toBe('Iss Rind. Viel Rind.');

  const [record] = readReplyHistory(commentsPaths(root).history);
  expect(record.platform).toBe('instagram');
  expect(record.commentId).toBe('ig1');
  expect(record.replyId).toBe('ig-reply-1');
});

it('redacts the Instagram token from API errors', async () => {
  const fetchImpl: FetchLike = async () =>
    new Response(
      JSON.stringify({ error: { message: 'Invalid OAuth access token ig-secret-token' } }),
      { status: 400 },
    );

  let message = '';
  try {
    await postCommentReply(
      { comment: igComment, text: 'Wheymen.', suggestion: 'Wheymen.' },
      { root: tempRoot(), instagramToken: 'ig-secret-token', fetchImpl },
    );
  } catch (error) {
    message = error instanceof Error ? error.message : String(error);
  }
  expect(message.startsWith('Instagram API 400:')).toBe(true);
  expect(message).toContain('[redacted]');
  expect(message).not.toContain('ig-secret-token');
});
