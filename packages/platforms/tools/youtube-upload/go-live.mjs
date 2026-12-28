#!/usr/bin/env node
/**
 * Publishes scheduled videos now. Run from the channel folder:
 *   node ../../packages/platforms/tools/youtube-upload/go-live.mjs <episodeId> [episodeId …]
 * Only videos with a release.json of this channel; checks each one from outside afterwards.
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import { loadChannel, platformSession } from '../channel/config.mjs';
import { studioFor } from './switch.mjs';

const ids = process.argv.slice(2);
if (!ids.length || ids.some((id) => !/^\d{3}$/.test(id)))
  throw new Error('usage: go-live.mjs <episodeId> [episodeId …]');
const channel = loadChannel();
const { channelId, handle } = channel.youtube;
const films = ids.map((id) => {
  const folder = readdirSync('episodes').find((name) => name.startsWith(`${id}-`));
  if (!folder) throw new Error(`no episode ${id}`);
  const file = join('episodes', folder, 'work', 'release.json');
  const release = JSON.parse(readFileSync(file, 'utf8'));
  if (release.channelId !== channelId) throw new Error(`${id} belongs to another channel`);
  return { id, file, release };
});

async function publish(page, videoId) {
  await page.goto(`https://studio.youtube.com/video/${videoId}/edit`, {
    waitUntil: 'domcontentloaded',
    timeout: 60000,
  });
  await page.locator('ytcp-video-metadata-visibility').first().click({ timeout: 30000 });
  const popup = page.locator('ytcp-video-visibility-edit-popup');
  const radio = popup.locator('tp-yt-paper-radio-button[name="PUBLIC"]');
  await page.waitForTimeout(1500);
  if (!(await radio.isVisible().catch(() => false)))
    await popup.getByText('Speichern oder veröffentlichen').first().click();
  await radio.click({ timeout: 10000 });
  if ((await radio.getAttribute('aria-checked')) !== 'true') throw new Error('not set to public');
  await popup.getByRole('button', { name: 'Fertig' }).click();
  await page.waitForTimeout(1000);
  await page.getByRole('button', { name: 'Speichern', exact: true }).first().click();
}

/** YouTube's public endpoint knows only videos everybody can see. */
async function isPublic(videoId) {
  for (let i = 0; i < 12; i++) {
    const { ok } = await fetch(
      `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`,
    );
    if (ok) return true;
    await new Promise((r) => setTimeout(r, 5000));
  }
  return false;
}

const { port } = platformSession(channel, 'youtube');
const browser = await chromium.connectOverCDP(`http://127.0.0.1:${port}`);
try {
  const page = await studioFor(browser.contexts()[0], { channelId, handle });
  for (const { id, file, release } of films) {
    if (release.visibility !== 'public') await publish(page, release.videoId);
    if (!(await isPublic(release.videoId))) {
      console.error(`${id} NOT PUBLIC, check Studio: ${release.url}`);
      process.exitCode = 1;
      continue;
    }
    const { publishAt: _, studioRow: __, ...rest } = release;
    const now = { ...rest, visibility: 'public', publishedAt: new Date().toISOString() };
    writeFileSync(file, `${JSON.stringify(now, null, 2)}\n`);
    console.log(`${id} is public: ${release.url}`);
  }
} finally {
  await browser.close();
}
