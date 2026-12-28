/** Publishing through YouTube's official Data API: no browser, no clicks. */
import type { FetchLike } from './client';

const API = 'https://www.googleapis.com/youtube/v3';
const UPLOAD =
  'https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status';

/** What an episode's work/upload.json says. */
export interface UploadMeta {
  title: string;
  description: string;
  tags?: string[];
  category?: string;
  language?: string;
  madeForKids: boolean;
  paidPromotion?: boolean;
  alteredContent: boolean;
  visibility: string;
  publishAt?: string;
}

// The names Studio shows; the API wants its own numbers and codes.
const CATEGORIES: Record<string, string> = {
  'Film & Animation': '1',
  'Haustiere & Tiere': '15',
  Komödie: '23',
  Comedy: '23',
  Unterhaltung: '24',
  Bildung: '27',
  'Wissenschaft & Technik': '28',
};
const LANGUAGES: Record<string, string> = { Englisch: 'en', Deutsch: 'de' };

function known(table: Record<string, string>, value: string, what: string): string {
  const found = table[value];
  if (!found) throw new Error(`${what} "${value}" has no API code yet, see youtube/publish.ts`);
  return found;
}

export function videoResource(meta: UploadMeta, publishAt?: string) {
  if (!meta.title || meta.title.length > 100) throw new Error('title needs 1 to 100 characters');
  if (typeof meta.alteredContent !== 'boolean' || typeof meta.madeForKids !== 'boolean')
    throw new Error('upload.json must say alteredContent and madeForKids, true or false');
  if (meta.paidPromotion) throw new Error('paid promotion has to be declared by the owner');
  const language = known(LANGUAGES, meta.language ?? 'Englisch', 'language');
  return {
    snippet: {
      title: meta.title,
      description: meta.description,
      tags: meta.tags ?? [],
      categoryId: known(CATEGORIES, meta.category ?? 'Unterhaltung', 'category'),
      defaultLanguage: language,
      defaultAudioLanguage: language,
    },
    status: {
      // YouTube itself turns a scheduled film public at publishAt.
      privacyStatus: publishAt ? 'private' : meta.visibility,
      ...(publishAt ? { publishAt } : {}),
      selfDeclaredMadeForKids: meta.madeForKids,
      containsSyntheticMedia: meta.alteredContent,
    },
  };
}

/** One film a day: names the film that went out too recently, or nothing. */
export function tooSoon(
  films: { title: string; publishedAt: string }[],
  now: Date,
  hours = 20,
): string | undefined {
  return films.find((f) => now.getTime() - Date.parse(f.publishedAt) < hours * 3_600_000)?.title;
}

async function answer<T>(response: Response): Promise<T> {
  if (response.ok) return (await response.json()) as T;
  let message = 'request failed';
  try {
    message =
      ((await response.json()) as { error?: { message?: string } }).error?.message ?? message;
  } catch {
    // no JSON in the answer
  }
  throw new Error(`YouTube API ${response.status}: ${message}`);
}

export async function uploadVideo(
  fetchImpl: FetchLike,
  token: string,
  resource: ReturnType<typeof videoResource>,
  film: Blob,
): Promise<{ id: string; privacyStatus: string }> {
  const start = await fetchImpl(UPLOAD, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json; charset=UTF-8',
      'X-Upload-Content-Type': 'video/mp4',
      'X-Upload-Content-Length': String(film.size),
    },
    body: JSON.stringify(resource),
  });
  if (!start.ok) await answer(start);
  const target = new URL(start.headers.get('location') ?? 'about:blank');
  if (target.protocol !== 'https:' || !target.hostname.endsWith('.googleapis.com'))
    throw new Error('YouTube gave no upload address');
  const done = await answer<{ id?: string; status?: { privacyStatus?: string } }>(
    await fetchImpl(target.href, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'video/mp4' },
      body: film,
    }),
  );
  if (!done.id) throw new Error('YouTube took the film but named no video');
  return { id: done.id, privacyStatus: done.status?.privacyStatus ?? 'unknown' };
}

/** Changes only the text of the About section. Returns the text that was there before. */
export async function setDescription(
  fetchImpl: FetchLike,
  token: string,
  channelId: string,
  description: string,
): Promise<string> {
  const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
  type Channel = { id: string; brandingSettings: { channel: Record<string, unknown> } };
  const now = await answer<{ items?: Channel[] }>(
    await fetchImpl(`${API}/channels?part=brandingSettings&id=${encodeURIComponent(channelId)}`, {
      headers,
    }),
  );
  const channel = now.items?.[0]?.brandingSettings.channel;
  if (!channel) throw new Error(`channel ${channelId} not found`);
  // An update wipes every setting it does not name, so country and keywords go back in.
  await answer(
    await fetchImpl(`${API}/channels?part=brandingSettings`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({
        id: channelId,
        brandingSettings: { channel: { ...channel, description } },
      }),
    }),
  );
  return String(channel.description ?? '');
}
