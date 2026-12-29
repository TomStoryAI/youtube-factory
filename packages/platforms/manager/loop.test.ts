import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import {
  born,
  type Film,
  interchangeable,
  levers,
  orders,
  parseBet,
  readSnapshots,
  record,
  type Snapshot,
  score,
  viewsAt,
} from './loop';

const NOW = Date.parse('2027-01-10T00:00:00Z');
const ago = (hours: number) => new Date(NOW - hours * 3_600_000).toISOString();
const film = (
  id: string,
  views: number,
  hours: number,
  names: string[] | null,
  goal?: number,
): Film => ({
  id,
  title: id,
  channel: 'c',
  published: ago(hours),
  views,
  stayed: null,
  watched: null,
  bet: names ? { idea: 'x', levers: names, views24h: goal } : null,
});
const snap = (id: string, hours: number, views: number): Snapshot => ({
  t: ago(hours),
  id,
  channel: 'c',
  published: ago(48),
  title: id,
  views,
});

test('views at an age come from the readings around it', () => {
  const curve = [snap('a', 46, 100), snap('a', 44, 300), snap('a', 25, 900), snap('a', 23, 1100)];
  expect(viewsAt(curve, ago(48), 3)).toBe(200);
  expect(viewsAt(curve, ago(48), 24)).toBe(1000);
  expect(viewsAt(curve, ago(48), 47)).toBeNull();
});

test('a first reading days after birth is no curve', () => {
  expect(viewsAt([snap('a', 1, 5000)], ago(48), 3)).toBeNull();
});

test('only counters that moved are written', () => {
  const file = join(mkdtempSync(join(tmpdir(), 'loop-')), 'x', 'views.jsonl');
  const one = { id: 'a', channel: 'c', published: ago(5), title: 'a', views: 5 };
  expect(record(file, [one], new Date(NOW))).toBe(1);
  expect(record(file, [one], new Date(NOW))).toBe(0);
  expect(record(file, [{ ...one, views: 6 }], new Date(NOW))).toBe(1);
  expect(readSnapshots(file).map((s) => s.views)).toEqual([5, 6]);
});

const rows = score(
  [
    film('hit', 5000, 50, ['cat', 'flip'], 2000),
    film('a', 1000, 60, ['cat'], 3000),
    film('b', 900, 70, ['cat']),
    film('c', 1100, 80, ['pick']),
    film('d', 1000, 90, ['pick']),
    film('flop', 200, 95, ['pick']),
    film('new', 9000, 5, ['cat'], 100),
    film('old', 1000, 99, null),
  ],
  [],
  NOW,
);

test('films are judged against the others, and never before a day', () => {
  const by = Object.fromEntries(rows.map((r) => [r.id, r.verdict]));
  expect(by).toMatchObject({ hit: 'double down', a: 'normal', flop: 'drop', new: 'too early' });
});

test('bets are settled', () => {
  const by = Object.fromEntries(rows.map((r) => [r.id, r.bettor]));
  expect(by).toMatchObject({ hit: 'won', a: 'lost', b: 'none', new: 'open' });
});

test('an ingredient needs three films before it counts as proven', () => {
  const found = Object.fromEntries(levers(rows).map((l) => [l.name, l]));
  expect(found.flip?.verdict).toBe('not proven');
  expect(found.cat).toMatchObject({ films: 3, verdict: 'no effect' });
});

test('the result is a list of orders', () => {
  const text = orders(rows, levers(rows)).join('\n');
  expect(text).toContain('DOUBLE DOWN: a relative of "hit"');
  expect(text).toContain('LOST BET: "a"');
  expect(text).toContain('NO BET WRITTEN for 1 films');
  expect(orders([], [])[0]).toContain('Nothing is settled');
});

test('a bet needs an idea and clean lever names', () => {
  expect(parseBet('{"idea":"x","levers":["rule-flip"],"views24h":2000}').levers).toEqual([
    'rule-flip',
  ]);
  expect(() => parseBet('{"levers":["a"]}')).toThrow(/idea/);
  expect(() => parseBet('{"idea":"x","levers":["Rule Flip"]}')).toThrow(/levers/);
});

test('a film that could be swapped for a recent one does not go out', () => {
  const bet = { idea: 'x', levers: ['cat', 'twist-end'], fresh: 'the cat loses', views24h: 3000 };
  const old = (...levers: string[]) => ({ idea: 'old', levers });
  expect(interchangeable(bet, [old('cat'), old('marbles')])).toBeNull();
  expect(interchangeable(bet, [old('twist-end', 'cat')])).toMatch(/same ingredients.*"old"/);
  expect(interchangeable({ ...bet, fresh: undefined }, [])).toMatch(/fresh/);
  expect(interchangeable({ ...bet, views24h: undefined }, [])).toMatch(/views24h/);
});

test('a scheduled film is born when it goes public, not when it was uploaded', () => {
  const upload = '2026-12-29T10:01:55Z';
  expect(born(upload, '2026-12-31T17:00:00Z')).toBe('2026-12-31T17:00:00Z');
  // YouTube moves its own date once the film is out; an old plan never makes a film older.
  expect(born('2026-12-31T17:00:04Z', '2026-12-31T17:00:00Z')).toBe('2026-12-31T17:00:04Z');
  expect(born(upload, undefined)).toBe(upload);
});
