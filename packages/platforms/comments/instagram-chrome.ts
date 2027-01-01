import { chromium, type ElementHandle, type Page } from 'playwright-core';
import { mapLimit } from '../stats/concurrency';
import type { CommentsPlatformStats, OpenComment } from '../stats/types';

/**
 * Reads and answers comments in the channel's own Chrome window, the one that also uploads its Reels. Every comment on Instagram's
 * page links to itself (/c/<id>/), so a comment is found by its ID and never by its text.
 */
const MAX_REELS = 24;
export const FOLDED = /(Antwort(en)? ansehen|View .*repl)/i;
const AT_ONCE = 4;
const SITE = 'https://www.instagram.com';

// A string, because tsx would wrap named functions in a helper that does not exist in the browser.
const PAGE_HELPERS = `
  window.__igNorm = function (value) { return String(value || '').replace(/\\s+/g, ' ').trim(); };
  window.__igCells = function () {
    var norm = window.__igNorm, cells = {};
    document.querySelectorAll('a[href*="/c/"]').forEach(function (link) {
      var ids = /\\/c\\/(\\d+)(?:\\/r\\/(\\d+))?/.exec(link.getAttribute('href') || '');
      if (!ids) return;
      var id = ids[2] || ids[1];
      if (cells[id]) return;
      var others = function (el) {
        return Array.prototype.some.call(el.querySelectorAll('a[href*="/c/"]'), function (a) {
          return a.getAttribute('href') !== link.getAttribute('href');
        });
      };
      // The smallest block with an author and a reply button is this comment and nothing else on the page.
      var reply = null, profile = null, cell = link;
      while (!(reply && profile) && cell.parentElement && !others(cell.parentElement)) {
        cell = cell.parentElement;
        reply = Array.prototype.find.call(cell.querySelectorAll('button,[role="button"]'), function (b) {
          return /^(Antworten|Reply)$/i.test(norm(b.innerText));
        }) || null;
        profile = Array.prototype.find.call(cell.querySelectorAll('a[href^="/"]'), function (a) {
          return /^\\/[\\w.]+\\/$/.test(a.getAttribute('href') || '');
        }) || null;
      }
      var home = profile ? profile.getAttribute('href') : '';
      var author = home.replace(/\\//g, '');
      var time = link.querySelector('time') || cell.querySelector('time');
      var text = '';
      if (reply && profile) {
        var copy = cell.cloneNode(true);
        copy.querySelectorAll('button,[role="button"],svg,time,a[href*="/c/"],a[href="' + home + '"]')
          .forEach(function (el) { el.remove(); });
        var walk = document.createTreeWalker(copy, NodeFilter.SHOW_TEXT), parts = [];
        while (walk.nextNode()) parts.push(norm(walk.currentNode.textContent));
        text = parts.filter(function (part) {
          return part && !/^(•|·|Verifiziert|Verified|Bearbeitet|Edited)$/i.test(part);
        }).join(' ');
      }
      cells[id] = { id: id, parent: ids[2] ? ids[1] : '', author: author, text: text,
        at: time ? time.getAttribute('datetime') || '' : '', reply: reply };
    });
    return cells;
  };
`;

interface Cell {
  id: string;
  parent: string;
  author: string;
  text: string;
  at: string;
}

async function withChrome<T>(port: string, work: (open: () => Promise<Page>) => Promise<T>) {
  const address = `http://127.0.0.1:${port}`;
  const alive = await fetch(`${address}/json/version`, { signal: AbortSignal.timeout(2000) }).then(
    (response) => response.ok,
    () => false,
  );
  if (!alive)
    throw new Error('the Chrome window of this channel is closed. Run: npm run comments:connect');
  const browser = await chromium.connectOverCDP(address);
  const pages: Page[] = [];
  try {
    const context = browser.contexts()[0];
    if (!context) throw new Error('no window found in Chrome');
    const cookies = await context.cookies(SITE);
    if (!cookies.some((cookie) => cookie.name === 'sessionid' && cookie.value))
      throw new Error('signed out of Instagram. Run: npm run comments:connect');
    return await work(async () => {
      const page = await context.newPage();
      pages.push(page);
      page.setDefaultTimeout(15_000);
      await page.addInitScript(PAGE_HELPERS);
      return page;
    });
  } finally {
    await Promise.all(pages.map((page) => page.close().catch(() => undefined)));
    await browser.close().catch(() => undefined);
  }
}

async function readCells(page: Page): Promise<Cell[]> {
  const cells = await page.evaluate(() =>
    Object.values((window as unknown as { __igCells: () => Record<string, Cell> }).__igCells()).map(
      ({ id, parent, author, text, at }) => ({ id, parent, author, text, at }),
    ),
  );
  return linkReplies(cells);
}

/**
 * Since 2027-01 a reply has the address of a comment of its own. It still stands below the comment it answers and starts
 * with the name of somebody in that thread, so that is how it finds its parent. Expects the order of the page.
 */
export function linkReplies(cells: Cell[]): Cell[] {
  let top: Cell | undefined;
  let names = new Set<string>();
  return cells.map((cell) => {
    const name = /^@([\w.]+)/.exec(cell.text)?.[1].replace(/\.+$/, '').toLowerCase();
    const parent = cell.parent || (top && name && names.has(name) ? top.id : '');
    if (!parent) {
      top = cell;
      names = new Set();
    }
    names.add(cell.author.toLowerCase());
    return { ...cell, parent };
  });
}

/** Open means: written by somebody else, and none of our replies stands below it. */
export function openCells(cells: Cell[], account: string): Cell[] {
  const own = (cell: Cell) => cell.author.toLowerCase() === account.toLowerCase();
  const answered = new Set(cells.filter((c) => c.parent && own(c)).map((c) => c.parent));
  return cells.filter((c) => !c.parent && c.author && c.text && !own(c) && !answered.has(c.id));
}

/** Our reply below this comment, or undefined. Instagram puts the name of the viewer in front of it. */
export function ownReply(
  cells: Cell[],
  account: string,
  commentId: string,
  text: string,
): Cell | undefined {
  const plain = (value: string) => value.replace(/\s+/g, ' ').trim();
  return cells.find(
    (c) =>
      c.parent === commentId &&
      c.author.toLowerCase() === account.toLowerCase() &&
      plain(c.text).endsWith(plain(text)),
  );
}

/** Replies are folded in, and their button ("1 Antwort ansehen") comes later than the comments. */
async function unfoldReplies(page: Page): Promise<void> {
  const buttons = page.getByRole('button', { name: FOLDED });
  await buttons
    .first()
    .waitFor({ timeout: 3000 })
    .catch(() => undefined);
  for (const button of await buttons.all()) await button.click().catch(() => undefined);
  await page.waitForTimeout(1500);
}

/** Instagram sends /reel/<code>/ to a viewer without comments; /p/<code>/ is the same post with them (seen on 2026-12-30). */
export const postPage = (code: string, commentId?: string): string =>
  `${SITE}/p/${code}/${commentId ? `c/${commentId}/` : ''}`;

/** "3 likes, 2 comments - name on ..." is part of every Reel's page; null means it did not say. */
export function commentCount(description: string): number | null {
  const found = /([\d.,]+)\s*(?:comments?|Kommentare?)\b/i.exec(description);
  return found ? Number(found[1].replace(/[.,]/g, '')) : null;
}

export async function collectInstagramChromeComments(options: {
  port: string;
  account: string;
}): Promise<CommentsPlatformStats> {
  const { port, account } = options;
  try {
    return await withChrome(port, async (open) => {
      const profile = await open();
      await profile.goto(`${SITE}/${account}/reels/`, { waitUntil: 'domcontentloaded' });
      await profile.waitForSelector('a[href*="/reel/"]').catch(() => undefined);
      const codes = await profile.$$eval('a[href*="/reel/"]', (links) => [
        ...new Set(links.map((a) => /\/reel\/([\w-]+)/.exec(a.getAttribute('href') ?? '')?.[1])),
      ]);
      const reels = codes.filter((code): code is string => Boolean(code)).slice(0, MAX_REELS);
      if (reels.length === 0) return { comments: [], warning: 'no Reels found on the profile' };
      const about = await profile.evaluate(
        (list) =>
          Promise.all(
            list.map(async (code) => {
              const html = await fetch(`/reel/${code}/`).then(
                (r) => r.text(),
                () => '',
              );
              const page = new DOMParser().parseFromString(html, 'text/html');
              return {
                code,
                description:
                  page.querySelector('meta[property="og:description"]')?.getAttribute('content') ??
                  '',
                title:
                  page.querySelector('meta[property="og:title"]')?.getAttribute('content') ?? '',
              };
            }),
          ),
        reels,
      );
      const comments: OpenComment[] = [];
      const warnings: string[] = [];
      await mapLimit(
        about.filter((reel) => commentCount(reel.description) !== 0),
        AT_ONCE,
        async ({ code, title, description }) => {
          const page = await open();
          try {
            await page.goto(postPage(code), { waitUntil: 'domcontentloaded' });
            await page.waitForSelector('a[href*="/c/"]', { timeout: 8000 }).catch(() => undefined);
            // Without opening the replies an answered comment would look open.
            await unfoldReplies(page);
            const cells = await readCells(page);
            if (cells.length === 0 && (commentCount(description) ?? 0) > 0)
              warnings.push(`Reel ${code}: comments could not be read`);
            for (const cell of openCells(cells, account))
              comments.push({
                id: cell.id,
                platform: 'instagram',
                author: cell.author,
                text: cell.text,
                publishedAt: cell.at,
                likeCount: 0,
                videoTitle: title || code,
                videoUrl: `${SITE}/reel/${code}/`,
                commentUrl: postPage(code, cell.id),
              });
          } finally {
            await page.close().catch(() => undefined);
          }
        },
      );
      return { comments, warning: warnings.join('; ') || null };
    });
  } catch (error) {
    return { comments: [], warning: error instanceof Error ? error.message : String(error) };
  }
}

/** Answers exactly this comment, or throws. `onSending` runs right before the click that cannot be taken back. */
export async function postInstagramChromeReply(
  input: { comment: OpenComment; text: string },
  options: { port: string; account: string; dryRun?: boolean; onSending?: () => void },
): Promise<string> {
  const { comment, text } = input;
  if (!/^\d+$/.test(comment.id) || !comment.commentUrl.startsWith(`${SITE}/`))
    throw new Error('Instagram: this comment has no usable address');
  return withChrome(options.port, async (open) => {
    const page = await open();
    // The window may be signed in to another of our channels; its own settings page says who it is.
    await page.goto(`${SITE}/accounts/edit/`, { waitUntil: 'domcontentloaded' });
    await page
      .waitForSelector(`a[href="/${options.account}/"]`, { state: 'attached' })
      .catch(() =>
        Promise.reject(new Error(`Instagram: this window is not signed in as ${options.account}`)),
      );
    await page.goto(comment.commentUrl, { waitUntil: 'domcontentloaded' });
    await page
      .waitForSelector(`a[href*="/c/${comment.id}"]`)
      .catch(() => Promise.reject(new Error('Instagram: the comment is no longer there')));
    const handle = await page
      .waitForFunction((want) => {
        const w = window as unknown as {
          __igNorm: (v: string) => string;
          __igCells: () => Record<string, { author: string; text: string; reply: Element | null }>;
        };
        const cell = w.__igCells()[want.id];
        const same = cell && cell.author === want.author && cell.text === w.__igNorm(want.text);
        return same ? cell.reply : null;
      }, comment)
      .catch(() => null);
    const button = handle?.asElement() as ElementHandle<Element> | null | undefined;
    if (!button) throw new Error('Instagram: the comment has changed or cannot be answered');
    await button.click();
    const box = page.locator('form textarea').first();
    await page.waitForFunction(
      (name) =>
        [...document.querySelectorAll<HTMLTextAreaElement>('form textarea')].some((area) =>
          area.value.startsWith(`@${name}`),
        ),
      comment.author,
    );
    // Instagram ties the reply to the comment through this leading name, so it stays.
    await box.focus();
    await page.keyboard.press('End');
    await page.keyboard.insertText(text);
    if ((await box.inputValue()) !== `@${comment.author} ${text}`)
      throw new Error('Instagram: the reply box does not hold the approved text');
    const send = page
      .locator('form')
      .filter({ has: page.locator('textarea') })
      .getByRole('button', { name: /^(Posten|Post)$/ })
      .first();
    await send.waitFor({ state: 'visible' });
    if (options.dryRun) {
      await box.fill('');
      return '';
    }
    const answer = page
      .waitForResponse(
        (res) =>
          res.request().method() === 'POST' &&
          /\/comments\/\d+\/add\/|\/graphql\//.test(res.url()) &&
          (res.request().postData() ?? '').includes(comment.id),
      )
      .catch(() => null);
    options.onSending?.();
    await send.click();
    const response = await answer;
    if (!response) {
      // Instagram does not always say so (seen on 2027-01-01): then the page itself has to show the reply.
      await page.goto(postPage(comment.commentUrl.split('/p/')[1].split('/')[0]), {
        waitUntil: 'domcontentloaded',
      });
      await page.waitForSelector(`a[href*="/c/${comment.id}"]`).catch(() => undefined);
      await unfoldReplies(page);
      const shown = ownReply(await readCells(page), options.account, comment.id, text);
      if (shown) return shown.id;
      throw new Error('Instagram: no answer, and the reply is not on the page');
    }
    const body = await response.text();
    if (!response.ok() || /"status":\s*"fail"|"errors":\s*\[/.test(body))
      throw new Error(`Instagram API ${response.status()}: the reply was not accepted`);
    return /"(?:id|pk)":\s*"(\d+)"/.exec(body)?.[1] ?? '';
  });
}
