import { expect, test } from 'vitest';
import {
  fillPlaylist,
  filmSeconds,
  setDescription,
  tooSoon,
  translate,
  type UploadMeta,
  uploadVideo,
  videoResource,
} from './publish';

const meta: UploadMeta = {
  title: 'Slowest wins',
  description: 'Three marbles.',
  tags: ['marble'],
  category: 'Unterhaltung',
  language: 'Englisch',
  madeForKids: false,
  alteredContent: true,
  visibility: 'public',
};
const json = (body: unknown, init?: ResponseInit) => new Response(JSON.stringify(body), init);

test('the AI label and the audience always reach YouTube', () => {
  expect(videoResource(meta)).toMatchObject({
    snippet: { title: 'Slowest wins', categoryId: '24', defaultLanguage: 'en' },
    status: {
      privacyStatus: 'public',
      selfDeclaredMadeForKids: false,
      containsSyntheticMedia: true,
    },
  });
  const { alteredContent: _, ...without } = meta;
  expect(() => videoResource(without as UploadMeta)).toThrow(/alteredContent/);
  expect(() => videoResource({ ...meta, paidPromotion: true })).toThrow(/owner/);
  expect(() => videoResource({ ...meta, category: 'Quatsch' })).toThrow(/no API code/);
});

test('a scheduled film stays private until YouTube opens it', () => {
  expect(videoResource(meta, '2027-01-02T18:00:00.000Z').status).toMatchObject({
    privacyStatus: 'private',
    publishAt: '2027-01-02T18:00:00.000Z',
  });
});

test('a second film within 20 hours is refused', () => {
  const now = new Date('2026-12-28T12:00:00Z');
  const film = (publishedAt: string) => [{ title: 'Cat', publishedAt }];
  expect(tooSoon(film('2026-12-28T09:00:00Z'), now)).toBe('Cat');
  expect(tooSoon(film('2026-12-27T15:00:00Z'), now)).toBeUndefined();
});

test('the film goes to the address YouTube names, and only to Google', async () => {
  const calls: string[] = [];
  const upload = (location: string) =>
    uploadVideo(
      async (url, init) => {
        calls.push(`${init?.method} ${new URL(url).hostname}`);
        return init?.method === 'POST'
          ? new Response(null, { headers: { location } })
          : json({ id: 'abc', status: { privacyStatus: 'public' } });
      },
      'token',
      videoResource(meta),
      new Blob(['film']),
    );
  expect(await upload('https://www.googleapis.com/upload/x')).toEqual({
    id: 'abc',
    privacyStatus: 'public',
  });
  calls.length = 0;
  await expect(upload('https://evil.example/x')).rejects.toThrow(/no upload address/);
  expect(calls).toEqual(['POST www.googleapis.com']);
});

test('a new channel text keeps country and keywords', async () => {
  let sent: unknown;
  const before = await setDescription(
    async (_url, init) => {
      if (init?.method !== 'PUT')
        return json({
          items: [
            { id: 'UC1', brandingSettings: { channel: { country: 'DE', description: 'old' } } },
          ],
        });
      sent = JSON.parse(String(init.body));
      return json({});
    },
    'token',
    'UC1',
    'new',
  );
  expect(before).toBe('old');
  expect(sent).toEqual({
    id: 'UC1',
    brandingSettings: { channel: { country: 'DE', description: 'new' } },
  });
});

test('channel keywords go out in one line, phrases in quotes', async () => {
  let sent = '';
  const api = async (_url: string, init?: RequestInit) => {
    if (init?.method === 'PUT') sent = String(init.body);
    return json({ items: [{ id: 'UC1', brandingSettings: { channel: {} } }] });
  };
  await setDescription(api, 't', 'UC1', 'new', ['AI vs AI', 'cat']);
  expect(JSON.parse(sent).brandingSettings.channel.keywords).toBe('"AI vs AI" cat');
  await expect(setDescription(api, 't', 'UC1', 'new', ['x'.repeat(501)])).rejects.toThrow(/500/);
});

const es = { title: 'Gana la más lenta', description: 'Tres canicas.' };

test('translated titles go out with the film, broken ones do not', async () => {
  expect(videoResource(meta)).not.toHaveProperty('localizations');
  const resource = videoResource({ ...meta, localizations: { es } });
  expect(resource).toMatchObject({ localizations: { es } });
  const broken = (code: string, text: object) => () =>
    videoResource({ ...meta, localizations: { [code]: { ...es, ...text } } });
  expect(broken('Spanisch', {})).toThrow(/no language code/);
  expect(broken('es', { title: 'x'.repeat(101) })).toThrow(/100 characters/);
  expect(broken('es', { description: '' })).toThrow(/description/);
  const seen: string[] = [];
  const start = async (url: string) => {
    seen.push(url);
    return json({ error: { message: 'stop' } }, { status: 400 });
  };
  await expect(uploadVideo(start, 't', resource, new Blob(['x']))).rejects.toThrow(/stop/);
  expect(seen[0]).toContain('part=snippet,status,localizations');
});

test('translating a film keeps the languages it already has', async () => {
  const sent: { url: string; body: unknown }[] = [];
  const api = async (url: string, init?: RequestInit) => {
    if (init?.method === 'PUT') sent.push({ url, body: JSON.parse(String(init.body)) });
    const fr = { title: 'Lent', description: 'Trois.' };
    return json({ items: [{ snippet: { defaultLanguage: 'en' }, localizations: { fr } }] });
  };
  expect(await translate(api, 't', 'vid', { es })).toEqual(['fr', 'es']);
  expect(sent).toHaveLength(1);
  expect(sent[0]?.url).toMatch(/videos\?part=snippet,localizations$/);
  expect(sent[0]?.body).toMatchObject({
    id: 'vid',
    localizations: { fr: { title: 'Lent', description: 'Trois.' }, es },
  });
  await expect(translate(async () => json({ items: [] }), 't', 'gone', { es })).rejects.toThrow(
    /not found/,
  );
});

test('a playlist is created once and only gets the films it lacks', async () => {
  const list = { title: 'AI vs AI', description: 'Duels.', episodes: ['002'] };
  const run = async (playlists: object[], there: string[]) => {
    const posts: unknown[] = [];
    const result = await fillPlaylist(
      async (url, init) => {
        if (init?.method === 'POST') {
          posts.push(JSON.parse(String(init.body)));
          return json({ id: 'new' });
        }
        if (url.includes('/playlistItems') && !playlists.length)
          return json({ error: { message: 'cannot be found' } }, { status: 404 });
        return url.includes('/playlistItems')
          ? json({ items: there.map((videoId) => ({ contentDetails: { videoId } })) })
          : json({ items: playlists });
      },
      't',
      list,
      ['a', 'b'],
    );
    return { result, posts };
  };
  const first = await run([], []);
  expect(first.result).toEqual({ id: 'new', added: 2 });
  expect(first.posts[0]).toMatchObject({ status: { privacyStatus: 'public' } });
  const again = await run([{ id: 'old', snippet: { title: 'AI vs AI' } }], ['a']);
  expect(again.result).toEqual({ id: 'old', added: 1 });
  expect(again.posts).toMatchObject([
    { snippet: { playlistId: 'old', resourceId: { videoId: 'b' } } },
  ]);
});

test('a film without a language gets one, and its own texts go back in', async () => {
  let put: { url: string; body: unknown } | undefined;
  const snippet = { title: 'Slowest wins', description: 'Marbles.', tags: ['a'], categoryId: '28' };
  await translate(
    async (url, init) => {
      if (init?.method === 'PUT') put = { url, body: JSON.parse(String(init.body)) };
      return json({ items: [{ snippet: { ...snippet, channelTitle: 'x' } }] });
    },
    't',
    'vid',
    { es },
  );
  expect(put?.url).toMatch(/part=snippet,localizations$/);
  expect(put?.body).toEqual({
    id: 'vid',
    snippet: { ...snippet, defaultLanguage: 'en', defaultAudioLanguage: 'en' },
    localizations: { es },
  });
});

test('the length of a film comes from its own header', () => {
  const short = Buffer.alloc(40);
  short.write('mvhd', 4);
  short.writeUInt32BE(1000, 20);
  short.writeUInt32BE(20_350, 24);
  expect(filmSeconds(short)).toBe(20.35);
  const long = Buffer.alloc(60);
  long.write('mvhd', 4);
  long.writeUInt8(1, 8);
  long.writeUInt32BE(600, 28);
  long.writeBigUInt64BE(9_000n, 32);
  expect(filmSeconds(long)).toBe(15);
  expect(() => filmSeconds(Buffer.alloc(8))).toThrow('length');
});
