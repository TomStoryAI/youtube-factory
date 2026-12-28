#!/usr/bin/env node
/**
 * Upload and publish an episode to YouTube Studio via Playwright over CDP.
 *
 * Usage: node tools/youtube-upload/upload.mjs <episodeId> [--force]
 *
 * Reads:
 *   episodes/<id>-<slug>/work/upload.json   metadata (title, description, tags, ...);
 *                                           visibility "scheduled" + publishAt = launch later
 *   episodes/<id>-<slug>/final.mp4          video file
 *   content/promo/config.json               ownChannelId
 *   .secrets/youtube-oauth.json             optional; used for API verification
 *
 * Writes:
 *   episodes/<id>-<slug>/work/release.json  { videoId, url, title, visibility, ... }
 *
 * Requires Chrome running with --remote-debugging-port=9222 on a profile that is
 * logged into the Google account with access to the channel's brand channel
 * (same profile as tools/gemini-cdp, default $TEMP/gemini-cdp-profile). If Chrome
 * is not running with that port, this script launches it.
 */
import { spawn } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { loadChannel, platformSession } from '../channel/config.mjs';
import { assertYoutubeChannelId, resolveUploadChannel } from '../channel/upload-guard.mjs';
import { videoFromText } from './link.mjs';
import { checkMetaVisibility } from './schedule.mjs';
import {
  dismissPrecheckNotice,
  readStudioRow,
  setSchedule,
  waitForPrecheck,
} from './studio-schedule.mjs';
import { studioFor } from './switch.mjs';

const ROOT = process.cwd();
let CHANNEL_SLUG;
try {
  CHANNEL_SLUG = resolveUploadChannel({ cwd: ROOT, env: process.env });
} catch (error) {
  fail(error.message);
}
const CHANNEL = loadChannel(CHANNEL_SLUG);
const YT_SESSION = platformSession(CHANNEL, 'youtube');
const CDP_PORT = String(YT_SESSION.port);
const CDP_HTTP = `http://127.0.0.1:${CDP_PORT}`;
const PROFILE_DIR = YT_SESSION.profileDir;
const args = process.argv.slice(2);
const episodeArg = args.find((a) => !a.startsWith('--'));
const force = args.includes('--force');

if (!episodeArg) {
  console.error('usage: node tools/youtube-upload/upload.mjs <episodeId> [--force]');
  process.exit(1);
}

function fail(message) {
  console.error(`error: ${message}`);
  process.exit(1);
}

function findEpisodeDir(id) {
  const eps = join(ROOT, 'episodes');
  const match = readdirSync(eps).find((name) => name === id || name.startsWith(`${id}-`));
  if (!match) fail(`episode ${id} not found under episodes/`);
  return join(eps, match);
}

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

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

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
  for (let i = 0; i < 30; i++) {
    await sleep(500);
    if (await cdpAlive()) return;
  }
  fail(`Chrome did not open CDP port ${CDP_PORT}`);
}

async function clickForce(locator) {
  await locator.waitFor({ state: 'attached', timeout: 30000 });
  await locator.click({ force: true });
}

function logProgress(prefix, text) {
  const status = text.match(
    /(Wird hochgeladen[^\n]*|Wird geprüft[^\n]*|Vorabprüfung abgeschlossen[^\n]*)/,
  );
  if (status) console.log(`${prefix} ${status[1]}`);
}

// ---------------------------------------------------------------- metadata

const episodeDir = findEpisodeDir(episodeArg);
const uploadJsonPath = join(episodeDir, 'work', 'upload.json');
const releasePath = join(episodeDir, 'work', 'release.json');
if (!existsSync(uploadJsonPath)) {
  fail(`missing ${uploadJsonPath} - create it from upload.md (title, description, tags, ...)`);
}
if (existsSync(releasePath) && !force) {
  const existing = JSON.parse(readFileSync(releasePath, 'utf8'));
  fail(`already released: ${existing.url} (work/release.json exists; use --force to upload again)`);
}

const meta = JSON.parse(readFileSync(uploadJsonPath, 'utf8'));
const required = ['title', 'description', 'tags', 'language', 'visibility'];
for (const key of required) {
  if (meta[key] === undefined || meta[key] === null || meta[key] === '')
    fail(`upload.json missing "${key}"`);
}
let schedule;
try {
  schedule = checkMetaVisibility(meta);
} catch (error) {
  fail(error.message);
}
if (meta.title.length > 100) fail(`title is ${meta.title.length} chars (max 100)`);
const description =
  [...meta.description].length > 5000 ? meta.description.slice(0, 5000) : meta.description;

let channelId;
try {
  channelId = assertYoutubeChannelId({ metaChannelId: meta.channelId, channel: CHANNEL });
} catch (error) {
  fail(error.message);
}
if (!channelId) {
  fail(
    `no YouTube channel id: set channels/${CHANNEL.slug}/channel.json → youtube.channelId ` +
      '(run "npm run channel:setup -- ' +
      CHANNEL.slug +
      ' --platform youtube") or add "channelId" to upload.json',
  );
}
const videoFile = resolve(episodeDir, meta.video ?? 'final.mp4');
if (!existsSync(videoFile)) fail(`video file not found: ${videoFile}`);

console.log(`[meta] ${meta.title}`);
console.log(`[meta] channel ${channelId} | video ${videoFile} | visibility ${meta.visibility}`);

// ---------------------------------------------------------------- browser

await ensureChrome();
const browser = await chromium.connectOverCDP(CDP_HTTP);
const context = browser.contexts()[0] ?? (await browser.newContext());
const page = await studioFor(context, { channelId, handle: CHANNEL.youtube?.handle }).catch(
  (error) => fail(error.message),
);

try {
  await page.waitForTimeout(2000);
  if (!page.url().includes(`/channel/${channelId}`)) {
    fail(
      `Studio redirected to ${page.url()} instead of channel ${channelId} - wrong Google account?`,
    );
  }
  console.log(`[studio] channel page ready: ${page.url()}`);

  // Open the upload dialog and hand the file to Chrome via CDP (Playwright's
  // setInputFiles rejects files > 50 MB over CDP).
  const dlg = page.locator('ytcp-uploads-dialog');
  if (!(await dlg.count())) {
    // Only an empty video list has its own upload button; otherwise it is in the "Erstellen" menu.
    const direct = page.locator('button[aria-label="Videos hochladen"]').first();
    const create = page.locator('button[aria-label="Erstellen"]').first();
    await direct.or(create).first().waitFor({ state: 'attached', timeout: 30000 });
    await page.waitForTimeout(3000);
    if (await direct.count()) {
      await clickForce(direct);
    } else {
      await clickForce(create);
      const item = page
        .locator('tp-yt-paper-item:visible', { hasText: 'Videos hochladen' })
        .first();
      await item.waitFor({ state: 'visible', timeout: 10000 });
      await item.click();
    }
    await page.waitForTimeout(2000);
  }
  if (!(await dlg.count())) fail('upload dialog did not open');

  const cdp = await context.newCDPSession(page);
  const evalHandle = await cdp.send('Runtime.evaluate', {
    expression: `document.querySelector('ytcp-uploads-dialog input[type=file]')`,
  });
  if (!evalHandle.result?.objectId) fail('file input not found in upload dialog');
  await cdp.send('DOM.setFileInputFiles', {
    files: [videoFile],
    objectId: evalHandle.result.objectId,
  });
  console.log('[upload] file handed to Studio, waiting for details step...');

  // Wait for the DETAILS step with an editable title.
  const deadline = Date.now() + 120000;
  while (Date.now() < deadline) {
    await page.waitForTimeout(1000);
    const step = await page.evaluate(() =>
      document.querySelector('ytcp-uploads-dialog')?.getAttribute('workflow-step'),
    );
    if (step === 'DETAILS') break;
  }
  if (
    (await page.evaluate(() =>
      document.querySelector('ytcp-uploads-dialog')?.getAttribute('workflow-step'),
    )) !== 'DETAILS'
  ) {
    fail('timed out waiting for DETAILS step');
  }

  // Title + description
  const boxes = dlg.locator('#textbox');
  await boxes.nth(0).click({ force: true });
  await page.keyboard.press('Control+A');
  await page.keyboard.insertText(meta.title);
  await page.waitForTimeout(400);
  await boxes.nth(1).click({ force: true });
  await page.keyboard.insertText(description);
  await page.waitForTimeout(600);
  console.log('[details] title and description set');
  // Studio says so within seconds and greys the form out; without this the tool dies at the next field.
  await page.waitForTimeout(3000);
  if (/Tägliches Upload-Limit erreicht/.test(await dlg.innerText())) {
    await dlg
      .locator('#close-button, [aria-label="Schließen"]')
      .first()
      .click()
      .catch(() => {});
    fail(
      'daily upload limit reached; nothing was uploaded, try again when older uploads are 24 h old',
    );
  }

  // Audience
  const kidsRadio = meta.madeForKids ? 'VIDEO_MADE_FOR_KIDS_MFK' : 'VIDEO_MADE_FOR_KIDS_NOT_MFK';
  await clickForce(dlg.locator(`tp-yt-paper-radio-button[name="${kidsRadio}"]`));

  // Expand advanced options
  const more = dlg.locator('button[aria-label="Erweiterte Einstellungen anzeigen"]');
  if (await more.count()) {
    await clickForce(more.first());
    await page.waitForTimeout(1200);
  }

  // Tags
  const tagInput = dlg.locator('input[aria-label="Tags"]');
  await tagInput.waitFor({ state: 'attached', timeout: 15000 });
  await tagInput.click({ force: true });
  for (const tag of meta.tags) {
    await page.keyboard.type(String(tag));
    await page.keyboard.press('Enter');
    await page.waitForTimeout(120);
  }
  await page.waitForTimeout(400);
  console.log('[details] tags set');

  // Paid promotion
  const paidRadio = meta.paidPromotion
    ? 'VIDEO_PAID_PRODUCT_PLACEMENT_NOTIFY'
    : 'VIDEO_PAID_PRODUCT_PLACEMENT_NO';
  await clickForce(dlg.locator(`tp-yt-paper-radio-button[name="${paidRadio}"]`));

  // Altered / synthetic content disclosure (default true: AI images + voice)
  const altered = meta.alteredContent ?? true;
  await clickForce(
    dlg.locator(
      `tp-yt-paper-radio-button[name="${altered ? 'VIDEO_HAS_ALTERED_CONTENT_YES' : 'VIDEO_HAS_ALTERED_CONTENT_NO'}"]`,
    ),
  );

  // Video language
  if (meta.language) {
    const langTrigger = dlg.locator('ytcp-dropdown-trigger', { hasText: 'Videosprache' }).first();
    if (await langTrigger.count()) {
      await clickForce(langTrigger);
      await page.waitForTimeout(600);
      const clicked = await page.evaluate((label) => {
        const item = [...document.querySelectorAll('tp-yt-paper-item')].find(
          (el) => el.offsetParent !== null && el.textContent.trim() === label,
        );
        if (!item) return false;
        item.click();
        return true;
      }, meta.language);
      await page.waitForTimeout(700);
      if (!clicked) console.warn(`[warn] language "${meta.language}" not found in dropdown`);
      else console.log(`[details] language set: ${meta.language}`);
    }
  }

  // Category: new channels start with "Menschen & Blogs", so pick the requested one if it differs.
  if (meta.category) {
    const trigger = dlg
      .locator('#category ytcp-dropdown-trigger, #category-container ytcp-dropdown-trigger')
      .first();
    const current = async () => (await trigger.innerText().catch(() => '')).trim();
    if ((await current()) !== meta.category && (await trigger.count())) {
      await clickForce(trigger);
      await page.waitForTimeout(700);
      await page.evaluate((label) => {
        const item = [...document.querySelectorAll('tp-yt-paper-item')].find(
          (el) => el.offsetParent !== null && el.textContent.trim() === label,
        );
        if (item) item.click();
        else document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      }, meta.category);
      await page.waitForTimeout(700);
    }
    if ((await current()) !== meta.category)
      console.warn(`[warn] category "${meta.category}" is not set - check it in Studio`);
    else console.log(`[details] category ok: ${meta.category}`);
  }
  console.log('[details] metadata filled');

  // Wait until upload/processing finished on the details step.
  // A long film can have a gigabyte; 40 minutes are enough for a Short only.
  const minutes = Math.max(40, Math.ceil(statSync(videoFile).size / 1e7));
  const uploadDeadline = Date.now() + minutes * 60 * 1000;
  let uploaded = false;
  let lastLog = 0;
  while (Date.now() < uploadDeadline) {
    const { text, nextDisabled } = await page.evaluate(() => {
      const d = document.querySelector('ytcp-uploads-dialog');
      const next = [...(d?.querySelectorAll('button') ?? [])]
        .filter((b) => (b.textContent || '').trim() === 'Weiter')
        .pop();
      return {
        // biome-ignore lint/performance/useDomNodeTextContent: textContent would include Studio's hidden "Wird hochgeladen…"
        text: d?.innerText || '',
        nextDisabled: next?.getAttribute('aria-disabled') === 'true',
      };
    });
    if (Date.now() - lastLog > 10000) {
      logProgress('[upload]', text);
      lastLog = Date.now();
    }
    const busy = /Wird hochgeladen|Wird geprüft/.test(text);
    if (text.includes('Tägliches Upload-Limit erreicht')) fail('daily upload limit reached');
    if (!busy && !nextDisabled && text.includes('Vorabprüfung')) {
      uploaded = true;
      break;
    }
    await page.waitForTimeout(2000);
  }
  if (!uploaded)
    fail(`upload not finished after ${minutes} minutes; the tab goes on, finish it in Studio`);
  console.log('[upload] processing finished');

  // Advance to the Sichtbarkeit (REVIEW) step.
  let reachedReview = false;
  for (let attempt = 0; attempt < 12; attempt++) {
    const step = await page.evaluate(() =>
      document.querySelector('ytcp-uploads-dialog')?.getAttribute('workflow-step'),
    );
    if (step === 'REVIEW') {
      reachedReview = true;
      break;
    }
    const next = dlg.locator('button', { hasText: /^Weiter$/ }).last();
    if (!(await next.count())) break;
    await next.click({ force: true });
    await page.waitForTimeout(1500);
  }
  if (!reachedReview) fail('could not reach Sichtbarkeit step');

  if (schedule) {
    let seen;
    try {
      seen = await setSchedule(page, schedule);
    } catch (error) {
      fail(error.message);
    }
    console.log(`[schedule] Studio shows ${seen.date} ${seen.time} | ${seen.zone.trim()}`);
  } else {
    const visibilityName = meta.visibility.toUpperCase();
    await clickForce(dlg.locator(`tp-yt-paper-radio-button[name="${visibilityName}"]`));
    await page.waitForTimeout(800);
    const checked = await dlg
      .locator(`tp-yt-paper-radio-button[name="${visibilityName}"]`)
      .getAttribute('aria-checked');
    if (checked !== 'true') fail(`visibility radio ${visibilityName} did not select`);
  }

  if (meta.visibility === 'public') {
    // Publishing while Studio still checks the video can get it restricted, and Studio stops to ask.
    const checked = await waitForPrecheck(page);
    console.log(`[publish] precheck: ${checked}`);
  }

  // The link element first: in the text of the whole dialog other words can follow the id directly.
  const readLink = async () => {
    const texts = await page.evaluate(() => {
      const dialog = document.querySelector('ytcp-uploads-dialog');
      const links = [
        ...document.querySelectorAll('ytcp-uploads-dialog a, ytcp-video-share-dialog a'),
      ];
      return [...links.map((a) => a.href), dialog?.textContent ?? ''];
    });
    return texts.map(videoFromText).find(Boolean) ?? null;
  };
  const linkBefore = await readLink();

  // Publish / save
  const publishLabel = schedule
    ? /^\s*Veröffentlichungszeitpunkt festlegen\s*$/
    : /^(Veröffentlichen|Speichern)$/;
  const publishBtn = dlg.locator('button', { hasText: publishLabel }).last();
  await clickForce(publishBtn);
  console.log('[publish] clicked, waiting for confirmation...');

  let link = linkBefore;
  let confirmed = false;
  const pubDeadline = Date.now() + 60000;
  while (Date.now() < pubDeadline) {
    await page.waitForTimeout(1000);
    // Studio keeps the texts of all its messages hidden in the page: for "public" only the seen ones count.
    const body = await page.evaluate(
      // biome-ignore lint/performance/useDomNodeTextContent: hidden messages must not count
      (all) => (all ? document.body.textContent : document.body.innerText),
      Boolean(schedule),
    );
    const done = schedule
      ? // The second text appears while Studio is still processing the video.
        /Veröffentlichungszeitpunkt festgelegt|Dein Video wird am .{5,60} auf .öffentlich. gestellt/
      : /Video veröffentlicht|Video wird verarbeitet|Video ist veröffentlicht|Video wurde veröffentlicht|Video gespeichert|Änderungen gespeichert/;
    if (done.test(body)) {
      confirmed = true;
      link = (await readLink()) ?? videoFromText(body) ?? link;
      break;
    }
    const notice = await dismissPrecheckNotice(page);
    if (notice) console.log(`[publish] notice dismissed (${notice.clicked}): ${notice.text}`);
  }
  if (!confirmed) fail('publish confirmation did not appear');
  if (!link) fail('could not determine video link');
  const { id: videoId, url: cleanUrl } = link;
  console.log(`[publish] confirmed: ${cleanUrl}`);

  // Verify publicly via oEmbed. Scheduled videos are private until launch: read Studio instead.
  let oembedTitle = null;
  let studioRow = null;
  if (schedule) {
    // Studio shows "Ausstehend" while it still processes the file; a long film needs longer.
    for (let attempt = 0; attempt < 12; attempt++) {
      studioRow = await readStudioRow(page, channelId, videoId);
      if (studioRow && studioRow.visibility !== 'Ausstehend') break;
      await page.waitForTimeout(10000);
    }
    if (studioRow?.visibility === 'Geplant' && studioRow.date.startsWith(schedule.date)) {
      console.log(`[verify] Studio list: ${JSON.stringify(studioRow)}`);
    } else {
      console.error(`[verify] NOT CONFIRMED, check Studio: ${JSON.stringify(studioRow)}`);
      process.exitCode = 1;
    }
  } else {
    const oembedUrl = `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`;
    let oembedRes = await fetch(oembedUrl);
    // YouTube needs up to some minutes until everybody can see a new video.
    for (let i = 0; i < 18 && meta.visibility === 'public' && !oembedRes.ok; i++) {
      await page.waitForTimeout(10000);
      oembedRes = await fetch(oembedUrl);
    }
    if (meta.visibility === 'public' && !oembedRes.ok) {
      console.error(`[verify] NOT PUBLIC (${oembedRes.status}), check Studio: ${cleanUrl}`);
      process.exitCode = 1;
    }
    // Studio's closing notice counts as an open upload and would block the next channel switch.
    await page
      .getByRole('button', { name: 'Schließen' })
      .filter({ visible: true })
      .last()
      .click({ timeout: 15000 })
      .catch(() => console.log('[publish] closing notice still open; close it in Studio'));
    if (oembedRes.ok) {
      const oembed = await oembedRes.json();
      oembedTitle = oembed.title;
      console.log(`[verify] oEmbed 200: "${oembedTitle}" by ${oembed.author_name}`);
    } else {
      console.log(`[verify] oEmbed status ${oembedRes.status} (normal for private videos)`);
    }
  }

  // Extra verification via YouTube Data API if the promo OAuth token is present.
  let apiStatus = null;
  const tokenPath = join(ROOT, '.secrets/youtube-oauth.json');
  if (existsSync(tokenPath)) {
    try {
      const store = JSON.parse(readFileSync(tokenPath, 'utf8'));
      const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          grant_type: 'refresh_token',
          refresh_token: store.refreshToken,
          client_id: store.clientId,
          client_secret: store.clientSecret,
        }),
      });
      const tokenBody = await tokenRes.json();
      if (tokenBody.access_token) {
        const apiRes = await fetch(
          `https://www.googleapis.com/youtube/v3/videos?part=snippet,status,processingDetails&id=${videoId}`,
          { headers: { Authorization: `Bearer ${tokenBody.access_token}` } },
        );
        const data = await apiRes.json();
        const item = data.items?.[0];
        if (item) {
          apiStatus = {
            privacyStatus: item.status?.privacyStatus,
            uploadStatus: item.status?.uploadStatus,
            processingStatus: item.processingDetails?.processingStatus,
            channelId: item.snippet?.channelId,
            publishedAt: item.snippet?.publishedAt,
          };
          console.log(`[verify] API: ${JSON.stringify(apiStatus)}`);
        }
      }
    } catch (err) {
      console.warn(`[warn] API verification skipped: ${err.message}`);
    }
  }

  const release = {
    episodeId: episodeArg,
    videoId,
    url: cleanUrl,
    title: meta.title,
    visibility: meta.visibility,
    ...(schedule ? { publishAt: meta.publishAt, studioRow } : {}),
    channelId,
    releasedAt: new Date().toISOString(),
    oembedTitle,
    ...(apiStatus ? { apiStatus } : {}),
  };
  writeFileSync(releasePath, `${JSON.stringify(release, null, 2)}\n`);
  console.log(`[done] wrote ${releasePath}`);
  console.log(JSON.stringify(release, null, 2));
} finally {
  await browser.close().catch(() => {});
}
