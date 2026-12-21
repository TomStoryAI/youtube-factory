import { existsSync, readFileSync } from 'node:fs';
import { posix } from 'node:path';
import type { FetchLike } from '../youtube/client';
import { TIKTOK_USER_AGENT, tiktokToNumber, tiktokUnixSecondsToIso } from './tiktok-common';
import type { TikTokStats, TikTokVideoStats } from './types';

export interface TikTokPublishRecord {
  kind: 'publish';
  at?: string;
  episodeId?: string;
  videoId: string;
  permalink?: string;
  caption?: string;
}

function tiktokHistoryPath(root = ''): string {
  const base = root.replace(/\\/g, '/');
  return posix.join(base, 'content', 'tiktok', 'history.jsonl');
}

export function readTikTokPublishes(root = ''): TikTokPublishRecord[] {
  return readPublishes(tiktokHistoryPath(root));
}

function readPublishes(path: string): TikTokPublishRecord[] {
  if (!existsSync(path)) return [];
  const lines = readFileSync(path, 'utf8').split('\n');
  const byVideo = new Map<string, TikTokPublishRecord>();
  lines.forEach((line, index) => {
    if (line.trim() === '') return;
    let record: Partial<TikTokPublishRecord>;
    try {
      record = JSON.parse(line) as Partial<TikTokPublishRecord>;
    } catch (error) {
      throw new Error(
        `TikTok history line ${index + 1}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
    if (record.kind !== 'publish' || typeof record.videoId !== 'string' || !record.videoId) return;
    byVideo.set(record.videoId, record as TikTokPublishRecord);
  });
  return [...byVideo.values()];
}

function extractScope(html: string, label: string): Record<string, unknown> {
  const match = html.match(
    /<script[^>]*\bid=["']__UNIVERSAL_DATA_FOR_REHYDRATION__["'][^>]*>([\s\S]*?)<\/script>/i,
  );
  if (!match) throw new Error(`TikTok page ${label}: stats JSON not found`);
  let parsed: { __DEFAULT_SCOPE__?: Record<string, unknown> };
  try {
    parsed = JSON.parse(match[1]) as typeof parsed;
  } catch {
    throw new Error(`TikTok page ${label}: invalid stats JSON`);
  }
  const scope = parsed.__DEFAULT_SCOPE__;
  if (!scope || typeof scope !== 'object') {
    throw new Error(`TikTok page ${label}: stats JSON missing __DEFAULT_SCOPE__`);
  }
  return scope;
}

async function fetchPage(
  fetchImpl: FetchLike,
  url: string,
  label: string,
): Promise<Record<string, unknown>> {
  const response = await fetchImpl(url, {
    headers: { 'User-Agent': TIKTOK_USER_AGENT, Accept: 'text/html,application/xhtml+xml' },
  });
  if (!response.ok) throw new Error(`TikTok page ${label}: HTTP ${response.status}`);
  return extractScope(await response.text(), label);
}

interface ProfileUserInfo {
  user?: {
    uniqueId?: string;
    nickname?: string;
    signature?: string;
    avatarLarger?: string;
    avatarMedium?: string;
    avatarThumb?: string;
  };
  stats?: {
    followerCount?: unknown;
    followingCount?: unknown;
    heartCount?: unknown;
    videoCount?: unknown;
  };
}

interface VideoItemStruct {
  id?: string;
  desc?: string;
  createTime?: unknown;
  video?: { cover?: string; originCover?: string; dynamicCover?: string };
  stats?: {
    playCount?: unknown;
    diggCount?: unknown;
    commentCount?: unknown;
    shareCount?: unknown;
    collectCount?: unknown;
  };
}

export async function collectTikTokStats(input: {
  root?: string;
  fetchImpl?: FetchLike;
  account: string;
}): Promise<TikTokStats> {
  const fetchImpl = input.fetchImpl ?? fetch;
  const account = input.account;
  const publishes = readTikTokPublishes(input.root ?? '');

  const profileScope = await fetchPage(
    fetchImpl,
    `https://www.tiktok.com/@${account}`,
    `@${account}`,
  );
  const detail = profileScope['webapp.user-detail'] as { userInfo?: ProfileUserInfo } | undefined;
  const userInfo = detail?.userInfo;
  if (!userInfo?.user) throw new Error(`TikTok profile @${account}: account not found`);
  const username = userInfo.user.uniqueId ?? account;
  const profile: TikTokStats['profile'] = {
    username,
    nickname: userInfo.user.nickname ?? username,
    followers: tiktokToNumber(userInfo.stats?.followerCount) ?? 0,
    following: tiktokToNumber(userInfo.stats?.followingCount) ?? 0,
    likes: tiktokToNumber(userInfo.stats?.heartCount) ?? 0,
    videos: tiktokToNumber(userInfo.stats?.videoCount) ?? 0,
    biography: userInfo.user.signature ?? '',
    avatarUrl:
      userInfo.user.avatarLarger ?? userInfo.user.avatarMedium ?? userInfo.user.avatarThumb ?? null,
  };

  const warnings: string[] = [];
  const videos: TikTokVideoStats[] = await Promise.all(
    publishes.map(async (record): Promise<TikTokVideoStats> => {
      const permalink =
        record.permalink || `https://www.tiktok.com/@${account}/video/${record.videoId}`;
      const base: TikTokVideoStats = {
        videoId: record.videoId,
        episodeId: record.episodeId ?? null,
        permalink,
        caption: record.caption ?? '',
        publishedAt: record.at ?? null,
        thumbnailUrl: null,
        views: null,
        likes: null,
        comments: null,
        shares: null,
        saves: null,
      };
      try {
        const scope = await fetchPage(fetchImpl, permalink, record.videoId);
        const videoDetail = scope['webapp.video-detail'] as
          | { statusCode?: number; itemInfo?: { itemStruct?: VideoItemStruct } }
          | undefined;
        const item = videoDetail?.itemInfo?.itemStruct;
        if (!item) {
          throw new Error(`video unavailable (status ${videoDetail?.statusCode ?? 'unknown'})`);
        }
        return {
          ...base,
          caption: item.desc ?? base.caption,
          publishedAt: tiktokUnixSecondsToIso(item.createTime) ?? base.publishedAt,
          thumbnailUrl:
            item.video?.cover ?? item.video?.originCover ?? item.video?.dynamicCover ?? null,
          views: tiktokToNumber(item.stats?.playCount),
          likes: tiktokToNumber(item.stats?.diggCount),
          comments: tiktokToNumber(item.stats?.commentCount),
          shares: tiktokToNumber(item.stats?.shareCount),
          saves: tiktokToNumber(item.stats?.collectCount),
        };
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        warnings.push(`TikTok video ${record.videoId}: ${message}`);
        return base;
      }
    }),
  );

  videos.sort((a, b) => (b.publishedAt ?? '').localeCompare(a.publishedAt ?? ''));
  warnings.sort();

  return { profile, videos, warnings };
}
