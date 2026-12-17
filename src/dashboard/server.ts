import { readFileSync } from 'node:fs';
import {
  createServer,
  type IncomingMessage,
  type Server,
  type ServerResponse,
} from 'node:http';
import { appendReplyHistory } from '../comments/history';
import { commentsPaths } from '../comments/paths';
import {
  postCommentReply,
  type PostReplyInput,
  type PostReplyResult,
} from '../comments/reply';
import {
  commentKey,
  suggestComments,
  type SuggestResult,
  type SuggestionComment,
} from '../comments/suggest';
import { collectDashboard } from '../stats/collect';
import type { DashboardData, OpenComment } from '../stats/types';

export interface DashboardServerOptions {
  collect?: () => Promise<DashboardData>;
  cacheTtlMs?: number;
  now?: () => number;
  pageHtml?: string;
  root?: string;
  suggest?: (input: {
    comments: SuggestionComment[];
    regenerateKeys?: string[];
  }) => Promise<SuggestResult>;
  reply?: (input: PostReplyInput) => Promise<PostReplyResult>;
}

const MAX_BODY_BYTES = 65_536;

class BodyError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function redact(message: string): string {
  return message.replace(/EAA[A-Za-z0-9_\-|]+/g, '[redacted]');
}

function sendJson(res: ServerResponse, status: number, body: unknown): void {
  res.writeHead(status, {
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

function readJsonBody(req: IncomingMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    let tooLarge = false;
    req.on('data', (chunk) => {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      size += buf.length;
      if (size > MAX_BODY_BYTES) {
        tooLarge = true;
        chunks.length = 0;
        return;
      }
      if (!tooLarge) chunks.push(buf);
    });
    req.on('end', () => {
      if (tooLarge) {
        reject(new BodyError(413, 'request body too large'));
        return;
      }
      const text = Buffer.concat(chunks).toString('utf8');
      if (!text.trim()) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(text));
      } catch {
        reject(new BodyError(400, 'invalid JSON'));
      }
    });
    req.on('error', (error) => reject(error));
  });
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function rejectUnsafePost(req: IncomingMessage, res: ServerResponse): boolean {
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
  const contentType = String(req.headers['content-type'] ?? '')
    .split(';')[0]
    .trim()
    .toLowerCase();
  if (contentType !== 'application/json') {
    sendJson(res, 415, { error: 'unsupported media type' });
    return true;
  }
  return false;
}

function parseSuggestBody(
  body: unknown,
): { regenerate: Record<string, string> } | null {
  if (!isPlainObject(body)) return null;
  const regenerate: Record<string, string> = {};
  if (body.regenerate !== undefined) {
    if (!isPlainObject(body.regenerate)) return null;
    for (const [key, value] of Object.entries(body.regenerate)) {
      if (typeof value !== 'string') return null;
      regenerate[key] = value;
    }
  }
  return { regenerate };
}

function parseReplyBody(
  body: unknown,
): { platform: 'youtube' | 'instagram'; id: string; text: string; suggestion: string } | null {
  if (!isPlainObject(body)) return null;
  const { platform, id, text, suggestion } = body;
  if (platform !== 'youtube' && platform !== 'instagram') return null;
  if (typeof id !== 'string' || !id.trim()) return null;
  if (typeof text !== 'string' || !text.trim()) return null;
  if (suggestion !== undefined && typeof suggestion !== 'string') return null;
  return { platform, id, text, suggestion: typeof suggestion === 'string' ? suggestion : '' };
}

function openComments(data: DashboardData): OpenComment[] {
  return [
    ...(data.comments?.youtube?.comments ?? []),
    ...(data.comments?.instagram?.comments ?? []),
  ];
}

export function createDashboardServer(options: DashboardServerOptions = {}): Server {
  const collect = options.collect ?? (() => collectDashboard());
  const cacheTtlMs = options.cacheTtlMs ?? 60_000;
  const now = options.now ?? (() => Date.now());
  const root = options.root ?? '';
  const pageHtml =
    options.pageHtml ?? readFileSync(new URL('./page.html', import.meta.url), 'utf8');
  const suggestFn =
    options.suggest ??
    ((input: { comments: SuggestionComment[]; regenerateKeys?: string[] }) =>
      suggestComments({ root, comments: input.comments, regenerateKeys: input.regenerateKeys }));
  const replyFn =
    options.reply ??
    ((input: PostReplyInput) =>
      postCommentReply(input, { root, now: () => new Date(now()) }));
  let cache: { data: DashboardData; expiresAt: number } | null = null;
  let suggestChain: Promise<void> = Promise.resolve();

  function runSerializedSuggest(task: () => Promise<void>): Promise<void> {
    const run = suggestChain.then(task, task);
    suggestChain = run.catch(() => undefined);
    return run;
  }

  async function getData(forceRefresh = false): Promise<DashboardData> {
    if (!forceRefresh && cache && now() < cache.expiresAt) return cache.data;
    const collected = await collect();
    const data: DashboardData = { ...collected, cached: false };
    cache = { data, expiresAt: now() + cacheTtlMs };
    return data;
  }

  function removeFromCache(platform: 'youtube' | 'instagram', id: string): void {
    if (!cache?.data.comments) return;
    const comments = cache.data.comments;
    const stats = comments[platform];
    if (!stats) return;
    cache = {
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
    };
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
    await runSerializedSuggest(async () => {
      try {
        const data = await getData();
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
          appendReplyHistory(commentsPaths(root).history, {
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
          author: comment.author,
          text: comment.text,
          videoTitle: comment.videoTitle,
        }));
        const result = await suggestFn({ comments: sComments, regenerateKeys });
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
    try {
      const data = await getData();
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
      });
      removeFromCache(parsed.platform, parsed.id);
      sendJson(res, 200, { ok: true, replyId: result.replyId, action: result.action });
    } catch (error) {
      const message = redact(error instanceof Error ? error.message : String(error));
      sendJson(res, 500, { error: message });
    }
  }

  return createServer(async (req, res) => {
    const url = new URL(req.url ?? '/', 'http://127.0.0.1');

    if (url.pathname === '/' || url.pathname === '/index.html') {
      if (req.method !== 'GET') {
        methodNotAllowed(res, 'GET');
        return;
      }
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(pageHtml);
      return;
    }

    if (url.pathname === '/api/stats') {
      if (req.method !== 'GET') {
        methodNotAllowed(res, 'GET');
        return;
      }
      const forceRefresh = url.searchParams.get('refresh') === '1';
      try {
        if (!forceRefresh && cache && now() < cache.expiresAt) {
          sendJson(res, 200, { ...cache.data, cached: true });
          return;
        }
        const data = await getData(true);
        sendJson(res, 200, data);
      } catch (error) {
        const message = redact(error instanceof Error ? error.message : String(error));
        sendJson(res, 500, { error: message });
      }
      return;
    }

    if (url.pathname === '/api/comments/suggest') {
      if (req.method !== 'POST') {
        methodNotAllowed(res, 'POST');
        return;
      }
      if (rejectUnsafePost(req, res)) return;
      await handleSuggest(req, res);
      return;
    }

    if (url.pathname === '/api/comments/reply') {
      if (req.method !== 'POST') {
        methodNotAllowed(res, 'POST');
        return;
      }
      if (rejectUnsafePost(req, res)) return;
      await handleReply(req, res);
      return;
    }

    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
  });
}
