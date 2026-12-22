import { describe, expect, it } from 'vitest';
import type { VideoDetails } from '../youtube/client';
import type { PromoConfig } from './config';
import { filterCandidates, findTargets } from './find';

const config: PromoConfig = {
  humanId: 'owner',
  ownChannelId: 'UCown',
  queries: ['q1', 'q2'],
  lookbackDays: 14,
  minViews: 1000,
  blocklistChannels: ['UCblocked'],
  blocklistVideos: ['vidBlocked'],
  maxCommentsPerDay: 3,
  minMinutesBetweenPosts: 20,
  requireApproval: true,
  bannedPhrases: [],
  maxLength: 200,
};
const now = new Date('2026-12-15T12:00:00Z');

function video(
  overrides: Partial<VideoDetails & { query: string }> = {},
): VideoDetails & { query: string } {
  return {
    videoId: 'vid00000001',
    title: 'Titel',
    description: 'Beschreibung',
    channelId: 'UCother',
    channelTitle: 'Anderer Kanal',
    publishedAt: '2026-12-10T10:00:00Z',
    viewCount: 2000,
    commentCount: 5,
    query: 'q1',
    ...overrides,
  };
}

describe('filterCandidates', () => {
  it('keeps valid videos and maps them to Shorts candidates', () => {
    const result = filterCandidates([video()], { config, now, excludeVideoIds: new Set() });
    expect(result).toEqual([
      {
        videoId: 'vid00000001',
        url: 'https://www.youtube.com/shorts/vid00000001',
        title: 'Titel',
        channelId: 'UCother',
        channelTitle: 'Anderer Kanal',
        publishedAt: '2026-12-10T10:00:00Z',
        viewCount: 2000,
        commentCount: 5,
        description: 'Beschreibung',
        query: 'q1',
      },
    ]);
  });

  it('drops own channel, blocklisted, excluded, old and low-view videos', () => {
    const videos = [
      video({ videoId: 'vid00000001', channelId: 'UCown' }),
      video({ videoId: 'vid00000002', channelId: 'UCblocked' }),
      video({ videoId: 'vidBlocked' }),
      video({ videoId: 'vid00000004' }),
      video({ videoId: 'vid00000005', viewCount: 999 }),
      video({ videoId: 'vid00000006', publishedAt: '2026-11-30T00:00:00Z' }),
    ];
    const result = filterCandidates(videos, {
      config,
      now,
      excludeVideoIds: new Set(['vid00000004']),
    });
    expect(result).toEqual([]);
  });

  it('sorts by view count descending', () => {
    const result = filterCandidates(
      [
        video({ videoId: 'vid00000001', viewCount: 1200 }),
        video({ videoId: 'vid00000002', viewCount: 9000 }),
        video({ videoId: 'vid00000003', viewCount: 3000 }),
      ],
      { config, now, excludeVideoIds: new Set() },
    );
    expect(result.map((c) => c.videoId)).toEqual(['vid00000002', 'vid00000003', 'vid00000001']);
  });
});

describe('findTargets', () => {
  it('searches each query, de-dupes keeping the first query and enriches details', async () => {
    const searches: Array<{ query: string; publishedAfter: string; maxResults: number }> = [];
    const client = {
      async searchVideoIds(
        _token: string,
        params: { query: string; publishedAfter: string; maxResults: number },
      ) {
        searches.push(params);
        return params.query === 'q1'
          ? ['vid00000001', 'vid00000002']
          : ['vid00000002', 'vid00000003'];
      },
      async getVideos(_token: string, ids: string[]) {
        return ids.map((id) => video({ videoId: id, viewCount: 1500 }));
      },
    };
    const result = await findTargets(client, config, 'tok', now, new Set());
    expect(searches).toHaveLength(2);
    expect(searches[0]).toEqual({
      query: 'q1',
      publishedAfter: '2026-12-01T12:00:00.000Z',
      maxResults: 25,
    });
    expect(result.map((c) => [c.videoId, c.query])).toEqual([
      ['vid00000001', 'q1'],
      ['vid00000002', 'q1'],
      ['vid00000003', 'q2'],
    ]);
  });

  it('returns [] without calling getVideos when search finds nothing', async () => {
    let getVideosCalled = false;
    const client = {
      async searchVideoIds() {
        return [] as string[];
      },
      async getVideos() {
        getVideosCalled = true;
        return [];
      },
    };
    expect(await findTargets(client, config, 'tok', now, new Set())).toEqual([]);
    expect(getVideosCalled).toBe(false);
  });
});
