// Chrome launch + CDP helpers for channel sessions (Playwright over CDP).
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import { findChrome } from './config.mjs';

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export function cdpHttp(port) {
  return `http://127.0.0.1:${port}`;
}

export async function cdpAlive(port) {
  try {
    const response = await fetch(`${cdpHttp(port)}/json/version`);
    return response.ok;
  } catch {
    return false;
  }
}

export async function cdpVersion(port) {
  try {
    const response = await fetch(`${cdpHttp(port)}/json/version`);
    return response.ok ? response.json() : null;
  } catch {
    return null;
  }
}

/** Marker written into a profile dir so a port can be matched to its channel. */
function markerFile(profileDir) {
  return join(profileDir, '.channel-profile.json');
}

export function writeProfileMarker(profileDir, meta) {
  mkdirSync(profileDir, { recursive: true });
  writeFileSync(
    markerFile(profileDir),
    `${JSON.stringify({ ...meta, at: new Date().toISOString() }, null, 2)}\n`,
  );
}

export function readProfileMarker(profileDir) {
  try {
    return JSON.parse(readFileSync(markerFile(profileDir), 'utf8'));
  } catch {
    return null;
  }
}

/**
 * Starts Chrome with the channel's own --user-data-dir and CDP port.
 * Chrome 136+ ignores --remote-debugging-port on the default profile, so a
 * dedicated profile dir is required. Returns once the CDP port answers.
 */
export async function launchChrome({ port, profileDir, url = 'about:blank', headless = false }) {
  if (await cdpAlive(port)) return { launched: false, port, profileDir };
  const chrome = findChrome();
  if (!chrome) throw new Error('Chrome not found; set CHROME_PATH');
  mkdirSync(profileDir, { recursive: true });
  const args = [
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${profileDir}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--window-size=1440,960',
    ...(headless ? ['--headless=new'] : []),
    url,
  ];
  console.log(`[chrome] launching ${chrome}`);
  console.log(`[chrome] profile ${profileDir} | CDP ${cdpHttp(port)}`);
  const child = spawn(chrome, args, { detached: true, stdio: 'ignore' });
  child.unref();
  for (let i = 0; i < 40; i++) {
    await sleep(500);
    if (await cdpAlive(port)) return { launched: true, port, profileDir };
  }
  throw new Error(`Chrome did not open CDP port ${port} within 20 s`);
}

/** Connects Playwright to a running CDP Chrome and returns { browser, context }. */
export async function connect(port) {
  const browser = await chromium.connectOverCDP(cdpHttp(port));
  const context = browser.contexts()[0] ?? (await browser.newContext());
  return { browser, context };
}

/** Opens a URL in a new tab of the connected Chrome. */
export async function openTab(context, url) {
  const page = await context.newPage();
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => {});
  return page;
}

/** True when a cookie with the given name exists for a domain fragment. */
export async function hasCookie(context, name, domainFragment) {
  const cookies = await context.cookies();
  return cookies.some(
    (cookie) =>
      cookie.name === name &&
      (!domainFragment || cookie.domain.includes(domainFragment)) &&
      cookie.value,
  );
}
