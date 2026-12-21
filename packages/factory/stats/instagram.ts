import type { FetchLike } from '../youtube/client';
import type { InstagramStats } from './types';

export const GRAPH_FACEBOOK_BASE = 'https://graph.facebook.com/v27.0';
export const DEFAULT_INSIGHTS_LIMIT = 20;
const EXPECTED_INSIGHT_METRICS = ['views', 'reach', 'saved', 'shares', 'total_interactions'] as const;

interface ApiErrorBody {
  error?: { message?: string };
}

/** Picks the assigned Instagram account matching `expectedUsername` (a token can
 *  cover several accounts, e.g. every channel in the same business portfolio). */
export function selectAssignedInstagramAccount<T extends { id?: string; username?: string }>(
  accounts: T[] | undefined,
  expectedUsername?: string,
): T | undefined {
  const list = accounts ?? [];
  const wanted = (expectedUsername ?? '').trim().replace(/^@/, '').toLowerCase();
  if (!wanted) return list[0];
  return list.find((account) => (account.username ?? '').trim().toLowerCase() === wanted);
}

export async function collectInstagramStats(input: {
  token: string;
  fetchImpl?: FetchLike;
  maxInsights?: number;
  /** Channel's Instagram handle; selects the right account when the token covers several. */
  accountUsername?: string;
}): Promise<InstagramStats> {
  if (!input.token.trim()) {
    throw new Error('Instagram token missing at .secrets/instagram-token.txt');
  }
  const fetchImpl = input.fetchImpl ?? fetch;
  const token = input.token;
  const redact = (text: string): string => text.replaceAll(token, '[redacted]');

  const apiError = async (response: Response): Promise<Error> => {
    let body: ApiErrorBody = {};
    try {
      body = (await response.json()) as ApiErrorBody;
    } catch {
      // non-JSON body
    }
    const message = redact(body.error?.message ?? 'request failed');
    return new Error(`Instagram API ${response.status}: ${message}`);
  };

  const get = async (path: string, query?: string): Promise<unknown> => {
    const params = query ? `?${query}` : '';
    const response = await fetchImpl(`${GRAPH_FACEBOOK_BASE}${path}${params}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) throw await apiError(response);
    return response.json();
  };

  const assigned = (await get(
    '/me/assigned_instagram_accounts',
    'fields=id,username',
  )) as { data?: Array<{ id?: string; username?: string }> };
  const account = selectAssignedInstagramAccount(assigned.data, input.accountUsername);
  if (!account?.id) {
    const wanted = (input.accountUsername ?? '').trim().replace(/^@/, '');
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
  const igId = account.id;

  const profile = (await get(
    `/${igId}`,
    'fields=username,followers_count,follows_count,media_count,biography,profile_picture_url',
  )) as {
    username?: string;
    followers_count?: number;
    follows_count?: number;
    media_count?: number;
    biography?: string;
    profile_picture_url?: string;
  };

  const media = (await get(
    `/${igId}/media`,
    'fields=id,caption,media_type,media_product_type,permalink,timestamp,like_count,comments_count,thumbnail_url&limit=50',
  )) as {
    data?: Array<{
      id: string;
      caption?: string;
      media_product_type?: string;
      permalink?: string;
      timestamp?: string;
      like_count?: number;
      comments_count?: number;
      thumbnail_url?: string;
    }>;
  };

  const reels: InstagramStats['reels'] = (media.data ?? [])
    .filter((item) => item.media_product_type === 'REELS')
    .map((item) => ({
      id: item.id,
      permalink: item.permalink ?? '',
      caption: item.caption ?? '',
      publishedAt: item.timestamp ?? '',
      thumbnailUrl: item.thumbnail_url ?? null,
      likes: Number(item.like_count ?? 0),
      comments: Number(item.comments_count ?? 0),
      views: null,
      reach: null,
      saved: null,
      shares: null,
      interactions: null,
    }))
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));

  const warnings: string[] = [];
  const limit = input.maxInsights ?? DEFAULT_INSIGHTS_LIMIT;
  const withInsights = reels.slice(0, limit);
  await Promise.all(
    withInsights.map(async (reel) => {
      try {
        const insights = (await get(
          `/${reel.id}/insights`,
          'metric=views,reach,saved,shares,total_interactions',
        )) as {
          data?: Array<{ name?: string; values?: Array<{ value?: number }> }>;
        };
        const values = new Map<string, number>();
        for (const metric of insights.data ?? []) {
          const value = metric.values?.[0]?.value;
          if (metric.name && typeof value === 'number') values.set(metric.name, value);
        }
        reel.views = values.get('views') ?? null;
        reel.reach = values.get('reach') ?? null;
        reel.saved = values.get('saved') ?? null;
        reel.shares = values.get('shares') ?? null;
        reel.interactions = values.get('total_interactions') ?? null;
        const missing = EXPECTED_INSIGHT_METRICS.filter((name) => !values.has(name));
        if (missing.length > 0) {
          warnings.push(`Reel ${reel.id}: missing insights ${missing.join(', ')}`);
        }
      } catch (error) {
        const message = redact(error instanceof Error ? error.message : String(error));
        warnings.push(`Reel ${reel.id}: ${message}`);
      }
    }),
  );

  return {
    profile: {
      username: profile.username ?? account.username ?? '',
      followers: Number(profile.followers_count ?? 0),
      following: Number(profile.follows_count ?? 0),
      posts: Number(profile.media_count ?? 0),
      biography: profile.biography ?? '',
      profilePictureUrl: profile.profile_picture_url ?? null,
    },
    reels,
    warnings,
  };
}
