/** How a channel looks to its visitors: banner, trailer, start page and thumbnails, through YouTube's official Data API. */
import type { FetchLike } from './client';
import { answer, jsonHeaders } from './publish';

const API = 'https://www.googleapis.com/youtube/v3';
const UPLOAD = 'https://www.googleapis.com/upload/youtube/v3';

const picture = (token: string, image: Blob) => ({
  method: 'POST',
  headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'image/jpeg' },
  body: image,
});

/** YouTube takes at most 2 MB. */
export async function setThumbnail(
  fetchImpl: FetchLike,
  token: string,
  videoId: string,
  image: Blob,
): Promise<void> {
  if (image.size > 2_097_152) throw new Error(`thumbnail: ${image.size} bytes, 2 MB are allowed`);
  await answer(
    await fetchImpl(
      `${UPLOAD}/thumbnails/set?uploadType=media&videoId=${encodeURIComponent(videoId)}`,
      picture(token, image),
    ),
  );
}

export interface CoverRecord {
  releasedAt: string;
  publishAt?: string;
  /** What --covers has sent: a hash of the picture and when. */
  cover?: { hash: string; at: string };
}

/** YouTube drops a cover for the Shorts tab that comes while it still works on the film, so it is sent after this time. */
const COVER_WAIT = 10 * 60_000;

export function coverJob(
  { releasedAt, publishAt, cover }: CoverRecord,
  hash: string,
  now: Date,
): 'set' | 'later' | 'done' {
  const ready = Date.parse(publishAt ?? releasedAt) + COVER_WAIT;
  if (now.getTime() < ready) return 'later';
  return cover?.hash === hash && Date.parse(cover.at) >= ready ? 'done' : 'set';
}

export interface Page {
  banner?: Blob;
  /** The film that people see who have not subscribed yet. */
  trailer?: string;
  /** Playlist ids for the start page, in order. */
  playlists: string[];
}

/** Changes only what is given. Start page rows that are there already stay. Returns what was done. */
export async function dressChannel(
  fetchImpl: FetchLike,
  token: string,
  channelId: string,
  { banner, trailer, playlists }: Page,
): Promise<string[]> {
  const headers = jsonHeaders(token);
  const id = encodeURIComponent(channelId);
  const done: string[] = [];
  type Branding = { channel: Record<string, unknown>; image?: Record<string, unknown> };
  const now = await answer<{ items?: { brandingSettings: Branding }[] }>(
    await fetchImpl(`${API}/channels?part=brandingSettings&id=${id}`, { headers }),
  );
  const branding = now.items?.[0]?.brandingSettings;
  if (!branding) throw new Error(`channel ${channelId} not found`);
  let image = branding.image;
  if (banner) {
    const { url } = await answer<{ url: string }>(
      await fetchImpl(`${UPLOAD}/channelBanners/insert?uploadType=media`, picture(token, banner)),
    );
    image = { bannerExternalUrl: url };
    done.push('banner');
  }
  if (trailer) done.push('trailer');
  // An update wipes every setting it does not name, so the old ones go back in.
  if (done.length)
    await answer(
      await fetchImpl(`${API}/channels?part=brandingSettings`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({
          id: channelId,
          brandingSettings: {
            channel: { ...branding.channel, ...(trailer ? { unsubscribedTrailer: trailer } : {}) },
            ...(image ? { image } : {}),
          },
        }),
      }),
    );
  type Row = { contentDetails?: { playlists?: string[] } };
  const rows = await answer<{ items?: Row[] }>(
    await fetchImpl(`${API}/channelSections?part=contentDetails&channelId=${id}`, { headers }),
  );
  const have = new Set(rows.items?.flatMap((r) => r.contentDetails?.playlists ?? []));
  let position = rows.items?.length ?? 0;
  for (const playlist of playlists.filter((p) => !have.has(p))) {
    await answer(
      await fetchImpl(`${API}/channelSections?part=snippet,contentDetails`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          snippet: { type: 'singlePlaylist', position: position++ },
          contentDetails: { playlists: [playlist] },
        }),
      }),
    );
    done.push(`row ${playlist}`);
  }
  return done;
}
