/** Studio steps for scheduled uploads (German UI, checked live on 2026-12-24). */
import { scheduleMatches } from './schedule.mjs';

const PICKER = 'ytcp-uploads-dialog ytcp-visibility-scheduler';

async function readSchedule(page) {
  return page.evaluate((picker) => {
    const root = document.querySelector(picker);
    // biome-ignore lint/performance/useDomNodeTextContent: only the text Studio really shows
    const zoneButton = root?.querySelector('#timezone-select-button')?.innerText.trim() ?? '';
    const zoneHint = root?.querySelector('ytcp-icon-tooltip yt-icon')?.getAttribute('aria-label');
    return {
      // biome-ignore lint/performance/useDomNodeTextContent: only the text Studio really shows
      date: root?.querySelector('#datepicker-trigger')?.innerText.trim() ?? '',
      time: root?.querySelector('#time-of-day-container input')?.value.trim() ?? '',
      // The button only says "Zeitzone" while the default (local time, named in the hint) is used.
      zone: zoneButton === 'Zeitzone' ? (zoneHint ?? '') : zoneButton,
    };
  }, PICKER);
}

async function typeInto(page, locator, text) {
  await locator.click({ force: true });
  await page.keyboard.press('Control+A');
  await page.keyboard.insertText(text);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(800);
}

/**
 * Fills date and time on the "Sichtbarkeit" step and reads them back.
 * Throws when Studio shows anything else than the wanted launch time.
 */
export async function setSchedule(page, schedule) {
  const picker = page.locator(PICKER).first();
  if (!(await picker.isVisible())) {
    await page
      .locator('ytcp-uploads-dialog #second-container-expand-button')
      .first()
      .click({ force: true });
    await picker.waitFor({ state: 'visible', timeout: 15000 });
  }
  const dateInput = page.locator('ytcp-date-picker tp-yt-paper-input#textbox input').first();
  if (!(await dateInput.isVisible())) {
    await picker.locator('#datepicker-trigger').click({ force: true });
    await dateInput.waitFor({ state: 'visible', timeout: 15000 });
  }
  await typeInto(page, dateInput, schedule.date);
  await typeInto(page, picker.locator('#time-of-day-container input').first(), schedule.time);
  // Leaving the field makes Studio validate and normalise the time.
  await page.keyboard.press('Tab');
  await page.waitForTimeout(800);

  const seen = await readSchedule(page);
  if (!scheduleMatches(schedule, seen)) {
    throw new Error(
      `Studio shows ${JSON.stringify(seen)} instead of ${schedule.date} ${schedule.time} ` +
        `GMT${schedule.offset}; nothing was scheduled, the upload is a private draft in Studio`,
    );
  }
  return seen;
}

const NOTICE_BUTTON = '^(OK|Trotzdem veröffentlichen|Trotzdem planen|Fortfahren)$';

/**
 * Studio can pop a notice after the publish/schedule click ("Die Vorabprüfung deiner Inhalte
 * läuft noch", or the "Trotzdem veröffentlichen" warning) that blocks the confirmation.
 * Clicks its confirm button and reports what was dismissed, or null when there is no notice.
 */
export async function dismissPrecheckNotice(page) {
  return page.evaluate((pattern) => {
    const re = new RegExp(pattern);
    const modal = [...document.querySelectorAll('tp-yt-paper-dialog')].find(
      (dialog) =>
        dialog.getClientRects().length > 0 &&
        !dialog.classList.contains('ytcp-uploads-dialog') &&
        /Vorabprüfung/.test(dialog.textContent || ''),
    );
    if (!modal) return null;
    const button = [...modal.querySelectorAll('ytcp-button, button')].find((el) =>
      re.test((el.textContent || el.getAttribute('aria-label') || '').trim()),
    );
    if (!button) return null;
    const text = (modal.textContent || '').replace(/\s+/g, ' ').slice(0, 120);
    const clicked = (button.textContent || button.getAttribute('aria-label') || '').trim();
    button.click();
    return { text, clicked };
  }, NOTICE_BUTTON);
}

/**
 * Reads the video's visibility and date from the Studio content list. A scheduled video is
 * private until launch, so the public oEmbed check cannot confirm it.
 */
export async function readStudioRow(page, channelId, videoId) {
  for (const tab of ['short', 'upload']) {
    await page.goto(`https://studio.youtube.com/channel/${channelId}/videos/${tab}`, {
      waitUntil: 'domcontentloaded',
      timeout: 60000,
    });
    await page
      .locator('ytcp-video-row')
      .first()
      .waitFor({ state: 'visible', timeout: 15000 })
      .catch(() => {});
    const row = await page.evaluate((id) => {
      const el = [...document.querySelectorAll('ytcp-video-row')].find((r) =>
        r.querySelector(`a[href*="/video/${id}/"]`),
      );
      const text = (selector) =>
        // biome-ignore lint/performance/useDomNodeTextContent: only the text Studio really shows
        el?.querySelector(selector)?.innerText.replace(/\s+/g, ' ').trim() ?? '';
      return el
        ? {
            title: text('#video-title'),
            visibility: text('.tablecell-visibility'),
            date: text('.tablecell-date'),
          }
        : null;
    }, videoId);
    if (row) return row;
  }
  return null;
}
