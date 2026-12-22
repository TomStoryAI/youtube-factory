import { expect, it } from 'vitest';
import type { FetchLike } from '../youtube/client';
import { collectInstagramStats } from './instagram';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status });
}

interface SeenRequest {
  url: string;
  auth: string | null;
}

function recordingFetch(responder: (url: URL) => Response): {
  fetchImpl: FetchLike;
  requests: SeenRequest[];
} {
  const requests: SeenRequest[] = [];
  const fetchImpl: FetchLike = async (input, init) => {
    const auth = new Headers(init?.headers).get('Authorization');
    requests.push({ url: input, auth });
    return responder(new URL(input));
  };
  return { fetchImpl, requests };
}

function happyResponder(url: URL): Response {
  if (url.pathname.endsWith('/me/assigned_instagram_accounts')) {
    return jsonResponse({ data: [{ id: 'IG1', username: 'pumperpapst' }] });
  }
  if (url.pathname.endsWith('/IG1')) {
    return jsonResponse({
      username: 'pumperpapst',
      followers_count: 1,
      follows_count: 0,
      media_count: 3,
      biography: 'Keine Pose.',
      profile_picture_url: 'https://cdn/pic.jpg',
    });
  }
  if (url.pathname.endsWith('/IG1/media')) {
    return jsonResponse({
      data: [
        {
          id: 'mOld',
          caption: 'Predigt 001',
          media_type: 'VIDEO',
          media_product_type: 'REELS',
          permalink: 'https://instagram.com/reel/old',
          timestamp: '2026-12-16T09:27:10+0000',
          like_count: 8,
          comments_count: 0,
          thumbnail_url: 'https://cdn/old.jpg',
        },
        {
          id: 'mImage',
          caption: 'Bild',
          media_type: 'IMAGE',
          media_product_type: 'FEED',
          permalink: 'https://instagram.com/p/img',
          timestamp: '2026-12-16T10:00:00+0000',
          like_count: 5,
          comments_count: 1,
        },
        {
          id: 'mNew',
          caption: 'Predigt 003',
          media_product_type: 'REELS',
          permalink: 'https://instagram.com/reel/new',
          timestamp: '2026-12-16T09:44:04+0000',
          like_count: 2,
          comments_count: 0,
        },
      ],
    });
  }
  if (url.pathname.endsWith('/mNew/insights')) {
    return jsonResponse({
      data: [
        { name: 'views', values: [{ value: 189 }] },
        { name: 'reach', values: [{ value: 175 }] },
        { name: 'saved', values: [{ value: 0 }] },
        { name: 'shares', values: [{ value: 10 }] },
        { name: 'total_interactions', values: [{ value: 12 }] },
      ],
    });
  }
  if (url.pathname.endsWith('/mOld/insights')) {
    return jsonResponse({
      data: [
        { name: 'views', values: [{ value: 50 }] },
        { name: 'reach', values: [{ value: 40 }] },
        { name: 'saved', values: [{ value: 1 }] },
        { name: 'shares', values: [{ value: 2 }] },
        { name: 'total_interactions', values: [{ value: 9 }] },
      ],
    });
  }
  throw new Error(`unexpected request ${url}`);
}

it('collects profile and Reel insights with bearer auth', async () => {
  const { fetchImpl, requests } = recordingFetch(happyResponder);

  const stats = await collectInstagramStats({ token: 'tok', fetchImpl });

  expect(stats.profile).toEqual({
    username: 'pumperpapst',
    followers: 1,
    following: 0,
    posts: 3,
    biography: 'Keine Pose.',
    profilePictureUrl: 'https://cdn/pic.jpg',
  });
  expect(stats.reels.map((reel) => reel.id)).toEqual(['mNew', 'mOld']);
  expect(stats.reels[0]).toEqual({
    id: 'mNew',
    permalink: 'https://instagram.com/reel/new',
    caption: 'Predigt 003',
    publishedAt: '2026-12-16T09:44:04+0000',
    thumbnailUrl: null,
    likes: 2,
    comments: 0,
    views: 189,
    reach: 175,
    saved: 0,
    shares: 10,
    interactions: 12,
  });
  expect(stats.warnings).toEqual([]);
  expect(requests.every((request) => request.auth === 'Bearer tok')).toBe(true);
  expect(requests.every((request) => !request.url.includes('access_token'))).toBe(true);
  expect(
    requests.some((request) => new URL(request.url).pathname.endsWith('/mImage/insights')),
  ).toBe(false);
  const insightRequest = requests.find((request) =>
    new URL(request.url).pathname.endsWith('/mNew/insights'),
  );
  expect(new URL(insightRequest!.url).searchParams.get('metric')).toBe(
    'views,reach,saved,shares,total_interactions',
  );
});

it('keeps a Reel with null insights and warns when its insights call fails', async () => {
  const { fetchImpl } = recordingFetch((url) => {
    if (url.pathname.endsWith('/mNew/insights')) {
      return jsonResponse({ error: { message: 'insights unavailable' } }, 400);
    }
    return happyResponder(url);
  });

  const stats = await collectInstagramStats({ token: 'tok', fetchImpl });

  expect(stats.reels[0].views).toBeNull();
  expect(stats.reels[0].likes).toBe(2);
  expect(stats.reels[1].views).toBe(50);
  expect(
    stats.warnings.some((w) => w.includes('Reel mNew') && w.includes('insights unavailable')),
  ).toBe(true);
});

it('warns when a Reel insights response is missing metrics', async () => {
  const { fetchImpl } = recordingFetch((url) => {
    if (url.pathname.endsWith('/mNew/insights')) {
      return jsonResponse({
        data: [
          { name: 'views', values: [{ value: 42 }] },
          { name: 'reach', values: [{ value: 40 }] },
        ],
      });
    }
    return happyResponder(url);
  });

  const stats = await collectInstagramStats({ token: 'tok', fetchImpl });

  expect(stats.reels[0].views).toBe(42);
  expect(stats.reels[0].reach).toBe(40);
  expect(stats.reels[0].saved).toBeNull();
  expect(
    stats.warnings.some(
      (warning) =>
        warning.includes('Reel mNew') &&
        warning.includes('saved') &&
        warning.includes('shares') &&
        warning.includes('total_interactions'),
    ),
  ).toBe(true);
});

it('rejects an empty token with a setup error', async () => {
  await expect(collectInstagramStats({ token: '  ', fetchImpl: fetch })).rejects.toThrow(
    'Instagram token missing at .secrets/instagram-token.txt',
  );
});

it('redacts the token from API error messages', async () => {
  const { fetchImpl } = recordingFetch(() =>
    jsonResponse({ error: { message: 'bad EAAsecret123' } }, 400),
  );

  await expect(collectInstagramStats({ token: 'EAAsecret123', fetchImpl })).rejects.toThrow(
    /^(?!.*EAAsecret123).*Instagram API 400: bad \[redacted\]/,
  );
});

it('selects the channel account when the token covers several Instagram accounts', async () => {
  const { fetchImpl, requests } = recordingFetch((url) => {
    if (url.pathname.endsWith('/me/assigned_instagram_accounts')) {
      return jsonResponse({
        data: [
          { id: 'IG1', username: 'pumperpapst' },
          { id: 'IG2', username: 'wissenswalter' },
        ],
      });
    }
    if (url.pathname.endsWith('/IG2')) {
      return jsonResponse({
        username: 'wissenswalter',
        followers_count: 0,
        follows_count: 0,
        media_count: 0,
        biography: 'Wissen, das deinen Alltag erklärt.',
        profile_picture_url: null,
      });
    }
    if (url.pathname.endsWith('/IG2/media')) {
      return jsonResponse({ data: [] });
    }
    throw new Error(`unexpected request ${url}`);
  });

  const stats = await collectInstagramStats({
    token: 'tok',
    fetchImpl,
    accountUsername: '@wissenswalter',
  });

  expect(stats.profile.username).toBe('wissenswalter');
  expect(stats.reels).toEqual([]);
  expect(requests.some((request) => new URL(request.url).pathname.endsWith('/IG1'))).toBe(false);
});

it('fails clearly when the configured account is not assigned to the token', async () => {
  const { fetchImpl } = recordingFetch((url) => {
    if (url.pathname.endsWith('/me/assigned_instagram_accounts')) {
      return jsonResponse({ data: [{ id: 'IG1', username: 'pumperpapst' }] });
    }
    throw new Error(`unexpected request ${url}`);
  });

  await expect(
    collectInstagramStats({ token: 'tok', fetchImpl, accountUsername: 'wissenswalter' }),
  ).rejects.toThrow(
    'Instagram API: @wissenswalter is not assigned to the token (assigned: @pumperpapst)',
  );
});
