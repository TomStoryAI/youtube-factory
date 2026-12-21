import { readFileSync } from 'node:fs';

/**
 * The spoken script may carry production metadata: headings and HTML comments.
 * Only the remaining non-empty lines are read aloud and aligned to captions.
 */
export function cleanSpokenScript(text: string): string {
  return text
    .replace(/<!--[\s\S]*?-->/g, '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith('#'))
    .join('\n');
}

export function readSpokenScript(path: string): string {
  return cleanSpokenScript(readFileSync(path, 'utf8'));
}
