import { describe, expect, it } from 'vitest';
import type { FetchLike } from './config';
import { createInstagramClient } from './api';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status });
}

interface SeenRequest {
  url: string;
  method: string;
  authorization: string | null;
  contentType: string | null;
  body: string;
}

function recordingFetch(
  responder: (request: SeenRequest) => Response,
): { fetchImpl: FetchLike; requests: SeenRequest[] } {
  const requests: SeenRequest[] = [];
  const fetchImpl: FetchLike = async (url, init) => {
    const headers = new Headers(init?.headers);
    const request: SeenRequest = {
      url,
      method: init?.method ?? 'GET',
      authorization: headers.get('Authorization'),
      contentType: headers.get('Content-Type'),
      body: typeof init?.body === 'string' ? init.body : '',
    };
    requests.push(request);
    return responder(request);
  };
  return { fetchImpl, requests };
}

describe('createReelContainer', () => {
  it('posts the Reel container parameters with the AI label', async () => {
    const { fetchImpl, requests } = recordingFetch(() => jsonResponse({ id: 'CONTAINER1' }));
    const client = createInstagramClient(fetchImpl);

    const containerId = await client.createReelContainer({
      igUserId: 'IG123',
      accessToken: 'tok',
      videoUrl: 'https://abc.trycloudflare.com/v/token/final.mp4',
      caption: 'Gott sprach: Noah.',
    });

    expect(containerId).toBe('CONTAINER1');
    expect(requests).toHaveLength(1);
    const request = requests[0];
    expect(request.method).toBe('POST');
    expect(request.url).toBe('https://graph.instagram.com/v25.0/IG123/media');
    expect(request.authorization).toBe('Bearer tok');
    expect(request.contentType).toBe('application/x-www-form-urlencoded');
    const body = new URLSearchParams(request.body);
    expect(body.get('media_type')).toBe('REELS');
    expect(body.get('is_ai_generated')).toBe('true');
    expect(body.get('video_url')).toBe('https://abc.trycloudflare.com/v/token/final.mp4');
    expect(body.get('caption')).toBe('Gott sprach: Noah.');
  });
});

describe('getContainerStatus', () => {
  it('reads and parses status_code', async () => {
    const statuses = ['IN_PROGRESS', 'FINISHED'];
    const { fetchImpl, requests } = recordingFetch(() =>
      jsonResponse({ status_code: statuses.shift() }),
    );
    const client = createInstagramClient(fetchImpl);

    expect(await client.getContainerStatus('CONTAINER1', 'tok')).toBe('IN_PROGRESS');
    expect(await client.getContainerStatus('CONTAINER1', 'tok')).toBe('FINISHED');
    expect(requests[0].url).toBe(
      'https://graph.instagram.com/v25.0/CONTAINER1?fields=status_code',
    );
    expect(requests[0].authorization).toBe('Bearer tok');
  });

  it('throws on an unknown status code', async () => {
    const { fetchImpl } = recordingFetch(() => jsonResponse({ status_code: 'WEIRD' }));
    const client = createInstagramClient(fetchImpl);
    await expect(client.getContainerStatus('CONTAINER1', 'tok')).rejects.toThrow(/WEIRD/);
  });
});

describe('publish', () => {
  it('publishes the container and returns the media id', async () => {
    const { fetchImpl, requests } = recordingFetch(() => jsonResponse({ id: 'MEDIA1' }));
    const client = createInstagramClient(fetchImpl);

    const mediaId = await client.publish('IG123', 'CONTAINER1', 'tok');

    expect(mediaId).toBe('MEDIA1');
    expect(requests[0].method).toBe('POST');
    expect(requests[0].url).toBe('https://graph.instagram.com/v25.0/IG123/media_publish');
    expect(requests[0].authorization).toBe('Bearer tok');
    expect(new URLSearchParams(requests[0].body).get('creation_id')).toBe('CONTAINER1');
  });
});

describe('getMedia', () => {
  it('maps media_product_type, permalink and is_ai_generated', async () => {
    const { fetchImpl, requests } = recordingFetch(() =>
      jsonResponse({
        id: 'MEDIA1',
        permalink: 'https://www.instagram.com/reel/MEDIA1/',
        media_product_type: 'REELS',
        is_ai_generated: true,
      }),
    );
    const client = createInstagramClient(fetchImpl);

    await expect(client.getMedia('MEDIA1', 'tok')).resolves.toEqual({
      id: 'MEDIA1',
      permalink: 'https://www.instagram.com/reel/MEDIA1/',
      mediaProductType: 'REELS',
      isAiGenerated: true,
    });
    expect(requests[0].url).toBe(
      'https://graph.instagram.com/v25.0/MEDIA1?fields=id,permalink,media_product_type,is_ai_generated',
    );
    expect(requests[0].authorization).toBe('Bearer tok');
  });

  it('treats a missing is_ai_generated field as false and missing fields as empty strings', async () => {
    const { fetchImpl } = recordingFetch(() => jsonResponse({ id: 'MEDIA1' }));
    const client = createInstagramClient(fetchImpl);
    await expect(client.getMedia('MEDIA1', 'tok')).resolves.toEqual({
      id: 'MEDIA1',
      permalink: '',
      mediaProductType: '',
      isAiGenerated: false,
    });
  });
});

describe('API errors', () => {
  it('reports the API message without leaking the access token', async () => {
    const { fetchImpl } = recordingFetch(() =>
      jsonResponse({ error: { message: 'Invalid parameter' } }, 400),
    );
    const client = createInstagramClient(fetchImpl);
    let message = '';
    try {
      await client.createReelContainer({
        igUserId: 'IG123',
        accessToken: 'secret-token',
        videoUrl: 'https://example.com/v.mp4',
        caption: 'cap',
      });
    } catch (error) {
      message = error instanceof Error ? error.message : String(error);
    }
    expect(message).toContain('Instagram API 400: Invalid parameter');
    expect(message).not.toContain('secret-token');
  });
});
