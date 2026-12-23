#!/usr/bin/env node
// Checks whether YouTube handles are free BEFORE a channel name is proposed.
// A missing public page proves nothing (@renderbots had none and was still
// refused), so the answer comes from YouTube's own create form. The form is
// filled in and cancelled; nothing is ever created.
// Usage: npm run channel:handle -- <handle> [<handle> …] [--profile <channel slug>]
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cdpAlive, connect, launchChrome, sleep } from './browser.mjs';
import { listChannelSlugs, loadChannel, platformSession } from './config.mjs';

const HANDLE_RE = /^[a-zA-Z0-9][a-zA-Z0-9._-]{1,28}[a-zA-Z0-9]$/;
const USAGE = 'usage: npm run channel:handle -- <handle> [<handle> …] [--profile <channel slug>]';

export function cleanHandles(values) {
  if (values.length === 0) throw new Error(USAGE);
  return values.map((value) => {
    const handle = value.replace(/^@/, '');
    if (!HANDLE_RE.test(handle)) throw new Error(`invalid handle "${value}"`);
    return handle;
  });
}

/** An existing page means taken. Anything else is no proof. */
export function pageVerdict(status) {
  return status === 200 ? 'taken' : 'unknown';
}

export function formVerdict({ typed, createEnabled }) {
  if (!typed) return 'unknown';
  return createEnabled ? 'free' : 'taken';
}

async function pageStatus(handle) {
  const response = await fetch(`https://www.youtube.com/@${handle}`, {
    headers: { Cookie: 'SOCS=CAI', 'User-Agent': 'Mozilla/5.0' },
    signal: AbortSignal.timeout(15_000),
  });
  await response.body?.cancel();
  return response.status;
}

async function askForm(page, handles) {
  await page.goto('https://www.youtube.com/channel_switcher', { waitUntil: 'domcontentloaded' });
  await sleep(4000);
  const open = page.getByText(/^(Kanal erstellen|Create a channel)$/).first();
  if (!(await open.isVisible().catch(() => false))) {
    throw new Error('create form not found: is the profile signed in to YouTube?');
  }
  await open.click();
  const dialog = page
    .locator('ytd-channel-creation-dialog-renderer, tp-yt-paper-dialog')
    .filter({ hasText: /Alias|Handle/ })
    .first();
  await dialog.waitFor({ state: 'visible', timeout: 15_000 });
  const inputs = dialog.locator('input:visible');
  await inputs.nth(0).fill('Handle Check');
  await sleep(2000);
  const verdicts = new Map();
  for (const handle of handles) {
    await inputs.nth(1).fill('');
    await inputs.nth(1).pressSequentially(handle, { delay: 50 });
    await sleep(3500);
    const typed = (await inputs.nth(1).inputValue()).replace(/^@/, '') === handle;
    const create = dialog.locator('button:visible').last();
    const createEnabled = await create.evaluate(
      (button) => !button.disabled && button.getAttribute('aria-disabled') !== 'true',
    );
    verdicts.set(handle, formVerdict({ typed, createEnabled }));
  }
  await dialog
    .getByText(/^(Abbrechen|Cancel)$/)
    .last()
    .click();
  return verdicts;
}

async function main() {
  const args = process.argv.slice(2);
  const at = args.indexOf('--profile');
  const profile = at >= 0 ? args.splice(at, 2)[1] : undefined;
  const handles = cleanHandles(args);
  const verdicts = new Map();
  for (const handle of handles) verdicts.set(handle, pageVerdict(await pageStatus(handle)));
  const open = handles.filter((handle) => verdicts.get(handle) !== 'taken');

  if (open.length > 0) {
    const slug =
      profile ??
      listChannelSlugs().find((name) => {
        const youtube = loadChannel(name).youtube;
        return youtube?.channelId && youtube.useSharedGoogleProfile === false;
      });
    if (!slug) throw new Error('no channel with its own signed-in Chrome profile; use --profile');
    const session = platformSession(loadChannel(slug), 'youtube');
    const wasRunning = await cdpAlive(session.port);
    await launchChrome({ port: session.port, profileDir: session.profileDir });
    const { browser, context } = await connect(session.port);
    const page = await context.newPage();
    try {
      for (const [handle, verdict] of await askForm(page, open)) verdicts.set(handle, verdict);
    } finally {
      await page.close().catch(() => {});
      if (!wasRunning) {
        const cdp = await browser.newBrowserCDPSession();
        await cdp.send('Browser.close').catch(() => {});
      }
    }
  }
  for (const [handle, verdict] of verdicts) console.log(`${verdict.padEnd(8)} @${handle}`);
  console.log('Propose only names whose exact handle is free. Never add digits or extra words.');
  process.exit([...verdicts.values()].every((verdict) => verdict === 'free') ? 0 : 1);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(`error: ${error instanceof Error ? error.message : error}`);
    process.exit(2);
  });
}
