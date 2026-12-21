export interface Word {
  text: string;
  startMs: number;
  endMs: number;
}

export interface CaptionPage {
  text: string;
  startMs: number;
  endMs: number;
  tokens: Word[];
}

export interface GroupOptions {
  /** Maximum words on one caption page. Default 4. */
  maxWords?: number;
  /** Maximum duration of one page in ms. Default 1200. */
  maxDurationMs?: number;
  /** A pause longer than this starts a new page. Default 300 ms. */
  maxGapMs?: number;
}

/**
 * Groups word-level timestamps into caption pages: at most `maxWords`, at most
 * `maxDurationMs`, and never spanning a pause longer than `maxGapMs`.
 */
export function groupWords(words: Word[], opts: GroupOptions = {}): CaptionPage[] {
  const maxWords = opts.maxWords ?? 4;
  const maxDurationMs = opts.maxDurationMs ?? 1200;
  const maxGapMs = opts.maxGapMs ?? 300;

  const pages: CaptionPage[] = [];
  let current: Word[] = [];

  const flush = () => {
    if (current.length === 0) return;
    pages.push({
      text: current.map((word) => word.text).join(' '),
      startMs: current[0].startMs,
      endMs: current[current.length - 1].endMs,
      tokens: current,
    });
    current = [];
  };

  for (const word of words) {
    if (current.length > 0) {
      const previous = current[current.length - 1];
      const gap = word.startMs - previous.endMs;
      const duration = word.endMs - current[0].startMs;
      if (current.length >= maxWords || gap > maxGapMs || duration > maxDurationMs) {
        flush();
      }
    }
    current.push(word);
  }

  flush();
  return pages;
}
