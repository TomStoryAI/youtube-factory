import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tempDir } from '@youtube-factory/pipeline/testing/temp-dir';
import { expect, it } from 'vitest';
import type { FetchLike } from '../youtube/client';
import { collectTikTokComments } from './tiktok-comments';
import { embedResponse } from './tiktok-embed-fixture';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status });
}

function tiktokRoot(options: { history?: unknown[]; account?: string } = {}): string {
  const root = tempDir('pp-tt-comments-');
  mkdirSync(join(root, 'content', 'tiktok'), { recursive: true });
  if (options.history) {
    writeFileSync(
      join(root, 'content', 'tiktok', 'history.jsonl'),
      `${options.history.map((line) => JSON.stringify(line)).join('\n')}\n`,
    );
  }
  if (options.account) {
    writeFileSync(
      join(root, 'content', 'tiktok', 'config.json'),
      JSON.stringify({ account: options.account }),
    );
  }
  return root;
}

const publish = (videoId: string, caption: string) => ({
  kind: 'publish',
  at: '2026-12-19T13:59:19.810Z',
  episodeId: '006',
  videoId,
  permalink: `https://www.tiktok.com/@pumperpapst/video/${videoId}`,
  caption,
});

it('lists open TikTok comments and replies, skipping own and already answered ones', async () => {
  const root = tiktokRoot({
    history: [publish('vid1', 'Gain und Able')],
    account: 'pumperpapst',
  });
  const requested: string[] = [];
  const fetchImpl: FetchLike = async (input) => {
    const url = new URL(input);
    requested.push(url.toString());
    if (url.pathname === '/api/comment/list/') {
      expect(url.searchParams.get('aweme_id')).toBe('vid1');
      expect(url.searchParams.get('aid')).toBe('1988');
      return jsonResponse({
        status_code: 0,
        has_more: 0,
        cursor: 20,
        comments: [
          {
            cid: 'c1',
            text: 'Offen oben',
            create_time: 1797694402,
            digg_count: 1,
            reply_comment_total: 1,
            user: { unique_id: 'fan1', nickname: 'Fan Eins' },
            reply_comment: [],
          },
          {
            cid: 'c2',
            text: 'Schon beantwortet',
            create_time: 1797694000,
            digg_count: 0,
            reply_comment_total: 3,
            user: { unique_id: 'fan3', nickname: 'Fan Drei' },
          },
          {
            cid: 'c3',
            text: 'Eigener Kommentar',
            create_time: 1797693000,
            digg_count: 0,
            reply_comment_total: 0,
            user: { unique_id: 'PumperPapst', nickname: 'Pumper Papst' },
          },
          {
            cid: 'c4',
            text: 'Offen ohne Antworten',
            create_time: 1797695000,
            digg_count: '3',
            reply_comment_total: 0,
            user: { unique_id: 'fan5', nickname: 'Fan Fünf' },
          },
        ],
      });
    }
    if (url.pathname === '/api/comment/list/reply/') {
      const commentId = url.searchParams.get('comment_id');
      if (commentId === 'c1') {
        return jsonResponse({
          status_code: 0,
          has_more: 0,
          cursor: 20,
          comments: [
            {
              cid: 'r1',
              text: 'Antwort auf offen',
              create_time: 1797696000,
              digg_count: 2,
              reply_id: 'c1',
              reply_to_reply_id: '0',
              user: { unique_id: 'fan2', nickname: 'Fan Zwei' },
            },
          ],
        });
      }
      if (commentId === 'c2') {
        return jsonResponse({
          status_code: 0,
          has_more: 0,
          cursor: 20,
          comments: [
            {
              cid: 'r2',
              text: 'Wheymen',
              create_time: 1797696100,
              digg_count: 0,
              reply_id: 'c2',
              reply_to_reply_id: '0',
              user: { unique_id: 'pumperpapst', nickname: 'Pumper Papst' },
            },
            {
              cid: 'r3',
              text: 'Offene Antwort',
              create_time: 1797696200,
              digg_count: 0,
              reply_id: 'c2',
              reply_to_reply_id: '0',
              user: { unique_id: 'fan4', nickname: 'Fan Vier' },
            },
            {
              cid: 'r4',
              text: 'Antwort auf Antwort',
              create_time: 1797696300,
              digg_count: 0,
              reply_id: 'c2',
              reply_to_reply_id: 'r3',
              user: { unique_id: 'pumperpapst', nickname: 'Pumper Papst' },
            },
          ],
        });
      }
    }
    if (url.pathname === '/embed/@pumperpapst') return embedResponse('pumperpapst', []);
    throw new Error(`unexpected ${url}`);
  };

  const stats = await collectTikTokComments({ root, account: 'pumperpapst', fetchImpl });

  expect(stats.warning).toBeNull();
  expect(stats.comments.map((c) => c.id)).toEqual(['r1', 'c4', 'c1']);
  expect(stats.comments[2]).toEqual({
    id: 'c1',
    platform: 'tiktok',
    author: 'fan1',
    text: 'Offen oben',
    publishedAt: '2026-12-19T15:33:22.000Z',
    likeCount: 1,
    videoTitle: 'Gain und Able',
    videoUrl: 'https://www.tiktok.com/@pumperpapst/video/vid1',
    commentUrl: 'https://www.tiktok.com/@pumperpapst/video/vid1',
    videoId: 'vid1',
  });
  expect(stats.comments[0]).toMatchObject({
    id: 'r1',
    platform: 'tiktok',
    author: 'fan2',
    text: 'Antwort auf offen',
    likeCount: 2,
    videoId: 'vid1',
    parentId: 'c1',
    parentAuthor: 'fan1',
    parentText: 'Offen oben',
  });
  expect(stats.comments.some((c) => c.id === 'c2')).toBe(false);
  expect(stats.comments.some((c) => c.id === 'c3')).toBe(false);
  expect(stats.comments.some((c) => c.id === 'r2')).toBe(false);
  expect(stats.comments.some((c) => c.id === 'r3')).toBe(false);
  expect(stats.comments.some((c) => c.id === 'r4')).toBe(false);
  expect(requested.some((u) => u.includes('comment_id=c1'))).toBe(true);
  expect(requested.some((u) => u.includes('comment_id=c4'))).toBe(false);
});

it('paginates comments and replies, falls back to inline replies and reports per-video errors', async () => {
  const root = tiktokRoot({
    history: [publish('vidA', 'Video A'), publish('vidB', 'Video B')],
  });
  const fetchImpl: FetchLike = async (input) => {
    const url = new URL(input);
    if (url.pathname === '/api/comment/list/' && url.searchParams.get('aweme_id') === 'vidA') {
      const cursor = url.searchParams.get('cursor');
      if (cursor === '0') {
        return jsonResponse({
          status_code: 0,
          has_more: 1,
          cursor: 20,
          comments: [
            {
              cid: 'a1',
              text: 'Erste Seite',
              create_time: 1797600000,
              reply_comment_total: 1,
              reply_comment: [
                {
                  cid: 'ar1',
                  text: 'Inline Antwort',
                  create_time: 1797600100,
                  reply_to_reply_id: '0',
                  user: { unique_id: 'viewer1' },
                },
              ],
              user: { unique_id: 'viewer1' },
            },
          ],
        });
      }
      return jsonResponse({
        status_code: 0,
        has_more: 0,
        cursor: 40,
        comments: [
          {
            cid: 'a2',
            text: 'Zweite Seite',
            create_time: 1797600200,
            reply_comment_total: 0,
            user: { unique_id: 'viewer2' },
          },
        ],
      });
    }
    if (url.pathname === '/api/comment/list/reply/') {
      return jsonResponse({ error: 'boom' }, 500);
    }
    if (url.pathname === '/api/comment/list/' && url.searchParams.get('aweme_id') === 'vidB') {
      return jsonResponse({ status_code: 5, status_msg: 'rate limited' });
    }
    if (url.pathname === '/embed/@pumperpapst') return embedResponse('pumperpapst', []);
    throw new Error(`unexpected ${url}`);
  };

  const stats = await collectTikTokComments({ root, account: 'pumperpapst', fetchImpl });

  expect(stats.comments.map((c) => c.id).sort()).toEqual(['a1', 'a2', 'ar1']);
  expect(stats.comments.find((c) => c.id === 'ar1')).toMatchObject({
    parentId: 'a1',
    parentAuthor: 'viewer1',
    parentText: 'Erste Seite',
  });
  expect(stats.warning).toContain('TikTok API 500');
  expect(stats.warning).toContain('TikTok video vidB');
  expect(stats.warning).toContain('rate limited');
});

it('returns an empty list without warnings when no TikTok videos were published', async () => {
  const root = tiktokRoot();
  const fetchImpl: FetchLike = async () => embedResponse('pumperpapst', []);
  const stats = await collectTikTokComments({ root, account: 'pumperpapst', fetchImpl });
  expect(stats).toEqual({ comments: [], warning: null });
});

it('reports malformed TikTok history without throwing', async () => {
  const root = tempDir('pp-tt-comments-bad-');
  mkdirSync(join(root, 'content', 'tiktok'), { recursive: true });
  writeFileSync(join(root, 'content', 'tiktok', 'history.jsonl'), '{bad json\n');
  const stats = await collectTikTokComments({
    root,
    account: 'pumperpapst',
    fetchImpl: async () => jsonResponse({}),
  });
  expect(stats.comments).toEqual([]);
  expect(stats.warning).toContain('TikTok history line 1');
});

it('checks comments of public videos that are missing from the local history', async () => {
  const fetchImpl: FetchLike = async (input) => {
    const url = new URL(input);
    if (url.pathname === '/embed/@pumperpapst') {
      return embedResponse('pumperpapst', [{ id: 'vidX', desc: 'Geplant' }]);
    }
    expect(url.searchParams.get('aweme_id')).toBe('vidX');
    return jsonResponse({
      status_code: 0,
      comments: [{ cid: 'c1', text: 'Hi', create_time: 1797432000, user: { unique_id: 'fan' } }],
      has_more: 0,
    });
  };
  const stats = await collectTikTokComments({
    root: tiktokRoot(),
    account: 'pumperpapst',
    fetchImpl,
  });
  expect(stats.warning).toBeNull();
  expect(stats.comments).toMatchObject([{ id: 'c1', videoId: 'vidX', videoTitle: 'Geplant' }]);
});
