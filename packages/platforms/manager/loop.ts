/** The feedback loop: every film is a bet, the numbers settle it, and the result becomes the next order. */
import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { median } from './plan';

const HOUR = 3_600_000;
/** A film is judged after a day; before that YouTube is still trying it out. */
export const JUDGE_AFTER_HOURS = 24;
/** Fewer films prove nothing about an ingredient. */
export const PROOF = 3;

/** `work/bet.json` of an episode, written before the film is built. */
export interface Bet {
  /** Why people will watch it to the end. */
  idea: string;
  /** The ingredients being tested, for example "cat" or "rule-flip". */
  levers: string[];
  /** What this film has that none of ours had before, in one sentence. Missing for older films. */
  fresh?: string;
  /** Views after 24 hours that count as won. Missing for films from before the loop. */
  views24h?: number;
}

export interface Snapshot {
  t: string;
  id: string;
  channel: string;
  published: string;
  title: string;
  views: number;
}

export interface Film {
  id: string;
  title: string;
  channel: string;
  published: string;
  views: number;
  /** Share that did not swipe away and share of the film watched, in percent. */
  stayed: number | null;
  watched: number | null;
  bet: Bet | null;
}

export type FilmVerdict = 'too early' | 'double down' | 'normal' | 'drop';
export interface Scored extends Film {
  hours: number;
  after3h: number | null;
  /** Views after a day; for older films without a curve the counter of today. */
  score: number | null;
  verdict: FilmVerdict;
  bettor: 'won' | 'lost' | 'open' | 'none';
}

/** When a film met its first viewer: a scheduled one lies on YouTube for hours or days before that. */
export function born(published: string, publishAt: string | undefined): string {
  return publishAt && Date.parse(publishAt) > Date.parse(published) ? publishAt : published;
}

export function parseBet(text: string): Bet {
  const raw = JSON.parse(text) as Partial<Bet>;
  if (typeof raw.idea !== 'string' || !raw.idea.trim()) throw new Error('bet.json needs an idea');
  if (
    !Array.isArray(raw.levers) ||
    !raw.levers.length ||
    raw.levers.some((l) => !/^[a-z0-9-]+$/.test(l))
  )
    throw new Error('bet.json needs levers in small letters, like "rule-flip"');
  if (raw.views24h !== undefined && !(raw.views24h > 0))
    throw new Error('views24h must be positive');
  if (raw.fresh !== undefined && (typeof raw.fresh !== 'string' || !raw.fresh.trim()))
    throw new Error('fresh must be a sentence');
  return {
    idea: raw.idea,
    levers: raw.levers,
    ...(raw.fresh ? { fresh: raw.fresh } : {}),
    views24h: raw.views24h,
  };
}

/** Films that could be swapped for one another cost the monetisation of the whole channel. Says why a film must not go out. */
export function interchangeable(bet: Bet, latest: Bet[]): string | null {
  if (!bet.views24h) return 'bet.json needs views24h: what counts as won?';
  if (!bet.fresh) return 'bet.json needs "fresh": what does this film have that none of ours had?';
  const mix = (b: Bet) => [...new Set(b.levers)].sort().join(', ');
  const twin = latest.find((b) => mix(b) === mix(bet));
  return twin ? `same ingredients (${mix(bet)}) as "${twin.idea}"` : null;
}

export function readSnapshots(file: string): Snapshot[] {
  if (!existsSync(file)) return [];
  return readFileSync(file, 'utf8')
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line) as Snapshot);
}

/** Adds only films whose counter moved, so the file stays small. */
export function record(file: string, films: Array<Omit<Snapshot, 't'>>, now: Date): number {
  const last = new Map(readSnapshots(file).map((s) => [s.id, s.views]));
  const moved = films.filter((f) => last.get(f.id) !== f.views);
  if (moved.length) {
    mkdirSync(dirname(file), { recursive: true });
    appendFileSync(
      file,
      moved.map((f) => `${JSON.stringify({ t: now.toISOString(), ...f })}\n`).join(''),
    );
  }
  return moved.length;
}

/** Views at an age, on a straight line between two readings; null when there is no reading on both sides. */
export function viewsAt(curve: Snapshot[], published: string, hours: number): number | null {
  const born = Date.parse(published);
  const at = born + hours * HOUR;
  const points = [
    { t: born, v: 0 },
    ...curve.map((s) => ({ t: Date.parse(s.t), v: s.views })),
  ].sort((a, b) => a.t - b.t);
  const after = points.findIndex((p) => p.t >= at);
  if (after < 1) return null;
  const a = points[after - 1] as { t: number; v: number };
  const b = points[after] as { t: number; v: number };
  // Birth to a first reading days later is no curve.
  if (b.t - a.t > Math.max(2, hours / 2) * HOUR) return null;
  return Math.round(a.v + ((b.v - a.v) * (at - a.t)) / (b.t - a.t));
}

export function score(films: Film[], snapshots: Snapshot[], now: number): Scored[] {
  const curves = new Map<string, Snapshot[]>();
  for (const s of snapshots) curves.set(s.id, [...(curves.get(s.id) ?? []), s]);
  const rows = films.map((film) => {
    const curve = curves.get(film.id) ?? [];
    const hours = (now - Date.parse(film.published)) / HOUR;
    const done = hours >= JUDGE_AFTER_HOURS;
    return {
      ...film,
      hours,
      after3h: viewsAt(curve, film.published, 3),
      score: done ? (viewsAt(curve, film.published, JUDGE_AFTER_HOURS) ?? film.views) : null,
    };
  });
  return rows.map((row) => {
    const others = rows
      .filter((r) => r.id !== row.id && r.score !== null)
      .map((r) => r.score as number);
    const usual = median(others);
    const goal = row.bet?.views24h;
    let verdict: FilmVerdict = 'too early';
    if (row.score !== null)
      verdict =
        others.length < PROOF
          ? 'normal'
          : row.score >= usual * 2
            ? 'double down'
            : row.score <= usual / 2
              ? 'drop'
              : 'normal';
    const bettor = !goal
      ? 'none'
      : row.score === null
        ? 'open'
        : row.score >= goal
          ? 'won'
          : 'lost';
    return { ...row, verdict, bettor };
  });
}

export interface Lever {
  name: string;
  films: number;
  median: number;
  /** Median of the films with it, divided by the median of the films without it. */
  factor: number | null;
  verdict: 'works' | 'hurts' | 'no effect' | 'not proven';
}

export function levers(rows: Scored[]): Lever[] {
  const judged = rows.filter((r) => r.score !== null && r.bet);
  const names = [...new Set(judged.flatMap((r) => r.bet?.levers ?? []))];
  return names
    .map((name): Lever => {
      const has = (r: Scored) => r.bet?.levers.includes(name) ?? false;
      const inside = judged.filter(has).map((r) => r.score as number);
      const outside = judged.filter((r) => !has(r)).map((r) => r.score as number);
      const factor = median(outside) > 0 ? median(inside) / median(outside) : null;
      const proven = inside.length >= PROOF && outside.length >= PROOF && factor !== null;
      const verdict = !proven
        ? 'not proven'
        : factor >= 1.5
          ? 'works'
          : factor <= 0.67
            ? 'hurts'
            : 'no effect';
      return { name, films: inside.length, median: median(inside), factor, verdict };
    })
    .sort((a, b) => (b.factor ?? 0) - (a.factor ?? 0));
}

/** What the manager does next. */
export function orders(rows: Scored[], found: Lever[]): string[] {
  const out: string[] = [];
  for (const r of rows.filter((x) => x.verdict === 'double down'))
    out.push(
      `DOUBLE DOWN: a relative of "${r.title}" (keep ${r.bet?.levers.join(', ') ?? 'its idea'}, change one thing)`,
    );
  for (const l of found.filter((x) => x.verdict === 'works')) out.push(`USE MORE: ${l.name}`);
  for (const l of found.filter((x) => x.verdict === 'hurts')) out.push(`STOP USING: ${l.name}`);
  for (const r of rows.filter((x) => x.bettor === 'lost'))
    out.push(`LOST BET: "${r.title}": write down why, before the next film`);
  const blind = rows.filter((x) => !x.bet);
  if (blind.length)
    out.push(`NO BET WRITTEN for ${blind.length} films, they teach nothing about ingredients`);
  if (!out.length)
    out.push('Nothing is settled yet: keep the next film different in ONE ingredient');
  return out;
}
