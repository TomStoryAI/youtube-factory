import { describe, expect, it } from 'vitest';
import { createYouTubeClient, type FetchLike } from './youtube';

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status });
}

describe('createYouTubeClient', () => {
  it('searches videos with German short parameters and the bearer token', async () => {
    const calls: Array<{ url: string; init?: RequestInit }> = [];
    const fetchImpl: FetchLike = async (url, init) => {
      calls.push({ url, init });
      return json({ items: [{ id: { videoId: 'abc12345678' } }, { id: { channelId: 'x' } }] });
    };
    const client = createYouTubeClient(fetchImpl);
    const ids = await client.searchVideoIds('tok', {
      query: 'gym humor',
      publishedAfter: '2026-12-01T00:00:00Z',
      maxResults: 25,
    });
    expect(ids).toEqual(['abc12345678']);
    const url = calls[0].url;
    expect(url).toContain('youtube/v3/search?');
    expect(url).toContain('q=gym+humor');
    expect(url).toContain('videoDuration=short');
    expect(url).toContain('relevanceLanguage=de');
    expect(url).toContain('regionCode=DE');
    expect(url).toContain('publishedAfter=2026-12-01T00%3A00%3A00Z');
    expect((calls[0].init?.headers as Record<string, string>).Authorization).toBe('Bearer tok');
  });

  it('fetches video details in chunks of 50', async () => {
    const ids = Array.from({ length: 51 }, (_, i) => `id${String(i).padStart(9, '0')}`);
    const calls: string[] = [];
    const fetchImpl: FetchLike = async (url) => {
      calls.push(url);
      const requested = new URL(url).searchParams.get('id')!.split(',');
      return json({
        items: requested.map((id) => ({
          id,
          snippet: {
            title: `Titel ${id}`,
            description: 'Beschreibung',
            channelId: 'chan-1',
            channelTitle: 'Kanal',
            publishedAt: '2026-12-10T10:00:00Z',
          },
          statistics: { viewCount: '1500', commentCount: '7' },
        })),
      });
    };
    const client = createYouTubeClient(fetchImpl);
    const videos = await client.getVideos('tok', ids);
    expect(calls).toHaveLength(2);
    expect(new URL(calls[0]).searchParams.get('id')!.split(',')).toHaveLength(50);
    expect(new URL(calls[1]).searchParams.get('id')!.split(',')).toHaveLength(1);
    expect(videos).toHaveLength(51);
    expect(videos[0]).toEqual({
      videoId: ids[0],
      title: `Titel ${ids[0]}`,
      description: 'Beschreibung',
      channelId: 'chan-1',
      channelTitle: 'Kanal',
      publishedAt: '2026-12-10T10:00:00Z',
      viewCount: 1500,
      commentCount: 7,
    });
  });

  it('posts a top-level comment with the exact body and returns the id', async () => {
    let seen: { url: string; init?: RequestInit } | null = null;
    const fetchImpl: FetchLike = async (url, init) => {
      seen = { url, init };
      return json({ id: 'cmt-1' });
    };
    const client = createYouTubeClient(fetchImpl);
    const id = await client.insertComment('tok', 'abc12345678', 'Wheymen.');
    expect(id).toBe('cmt-1');
    expect(seen!.url).toContain('youtube/v3/commentThreads?part=snippet');
    expect(seen!.init?.method).toBe('POST');
    expect(JSON.parse(String(seen!.init?.body))).toEqual({
      snippet: { videoId: 'abc12345678', topLevelComment: { snippet: { textOriginal: 'Wheymen.' } } },
    });
  });

  it('maps top comments', async () => {
    const fetchImpl: FetchLike = async () =>
      json({
        items: [
          {
            snippet: {
              topLevelComment: {
                snippet: { authorDisplayName: 'Bro', textDisplay: 'Iss Rind.', likeCount: 4 },
              },
            },
          },
        ],
      });
    const client = createYouTubeClient(fetchImpl);
    const result = await client.getTopComments('tok', 'abc12345678');
    expect(result).toEqual({
      disabled: false,
      comments: [{ author: 'Bro', text: 'Iss Rind.', likeCount: 4 }],
    });
  });

  it('reports disabled comments as a flag instead of throwing', async () => {
    const fetchImpl: FetchLike = async () =>
      json({ error: { code: 403, message: 'disabled', errors: [{ reason: 'commentsDisabled' }] } }, 403);
    const client = createYouTubeClient(fetchImpl);
    expect(await client.getTopComments('tok', 'abc12345678')).toEqual({ disabled: true, comments: [] });
  });

  it('fetches likes and reply counts for a posted comment', async () => {
    const urls: string[] = [];
    const fetchImpl: FetchLike = async (url) => {
      urls.push(url);
      if (url.includes('parentId=cmt-1')) return json({ pageInfo: { totalResults: 2 }, items: [] });
      return json({ items: [{ snippet: { likeCount: 5 } }] });
    };
    const client = createYouTubeClient(fetchImpl);
    const stats = await client.getCommentStats('tok', 'cmt-1');
    expect(stats).toEqual({ likeCount: 5, replyCount: 2 });
    expect(urls[0]).toContain('comments?part=snippet&id=cmt-1');
    expect(urls[1]).toContain('parentId=cmt-1');
  });

  it('throws with status and API message on API errors', async () => {
    const fetchImpl: FetchLike = async () => json({ error: { message: 'bad request' } }, 400);
    const client = createYouTubeClient(fetchImpl);
    await expect(client.getVideos('tok', ['abc12345678'])).rejects.toThrow('YouTube API 400: bad request');
  });
});
