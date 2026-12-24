import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { place } from './motion';

describe('place', () => {
  it('is on stage only during when, and stays until the last frame', () => {
    const item = { at: 'left', enter: 'pop', when: [0.5, 1] as [number, number] };
    expect(place(item, 10, 100)).toBeNull();
    expect(place(item, 80, 100)?.x).toBe(330);
    expect(place(item, 100, 100)).not.toBeNull();
    expect(place({ at: 'left', when: [0, 0.5] }, 50, 100)).toBeNull();
  });

  it('travels to goTo whatever the length of the shot', () => {
    const item = { at: 'left', goTo: 'right', goWhen: [0.2, 0.8] as [number, number] };
    for (const length of [40, 200]) {
      expect(place(item, 0, length)?.x).toBe(330);
      expect(place(item, length * 0.9, length)?.x).toBe(750);
    }
  });

  it('lands exactly on the spot after a drop', () => {
    expect(place({ at: 'center', enter: 'drop' }, 60, 100)?.y).toBe(1480);
  });
});

it('drawings take their colours from theme.ts only', () => {
  const files = readdirSync(import.meta.dirname).filter(
    (name) => /\.tsx?$/.test(name) && name !== 'theme.ts' && !name.includes('.test.'),
  );
  expect(files.length).toBeGreaterThan(5);
  for (const name of files) {
    const source = readFileSync(`${import.meta.dirname}/${name}`, 'utf8');
    expect(source.match(/#[0-9a-f]{3,8}\b|rgba?\(/gi) ?? [], name).toEqual([]);
  }
});
