import { existsSync, readFileSync, statSync } from 'node:fs';
import { episodePaths, resolveEpisodeFolder } from '@youtube-factory/pipeline/episodes/paths';
import { channelAccount } from '../channels/discover';
import { createInstagramClient, type InstagramClient, type InstagramMedia } from './api';
import { ensureTokenStore, fetchMe } from './auth';
import { parseInstagramCaption } from './caption';
import { type FetchLike, MAX_VIDEO_BYTES } from './config';
import {
  appendInstagramHistory,
  episodeHistoryStatus,
  type PublishIntentRecord,
  type PublishRecord,
  readInstagramHistory,
} from './history';
import { instagramPaths } from './paths';
import {
  findCloudflared,
  type QuickTunnelOptions,
  startQuickTunnel,
  startVideoServer,
  type TunnelHandle,
  type VideoServer,
  verifyPublicUrl,
} from './tunnel';

export interface EpisodePreflight {
  episodeId: string;
  slug: string;
  root: string;
  finalPath: string;
  uploadPath: string;
  finalBytes: number;
  caption: string;
  published?: PublishRecord;
  unresolvedIntent?: PublishIntentRecord;
  hasToken: boolean;
  hasCloudflared: boolean;
}

export function preflightEpisode(
  id: string,
  opts: { root?: string; allowRepost?: boolean; checkCloudflared?: () => boolean } = {},
): EpisodePreflight {
  const root = opts.root ?? '';
  const folder = resolveEpisodeFolder(id, root);
  const slug = folder === id ? '' : folder.slice(id.length + 1);
  const paths = episodePaths(id, slug, root);

  if (!existsSync(paths.final)) {
    throw new Error(`missing ${paths.final} - build the episode first`);
  }
  const finalBytes = statSync(paths.final).size;
  if (finalBytes > MAX_VIDEO_BYTES) {
    throw new Error(`${paths.final} is ${finalBytes} bytes; Instagram limit is 300 MB`);
  }
  const caption = parseInstagramCaption(readFileSync(paths.upload, 'utf8'));

  const instagram = instagramPaths(root);
  const history = readInstagramHistory(instagram.history);
  const status = episodeHistoryStatus(history, id);
  if (!opts.allowRepost) {
    if (status.published) {
      throw new Error(
        `episode ${id} already published: ${status.published.permalink || status.published.mediaId}`,
      );
    }
    if (status.unresolvedIntent) {
      const account = channelAccount(root, 'instagram');
      const profile = account ? `@${account}` : 'the channel Instagram profile';
      throw new Error(
        `episode ${id} has an unresolved publish attempt (container ${status.unresolvedIntent.containerId}). Check ${profile}; if the Reel is not there, rerun with --allow-repost.`,
      );
    }
  }

  return {
    episodeId: id,
    slug,
    root,
    finalPath: paths.final,
    uploadPath: paths.upload,
    finalBytes,
    caption,
    published: status.published,
    unresolvedIntent: status.unresolvedIntent,
    hasToken: existsSync(instagram.tokenFile),
    hasCloudflared: (opts.checkCloudflared ?? (() => findCloudflared()))(),
  };
}

export interface PublishDeps {
  fetchImpl?: FetchLike;
  client?: InstagramClient;
  startServer?: (filePath: string, fileName?: string, port?: number) => Promise<VideoServer>;
  startTunnel?: (localUrl: string, opts?: QuickTunnelOptions) => Promise<TunnelHandle>;
  verifyUrl?: (url: string, expectedBytes: number, fetchImpl?: FetchLike) => Promise<void>;
  sleep?: (ms: number) => Promise<void>;
  now?: () => Date;
  pollIntervalMs?: number;
  pollTimeoutMs?: number;
}

export async function publishEpisode(
  preflight: EpisodePreflight,
  deps: PublishDeps = {},
): Promise<PublishRecord> {
  const paths = instagramPaths(preflight.root);
  const fetchImpl = deps.fetchImpl ?? fetch;
  const now = deps.now ?? (() => new Date());
  const client = deps.client ?? createInstagramClient(fetchImpl);
  const startServer = deps.startServer ?? startVideoServer;
  const startTunnel = deps.startTunnel ?? startQuickTunnel;
  const verifyUrl = deps.verifyUrl ?? verifyPublicUrl;
  const sleep =
    deps.sleep ?? ((ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)));
  const pollIntervalMs = deps.pollIntervalMs ?? 5000;
  const pollTimeoutMs = deps.pollTimeoutMs ?? 300_000;

  const token = await ensureTokenStore(paths.tokenFile, fetchImpl, now());

  try {
    await fetchMe(token.accessToken, fetchImpl);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(
      `Instagram token is invalid or revoked - run: npm run instagram:auth (${message})`,
    );
  }

  let server: VideoServer | undefined;
  let tunnel: TunnelHandle | undefined;
  try {
    server = await startServer(preflight.finalPath);
    tunnel = await startTunnel(server.localUrl);
    const videoUrl = new URL(new URL(server.localUrl).pathname, tunnel.publicUrl).toString();
    await verifyUrl(videoUrl, preflight.finalBytes, fetchImpl);

    const containerId = await client.createReelContainer({
      igUserId: token.userId,
      accessToken: token.accessToken,
      videoUrl,
      caption: preflight.caption,
    });

    const deadline = now().getTime() + pollTimeoutMs;
    for (;;) {
      const status = await client.getContainerStatus(containerId, token.accessToken);
      if (status === 'FINISHED') break;
      if (status === 'PUBLISHED') {
        throw new Error(`container ${containerId} is already PUBLISHED`);
      }
      if (status === 'ERROR' || status === 'EXPIRED') {
        throw new Error(`container ${containerId} status ${status}`);
      }
      if (now().getTime() >= deadline) {
        throw new Error(`publish timed out for container ${containerId} while IN_PROGRESS`);
      }
      await sleep(pollIntervalMs);
    }

    appendInstagramHistory(paths.history, [
      {
        kind: 'publish-intent',
        at: now().toISOString(),
        episodeId: preflight.episodeId,
        slug: preflight.slug,
        containerId,
      },
    ]);

    const mediaId = await client.publish(token.userId, containerId, token.accessToken);
    const media: InstagramMedia = await client.getMedia(mediaId, token.accessToken);
    const record: PublishRecord = {
      kind: 'publish',
      at: now().toISOString(),
      episodeId: preflight.episodeId,
      slug: preflight.slug,
      containerId,
      mediaId,
      permalink: media.permalink,
      username: token.username,
      caption: preflight.caption,
      mediaProductType: media.mediaProductType,
      isAiGenerated: media.isAiGenerated === true,
    };
    appendInstagramHistory(paths.history, [record]);

    if (record.mediaProductType !== 'REELS') {
      throw new Error(
        `published media ${mediaId} is ${record.mediaProductType || 'unknown'}, expected REELS - check the Reel on @${token.username}`,
      );
    }
    if (!record.isAiGenerated) {
      throw new Error(
        `AI label was not confirmed on published Reel ${mediaId} - check/delete it in the Instagram app`,
      );
    }
    return record;
  } finally {
    if (tunnel) await tunnel.close();
    if (server) await server.close();
  }
}
