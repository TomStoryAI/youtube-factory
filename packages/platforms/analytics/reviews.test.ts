import { expect, it } from 'vitest';
import type { ChannelAnalytics, VideoAnalytics } from './collect';
import type { EpisodeLink } from './episodes';
import { reviewsDue } from './reviews';

const NOW = new Date('2026-12-26T12:00:00Z');
const video = (videoId: string, publishedAt: string, extra: Partial<VideoAnalytics> = {}) =>
  ({
    videoId,
    title: videoId,
    publishedAt,
    privacy: 'public',
    metrics: { views: 9 },
    ...extra,
  }) as VideoAnalytics;
const link = (episode: string, reviewed = false): EpisodeLink => ({
  channelSlug: 'renderbots',
  episode,
  captions: [],
  reviewed,
});

it('lists released episodes with numbers and without a lesson, oldest first', () => {
  const videos = [
    video('new', '2026-12-24T12:00:00Z'),
    video('due', '2026-12-23T12:00:00Z'),
    video('older', '2026-12-20T12:00:00Z'),
    video('done', '2026-12-20T12:00:00Z'),
    video('noNumbers', '2026-12-20T12:00:00Z', { metrics: null }),
    video('private', '2026-12-20T12:00:00Z', { privacy: 'private' }),
    video('foreign', '2026-12-20T12:00:00Z'),
  ];
  const episodes = new Map(
    ['new', 'due', 'older', 'noNumbers', 'private'].map((id) => [id, link(id)] as const),
  );
  episodes.set('done', link('done', true));
  const due = reviewsDue([{ videos } as ChannelAnalytics], episodes, NOW);
  expect(due.map((item) => item.title)).toEqual(['older', 'due']);
  expect(due[1]).toEqual({
    file: 'channels/renderbots/episodes/due/work/review.md',
    title: 'due',
    hours: 72,
  });
});
