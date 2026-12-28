import { expect, test } from 'vitest';
import { setDescription, tooSoon, type UploadMeta, uploadVideo, videoResource } from './publish';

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
