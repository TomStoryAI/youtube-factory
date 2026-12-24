/** Validation for scheduled uploads (`visibility: "scheduled"` + `publishAt` in upload.json). */

/** Upload, checks and the Studio dialog must be finished well before the launch time. */
export const MIN_LEAD_MINUTES = 30;

const ISO_WITH_OFFSET =
  /^(\d{4})-(\d{2})-(\d{2})T([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})$/;

/**
 * Parses an ISO timestamp with offset into the wall clock Studio shows.
 * Studio uses the time zone of the computer, so that is the default here.
 */
export function parsePublishAt(value, { now = new Date(), timeZone } = {}) {
  const match = typeof value === 'string' ? value.match(ISO_WITH_OFFSET) : null;
  const at = match ? new Date(value) : null;
  const daysInMonth = match ? new Date(Date.UTC(+match[1], +match[2], 0)).getUTCDate() : 0;
  if (!at || Number.isNaN(at.getTime()) || +match[3] > daysInMonth) {
    throw new Error(
      `publishAt must be an ISO time with offset like 2026-12-25T19:00:00+01:00, got "${value}"`,
    );
  }
  const leadMinutes = (at.getTime() - now.getTime()) / 60000;
  if (leadMinutes <= 0) throw new Error(`publishAt ${value} is in the past`);
  if (leadMinutes < MIN_LEAD_MINUTES) {
    throw new Error(`publishAt ${value} is less than ${MIN_LEAD_MINUTES} minutes away`);
  }
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
      timeZoneName: 'longOffset',
    })
      .formatToParts(at)
      .map((part) => [part.type, part.value]),
  );
  return {
    iso: at.toISOString(),
    date: `${parts.day}.${parts.month}.${parts.year}`,
    time: `${parts.hour}:${parts.minute}`,
    offset: parts.timeZoneName.replace('GMT', '').replace(':', '') || '+0000',
  };
}

/** Returns the parsed schedule, or null for an immediate release. */
export function checkMetaVisibility(meta, options) {
  if (!['public', 'unlisted', 'private', 'scheduled'].includes(meta.visibility)) {
    throw new Error(
      `unsupported visibility "${meta.visibility}" (supported: public, unlisted, private, scheduled)`,
    );
  }
  if (meta.visibility === 'scheduled') return parsePublishAt(meta.publishAt, options);
  if (meta.publishAt) throw new Error('publishAt only works with visibility "scheduled"');
  return null;
}

/** True when the values read back from the Studio dialog are exactly the wanted ones. */
export function scheduleMatches(want, seen) {
  const offset = seen.zone.match(/(?:GMT|UTC)\s*([+-]\d{2}):?(\d{2})/);
  return (
    seen.date === want.date &&
    seen.time === want.time &&
    offset !== null &&
    `${offset[1]}${offset[2]}` === want.offset
  );
}
