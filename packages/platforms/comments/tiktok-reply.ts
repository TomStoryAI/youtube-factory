import { chromium, type ElementHandle, type Page } from 'playwright-core';
import type { OpenComment } from '../stats/types';

export const TIKTOK_STUDIO_COMMENTS_URL = 'https://www.tiktok.com/tiktokstudio/comment';

export interface TikTokReplyInput {
  comment: OpenComment;
  text: string;
}

export interface TikTokReplyOptions {
  port?: string;
  studioUrl?: string;
  timeoutMs?: number;
  /** Fill the reply editor but do not submit (used for live verification). */
  dryRun?: boolean;
  /** Runs right before the click that cannot be taken back. */
  onSending?: () => void;
}

// Installed as a plain script string because esbuild/tsx wraps named inner
// functions passed to page.evaluate with a `__name` helper that does not
// exist in the browser.
const PAGE_HELPERS = `
  window.__ppFindCommentCell = function (target) {
    var norm = function (value) {
      return (value == null ? '' : String(value)).replace(/\\s+/g, ' ').trim();
    };
    var authorLc = String(target.author || '').replace(/^@/, '').toLowerCase();
    var textNorm = norm(target.text);
    var cells = Array.prototype.slice.call(
      document.querySelectorAll('[data-tt="components_CommentCell_FlexColumn"]')
    );
    var found = null;
    var twice = false;
    cells.forEach(function (cell) {
      var own = function (el) {
        return el.closest('[data-tt="components_CommentCell_FlexColumn"]') === cell;
      };
      var authors = Array.prototype.slice
        .call(cell.querySelectorAll('a[href^="/@"]'))
        .filter(own)
        .map(function (anchor) {
          var raw = (anchor.getAttribute('href') || '').slice(2).split(/[/?#]/)[0];
          try {
            return decodeURIComponent(raw);
          } catch (e) {
            return raw;
          }
        })
        .map(function (name) {
          return name.toLowerCase();
        });
      if (authors.indexOf(authorLc) === -1) return;
      var textEls = [].concat(
        Array.prototype.slice.call(
          cell.querySelectorAll('[data-tt="components_MessageCell_TruncateText"]')
        ),
        Array.prototype.slice.call(
          cell.querySelectorAll('[data-tt="components_TUXTextWithMention_TUXText"]')
        )
      ).filter(own);
      var texts = textEls.map(function (el) {
        return norm(el.textContent);
      });
      if (texts.indexOf(textNorm) === -1) return;
      if (found && !found.contains(cell)) twice = true;
      found = cell;
    });
    // Document order yields outer cells before nested reply cells; the last
    // match is the innermost cell and owns the right reply target.
    // The same person wrote the same words twice: better no reply than one in the wrong place.
    return twice ? null : found;
  };
  window.__ppFindOwnLeaf = function (cellEl, patternSource) {
    var matcher = new RegExp(patternSource, 'i');
    var own = function (el) {
      return el.closest('[data-tt="components_CommentCell_FlexColumn"]') === cellEl;
    };
    var leaves = Array.prototype.slice.call(cellEl.querySelectorAll('*')).filter(function (el) {
      return own(el) && el.children.length === 0;
    });
    return (
      leaves.find(function (el) {
        return matcher.test((el.textContent || '').trim());
      }) || null
    );
  };
  window.__ppFindSendButton = function (ta) {
    var cellEl = ta.closest('[data-tt="components_CommentCell_FlexColumn"]');
    var scope = cellEl || document;
    var buttons = Array.prototype.slice
      .call(scope.querySelectorAll('button[data-tt="components_CommentInputEditor_TUXButton"]'))
      .filter(function (button) {
        return (
          !cellEl || button.closest('[data-tt="components_CommentCell_FlexColumn"]') === cellEl
        );
      });
    return buttons[buttons.length - 1] || null;
  };
`;

function cdpBase(port: string): string {
  return `http://127.0.0.1:${port}`;
}

async function ensureCdp(port: string): Promise<void> {
  try {
    const response = await fetch(`${cdpBase(port)}/json/version`, {
      signal: AbortSignal.timeout(2000),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
  } catch {
    throw new Error(
      `TikTok reply needs Chrome with remote debugging on port ${port} and a logged-in TikTok session ` +
        '(run "npm run episode:tiktok -- --login" once)',
    );
  }
}

async function findCommentCell(
  page: Page,
  target: { author: string; text: string },
): Promise<ElementHandle<Element> | null> {
  const handle = await page.evaluateHandle(
    (arg) =>
      (
        window as unknown as { __ppFindCommentCell: (t: typeof arg) => Element | null }
      ).__ppFindCommentCell(arg),
    target,
  );
  const element = handle.asElement();
  if (!element) {
    await handle.dispose();
    return null;
  }
  return element as ElementHandle<Element>;
}

async function scrollForMore(page: Page): Promise<void> {
  await page.evaluate(() => {
    window.scrollTo(0, document.body.scrollHeight);
    for (const el of Array.from(document.querySelectorAll('*'))) {
      if (el.scrollHeight > el.clientHeight + 40) el.scrollTop = el.scrollHeight;
    }
  });
}

async function waitForCell(
  page: Page,
  target: { author: string; text: string },
  timeoutMs: number,
): Promise<ElementHandle<Element> | null> {
  const deadline = Date.now() + timeoutMs;
  let lastScroll = 0;
  while (Date.now() < deadline) {
    const cell = await findCommentCell(page, target);
    if (cell) return cell;
    if (Date.now() - lastScroll > 2500) {
      lastScroll = Date.now();
      await scrollForMore(page);
    }
    await page.waitForTimeout(250);
  }
  return null;
}

async function clickOwnLeaf(cell: ElementHandle<Element>, pattern: string): Promise<boolean> {
  const handle = await cell.evaluateHandle(
    (cellEl, patternSource) =>
      (
        window as unknown as {
          __ppFindOwnLeaf: (el: Element, p: string) => Element | null;
        }
      ).__ppFindOwnLeaf(cellEl, patternSource),
    pattern,
  );
  const element = handle.asElement();
  if (!element) {
    await handle.dispose();
    return false;
  }
  await (element as ElementHandle<Element>).click();
  await element.dispose();
  return true;
}

export async function postTikTokReply(
  input: TikTokReplyInput,
  options: TikTokReplyOptions = {},
): Promise<string> {
  const comment = input.comment;
  if (comment.platform !== 'tiktok') throw new Error('postTikTokReply expects a TikTok comment');
  const port = options.port ?? process.env.TT_CDP_PORT ?? '9222';
  const studioUrl = options.studioUrl ?? TIKTOK_STUDIO_COMMENTS_URL;
  const timeoutMs = options.timeoutMs ?? 30_000;
  await ensureCdp(port);

  const browser = await chromium.connectOverCDP(cdpBase(port));
  let page: Page | null = null;
  try {
    const context = browser.contexts()[0];
    if (!context) throw new Error('TikTok reply: no Chrome browser context found');
    page = await context.newPage();
    page.setDefaultTimeout(timeoutMs);

    const loaded = page
      .waitForResponse((res) => res.url().includes('/tiktokstudio/api/web/commentsV2'), {
        timeout: timeoutMs,
      })
      .catch(() => null);
    await page.goto(studioUrl, { waitUntil: 'domcontentloaded', timeout: 45_000 });
    if (/\/login/i.test(page.url())) {
      throw new Error('TikTok session expired: run "npm run episode:tiktok -- --login"');
    }
    const loadResponse = await loaded;
    if (loadResponse && (loadResponse.status() === 401 || loadResponse.status() === 403)) {
      throw new Error('TikTok session expired: run "npm run episode:tiktok -- --login"');
    }
    await page
      .waitForSelector('[data-tt="components_CommentCell_FlexColumn"]', { timeout: 8000 })
      .catch(() => undefined);
    await page.evaluate(PAGE_HELPERS);

    if (comment.parentId) {
      const parentCell = await waitForCell(
        page,
        { author: comment.parentAuthor ?? '', text: comment.parentText ?? '' },
        10_000,
      );
      if (!parentCell) {
        throw new Error('TikTok Studio: parent comment not found for reply');
      }
      await clickOwnLeaf(parentCell, '^\\d+\\s+(Antwort(en)?\\s+anzeigen|.*repl(y|ies).*)$');
      await parentCell.dispose();
      await page.waitForTimeout(800);
    }

    const cell = await waitForCell(page, { author: comment.author, text: comment.text }, timeoutMs);
    if (!cell) {
      throw new Error(
        `TikTok Studio: comment by ${comment.author || 'unknown'} not found in the comment list`,
      );
    }
    const clickedReply = await clickOwnLeaf(cell, '^(Antworten|Reply)$');
    await cell.dispose();
    if (!clickedReply) throw new Error('TikTok Studio: reply button not found for comment');

    const textarea = page.locator('textarea#comment-input').last();
    await textarea.waitFor({ state: 'visible', timeout: 10_000 });
    await textarea.fill(input.text);
    await page.waitForTimeout(400);

    const sendHandle = await textarea.evaluateHandle((ta) =>
      (
        window as unknown as {
          __ppFindSendButton: (el: Element) => Element | null;
        }
      ).__ppFindSendButton(ta),
    );
    const sendButton = sendHandle.asElement() as ElementHandle<Element> | null;
    if (!sendButton) {
      await sendHandle.dispose();
      throw new Error('TikTok Studio: send button not found in reply editor');
    }
    if (options.dryRun) {
      await sendButton.dispose();
      return '';
    }

    const publishResponse = page.waitForResponse(
      (res) => res.url().includes('/api/comment/publish/') && res.request().method() === 'POST',
      { timeout: timeoutMs },
    );
    options.onSending?.();
    await sendButton.click();
    await sendButton.dispose();
    const response = await publishResponse;
    if (!response.ok()) {
      throw new Error(`TikTok publish failed: HTTP ${response.status()}`);
    }
    let body: {
      status_code?: number;
      status_msg?: string;
      comment?: { cid?: string };
      cid?: string;
      comment_id?: string;
    } = {};
    try {
      body = (await response.json()) as typeof body;
    } catch {
      // non-JSON success body: keep going with an empty reply id
    }
    const statusCode = Number(body.status_code ?? 0);
    if (statusCode !== 0) {
      throw new Error(
        `TikTok publish failed (status ${statusCode})${body.status_msg ? `: ${body.status_msg}` : ''}`,
      );
    }
    return String(body.comment?.cid ?? body.cid ?? body.comment_id ?? '');
  } finally {
    if (page) await page.close().catch(() => undefined);
    await browser.close().catch(() => undefined);
  }
}
