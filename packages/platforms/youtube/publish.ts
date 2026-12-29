/** Publishing through YouTube's official Data API: no browser, no clicks. */
import type { FetchLike } from './client';

const API = 'https://www.googleapis.com/youtube/v3';
const UPLOAD = 'https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=';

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
  /** Title and text in other languages, by language code: { "es": { title, description } }. */
  localizations?: Localizations;
}

export type Localizations = Record<string, { title: string; description: string }>;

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

/** YouTube shows people the title in their own language, if there is one. */
export function checkLocalizations(all: Localizations): Localizations {
  for (const [code, text] of Object.entries(all)) {
    if (!/^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$/.test(code))
      throw new Error(`"${code}" is no language code`);
    if (!text.title?.trim() || text.title.length > 100 || /[<>]/.test(text.title))
      throw new Error(`${code}: title needs 1 to 100 characters without < and >`);
    if (!text.description?.trim()) throw new Error(`${code}: description is missing`);
  }
  return all;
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
    ...(meta.localizations ? { localizations: checkLocalizations(meta.localizations) } : {}),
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

export async function answer<T>(response: Response): Promise<T> {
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
  const start = await fetchImpl(`${UPLOAD}${Object.keys(resource).join(',')}`, {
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

export const jsonHeaders = (token: string) => ({
  Authorization: `Bearer ${token}`,
  'Content-Type': 'application/json',
});

/** Adds translations to a film that is already up and leaves everything else about it alone. */
export async function translate(
  fetchImpl: FetchLike,
  token: string,
  videoId: string,
  localizations: Localizations,
): Promise<string[]> {
  checkLocalizations(localizations);
  const headers = jsonHeaders(token);
  type Snippet = {
    title: string;
    description?: string;
    tags?: string[];
    categoryId: string;
    defaultLanguage?: string;
    defaultAudioLanguage?: string;
  };
  const now = await answer<{ items?: { snippet: Snippet; localizations?: Localizations }[] }>(
    await fetchImpl(`${API}/videos?part=snippet,localizations&id=${encodeURIComponent(videoId)}`, {
      headers,
    }),
  );
  const film = now.items?.[0];
  if (!film) throw new Error(`video ${videoId} not found`);
  // An update replaces the whole list, so what is there already goes back in.
  const all = { ...film.localizations, ...localizations };
  const { title, description, tags, categoryId, defaultLanguage, defaultAudioLanguage } =
    film.snippet;
  // YouTube answers "en" even where no language was ever set, and then refuses translations. So it is always sent, together with
  // the film's own texts, because an update clears what it does not name.
  const snippet = {
    title,
    description: description ?? '',
    tags: tags ?? [],
    categoryId,
    defaultLanguage: defaultLanguage ?? 'en',
    defaultAudioLanguage: defaultAudioLanguage ?? 'en',
  };
  await answer(
    await fetchImpl(`${API}/videos?part=snippet,localizations`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({ id: videoId, snippet, localizations: all }),
    }),
  );
  return Object.keys(all);
}

export interface Playlist {
  title: string;
  description: string;
  /** Episode ids in the order viewers see them. */
  episodes: string[];
}

/** Creates a public playlist once and adds the films it does not have yet. Removes nothing. */
export async function fillPlaylist(
  fetchImpl: FetchLike,
  token: string,
  { title, description }: Playlist,
  videoIds: string[],
): Promise<{ id: string; added: number }> {
  const headers = jsonHeaders(token);
  const post = async (path: string, body: unknown) =>
    answer<{ id: string }>(
      await fetchImpl(`${API}/${path}`, { method: 'POST', headers, body: JSON.stringify(body) }),
    );
  const mine = await answer<{ items?: { id: string; snippet: { title: string } }[] }>(
    await fetchImpl(`${API}/playlists?part=snippet&mine=true&maxResults=50`, { headers }),
  );
  const known = mine.items?.find((p) => p.snippet.title === title)?.id;
  const id =
    known ??
    (
      await post('playlists?part=snippet,status', {
        snippet: { title, description, defaultLanguage: 'en' },
        status: { privacyStatus: 'public' },
      })
    ).id;
  // YouTube answers 404 when a list created a moment ago is asked for its films.
  const there = known
    ? await answer<{ items?: { contentDetails: { videoId: string } }[] }>(
        await fetchImpl(
          `${API}/playlistItems?part=contentDetails&maxResults=50&playlistId=${encodeURIComponent(known)}`,
          { headers },
        ),
      )
    : {};
  const have = new Set(there.items?.map((i) => i.contentDetails.videoId));
  const missing = videoIds.filter((v) => !have.has(v));
  for (const videoId of missing)
    await post('playlistItems?part=snippet', {
      snippet: { playlistId: id, resourceId: { kind: 'youtube#video', videoId } },
    });
  return { id, added: missing.length };
}

/** Changes only the text of the About section, and the keywords if there are any. Returns the text that was there before. */
export async function setDescription(
  fetchImpl: FetchLike,
  token: string,
  channelId: string,
  description: string,
  words: string[] = [],
): Promise<string> {
  // YouTube wants one line, with quotes around keywords of several words, and allows 500 characters.
  const keywords = words.map((w) => (w.includes(' ') ? `"${w}"` : w)).join(' ');
  if (keywords.length > 500)
    throw new Error(`keywords: ${keywords.length} characters, 500 allowed`);
  const headers = jsonHeaders(token);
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
        brandingSettings: {
          channel: { ...channel, description, ...(keywords ? { keywords } : {}) },
        },
      }),
    }),
  );
  return String(channel.description ?? '');
}

/** How long an MP4 is, in seconds, read from its header (mvhd). */
export function filmSeconds(bytes: Uint8Array): number {
  const file = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const at = file.indexOf('mvhd');
  if (at < 0) throw new Error('final.mp4 has no mvhd header, so its length is unknown');
  const long = file.readUInt8(at + 4) === 1;
  const scale = file.readUInt32BE(at + (long ? 24 : 16));
  const units = long ? Number(file.readBigUInt64BE(at + 28)) : file.readUInt32BE(at + 20);
  return units / scale;
}
