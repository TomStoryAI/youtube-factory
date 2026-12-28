#!/usr/bin/env node
/**
 * Sets picture, banner and description of a YouTube channel in Studio, from
 * assets/avatar.png, assets/banner.png and channel.json.
 *
 * Usage, in the channel folder:
 *   node ../../packages/platforms/tools/channel/youtube-profile.mjs [--switch-only | --avatar]
 *
 * --avatar sets the picture alone: the official API has no way to do that. Banner and text go through
 * `npm run episode:release -- --look` and `-- --about`.
 *
 * Several channels share one signed-in Chrome. Studio answers "Du bist nicht berechtigt" while
 * another of them is active, so the script first picks the channel in YouTube's channel switcher.
 */
import { statSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import { loadChannel, platformSession } from './config.mjs';
import { resolveUploadChannel } from './upload-guard.mjs';

const channel = loadChannel(resolveUploadChannel({ cwd: process.cwd(), env: process.env }));
const { channelId } = channel.youtube;
const switchOnly = process.argv.includes('--switch-only');
const avatarOnly = process.argv.includes('--avatar');
const { port } = platformSession(channel, 'youtube');
const browser = await chromium.connectOverCDP(`http://127.0.0.1:${port}`);
const context = browser.contexts()[0];

async function switchChannel() {
  const page = await context.newPage();
  await page.goto('https://www.youtube.com/channel_switcher', { waitUntil: 'domcontentloaded' });
  const items = page.locator('ytd-account-item-renderer');
  await items.first().waitFor({ timeout: 20000 });
  await items.filter({ hasText: channel.name }).first().click();
  await page.waitForTimeout(5000);
  for (const old of context.pages()) {
    if (old !== page && old.url().includes('studio.youtube.com')) await old.close();
  }
  await page.goto(`https://studio.youtube.com/channel/${channelId}/editing/profile`, {
    waitUntil: 'domcontentloaded',
  });
  await page.waitForTimeout(6000);
  const welcome = page.getByRole('button', { name: 'Weiter' }).first();
  if (await welcome.isVisible().catch(() => false)) await welcome.click();
  if (!page.url().includes(channelId) || (await page.title()) === 'Hoppla') {
    throw new Error(`${channel.name} is not active: ${page.url()}`);
  }
  return page;
}

async function uploadPicture(page, index, name) {
  const file = join(process.cwd(), `assets/${name}.png`);
  if (statSync(file).size > 4e6) throw new Error(`${file} is larger than 4 MB`);
  await page.locator('input#file-selector[type=file]').nth(index).setInputFiles(file);
  const done = page.getByRole('button', { name: 'Fertig' }).last();
  await done.waitFor({ state: 'visible', timeout: 30000 });
  await page.waitForTimeout(1500);
  await done.click();
  await page.waitForTimeout(2500);
}

const page = await switchChannel();
if (!switchOnly) {
  if (!avatarOnly) await uploadPicture(page, 0, 'banner');
  await uploadPicture(page, 1, 'avatar');
  if (!avatarOnly)
    await page.locator('#textbox[contenteditable]').first().fill(channel.description);
  await page.waitForTimeout(1000);
  await page.getByRole('button', { name: 'Veröffentlichen' }).first().click();
  await page.waitForTimeout(6000);
  await page.screenshot({ path: 'build/profile.png' });
}
console.log(
  `${channel.name} is active${switchOnly ? '' : ', profile saved, see build/profile.png'}`,
);
process.exit(0);
