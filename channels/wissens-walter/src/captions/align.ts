import type { Word } from './group';

export interface ScriptWord {
  text: string;
  key: string;
}

/** Lowercase comparison key: letters, digits, and German umlauts only. */
export function normalizeWord(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9äöüß]/g, '');
}

/** Splits a spoken script into display words with comparison keys. */
export function splitScript(text: string): ScriptWord[] {
  return text
    .split(/\s+/)
    .map((token) => token.replace(/^[„“"'»«]+|[„“"'»«]+$/g, '').trim())
    .filter((token) => token.length > 0)
    .map((token) => ({ text: token, key: normalizeWord(token) }))
    .filter((word) => word.key.length > 0);
}

function range(from: number, to: number): number[] {
  if (from > to) return [];
  return Array.from({ length: to - from + 1 }, (_, index) => from + index);
}

/** Longest common subsequence of comparison keys, in order. */
function lcsMatches(a: string[], b: string[]): { si: number; hi: number }[] {
  const n = a.length;
  const m = b.length;
  const table = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));

  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      table[i][j] =
        a[i] === b[j]
          ? table[i + 1][j + 1] + 1
          : Math.max(table[i + 1][j], table[i][j + 1]);
    }
  }

  const matches: { si: number; hi: number }[] = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) {
      matches.push({ si: i, hi: j });
      i += 1;
      j += 1;
    } else if (table[i + 1][j] >= table[i][j + 1]) {
      i += 1;
    } else {
      j += 1;
    }
  }
  return matches;
}

function distribute(
  indexes: number[],
  startMs: number,
  endMs: number,
  script: ScriptWord[],
  out: (Word | undefined)[],
): void {
  const count = indexes.length;
  if (count === 0) return;

  let start = startMs;
  let span = endMs - startMs;
  if (!(span > 0)) {
    start = startMs;
    span = count;
  }

  for (let k = 0; k < count; k++) {
    const wordStart = Math.round(start + (span * k) / count);
    const wordEnd = Math.round(start + (span * (k + 1)) / count);
    out[indexes[k]] = {
      text: script[indexes[k]].text,
      startMs: wordStart,
      endMs: Math.max(wordEnd, wordStart + 1),
    };
  }
}

/**
 * Aligns the known script words to Whisper's word timings. Exact matches keep
 * the heard timing and the script text; equal-length unmatched runs pair by
 * position so a misheard word ("Bezeps") takes the script's spelling
 * ("Bizeps"); extra heard words are dropped and missing script words are
 * interpolated. It never invents a word that is not in the script.
 */
export function alignWords(
  script: ScriptWord[],
  heard: Word[],
  durationMs: number,
): Word[] {
  if (script.length === 0) return [];

  const out: (Word | undefined)[] = new Array(script.length);
  const matches = lcsMatches(
    script.map((word) => word.key),
    heard.map((word) => normalizeWord(word.text)),
  );

  const fill = (
    scriptIndexes: number[],
    heardIndexes: number[],
    fallbackStart: number,
    fallbackEnd: number,
  ) => {
    if (scriptIndexes.length === 0) return;
    const heardRun = heardIndexes.map((index) => heard[index]);

    if (heardRun.length === scriptIndexes.length) {
      for (let k = 0; k < scriptIndexes.length; k++) {
        out[scriptIndexes[k]] = {
          text: script[scriptIndexes[k]].text,
          startMs: heardRun[k].startMs,
          endMs: heardRun[k].endMs,
        };
      }
      return;
    }

    if (heardRun.length > 0) {
      distribute(
        scriptIndexes,
        heardRun[0].startMs,
        heardRun[heardRun.length - 1].endMs,
        script,
        out,
      );
      return;
    }

    distribute(scriptIndexes, fallbackStart, fallbackEnd, script, out);
  };

  if (matches.length === 0) {
    distribute(range(0, script.length - 1), 0, durationMs, script, out);
  } else {
    let previousScript = -1;
    let previousHeard = -1;
    let previousEnd = 0;

    for (const match of matches) {
      fill(
        range(previousScript + 1, match.si - 1),
        range(previousHeard + 1, match.hi - 1),
        previousEnd,
        heard[match.hi].startMs,
      );

      out[match.si] = {
        text: script[match.si].text,
        startMs: heard[match.hi].startMs,
        endMs: heard[match.hi].endMs,
      };

      previousScript = match.si;
      previousHeard = match.hi;
      previousEnd = heard[match.hi].endMs;
    }

    fill(
      range(previousScript + 1, script.length - 1),
      range(previousHeard + 1, heard.length - 1),
      previousEnd,
      durationMs,
    );
  }

  return out.map((word, index) => {
    if (!word) throw new Error(`alignment left script word ${index} without timing`);
    return word;
  });
}
