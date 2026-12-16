import { afterEach, describe, expect, it } from 'vitest';
import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildContactSheet, pickShot } from './build';

let dir: string;

afterEach(() => {
  if (dir) rmSync(dir, { recursive: true, force: true });
});

function makeRaw(): string {
  dir = mkdtempSync(join(tmpdir(), 'contact-'));
  const raw = join(dir, 'raw');
  mkdirSync(raw);
  for (const name of ['01a.png', '01b.png', '02a.png']) {
    writeFileSync(join(raw, name), '');
  }
  return raw;
}

describe('buildContactSheet', () => {
  it('groups options by shot in order', () => {
    const raw = makeRaw();
    const out = join(dir, 'contact.html');
    const groups = buildContactSheet(raw, out);

    expect(groups.map((g) => [g.shot, g.options.length])).toEqual([
      ['01', 2],
      ['02', 1],
    ]);
    expect(groups[0].options.map((o) => o.label)).toEqual(['01A', '01B']);
    expect(readFileSync(out, 'utf8')).toContain('01B');
  });

  it('shows the beat and spoken text for every planned shot, even before images exist', () => {
    const raw = makeRaw();
    const out = join(dir, 'contact.html');
    buildContactSheet(raw, out, [
      { id: '01', beat: 'Der Anfang', scriptLine: 'Broses erstarrte.' },
      { id: '03', beat: 'Schon geplant', scriptLine: 'Noch kein Bild.' },
    ]);

    const html = readFileSync(out, 'utf8');
    expect(html).toContain('Der Anfang');
    expect(html).toContain('Broses erstarrte.');
    expect(html).toContain('Schon geplant');
    expect(html).toContain('Noch kein Bild.');
    expect(html).toContain('raw/03a.png');
  });
});

describe('pickShot', () => {
  it('copies the chosen option to picked/NN.png', () => {
    const raw = makeRaw();
    const picked = join(dir, 'picked');
    const dest = pickShot(raw, picked, '02a');

    expect(dest).toBe(join(picked, '02.png'));
    expect(existsSync(dest)).toBe(true);
  });

  it('throws when the choice does not exist', () => {
    const raw = makeRaw();
    const picked = join(dir, 'picked');
    expect(() => pickShot(raw, picked, '09a')).toThrow();
  });
});
