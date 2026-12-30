/**
 * Publishes a finished episode through YouTube's official API. Runs in the channel folder:
 *   npm run episode:release -- <id> [--check] [--second]
 *   npm run episode:release -- --about      puts "description" and "keywords" of channel.json on the channel page
 *   npm run episode:release -- <id> --titles   adds the "localizations" of upload.json to a film that is up
 *   npm run episode:release -- <id> --thumbnail  puts work/thumbnail.jpg on a film that is up
 *   npm run episode:release -- --covers     sends every new or changed work/thumbnail.jpg of the films that are public
 *   npm run episode:release -- --look       banner (assets.banner), "trailer" and the playlists as rows of the start page
 *   npm run episode:release -- --playlists  creates and fills the "playlists" of channel.json
 * A film needs work/bet.json with "fresh", and other ingredients than the channel's last three films.
 * With "covers": true in channel.json a film without work/thumbnail.jpg does not go out.
 * On a channel with content/taste.json the blind judge must have passed look and sound of this very file (npm run senses).
 * A film shorter than "minSeconds" of channel.json does not go out.
 * --check stops before anything is sent. --second allows a second film within 20 hours.
 * The owner connects a channel once: npm run youtube:auth -w @youtube-factory/platforms -- <slug>
 */
import { createHash } from 'node:crypto';
import { existsSync, openAsBlob, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { discoverChannels } from '../channels/discover';
import { interchangeable, parseBet } from '../manager/loop';
import { redactSecrets } from '../security/redact';
import { assertYoutubeChannelId, resolveUploadChannel } from '../tools/channel/upload-guard.mjs';
import { filmHash, sensesFaults } from '../tools/lab/rules.mjs';
import { checkMetaVisibility } from '../tools/youtube-upload/schedule.mjs';
import { ensureToken } from '../youtube/auth';
import { createYouTubeClient } from '../youtube/client';
import { channelYouTubeTokenFile, verifyGrantedChannel } from '../youtube/oauth-grant';
import { type CoverRecord, coverJob, dressChannel, setThumbnail } from '../youtube/page';
import {
  fillPlaylist,
  filmSeconds,
  type Playlist,
  setDescription,
  tooSoon,
  translate,
  type UploadMeta,
  uploadVideo,
  videoResource,
} from '../youtube/publish';

async function main(): Promise<void> {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      about: { type: 'boolean' },
      titles: { type: 'boolean' },
      playlists: { type: 'boolean' },
      look: { type: 'boolean' },
      thumbnail: { type: 'boolean' },
      covers: { type: 'boolean' },
      check: { type: 'boolean' },
      second: { type: 'boolean' },
      force: { type: 'boolean' },
    },
  });
  const slug = resolveUploadChannel({ cwd: process.cwd(), env: process.env });
  const channel = discoverChannels().channels.find((c) => c.slug === slug);
  const channelId = channel?.config.youtube?.channelId;
  if (!channel || !channelId) throw new Error(`${slug} has no youtube.channelId in channel.json`);
  const tokenFile = channelYouTubeTokenFile(channel);
  const login = async () => {
    if (!existsSync(tokenFile))
      throw new Error(
        `${slug} is not connected: npm run youtube:auth -w @youtube-factory/platforms -- ${slug}`,
      );
    const token = await ensureToken(tokenFile);
    await verifyGrantedChannel(fetch, token, channelId);
    return token;
  };

  if (values.about) {
    const { description: text, keywords } = channel.config as {
      description?: string;
      keywords?: string[];
    };
    if (!text) throw new Error('channel.json has no description');
    const before = await setDescription(fetch, await login(), channelId, text, keywords);
    console.log(`before: ${before}\nnow:    ${text}`);
    return;
  }

  const released = (episode: string) => {
    const folder = readdirSync('episodes').find((n) => n.startsWith(`${episode}-`));
    const file = join('episodes', folder ?? '', 'work', 'release.json');
    if (!folder || !existsSync(file)) throw new Error(`episode ${episode} is not released yet`);
    const { videoId } = JSON.parse(readFileSync(file, 'utf8')) as { videoId?: string };
    if (!videoId) throw new Error(`${file} names no video`);
    return { folder, videoId };
  };
  if (values.thumbnail) {
    if (!positionals[0]) throw new Error('usage: npm run episode:release -- <id> --thumbnail');
    const { folder, videoId } = released(positionals[0]);
    const image = await openAsBlob(join('episodes', folder, 'work', 'thumbnail.jpg'));
    await setThumbnail(fetch, await login(), videoId, image);
    console.log(`thumbnail set: https://www.youtube.com/shorts/${videoId}`);
    return;
  }
  if (values.covers) {
    let token = '';
    for (const folder of readdirSync('episodes').sort()) {
      const [image, file] = ['thumbnail.jpg', 'release.json'].map((n) =>
        join('episodes', folder, 'work', n),
      ) as [string, string];
      if (!existsSync(file)) continue;
      const record = JSON.parse(readFileSync(file, 'utf8')) as CoverRecord & {
        videoId: string;
        gone?: string;
      };
      if (record.gone) continue;
      if (!existsSync(image)) {
        console.log(`${folder}: NO COVER`);
        continue;
      }
      const hash = createHash('sha256').update(readFileSync(image)).digest('hex').slice(0, 16);
      const job = coverJob(record, hash, new Date());
      if (job === 'set' && !values.check) {
        token ||= await login();
        try {
          await setThumbnail(fetch, token, record.videoId, await openAsBlob(image));
        } catch (error) {
          // One film that is gone must not stop the others.
          const why = error instanceof Error ? error.message : String(error);
          console.error(`${folder}: FAILED ${redactSecrets(why)}`);
          process.exitCode = 1;
          continue;
        }
        record.cover = { hash, at: new Date().toISOString() };
        writeFileSync(file, `${JSON.stringify(record, null, 2)}\n`);
      }
      console.log(`${folder}: ${job}`);
    }
    return;
  }
  if (values.playlists || values.look) {
    const lists = (channel.config as { playlists?: Playlist[] }).playlists;
    if (!lists?.length) throw new Error('channel.json has no playlists');
    const films = lists.map((list) => list.episodes.map((e) => released(e).videoId));
    const { trailer, assets } = channel.config as {
      trailer?: string;
      assets?: { banner?: string };
    };
    const film = values.look && trailer ? released(trailer).videoId : undefined;
    const token = await login();
    const ids: string[] = [];
    for (const [i, list] of lists.entries()) {
      const { id, added } = await fillPlaylist(fetch, token, list, films[i] ?? []);
      console.log(`${list.title}: ${added} added, https://www.youtube.com/playlist?list=${id}`);
      ids.push(id);
    }
    if (values.look) {
      // Paths in channel.json start at the repo root, this command runs in channels/<slug>.
      const banner = assets?.banner && (await openAsBlob(join('..', '..', assets.banner)));
      const done = await dressChannel(fetch, token, channelId, {
        ...(banner ? { banner } : {}),
        ...(film ? { trailer: film } : {}),
        playlists: ids,
      });
      console.log(`changed: ${done.join(', ') || 'nothing'}`);
    }
    return;
  }
  if (values.titles) {
    if (!positionals.length) throw new Error('usage: npm run episode:release -- <id> … --titles');
    const jobs = positionals.map((episode) => {
      const { folder, videoId } = released(episode);
      const text = readFileSync(join('episodes', folder, 'work', 'upload.json'), 'utf8');
      const { localizations } = JSON.parse(text) as UploadMeta;
      if (!localizations) throw new Error(`episode ${episode}: upload.json has no localizations`);
      return { episode, videoId, localizations };
    });
    const token = await login();
    for (const { episode, videoId, localizations } of jobs)
      console.log(episode, (await translate(fetch, token, videoId, localizations)).join(' '));
    return;
  }

  const id = positionals[0];
  if (!id) throw new Error('usage: npm run episode:release -- <id> [--check] [--second]');
  const name = readdirSync('episodes').find((n) => n === id || n.startsWith(`${id}-`));
  if (!name) throw new Error(`episode ${id} not found under episodes/`);
  const dir = join('episodes', name);
  const release = join(dir, 'work', 'release.json');
  if (existsSync(release) && !values.force)
    throw new Error(`already released, see ${release} (--force uploads again)`);
  const meta = JSON.parse(readFileSync(join(dir, 'work', 'upload.json'), 'utf8')) as UploadMeta & {
    channelId?: string;
  };
  assertYoutubeChannelId({ metaChannelId: meta.channelId, channel: channel.config });
  const schedule = checkMetaVisibility(meta, {});
  const resource = videoResource(meta, schedule?.iso);
  const betOf = (episode: string) => {
    const file = join('episodes', episode, 'work', 'bet.json');
    return existsSync(file) ? parseBet(readFileSync(file, 'utf8')) : null;
  };
  const bet = betOf(name);
  if (!bet) throw new Error('no work/bet.json: write the bet before the film goes out');
  const latest = readdirSync('episodes')
    .filter((n) => n !== name && existsSync(join('episodes', n, 'work', 'release.json')))
    .sort()
    .slice(-3)
    .map(betOf)
    .filter((b) => b !== null);
  const twin = interchangeable(bet, latest);
  if (twin) throw new Error(`not going out: ${twin}`);
  if (
    (channel.config as { covers?: boolean }).covers &&
    !existsSync(join(dir, 'work', 'thumbnail.jpg'))
  )
    throw new Error('not going out: no work/thumbnail.jpg, see wiki/vorschaubild.md');
  const film = await openAsBlob(join(dir, 'final.mp4'), { type: 'video/mp4' });
  if (existsSync('content/taste.json')) {
    const sheet = join(dir, 'work', 'senses.json');
    const hash = filmHash(new Uint8Array(await film.arrayBuffer()));
    const faults = sensesFaults(
      existsSync(sheet) ? JSON.parse(readFileSync(sheet, 'utf8')) : undefined,
      hash,
    );
    if (faults.length) throw new Error(`not going out: ${faults.join('; ')}`);
  }
  // The owner's rule for a channel, "minSeconds" in channel.json.
  const { minSeconds = 0 } = channel.config as { minSeconds?: number };
  const seconds = filmSeconds(new Uint8Array(await film.arrayBuffer()));
  if (seconds < minSeconds)
    throw new Error(
      `not going out: ${seconds.toFixed(1)} s long, ${slug} releases nothing below ${minSeconds} s`,
    );
  console.log(
    `${meta.title} (${seconds.toFixed(1)} s, ${(film.size / 1e6).toFixed(1)} MB), ${meta.visibility}`,
  );
  if (values.check) return;

  const token = await login();
  const client = createYouTubeClient();
  const last = tooSoon(
    await client.getVideos(token, await client.getUploadsVideoIds(token, channelId)),
    new Date(),
  );
  if (last && !values.second)
    throw new Error(`one film a day: "${last}" went out less than 20 hours ago`);

  const video = await uploadVideo(fetch, token, resource, film);
  const record = {
    episodeId: id,
    videoId: video.id,
    url: `https://www.youtube.com/watch?v=${video.id}`,
    title: meta.title,
    visibility: meta.visibility,
    channelId,
    releasedAt: new Date().toISOString(),
    ...(schedule ? { publishAt: schedule.iso } : {}),
  };
  // Written before the check: a film that is up must never be uploaded twice.
  const save = () => writeFileSync(release, `${JSON.stringify(record, null, 2)}\n`);
  save();
  if (video.privacyStatus !== resource.status.privacyStatus)
    throw new Error(`${record.url} is up, but ${video.privacyStatus}`);
  if (meta.visibility !== 'public') {
    console.log(`${record.url} is up, ${meta.visibility}`);
    return;
  }
  for (let i = 0; i < 20; i++) {
    const page = `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(record.url)}`;
    const seen = await fetch(page);
    if (seen.ok) {
      const { width, height } = (await seen.json()) as { width: number; height: number };
      if (height > width) record.url = `https://www.youtube.com/shorts/${video.id}`;
      save();
      console.log(`public: ${record.url}`);
      return;
    }
    await new Promise((done) => setTimeout(done, 15_000));
  }
  throw new Error(`${record.url} is up, but strangers cannot see it after five minutes`);
}

main().catch((error) => {
  console.error(redactSecrets(error instanceof Error ? error.message : String(error)));
  process.exitCode = 1;
});
