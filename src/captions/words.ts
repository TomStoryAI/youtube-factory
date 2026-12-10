import type { Word } from './group';

export interface RawToken {
  text: string;
  offsets: { from: number; to: number };
}

const SPECIAL_TOKEN = /^\[_/;

const CORRECTIONS: [RegExp, string][] = [
  [/\bBezeps\b/gi, 'Bizeps'],
  [/\blegday\b/gi, 'Leg Day'],
  [/\bskipt\b/gi, 'skippt'],
  [/\bpumpt\b/gi, 'pump'],
];

function clean(text: string): string {
  let corrected = text.trim().replace(/^["„“]+|["“”]+$/g, '');
  for (const [pattern, replacement] of CORRECTIONS) {
    corrected = corrected.replace(pattern, replacement);
  }
  return corrected;
}

/**
 * Whisper emits subword tokens with leading spaces. Merge them into whole
 * words, strip quote marks, and correct the German words it mishears.
 */
export function tokensToWords(tokens: RawToken[]): Word[] {
  const words: Word[] = [];

  for (const token of tokens) {
    if (SPECIAL_TOKEN.test(token.text)) continue;

    if (/^\s/.test(token.text) || words.length === 0) {
      words.push({
        text: token.text.trim(),
        startMs: token.offsets.from,
        endMs: token.offsets.to,
      });
    } else {
      const word = words[words.length - 1];
      word.text += token.text;
      word.endMs = token.offsets.to;
    }
  }

  return words
    .map((word) => ({ ...word, text: clean(word.text) }))
    .filter((word) => word.text.length > 0 && word.endMs > word.startMs);
}
