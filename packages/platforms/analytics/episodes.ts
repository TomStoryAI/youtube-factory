import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ChannelInfo } from '../channels/types';
import type { Caption } from './drops';

export interface EpisodeLink {
  channelSlug: string;
  episode: string;
  captions: Caption[];
  /** True once `work/review.md` holds what we learned from the numbers. */
  reviewed: boolean;
  review?: Review | null;
}

/** The three lines of `work/review.md`. */
export interface Review {
  held: string;
  lost: string;
  next: string;
}

export function parseReview(text: string): Review | null {
  const line = (label: string) =>
    new RegExp(`^- \\*\\*${label}:\\*\\* (.+)$`, 'm').exec(text)?.[1].trim() ?? '';
  const review = { held: line('Held'), lost: line('Lost'), next: line('Next') };
  return review.held || review.lost || review.next ? review : null;
}

function readJson(path: string): unknown {
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch {
    return undefined;
  }
}

/** YouTube video ID -> the episode in this repo that made it, with its timed words. */
export function episodesByVideoId(channels: ChannelInfo[]): Map<string, EpisodeLink> {
  const out = new Map<string, EpisodeLink>();
  for (const channel of channels) {
    const dir = join(channel.projectRoot, 'episodes');
    if (!existsSync(dir)) continue;
    for (const episode of readdirSync(dir)) {
      const work = join(dir, episode, 'work');
      const release = readJson(join(work, 'release.json')) as { videoId?: unknown } | undefined;
      if (typeof release?.videoId !== 'string') continue;
      const captions = readJson(join(work, 'captions.json'));
      out.set(release.videoId, {
        channelSlug: channel.slug,
        episode,
        captions: Array.isArray(captions) ? (captions as Caption[]) : [],
        reviewed: existsSync(join(work, 'review.md')),
        review: existsSync(join(work, 'review.md'))
          ? parseReview(readFileSync(join(work, 'review.md'), 'utf8'))
          : null,
      });
    }
  }
  return out;
}
