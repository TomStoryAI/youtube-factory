/**
 * Instagram's web composer kept every file of ours below 50 MB in 1080p (14 of 14) and stored every
 * one above it in 720p only (4 of 4, 53 to 100 MB; measured on 2026-12-31). So a bigger film is
 * posted as a smaller copy.
 */
export const MAX_BYTES = 45_000_000;
const AUDIO = 192_000;

export const needsCopy = (bytes) => bytes > MAX_BYTES;

/** The video bitrate that fills nine tenths of the limit, at most 16 Mbit/s. */
export const copyBitrate = (seconds) =>
  Math.min(16_000_000, Math.floor((MAX_BYTES * 0.9 * 8) / seconds - AUDIO));

export function copyArgs(input, output, seconds) {
  const rate = copyBitrate(seconds);
  const video = `-vf scale=out_range=tv,format=yuv420p -c:v libx264 -preset medium -b:v ${rate} -maxrate ${rate} -bufsize ${rate}`;
  const rest = '-pix_fmt yuv420p -color_range tv -threads 4 -c:a copy -movflags +faststart';
  return ['-y', '-v', 'error', '-i', input, ...video.split(' '), ...rest.split(' '), output];
}

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
/** The number behind the code in a Reel link. */
export const mediaId = (code) =>
  [...code].reduce((sum, letter) => sum * 64n + BigInt(LETTERS.indexOf(letter)), 0n).toString();
