import { readFileSync } from 'node:fs';
import { instagramPaths } from '../instagram/paths';
import { ensureToken } from '../promo/auth';
import { readHistory } from '../promo/history';
import { promoPaths } from '../promo/paths';
import { createYouTubeClient, type FetchLike } from '../promo/youtube';
import { collectComments } from './comments';
import { collectInstagramStats } from './instagram';
import { collectPromoStats, type PromoTarget } from './promo';
import { collectTikTokStats } from './tiktok';
import type { DashboardData } from './types';
import { collectYouTubeStats } from './youtube';

export interface CollectDashboardOptions {
  root?: string;
  fetchImpl?: FetchLike;
  now?: () => Date;
  youtubeChannelId?: string;
  getYouTubeToken?: () => Promise<string>;
  readInstagramToken?: () => string;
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
        Boolean(item) && typeof item === 'object' && typeof (item as PromoTarget).videoId === 'string',
    );
  } catch {
    return [];
  }
}

export async function collectDashboard(
  options: CollectDashboardOptions = {},
): Promise<DashboardData> {
  const root = options.root ?? '';
  const fetchImpl = options.fetchImpl ?? fetch;
  const now = options.now ?? (() => new Date());
  const paths = promoPaths(root);

  let youtubeToken: string | null = null;
  let youtubeTokenError: string | null = null;
  try {
    youtubeToken = await (options.getYouTubeToken ?? (() => ensureToken(paths.tokenFile)))();
  } catch (error) {
    youtubeTokenError = safeMessage(error, []);
  }

  let instagramToken = '';
  let instagramTokenError: string | null = null;
  try {
    const read =
      options.readInstagramToken ??
      (() => {
        try {
          return readFileSync(instagramPaths(root).unifiedTokenFile, 'utf8');
        } catch (error) {
          if ((error as NodeJS.ErrnoException).code === 'ENOENT') return '';
          throw error;
        }
      });
    instagramToken = read().trim();
  } catch (error) {
    instagramTokenError = safeMessage(error, []);
  }

  const tokens = [youtubeToken, instagramToken].filter(
    (token): token is string => typeof token === 'string' && token.length > 0,
  );

  const youtubeTask = (async () => {
    if (!youtubeToken) throw new Error(youtubeTokenError ?? 'YouTube token unavailable');
    return collectYouTubeStats({
      token: youtubeToken,
      fetchImpl,
      channelId: options.youtubeChannelId,
    });
  })();

  const instagramTask = (async () => {
    if (instagramTokenError) throw new Error(instagramTokenError);
    return collectInstagramStats({ token: instagramToken, fetchImpl });
  })();

  const promoTask = (async () => {
    const history = readHistory(paths.history);
    const targets = readTargets(paths.targets);
    return collectPromoStats({
      history,
      targets,
      token: youtubeToken,
      client: createYouTubeClient(fetchImpl),
    });
  })();

  const tiktokTask = collectTikTokStats({ root, fetchImpl });

  const commentsTask = collectComments({
    youtubeToken,
    instagramToken,
    fetchImpl,
  });

  const [youtubeResult, instagramResult, promoResult, tiktokResult, commentsResult] =
    await Promise.allSettled([youtubeTask, instagramTask, promoTask, tiktokTask, commentsTask]);

  const redactWarnings = <T extends { warnings: string[] }>(section: T): T => ({
    ...section,
    warnings: section.warnings.map((warning) => safeMessage(warning, tokens)),
  });

  return {
    generatedAt: now().toISOString(),
    cached: false,
    youtube: youtubeResult.status === 'fulfilled' ? redactWarnings(youtubeResult.value) : null,
    instagram:
      instagramResult.status === 'fulfilled' ? redactWarnings(instagramResult.value) : null,
    tiktok: tiktokResult.status === 'fulfilled' ? redactWarnings(tiktokResult.value) : null,
    comments: commentsResult.status === 'fulfilled' ? commentsResult.value : null,
    promo: promoResult.status === 'fulfilled' ? redactWarnings(promoResult.value) : null,
    errors: {
      youtube:
        youtubeResult.status === 'fulfilled'
          ? null
          : safeMessage(youtubeResult.reason, tokens),
      instagram:
        instagramResult.status === 'fulfilled'
          ? null
          : safeMessage(instagramResult.reason, tokens),
      tiktok: tiktokResult.status === 'fulfilled' ? null : safeMessage(tiktokResult.reason, tokens),
      comments:
        commentsResult.status === 'fulfilled'
          ? null
          : safeMessage(commentsResult.reason, tokens),
      promo: promoResult.status === 'fulfilled' ? null : safeMessage(promoResult.reason, tokens),
    },
  };
}
