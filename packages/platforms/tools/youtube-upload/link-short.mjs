#!/usr/bin/env node
/**
 * Sets the "Ähnliches Video" of Shorts: the link on the Short that leads to a long film. Run from the channel folder:
 *   node ../../packages/platforms/tools/youtube-upload/link-short.mjs <long episodeId> <short episodeId> […]
 * Studio offers public videos only.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import { loadChannel, platformSession } from '../channel/config.mjs';
import { studioFor } from './switch.mjs';

const [target, ...shorts] = process.argv.slice(2);
if (!shorts.length || [target, ...shorts].some((id) => !/^\d{3}$/.test(id)))
  throw new Error('usage: link-short.mjs <long episodeId> <short episodeId> […]');
const channel = loadChannel();
const { channelId, handle } = channel.youtube;
const releaseOf = (id) => {
  const folder = readdirSync('episodes').find((name) => name.startsWith(`${id}-`));
  if (!folder) throw new Error(`no episode ${id}`);
  const release = JSON.parse(readFileSync(join('episodes', folder, 'work', 'release.json')));
  if (release.channelId && release.channelId !== channelId)
    throw new Error(`${id} belongs to another channel`);
  return release;
};
const { title } = releaseOf(target);

const { port } = platformSession(channel, 'youtube');
const browser = await chromium.connectOverCDP(`http://127.0.0.1:${port}`);
try {
  const page = await studioFor(browser.contexts()[0], { channelId, handle });
  const field = page.locator('ytcp-shorts-content-links-picker').first();
  const open = async (videoId) => {
    await page.goto(`https://studio.youtube.com/video/${videoId}/edit`, {
      waitUntil: 'domcontentloaded',
      timeout: 60000,
    });
    await field.waitFor({ state: 'visible', timeout: 30000 });
    await page.waitForTimeout(2500);
    return (await field.innerText()).replace(/\s+/g, ' ');
  };
  for (const id of shorts) {
    const { videoId } = releaseOf(id);
    const start = title.slice(0, 20);
    try {
      if (!(await open(videoId)).includes(start)) {
        await page.locator('#linked-video-editor-link').first().click();
        const dialog = page.getByRole('dialog').filter({ hasText: 'Video auswählen' }).last();
        await dialog.getByText(title).first().click({ timeout: 15000 });
        await page.waitForTimeout(1500);
        await page
          .getByRole('button', { name: 'Speichern', exact: true })
          .first()
          .click({ timeout: 8000 });
        await page.waitForTimeout(4000);
      }
      // Read again from a fresh page: only what Studio saved counts.
      const saved = await open(videoId);
      if (!saved.includes(start)) throw new Error(`Studio shows "${saved.slice(0, 80)}"`);
      console.log(`${id} -> ${target}`);
    } catch (error) {
      console.error(`${id} NOT linked: ${error.message.slice(0, 160)}`);
      process.exitCode = 1;
    }
  }
} finally {
  await browser.close();
}
