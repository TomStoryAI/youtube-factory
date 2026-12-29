import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import {
  assertSharedSecretsMigrated,
  DEFAULT_SHARED_SECRETS_DIR,
  LEGACY_SHARED_SECRETS_DIR,
} from '../channels/config';
import { loadProjectChannel } from '../channels/discover';
import type { ChannelInfo } from '../channels/types';
import { collectInstagramChromeComments } from '../comments/instagram-chrome';
import { instagramTokenFile, youtubeOwnTokenFile } from '../paths';
import { readHistory } from '../promo/history';
import { promoPaths } from '../promo/paths';
import { ensureToken } from '../youtube/auth';
import { createYouTubeClient, type FetchLike } from '../youtube/client';
import { collectComments } from './comments';
import { collectInstagramStats } from './instagram';
import { collectPromoStats, type PromoTarget } from './promo';
import { collectTikTokStats } from './tiktok';
import type { DashboardData } from './types';
import { collectYouTubeStats } from './youtube';

export interface CollectDashboardOptions {
  channel: ChannelInfo;
  fetchImpl?: FetchLike;
  now?: () => Date;
  getYouTubeToken?: () => Promise<string>;
  readInstagramToken?: () => string;
  /** Without an Instagram token, comments are read in the Chrome window on this port. */
  instagramCdpPort?: string;
  /** Default: DEFAULT_SHARED_SECRETS_DIR. */
  sharedSecretsDir?: string;
  /** Old factory secrets path used only for the migration hint. */
  legacySharedSecretsDir?: string;
}

function safeMessage(error: unknown, tokens: string[]): string {
  const base = error instanceof Error ? error.message : String(error);
  return tokens.reduce(
    (message, token) => (token ? message.replaceAll(token, '[redacted]') : message),
    base,
  );
}

function readTargets(path: string): PromoTarget[] {
  try {
    const raw = JSON.parse(readFileSync(path, 'utf8')) as unknown;
    if (!Array.isArray(raw)) return [];
    return raw.filter(
      (item): item is PromoTarget =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as PromoTarget).videoId === 'string',
    );
  } catch {
    return [];
  }
}

function defaultYouTubeTokenGetter(
  root: string,
  sharedSecretsDir: string,
  legacySharedSecretsDir: string,
): () => Promise<string> {
  return () => {
    const envFile = process.env.YOUTUBE_TOKEN_FILE?.trim();
    if (envFile) return ensureToken(envFile);
    const own = youtubeOwnTokenFile(root);
    if (existsSync(own)) return ensureToken(own);
    assertSharedSecretsMigrated(sharedSecretsDir, legacySharedSecretsDir);
    return ensureToken(join(sharedSecretsDir, 'youtube-oauth.json'));
  };
}

function defaultInstagramTokenReader(root: string): () => string {
  return () => {
    try {
      return readFileSync(instagramTokenFile(root), 'utf8');
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return '';
      throw error;
    }
  };
}

export async function collectDashboard(options: CollectDashboardOptions): Promise<DashboardData> {
  const channel = options.channel;
  const root = channel.projectRoot;
  const caps = channel.capabilities;
  const shared = options.sharedSecretsDir ?? DEFAULT_SHARED_SECRETS_DIR;
  const legacyShared = options.legacySharedSecretsDir ?? LEGACY_SHARED_SECRETS_DIR;
  const fetchImpl = options.fetchImpl ?? fetch;
  const now = options.now ?? (() => new Date());
  const paths = promoPaths(root);

  let youtubeToken: string | null = null;
  let youtubeTokenError: string | null = null;
  if (caps.youtube) {
    try {
      youtubeToken = await (
        options.getYouTubeToken ?? defaultYouTubeTokenGetter(root, shared, legacyShared)
      )();
    } catch (error) {
      youtubeTokenError = safeMessage(error, []);
    }
  }

  let instagramToken = '';
  let instagramTokenError: string | null = null;
  if (caps.instagram) {
    try {
      instagramToken = (options.readInstagramToken ?? defaultInstagramTokenReader(root))().trim();
    } catch (error) {
      instagramTokenError = safeMessage(error, []);
    }
  }

  const tokens = [youtubeToken, instagramToken].filter(
    (token): token is string => typeof token === 'string' && token.length > 0,
  );

  const youtubeTask = caps.youtube
    ? (async () => {
        if (!youtubeToken) throw new Error(youtubeTokenError ?? 'YouTube token unavailable');
        return collectYouTubeStats({
          token: youtubeToken,
          fetchImpl,
          channelId: channel.config.youtube?.channelId ?? '',
        });
      })()
    : null;

  const instagramAccount = (channel.config.instagram?.account ?? '').trim().replace(/^@/, '');
  const instagramTask = caps.instagram
    ? (async () => {
        if (instagramTokenError) throw new Error(instagramTokenError);
        return collectInstagramStats({
          token: instagramToken,
          fetchImpl,
          accountUsername: instagramAccount,
        });
      })()
    : null;

  const promoTask = caps.promo
    ? (async () => {
        const history = readHistory(paths.history);
        const targets = readTargets(paths.targets);
        return collectPromoStats({
          history,
          targets,
          token: youtubeToken,
          client: createYouTubeClient(fetchImpl),
        });
      })()
    : null;

  const tiktokAccount = (channel.config.tiktok?.account ?? '').trim().replace(/^@/, '');
  const tiktokTask = caps.tiktok
    ? collectTikTokStats({ root, account: tiktokAccount, fetchImpl })
    : null;

  const commentsTask = collectComments({
    youtubeToken,
    instagramToken,
    channelId: channel.config.youtube?.channelId ?? '',
    tiktokAccount,
    instagramAccount,
    enabled: { youtube: caps.youtube, instagram: caps.instagram, tiktok: caps.tiktok },
    root,
    fetchImpl,
    instagramCollector: options.instagramCdpPort
      ? () =>
          collectInstagramChromeComments({
            port: String(options.instagramCdpPort),
            account: instagramAccount,
          })
      : undefined,
  });

  const [youtubeResult, instagramResult, promoResult, tiktokResult, commentsResult] =
    await Promise.allSettled([
      youtubeTask ?? Promise.resolve(null),
      instagramTask ?? Promise.resolve(null),
      promoTask ?? Promise.resolve(null),
      tiktokTask ?? Promise.resolve(null),
      commentsTask,
    ]);

  const redactWarnings = <T extends { warnings: string[] }>(section: T): T => ({
    ...section,
    warnings: section.warnings.map((warning) => safeMessage(warning, tokens)),
  });

  return {
    generatedAt: now().toISOString(),
    cached: false,
    youtube:
      youtubeResult.status === 'fulfilled' && youtubeResult.value
        ? redactWarnings(youtubeResult.value)
        : null,
    instagram:
      instagramResult.status === 'fulfilled' && instagramResult.value
        ? redactWarnings(instagramResult.value)
        : null,
    tiktok:
      tiktokResult.status === 'fulfilled' && tiktokResult.value
        ? redactWarnings(tiktokResult.value)
        : null,
    comments: commentsResult.status === 'fulfilled' ? commentsResult.value : null,
    promo:
      promoResult.status === 'fulfilled' && promoResult.value
        ? redactWarnings(promoResult.value)
        : null,
    errors: {
      youtube:
        youtubeResult.status === 'rejected' ? safeMessage(youtubeResult.reason, tokens) : null,
      instagram:
        instagramResult.status === 'rejected' ? safeMessage(instagramResult.reason, tokens) : null,
      tiktok: tiktokResult.status === 'rejected' ? safeMessage(tiktokResult.reason, tokens) : null,
      comments:
        commentsResult.status === 'rejected' ? safeMessage(commentsResult.reason, tokens) : null,
      promo: promoResult.status === 'rejected' ? safeMessage(promoResult.reason, tokens) : null,
    },
  };
}

export async function collectForProject(
  projectRoot: string,
  options: Omit<CollectDashboardOptions, 'channel'> = {},
): Promise<DashboardData> {
  return collectDashboard({ channel: loadProjectChannel(resolve(projectRoot)), ...options });
}
