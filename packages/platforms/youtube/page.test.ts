import { expect, test } from 'vitest';
import { dressChannel, setThumbnail } from './page';

const json = (body: unknown) => new Response(JSON.stringify(body));

test('new banner, trailer and rows leave every other setting alone', async () => {
  const sent: { url: string; body: unknown }[] = [];
  const done = await dressChannel(
    async (url, init) => {
      if (url.includes('channelBanners')) return json({ url: 'https://yt/new' });
      if (init?.method) {
        sent.push({ url, body: JSON.parse(String(init.body)) });
        return json({});
      }
      if (url.includes('channelSections'))
        return json({ items: [{ contentDetails: { playlists: ['PL1'] } }] });
      return json({
        items: [
          {
            brandingSettings: {
              channel: { keywords: 'cat', country: 'DE' },
              image: { bannerExternalUrl: 'https://yt/old' },
            },
          },
        ],
      });
    },
    'token',
    'UC1',
    { banner: new Blob(['x']), trailer: 'film', playlists: ['PL1', 'PL2'] },
  );
  expect(done).toEqual(['banner', 'trailer', 'row PL2']);
  expect(sent.map((s) => s.body)).toEqual([
    {
      id: 'UC1',
      brandingSettings: {
        channel: { keywords: 'cat', country: 'DE', unsubscribedTrailer: 'film' },
        image: { bannerExternalUrl: 'https://yt/new' },
      },
    },
    {
      snippet: { type: 'singlePlaylist', position: 1 },
      contentDetails: { playlists: ['PL2'] },
    },
  ]);
});

test('a thumbnail over 2 MB is never sent', async () => {
  const send = async () => {
    throw new Error('sent');
  };
  await expect(setThumbnail(send, 't', 'v', new Blob([new Uint8Array(2_097_153)]))).rejects.toThrow(
    /2 MB/,
  );
});
