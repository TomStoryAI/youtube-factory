import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { parseStay, released } from './stay.mjs';

test('the German engagement page gives stay rate, engaged views and watch time', () => {
  const page =
    'Engaged Views\n19.450\n0:24\nDurchschnittliche Wiedergabedauer\n117\u00a0%\nDurchschnittliche Wiedergabedauer in Prozent\nZuschauerinteraktionen\n67,7\u00a0%\nBis zum Ende angesehen\n32,3\u00a0%\nWeggewischt';
  expect(parseStay(page)).toEqual({ stayed: 67.7, engaged: 19450, watched: 117 });
});

test('what Studio does not know yet is null, never zero', () => {
  expect(parseStay('Die Daten sind noch nicht bereit')).toEqual({
    stayed: null,
    engaged: null,
    watched: null,
  });
});

test('only films that are public by now and still there are read', () => {
  const root = mkdtempSync(join(tmpdir(), 'stay-'));
  const film = (name, release) => {
    mkdirSync(join(root, 'episodes', name, 'work'), { recursive: true });
    writeFileSync(join(root, 'episodes', name, 'work', 'release.json'), JSON.stringify(release));
  };
  film('001-out', { videoId: 'a' });
  film('002-gone', { videoId: 'b', gone: 'deleted' });
  film('003-later', { videoId: 'c', publishAt: '2026-12-31T17:00:00Z' });
  const now = Date.parse('2026-12-29T17:00:00Z');
  expect(released(root, [], now)).toEqual([{ name: '001-out', videoId: 'a' }]);
  expect(released(root, ['003'], now)).toEqual([]);
});
