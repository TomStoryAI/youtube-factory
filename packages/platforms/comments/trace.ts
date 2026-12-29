import { createHash } from 'node:crypto';
import { appendFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { commentsPaths } from './paths';

const short = (text: string): string =>
  createHash('sha256').update(text).digest('hex').slice(0, 10);

/** The same comment always gets the same ID, so all its lines can be found with one search. */
export const traceId = (platform: string, id: string): string => short(`${platform}:${id}`);
export const personaVersion = (system: string): string => short(system);

export interface TraceStep {
  step: 'draft' | 'send';
  result: string;
  /** Why, in our own words. Never the comment, the reply or a name. */
  why?: string;
  persona?: string;
  ms?: number;
  costUsd?: number;
}

/** One line per step and comment. No text of viewers, no names, no tokens. */
export function trace(
  root: string,
  comment: { platform: string; id: string },
  step: TraceStep,
  now = new Date(),
): void {
  const file = commentsPaths(root).trace;
  mkdirSync(dirname(file), { recursive: true });
  const line = {
    ts: now.toISOString(),
    trace: traceId(comment.platform, comment.id),
    platform: comment.platform,
    ...step,
  };
  appendFileSync(file, `${JSON.stringify(line)}\n`);
}
