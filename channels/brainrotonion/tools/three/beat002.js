// Clock of film 002 for pictures and sound: calm, then faster and faster, then 190 beats a minute, then calm again.
export const SECONDS = 30;
/** The tempo starts to run. */
export const RUN = 16;
/** The honse is there, the techno drops. */
export const DROP = 32;
/** Everything goes up once more. */
export const HARDER = 56;
/** The earth is eaten, the techno is cut off. */
export const CUT = 72;
/** The last beat is the first one again. */
export const END = 78;
const SLOW = 60 / 120;
const FAST = 60 / 190;
const rise = Math.log(SLOW / FAST) / (1 / FAST - 1 / SLOW);
const runs = (beat) =>
  (rise *
    (DROP - RUN) *
    (Math.log(1 / SLOW + ((1 / FAST - 1 / SLOW) * beat) / (DROP - RUN)) - Math.log(1 / SLOW))) /
  Math.log(SLOW / FAST);
const AT = { run: RUN * SLOW, drop: RUN * SLOW + runs(DROP - RUN) };
AT.cut = AT.drop + (CUT - DROP) * FAST;
const LAST = (SECONDS - AT.cut) / (END - CUT);

/** Time in seconds of a beat. */
export function timeOf(b) {
  if (b <= RUN) return b * SLOW;
  if (b <= DROP) return AT.run + runs(b - RUN);
  if (b <= CUT) return AT.drop + (b - DROP) * FAST;
  return AT.cut + (b - CUT) * LAST;
}

/** Beat at a time in seconds, with parts of a beat. */
export function beatOf(t) {
  if (t <= AT.run) return t / SLOW;
  if (t <= AT.drop) {
    const per = (1 / FAST - 1 / SLOW) / (DROP - RUN);
    return RUN + (Math.exp((t - AT.run) * per) - 1) / (SLOW * per);
  }
  if (t <= AT.cut) return DROP + (t - AT.drop) / FAST;
  return CUT + (t - AT.cut) / LAST;
}
