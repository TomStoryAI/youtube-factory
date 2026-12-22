const BASE = 'https://www.googleapis.com/youtube/v3';

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export interface VideoDetails {
  videoId: string;
  title: string;
  description: string;
  channelId: string;
  channelTitle: string;
  publishedAt: string;
  viewCount: number;
  commentCount: number;
}

export interface TopComment {
  author: string;
  text: string;
  likeCount: number;
}

export interface CommentReply {
  commentId: string;
  author: string;
  authorChannelId: string;
  text: string;
  publishedAt: string;
}

export interface OwnChannelCommentThread {
  commentId: string;
  videoId: string;
  author: string;
  authorChannelId: string;
  text: string;
  publishedAt: string;
  likeCount: number;
  replies: CommentReply[];
}

export interface VideoComments {
  disabled: boolean;
  threads: OwnChannelCommentThread[];
}

export interface YouTubeClient {
  searchVideoIds(
    token: string,
    params: { query: string; publishedAfter: string; maxResults: number },
  ): Promise<string[]>;
  getVideos(token: string, ids: string[]): Promise<VideoDetails[]>;
  getTopComments(
    token: string,
    videoId: string,
  ): Promise<{ disabled: boolean; comments: TopComment[] }>;
  insertComment(token: string, videoId: string, text: string): Promise<string>;
  getCommentStats(
    token: string,
    commentId: string,
  ): Promise<{ likeCount: number; replyCount: number }>;
  getUploadsVideoIds(token: string, channelId: string): Promise<string[]>;
  getCommentChannelId(token: string, commentId: string): Promise<string>;
  listVideoComments(token: string, videoId: string): Promise<VideoComments>;
  replyToComment(token: string, parentId: string, text: string): Promise<string>;
}

interface ApiError {
  error?: { code?: number; message?: string; errors?: Array<{ reason?: string }> };
}

async function readError(response: Response): Promise<ApiError> {
  try {
    return (await response.json()) as ApiError;
  } catch {
    return {};
  }
}

export function createYouTubeClient(fetchImpl: FetchLike = fetch): YouTubeClient {
  const url = (path: string, params: Record<string, string>): string =>
    `${BASE}${path}?${new URLSearchParams(params).toString()}`;

  const headers = (token: string, json = false): Record<string, string> => ({
    Authorization: `Bearer ${token}`,
    ...(json ? { 'Content-Type': 'application/json' } : {}),
  });

  const apiError = (response: Response, body: ApiError): Error =>
    new Error(`YouTube API ${response.status}: ${body.error?.message ?? 'request failed'}`);

  return {
    async searchVideoIds(token, params) {
      const response = await fetchImpl(
        url('/search', {
          part: 'snippet',
          type: 'video',
          videoDuration: 'short',
          q: params.query,
          publishedAfter: params.publishedAfter,
          relevanceLanguage: 'de',
          regionCode: 'DE',
          maxResults: String(params.maxResults),
        }),
        { headers: headers(token) },
      );
      if (!response.ok) throw apiError(response, await readError(response));
      const body = (await response.json()) as { items?: Array<{ id?: { videoId?: unknown } }> };
      return (body.items ?? [])
        .map((item) => item.id?.videoId)
        .filter((id): id is string => typeof id === 'string');
    },

    async getVideos(token, ids) {
      const out: VideoDetails[] = [];
      for (let i = 0; i < ids.length; i += 50) {
        const chunk = ids.slice(i, i + 50);
        const response = await fetchImpl(
          url('/videos', { part: 'snippet,statistics', id: chunk.join(',') }),
          { headers: headers(token) },
        );
        if (!response.ok) throw apiError(response, await readError(response));
        const body = (await response.json()) as {
          items?: Array<{
            id: string;
            snippet?: {
              title?: string;
              description?: string;
              channelId?: string;
              channelTitle?: string;
              publishedAt?: string;
            };
            statistics?: { viewCount?: string; commentCount?: string };
          }>;
        };
        for (const item of body.items ?? []) {
          out.push({
            videoId: item.id,
            title: item.snippet?.title ?? '',
            description: item.snippet?.description ?? '',
            channelId: item.snippet?.channelId ?? '',
            channelTitle: item.snippet?.channelTitle ?? '',
            publishedAt: item.snippet?.publishedAt ?? '',
            viewCount: Number(item.statistics?.viewCount ?? 0),
            commentCount: Number(item.statistics?.commentCount ?? 0),
          });
        }
      }
      return out;
    },

    async getTopComments(token, videoId) {
      const response = await fetchImpl(
        url('/commentThreads', {
          part: 'snippet',
          videoId,
          order: 'relevance',
          maxResults: '10',
          textFormat: 'plainText',
        }),
        { headers: headers(token) },
      );
      if (response.status === 403) {
        const body = await readError(response);
        if (body.error?.errors?.some((e) => e.reason === 'commentsDisabled')) {
          return { disabled: true, comments: [] };
        }
        throw apiError(response, body);
      }
      if (!response.ok) throw apiError(response, await readError(response));
      const body = (await response.json()) as {
        items?: Array<{
          snippet?: {
            topLevelComment?: {
              snippet?: { authorDisplayName?: string; textDisplay?: string; likeCount?: number };
            };
          };
        }>;
      };
      return {
        disabled: false,
        comments: (body.items ?? []).map((item) => {
          const snippet = item.snippet?.topLevelComment?.snippet;
          return {
            author: snippet?.authorDisplayName ?? '',
            text: snippet?.textDisplay ?? '',
            likeCount: Number(snippet?.likeCount ?? 0),
          };
        }),
      };
    },

    async insertComment(token, videoId, text) {
      const response = await fetchImpl(url('/commentThreads', { part: 'snippet' }), {
        method: 'POST',
        headers: headers(token, true),
        body: JSON.stringify({
          snippet: { videoId, topLevelComment: { snippet: { textOriginal: text } } },
        }),
      });
      if (!response.ok) throw apiError(response, await readError(response));
      const body = (await response.json()) as { id?: string };
      if (!body.id) throw new Error('YouTube API: comment insert returned no id');
      return body.id;
    },

    async getCommentStats(token, commentId) {
      const commentResponse = await fetchImpl(
        url('/comments', { part: 'snippet', id: commentId, textFormat: 'plainText' }),
        { headers: headers(token) },
      );
      if (!commentResponse.ok) throw apiError(commentResponse, await readError(commentResponse));
      const commentBody = (await commentResponse.json()) as {
        items?: Array<{ snippet?: { likeCount?: number } }>;
      };
      const likeCount = Number(commentBody.items?.[0]?.snippet?.likeCount ?? 0);

      const repliesResponse = await fetchImpl(
        url('/comments', {
          part: 'snippet',
          parentId: commentId,
          maxResults: '100',
          textFormat: 'plainText',
        }),
        { headers: headers(token) },
      );
      if (!repliesResponse.ok) throw apiError(repliesResponse, await readError(repliesResponse));
      const repliesBody = (await repliesResponse.json()) as {
        pageInfo?: { totalResults?: number };
        items?: unknown[];
      };
      const replyCount = Number(
        repliesBody.pageInfo?.totalResults ?? repliesBody.items?.length ?? 0,
      );
      return { likeCount, replyCount };
    },

    async getUploadsVideoIds(token, channelId) {
      const channelResponse = await fetchImpl(
        url('/channels', { part: 'contentDetails', id: channelId }),
        { headers: headers(token) },
      );
      if (!channelResponse.ok) throw apiError(channelResponse, await readError(channelResponse));
      const channelBody = (await channelResponse.json()) as {
        items?: Array<{ contentDetails?: { relatedPlaylists?: { uploads?: string } } }>;
      };
      const uploads = channelBody.items?.[0]?.contentDetails?.relatedPlaylists?.uploads;
      if (!uploads) throw new Error(`YouTube API: no uploads playlist for channel ${channelId}`);

      const ids: string[] = [];
      let pageToken: string | undefined;
      do {
        const params: Record<string, string> = {
          part: 'contentDetails',
          playlistId: uploads,
          maxResults: '50',
        };
        if (pageToken) params.pageToken = pageToken;
        const response = await fetchImpl(url('/playlistItems', params), {
          headers: headers(token),
        });
        if (!response.ok) throw apiError(response, await readError(response));
        const body = (await response.json()) as {
          nextPageToken?: string;
          items?: Array<{ contentDetails?: { videoId?: string } }>;
        };
        for (const item of body.items ?? []) {
          const id = item.contentDetails?.videoId;
          if (typeof id === 'string' && id) ids.push(id);
        }
        pageToken = body.nextPageToken;
      } while (pageToken);
      return ids;
    },

    async getCommentChannelId(token, commentId) {
      const response = await fetchImpl(
        url('/comments', { part: 'snippet', id: commentId, textFormat: 'plainText' }),
        { headers: headers(token) },
      );
      if (!response.ok) throw apiError(response, await readError(response));
      const body = (await response.json()) as {
        items?: Array<{ snippet?: { channelId?: string } }>;
      };
      const channelId = body.items?.[0]?.snippet?.channelId;
      if (!channelId) throw new Error(`YouTube API: comment ${commentId} not found`);
      return channelId;
    },

    async listVideoComments(token, videoId) {
      async function fetchReplies(parentId: string): Promise<CommentReply[]> {
        const replies: CommentReply[] = [];
        let pageToken: string | undefined;
        do {
          const params: Record<string, string> = {
            part: 'snippet',
            parentId,
            maxResults: '100',
            textFormat: 'plainText',
          };
          if (pageToken) params.pageToken = pageToken;
          const response = await fetchImpl(url('/comments', params), { headers: headers(token) });
          if (!response.ok) throw apiError(response, await readError(response));
          const body = (await response.json()) as {
            nextPageToken?: string;
            items?: Array<{
              id?: string;
              snippet?: {
                authorDisplayName?: string;
                authorChannelId?: { value?: string };
                textDisplay?: string;
                publishedAt?: string;
              };
            }>;
          };
          for (const item of body.items ?? []) {
            const snippet = item.snippet;
            replies.push({
              commentId: item.id ?? '',
              author: snippet?.authorDisplayName ?? '',
              authorChannelId: snippet?.authorChannelId?.value ?? '',
              text: snippet?.textDisplay ?? '',
              publishedAt: snippet?.publishedAt ?? '',
            });
          }
          pageToken = body.nextPageToken;
        } while (pageToken);
        return replies;
      }

      const threads: OwnChannelCommentThread[] = [];
      let pageToken: string | undefined;
      do {
        const params: Record<string, string> = {
          part: 'snippet,replies',
          videoId,
          maxResults: '100',
          textFormat: 'plainText',
          order: 'time',
        };
        if (pageToken) params.pageToken = pageToken;
        const response = await fetchImpl(url('/commentThreads', params), {
          headers: headers(token),
        });
        if (response.status === 403) {
          const body = await readError(response);
          if (body.error?.errors?.some((e) => e.reason === 'commentsDisabled')) {
            return { disabled: true, threads: [] };
          }
          throw apiError(response, body);
        }
        if (!response.ok) throw apiError(response, await readError(response));
        const body = (await response.json()) as {
          nextPageToken?: string;
          items?: Array<{
            snippet?: {
              totalReplyCount?: number;
              topLevelComment?: {
                id?: string;
                snippet?: {
                  videoId?: string;
                  authorDisplayName?: string;
                  authorChannelId?: { value?: string };
                  textDisplay?: string;
                  publishedAt?: string;
                  likeCount?: number;
                };
              };
            };
            replies?: {
              comments?: Array<{
                id?: string;
                snippet?: {
                  authorDisplayName?: string;
                  authorChannelId?: { value?: string };
                  textDisplay?: string;
                  publishedAt?: string;
                };
              }>;
            };
          }>;
        };
        for (const item of body.items ?? []) {
          const top = item.snippet?.topLevelComment;
          const snippet = top?.snippet;
          const commentId = top?.id ?? '';
          const inlineReplies: CommentReply[] = (item.replies?.comments ?? []).map((reply) => ({
            commentId: reply.id ?? '',
            author: reply.snippet?.authorDisplayName ?? '',
            authorChannelId: reply.snippet?.authorChannelId?.value ?? '',
            text: reply.snippet?.textDisplay ?? '',
            publishedAt: reply.snippet?.publishedAt ?? '',
          }));
          const totalReplies = Number(item.snippet?.totalReplyCount ?? inlineReplies.length);
          const replies =
            commentId && totalReplies > inlineReplies.length
              ? await fetchReplies(commentId)
              : inlineReplies;
          threads.push({
            commentId,
            videoId: snippet?.videoId ?? videoId,
            author: snippet?.authorDisplayName ?? '',
            authorChannelId: snippet?.authorChannelId?.value ?? '',
            text: snippet?.textDisplay ?? '',
            publishedAt: snippet?.publishedAt ?? '',
            likeCount: Number(snippet?.likeCount ?? 0),
            replies,
          });
        }
        pageToken = body.nextPageToken;
      } while (pageToken);
      return { disabled: false, threads };
    },

    async replyToComment(token, parentId, text) {
      const response = await fetchImpl(url('/comments', { part: 'snippet' }), {
        method: 'POST',
        headers: headers(token, true),
        body: JSON.stringify({
          snippet: { parentId, textOriginal: text },
        }),
      });
      if (!response.ok) throw apiError(response, await readError(response));
      const body = (await response.json()) as { id?: string };
      if (!body.id) throw new Error('YouTube API: reply insert returned no id');
      return body.id;
    },
  };
}
