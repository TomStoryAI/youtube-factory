import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { dirname } from 'node:path';
import {
  type AllAnalytics,
  collectAllAnalytics,
  savedAnalytics,
} from '@youtube-factory/platforms/analytics/all';
import {
  instagramCdpPort,
  replyLinks,
  tiktokCdpPort,
} from '@youtube-factory/platforms/channels/config';
import { discoverChannels } from '@youtube-factory/platforms/channels/discover';
import type { ChannelInfo } from '@youtube-factory/platforms/channels/types';
import { appendReplyHistory } from '@youtube-factory/platforms/comments/history';
import { commentsPaths } from '@youtube-factory/platforms/comments/paths';
import {
  type PostReplyInput,
  type PostReplyResult,
  postCommentReply,
  ReplyValidationError,
} from '@youtube-factory/platforms/comments/reply';
import {
  commentKey,
  type SuggestionComment,
  type SuggestResult,
  suggestComments,
} from '@youtube-factory/platforms/comments/suggest';
import { commentsVoiceFile } from '@youtube-factory/platforms/paths';
import { redactSecrets } from '@youtube-factory/platforms/security/redact';
import { type AllVideos, collectAllVideos } from '@youtube-factory/platforms/stats/all-videos';
import { collectDashboard } from '@youtube-factory/platforms/stats/collect';
import type {
  CommentPlatform,
  DashboardData,
  OpenComment,
} from '@youtube-factory/platforms/stats/types';

export interface DashboardServerOptions {
  channels?: ChannelInfo[];
  channelErrors?: string[];
  collect?: (channel: ChannelInfo) => Promise<DashboardData>;
  collectVideos?: () => Promise<AllVideos>;
  collectInsights?: () => Promise<AllAnalytics>;
  savedInsights?: () => AllAnalytics | null;
  cacheTtlMs?: number;
  now?: () => number;
  pageHtml?: string;
  sharedSecretsDir?: string;
  suggest?: (input: {
    channel: ChannelInfo;
    comments: SuggestionComment[];
    regenerateKeys?: string[];
  }) => Promise<SuggestResult>;
  reply?: (input: PostReplyInput & { channel: ChannelInfo }) => Promise<PostReplyResult>;
}

const INSIGHTS_MAX_AGE_MS = 6 * 3_600_000;
const MAX_BODY_BYTES = 65_536;
const MAX_PERSONA_CHARS = 6000;

class BodyError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function redact(message: string): string {
  return redactSecrets(message);
}

const CONTENT_SECURITY_POLICY =
  "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; " +
  "connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'";

const BASE_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
} as const;

function sendJson(res: ServerResponse, status: number, body: unknown): void {
  res.writeHead(status, {
    ...BASE_HEADERS,
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(body));
}

function methodNotAllowed(res: ServerResponse, allow: string): void {
  res.writeHead(405, {
    Allow: allow,
    'Content-Type': 'text/plain; charset=utf-8',
  });
  res.end('Method Not Allowed');
}

export function readJsonBody(req: IncomingMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    let tooLarge = false;
    let settled = false;
    const finish = (settle: () => void) => {
      if (settled) return;
      settled = true;
      req.off('aborted', onAborted);
      req.off('close', onClose);
      settle();
    };
    const onAborted = () => finish(() => reject(new BodyError(400, 'request aborted')));
    const onClose = () => {
      if (!req.complete) onAborted();
    };
    req.on('aborted', onAborted);
    req.on('close', onClose);
    req.on('data', (chunk) => {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      size += buf.length;
      if (size > MAX_BODY_BYTES) {
        tooLarge = true;
        chunks.length = 0;
        req.resume();
        return;
      }
      if (!tooLarge) chunks.push(buf);
    });
    req.on('end', () => {
      if (tooLarge) {
        finish(() => reject(new BodyError(413, 'request body too large')));
        return;
      }
      const text = Buffer.concat(chunks).toString('utf8');
      if (!text.trim()) {
        finish(() => resolve({}));
        return;
      }
      try {
        const parsed: unknown = JSON.parse(text);
        finish(() => resolve(parsed));
      } catch {
        finish(() => reject(new BodyError(400, 'invalid JSON')));
      }
    });
    req.on('error', (error) => finish(() => reject(error)));
  });
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function nonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function rejectUnsafeRequest(
  req: IncomingMessage,
  res: ServerResponse,
  options: { requireJson?: boolean } = {},
): boolean {
  const host = req.headers.host ?? '';
  const hostname = host.replace(/:\d+$/, '').toLowerCase();
  if (hostname !== '127.0.0.1' && hostname !== 'localhost') {
    sendJson(res, 403, { error: 'forbidden' });
    return true;
  }
  const origin = req.headers.origin;
  if (origin) {
    let originHost = '';
    try {
      originHost = new URL(origin).host;
    } catch {
      originHost = '';
    }
    if (originHost.toLowerCase() !== host.toLowerCase()) {
      sendJson(res, 403, { error: 'forbidden' });
      return true;
    }
  }
  if (options.requireJson) {
    const contentType = String(req.headers['content-type'] ?? '')
      .split(';')[0]
      .trim()
      .toLowerCase();
    if (contentType !== 'application/json') {
      sendJson(res, 415, { error: 'unsupported media type' });
      return true;
    }
  }
  return false;
}

function parseSuggestBody(
  body: unknown,
): { channel: string; regenerate: Record<string, string> } | null {
  if (!isPlainObject(body)) return null;
  if (!nonEmptyString(body.channel)) return null;
  const regenerate: Record<string, string> = {};
  if (body.regenerate !== undefined) {
    if (!isPlainObject(body.regenerate)) return null;
    for (const [key, value] of Object.entries(body.regenerate)) {
      if (typeof value !== 'string') return null;
      regenerate[key] = value;
    }
  }
  return { channel: body.channel, regenerate };
}

function parseReplyBody(body: unknown): {
  channel: string;
  platform: CommentPlatform;
  id: string;
  text: string;
  suggestion: string;
} | null {
  if (!isPlainObject(body)) return null;
  if (!nonEmptyString(body.channel)) return null;
  const { platform, id, text, suggestion } = body;
  if (platform !== 'youtube' && platform !== 'instagram' && platform !== 'tiktok') return null;
  if (typeof id !== 'string' || !id.trim()) return null;
  if (typeof text !== 'string' || !text.trim()) return null;
  if (suggestion !== undefined && typeof suggestion !== 'string') return null;
  return {
    channel: body.channel,
    platform,
    id,
    text,
    suggestion: typeof suggestion === 'string' ? suggestion : '',
  };
}

function openComments(data: DashboardData): OpenComment[] {
  return [
    ...(data.comments?.youtube?.comments ?? []),
    ...(data.comments?.instagram?.comments ?? []),
    ...(data.comments?.tiktok?.comments ?? []),
  ];
}

export function createDashboardServer(options: DashboardServerOptions = {}): Server {
  const discovered = options.channels
    ? { channels: options.channels, errors: options.channelErrors ?? [] }
    : discoverChannels();
  if (!options.channels) {
    for (const error of discovered.errors) console.error(error);
  }
  const channels = discovered.channels;
  const bySlug = new Map(channels.map((channel) => [channel.slug, channel]));

  const collect =
    options.collect ??
    ((channel: ChannelInfo) =>
      collectDashboard({
        channel,
        sharedSecretsDir: options.sharedSecretsDir,
        instagramCdpPort: instagramCdpPort(channel),
      }));
  const collectVideos =
    options.collectVideos ??
    (() => collectAllVideos({ channels, sharedSecretsDir: options.sharedSecretsDir }));
  const collectInsights =
    options.collectInsights ??
    (() => collectAllAnalytics({ channels, sharedSecretsDir: options.sharedSecretsDir }));
  const savedInsights = options.savedInsights ?? (() => savedAnalytics());
  const cacheTtlMs = options.cacheTtlMs ?? 60_000;
  const now = options.now ?? (() => Date.now());
  const pageHtml =
    options.pageHtml ?? readFileSync(new URL('./page.html', import.meta.url), 'utf8');
  const pageAssets: Record<string, { body: string; contentType: string }> = {
    '/page.css': {
      body: readFileSync(new URL('./page.css', import.meta.url), 'utf8'),
      contentType: 'text/css; charset=utf-8',
    },
    '/page.js': {
      body: readFileSync(new URL('./page.js', import.meta.url), 'utf8'),
      contentType: 'text/javascript; charset=utf-8',
    },
  };
  pageAssets['/insights.js'] = {
    body: readFileSync(new URL('./insights.js', import.meta.url), 'utf8'),
    contentType: 'text/javascript; charset=utf-8',
  };
  const suggestFn =
    options.suggest ??
    ((input: { channel: ChannelInfo; comments: SuggestionComment[]; regenerateKeys?: string[] }) =>
      suggestComments({
        root: input.channel.projectRoot,
        channelName: input.channel.name,
        comments: input.comments,
        regenerateKeys: input.regenerateKeys,
        allowedLinks: replyLinks(input.channel),
      }));
  const replyFn =
    options.reply ??
    ((input: PostReplyInput & { channel: ChannelInfo }) =>
      postCommentReply(
        { comment: input.comment, text: input.text, suggestion: input.suggestion },
        {
          root: input.channel.projectRoot,
          now: () => new Date(now()),
          ownChannelId: input.channel.config.youtube?.channelId,
          tiktokCdpPort: tiktokCdpPort(input.channel, process.env, channels),
          instagramCdpPort: instagramCdpPort(input.channel),
          instagramAccount: (input.channel.config.instagram?.account ?? '').replace(/^@/, ''),
          allowedLinks: replyLinks(input.channel),
        },
      ));

  const caches = new Map<string, { data: DashboardData; expiresAt: number }>();
  const suggestChains = new Map<string, Promise<void>>();

  function runSerializedSuggest(slug: string, task: () => Promise<void>): Promise<void> {
    const previous = suggestChains.get(slug) ?? Promise.resolve();
    const run = previous.then(task, task);
    suggestChains.set(
      slug,
      run.catch(() => undefined),
    );
    return run;
  }

  const pendingCollections = new Map<string, Promise<DashboardData>>();

  async function getData(channel: ChannelInfo, forceRefresh = false): Promise<DashboardData> {
    const cache = caches.get(channel.slug);
    if (!forceRefresh && cache && now() < cache.expiresAt) return cache.data;
    const pending = pendingCollections.get(channel.slug);
    if (pending) return pending;
    const task = (async () => {
      const collected = await collect(channel);
      const data: DashboardData = { ...collected, cached: false };
      caches.set(channel.slug, { data, expiresAt: now() + cacheTtlMs });
      return data;
    })().finally(() => {
      pendingCollections.delete(channel.slug);
    });
    pendingCollections.set(channel.slug, task);
    return task;
  }

  let videosCache: { data: AllVideos; expiresAt: number } | null = null;
  let pendingVideos: Promise<AllVideos> | null = null;

  async function getVideos(forceRefresh: boolean): Promise<AllVideos & { cached: boolean }> {
    if (!forceRefresh && videosCache && now() < videosCache.expiresAt) {
      return { ...videosCache.data, cached: true };
    }
    pendingVideos ??= collectVideos().finally(() => {
      pendingVideos = null;
    });
    const data = await pendingVideos;
    videosCache = { data, expiresAt: now() + cacheTtlMs };
    return { ...data, cached: false };
  }

  let pendingInsights: Promise<AllAnalytics> | null = null;

  /** YouTube updates these numbers about once a day, so a saved round is good for six hours. */
  async function getInsights(forceRefresh: boolean): Promise<AllAnalytics & { cached: boolean }> {
    const saved = forceRefresh ? null : savedInsights();
    if (saved && now() - Date.parse(saved.checkedAt) < INSIGHTS_MAX_AGE_MS) {
      return { ...saved, cached: true };
    }
    pendingInsights ??= collectInsights().finally(() => {
      pendingInsights = null;
    });
    return { ...(await pendingInsights), cached: false };
  }

  function removeFromCache(slug: string, platform: CommentPlatform, id: string): void {
    const cache = caches.get(slug);
    if (!cache?.data.comments) return;
    const comments = cache.data.comments;
    const stats = comments[platform];
    if (!stats) return;
    caches.set(slug, {
      data: {
        ...cache.data,
        comments: {
          ...comments,
          [platform]: {
            ...stats,
            comments: stats.comments.filter((comment) => comment.id !== id),
          },
        },
      },
      expiresAt: cache.expiresAt,
    });
  }

  async function handleSuggest(req: IncomingMessage, res: ServerResponse): Promise<void> {
    let body: unknown;
    try {
      body = await readJsonBody(req);
    } catch (error) {
      if (error instanceof BodyError) {
        sendJson(res, error.status, { error: error.message });
        return;
      }
      throw error;
    }
    const parsed = parseSuggestBody(body);
    if (!parsed) {
      sendJson(res, 400, { error: 'invalid request body' });
      return;
    }
    const channel = bySlug.get(parsed.channel);
    if (!channel) {
      sendJson(res, 404, { error: `unknown channel: ${parsed.channel}` });
      return;
    }
    await runSerializedSuggest(channel.slug, async () => {
      try {
        const data = await getData(channel);
        if (!data.comments) {
          sendJson(res, 503, { error: 'Comments unavailable' });
          return;
        }
        const comments = openComments(data);
        const byKey = new Map(comments.map((c) => [commentKey(c.platform, c.id), c]));
        const regenerateKeys: string[] = [];
        for (const [key, previous] of Object.entries(parsed.regenerate)) {
          const comment = byKey.get(key);
          if (!comment) continue;
          regenerateKeys.push(key);
          const previousText = previous.trim();
          if (!previousText) continue;
          appendReplyHistory(commentsPaths(channel.projectRoot).history, {
            ts: new Date(now()).toISOString(),
            platform: comment.platform,
            commentId: comment.id,
            videoTitle: comment.videoTitle,
            videoUrl: comment.videoUrl,
            author: comment.author,
            commentText: comment.text,
            suggestion: previousText,
            finalText: null,
            action: 'rejected',
          });
        }
        const sComments: SuggestionComment[] = comments.map((comment) => ({
          platform: comment.platform,
          id: comment.id,
          text: comment.text,
          videoTitle: comment.videoTitle,
        }));
        const result = await suggestFn({ channel, comments: sComments, regenerateKeys });
        const errors: Record<string, string> = {};
        for (const [key, value] of Object.entries(result.errors)) errors[key] = redact(value);
        sendJson(res, 200, {
          suggestions: result.suggestions,
          errors,
          generatedCount: result.generatedCount,
          costUsd: result.costUsd,
          costTotalUsd: result.costTotalUsd,
        });
      } catch (error) {
        const message = redact(error instanceof Error ? error.message : String(error));
        sendJson(res, 500, { error: message });
      }
    });
  }

  async function handleReply(req: IncomingMessage, res: ServerResponse): Promise<void> {
    let body: unknown;
    try {
      body = await readJsonBody(req);
    } catch (error) {
      if (error instanceof BodyError) {
        sendJson(res, error.status, { error: error.message });
        return;
      }
      throw error;
    }
    const parsed = parseReplyBody(body);
    if (!parsed) {
      sendJson(res, 400, { error: 'invalid request body' });
      return;
    }
    const channel = bySlug.get(parsed.channel);
    if (!channel) {
      sendJson(res, 404, { error: `unknown channel: ${parsed.channel}` });
      return;
    }
    if (parsed.platform === 'youtube' && !channel.capabilities.youtubeReplies) {
      sendJson(res, 400, {
        error: `YouTube replies for ${channel.name} need a sign-in first. Run: npm run comments:connect -- ${channel.slug}`,
      });
      return;
    }
    try {
      const data = await getData(channel);
      const comment = data.comments
        ? openComments(data).find((c) => c.platform === parsed.platform && c.id === parsed.id)
        : undefined;
      if (!comment) {
        sendJson(res, 404, { error: 'comment is not open' });
        return;
      }
      const result = await replyFn({
        comment,
        text: parsed.text,
        suggestion: parsed.suggestion,
        channel,
      });
      removeFromCache(channel.slug, parsed.platform, parsed.id);
      sendJson(res, 200, { ok: true, replyId: result.replyId, action: result.action });
    } catch (error) {
      const message = redact(error instanceof Error ? error.message : String(error));
      sendJson(res, error instanceof ReplyValidationError ? 400 : 500, { error: message });
    }
  }

  /** The persona is an ordinary file in the repo; git keeps every version of it. */
  async function handlePersona(req: IncomingMessage, res: ServerResponse, url: URL) {
    let slug = url.searchParams.get('channel') ?? '';
    let text: unknown;
    if (req.method === 'POST') {
      try {
        const body = await readJsonBody(req);
        if (!isPlainObject(body) || !nonEmptyString(body.channel))
          throw new BodyError(400, 'invalid request body');
        slug = body.channel;
        text = body.text;
      } catch (error) {
        if (!(error instanceof BodyError)) throw error;
        sendJson(res, error.status, { error: error.message });
        return;
      }
    }
    const channel = bySlug.get(slug);
    if (!channel) {
      sendJson(res, 404, { error: `unknown channel: ${slug}` });
      return;
    }
    const file = commentsVoiceFile(channel.projectRoot);
    if (req.method === 'POST') {
      if (typeof text !== 'string' || !text.trim() || text.length > MAX_PERSONA_CHARS) {
        sendJson(res, 400, { error: `the persona needs 1 to ${MAX_PERSONA_CHARS} characters` });
        return;
      }
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, `${text.replace(/\r\n/g, '\n').trim()}\n`);
      sendJson(res, 200, { ok: true });
      return;
    }
    let saved = '';
    try {
      saved = readFileSync(file, 'utf8');
    } catch {
      // a channel without a persona starts with an empty box
    }
    sendJson(res, 200, { text: saved, max: MAX_PERSONA_CHARS });
  }

  return createServer(async (req, res) => {
    const url = new URL(req.url ?? '/', 'http://127.0.0.1');
    const requiresJson =
      req.method === 'POST' &&
      (url.pathname === '/api/comments/suggest' ||
        url.pathname === '/api/comments/reply' ||
        url.pathname === '/api/comments/persona');
    if (rejectUnsafeRequest(req, res, { requireJson: requiresJson })) return;

    if (url.pathname === '/' || url.pathname === '/index.html') {
      if (req.method !== 'GET') {
        methodNotAllowed(res, 'GET');
        return;
      }
      res.writeHead(200, {
        ...BASE_HEADERS,
        'Content-Security-Policy': CONTENT_SECURITY_POLICY,
        'Content-Type': 'text/html; charset=utf-8',
      });
      res.end(pageHtml);
      return;
    }

    const asset = pageAssets[url.pathname];
    if (asset) {
      if (req.method !== 'GET') {
        methodNotAllowed(res, 'GET');
        return;
      }
      res.writeHead(200, {
        ...BASE_HEADERS,
        'Content-Security-Policy': CONTENT_SECURITY_POLICY,
        'Content-Type': asset.contentType,
        'Cache-Control': 'no-store',
      });
      res.end(asset.body);
      return;
    }

    if (url.pathname === '/api/channels') {
      if (req.method !== 'GET') {
        methodNotAllowed(res, 'GET');
        return;
      }
      sendJson(res, 200, {
        channels: channels.map((channel) => ({
          slug: channel.slug,
          name: channel.name,
          handle: channel.handle,
          platforms: channel.capabilities,
        })),
        errors: discovered.errors,
      });
      return;
    }

    if (url.pathname === '/api/videos') {
      if (req.method !== 'GET') {
        methodNotAllowed(res, 'GET');
        return;
      }
      try {
        const data = await getVideos(url.searchParams.get('refresh') === '1');
        sendJson(res, 200, { ...data, errors: data.errors.map(redact) });
      } catch (error) {
        const message = redact(error instanceof Error ? error.message : String(error));
        sendJson(res, 500, { error: message });
      }
      return;
    }

    if (url.pathname === '/api/insights') {
      if (req.method !== 'GET') {
        methodNotAllowed(res, 'GET');
        return;
      }
      try {
        const data = await getInsights(url.searchParams.get('refresh') === '1');
        sendJson(res, 200, {
          checkedAt: data.checkedAt,
          cached: data.cached,
          channels: data.channels.map((channel) => ({
            ...channel,
            errors: channel.errors.map(redact),
          })),
          failed: data.failed.map(redact),
          notConnected: data.notConnected,
          reviewsDue: data.reviewsDue,
        });
      } catch (error) {
        const message = redact(error instanceof Error ? error.message : String(error));
        sendJson(res, 500, { error: message });
      }
      return;
    }

    if (url.pathname === '/api/stats') {
      if (req.method !== 'GET') {
        methodNotAllowed(res, 'GET');
        return;
      }
      const slug = url.searchParams.get('channel') ?? '';
      const channel = bySlug.get(slug);
      if (!channel) {
        sendJson(res, 404, { error: `unknown channel: ${slug}` });
        return;
      }
      const forceRefresh = url.searchParams.get('refresh') === '1';
      try {
        const cache = caches.get(channel.slug);
        if (!forceRefresh && cache && now() < cache.expiresAt) {
          sendJson(res, 200, { ...cache.data, cached: true });
          return;
        }
        const data = await getData(channel, true);
        sendJson(res, 200, data);
      } catch (error) {
        const message = redact(error instanceof Error ? error.message : String(error));
        sendJson(res, 500, { error: message });
      }
      return;
    }

    if (url.pathname === '/api/comments/persona') {
      if (req.method !== 'GET' && req.method !== 'POST') {
        methodNotAllowed(res, 'GET, POST');
        return;
      }
      await handlePersona(req, res, url);
      return;
    }

    if (url.pathname === '/api/comments/suggest') {
      if (req.method !== 'POST') {
        methodNotAllowed(res, 'POST');
        return;
      }
      await handleSuggest(req, res);
      return;
    }

    if (url.pathname === '/api/comments/reply') {
      if (req.method !== 'POST') {
        methodNotAllowed(res, 'POST');
        return;
      }
      await handleReply(req, res);
      return;
    }

    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
  });
}
