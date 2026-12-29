import type { Browser, BrowserContext, Page } from 'playwright-core';

export function cdpAlive(port: number): Promise<boolean>;
export function launchChrome(session: {
  port: number;
  profileDir: string;
  url?: string;
  headless?: boolean;
}): Promise<{ launched: boolean; port: number; profileDir: string }>;
export function connect(port: number): Promise<{ browser: Browser; context: BrowserContext }>;
export function openTab(context: BrowserContext, url: string): Promise<Page>;
export function hasCookie(
  context: BrowserContext,
  name: string,
  domainFragment?: string,
): Promise<boolean>;
