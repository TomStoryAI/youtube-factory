import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tempDir } from '@youtube-factory/pipeline/testing/temp-dir';
import { expect, it } from 'vitest';
import type { OpenComment } from '../stats/types';
import type { FetchLike } from '../youtube/client';
import { appendReplyHistory, readReplyHistory } from './history';
import { commentsPaths } from './paths';
import { MAX_REPLIES_A_DAY, postCommentReply, validateReplyText } from './reply';

function tempRoot(): string {
  return tempDir('pp-reply-');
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

const tiktokComment: OpenComment = {
  ...ytComment,
  id: 'tt1',
  platform: 'tiktok',
  author: 'ys.mdr76',
  text: 'kranker shi',
  videoTitle: 'Predigt 006',
  videoUrl: 'https://www.tiktok.com/@pumperpapst/video/7721014340132064534',
  commentUrl: 'https://www.tiktok.com/@pumperpapst/video/7721014340132064534',
  videoId: '7721014340132064534',
};

it('holds every reply to the same rules, whoever wrote it', () => {
  expect(validateReplyText('youtube', '  Wheymen.  ')).toBe('Wheymen.');
  expect(() => validateReplyText('youtube', '   ')).toThrow('not sent: one line');
  expect(() => validateReplyText('youtube', 'a'.repeat(201))).toThrow('1 to 200');
  expect(() => validateReplyText('tiktok', 'a'.repeat(151))).toThrow('1 to 150');
  expect(() => validateReplyText('instagram', 'Go to evil.xyz')).toThrow('no links');
  expect(validateReplyText('youtube', 'See a.example/b', ['a.example/b'])).toBe('See a.example/b');
});

function fakeYouTube(root: string, send: () => Promise<string> = async () => 'r1') {
  let sent = 0;
  return {
    count: () => sent,
    deps: {
      root,
      youtubeToken: 'yt-token',
      ownChannelId: 'UC_OWN',
      youtubeClient: {
        getCommentChannelId: async () => 'UC_OWN',
        replyToComment: async () => {
          sent += 1;
          return send();
        },
      },
    },
  };
}
const say = (text: string, comment = ytComment) => ({ comment, text, suggestion: text });

it('a double click sends once, and an answered comment stays answered', async () => {
  const { deps, count } = fakeYouTube(tempRoot());
  const both = await Promise.allSettled([
    postCommentReply(say('Eins.'), deps),
    postCommentReply(say('Eins.'), deps),
  ]);
  expect(both.map((r) => r.status).sort()).toEqual(['fulfilled', 'rejected']);
  await expect(postCommentReply(say('Zwei.'), deps)).rejects.toThrow('already has our reply');
  expect(count()).toBe(1);
});

it('after a silence it never tries again by itself, after a clear no it may', async () => {
  const silent = fakeYouTube(tempRoot(), async () => {
    throw new Error('socket hang up');
  });
  await expect(postCommentReply(say('Eins.'), silent.deps)).rejects.toThrow('socket');
  await expect(postCommentReply(say('Eins.'), silent.deps)).rejects.toThrow('may have worked');
  expect(silent.count()).toBe(1);

  const refused = fakeYouTube(tempRoot(), async () => {
    throw new Error('YouTube API 403: no');
  });
  await expect(postCommentReply(say('Eins.'), refused.deps)).rejects.toThrow('403');
  await expect(postCommentReply(say('Eins.'), refused.deps)).rejects.toThrow('403');
  expect(refused.count()).toBe(2);
});

it('a TikTok server error may still have sent the reply, a refusal has not', async () => {
  const cases = [
    ['TikTok publish failed: HTTP 502', 'may have worked'],
    ['TikTok publish failed (status 7)', 'status 7'],
  ];
  for (const [error, second] of cases) {
    const deps = {
      root: tempRoot(),
      tiktokReply: async ({ onSending }: { onSending: () => void }) => {
        onSending();
        throw new Error(error);
      },
    };
    await expect(postCommentReply(say('Eins.', tiktokComment), deps)).rejects.toThrow(error);
    await expect(postCommentReply(say('Eins.', tiktokComment), deps)).rejects.toThrow(second);
  }
});

it('never sends the same words twice and stops at the daily limit', async () => {
  const { deps, count } = fakeYouTube(tempRoot());
  const at = (n: number) => ({ ...ytComment, id: `n${n}` });
  for (let n = 0; n < MAX_REPLIES_A_DAY; n += 1)
    appendReplyHistory(commentsPaths(deps.root).history, {
      ts: new Date().toISOString(),
      platform: 'youtube',
      commentId: `n${n}`,
      videoTitle: '',
      videoUrl: '',
      author: '',
      commentText: '',
      suggestion: '',
      finalText: `Antwort Nummer ${n}`,
      action: 'sent',
    });
  await expect(postCommentReply(say('Antwort Nummer 3', at(98)), deps)).rejects.toThrow(
    'in 24 hours',
  );
  const later = { ...deps, now: () => new Date(Date.now() + 2 * 86_400_000) };
  await expect(postCommentReply(say('antwort nummer 3', at(98)), later)).rejects.toThrow(
    'already used',
  );
  await postCommentReply(say('Etwas Neues.', at(98)), later);
  expect(count()).toBe(1);
});

it('without an Instagram token the reply goes through the Chrome window', async () => {
  const root = tempRoot();
  const seen: string[] = [];
  const result = await postCommentReply(say('Danke.', igComment), {
    root,
    instagramReply: async ({ text, onSending }) => {
      onSending();
      seen.push(text);
      return 'ig-reply';
    },
  });
  expect(result).toEqual({ replyId: 'ig-reply', action: 'sent' });
  expect(seen).toEqual(['Danke.']);
  expect(readReplyHistory(commentsPaths(root).history).map((r) => r.action)).toEqual([
    'sending',
    'sent',
  ]);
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
  expect(history.map((r) => r.action)).toEqual(['sending', 'sent']);
  const record = history[1];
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
  const record = readReplyHistory(commentsPaths(root).history)[1];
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

  const record = readReplyHistory(commentsPaths(root).history)[1];
  expect(record.platform).toBe('instagram');
  expect(record.commentId).toBe('ig1');
  expect(record.replyId).toBe('ig-reply-1');
});

it('posts a TikTok reply through the browser helper and logs it', async () => {
  const root = tempRoot();
  const calls: Array<{ id: string; author: string; text: string }> = [];
  const result = await postCommentReply(
    {
      comment: tiktokComment,
      text: 'Der Geist ist willig, das Eisen ist schwer.',
      suggestion: 'Der Geist ist willig, das Eisen ist schwer.',
    },
    {
      root,
      now: () => new Date('2026-12-20T12:00:00.000Z'),
      tiktokReply: async ({ comment, text }) => {
        calls.push({ id: comment.id, author: comment.author, text });
        return 'tt-reply-1';
      },
    },
  );

  expect(result).toEqual({ replyId: 'tt-reply-1', action: 'sent' });
  expect(calls).toEqual([
    { id: 'tt1', author: 'ys.mdr76', text: 'Der Geist ist willig, das Eisen ist schwer.' },
  ]);
  const [record] = readReplyHistory(commentsPaths(root).history);
  expect(record).toMatchObject({
    platform: 'tiktok',
    commentId: 'tt1',
    author: 'ys.mdr76',
    suggestion: 'Der Geist ist willig, das Eisen ist schwer.',
    finalText: 'Der Geist ist willig, das Eisen ist schwer.',
    action: 'sent',
    replyId: 'tt-reply-1',
  });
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

it('refuses a YouTube reply without an own token file and leaves history empty', async () => {
  const root = tempRoot();
  let replied = false;
  await expect(
    postCommentReply(
      { comment: ytComment, text: 'Wheymen.', suggestion: 'Wheymen.' },
      {
        root,
        ownChannelId: 'UC_OWN',
        youtubeClient: {
          getCommentChannelId: async () => 'UC_OWN',
          replyToComment: async () => {
            replied = true;
            return 'r1';
          },
        },
      },
    ),
  ).rejects.toThrow('YouTube token file missing');
  expect(replied).toBe(false);
  expect(readReplyHistory(commentsPaths(root).history)).toEqual([]);
});

it('uses the channel own token file for YouTube replies when no token override is given', async () => {
  const root = tempRoot();
  mkdirSync(join(root, '.secrets'), { recursive: true });
  writeFileSync(
    join(root, '.secrets', 'youtube-oauth.json'),
    JSON.stringify({
      clientId: 'cid',
      clientSecret: 'secret',
      refreshToken: 'refresh',
      accessToken: 'own-tok',
      accessTokenExpiresAt: new Date(Date.now() + 3_600_000).toISOString(),
      scope: 'https://www.googleapis.com/auth/youtube.force-ssl',
    }),
  );
  const tokens: string[] = [];
  const result = await postCommentReply(
    { comment: ytComment, text: 'Wheymen.', suggestion: 'Wheymen.' },
    {
      root,
      ownChannelId: 'UC_OWN',
      youtubeClient: {
        getCommentChannelId: async () => 'UC_OWN',
        replyToComment: async (token) => {
          tokens.push(token);
          return 'r-own';
        },
      },
    },
  );
  expect(result.replyId).toBe('r-own');
  expect(tokens).toEqual(['own-tok']);
});

it('requires ownChannelId for YouTube replies', async () => {
  await expect(
    postCommentReply(
      { comment: ytComment, text: 'Wheymen.', suggestion: 'Wheymen.' },
      {
        root: tempRoot(),
        youtubeToken: 'yt-token',
        youtubeClient: {
          getCommentChannelId: async () => 'UC_OWN',
          replyToComment: async () => 'r1',
        },
      },
    ),
  ).rejects.toThrow('ownChannelId is required for YouTube replies');
});
