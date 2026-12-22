import { mkdirSync, truncateSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { tempDir } from '@youtube-factory/pipeline/testing/temp-dir';
import { describe, expect, it } from 'vitest';
import type { InstagramClient, InstagramMedia, ReelContainerInput } from './api';
import type { FetchLike } from './config';
import type { InstagramHistoryRecord, PublishIntentRecord, PublishRecord } from './history';
import { readInstagramHistory } from './history';
import { preflightEpisode, publishEpisode } from './publish';
import type { TunnelHandle, VideoServer } from './tunnel';

const CAPTION = 'Gott sprach: Noah. Pump mir eine Arche.\nPredigt 001';

interface Fixture {
  root: string;
  finalPath: string;
  tokenFile: string;
  historyFile: string;
}

function makeFixture(
  opts: { caption?: boolean; token?: boolean; withFinal?: boolean } = {},
): Fixture {
  const root = tempDir('ig-publish-');
  const episodeDir = join(root, 'episodes', '001-test');
  mkdirSync(episodeDir, { recursive: true });
  const uploadLines = [
    '# Test Upload Sheet',
    '',
    ...(opts.caption === false
      ? ['## Description', 'hello']
      : [
          '## Instagram Reel',
          '',
          '**Caption:**',
          ...CAPTION.split('\n').map((line) => `> ${line}`),
        ]),
  ];
  writeFileSync(join(episodeDir, 'upload.md'), `${uploadLines.join('\n')}\n`);
  const finalPath = join(episodeDir, 'final.mp4');
  if (opts.withFinal !== false) writeFileSync(finalPath, 'video-bytes');
  const tokenFile = join(root, '.secrets', 'instagram-oauth.json');
  if (opts.token !== false) {
    mkdirSync(dirname(tokenFile), { recursive: true });
    writeFileSync(
      tokenFile,
      JSON.stringify({
        accessToken: 'tok',
        expiresAt: '2099-01-01T00:00:00.000Z',
        userId: 'IG123',
        username: 'pumperpapst',
        scopes: ['instagram_business_basic', 'instagram_business_content_publish'],
      }),
    );
  }
  return {
    root,
    finalPath,
    tokenFile,
    historyFile: join(root, 'content', 'instagram', 'history.jsonl'),
  };
}

function writeHistory(fixture: Fixture, records: InstagramHistoryRecord[]): void {
  mkdirSync(dirname(fixture.historyFile), { recursive: true });
  writeFileSync(
    fixture.historyFile,
    `${records.map((record) => JSON.stringify(record)).join('\n')}\n`,
  );
}

function intentRecord(overrides: Partial<PublishIntentRecord> = {}): PublishIntentRecord {
  return {
    kind: 'publish-intent',
    at: '2026-12-16T10:00:00.000Z',
    episodeId: '001',
    slug: 'test',
    containerId: 'CONTAINER1',
    ...overrides,
  };
}

function publishRecord(overrides: Partial<PublishRecord> = {}): PublishRecord {
  return {
    kind: 'publish',
    at: '2026-12-16T10:01:00.000Z',
    episodeId: '001',
    slug: 'test',
    containerId: 'CONTAINER1',
    mediaId: 'MEDIA1',
    permalink: 'https://www.instagram.com/reel/MEDIA1/',
    username: 'pumperpapst',
    caption: CAPTION,
    mediaProductType: 'REELS',
    isAiGenerated: true,
    ...overrides,
  };
}

describe('preflightEpisode', () => {
  it('reads the episode, caption, token and cloudflared state', () => {
    const fixture = makeFixture();
    const preflight = preflightEpisode('001', {
      root: fixture.root,
      checkCloudflared: () => true,
    });
    expect(preflight).toMatchObject({
      episodeId: '001',
      slug: 'test',
      caption: CAPTION,
      hasToken: true,
      hasCloudflared: true,
    });
    expect(preflight.finalBytes).toBe(Buffer.byteLength('video-bytes'));
    expect(preflight.published).toBeUndefined();
    expect(preflight.unresolvedIntent).toBeUndefined();
  });

  it('reports missing token and cloudflared', () => {
    const fixture = makeFixture({ token: false });
    const preflight = preflightEpisode('001', {
      root: fixture.root,
      checkCloudflared: () => false,
    });
    expect(preflight.hasToken).toBe(false);
    expect(preflight.hasCloudflared).toBe(false);
  });

  it('throws when final.mp4 is missing', () => {
    const fixture = makeFixture({ withFinal: false });
    expect(() => preflightEpisode('001', { root: fixture.root })).toThrow(/missing .*final\.mp4/);
  });

  it('throws when the video exceeds 300 MB', () => {
    const fixture = makeFixture();
    truncateSync(fixture.finalPath, 300 * 1024 * 1024 + 1);
    expect(() => preflightEpisode('001', { root: fixture.root })).toThrow(/300 MB/);
  });

  it('throws when the Instagram caption is missing', () => {
    const fixture = makeFixture({ caption: false });
    expect(() => preflightEpisode('001', { root: fixture.root })).toThrow(
      /Instagram Reel section missing/,
    );
  });

  it('refuses an already published episode unless allowRepost is set', () => {
    const fixture = makeFixture();
    writeHistory(fixture, [publishRecord()]);
    expect(() => preflightEpisode('001', { root: fixture.root })).toThrow(/already published/);
    expect(
      preflightEpisode('001', { root: fixture.root, allowRepost: true }).published?.mediaId,
    ).toBe('MEDIA1');
  });

  it('refuses an unresolved publish intent unless allowRepost is set', () => {
    const fixture = makeFixture();
    writeHistory(fixture, [intentRecord()]);
    expect(() => preflightEpisode('001', { root: fixture.root })).toThrow(
      /unresolved publish attempt/,
    );
    expect(
      preflightEpisode('001', { root: fixture.root, allowRepost: true }).unresolvedIntent
        ?.containerId,
    ).toBe('CONTAINER1');
  });

  it('names the Instagram account from channel.json in an unresolved intent error', () => {
    const fixture = makeFixture();
    writeFileSync(
      join(fixture.root, 'channel.json'),
      JSON.stringify({
        slug: 'custom-channel',
        name: 'Custom',
        handle: '@fallback',
        instagram: { account: 'customaccount', status: 'done' },
      }),
    );
    writeHistory(fixture, [intentRecord()]);
    let message = '';
    try {
      preflightEpisode('001', { root: fixture.root });
    } catch (error) {
      message = error instanceof Error ? error.message : String(error);
    }
    expect(message).toContain('@customaccount');
    expect(message).not.toContain('@pumperpapst');
  });
});

interface Harness {
  deps: Parameters<typeof publishEpisode>[1];
  events: string[];
  containerInputs: ReelContainerInput[];
  publishedContainers: string[];
  verifiedUrls: Array<{ url: string; bytes: number }>;
  setStatuses: (statuses: string[]) => void;
  setPublishError: (error: Error | undefined) => void;
  setMedia: (media: InstagramMedia) => void;
  tokensUsed: string[];
}

function makeHarness(): Harness {
  const events: string[] = [];
  const containerInputs: ReelContainerInput[] = [];
  const publishedContainers: string[] = [];
  const verifiedUrls: Array<{ url: string; bytes: number }> = [];
  const tokensUsed: string[] = [];
  let statuses = ['IN_PROGRESS', 'FINISHED'];
  let publishError: Error | undefined;
  let media: InstagramMedia = {
    id: 'MEDIA1',
    permalink: 'https://instagram.com/reel/x',
    mediaProductType: 'REELS',
    isAiGenerated: true,
  };
  let current = new Date('2026-12-16T10:00:00Z');

  const server: VideoServer = {
    localUrl: 'http://127.0.0.1:5555/v/tok/final.mp4',
    close: async () => {
      events.push('server-close');
    },
  };
  const tunnel: TunnelHandle = {
    publicUrl: 'https://abc.trycloudflare.com',
    close: async () => {
      events.push('tunnel-close');
    },
  };
  const client: InstagramClient = {
    async createReelContainer(input) {
      events.push('create');
      containerInputs.push(input);
      return 'CONTAINER1';
    },
    async getContainerStatus(_containerId, accessToken) {
      events.push('status');
      tokensUsed.push(accessToken);
      return statuses.shift() as never;
    },
    async publish(_igUserId, containerId, accessToken) {
      events.push('publish');
      tokensUsed.push(accessToken);
      if (publishError) throw publishError;
      publishedContainers.push(containerId);
      return 'MEDIA1';
    },
    async getMedia(_mediaId, accessToken) {
      events.push('media');
      tokensUsed.push(accessToken);
      return media;
    },
  };

  const deps: NonNullable<Parameters<typeof publishEpisode>[1]> = {
    client,
    fetchImpl: async (url) => {
      if (url.includes('/me')) {
        return new Response(JSON.stringify({ user_id: 'IG123', username: 'pumperpapst' }), {
          status: 200,
        });
      }
      throw new Error(`unexpected fetch ${url}`);
    },
    startServer: async () => {
      events.push('server-start');
      return server;
    },
    startTunnel: async () => {
      events.push('tunnel-start');
      return tunnel;
    },
    verifyUrl: async (url, bytes) => {
      events.push('verify');
      verifiedUrls.push({ url, bytes });
    },
    sleep: async (ms) => {
      events.push('sleep');
      current = new Date(current.getTime() + ms);
    },
    now: () => current,
    pollIntervalMs: 5,
    pollTimeoutMs: 15,
  };

  return {
    deps,
    events,
    containerInputs,
    publishedContainers,
    verifiedUrls,
    tokensUsed,
    setStatuses: (next) => {
      statuses = next;
    },
    setPublishError: (error) => {
      publishError = error;
    },
    setMedia: (next) => {
      media = next;
    },
  };
}

function run(preflight: ReturnType<typeof preflightEpisode>, harness: Harness) {
  return publishEpisode(preflight, harness.deps);
}

describe('publishEpisode', () => {
  it('starts the tunnel, creates a Reel with the AI label, publishes, records history and cleans up', async () => {
    const fixture = makeFixture();
    const preflight = preflightEpisode('001', { root: fixture.root });
    const harness = makeHarness();

    const record = await run(preflight, harness);

    expect(harness.verifiedUrls).toEqual([
      { url: 'https://abc.trycloudflare.com/v/tok/final.mp4', bytes: preflight.finalBytes },
    ]);
    expect(harness.containerInputs).toEqual([
      {
        igUserId: 'IG123',
        accessToken: 'tok',
        videoUrl: 'https://abc.trycloudflare.com/v/tok/final.mp4',
        caption: CAPTION,
      },
    ]);
    expect(harness.publishedContainers).toEqual(['CONTAINER1']);
    expect(record).toMatchObject({
      kind: 'publish',
      episodeId: '001',
      slug: 'test',
      containerId: 'CONTAINER1',
      mediaId: 'MEDIA1',
      permalink: 'https://instagram.com/reel/x',
      username: 'pumperpapst',
      caption: CAPTION,
      mediaProductType: 'REELS',
      isAiGenerated: true,
    });
    const history = readInstagramHistory(fixture.historyFile);
    expect(history.map((item) => item.kind)).toEqual(['publish-intent', 'publish']);
    expect(history[0]).toMatchObject({ episodeId: '001', containerId: 'CONTAINER1' });
    expect(history[1]).toEqual(record);
    expect(harness.events.slice(-2)).toEqual(['tunnel-close', 'server-close']);
  });

  it('does not publish or record on container ERROR', async () => {
    const fixture = makeFixture();
    const preflight = preflightEpisode('001', { root: fixture.root });
    const harness = makeHarness();
    harness.setStatuses(['ERROR']);

    await expect(run(preflight, harness)).rejects.toThrow(/container CONTAINER1 status ERROR/);
    expect(readInstagramHistory(fixture.historyFile)).toEqual([]);
    expect(harness.publishedContainers).toEqual([]);
    expect(harness.events.slice(-2)).toEqual(['tunnel-close', 'server-close']);
  });

  it('times out without publishing when the container never finishes', async () => {
    const fixture = makeFixture();
    const preflight = preflightEpisode('001', { root: fixture.root });
    const harness = makeHarness();
    harness.setStatuses(['IN_PROGRESS', 'IN_PROGRESS', 'IN_PROGRESS', 'IN_PROGRESS']);

    await expect(run(preflight, harness)).rejects.toThrow(/timed out.*CONTAINER1/i);
    expect(readInstagramHistory(fixture.historyFile)).toEqual([]);
    expect(harness.publishedContainers).toEqual([]);
    expect(harness.events.slice(-2)).toEqual(['tunnel-close', 'server-close']);
  });

  it('leaves an unresolved intent when media_publish rejects', async () => {
    const fixture = makeFixture();
    const preflight = preflightEpisode('001', { root: fixture.root });
    const harness = makeHarness();
    harness.setPublishError(new Error('publish failed'));

    await expect(run(preflight, harness)).rejects.toThrow(/publish failed/);
    const history = readInstagramHistory(fixture.historyFile);
    expect(history).toHaveLength(1);
    expect(history[0]).toMatchObject({ kind: 'publish-intent', containerId: 'CONTAINER1' });
    expect(harness.events.slice(-2)).toEqual(['tunnel-close', 'server-close']);
  });

  it('records the publish but rejects when the AI label is not confirmed', async () => {
    const fixture = makeFixture();
    const preflight = preflightEpisode('001', { root: fixture.root });
    const harness = makeHarness();
    harness.setMedia({
      id: 'MEDIA1',
      permalink: 'https://instagram.com/reel/x',
      mediaProductType: 'REELS',
      isAiGenerated: false,
    });

    await expect(run(preflight, harness)).rejects.toThrow(/AI label.*Instagram app/i);
    const history = readInstagramHistory(fixture.historyFile);
    expect(history.map((item) => item.kind)).toEqual(['publish-intent', 'publish']);
    expect(history[1]).toMatchObject({ mediaId: 'MEDIA1', isAiGenerated: false });
    expect(harness.events.slice(-2)).toEqual(['tunnel-close', 'server-close']);
  });

  it('records the publish but rejects when the media is not a REEL', async () => {
    const fixture = makeFixture();
    const preflight = preflightEpisode('001', { root: fixture.root });
    const harness = makeHarness();
    harness.setMedia({
      id: 'MEDIA1',
      permalink: 'https://instagram.com/reel/x',
      mediaProductType: 'VIDEO',
      isAiGenerated: true,
    });

    await expect(run(preflight, harness)).rejects.toThrow(/expected REELS/);
    const history = readInstagramHistory(fixture.historyFile);
    expect(history[1]).toMatchObject({ mediaProductType: 'VIDEO', isAiGenerated: true });
  });

  it('validates a fresh token with /me before starting the server or tunnel', async () => {
    const fixture = makeFixture();
    const preflight = preflightEpisode('001', { root: fixture.root });
    const harness = makeHarness();
    const fetched: string[] = [];
    const fetchImpl: FetchLike = async (url) => {
      fetched.push(url);
      return new Response(JSON.stringify({ user_id: 'IG123', username: 'pumperpapst' }), {
        status: 200,
      });
    };
    const record = await publishEpisode(preflight, { ...harness.deps, fetchImpl });
    expect(record.mediaId).toBe('MEDIA1');
    expect(fetched).toEqual(['https://graph.instagram.com/v25.0/me?fields=user_id,username']);
    expect(harness.events[0]).toBe('server-start');
  });

  it('fails before starting the server or tunnel when token validation returns 401', async () => {
    const fixture = makeFixture();
    const preflight = preflightEpisode('001', { root: fixture.root });
    const harness = makeHarness();
    const fetchImpl: FetchLike = async () =>
      new Response(JSON.stringify({ error: { message: 'Invalid OAuth access token' } }), {
        status: 401,
      });

    await expect(publishEpisode(preflight, { ...harness.deps, fetchImpl })).rejects.toThrow(
      /npm run instagram:auth/,
    );
    expect(harness.events).toEqual([]);
    expect(readInstagramHistory(fixture.historyFile)).toEqual([]);
  });

  it('refreshes a near-expiry token, saves it and uses the new token', async () => {
    const fixture = makeFixture();
    writeFileSync(
      fixture.tokenFile,
      JSON.stringify({
        accessToken: 'old-token',
        expiresAt: '2026-12-19T10:00:00.000Z',
        userId: 'IG123',
        username: 'pumperpapst',
        scopes: ['instagram_business_basic', 'instagram_business_content_publish'],
      }),
    );
    const preflight = preflightEpisode('001', { root: fixture.root });
    const harness = makeHarness();
    const fetched: string[] = [];
    const fetchImpl: FetchLike = async (url) => {
      fetched.push(url);
      if (url.startsWith('https://graph.instagram.com/refresh_access_token')) {
        return new Response(JSON.stringify({ access_token: 'new-token', expires_in: 5184000 }), {
          status: 200,
        });
      }
      if (url.includes('/me')) {
        return new Response(JSON.stringify({ user_id: 'IG123', username: 'pumperpapst' }), {
          status: 200,
        });
      }
      throw new Error(`unexpected fetch ${url}`);
    };
    const record = await publishEpisode(preflight, { ...harness.deps, fetchImpl });
    expect(record.mediaId).toBe('MEDIA1');
    expect(harness.containerInputs[0].accessToken).toBe('new-token');
    expect(harness.tokensUsed).toContain('new-token');
    expect(fetched.some((url) => url.includes('/me'))).toBe(true);
    const saved = JSON.parse((await import('node:fs')).readFileSync(fixture.tokenFile, 'utf8')) as {
      accessToken: string;
    };
    expect(saved.accessToken).toBe('new-token');
  });
});
