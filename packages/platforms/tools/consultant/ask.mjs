#!/usr/bin/env node
/**
 * Asks Gemini in the signed-in shared Chrome and prints the answer. Opens its own tab and its own chat:
 *   node packages/platforms/tools/consultant/ask.mjs <prompt.txt> [--file film.mp4]… [--chat <address>] [--port 9233]
 * The address of the chat stands in the last line; pass it with --chat to go on talking there.
 * Everything in the prompt and the files goes to Google: no secrets, nothing personal.
 */
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { chromium } from 'playwright-core';

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: {
    file: { type: 'string', multiple: true, default: [] },
    chat: { type: 'string' },
    port: { type: 'string', default: '9233' },
  },
});
if (positionals.length !== 1)
  throw new Error('usage: ask.mjs <prompt.txt> [--file f]… [--chat url]');
const prompt = readFileSync(positionals[0], 'utf8').trim();
const files = values.file.map((f) => resolve(f));
for (const f of files) if (!existsSync(f)) throw new Error(`no such file: ${f}`);
const address = values.chat ?? 'https://gemini.google.com/app';
if (!address.startsWith('https://gemini.google.com/app')) throw new Error('not a Gemini chat');

const browser = await chromium.connectOverCDP(`http://127.0.0.1:${values.port}`);
const page = await browser.contexts()[0].newPage();
try {
  await page.goto(address, { waitUntil: 'domcontentloaded', timeout: 60000 });
  const editor = page.locator('.ql-editor').first();
  await editor.waitFor({ state: 'visible', timeout: 40000 });
  await page.waitForTimeout(3000);
  const answers = page.locator('model-response');
  const before = await answers.count();
  if (files.length) {
    await page.locator('button[aria-label^="Uploads"]').first().click();
    await page.waitForTimeout(1500);
    const [chooser] = await Promise.all([
      page.waitForEvent('filechooser', { timeout: 15000 }),
      page
        .locator('gem-menu-item', { hasText: 'Dateien hochladen' })
        .filter({ visible: true })
        .first()
        .click(),
    ]);
    await chooser.setFiles(files);
    await page.waitForTimeout(4000);
  }
  await editor.click();
  await page.keyboard.insertText(prompt);
  // The send button stays grey until every file has arrived.
  const send = page.locator('button.send-button, button[aria-label*="senden" i]').first();
  for (let i = 0; i < 150; i++) {
    if ((await send.count()) && (await send.getAttribute('aria-disabled')) !== 'true') break;
    await page.waitForTimeout(2000);
  }
  await page.waitForTimeout(1500);
  await send.click({ timeout: 20000 });
  let last = '';
  let same = 0;
  for (let i = 0; i < 150 && same < 4; i++) {
    await page.waitForTimeout(2500);
    // Agreeing to Google's terms is the owner's decision, never this tool's.
    const consent = page.getByRole('button', { name: 'Zustimmen' }).filter({ visible: true });
    if (await consent.count())
      throw new Error('Gemini asks for an agreement; the owner has to decide');
    if ((await answers.count()) <= before) continue;
    const text = (await answers.last().innerText()).trim();
    const busy = await page.locator('button[aria-label*="stoppen" i]').count();
    same = !busy && text && text === last ? same + 1 : 0;
    last = text;
  }
  if (!last) throw new Error('Gemini gave no answer');
  console.log(last);
  console.log(`\n[chat] ${page.url()}`);
} catch (error) {
  await page.screenshot({ path: 'packages/platforms/.cache/consultant.png' }).catch(() => {});
  throw error;
} finally {
  await page.close();
  await browser.close();
}
