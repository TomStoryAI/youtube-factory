import { readFileSync } from 'node:fs';
import { createServer, type Server, type ServerResponse } from 'node:http';
import { collectDashboard } from '../stats/collect';
import type { DashboardData } from '../stats/types';

export interface DashboardServerOptions {
  collect?: () => Promise<DashboardData>;
  cacheTtlMs?: number;
  now?: () => number;
  pageHtml?: string;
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

export function createDashboardServer(options: DashboardServerOptions = {}): Server {
  const collect = options.collect ?? (() => collectDashboard());
  const cacheTtlMs = options.cacheTtlMs ?? 60_000;
  const now = options.now ?? (() => Date.now());
  const pageHtml =
    options.pageHtml ?? readFileSync(new URL('./page.html', import.meta.url), 'utf8');
  let cache: { data: DashboardData; expiresAt: number } | null = null;

  return createServer(async (req, res) => {
    if (req.method !== 'GET') {
      res.writeHead(405, { Allow: 'GET', 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Method Not Allowed');
      return;
    }
    const url = new URL(req.url ?? '/', 'http://127.0.0.1');

    if (url.pathname === '/' || url.pathname === '/index.html') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(pageHtml);
      return;
    }

    if (url.pathname === '/api/stats') {
      const forceRefresh = url.searchParams.get('refresh') === '1';
      try {
        if (!forceRefresh && cache && now() < cache.expiresAt) {
          sendJson(res, 200, { ...cache.data, cached: true });
          return;
        }
        const collected = await collect();
        const data: DashboardData = { ...collected, cached: false };
        cache = { data, expiresAt: now() + cacheTtlMs };
        sendJson(res, 200, data);
      } catch (error) {
        const message = redact(error instanceof Error ? error.message : String(error));
        sendJson(res, 500, { error: message });
      }
      return;
    }

    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
  });
}
