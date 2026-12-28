import { holdStudio } from './hold.mjs';

/** Several channels share one signed-in Chrome. Before an upload it has to stand on the right one. */

/** The one account row that belongs to a handle, or -1. A handle never matches a longer one. */
export function rowOf(rows, handle) {
  const want = handle.replace(/^@/, '').toLowerCase();
  const hits = rows
    .map((text, i) => [
      i,
      [...text.matchAll(/@([\p{L}\p{N}._-]+)/gu)].map((m) => m[1].toLowerCase()),
    ])
    .filter(([, handles]) => handles.includes(want));
  return hits.length === 1 ? hits[0][0] : -1;
}

async function allowed(page, channelId) {
  await page.goto(`https://studio.youtube.com/channel/${channelId}/videos/upload`, {
    waitUntil: 'domcontentloaded',
    timeout: 60000,
  });
  // Either the "Erstellen" button of the own channel or the page that refuses.
  for (let i = 0; i < 20; i++) {
    const state = await page.evaluate(() => {
      // biome-ignore lint/performance/useDomNodeTextContent: only the text Studio really shows
      if (/nicht berechtigt/.test(document.body?.innerText ?? '')) return 'no';
      return document.querySelector('button[aria-label="Erstellen"]') ? 'yes' : null;
    });
    if (state) return state === 'yes' && page.url().includes(channelId);
    await page.waitForTimeout(1000);
  }
  return false;
}

/**
 * Returns a Studio tab of the channel; switches the account when Chrome stands on another channel.
 * Throws when an upload dialog is open anywhere in this Chrome: switching would break that upload.
 */
export async function studioFor(context, { channelId, handle, waitMs }) {
  await holdStudio({ waitMs });
  const studio = () => context.pages().filter((p) => p.url().includes('studio.youtube.com'));
  for (const tab of studio())
    if (await tab.locator('ytcp-uploads-dialog[workflow-step]').count())
      throw new Error('another upload is open in this Chrome; finish or close it first');
  const page = studio()[0] ?? (await context.newPage());
  if (await allowed(page, channelId)) return page;
  if (!handle)
    throw new Error(`Chrome is not on channel ${channelId} and channel.json has no handle`);
  const tab = await context.newPage();
  await tab.goto('https://www.youtube.com/channel_switcher', {
    waitUntil: 'domcontentloaded',
    timeout: 60000,
  });
  const rows = tab.locator('ytd-account-item-renderer');
  await rows.first().waitFor({ state: 'visible', timeout: 30000 });
  const row = rowOf(await rows.allInnerTexts(), handle);
  if (row < 0) throw new Error(`${handle} is not in the channel list of this Google login`);
  await rows.nth(row).click();
  await tab.waitForTimeout(5000);
  // An old Studio tab remembers the previous channel.
  for (const old of studio()) if (old !== tab) await old.close();
  // Studio refuses direct links to the new channel until its home page was open once (2026-12-27).
  let ready = false;
  for (let attempt = 0; attempt < 3 && !ready; attempt++) {
    await tab.goto('https://studio.youtube.com/', {
      waitUntil: 'domcontentloaded',
      timeout: 60000,
    });
    await tab.waitForTimeout(4000 + attempt * 3000);
    ready = await allowed(tab, channelId);
  }
  if (!ready) throw new Error(`could not switch Studio to ${handle}`);
  console.log(`[studio] switched to ${handle}`);
  return tab;
}
