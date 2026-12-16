import type { FetchLike } from '../promo/youtube';
import type { YouTubeStats } from './types';

export const YOUTUBE_CHANNEL_ID = 'UCDYuYD2jEMrWHX7BQssVc0w';
const BASE = 'https://www.googleapis.com/youtube/v3';

interface ApiErrorBody {
  error?: { message?: string };
}

async function apiError(response: Response, token: string): Promise<Error> {
  let body: ApiErrorBody = {};
  try {
    body = (await response.json()) as ApiErrorBody;
  } catch {
    // non-JSON body
  }
  const message = (body.error?.message ?? 'request failed').replaceAll(token, '[redacted]');
  return new Error(`YouTube API ${response.status}: ${message}`);
}

export async function collectYouTubeStats(input: {
  token: string;
  fetchImpl?: FetchLike;
  channelId?: string;
}): Promise<YouTubeStats> {
  const fetchImpl = input.fetchImpl ?? fetch;
  const channelId = input.channelId ?? YOUTUBE_CHANNEL_ID;
  const url = (path: string, params: Record<string, string>): string =>
    `${BASE}${path}?${new URLSearchParams(params).toString()}`;
  const headers = { Authorization: `Bearer ${input.token}` };

  const channelResponse = await fetchImpl(
    url('/channels', { part: 'snippet,statistics,contentDetails', id: channelId }),
    { headers },
  );
  if (!channelResponse.ok) throw await apiError(channelResponse, input.token);
  const channelBody = (await channelResponse.json()) as {
    items?: Array<{
      id?: string;
      snippet?: { title?: string };
      statistics?: { subscriberCount?: string; viewCount?: string; videoCount?: string };
      contentDetails?: { relatedPlaylists?: { uploads?: string } };
    }>;
  };
  const channelItem = channelBody.items?.[0];
  if (!channelItem) throw new Error(`YouTube API: channel ${channelId} not found`);
  const uploads = channelItem.contentDetails?.relatedPlaylists?.uploads;
  if (!uploads) throw new Error(`YouTube API: no uploads playlist for channel ${channelId}`);

  const videoIds: string[] = [];
  let pageToken: string | undefined;
  do {
    const params: Record<string, string> = {
      part: 'contentDetails',
      playlistId: uploads,
      maxResults: '50',
    };
    if (pageToken) params.pageToken = pageToken;
    const response = await fetchImpl(url('/playlistItems', params), { headers });
    if (!response.ok) throw await apiError(response, input.token);
    const body = (await response.json()) as {
      nextPageToken?: string;
      items?: Array<{ contentDetails?: { videoId?: string } }>;
    };
    for (const item of body.items ?? []) {
      const id = item.contentDetails?.videoId;
      if (typeof id === 'string' && id) videoIds.push(id);
    }
    pageToken = body.nextPageToken;
  } while (pageToken);

  const videos: YouTubeStats['videos'] = [];
  for (let i = 0; i < videoIds.length; i += 50) {
    const chunk = videoIds.slice(i, i + 50);
    const response = await fetchImpl(
      url('/videos', { part: 'snippet,statistics', id: chunk.join(',') }),
      { headers },
    );
    if (!response.ok) throw await apiError(response, input.token);
    const body = (await response.json()) as {
      items?: Array<{
        id: string;
        snippet?: { title?: string; publishedAt?: string };
        statistics?: { viewCount?: string; likeCount?: string; commentCount?: string };
      }>;
    };
    for (const item of body.items ?? []) {
      videos.push({
        videoId: item.id,
        title: item.snippet?.title ?? '',
        publishedAt: item.snippet?.publishedAt ?? '',
        views: Number(item.statistics?.viewCount ?? 0),
        likes: Number(item.statistics?.likeCount ?? 0),
        comments: Number(item.statistics?.commentCount ?? 0),
      });
    }
  }

  videos.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));

  return {
    channel: {
      id: channelItem.id ?? channelId,
      title: channelItem.snippet?.title ?? '',
      subscribers: Number(channelItem.statistics?.subscriberCount ?? 0),
      views: Number(channelItem.statistics?.viewCount ?? 0),
      videos: Number(channelItem.statistics?.videoCount ?? 0),
    },
    videos,
    warnings: [],
  };
}
