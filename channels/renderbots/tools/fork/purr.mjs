/**
 * The purr of a real cat: "Whiskers", recorded by Adam Cuerden, edited by X!, public domain.
 * https://commons.wikimedia.org/wiki/File:Whiskers%27_purr_edit.ogg → .cache/sounds/whiskers-purr.ogg (stays on this computer)
 */
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { RATE } from '../race/sound.mjs';

const FILE = join('.cache', 'sounds', 'whiskers-purr.ogg');
/** Two strong breaths, out and in. Both ends lie where she breathes in softly, so they can follow each other. */
const [FROM, TO] = [5.66, 9.44];
const JOIN = 0.08;

/** Between 0 and 1 while the breath goes: the quiet parts come half way up, nothing else is changed. */
export function level(x, loud = 0.16) {
  const out = new Float32Array(x.length);
  let env = 0;
  const [up, down] = [0.02, 0.18].map((s) => 1 - Math.exp(-1 / (s * RATE)));
  // Two passes over the beginning, so that the first breath does not jump.
  for (let i = -Math.min(x.length, RATE); i < x.length; i++) {
    const v = x[Math.abs(i)] ** 2;
    env += (v - env) * (v > env ? up : down);
    if (i >= 0) out[i] = x[i] * Math.min(12, Math.sqrt(loud / Math.sqrt(env + 1e-9))) * 0.62;
  }
  return out;
}

export function realPurr() {
  if (!existsSync(FILE))
    throw new Error(`${FILE} is missing, the address is in tools/fork/purr.mjs`);
  const { status, stdout, stderr } = spawnSync(
    'ffmpeg',
    [
      '-v',
      'error',
      '-ss',
      String(FROM),
      '-i',
      FILE,
      '-ac',
      '1',
      '-ar',
      String(RATE),
      '-f',
      'f32le',
      '-',
    ],
    { maxBuffer: 1 << 26 },
  );
  if (status !== 0) throw new Error(String(stderr));
  const x = level(
    new Float32Array(stdout.buffer.slice(stdout.byteOffset, stdout.byteOffset + stdout.length)),
  );
  const [long, join] = [Math.round((TO - FROM) * RATE), Math.round(JOIN * RATE)];
  const out = new Float32Array(long * 2);
  for (let n = 0; n < out.length; n++) {
    const at = n % long;
    const k = n >= long && at < join ? at / join : 1;
    out[n] =
      x[at] * Math.sqrt(k) + (k < 1 ? x[Math.min(x.length - 1, long + at)] * Math.sqrt(1 - k) : 0);
  }
  return out;
}
