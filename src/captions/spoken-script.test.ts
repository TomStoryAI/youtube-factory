import { describe, expect, it } from 'vitest';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { cleanSpokenScript, readSpokenScript } from './spoken-script';

it('drops headings, HTML comments, and blank lines', () => {
  const text = `# Titel — Sprechtext

<!--
One line per spoken sentence.
This is production metadata, not narration.
-->

Gott sprach zu Noah.
Und Noah pumpte.
`;
  expect(cleanSpokenScript(text)).toBe('Gott sprach zu Noah.\nUnd Noah pumpte.');
});

it('reads and cleans a spoken-script file', () => {
  const dir = mkdtempSync(join(tmpdir(), 'spoken-'));
  try {
    const file = join(dir, 'script.md');
    writeFileSync(file, '# Titel\n\n<!-- note -->\nNur diese Zeile.\n');
    expect(readSpokenScript(file)).toBe('Nur diese Zeile.');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
