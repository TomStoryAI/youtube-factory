import { describe, expect, it } from 'vitest';
import { modalAnswer, parseTiktokSchedule, scheduleProblem } from './schedule.mjs';

const options = { now: new Date('2026-12-25T20:00:00+01:00'), timeZone: 'Europe/Berlin' };
const want = parseTiktokSchedule('2026-12-26T09:05:00+01:00', options);

describe('parseTiktokSchedule', () => {
  it('turns an offset timestamp into the labels of the German TikTok picker', () => {
    expect(want).toMatchObject({
      dayLabel: '26. Dezember 2026',
      dateValue: '26. Dez. 2026',
      time: '09:05',
      hour: '09',
      minute: '05',
      zone: 'GMT+1',
    });
  });

  it('handles summer time and other offsets', () => {
    expect(parseTiktokSchedule('2027-07-01T17:00:00Z', options)).toMatchObject({
      dayLabel: '1. Juli 2027',
      time: '19:00',
      zone: 'GMT+2',
    });
  });

  it('rejects minutes the picker does not offer, past times and missing offsets', () => {
    expect(() => parseTiktokSchedule('2026-12-26T09:07:00+01:00', options)).toThrow(/5 minutes/);
    expect(() => parseTiktokSchedule('2026-12-25T19:00:00+01:00', options)).toThrow(/past/);
    expect(() => parseTiktokSchedule('2026-12-26T09:05:00', options)).toThrow(/offset/);
    expect(() => parseTiktokSchedule(undefined, options)).toThrow(/publishAt/);
  });
});

describe('modalAnswer', () => {
  it('answers the pop-ups we know and nothing else', () => {
    expect(
      modalAnswer('Erlauben, dass dein Video für eine geplante Veröffentlichung gespeichert wird?'),
    ).toBe('Erlauben');
    expect(modalAnswer('Automatische Inhaltsprüfungen aktivieren? Wir überprüfen dein Video')).toBe(
      'Abbrechen',
    );
    expect(modalAnswer('Kennzeichnen von KI-generierten Inhalten Creator*innen müssen')).toBe(
      'Aktivieren',
    );
    expect(modalAnswer('Neue Bearbeitungsfunktionen hinzugefügt Verstanden')).toBe('Verstanden');
    expect(modalAnswer('Diesen Beitrag verwerfen? Verwerfen Weiter bearbeiten')).toBe('');
  });
});

describe('scheduleProblem', () => {
  const seen = {
    scheduled: true,
    date: '26. Dez. 2026',
    time: '09:05',
    zone: '(GMT+1) Ortszeit',
    button: 'Planen',
  };

  it('accepts only the exact wanted launch time in schedule mode', () => {
    expect(scheduleProblem(want, seen)).toBe('');
    for (const wrong of [
      { scheduled: false },
      { date: '25. Dez. 2026' },
      { time: '21:05' },
      { zone: '(GMT+10) Sydney' },
      { zone: '' },
      { button: 'Veröffentlichen' },
    ]) {
      expect(scheduleProblem(want, { ...seen, ...wrong })).not.toBe('');
    }
  });
});
