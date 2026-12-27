import { describe, expect, it } from 'vitest';
import { rowOf } from './switch.mjs';

const rows = [
  'Some Music\n@somemusic\n116 Abonnenten',
  'BrainRotOnion\n@brainrotonion\n1 Abonnent',
  'Clanker Studio\n@clankerstudio\n5 Abonnenten',
];
describe('rowOf', () => {
  it('finds a channel by its handle, whatever the capitals', () => {
    expect(rowOf(rows, '@ClankerStudio')).toBe(2);
    expect(rowOf(rows, 'brainrotonion')).toBe(1);
  });
  it('takes neither a part of a handle nor a name', () => {
    expect(rowOf(rows, '@clanker')).toBe(-1);
    expect(rowOf(rows, '@some')).toBe(-1);
  });
  it('gives up when a handle is there twice', () => {
    expect(rowOf([...rows, rows[2]], '@clankerstudio')).toBe(-1);
  });
});
