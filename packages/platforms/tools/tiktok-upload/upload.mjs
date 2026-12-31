#!/usr/bin/env node
/**
 * Release an episode to TikTok through the logged-in TikTok Studio web uploader
 * using Playwright over CDP.
 *
 * Usage:
 *   node tools/tiktok-upload/upload.mjs <episodeId> [--at <ISO time>] [--dry-run] [--force]
 *     --at 2026-12-26T11:00:00+01:00   let TikTok publish it at that time
 *   node tools/tiktok-upload/upload.mjs --login
 *
 * Reads:
 *   episodes/<id>-<slug>/upload.md        ## TikTok caption section (falls back to ## Instagram Reel)
 *   episodes/<id>-<slug>/final.mp4        video file
 *   content/tiktok/history.jsonl          duplicate protection / publish log
 *   content/tiktok/config.json            optional { "account": "<account>" }
 *
 * Writes:
 *   content/tiktok/history.jsonl          append-only publish log
 *
 * Requires Chrome running with --remote-debugging-port=9222 on a profile logged
 * into TikTok. Same profile as tools/youtube-upload, tools/instagram-upload and
 * tools/gemini-cdp. If Chrome is not running with that port, this script
 * launches it. Run with --login once to sign in in that Chrome window.
 */
import { spawn } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { chromium } from 'playwright-core';
import { loadChannel, platformSession } from '../channel/config.mjs';
import {
  assertTiktokConfigAccount,
  pickTiktokHandle,
  resolveTiktokAccount,
  resolveUploadChannel,
} from '../channel/upload-guard.mjs';
import { assertSchedule, clearBlockers, parseTiktokSchedule, setSchedule } from './schedule.mjs';

const ROOT = process.cwd();
let CHANNEL_SLUG;
try {
  CHANNEL_SLUG = resolveUploadChannel({ cwd: ROOT, env: process.env });
} catch (error) {
  fail(error.message);
}
const CHANNEL = loadChannel(CHANNEL_SLUG);
const TT_SESSION = platformSession(CHANNEL, 'tiktok');
const CDP_PORT = String(TT_SESSION.port);
const CDP_HTTP = `http://127.0.0.1:${CDP_PORT}`;
const PROFILE_DIR = TT_SESSION.profileDir;
const HISTORY = join(ROOT, 'content', 'tiktok', 'history.jsonl');
const CONFIG = join(ROOT, 'content', 'tiktok', 'config.json');
const UPLOAD_URL = 'https://www.tiktok.com/tiktokstudio/upload?from=upload';
const LOGIN_URL = 'https://www.tiktok.com/login';
const MAX_CAPTION_CHARS = 2200;

const args = process.argv.slice(2);
// An unknown option stops the run: a mistyped --dry-run would otherwise post at once.
const KNOWN = new Set(['--at', '--dry-run', '--force', '--login']);
const strange = args.filter((a) => a.startsWith('--') && !KNOWN.has(a));
if (strange.length) {
  console.error(`error: unknown option ${strange.join(', ')}, nothing was posted`);
  process.exit(1);
}
const loginOnly = args.includes('--login');
const atIndex = args.indexOf('--at');
const publishAt = atIndex === -1 ? undefined : (args[atIndex + 1] ?? '');
const episodeArg = args.find(
  (a, i) => !a.startsWith('--') && (atIndex === -1 || i !== atIndex + 1),
);
const dryRun = args.includes('--dry-run');
const force = args.includes('--force');

if (!episodeArg && !loginOnly) {
  console.error(
    'usage: node tools/tiktok-upload/upload.mjs <episodeId> [--at <ISO time>] [--dry-run] [--force]\n' +
      '       node tools/tiktok-upload/upload.mjs --login',
  );
  process.exit(1);
}

function fail(message) {
  console.error(`error: ${message}`);
  process.exit(1);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const norm = (s) =>
  s
    .replace(/\r/g, '')
    .replace(/\u00a0/g, ' ')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .trim();

function configFileAccount() {
  if (existsSync(CONFIG)) {
    try {
      const raw = JSON.parse(readFileSync(CONFIG, 'utf8'));
      if (typeof raw.account === 'string' && raw.account.trim()) {
        return raw.account.trim().replace(/^@/, '');
      }
    } catch {
      // treat an unreadable config as absent
    }
  }
  return '';
}

// ---------------------------------------------------------------- metadata

function findEpisodeDir(id) {
  const eps = join(ROOT, 'episodes');
  const match = readdirSync(eps).find((name) => name === id || name.startsWith(`${id}-`));
  if (!match) fail(`episode ${id} not found under episodes/`);
  return { dir: join(eps, match), slug: match === id ? '' : match.slice(id.length + 1) };
}

function parseSection(markdown, headingPattern) {
  const lines = markdown.split(/\r?\n/);
  const headings = [];
  lines.forEach((line, index) => {
    if (headingPattern.test(line)) headings.push(index);
  });
  if (headings.length === 0) return null;
  if (headings.length > 1) fail(`multiple ${headingPattern} sections found in upload.md`);
  const start = headings[0] + 1;
  let end = lines.length;
  for (let i = start; i < lines.length; i += 1) {
    if (/^##\s+/.test(lines[i])) {
      end = i;
      break;
    }
  }
  const caption = lines
    .slice(start, end)
    .filter((line) => line.trimStart().startsWith('>'))
    .map((line) => line.trimStart().replace(/^> ?/, ''))
    .join('\n')
    .trim();
  return caption || null;
}

function parseTikTokCaption(markdown) {
  const explicit = parseSection(markdown, /^##\s+TikTok\s*$/);
  if (explicit) return { caption: explicit, source: 'TikTok' };
  const fallback = parseSection(markdown, /^##\s+Instagram Reel\s*$/);
  if (fallback) return { caption: fallback, source: 'Instagram Reel (fallback)' };
  fail('TikTok section missing from upload.md (and no Instagram Reel caption to fall back to)');
}

function readHistory() {
  if (!existsSync(HISTORY)) return [];
  return readFileSync(HISTORY, 'utf8')
    .split('\n')
    .filter((line) => line.trim() !== '')
    .map((line) => JSON.parse(line));
}

function appendHistory(record) {
  mkdirSync(dirname(HISTORY), { recursive: true });
  appendFileSync(HISTORY, `${JSON.stringify(record)}\n`);
}

// ---------------------------------------------------------------- browser

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
  ].filter(Boolean);
  return candidates.find((p) => existsSync(p));
}

async function cdpAlive() {
  try {
    const res = await fetch(`${CDP_HTTP}/json/version`);
    return res.ok;
  } catch {
    return false;
  }
}

async function ensureChrome() {
  if (await cdpAlive()) return;
  const chrome = findChrome();
  if (!chrome)
    fail('Chrome not found; set CHROME_PATH or start Chrome with --remote-debugging-port=9222');
  console.log(`[chrome] launching ${chrome} with profile ${PROFILE_DIR}`);
  spawn(
    chrome,
    [
      `--remote-debugging-port=${CDP_PORT}`,
      `--user-data-dir=${PROFILE_DIR}`,
      '--no-first-run',
      '--no-default-browser-check',
      'about:blank',
    ],
    { detached: true, stdio: 'ignore' },
  ).unref();
  for (let i = 0; i < 30; i += 1) {
    await sleep(500);
    if (await cdpAlive()) return;
  }
  fail(`Chrome did not open CDP port ${CDP_PORT}`);
}

async function bodyText(page) {
  return (
    await page
      .locator('body')
      .innerText()
      .catch(() => '')
  ).replace(/\s+/g, ' ');
}

async function checkLoggedIn(page) {
  await page.goto(UPLOAD_URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await sleep(3500);
  const url = page.url();
  if (/\/login/i.test(url))
    return { loggedIn: false, reason: 'weitergeleitet auf die Login-Seite' };
  const text = await bodyText(page);
  if (/Bei TikTok anmelden|Anmelden, um|Log in to TikTok|Sign up for TikTok/i.test(text)) {
    return { loggedIn: false, reason: 'Login-Hinweis sichtbar' };
  }
  const hasFileInput = (await page.locator('input[type="file"]').count()) > 0;
  const hasUploadUi = /Video hochladen|Select video|Hochladen|Upload/i.test(text);
  if (!hasFileInput && !hasUploadUi) {
    return { loggedIn: false, reason: 'Upload-Seite nicht erkannt' };
  }
  return { loggedIn: true };
}

async function detectAccount(page) {
  // Studio pages often show no profile link, so ask TikTok who is signed in.
  const username = await page
    .evaluate(async () => {
      const res = await fetch('/passport/web/account/info/', { credentials: 'include' });
      return (await res.json()).data?.username ?? '';
    })
    .catch(() => '');
  if (username) return username;
  const handles = await page
    .evaluate(() => {
      const out = [];
      for (const a of document.querySelectorAll('a[href^="/@"]')) {
        const m = a.getAttribute('href')?.match(/^\/@([^/?#]+)/);
        if (m)
          out.push({
            handle: m[1],
            text: (a.textContent || '').trim(),
            ariaLabel: (a.getAttribute('aria-label') || '').trim(),
            dataE2e: (a.getAttribute('data-e2e') || '').trim(),
          });
      }
      return out;
    })
    .catch(() => []);
  return pickTiktokHandle(handles);
}

async function loginFlow() {
  await ensureChrome();
  const browser = await chromium.connectOverCDP(CDP_HTTP);
  const context = browser.contexts()[0] ?? (await browser.newContext());
  // Close stale TikTok tabs (e.g. app-download wall or aborted signup) so the
  // QR tab is the one in front.
  for (const p of context.pages()) {
    if (p.url().includes('tiktok.com')) await p.close().catch(() => {});
  }
  const page = await context.newPage();
  await page.goto(LOGIN_URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await sleep(3500);

  // Prefer the QR login tab (scan with the TikTok mobile app -> existing account).
  const qrTab = page.getByText(/QR-Code nutzen|Use QR code/i).first();
  if (await qrTab.count().catch(() => 0)) {
    await qrTab.click({ force: true }).catch(() => {});
    await sleep(2000);
  }
  await page.bringToFront();
  try {
    mkdirSync(join(ROOT, '.cache'), { recursive: true });
    await page.screenshot({ path: join(ROOT, '.cache', 'tiktok-login-qr.png') });
  } catch {
    // screenshot is only a convenience
  }
  console.log(
    '[login] Bitte im Chrome-Fenster den TikTok-QR-Code mit der TikTok-App scannen ' +
      '(Profil -> Scannen).\n[login] Warte bis zu 10 Minuten auf die Anmeldung...',
  );
  const deadline = Date.now() + 10 * 60 * 1000;
  while (Date.now() < deadline) {
    await sleep(4000);
    const url = page.url();
    if (!/tiktok\.com/i.test(url) || /\/(login|signup|verify)/i.test(new URL(url).pathname))
      continue;
    const probe = await context.newPage();
    try {
      const state = await checkLoggedIn(probe);
      if (state.loggedIn) {
        const account = await detectAccount(probe);
        console.log(`[login] angemeldet${account ? ` als @${account}` : ''}`);
        await probe.close().catch(() => {});
        return;
      }
    } finally {
      await probe.close().catch(() => {});
    }
  }
  fail('Login-Timeout - bitte erneut `npm run episode:tiktok -- --login` ausführen');
}

// ---------------------------------------------------------------- AI label

async function _isSwitchOn(locator) {
  return locator
    .evaluate((el) => {
      if (el.getAttribute('aria-checked') === 'true') return true;
      if (el.getAttribute('aria-pressed') === 'true') return true;
      if (el instanceof HTMLInputElement) return el.checked;
      const input = el.querySelector?.('input[type="checkbox"], input[type="radio"]');
      if (input instanceof HTMLInputElement) return input.checked;
      return false;
    })
    .catch(() => false);
}

const AI_LABEL_RE = /KI-generierter Inhalt|KI-generierte Inhalte|AI-generated content/i;

async function aiLabelState(page) {
  return page.evaluate((reSource) => {
    const re = new RegExp(reSource, 'i');
    const labels = [...document.querySelectorAll('*')].filter(
      (e) => e.children.length === 0 && re.test(e.textContent || ''),
    );
    for (const label of labels) {
      let row = label;
      for (let i = 0; i < 7 && row.parentElement; i += 1) {
        row = row.parentElement;
        const input = row.querySelector(
          'input[role="switch"], input[type="checkbox"], [role="switch"]',
        );
        if (input) {
          const rect = input.getBoundingClientRect();
          return {
            found: true,
            visible: !!label.offsetParent && rect.width > 0,
            on: input.checked === true || input.getAttribute('aria-checked') === 'true',
          };
        }
      }
    }
    return { found: false, visible: false, on: false };
  }, AI_LABEL_RE.source);
}

async function enableAiLabel(page) {
  await dismissUploadOverlays(page);
  for (let attempt = 0; attempt < 4; attempt += 1) {
    let state = await aiLabelState(page);
    if (state.found && !state.visible) {
      // Expand the advanced settings ("Mehr anzeigen" / "Show more").
      await page.evaluate(() => {
        const btn = document.querySelector('.more-btn');
        if (btn) {
          btn.click();
          return;
        }
        const el = [...document.querySelectorAll('button, [role="button"], div')].find((e) =>
          /^(Mehr anzeigen|Show more)$/.test((e.textContent || '').trim()),
        );
        el?.click();
      });
      await sleep(1300);
      await dismissUploadOverlays(page);
      state = await aiLabelState(page);
    }
    if (state.found && state.visible) {
      if (state.on) return true;
      // Flip the switch in the "KI-generierter Inhalt" row.
      await page.evaluate((reSource) => {
        const re = new RegExp(reSource, 'i');
        const labels = [...document.querySelectorAll('*')].filter(
          (e) => e.children.length === 0 && re.test(e.textContent || ''),
        );
        for (const label of labels) {
          let row = label;
          for (let i = 0; i < 7 && row.parentElement; i += 1) {
            row = row.parentElement;
            const input = row.querySelector(
              'input[role="switch"], input[type="checkbox"], [role="switch"]',
            );
            if (input) {
              if (!(input.checked === true || input.getAttribute('aria-checked') === 'true')) {
                input.click();
              }
              return;
            }
          }
        }
      }, AI_LABEL_RE.source);
      await sleep(1300);
      // Confirmation dialog: "Kennzeichnen von KI-generierten Inhalten" -> Aktivieren.
      const activate = page
        .getByRole('button', { name: /^(Aktivieren|Turn on|Activate|Enable)$/ })
        .filter({ visible: true })
        .last();
      if (await activate.count().catch(() => 0)) {
        await activate.click({ force: true }).catch(() => {});
        await sleep(1300);
      }
      if ((await aiLabelState(page)).on) return true;
    }
    await sleep(1000);
  }
  return false;
}

/** Text of the Studio list row that carries this caption, or '' if there is none. */
async function scheduledRow(page, text) {
  await page.goto('https://www.tiktok.com/tiktokstudio/content', {
    waitUntil: 'domcontentloaded',
    timeout: 60000,
  });
  const start = norm(text).slice(0, 40);
  for (let i = 0; i < 15; i += 1) {
    await sleep(2000);
    const row = await page.evaluate((needle) => {
      let el = [...document.querySelectorAll('a, span, div')].find(
        (e) => e.children.length === 0 && (e.textContent || '').includes(needle),
      );
      for (let up = 0; el && up < 10; up += 1) {
        // biome-ignore lint/performance/useDomNodeTextContent: only the text Studio really shows
        const shown = el.innerText?.replace(/\s+/g, ' ').trim() ?? '';
        if (/\d{1,2}:\d{2}/.test(shown.replace(needle, ''))) return shown.slice(0, 300);
        el = el.parentElement;
      }
      return '';
    }, start);
    if (row) return row;
  }
  return '';
}

async function dismissUploadOverlays(page) {
  // "Automatische Inhaltsprüfungen aktivieren?" -> Abbrechen (don't opt in silently).
  const text = await bodyText(page);
  if (/Automatische Inhaltsprüfungen aktivieren|Turn on automatic content checks/i.test(text)) {
    const cancel = page
      .locator('[role="dialog"], [class*="Modal"], [class*="modal"]')
      .getByRole('button', { name: /^(Abbrechen|Cancel)$/ })
      .filter({ visible: true })
      .last();
    if (await cancel.count().catch(() => 0)) {
      await cancel.click({ force: true }).catch(() => {});
      await sleep(1000);
    }
  }
  const got = page
    .getByRole('button', { name: /^(Verstanden|Got it|Got it!)$/ })
    .filter({ visible: true })
    .last();
  if (await got.count().catch(() => 0)) {
    await got.click({ force: true }).catch(() => {});
    await sleep(800);
  }
}

// ---------------------------------------------------------------- login only

if (loginOnly) {
  await loginFlow();
  process.exit(0);
}

// ---------------------------------------------------------------- metadata

const { dir: episodeDir, slug } = findEpisodeDir(episodeArg);
const uploadMdPath = join(episodeDir, 'upload.md');
const videoFile = join(episodeDir, 'final.mp4');
if (!existsSync(uploadMdPath)) fail(`missing ${uploadMdPath}`);
if (!existsSync(videoFile)) fail(`missing ${videoFile} - build the episode first`);

const { caption, source: captionSource } = parseTikTokCaption(readFileSync(uploadMdPath, 'utf8'));
if ([...caption].length > MAX_CAPTION_CHARS) {
  fail(`TikTok caption is ${[...caption].length} chars (max ${MAX_CAPTION_CHARS})`);
}

let schedule = null;
if (publishAt !== undefined) {
  try {
    schedule = parseTiktokSchedule(publishAt);
  } catch (error) {
    fail(error.message);
  }
}

const history = readHistory();
const scheduled = history.find(
  (record) => record.kind === 'schedule' && record.episodeId === episodeArg,
);
const published = history.find(
  (record) => record.kind === 'publish' && record.episodeId === episodeArg,
);
const unresolvedIntent = history.find(
  (record) =>
    record.kind === 'publish-intent' &&
    record.episodeId === episodeArg &&
    !history.some(
      (r) => (r.kind === 'publish' || r.kind === 'schedule') && r.episodeId === episodeArg,
    ),
);
if (!force) {
  if (published) {
    fail(
      `episode ${episodeArg} already published on TikTok: ${published.permalink || published.videoId} (use --force to post again)`,
    );
  }
  if (scheduled) {
    fail(`episode ${episodeArg} is already scheduled on TikTok for ${scheduled.publishAt}`);
  }
  if (unresolvedIntent) {
    fail(
      `episode ${episodeArg} has an unresolved TikTok publish attempt (${unresolvedIntent.at}). Check the TikTok profile; if the video is not there, rerun with --force.`,
    );
  }
}

const fileAccount = configFileAccount();
try {
  assertTiktokConfigAccount({ configAccount: fileAccount, channel: CHANNEL, configPath: CONFIG });
} catch (error) {
  fail(error.message);
}
const account = TT_SESSION.account || fileAccount;
console.log(`[meta] episode ${episodeArg} (${slug || 'no-slug'})`);
console.log(
  `[meta] account ${account ? `@${account}` : '(wird beim Upload erkannt)'} | video ${videoFile} | AI label ON`,
);
console.log(
  `[launch] ${schedule ? `${schedule.dayLabel}, ${schedule.time} (${schedule.zone})` : 'immediately'}`,
);
console.log(`[caption:${captionSource}]\n${caption}`);
if (dryRun) {
  console.log('[dry-run] nothing was uploaded');
  process.exit(0);
}

// ---------------------------------------------------------------- browser upload

await ensureChrome();
const browser = await chromium.connectOverCDP(CDP_HTTP);
const context = browser.contexts()[0] ?? (await browser.newContext());
const page = await context.newPage();
let _createdIntent = false;

try {
  const state = await checkLoggedIn(page);
  if (!state.loggedIn) {
    fail(
      `nicht bei TikTok angemeldet (${state.reason}) - bitte zuerst im Chrome-Fenster anmelden: npm run episode:tiktok -- --login`,
    );
  }
  const detected = await detectAccount(page);
  let handle;
  try {
    handle = resolveTiktokAccount({ expected: account, detected });
  } catch (error) {
    fail(error.message);
  }
  console.log(`[account] ${handle ? `@${handle}` : '(unbekannt)'}`);

  // Baseline video links on the profile to identify the new post afterwards.
  let beforeLinks = [];
  if (handle) {
    try {
      await page.goto(`https://www.tiktok.com/@${handle}`, {
        waitUntil: 'domcontentloaded',
        timeout: 45000,
      });
      await sleep(3500);
      beforeLinks = await page.evaluate(() => [
        ...new Set(
          [...document.querySelectorAll('a[href*="/video/"]')]
            .map((a) => {
              const href = a.getAttribute('href') || '';
              const m = href.match(/\/@([^/]+)\/video\/(\d+)/);
              return m ? `/@${m[1]}/video/${m[2]}` : null;
            })
            .filter(Boolean),
        ),
      ]);
      console.log(`[profile] ${beforeLinks.length} existing video link(s) on @${handle}`);
    } catch {
      console.log('[profile] baseline profile check skipped');
    }
  }

  await page.goto(UPLOAD_URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await sleep(3500);
  if (/\/login/i.test(page.url())) {
    fail('TikTok-Session abgelaufen - bitte neu anmelden: npm run episode:tiktok -- --login');
  }

  // Hand the video to the file input.
  const fileInput = page.locator('input[type="file"]').first();
  if (!(await fileInput.count())) {
    const trigger = page.getByText(/Video hochladen|Select video|Hochladen|Upload/i).first();
    if (await trigger.count().catch(() => 0)) {
      await trigger.click({ force: true }).catch(() => {});
      await sleep(2000);
    }
    await fileInput.waitFor({ state: 'attached', timeout: 60000 }).catch(() => {});
  }
  if (!(await page.locator('input[type="file"]').count())) {
    fail('TikTok Upload-Dateifeld nicht gefunden (UI-Änderung oder nicht angemeldet?)');
  }

  const cdp = await context.newCDPSession(page);
  const evalHandle = await cdp.send('Runtime.evaluate', {
    expression: `document.querySelector('input[type="file"]')`,
  });
  if (!evalHandle.result?.objectId) fail('file input not found on TikTok upload page');
  await cdp.send('DOM.setFileInputFiles', {
    files: [videoFile],
    objectId: evalHandle.result.objectId,
  });
  console.log('[upload] file handed to TikTok Studio, waiting for upload to finish...');

  // Wait until TikTok Studio reports the file as uploaded; only then does the
  // auto-filled description ("final") stop being overwritten.
  {
    const deadline = Date.now() + 40 * 60 * 1000;
    let lastLog = 0;
    let done = false;
    while (Date.now() < deadline) {
      const text = await bodyText(page);
      if (/Fehlgeschlagen|Failed to upload|Upload failed|error uploading/i.test(text)) {
        fail(`TikTok upload error: ${text.slice(0, 300)}`);
      }
      const uploaded = /Hochgeladen|Uploaded|Upload complete|Hochladen abgeschlossen/i.test(text);
      const pending = /\d+(?:[.,]\d+)?%|verbleibend|remaining/i.test(text);
      if (uploaded && !pending) {
        done = true;
        break;
      }
      if (Date.now() - lastLog > 15000) {
        const pct = text.match(/\d+(?:[.,]\d+)?%/)?.[0];
        console.log(`[upload] Upload läuft${pct ? ` (${pct})` : ''}...`);
        lastLog = Date.now();
      }
      await sleep(2000);
    }
    if (!done) fail('TikTok upload did not finish in time');
  }
  console.log('[upload] upload finished');
  await sleep(1500);
  await dismissUploadOverlays(page);

  // Wait for the caption editor.
  const captionEditor = await (async () => {
    const selectors = [
      '[data-e2e="caption-input"]',
      '[contenteditable="true"][data-e2e*="caption"]',
      '.public-DraftEditor-content',
      'div[contenteditable="true"]',
      '[contenteditable="true"]',
      'textarea',
    ];
    const deadline = Date.now() + 300_000;
    while (Date.now() < deadline) {
      for (const selector of selectors) {
        const loc = page.locator(selector).filter({ visible: true }).first();
        if (await loc.count().catch(() => 0)) return loc;
      }
      const text = await bodyText(page);
      if (/Fehlgeschlagen|Failed to upload|error uploading/i.test(text)) {
        fail(`TikTok upload error: ${text.slice(0, 300)}`);
      }
      await sleep(2000);
    }
    fail('TikTok caption editor did not appear within 5 minutes');
  })();

  // Caption. Another tab in the same window can take the focus while typing, so retry.
  let actualCaption = '';
  for (let attempt = 0; attempt < 4; attempt += 1) {
    await page.bringToFront();
    await captionEditor.click({ force: true });
    await page.keyboard.press('Control+A').catch(() => {});
    await page.keyboard.press('Backspace').catch(() => {});
    await page.keyboard.insertText(caption);
    await sleep(1500);
    actualCaption = await captionEditor
      .evaluate((el) =>
        el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement
          ? el.value
          : el.textContent,
      )
      .catch(() => '');
    if (norm(actualCaption) === norm(caption)) break;
  }
  if (norm(actualCaption) !== norm(caption)) {
    fail(
      `caption text in TikTok composer does not match upload.md (got: ${norm(actualCaption).slice(0, 120)})`,
    );
  }
  console.log('[caption] set and verified');

  // AI-generated content disclosure
  const aiOn = await enableAiLabel(page);
  if (!aiOn) {
    fail(
      'KI-Kennzeichnung wurde auf der TikTok-Seite nicht gefunden/aktiviert - Upload abgebrochen. ' +
        'Bitte im TikTok Studio prüfen und das Tool anpassen.',
    );
  }
  // The first time, TikTok asks to confirm the label; only then does it count.
  await clearBlockers(page);
  if (!(await aiLabelState(page)).on) fail('AI label is off again after the pop-ups');
  console.log('[settings] AI label ON');

  if (schedule) {
    await dismissUploadOverlays(page);
    await setSchedule(page, schedule);
    console.log(`[schedule] set and verified: ${schedule.dayLabel}, ${schedule.time}`);
  }

  // Wait for processing, then find the enabled Post button.
  const postButton = await (async () => {
    const deadline = Date.now() + 30 * 60 * 1000;
    let lastLog = 0;
    while (Date.now() < deadline) {
      const text = await bodyText(page);
      if (
        /(^|\s)(Fehlgeschlagen|Etwas ist schiefgelaufen|Failed to upload)/.test(text) &&
        /upload/i.test(text)
      ) {
        fail(`TikTok reported an upload problem: ${text.slice(0, 300)}`);
      }
      const busy = /Wird hochgeladen|Wird verarbeitet|Uploading|Processing/i.test(text);
      const candidates = page.locator('[data-e2e="post_video_button"], button').filter({
        hasText: schedule ? /^(Planen|Schedule)$/i : /^(Posten|Post|Veröffentlichen|Publish)$/i,
      });
      const count = await candidates.count().catch(() => 0);
      if (!busy && count > 0) {
        for (let i = 0; i < count; i += 1) {
          const el = candidates.nth(i);
          const visible = await el.isVisible().catch(() => false);
          const disabled = await el
            .evaluate((b) => b.disabled || b.getAttribute('aria-disabled') === 'true')
            .catch(() => true);
          if (visible && !disabled) return el;
        }
      }
      if (Date.now() - lastLog > 15000) {
        console.log(`[upload] ${busy ? 'Verarbeitung läuft...' : 'warte auf Posten-Button...'}`);
        lastLog = Date.now();
      }
      await sleep(2000);
    }
    fail('timed out waiting for the enabled Post button');
  })();

  // While TikTok's short content check runs, a click on the button does nothing.
  const checkDeadline = Date.now() + 12 * 60_000;
  while (/Überprüfung läuft|Checking in progress/i.test(await bodyText(page))) {
    if (Date.now() > checkDeadline) fail('TikTok content check still running, nothing was posted');
    await sleep(5000);
  }

  if (schedule) await assertSchedule(page, schedule);
  appendHistory({
    kind: 'publish-intent',
    at: new Date().toISOString(),
    episodeId: episodeArg,
    slug,
  });
  _createdIntent = true;

  // Playwright's pointer click can miss the virtualized Studio button; a DOM
  // click reliably triggers the React handler.
  await postButton.evaluate((b) => b.click());
  console.log('[post] clicked, waiting for confirmation...');

  let confirmed = false;
  const confirmDeadline = Date.now() + 180_000;
  while (Date.now() < confirmDeadline) {
    await sleep(3000);
    const text = await bodyText(page);
    if (/Fehlgeschlagen|Etwas ist schiefgelaufen|Failed to post|Something went wrong/i.test(text)) {
      fail(`TikTok reported a post error: ${text.slice(0, 300)}`);
    }
    if (
      /Dein Video wird hochgeladen|Video wird hochgeladen|Video wurde veröffentlicht|Dein Video wurde veröffentlicht|Beitrag veröffentlicht|Your video is being uploaded|Video posted|Video is being posted|Your video has been posted/i.test(
        text,
      )
    ) {
      confirmed = true;
      break;
    }
    if (/\/tiktokstudio\/content/i.test(page.url())) {
      confirmed = true;
      break;
    }
  }
  if (!confirmed) {
    fail(`timed out waiting for TikTok post confirmation: ${(await bodyText(page)).slice(-400)}`);
  }

  if (schedule) {
    // Not public before launch, so the Studio list is the only proof.
    const row = await scheduledRow(page, caption);
    appendHistory({
      kind: 'schedule',
      at: new Date().toISOString(),
      episodeId: episodeArg,
      slug,
      publishAt: schedule.iso,
      username: handle || 'unknown',
      caption,
      aiGenerated: true,
      studioRow: row,
    });
    if (!row) fail('clicked "Planen", but the video is not in the Studio list; check there first');
    console.log(`[verify] Studio list: ${row}`);
    console.log(`[done] scheduled for ${schedule.dayLabel}, ${schedule.time}`);
    await page.close().catch(() => {});
    process.exit(0);
  }

  // Resolve the permalink from the page or the profile diff.
  let permalink = '';
  let videoId = '';
  {
    const text = await bodyText(page);
    const beforeSet = new Set(beforeLinks);
    for (const m of text.matchAll(/https:\/\/www\.tiktok\.com\/@([^/\s]+)\/video\/(\d+)/g)) {
      const candidate = `/@${m[1]}/video/${m[2]}`;
      // Studio pages can show links to older videos; only accept a link that
      // was not on the profile before this upload.
      if (beforeSet.has(candidate)) continue;
      permalink = `https://www.tiktok.com${candidate}`;
      videoId = m[2];
      if (!handle) handle = m[1];
      break;
    }
  }
  if (!permalink) {
    // The Studio content list links the new video; identify it via the baseline diff.
    await sleep(2000);
    const domLinks = await page.evaluate(() => [
      ...new Set(
        [...document.querySelectorAll('a[href*="/video/"]')]
          .map((a) => {
            const href = a.getAttribute('href') || '';
            const m = href.match(/\/@([^/]+)\/video\/(\d+)/);
            return m ? `/@${m[1]}/video/${m[2]}` : null;
          })
          .filter(Boolean),
      ),
    ]);
    const beforeSet = new Set(beforeLinks);
    const newLink = domLinks.find((href) => !beforeSet.has(href));
    if (newLink) {
      const id = newLink.split('/').pop();
      permalink = `https://www.tiktok.com${newLink}`;
      videoId = id ?? '';
    }
  }
  if (!permalink && handle) {
    for (let attempt = 0; attempt < 12 && !permalink; attempt += 1) {
      await sleep(5000);
      try {
        await page.goto(`https://www.tiktok.com/@${handle}`, {
          waitUntil: 'domcontentloaded',
          timeout: 45000,
        });
        await sleep(3000);
        const afterLinks = await page.evaluate(() => [
          ...new Set(
            [...document.querySelectorAll('a[href*="/video/"]')]
              .map((a) => {
                const href = a.getAttribute('href') || '';
                const m = href.match(/\/@([^/]+)\/video\/(\d+)/);
                return m ? `/@${m[1]}/video/${m[2]}` : null;
              })
              .filter(Boolean),
          ),
        ]);
        const beforeSet = new Set(beforeLinks);
        const newLink = afterLinks.find((href) => !beforeSet.has(href));
        if (newLink) {
          const id = newLink.split('/').pop();
          permalink = `https://www.tiktok.com${newLink}`;
          videoId = id ?? '';
        }
      } catch {
        // retry
      }
    }
  }
  if (!permalink) {
    console.warn('[warn] post confirmed, but no permalink found yet - check the TikTok profile');
  } else {
    try {
      const res = await fetch(`https://www.tiktok.com/oembed?url=${encodeURIComponent(permalink)}`);
      console.log(`[verify] oEmbed ${res.status} for ${permalink}`);
    } catch {
      // oEmbed verification is best-effort
    }
  }

  const record = {
    kind: 'publish',
    at: new Date().toISOString(),
    episodeId: episodeArg,
    slug,
    videoId: videoId || 'unknown',
    permalink,
    username: handle || 'unknown',
    caption,
    aiGenerated: true,
  };
  appendHistory(record);
  _createdIntent = false;
  console.log(`[done] ${permalink || '(permalink unbekannt)'}`);
  console.log(`[history] ${HISTORY}`);
} finally {
  await page.close().catch(() => {});
}
// Detach from the long-lived CDP Chrome connection cleanly.
process.exit(0);
