/** One hundredth of a video. `watched` is 1 when every view saw it; replays push it above 1. */
export interface RetentionPoint {
  ratio: number;
  watched: number;
  relative?: number;
}

export interface Caption {
  text: string;
  startMs: number;
  endMs: number;
}

export interface Drop {
  fromSec: number;
  toSec: number;
  /** Lost audience in percentage points of all views. */
  lost: number;
  /** Words spoken in that window; empty when there are no captions. */
  said: string;
}

const round = (value: number, digits = 1): number => Number(value.toFixed(digits));

export function saidBetween(captions: Caption[], fromSec: number, toSec: number): string {
  return captions
    .filter((c) => c.endMs / 1000 > fromSec && c.startMs / 1000 < toSec)
    .map((c) => c.text.trim())
    .join(' ');
}

/** Share of the audience still there at `sec`, in percent. */
export function watchedAt(points: RetentionPoint[], durationSec: number, sec: number): number {
  const point = points.find((p) => p.ratio * durationSec >= sec) ?? points.at(-1);
  return point ? round(point.watched * 100) : 0;
}

/**
 * How the curve compares with similar-length videos on YouTube at `sec`: 50 is the middle,
 * 30 means 70 of 100 such videos hold their audience better.
 */
export function rankAt(points: RetentionPoint[], durationSec: number, sec: number): number | null {
  const relative = points.find((p) => p.ratio * durationSec >= sec)?.relative;
  return relative === undefined ? null : Math.round(relative * 100);
}

/**
 * The windows in which most viewers left, biggest first, never overlapping.
 * The last 5 % are left out: every video loses its audience at the very end.
 */
export function biggestDrops(
  points: RetentionPoint[],
  durationSec: number,
  captions: Caption[] = [],
  { windowSec = 3, top = 3 }: { windowSec?: number; top?: number } = {},
): Drop[] {
  const usable = points.filter((point) => point.ratio <= 0.95);
  const candidates: Array<{ from: number; to: number; lost: number }> = [];
  for (let i = 0; i < usable.length; i++) {
    const from = usable[i].ratio * durationSec;
    let j = i;
    while (j + 1 < usable.length && usable[j + 1].ratio * durationSec - from <= windowSec) j++;
    if (j === i) continue;
    const lost = (usable[i].watched - usable[j].watched) * 100;
    if (lost > 0) candidates.push({ from, to: usable[j].ratio * durationSec, lost });
  }
  candidates.sort((a, b) => b.lost - a.lost);
  const picked: typeof candidates = [];
  for (const candidate of candidates) {
    if (picked.length === top) break;
    if (picked.every((p) => candidate.to <= p.from || candidate.from >= p.to)) {
      picked.push(candidate);
    }
  }
  return picked.map(({ from, to, lost }) => ({
    fromSec: round(from),
    toSec: round(to),
    lost: round(lost),
    said: saidBetween(captions, from, to),
  }));
}
