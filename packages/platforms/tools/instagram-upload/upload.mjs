#!/usr/bin/env node
/**
 * Release an episode as an Instagram Reel through the logged-in Instagram web
 * composer using Playwright over CDP.
 *
 * Usage: node tools/instagram-upload/upload.mjs <episodeId> [--dry-run] [--force]
 *
 * Reads:
 *   episodes/<id>-<slug>/upload.md        ## Instagram Reel caption section
 *   episodes/<id>-<slug>/final.mp4        video file
 *   content/instagram/history.jsonl       duplicate protection / publish log
 *
 * Writes:
 *   content/instagram/history.jsonl       append-only publish record
 *
 * Requires Chrome running with --remote-debugging-port=9222 on a profile logged
 * into the channel's Instagram account (from channel.json). Same profile as
 * tools/youtube-upload and tools/gemini-cdp. If Chrome is not running with that
 * port, this script launches it.
 */
import { execFileSync, spawn } from 'node:child_process';
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  statSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { chromium } from 'playwright-core';
import { loadChannel, platformSession } from '../channel/config.mjs';
import { resolveUploadChannel } from '../channel/upload-guard.mjs';
import { copyArgs, mediaId as mediaNumber, needsCopy } from './fit.mjs';

const ROOT = process.cwd();
let CHANNEL_SLUG;
try {
  CHANNEL_SLUG = resolveUploadChannel({ cwd: ROOT, env: process.env });
} catch (error) {
  fail(error.message);
}
const IG_SESSION = platformSession(loadChannel(CHANNEL_SLUG), 'instagram');
const CDP_PORT = String(IG_SESSION.port);
const CDP_HTTP = `http://127.0.0.1:${CDP_PORT}`;
const PROFILE_DIR = IG_SESSION.profileDir;
const ACCOUNT = IG_SESSION.account;
const HISTORY = join(ROOT, 'content', 'instagram', 'history.jsonl');

const KNOWN = new Set(['--dry-run', '--force']);
const args = process.argv.slice(2);
// This tool posts at once: an option it does not know must never end in a post.
const strange = args.filter((a) => a.startsWith('--') && !KNOWN.has(a.split('=')[0]));
if (strange.length) throw new Error(`unknown option ${strange.join(' ')}: ${[...KNOWN].join(' ')}`);
const episodeArg = args.find((a) => !a.startsWith('--'));
const dryRun = args.includes('--dry-run');
const force = args.includes('--force');

if (!episodeArg) {
  console.error('usage: node tools/instagram-upload/upload.mjs <episodeId> [--dry-run] [--force]');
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
    .trim();

// ---------------------------------------------------------------- metadata

function findEpisodeDir(id) {
  const eps = join(ROOT, 'episodes');
  const match = readdirSync(eps).find((name) => name === id || name.startsWith(`${id}-`));
  if (!match) fail(`episode ${id} not found under episodes/`);
  return { dir: join(eps, match), slug: match === id ? '' : match.slice(id.length + 1) };
}

function parseInstagramCaption(markdown) {
  const lines = markdown.split(/\r?\n/);
  const headings = [];
  lines.forEach((line, index) => {
    if (/^##\s+Instagram Reel\s*$/.test(line)) headings.push(index);
  });
  if (headings.length === 0) fail('Instagram Reel section missing from upload.md');
  if (headings.length > 1) fail('multiple Instagram Reel sections found in upload.md');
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
  if (!caption) fail('Instagram Reel caption is empty in upload.md');
  return caption;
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

const { dir: episodeDir, slug } = findEpisodeDir(episodeArg);
const uploadMdPath = join(episodeDir, 'upload.md');
const videoFile = join(episodeDir, 'final.mp4');
if (!existsSync(uploadMdPath)) fail(`missing ${uploadMdPath}`);
if (!existsSync(videoFile)) fail(`missing ${videoFile} - build the episode first`);

const caption = parseInstagramCaption(readFileSync(uploadMdPath, 'utf8'));
const history = readHistory();
const existing = history.find(
  (record) => record.kind === 'publish' && record.episodeId === episodeArg,
);
if (existing && !force) {
  fail(
    `episode ${episodeArg} already published: ${existing.permalink || existing.mediaId} (use --force to post again)`,
  );
}

console.log(`[meta] episode ${episodeArg} (${slug || 'no-slug'})`);
console.log(
  `[meta] account @${ACCOUNT} | video ${videoFile} | AI label ON | Facebook cross-post OFF`,
);
console.log(`[caption]\n${caption}`);
if (dryRun) {
  console.log('[dry-run] nothing was uploaded');
  process.exit(0);
}

/** Instagram stores big files in 720p only, so a big film goes out as a smaller copy (fit.mjs). */
function fittingFile(file) {
  if (!needsCopy(statSync(file).size)) return file;
  const seconds = Number(
    execFileSync(
      'ffprobe',
      `-v error -show_entries format=duration -of csv=p=0`.split(' ').concat(file),
    ),
  );
  const copy = join(ROOT, 'build', 'instagram', `${episodeArg}.mp4`);
  mkdirSync(dirname(copy), { recursive: true });
  execFileSync('ffmpeg', copyArgs(file, copy, seconds), { stdio: ['ignore', 'ignore', 'inherit'] });
  const size = statSync(copy).size;
  if (needsCopy(size)) fail(`the copy for Instagram is still ${size} bytes`);
  console.log(`[video] smaller copy, ${(size / 1e6).toFixed(0)} MB, so that Instagram keeps 1080p`);
  return copy;
}
const uploadFile = fittingFile(videoFile);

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

async function reelLinks(page) {
  return page
    .locator(`a[href*="/${ACCOUNT}/reel/"]`)
    .evaluateAll((els) => [...new Set(els.map((el) => el.getAttribute('href')).filter(Boolean))]);
}

/** Instagram preselects a square crop, which cuts off the top and bottom of a 9:16 video. */
async function selectPortraitCrop(page) {
  const dialog = page.locator('[role="dialog"]').last();
  await dialog
    .locator(
      'button:has(svg[aria-label="Zuschnitt auswählen"]), button:has(svg[aria-label="Select crop"])',
    )
    .first()
    .click({ force: true });
  await dialog.getByText('9:16', { exact: true }).first().click({ force: true });
  // The frame resizes with an animation, so poll until it has settled.
  let ratio = 0;
  for (let i = 0; i < 20; i += 1) {
    await sleep(500);
    ratio = await dialog
      .locator('video')
      .first()
      .evaluate((video) => {
        let el = video;
        while (el && getComputedStyle(el).overflow !== 'hidden') el = el.parentElement;
        const box = (el ?? video).getBoundingClientRect();
        return box.width / box.height;
      });
    if (Math.abs(ratio - 9 / 16) <= 0.02) break;
  }
  if (Math.abs(ratio - 9 / 16) > 0.02) fail(`9:16 crop was not applied (ratio ${ratio})`);
  console.log('[upload] crop 9:16 selected');
}

await ensureChrome();
const browser = await chromium.connectOverCDP(CDP_HTTP);
const context = browser.contexts()[0] ?? (await browser.newContext());
const page =
  context.pages().find((p) => p.url().includes(`instagram.com/${ACCOUNT}`)) ??
  context.pages().find((p) => p.url().includes('instagram.com')) ??
  (await context.newPage());

try {
  await page.goto(`https://www.instagram.com/${ACCOUNT}/`, {
    waitUntil: 'domcontentloaded',
    timeout: 60000,
  });
  await sleep(4000);
  if (page.url().includes('/accounts/login')) {
    fail(`Instagram is not logged in on the CDP Chrome profile (needed @${ACCOUNT})`);
  }
  // Active-account guard: when several accounts are signed in on the same
  // Chrome profile, the composer posts as the *active* account. "Profil
  // bearbeiten" / "Edit profile" only appears on the target account's own
  // profile, so its absence means the wrong account is active → stop before
  // anything is uploaded.
  const ownProfileAction = await page
    .getByText(/^(Profil bearbeiten|Edit profile)$/)
    .first()
    .waitFor({ state: 'visible', timeout: 10000 })
    .then(() => true)
    .catch(() => false);
  if (!ownProfileAction) {
    fail(
      `active Instagram account on the CDP Chrome profile is not @${ACCOUNT} — switch to @${ACCOUNT} in that browser window first`,
    );
  }
  console.log(`[instagram] active account verified: @${ACCOUNT}`);
  const beforeReels = await reelLinks(page);
  console.log(`[instagram] logged in, profile has ${beforeReels.length} visible Reel link(s)`);

  // 1. Open composer. New sidebar (2026): the create icon is an `a[href="#"]`
  // whose svg is labelled "Beitrag" and opens the post dialog directly.
  // Older layout showed a menu (Erstellen -> Beitrag) first.
  const createIcon = page.locator(
    'a[href="#"]:has(svg[aria-label="Beitrag"]), a[href="#"]:has(svg[aria-label="Erstellen"]), a[href="#"]:has(svg[aria-label="Neuer Beitrag"]), a[href="#"]:has(svg[aria-label="Create"]), a[href="#"]:has(svg[aria-label="New post"])',
  );
  if (await createIcon.count()) {
    await createIcon.first().click({ force: true });
  } else {
    await page
      .locator('a[href="#"]')
      .filter({ hasText: /Erstellen|Neuer Beitrag|Create|New post/i })
      .first()
      .click({ force: true });
    await sleep(1500);
    await page
      .locator('div')
      .filter({ hasText: /^(Beitrag|Post)$/ })
      .first()
      .click({ force: true });
  }
  await sleep(3000);

  // 2. Hand the MP4 to the file input via CDP (Playwright's setInputFiles
  // refuses files > 50 MB over CDP).
  const cdp = await context.newCDPSession(page);
  const evalHandle = await cdp.send('Runtime.evaluate', {
    expression: `Array.from(document.querySelectorAll('input[type=file]')).find((el) => (el.accept || '').includes('video/mp4'))`,
  });
  if (!evalHandle.result?.objectId) fail('video file input not found in composer');
  await cdp.send('DOM.setFileInputFiles', {
    files: [uploadFile],
    objectId: evalHandle.result.objectId,
  });
  console.log('[upload] file handed to Instagram, waiting for crop screen...');

  // 3. Crop screen: dismiss Reels info popup if present, click Weiter
  let cropReady = false;
  for (let i = 0; i < 30; i += 1) {
    await sleep(1000);
    const ok = page
      .locator('button, [role="button"]')
      .filter({ hasText: /^OK$/ })
      .filter({ visible: true })
      .first();
    if (await ok.count()) {
      await ok.click({ force: true }).catch(() => {});
      await sleep(700);
    }
    const weiter = page
      .locator('button, [role="button"]')
      .filter({ hasText: /^(Weiter|Next)$/ })
      .filter({ visible: true })
      .first();
    if ((await weiter.count()) > 0) {
      const dialogText = (await page.locator('[role="dialog"]').allInnerTexts()).join(' ');
      if (/Zuschneiden|Crop/i.test(dialogText)) {
        await selectPortraitCrop(page);
        await weiter.click({ force: true });
        cropReady = true;
        console.log('[upload] crop -> edit');
        break;
      }
    }
  }
  if (!cropReady) fail('timed out waiting for crop screen');
  await sleep(5000);

  // 4. Edit screen -> caption/settings screen
  const weiter2 = page
    .locator('button, [role="button"]')
    .filter({ hasText: /^(Weiter|Next)$/ })
    .filter({ visible: true })
    .first();
  await weiter2.waitFor({ state: 'visible', timeout: 30000 });
  await weiter2.click({ force: true });
  console.log('[upload] edit -> caption');
  await sleep(5000);

  const dialog = page
    .locator('[role="dialog"]')
    .filter({ has: page.locator('[role="textbox"]') })
    .filter({ hasText: /Neues Reel|New reel/i })
    .first();
  await dialog.waitFor({ state: 'visible', timeout: 30000 });

  // 5. Caption
  const box = dialog.locator('[role="textbox"]').first();
  await box.click({ force: true });
  await page.keyboard.press('Control+A').catch(() => {});
  await page.keyboard.press('Backspace').catch(() => {});
  await page.keyboard.insertText(caption);
  await sleep(1200);
  if (norm(await box.innerText()) !== norm(caption)) {
    fail('caption text in Instagram composer does not match upload.md');
  }
  console.log('[caption] set and verified');

  // 6. AI label ON, Facebook cross-post OFF
  const switchCount = await dialog.locator('input[role="switch"]').count();
  if (switchCount < 1) fail('AI label switch not found');
  const ai = dialog.locator('input[role="switch"]').nth(0);
  if (!(await ai.isChecked())) await ai.evaluate((el) => el.click());
  await sleep(700);
  if (!(await ai.isChecked())) fail('AI label switch did not turn on');
  if (switchCount > 1) {
    const fb = dialog.locator('input[role="switch"]').nth(1);
    if (await fb.isChecked()) {
      await fb.evaluate((el) => el.click());
      await sleep(700);
      if (await fb.isChecked()) fail('Facebook cross-post switch did not turn off');
    }
  }
  console.log('[settings] AI label ON, Facebook cross-post OFF');

  // 7. Share and wait for Instagram's real confirmation (transcoding can take minutes)
  const share = dialog
    .locator('button, [role="button"]')
    .filter({ hasText: /^(Teilen|Share)$/ })
    .first();
  await share.click({ force: true });
  console.log('[share] clicked, waiting for confirmation...');

  let confirmed = false;
  for (let i = 0; i < 96; i += 1) {
    await sleep(5000);
    const joined = (
      await page
        .locator('[role="dialog"]')
        .allInnerTexts()
        .catch(() => [])
    )
      .join(' | ')
      .replace(/\s+/g, ' ')
      .trim();
    if (i % 3 === 0) console.log(`[share] t=${(i + 1) * 5}s ${joined.slice(0, 120)}`);
    if (
      /Etwas ist schiefgelaufen|Konnte nicht geteilt|Fehler beim Teilen|Something went wrong|Couldn't share/i.test(
        joined,
      )
    ) {
      fail(`Instagram reported a share error: ${joined.slice(0, 400)}`);
    }
    if (
      /Dein Reel wurde geteilt|Reel wurde geteilt|Reel geteilt|Your reel was shared|Reel shared/i.test(
        joined,
      ) &&
      !/Wird geteilt|Sharing/i.test(joined)
    ) {
      confirmed = true;
      console.log('[share] Instagram confirmed the Reel was shared');
      break;
    }
  }
  if (!confirmed) fail('timed out waiting for Instagram share confirmation');

  // 8. Verify on profile and find the new Reel permalink
  await sleep(3000);
  await page.goto(`https://www.instagram.com/${ACCOUNT}/`, {
    waitUntil: 'domcontentloaded',
    timeout: 60000,
  });
  await sleep(5000);
  let afterReels = await reelLinks(page);
  for (let i = 0; i < 10 && afterReels.length <= beforeReels.length; i += 1) {
    await sleep(2000);
    afterReels = await reelLinks(page);
  }
  const beforeSet = new Set(beforeReels);
  const newLink = afterReels.find((href) => !beforeSet.has(href));
  if (!newLink) fail('share was confirmed but no new Reel link appeared on the profile');
  const permalink = `https://www.instagram.com${newLink}`;
  const mediaId = newLink.split('/').filter(Boolean).pop() ?? 'unknown';

  appendHistory({
    kind: 'publish',
    at: new Date().toISOString(),
    episodeId: episodeArg,
    slug,
    containerId: 'web-ui',
    mediaId,
    permalink,
    username: ACCOUNT,
    caption,
    mediaProductType: 'REELS',
    isAiGenerated: true,
  });
  const stored = await page
    .evaluate(async (id) => {
      const answer = await fetch(`/api/v1/media/${id}/info/`, {
        headers: { 'X-IG-App-ID': '936619743392459' },
      });
      const item = answer.ok ? (await answer.json()).items?.[0] : undefined;
      return item && `${item.original_width}x${item.original_height}`;
    }, mediaNumber(mediaId))
    .catch(() => undefined);
  console.log(`[verify] Instagram stores it in ${stored ?? 'an unknown size'}`);
  if (stored && !stored.startsWith('1080')) console.warn('[warn] not stored in 1080p');
  console.log(`[done] ${permalink}`);
  console.log(`[history] ${HISTORY}`);
} finally {
  await browser.close().catch(() => {});
}
