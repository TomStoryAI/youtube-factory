import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

/** Average brightness change (0 to 255) below which two pictures count as the same one. */
const STILL = 0.012;
/** The encoder leaves traces in repeated pictures, so a picture is new only with this share of the usual change. */
const NEW = 0.15;
const WINDOW = 30;
/** Share of the moving half seconds that may be stepped, e.g. a counter in a calm picture. */
const MAX_STEPPED = 0.1;

export interface MotionReport {
  /** Half seconds in which something moves. */
  moving: number;
  /** Half seconds in which new pictures come only at every 2nd, 3rd ... frame. */
  stepped: number[];
}

/** Every n-th picture is new and all others repeat: returns n, or 1 for smooth or irregular motion. */
export function stepOf(changed: boolean[]): number {
  const total = changed.filter(Boolean).length;
  if (total === 0) return 1;
  for (const step of [2, 3, 4, 5]) {
    for (let phase = 0; phase < step; phase++) {
      const slots = changed.filter((_, i) => i % step === phase);
      const hits = slots.filter(Boolean).length;
      if (hits === total && hits >= slots.length * 0.8) return step;
    }
  }
  return 1;
}

/** `changes[i]` is the difference between the pictures i and i + 1. */
export function reportMotion(changes: number[]): MotionReport {
  const report: MotionReport = { moving: 0, stepped: [] };
  for (let at = 0; at + WINDOW <= changes.length; at += WINDOW) {
    const part = changes.slice(at, at + WINDOW);
    // Of 30 pictures at least 6 are new at 12 poses per second; the biggest one may be a cut.
    const usual = [...part].sort((a, b) => b - a)[4];
    const changed = part.map((value) => value > Math.max(STILL, usual * NEW));
    if (!changed.some(Boolean)) continue;
    report.moving++;
    if (stepOf(changed) > 1) report.stepped.push(at);
  }
  return report;
}

export function parseChanges(output: string): number[] {
  return [...output.matchAll(/lavfi\.signalstats\.YAVG=([\d.e+-]+)/g)].map((match) =>
    Number(match[1]),
  );
}

/**
 * A file can say 60 fps and still show every picture twice. This looks at the pictures
 * themselves and names the places where they do not change with every frame.
 */
export async function checkMotion(
  file: string,
  fps: number,
): Promise<{ ok: boolean; failures: string[] }> {
  const { stdout } = await execFileAsync(
    'ffmpeg',
    [
      ...['-hide_banner', '-loglevel', 'error', '-i', file, '-an', '-vf'],
      'scale=360:-2:flags=area,format=gray,tblend=all_mode=difference,signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=-',
      ...['-f', 'null', '-'],
    ],
    { maxBuffer: 64 * 1024 * 1024 },
  );
  const changes = parseChanges(stdout);
  if (changes.length < WINDOW) return { ok: true, failures: [] };
  const { moving, stepped } = reportMotion(changes);
  if (stepped.length <= moving * MAX_STEPPED) return { ok: true, failures: [] };
  const places = stepped.slice(0, 5).map((frame) => `${(frame / fps).toFixed(1)} s`);
  return {
    ok: false,
    failures: [
      `motion is not smooth: pictures repeat in ${stepped.length} of ${moving} moving half seconds (${places.join(', ')}${stepped.length > 5 ? ' ...' : ''})`,
    ],
  };
}
