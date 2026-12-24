import { describe, expect, it } from 'vitest';
import { checkMetaVisibility, parsePublishAt, scheduleMatches } from './schedule.mjs';

const now = new Date('2026-12-24T08:00:00+01:00');

describe('parsePublishAt', () => {
  it('turns an offset timestamp into the local wall clock of Studio', () => {
    expect(parsePublishAt('2026-12-24T13:00:00+01:00', { now, timeZone: 'Europe/Berlin' })).toEqual(
      { iso: '2026-12-24T12:00:00.000Z', date: '24.12.2026', time: '13:00', offset: '+0100' },
    );
  });

  it('converts other offsets and handles summer time', () => {
    const summer = parsePublishAt('2027-07-01T17:00:00Z', { now, timeZone: 'Europe/Berlin' });
    expect(summer).toMatchObject({ date: '01.07.2027', time: '19:00', offset: '+0200' });
  });

  it.each([undefined, '', 'tomorrow', '2026-12-25', '2026-12-25T19:00:00', 1766674800000])(
    'rejects missing or offset-less value %s',
    (value) => {
      expect(() => parsePublishAt(value, { now })).toThrow(/publishAt/);
    },
  );

  it('rejects impossible dates, past times and too little lead time', () => {
    expect(() => parsePublishAt('2026-02-30T19:00:00+01:00', { now })).toThrow(/ISO/);
    expect(() => parsePublishAt('2026-12-24T07:00:00+01:00', { now })).toThrow(/past/);
    expect(() => parsePublishAt('2026-12-24T08:20:00+01:00', { now })).toThrow(/30 minutes/);
  });
});

describe('checkMetaVisibility', () => {
  it('leaves the existing visibilities alone', () => {
    for (const visibility of ['public', 'unlisted', 'private']) {
      expect(checkMetaVisibility({ visibility }, { now })).toBeNull();
    }
  });

  it('needs publishAt for scheduled and forbids it otherwise', () => {
    expect(() => checkMetaVisibility({ visibility: 'scheduled' }, { now })).toThrow(/publishAt/);
    expect(() =>
      checkMetaVisibility({ visibility: 'public', publishAt: '2026-12-25T19:00:00+01:00' }),
    ).toThrow(/scheduled/);
    expect(() => checkMetaVisibility({ visibility: 'later' }, { now })).toThrow(/unsupported/);
  });
});

describe('scheduleMatches', () => {
  const want = { date: '24.12.2026', time: '13:00', offset: '+0100' };
  const seen = { date: '24.12.2026', time: '13:00', zone: 'Deutschland (GMT+0100)' };

  it('accepts only the same date, time and offset', () => {
    expect(scheduleMatches(want, seen)).toBe(true);
    expect(scheduleMatches(want, { ...seen, date: '25.12.2026' })).toBe(false);
    expect(scheduleMatches(want, { ...seen, time: '01:00' })).toBe(false);
    expect(scheduleMatches(want, { ...seen, zone: 'GMT+0000' })).toBe(false);
    expect(scheduleMatches(want, { ...seen, zone: '' })).toBe(false);
  });
});
