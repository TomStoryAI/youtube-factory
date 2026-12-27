/**
 * Lays the voice over the score of a film. The channel's format has no separate voice track, so both become one file.
 *
 *   node tools/audio/voice.mjs 006 jamie build/006-jamie.wav     the same film with another recording
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/** Whispered phrases come out of the recording much quieter; every phrase gets the same loudness. */
const LEVEL = -19;
function gain(file, [from, to]) {
  const { stderr } = spawnSync(
    'ffmpeg',
    [
      '-hide_banner',
      '-ss',
      `${from}`,
      '-to',
      `${to}`,
      '-i',
      file,
      '-af',
      'volumedetect',
      '-f',
      'null',
      '-',
    ],
    { encoding: 'utf8' },
  );
  const mean = Number(/mean_volume: (-?[\d.]+)/.exec(stderr)?.[1]);
  if (!Number.isFinite(mean)) throw new Error(`${file}: nothing to hear from ${from} to ${to}`);
  return Math.min(12, LEVEL - mean).toFixed(1);
}

export async function addVoice({ id, score, out, take, folder }) {
  const { PHRASES, TAKES, VOICE, seconds } = await import(`./voice-${id}.mjs`);
  const name = take ?? VOICE;
  const cuts = TAKES[name];
  if (cuts?.length !== PHRASES.length) throw new Error(`take ${name}: a phrase is missing`);
  PHRASES.forEach(([at, words], i) => {
    const end = at + cuts[i][1] - cuts[i][0];
    if (end > (PHRASES[i + 1]?.[0] ?? seconds) + 0.02)
      throw new Error(`take ${name}: "${words}" runs into the next phrase`);
  });
  const file = `${folder}/work/audio/vo/take-${name}.mp3`;
  if (!existsSync(file)) throw new Error(`missing recording ${file}`);
  const parts = cuts.map(([from, to], i) => {
    const ms = Math.round(PHRASES[i][0] * 1000);
    return `[v${i}]atrim=${from}:${to},asetpts=PTS-STARTPTS,volume=${gain(file, [from, to])}dB,afade=t=in:d=0.02,afade=t=out:st=${(to - from - 0.04).toFixed(3)}:d=0.04,adelay=${ms}[p${i}]`;
  });
  const graph = [
    `[1:a]aresample=48000,asplit=${cuts.length}${cuts.map((_, i) => `[v${i}]`).join('')}`,
    ...parts,
    `${cuts.map((_, i) => `[p${i}]`).join('')}amix=inputs=${cuts.length}:normalize=0,highpass=f=85,acompressor=threshold=0.09:ratio=3:attack=8:release=160:makeup=1.3,alimiter=limit=0.8:level=0,apad=whole_dur=${seconds},atrim=0:${seconds},asplit=2[voice][key]`,
    '[0:a]volume=0.34[bed]',
    '[bed][key]sidechaincompress=threshold=0.03:ratio=5:attack=15:release=320[low]',
    '[low][voice]amix=inputs=2:normalize=0,alimiter=limit=0.89:level=0[out]',
  ].join(';');
  execFileSync('ffmpeg', [
    ...['-loglevel', 'error', '-y', '-i', score, '-i', file],
    ...['-filter_complex', graph, '-map', '[out]', '-ar', '48000', '-c:a', 'pcm_s16le', out],
  ]);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [id, take, out] = process.argv.slice(2);
  const name = readdirSync('episodes').find((d) => d.startsWith(`${id}-`));
  const folder = `episodes/${name}`;
  await addVoice({ id, take, out, folder, score: `build/${id}-score.wav` });
}
