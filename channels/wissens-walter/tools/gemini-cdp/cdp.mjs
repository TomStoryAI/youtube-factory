// Shared Chrome/CDP plumbing for the Gemini web tools.
//
// A Gemini page (tab/window) can only run one generation at a time. When the
// existing Gemini page is busy (locked by another process, "Antwort stoppen"
// button, or an unfinished Nano Banana generation), the tools open a NEW
// Chrome window with its own Gemini tab in the same signed-in Chrome process
// (`Target.createTarget` with `newWindow: true`). A separate Chrome process
// with a copied profile does not stay signed in (Google's session is bound to
// the browser), so a new window in the existing Chrome is the reliable second
// worker. Every target/tab gets its own lock file and download directory.

import { spawn } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

export const PORT_START = 9222;
export const PORT_SPAN = 8;
export const DEFAULT_CHROME = 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function portCandidates(preferred = PORT_START, start = PORT_START, span = PORT_SPAN) {
  const list = [Number(preferred)];
  for (let port = start; port < start + span; port++) {
    if (!list.includes(port)) list.push(port);
  }
  return list;
}

export function isPageBusyState(state) {
  if (!state) return false;
  if (state.stop) return true;
  // The Nano Banana luma veil can stay stuck after a finished response, so a
  // response with its option buttons ("ready") is not busy even if the veil shows.
  if (state.ready) return false;
  return !!(state.veil || state.generatingText);
}

/**
 * Decide what to do from probe results.
 * statuses: { ports: [{ port, reachable, hasGeminiPage, signedIn }],
 *             targets: [{ port, targetId, wsUrl, locked, busy, limitShown, signedOut }] }
 * Returns { action: 'use' | 'newtab' | 'launch' | 'limit' | 'none', port, targetId }.
 */
export function pickTarget(statuses, candidates) {
  const { ports = [], targets = [] } = statuses || {};
  const portBy = new Map(ports.map((p) => [p.port, p]));

  for (const port of candidates) {
    for (const t of targets) {
      if (t.port !== port) continue;
      if (!t.locked && !t.busy && !t.limitShown && !t.signedOut) {
        return { action: 'use', port, targetId: t.targetId };
      }
    }
  }
  for (const port of candidates) {
    for (const t of targets) {
      if (t.port === port && t.limitShown) {
        return { action: 'limit', port, targetId: t.targetId };
      }
    }
  }
  for (const port of candidates) {
    const p = portBy.get(port);
    if (p && p.reachable && p.hasGeminiPage && p.signedIn) {
      return { action: 'newtab', port, targetId: null };
    }
  }
  for (const port of candidates) {
    const p = portBy.get(port);
    if (!p || !p.reachable) return { action: 'launch', port, targetId: null };
  }
  return { action: 'none', port: null, targetId: null };
}

// ---------------------------------------------------------------------------
// Locks (key = "<port>-<targetId>")

export function lockDir() {
  return resolve(process.env.GEMINI_CDP_LOCK_DIR ?? join(tmpdir(), 'gemini-cdp-locks'));
}

export function lockFile(key, dir = lockDir()) {
  return join(dir, `${key}.lock`);
}

export function isPidAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return error && error.code === 'EPERM';
  }
}

export function readLock(key, dir = lockDir()) {
  try {
    return JSON.parse(readFileSync(lockFile(key, dir), 'utf8'));
  } catch {
    return null;
  }
}

export function isLockAlive(key, dir = lockDir()) {
  const lock = readLock(key, dir);
  return !!(lock && isPidAlive(lock.pid));
}

export function acquireLock(key, meta = {}, dir = lockDir()) {
  mkdirSync(dir, { recursive: true });
  const file = lockFile(key, dir);
  const payload = JSON.stringify({
    pid: process.pid,
    startedAt: new Date().toISOString(),
    ...meta,
  });
  try {
    writeFileSync(file, payload, { flag: 'wx' });
    return true;
  } catch (error) {
    if (!error || error.code !== 'EEXIST') return false;
  }
  if (isLockAlive(key, dir)) return false;
  try {
    unlinkSync(file);
    writeFileSync(file, payload, { flag: 'wx' });
    return true;
  } catch {
    return false;
  }
}

export function releaseLock(key, dir = lockDir()) {
  const lock = readLock(key, dir);
  if (lock && lock.pid !== process.pid) return;
  try {
    unlinkSync(lockFile(key, dir));
  } catch {
    // already gone
  }
}

export function downloadDir(key) {
  return resolve(join(tmpdir(), `gemini-dcdl-${key}`));
}

// ---------------------------------------------------------------------------
// CDP helpers

async function openWs(wsUrl, timeoutMs = 8000) {
  const ws = new WebSocket(wsUrl);
  await new Promise((res, rej) => {
    const timer = setTimeout(() => rej(new Error('ws open timeout')), timeoutMs);
    ws.addEventListener(
      'open',
      () => {
        clearTimeout(timer);
        res();
      },
      { once: true },
    );
    ws.addEventListener(
      'error',
      () => {
        clearTimeout(timer);
        rej(new Error('ws error'));
      },
      { once: true },
    );
  });
  return ws;
}

export async function evaluateOnWs(wsUrl, expression, timeoutMs = 8000) {
  let ws;
  try {
    ws = await openWs(wsUrl, timeoutMs);
    const result = await new Promise((res, rej) => {
      const timer = setTimeout(() => rej(new Error('eval timeout')), timeoutMs);
      ws.addEventListener('message', (event) => {
        const msg = JSON.parse(typeof event.data === 'string' ? event.data : String(event.data));
        if (msg.id === 1) {
          clearTimeout(timer);
          res(msg.result);
        }
      });
      ws.send(
        JSON.stringify({
          id: 1,
          method: 'Runtime.evaluate',
          params: { expression, returnByValue: true, awaitPromise: true },
        }),
      );
    });
    return result?.result?.value;
  } catch {
    return undefined;
  } finally {
    try {
      ws?.close();
    } catch {
      // ignore
    }
  }
}

async function browserSend(port, method, params = {}, timeoutMs = 8000) {
  const version = await (
    await fetch(`http://127.0.0.1:${port}/json/version`, { signal: AbortSignal.timeout(2000) })
  ).json();
  let ws;
  try {
    ws = await openWs(version.webSocketDebuggerUrl, timeoutMs);
    return await new Promise((res, rej) => {
      const timer = setTimeout(() => rej(new Error('cdp timeout')), timeoutMs);
      ws.addEventListener('message', (event) => {
        const msg = JSON.parse(typeof event.data === 'string' ? event.data : String(event.data));
        if (msg.id === 1) {
          clearTimeout(timer);
          res(msg.result);
        }
      });
      ws.send(JSON.stringify({ id: 1, method, params }));
    });
  } finally {
    try {
      ws?.close();
    } catch {
      // ignore
    }
  }
}

export async function evaluateOnPage(port, expression, timeoutMs = 8000) {
  let targets;
  try {
    const res = await fetch(`http://127.0.0.1:${port}/json/list`, {
      signal: AbortSignal.timeout(2000),
    });
    targets = await res.json();
  } catch {
    return undefined;
  }
  const page = targets.find((t) => t.type === 'page' && t.url.includes('gemini.google.com'));
  if (!page) return undefined;
  return evaluateOnWs(page.webSocketDebuggerUrl, expression, timeoutMs);
}

const PAGE_STATE_EXPR = `({
  stop: !!document.querySelector('button[aria-label="Antwort stoppen"]'),
  veil: !!document.querySelector('response-element .luma-veil-active'),
  ready: [...document.querySelectorAll('response-element')].some(r => [...r.querySelectorAll('button')].some(b => /Weitere Optionen|More options|Prompt kopieren|Copy prompt/i.test((b.getAttribute('aria-label') || '') + ' ' + (b.innerText || '')))),
  generatingText: /Bild wird mit .* erstellt|Generating image/i.test(document.body.innerText || ''),
  signedOut: !!document.querySelector('a[href*="ServiceLogin"]') || /Bist Du angemeldet|Melde dich an/.test(document.body.innerText || ''),
  limitShown: (() => {
    // The history sidebar sits inside <main> and can contain chats *titled*
    // "Limit erreicht" from an earlier limit — ignore the navigation.
    const m = document.querySelector('main');
    let main = '';
    if (m) {
      const c = m.cloneNode(true);
      c.querySelectorAll('side-navigation-v2, side-navigation, nav, [role="navigation"]').forEach(e => e.remove());
      main = c.innerText || '';
    }
    const overlays = [...document.querySelectorAll('mat-snack-bar-container, .cdk-overlay-container')].map(e => e.innerText || '').join(' ');
    return /Limit erreicht|limit reached|You've reached/i.test(main + ' ' + overlays);
  })()
})`;

export async function probeAll(candidates) {
  const ports = [];
  const targets = [];
  for (const port of candidates) {
    let list;
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/list`, {
        signal: AbortSignal.timeout(1500),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      list = await res.json();
    } catch {
      ports.push({ port, reachable: false, hasGeminiPage: false, signedIn: false });
      continue;
    }
    const gems = list.filter((t) => t.type === 'page' && t.url.includes('gemini.google.com'));
    const portStatus = { port, reachable: true, hasGeminiPage: gems.length > 0, signedIn: false };
    for (const t of gems) {
      const key = `${port}-${t.id}`;
      const st = {
        key,
        port,
        targetId: t.id,
        wsUrl: t.webSocketDebuggerUrl,
        locked: isLockAlive(key),
        busy: false,
        limitShown: false,
        signedOut: false,
      };
      if (st.locked) {
        // Owned by another generation; it must be signed in to be producing.
        portStatus.signedIn = true;
      } else {
        const state = await evaluateOnWs(st.wsUrl, PAGE_STATE_EXPR);
        if (state) {
          st.busy = isPageBusyState(state);
          st.limitShown = !!state.limitShown;
          st.signedOut = !!state.signedOut;
          if (!state.signedOut) portStatus.signedIn = true;
        }
      }
      targets.push(st);
    }
    ports.push(portStatus);
  }
  return { ports, targets };
}

// ---------------------------------------------------------------------------
// Launch / new window

export function sourceProfile() {
  return resolve(process.env.GEMINI_CDP_PROFILE ?? join(tmpdir(), 'gemini-cdp-profile'));
}

export function findChromePath() {
  const candidates = [
    process.env.CHROME_PATH,
    DEFAULT_CHROME,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    process.env.LOCALAPPDATA
      ? join(process.env.LOCALAPPDATA, 'Google', 'Chrome', 'Application', 'chrome.exe')
      : null,
  ].filter(Boolean);
  return candidates.find((p) => existsSync(p)) ?? null;
}

async function waitForGeminiReady(port, timeoutMs = 60000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const state = await evaluateOnPage(
      port,
      `({ editor: !!document.querySelector('.ql-editor'), signedOut: !!document.querySelector('a[href*="ServiceLogin"]') || /Bist Du angemeldet|Melde dich an/.test(document.body.innerText || '') })`,
      4000,
    );
    if (state && state.editor && !state.signedOut) return;
    await sleep(500);
  }
  throw new Error(`Gemini page on port ${port} did not become ready within ${timeoutMs / 1000}s`);
}

// Starts the default Chrome on `port` with the already signed-in profile.
export async function launchChrome(port) {
  const profile = sourceProfile();
  const chrome = findChromePath();
  if (!chrome) throw new Error('Chrome executable not found (set CHROME_PATH)');
  if (!existsSync(profile)) {
    throw new Error(`Chrome profile not found: ${profile} (sign in once per README setup)`);
  }
  const child = spawn(
    chrome,
    [
      `--remote-debugging-port=${port}`,
      `--user-data-dir=${profile}`,
      '--no-first-run',
      '--no-default-browser-check',
      '--remote-allow-origins=*',
      'https://gemini.google.com/app',
    ],
    { detached: true, stdio: 'ignore' },
  );
  child.unref();
  await waitForGeminiReady(port);
  return { port, chrome, profile };
}

async function createNewWindow(port, timeoutMs = 15000) {
  const res = await browserSend(port, 'Target.createTarget', {
    url: 'https://gemini.google.com/app',
    newWindow: true,
  });
  const targetId = res?.targetId;
  if (!targetId) throw new Error('Target.createTarget returned no targetId');
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    const t = list.find((x) => x.id === targetId);
    if (t && t.webSocketDebuggerUrl) {
      return { port, targetId, wsUrl: t.webSocketDebuggerUrl };
    }
    await sleep(300);
  }
  throw new Error(`new Gemini window on port ${port} did not appear in /json/list`);
}

async function closeTarget(port, targetId) {
  try {
    await browserSend(port, 'Target.closeTarget', { targetId });
  } catch {
    // already closed
  }
}

// ---------------------------------------------------------------------------
// Resolve a free Gemini page (or open a new window / launch Chrome) and lock it.

export async function resolveAndLock(options = {}) {
  const preferred = Number(options.preferred ?? process.env.GEMINI_CDP_PORT ?? PORT_START);
  const purpose = options.purpose ?? 'gemini';
  const autoLaunch = options.autoLaunch ?? true;
  const maxAttempts = options.maxAttempts ?? 4;
  const candidates = portCandidates(preferred);
  let launched = false;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const statuses = await probeAll(candidates);
    const pick = pickTarget(statuses, candidates);

    if (pick.action === 'limit') {
      throw new Error(
        `Gemini image limit reached on port ${pick.port} — wait for the reset (account-wide, another window will not help)`,
      );
    }
    if (pick.action === 'none') {
      throw new Error(`no free Gemini Chrome on ports ${candidates.join(', ')}`);
    }

    if (pick.action === 'use') {
      const t = statuses.targets.find((x) => x.port === pick.port && x.targetId === pick.targetId);
      const key = `${pick.port}-${pick.targetId}`;
      if (acquireLock(key, { purpose })) {
        return {
          key,
          port: pick.port,
          targetId: pick.targetId,
          wsUrl: t.wsUrl,
          launched,
          created: false,
          release: () => releaseLock(key),
        };
      }
      continue;
    }

    if (pick.action === 'newtab') {
      const created = await createNewWindow(pick.port);
      const key = `${pick.port}-${created.targetId}`;
      if (acquireLock(key, { purpose, created: true })) {
        return {
          key,
          port: pick.port,
          targetId: created.targetId,
          wsUrl: created.wsUrl,
          launched,
          created: true,
          release: (opts = {}) => {
            releaseLock(key);
            // On failure keep the generated-window open so a slow image can be
            // inspected or downloaded manually (pass closeWindow: false).
            if (opts.closeWindow !== false) closeTarget(pick.port, created.targetId);
          },
        };
      }
      await closeTarget(pick.port, created.targetId);
      continue;
    }

    if (pick.action === 'launch') {
      if (!autoLaunch) throw new Error(`Gemini Chrome on port ${pick.port} is not running`);
      await launchChrome(pick.port);
      launched = true;
    }
  }
  throw new Error('could not lock a free Gemini Chrome');
}

export function fileSize(path) {
  try {
    return statSync(path).size;
  } catch {
    return 0;
  }
}
