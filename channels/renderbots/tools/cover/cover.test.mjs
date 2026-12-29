import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { check } from './make.mjs';

const good = { from: 'clean:snow:12.7', crop: [60, 60, 960], words: ['IT CAME', 'BACK'] };

test('a cover has two short lines inside of what the grid shows', () => {
  expect(check(good)).toEqual([]);
  expect(check({ ...good, words: ['EVERY FIREWORK IS', 'BIGGER'] })).toHaveLength(1);
  expect(check({ ...good, words: ['A B C', 'D E F'] })).toHaveLength(1);
  expect(check({ ...good, y: 120 })).toHaveLength(1);
  expect(check({ ...good, crop: [200, 0, 960] })).toHaveLength(1);
  expect(check({ ...good, from: 'https://example.com/a.jpg' })).toHaveLength(1);
});

test('every cover in the channel keeps the rules', () => {
  for (const folder of readdirSync('episodes')) {
    const file = join('episodes', folder, 'work', 'cover.json');
    if (existsSync(file)) expect(check(JSON.parse(readFileSync(file, 'utf8'))), folder).toEqual([]);
  }
});
