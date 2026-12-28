import { describe, expect, it } from 'vitest';
import { precheckResult } from './studio-schedule.mjs';

const advice =
  'Wir empfehlen dir, das Video privat zu lassen, bis die Vorabprüfung abgeschlossen ist.';
describe('precheckResult', () => {
  it('is not fooled by the advice shown during the check', () => {
    expect(precheckResult(`${advice}\nWird geprüft: 1 % ... Noch 5 Minuten`)).toBeNull();
    expect(precheckResult(advice)).toBeNull();
  });
  it('reads the end of the check', () => {
    const end = 'Vorabprüfung abgeschlossen. Keine Probleme gefunden.';
    expect(precheckResult(`Sichtbarkeit\n${end}\nZurück`)).toBe(end);
  });
});
