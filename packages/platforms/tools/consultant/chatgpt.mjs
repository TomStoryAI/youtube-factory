#!/usr/bin/env node
/**
 * Asks ChatGPT in the shared Chrome, in a new chat of the owner's account, and prints the answer:
 *   node packages/platforms/tools/consultant/chatgpt.mjs <prompt.txt> [--file picture.jpg] [--port 9233]
 * It never signs in, never agrees to terms and never talks without an account: those are the owner's steps.
 * Everything in the prompt and the files goes to OpenAI: no secrets, nothing personal.
 */
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { chromium } from 'playwright-core';

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: {
    file: { type: 'string', multiple: true, default: [] },
    port: { type: 'string', default: '9233' },
  },
});
if (positionals.length !== 1) throw new Error('usage: chatgpt.mjs <prompt.txt> [--file f]…');
const prompt = readFileSync(positionals[0], 'utf8').trim();
const files = values.file.map((f) => resolve(f));
for (const f of files) if (!existsSync(f)) throw new Error(`no such file: ${f}`);

const browser = await chromium.connectOverCDP(`http://127.0.0.1:${values.port}`);
const page = await browser.contexts()[0].newPage();
try {
  // A temporary chat stays out of the owner's list of chats.
  await page.goto('https://chatgpt.com/?temporary-chat=true', {
    waitUntil: 'domcontentloaded',
    timeout: 60000,
  });
  await page.waitForTimeout(5000);
  const door = page.getByRole('button', { name: /^(Anmelden|Log in)$/ });
  if ((await door.count()) || !page.url().startsWith('https://chatgpt.com/'))
    throw new Error('ChatGPT is signed out in the shared Chrome');
  // Only the notice about temporary chats is clicked away. Anything else is for the owner to read.
  const dialog = page.getByRole('dialog').filter({ visible: true });
  if (await dialog.count()) {
    if (!/wird nicht im Verlauf angezeigt/.test(await dialog.first().innerText()))
      throw new Error('ChatGPT shows a dialog that the owner has to read');
    await dialog.first().getByRole('button', { name: 'Weiter' }).click();
    await page.waitForTimeout(800);
  }
  const editor = page.locator('.ProseMirror[contenteditable="true"]').first();
  await editor.click({ timeout: 20000 });
  await page.keyboard.insertText(prompt);
  if (files.length) {
    await page.locator('input[type=file][accept="image/*"]').first().setInputFiles(files);
    // The free plan takes only a few pictures and then drops them without a word. Without the picture there is no advice.
    const attached = page.locator(
      'form:has(.ProseMirror) img, form:has(.ProseMirror) [role=group]',
    );
    await attached
      .first()
      .waitFor({ state: 'visible', timeout: 15000 })
      .catch(() => {
        throw new Error('ChatGPT took no picture: the limit of the free plan is used up for now');
      });
    await page.waitForTimeout(3000);
  }
  // The send button stays grey until every file has arrived.
  await page.locator('button[aria-label="Senden"]:not([disabled])').click({ timeout: 60000 });
  const answers = page.locator('[data-markdown-text-style="assistant-message"]');
  let last = '';
  let same = 0;
  for (let i = 0; i < 100 && same < 3; i++) {
    await page.waitForTimeout(2500);
    if (!(await answers.count())) continue;
    const text = (await answers.last().innerText()).trim();
    const busy = await page.locator('button[aria-label="Stoppen"]').count();
    same = !busy && text && text === last ? same + 1 : 0;
    last = text;
  }
  if (!last) throw new Error('ChatGPT gave no answer');
  console.log(last);
} catch (error) {
  await page.screenshot({ path: 'packages/platforms/.cache/chatgpt.png' }).catch(() => {});
  throw error;
} finally {
  await page.close();
  await browser.close();
}
