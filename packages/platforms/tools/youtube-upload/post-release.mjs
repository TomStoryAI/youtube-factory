#!/usr/bin/env node
/**
 * Post-release steps for an already published YouTube Short:
 *   1. add the video to a channel playlist
 *      (YouTube Data API, playlistItems.insert, scope youtube.force-ssl)
 *   2. post the pinned comment (commentThreads.insert) and pin it in Studio
 *      (the Data API cannot pin — Studio UI: Aktionsmenü → Anpinnen)
 *   3. set the Shorts cover / thumbnail in Studio
 *      (Videodetails → Thumbnail: custom file via CDP DOM.setFileInputFiles
 *       into input#file-loader, or one of the 3 auto-generated frames)
 *
 * Run from a channel folder (channels/<slug>/), like upload.mjs:
 *   node ../../packages/platforms/tools/youtube-upload/post-release.mjs <episodeId> [options]
 *   npm run episode:postrelease -- <episodeId> [options]
 *
 * Reads:
 *   episodes/<id>-<slug>/work/release.json       videoId (written by the shared upload.mjs)
 *   episodes/<id>-<slug>/work/post-release.json  optional per-episode config:
 *     {
 *       "playlist": "<playlist name>",
 *       "pinnedComment": "…",
 *       "cover": "episodes/<id>-<slug>/work/cover.jpg",
 *       "coverAuto": 1
 *     }
 *   .secrets/youtube-oauth.json                  OAuth token (youtube.force-ssl)
 *   channel.json                                 YouTube session (cdpPort / profileDir)
 *
 * Options:
 *   --dry-run              print the plan; no API writes, no browser
 *   --playlist "<name>"    override playlist name
 *   --comment "<text>"     override pinned comment text
 *   --cover <path>         override cover image (jpg/png, < 2 MB; 9:16 Shorts, 16:9 long);
 *                          alone it also works on a scheduled video, without a token
 *   --cover-auto <1|2|3>   pick Studio's nth auto-generated thumbnail
 *   --skip-playlist | --skip-comment | --skip-cover
 *   --no-pin               post the comment but do not pin it
 *
 * Requires Chrome with CDP on the channel's YouTube session (channel.json →
 * `platformSession(channel, 'youtube')`, same profile as upload.mjs).
 */
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { loadChannel, platformSession } from '../channel/config.mjs';
import { resolveUploadChannel } from '../channel/upload-guard.mjs';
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
const CDP_HTTP = `http://127.0.0.1:${YT_SESSION.port}`;
const args = process.argv.slice(2);
const episodeArg = args.find((a) => !a.startsWith('--'));

if (!episodeArg) {
  console.error(
    'usage: node ../../packages/platforms/tools/youtube-upload/post-release.mjs <episodeId> [--dry-run] [options]',
  );
  process.exit(1);
}

function fail(message) {
  console.error(`error: ${message}`);
  process.exit(1);
}
function flag(name) {
  return args.includes(name);
}
function opt(name) {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
}
function findEpisodeDir(id) {
  const eps = resolve(ROOT, 'episodes');
  const match = readdirSync(eps).find((name) => name === id || name.startsWith(`${id}-`));
  if (!match) fail(`episode ${id} not found under episodes/`);
  return resolve(eps, match);
}

const dryRun = flag('--dry-run');
const noPin = flag('--no-pin');

// ---------------------------------------------------------------- config

const episodeDir = findEpisodeDir(episodeArg);
const releasePath = resolve(episodeDir, 'work', 'release.json');
if (!existsSync(releasePath)) fail(`missing ${releasePath} - run the YouTube upload first`);
const release = JSON.parse(readFileSync(releasePath, 'utf8'));
const videoId = release.videoId;
if (!videoId) fail('release.json has no videoId');

const configPath = resolve(episodeDir, 'work', 'post-release.json');
const config = existsSync(configPath) ? JSON.parse(readFileSync(configPath, 'utf8')) : {};

const playlistName = opt('--playlist') ?? config.playlist ?? null;
const commentText = opt('--comment') ?? config.pinnedComment ?? null;
const coverPath = opt('--cover') ?? config.cover ?? null;
const coverAutoRaw = opt('--cover-auto') ?? config.coverAuto ?? null;
const coverAuto = coverAutoRaw ? Number(coverAutoRaw) : null;
const skip = {
  playlist: flag('--skip-playlist'),
  comment: flag('--skip-comment'),
  cover: flag('--skip-cover'),
};

const coverOnly = (skip.playlist || !playlistName) && (skip.comment || !commentText);
if (!dryRun && !coverOnly && release.publishAt && Date.parse(release.publishAt) > Date.now()) {
  fail(`video is scheduled for ${release.publishAt}; comments work only after it is public`);
}

if (coverPath && coverAuto) fail('use either --cover <file> or --cover-auto <n>, not both');

console.log(
  `[meta] episode ${episodeArg} | video ${videoId} | ${dryRun ? 'DRY-RUN (no writes)' : 'APPLY'}`,
);
if (playlistName && !skip.playlist) console.log(`[meta] playlist: ${playlistName}`);
if (commentText && !skip.comment) console.log(`[meta] pinned comment:\n${commentText}`);
if (coverPath && !skip.cover) console.log(`[meta] cover file: ${coverPath}`);
if (coverAuto && !skip.cover) console.log(`[meta] cover: auto-generated frame #${coverAuto}`);

// ---------------------------------------------------------------- Data API

const tokenPath = resolve(ROOT, '.secrets/youtube-oauth.json');
// The cover is set in Studio; only playlist and comment need the API.
if (!coverOnly && !existsSync(tokenPath)) fail('missing .secrets/youtube-oauth.json');
const store = coverOnly ? {} : JSON.parse(readFileSync(tokenPath, 'utf8'));
let accessToken = null;
async function apiToken() {
  if (accessToken) return accessToken;
  if (Date.parse(store.accessTokenExpiresAt) - 60_000 > Date.now()) {
    accessToken = store.accessToken;
    return accessToken;
  }
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: store.refreshToken,
      client_id: store.clientId,
      client_secret: store.clientSecret,
    }).toString(),
  });
  const body = await res.json();
  if (!body.access_token) throw new Error(`token refresh failed: ${JSON.stringify(body)}`);
  store.accessToken = body.access_token;
  store.accessTokenExpiresAt = new Date(Date.now() + body.expires_in * 1000).toISOString();
  if (body.refresh_token) store.refreshToken = body.refresh_token;
  writeFileSync(tokenPath, `${JSON.stringify(store, null, 2)}\n`);
  accessToken = body.access_token;
  return accessToken;
}
async function api(method, url, body) {
  const t = await apiToken();
  const res = await fetch(url, {
    method,
    headers: {
      Authorization: `Bearer ${t}`,
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    /* non-JSON */
  }
  return { status: res.status, json, text };
}
const norm = (s) =>
  String(s || '')
    .toLowerCase()
    .replace(/[^a-z0-9äöüß]/g, '');

const results = {};
function report(step, ok, detail) {
  results[step] = { ok, detail };
  console.log(`[${ok ? 'ok' : 'FAIL'}] ${step}: ${detail}`);
}

// ---------------------------------------------------------------- 1. playlist

async function stepPlaylist() {
  if (skip.playlist || !playlistName) {
    report('playlist', true, 'skipped');
    return;
  }
  const plRes = await api(
    'GET',
    'https://www.googleapis.com/youtube/v3/playlists?part=snippet&mine=true&maxResults=50',
  );
  if (plRes.status !== 200)
    throw new Error(`playlists.list ${plRes.status}: ${plRes.text.slice(0, 200)}`);
  const items = plRes.json.items ?? [];
  const playlist = items.find((p) => p.snippet.title.trim() === playlistName.trim());
  if (!playlist) {
    throw new Error(
      `playlist "${playlistName}" not found; existing: ${items.map((p) => p.snippet.title).join(', ') || '(none)'}`,
    );
  }
  const listRes = await api(
    'GET',
    `https://www.googleapis.com/youtube/v3/playlistItems?part=snippet&playlistId=${playlist.id}&maxResults=50`,
  );
  const already = (listRes.json?.items ?? []).some(
    (it) => it.snippet.resourceId.videoId === videoId,
  );
  if (already) {
    report('playlist', true, `already in "${playlistName}" (${playlist.id})`);
    return;
  }
  if (dryRun) {
    report('playlist', true, `would add ${videoId} to "${playlistName}" (${playlist.id})`);
    return;
  }
  const addRes = await api(
    'POST',
    'https://www.googleapis.com/youtube/v3/playlistItems?part=snippet',
    {
      snippet: { playlistId: playlist.id, resourceId: { kind: 'youtube#video', videoId } },
    },
  );
  if (addRes.status !== 200)
    throw new Error(`playlistItems.insert ${addRes.status}: ${addRes.text.slice(0, 200)}`);
  report(
    'playlist',
    true,
    `added ${videoId} to "${playlistName}" (playlistItem ${addRes.json.id})`,
  );
}

// ---------------------------------------------------------------- 2. comment

async function listThreads() {
  const out = [];
  let pageToken = '';
  for (let page = 0; page < 5; page++) {
    const res = await api(
      'GET',
      `https://www.googleapis.com/youtube/v3/commentThreads?part=snippet&videoId=${videoId}&maxResults=100${pageToken ? `&pageToken=${pageToken}` : ''}`,
    );
    if (res.status !== 200)
      throw new Error(`commentThreads.list ${res.status}: ${res.text.slice(0, 200)}`);
    out.push(...(res.json.items ?? []));
    pageToken = res.json.nextPageToken;
    if (!pageToken) break;
  }
  return out;
}

async function stepComment() {
  if (skip.comment || !commentText) {
    report('comment', true, 'skipped');
    return null;
  }
  const threads = await listThreads();
  const existing = threads.find(
    (th) => (th.snippet.topLevelComment.snippet.textOriginal || '').trim() === commentText.trim(),
  );
  if (existing) {
    report('comment', true, `already posted (${existing.id})`);
    return commentText;
  }
  if (dryRun) {
    report('comment', true, 'would post the comment below the video');
    return commentText;
  }
  const res = await api(
    'POST',
    'https://www.googleapis.com/youtube/v3/commentThreads?part=snippet',
    {
      snippet: { videoId, topLevelComment: { snippet: { textOriginal: commentText } } },
    },
  );
  if (res.status !== 200)
    throw new Error(`commentThreads.insert ${res.status}: ${res.text.slice(0, 200)}`);
  const commentId = res.json.snippet?.topLevelComment?.id ?? res.json.id;
  report('comment', true, `posted (${commentId})`);
  return commentText;
}

// ---------------------------------------------------------------- 3. pin in Studio

async function withStudioPage(url, fn) {
  const browser = await chromium.connectOverCDP(CDP_HTTP);
  try {
    const context = browser.contexts()[0] ?? (await browser.newContext());
    const { channelId, handle } = CHANNEL.youtube ?? {};
    if (channelId) await studioFor(context, { channelId, handle });
    const page = await context.newPage();
    try {
      // A link to a video opens as the last used channel; the channel's own page sets the right one.
      if (channelId) {
        await page.goto(`https://studio.youtube.com/channel/${channelId}/videos/upload`, {
          waitUntil: 'domcontentloaded',
          timeout: 60000,
        });
        await page.waitForTimeout(4000);
      }
      await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
      await page.waitForTimeout(6000);
      if (/accounts\.google\.com|signin/i.test(page.url()))
        throw new Error('Studio is not logged in');
      return await fn(page);
    } finally {
      await page.close().catch(() => {});
    }
  } finally {
    await browser.close().catch(() => {});
  }
}

async function stepPin() {
  if (skip.comment || !commentText || noPin) {
    report('pin', true, 'skipped');
    return;
  }
  if (dryRun) {
    report('pin', true, 'would pin the comment in Studio (Aktionsmenü → Anpinnen)');
    return;
  }
  const needle = norm(commentText.split('\n')[0]).slice(0, 24);
  const result = await withStudioPage(
    `https://studio.youtube.com/video/${videoId}/comments`,
    async (page) => {
      // Studio defaults to the "Antwortstatus: Unbeantwortet" filter; remove it so
      // answered/own comments are visible.
      await page.evaluate(() => {
        const vis = (e) => !!(e.offsetWidth || e.offsetHeight);
        const chip = [...document.querySelectorAll('ytcp-chip')]
          .filter(vis)
          .find((c) => /Antwortstatus/.test(c.getAttribute('aria-label') || c.textContent || ''));
        if (!chip) return;
        const del = [...chip.querySelectorAll('ytcp-icon-button, [role=button]')]
          .filter(vis)
          .find((x) => (x.getAttribute('aria-label') || '') === 'Entfernen');
        if (del) del.click();
      });

      // Wait for our comment card to appear.
      let found = null;
      for (let i = 0; i < 20 && !found; i++) {
        await page.waitForTimeout(1000);
        found = await page.evaluate((needle) => {
          const vis = (e) => !!(e.offsetWidth || e.offsetHeight);
          const norm = (s) =>
            String(s || '')
              .toLowerCase()
              .replace(/[^a-z0-9äöüß]/g, '');
          const cards = [...document.querySelectorAll('ytcp-comment')].filter(vis);
          const match = cards.find((c) => norm(c.textContent).includes(needle));
          if (!match) return null;
          const text = match.textContent.replace(/\s+/g, ' ');
          const pinned = /Angeheftet|angeheftet/i.test(text);
          return { found: true, pinned, text: text.slice(0, 140) };
        }, needle);
      }
      if (!found) throw new Error(`comment not found in Studio (needle "${needle}")`);
      if (found.pinned) return { pinned: true, note: 'already pinned' };

      // Open the card's action menu and click "Anpinnen".
      const clicked = await page.evaluate((needle) => {
        const vis = (e) => !!(e.offsetWidth || e.offsetHeight);
        const norm = (s) =>
          String(s || '')
            .toLowerCase()
            .replace(/[^a-z0-9äöüß]/g, '');
        const cards = [...document.querySelectorAll('ytcp-comment')].filter(vis);
        const match = cards.find((c) => norm(c.textContent).includes(needle));
        if (!match) return 'no card';
        const menuBtn =
          [...match.querySelectorAll('ytcp-icon-button')].find(
            (b) => b.getAttribute('aria-label') === 'Aktionsmenü',
          ) ??
          [...match.querySelectorAll('ytcp-icon-button')].find((b) =>
            /Aktionsmenü|action/i.test(b.getAttribute('aria-label') || ''),
          );
        if (!menuBtn) return 'no Aktionsmenü button';
        menuBtn.click();
        return 'opened';
      }, needle);
      if (clicked !== 'opened') throw new Error(`could not open action menu: ${clicked}`);
      await page.waitForTimeout(1500);

      const pinItems = await page.evaluate(() => {
        const vis = (e) => !!(e.offsetWidth || e.offsetHeight);
        return [
          ...document.querySelectorAll(
            'tp-yt-paper-item, [role=menuitem], ytcp-menu-item, ytcp-text-menu-item',
          ),
        ]
          .filter(vis)
          .map((e) => (e.textContent || '').trim())
          .filter(Boolean);
      });
      if (pinItems.some((t) => /Anpinnen lösen|Angeheftet lösen/i.test(t))) {
        await page.keyboard.press('Escape');
        return { pinned: true, note: 'already pinned (menu shows unpin)' };
      }
      // Studio renders each menu entry twice (wrapper + inner tp-yt-paper-item);
      // a plain .click() on the wrapper does nothing — use a real click on the
      // visible paper item, with a pointer-event fallback.
      const pinItem = page
        .locator('tp-yt-paper-item')
        .filter({ hasText: /^\s*Anpinnen\s*$/ })
        .first();
      let clickedPin = false;
      try {
        if ((await pinItem.count()) > 0) {
          await pinItem.click({ timeout: 5000 });
          clickedPin = true;
        }
      } catch {
        clickedPin = false;
      }
      if (!clickedPin) {
        clickedPin = await page.evaluate(() => {
          const vis = (e) => !!(e.offsetWidth || e.offsetHeight);
          const candidates = [
            ...document.querySelectorAll('tp-yt-paper-item, [role=menuitem], ytcp-menu-item'),
          ]
            .filter(vis)
            .filter((e) => (e.textContent || '').trim() === 'Anpinnen');
          // Prefer the innermost element (the clickable paper item).
          const item = candidates.find((e) => ![...e.children].some((c) => candidates.includes(c)));
          if (!item) return false;
          for (const type of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click']) {
            item.dispatchEvent(
              new MouseEvent(type, { bubbles: true, cancelable: true, view: window }),
            );
          }
          return true;
        });
      }
      if (!clickedPin)
        throw new Error(
          `"Anpinnen" not in action menu (items: ${pinItems.slice(0, 12).join(' | ')})`,
        );
      await page.waitForTimeout(3000);

      // Studio may block pinning until the channel's phone number is verified:
      // „Um Kommentare anpinnen zu können, musst du deine Telefonnummer bestätigen."
      // Detect that and do NOT click "Bestätigen" (it opens the phone setup).
      const phoneBlock = await page.evaluate(() => {
        const vis = (e) => !!(e.offsetWidth || e.offsetHeight);
        const dlg = [...document.querySelectorAll('tp-yt-paper-dialog, ytcp-dialog')]
          .filter(vis)
          .find((d) => /Telefonnummer|phone number/i.test(d.textContent || ''));
        return dlg ? (dlg.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 200) : null;
      });
      if (phoneBlock) {
        return {
          pinned: false,
          note: `comment posted, pin needs channel phone verification: ${phoneBlock}`,
        };
      }

      // Optional confirmation dialog.
      await page.evaluate(() => {
        const vis = (e) => !!(e.offsetWidth || e.offsetHeight);
        const dlg = [...document.querySelectorAll('tp-yt-paper-dialog, ytcp-dialog')]
          .filter(vis)
          .find((d) => /anpinnen|anheften/i.test(d.textContent || ''));
        if (!dlg) return;
        const btn = [...dlg.querySelectorAll('button, ytcp-button, tp-yt-paper-button')]
          .filter(vis)
          .find((b) => /^(Anpinnen|OK|Bestätigen|Fortfahren)$/i.test((b.textContent || '').trim()));
        if (btn) btn.click();
      });
      await page.waitForTimeout(2500);

      // Verify: the card shows "Angeheftet" or the action menu now offers unpin.
      const after = await page.evaluate((needle) => {
        const vis = (e) => !!(e.offsetWidth || e.offsetHeight);
        const norm = (s) =>
          String(s || '')
            .toLowerCase()
            .replace(/[^a-z0-9äöüß]/g, '');
        const cards = [...document.querySelectorAll('ytcp-comment')].filter(vis);
        const match = cards.find((c) => norm(c.textContent).includes(needle));
        return { cardText: (match?.textContent || '').replace(/\s+/g, ' ').slice(0, 160) };
      }, needle);
      const verified = /Angeheftet|angeheftet/i.test(after.cardText);
      if (!verified) {
        // Fallback check: reopen menu and look for unpin entry.
        await page.evaluate((needle) => {
          const vis = (e) => !!(e.offsetWidth || e.offsetHeight);
          const norm = (s) =>
            String(s || '')
              .toLowerCase()
              .replace(/[^a-z0-9äöüß]/g, '');
          const match = [...document.querySelectorAll('ytcp-comment')]
            .filter(vis)
            .find((c) => norm(c.textContent).includes(needle));
          const btn =
            match &&
            [...match.querySelectorAll('ytcp-icon-button')].find(
              (b) => b.getAttribute('aria-label') === 'Aktionsmenü',
            );
          if (btn) btn.click();
        }, needle);
        await page.waitForTimeout(1200);
        const items = await page.evaluate(() => {
          const vis = (e) => !!(e.offsetWidth || e.offsetHeight);
          return [
            ...document.querySelectorAll(
              'tp-yt-paper-item, [role=menuitem], ytcp-menu-item, ytcp-text-menu-item',
            ),
          ]
            .filter(vis)
            .map((e) => (e.textContent || '').trim())
            .filter(Boolean);
        });
        await page.keyboard.press('Escape');
        if (items.some((t) => /Anpinnen lösen|Lösen/i.test(t)))
          return { pinned: true, note: 'verified via action menu (unpin entry present)' };
        return {
          pinned: false,
          note: `clicked Anpinnen but no "Angeheftet" badge visible; card: ${after.cardText.slice(0, 80)}`,
        };
      }
      return { pinned: true, note: 'verified (Angeheftet badge on comment)' };
    },
  );
  report('pin', !!result.pinned, result.note);
}

// ---------------------------------------------------------------- 4. cover

async function stepCover() {
  if (skip.cover || (!coverPath && !coverAuto)) {
    report('cover', true, 'skipped');
    return;
  }
  let file = null;
  if (coverPath) {
    file = resolve(ROOT, coverPath);
    if (!existsSync(file)) throw new Error(`cover file not found: ${file}`);
    const st = statSync(file);
    if (!/\.(jpe?g|png)$/i.test(file))
      throw new Error('cover must be .jpg/.jpeg/.png (Studio accepts image/jpeg,image/png)');
    if (st.size > 2 * 1024 * 1024) throw new Error(`cover is ${st.size} bytes (max 2 MB)`);
  }
  if (dryRun) {
    report(
      'cover',
      true,
      file
        ? `would upload ${file} (${statSync(file).size} bytes) as thumbnail`
        : `would pick auto-generated frame #${coverAuto}`,
    );
    return;
  }

  const note = await withStudioPage(
    `https://studio.youtube.com/video/${videoId}/edit`,
    async (page) => {
      const clickButtonByText = async (text, scope = 'document') =>
        page.evaluate(
          ({ text, scope }) => {
            const vis = (e) => !!(e.offsetWidth || e.offsetHeight);
            const root = scope === 'document' ? document : document.querySelector(scope);
            if (!root) return false;
            const btn = [...root.querySelectorAll('button, ytcp-button, tp-yt-paper-button')]
              .filter(vis)
              .find(
                (b) =>
                  (b.textContent || '').trim() === text &&
                  !b.disabled &&
                  b.getAttribute('aria-disabled') !== 'true',
              );
            if (!btn) return false;
            btn.click();
            return true;
          },
          { text, scope },
        );

      if (file) {
        // Hidden <input id="file-loader" type="file" accept="image/jpeg,image/png">
        const cdp = await page.context().newCDPSession(page);
        const handle = await cdp.send('Runtime.evaluate', {
          expression: `document.querySelector('input#file-loader[type=file]')`,
        });
        if (!handle.result?.objectId)
          throw new Error('thumbnail file input (input#file-loader) not found');
        await cdp.send('DOM.setFileInputFiles', {
          files: [file],
          objectId: handle.result.objectId,
        });
        await page.waitForTimeout(4000);
      } else {
        const ok = await clickButtonByText('Aus Video auswählen');
        if (!ok) throw new Error('button "Aus Video auswählen" not found');
        await page.waitForTimeout(3000);
        const picked = await page.evaluate((n) => {
          const vis = (e) => !!(e.offsetWidth || e.offsetHeight);
          const label = `Automatisch generiertes Thumbnail (${n})`;
          const dlg = [...document.querySelectorAll('tp-yt-paper-dialog, ytcp-dialog')]
            .filter(vis)
            .find((d) => /Wähle einen Frame/.test(d.textContent || ''));
          if (!dlg) return 'frame dialog not found';
          const card = [
            ...dlg.querySelectorAll(
              'button, [role=button], [role=radio], ytcp-thumbnail-option, tp-yt-paper-item',
            ),
          ]
            .filter(vis)
            .find((e) =>
              (e.getAttribute('aria-label') || e.textContent || '').trim().startsWith(label),
            );
          if (!card) return `auto thumbnail ${n} not found`;
          card.click();
          return 'picked';
        }, coverAuto);
        if (picked !== 'picked') throw new Error(picked);
        await page.waitForTimeout(1200);
        const done = await page.evaluate(() => {
          const vis = (e) => !!(e.offsetWidth || e.offsetHeight);
          const dlg = [...document.querySelectorAll('tp-yt-paper-dialog, ytcp-dialog')]
            .filter(vis)
            .find((d) => /Wähle einen Frame/.test(d.textContent || ''));
          if (!dlg) return false;
          const btn = [...dlg.querySelectorAll('button, ytcp-button, tp-yt-paper-button')]
            .filter(vis)
            .find((b) => (b.textContent || '').trim() === 'Fertig' && !b.disabled);
          if (!btn) return false;
          btn.click();
          return true;
        });
        if (!done) throw new Error('could not click "Fertig" in the frame dialog');
        await page.waitForTimeout(2500);
      }

      // Handle any follow-up dialog (crop/preview) then save the details page.
      await page.waitForTimeout(1500);
      const dialogTexts = await page.evaluate(() => {
        const vis = (e) => !!(e.offsetWidth || e.offsetHeight);
        return [...document.querySelectorAll('tp-yt-paper-dialog, ytcp-dialog')]
          .filter(vis)
          .map((d) => (d.textContent || '').replace(/\s+/g, ' ').slice(0, 200))
          .filter((t) => t && !/^Schließen/.test(t));
      });
      if (dialogTexts.length) console.log(`[cover] dialogs: ${JSON.stringify(dialogTexts)}`);
      await clickButtonByText('Fertig');
      await page.waitForTimeout(1500);
      const saved = await clickButtonByText('Speichern');
      if (!saved) throw new Error('"Speichern" button not found/enabled on the details page');
      await page.waitForTimeout(4000);
      const toast = await page.evaluate(() => {
        const vis = (e) => !!(e.offsetWidth || e.offsetHeight);
        const t = [
          ...document.querySelectorAll('ytcp-snackbar, tp-yt-paper-toast, [role=alert], .toast'),
        ]
          .filter(vis)
          .map((e) => (e.textContent || '').replace(/\s+/g, ' ').trim())
          .filter(Boolean);
        return t.join(' | ').slice(0, 200);
      });
      return file
        ? `uploaded ${file.split(/[\\/]/).pop()} and saved${toast ? ` (toast: ${toast})` : ''}`
        : `picked auto thumbnail #${coverAuto} and saved${toast ? ` (toast: ${toast})` : ''}`;
    },
  );
  report('cover', true, note);
}

// ---------------------------------------------------------------- main

const steps = [
  ['playlist', stepPlaylist],
  ['comment', stepComment],
  ['pin', stepPin],
  ['cover', stepCover],
];
for (const [name, fn] of steps) {
  try {
    await fn();
  } catch (error) {
    report(name, false, error instanceof Error ? error.message : String(error));
  }
}

const failed = Object.entries(results).filter(([, r]) => !r.ok);
console.log(
  `\n[summary] ${dryRun ? 'dry-run ' : ''}${Object.keys(results).length - failed.length}/${Object.keys(results).length} ok`,
);
if (failed.length) {
  for (const [name, r] of failed) console.log(`  - ${name}: ${r.detail}`);
  process.exit(1);
}
