/** TikTok Studio's own scheduler ("Zeitplan", German UI, checked live on 2026-12-25). */
import { parsePublishAt } from '../youtube-upload/schedule.mjs';

const BOX = '[data-e2e="schedule_container"]';

/** Parses an ISO time with offset into the labels TikTok's date and time pickers show. */
export function parseTiktokSchedule(value, { now, timeZone } = {}) {
  const parsed = parsePublishAt(value, { now, timeZone });
  const [hour, minute] = parsed.time.split(':');
  if (Number(minute) % 5 !== 0) {
    throw new Error(`TikTok only schedules in steps of 5 minutes, got ${parsed.time}`);
  }
  const at = new Date(parsed.iso);
  const date = (month) =>
    new Intl.DateTimeFormat('de-DE', { timeZone, day: 'numeric', month, year: 'numeric' }).format(
      at,
    );
  const [, sign, hours, minutes] = parsed.offset.match(/^([+-])(\d{2})(\d{2})$/);
  return {
    iso: parsed.iso,
    dayLabel: date('long'),
    dateValue: date('short'),
    time: parsed.time,
    hour,
    minute,
    zone: `GMT${sign}${Number(hours)}${minutes === '00' ? '' : `:${minutes}`}`,
  };
}

/** Empty when the page shows exactly the wanted launch time, otherwise what is wrong. */
export function scheduleProblem(want, seen) {
  if (!seen.scheduled) return 'schedule mode is off';
  if (seen.date !== want.dateValue) return `date is "${seen.date}", wanted "${want.dateValue}"`;
  if (seen.time !== want.time) return `time is "${seen.time}", wanted "${want.time}"`;
  if (!seen.zone.includes(`(${want.zone})`)) {
    return `time zone is "${seen.zone}", wanted ${want.zone}`;
  }
  if (!/^(Planen|Schedule)$/.test(seen.button)) return `button says "${seen.button}"`;
  return '';
}

/** Button that answers a known pop-up, or '' for one a human has to look at. */
export function modalAnswer(text) {
  if (/geplante Veröffentlichung gespeichert/i.test(text)) return 'Erlauben';
  if (/Automatische Inhaltsprüfungen aktivieren/i.test(text)) return 'Abbrechen';
  if (/Kennzeichnen von KI-generierten Inhalten/i.test(text)) return 'Aktivieren';
  if (/\bVerstanden\b/.test(text)) return 'Verstanden';
  return '';
}

/** Clears the cookie banner (declines optional cookies) and known pop-ups over the form. */
export async function clearBlockers(page) {
  await page.evaluate(() => {
    const banner = document.querySelector('tiktok-cookie-banner');
    [...(banner?.shadowRoot?.querySelectorAll('button') ?? [])]
      .find((button) => /ablehnen|decline/i.test(button.textContent))
      ?.click();
  });
  for (let i = 0; i < 6; i += 1) {
    await page.waitForTimeout(1200);
    const modal = page.locator('.TUXModal-overlay').filter({ visible: true }).last();
    if (!(await modal.count())) return;
    const text = (await modal.innerText()).replace(/\s+/g, ' ').trim();
    if (!text) continue;
    const answer = modalAnswer(text);
    if (!answer)
      throw new Error(`unknown TikTok pop-up, nothing was posted: ${text.slice(0, 300)}`);
    console.log(`[pop-up] ${answer}: ${text.slice(0, 70)}`);
    await modal.getByRole('button', { name: answer, exact: true }).click({ timeout: 10000 });
  }
  throw new Error('a TikTok pop-up stays open over the form; nothing was posted');
}

/** A real click scrolls the time wheel, which then snaps to another value; a DOM click does not. */
async function pickOnWheel(page, label) {
  const option = page.locator(`.TimePicker__panel [aria-label="${label}"]`);
  await option.waitFor({ state: 'attached', timeout: 10000 });
  for (let i = 0; i < 5; i += 1) {
    await option.evaluate((el) => el.click());
    await page.waitForTimeout(1200);
    if ((await option.getAttribute('aria-selected')) === 'true') return;
  }
  throw new Error(`TikTok's time picker does not accept "${label}"; nothing was posted`);
}

async function readSchedule(page) {
  return page.evaluate((selector) => {
    const box = document.querySelector(selector);
    const text = (el) => (el?.textContent ?? '').trim();
    return {
      scheduled: box?.querySelector('input[value="schedule"]')?.checked === true,
      date: text(box?.querySelector('[aria-label="Select date"] .Picker__value')),
      time: text(box?.querySelector('[aria-label="Select time"] .Picker__value')),
      zone: box?.querySelector('.timezone-select input')?.value ?? '',
      button: text(document.querySelector('[data-e2e="post_video_button"]')),
    };
  }, BOX);
}

/** Throws when the page no longer shows the wanted launch time. Call right before posting. */
export async function assertSchedule(page, want) {
  const problem = scheduleProblem(want, await readSchedule(page));
  if (problem) throw new Error(`TikTok schedule is wrong (${problem}); nothing was posted`);
}

/** Switches the upload form to "Zeitplan", picks day and time and reads them back. */
export async function setSchedule(page, want) {
  await clearBlockers(page);
  await page.evaluate(
    (selector) => document.querySelector(`${selector} input[value="schedule"]`)?.click(),
    BOX,
  );
  // Asked once per account: TikTok may store the video until the launch time.
  await clearBlockers(page);

  await page.locator(`${BOX} [aria-label="Select date"]`).click({ timeout: 15000 });
  // Labels look like "Samstag, 26. Dezember 2026".
  const day = page.locator(`button.DatePicker__day[aria-label$=", ${want.dayLabel}"]`).first();
  await page.locator('.DatePicker__panel').waitFor({ state: 'visible', timeout: 10000 });
  for (let i = 0; i < 2 && !(await day.count()); i += 1) {
    await page.getByRole('button', { name: 'Next month' }).click();
    await page.waitForTimeout(500);
  }
  if (!(await day.count()) || (await day.isDisabled())) {
    throw new Error(`TikTok does not offer ${want.dayLabel} for scheduling; nothing was posted`);
  }
  await day.click();
  await page.waitForTimeout(500);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);

  await page.locator(`${BOX} [aria-label="Select time"]`).click({ timeout: 15000 });
  await pickOnWheel(page, `Hours ${want.hour}`);
  await pickOnWheel(page, `Minutes ${want.minute}`);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(500);
  await assertSchedule(page, want);
}
