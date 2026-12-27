// One clock for pictures and sound: the music speeds up, and every scene change sits on a beat.
export const SECONDS = 30;
/** Beat on which the techno drops; from here on the tempo stays. */
export const DROP = 48;
/** Beat on which the techno is cut off and the meadow comes back. */
export const CUT = 74;
const SLOW = 0.47;
const FAST = 0.353;

/** Time in seconds of a beat. Beats get shorter up to the drop. */
export function timeOf(beat) {
  if (beat <= 0) return beat * SLOW;
  const b = Math.min(beat, DROP);
  const ramp = b * SLOW - ((SLOW - FAST) * b * b) / (2 * DROP);
  return ramp + Math.max(0, beat - DROP) * FAST;
}

/** Beat at a time in seconds, with parts of a beat. */
export function beatOf(time) {
  if (time <= 0) return time / SLOW;
  const drop = timeOf(DROP);
  if (time >= drop) return DROP + (time - drop) / FAST;
  const a = (SLOW - FAST) / (2 * DROP);
  return (SLOW - Math.sqrt(SLOW * SLOW - 4 * a * time)) / (2 * a);
}
