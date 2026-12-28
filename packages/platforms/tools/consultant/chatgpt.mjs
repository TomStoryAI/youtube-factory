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
  await page.goto('https://chatgpt.com/', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForTimeout(5000);
  const door = page
    .getByRole('button', { name: /^(Anmelden|Log in)$/ })
    .or(page.getByRole('link', { name: /^(Anmelden|Log in)$/ }));
  if ((await door.count()) || !page.url().startsWith('https://chatgpt.com/'))
    throw new Error('ChatGPT is signed out in the shared Chrome');
  const editor = page.locator('#prompt-textarea').first();
  await editor.waitFor({ state: 'visible', timeout: 30000 });
  if (files.length) {
    await page.locator('input[type=file]').first().setInputFiles(files);
    await page.waitForTimeout(4000);
  }
  await editor.click();
  await page.keyboard.insertText(prompt);
  // The send button stays grey until every file has arrived.
  await page
    .locator('[data-testid="send-button"]:not([disabled])')
    .first()
    .click({ timeout: 90000 });
  const answers = page.locator('[data-message-author-role="assistant"]');
  let last = '';
  let same = 0;
  for (let i = 0; i < 100 && same < 4; i++) {
    await page.waitForTimeout(2500);
    if (!(await answers.count())) continue;
    const text = (await answers.last().innerText()).trim();
    const busy = await page.locator('[data-testid="stop-button"]').count();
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
