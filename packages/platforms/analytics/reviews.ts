import type { ChannelAnalytics } from './collect';
import type { EpisodeLink } from './episodes';

/** YouTube Analytics runs up to about three days behind, so 48 hours is too early. */
export const REVIEW_AFTER_HOURS = 72;

export interface DueReview {
  file: string;
  title: string;
  hours: number;
}

/** Released episodes that have numbers but no written lesson yet, oldest first. */
export function reviewsDue(
  channels: ChannelAnalytics[],
  episodes: Map<string, EpisodeLink>,
  now: Date,
): DueReview[] {
  const due: DueReview[] = [];
  for (const video of channels.flatMap((channel) => channel.videos)) {
    const link = episodes.get(video.videoId);
    if (!link || link.reviewed || video.privacy !== 'public' || !video.metrics) continue;
    const hours = Math.floor((now.getTime() - Date.parse(video.publishedAt)) / 3_600_000);
    if (hours < REVIEW_AFTER_HOURS) continue;
    due.push({
      file: `channels/${link.channelSlug}/episodes/${link.episode}/work/review.md`,
      title: video.title,
      hours,
    });
  }
  return due.sort((a, b) => b.hours - a.hours);
}
