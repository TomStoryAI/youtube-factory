/** Voice and music for the loop. Everything runs three rounds and the middle one is kept, so the seam sounds like any other moment. */
import { spawnSync } from 'node:child_process';
import { TOTAL, VOICE_CUT, VOICE_TAIL } from './cut';
const ff = (args: string[]) => {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-y', ...args], { encoding: 'utf8' });
  if (r.status) throw new Error(r.stderr.slice(-800));
  return r.stderr;
};
const dir = 'build/review';
ff(['-i', `${dir}/voice.mp3`, '-filter_complex',
  `aresample=48000,aformat=channel_layouts=stereo,asplit=2[a][b];[a]atrim=start=${VOICE_CUT},asetpts=PTS-STARTPTS,apad,atrim=0:${VOICE_TAIL},asetpts=PTS-STARTPTS[x];[b]atrim=0:${VOICE_CUT},asetpts=PTS-STARTPTS[y];[x][y]concat=n=2:v=0:a=1,atrim=0:${TOTAL}`,
  '-c:a', 'pcm_s16le', `${dir}/voice-loop.wav`]);
const mix = (gain: number, out: string) => ff(['-stream_loop', '2', '-i', `${dir}/voice-loop.wav`, '-stream_loop', '2', '-i', `${dir}/public/music.wav`, '-filter_complex',
  `[0:a]asplit=2[v][k];[1:a]volume=-16dB[m];[m][k]sidechaincompress=threshold=0.04:ratio=4:attack=30:release=450[d];[v][d]amix=inputs=2:normalize=0,volume=${gain}dB,alimiter=limit=0.7:level=0,atrim=${TOTAL}:${2 * TOTAL},asetpts=PTS-STARTPTS`,
  '-c:a', 'pcm_s16le', out]);
const loudness = (file: string) => {
  const log = ff(['-i', file, '-af', 'ebur128=peak=true', '-f', 'null', '-']);
  return { i: Number([...log.matchAll(/I:\s+(-?[\d.]+) LUFS/g)].at(-1)?.[1]), peak: Number([...log.matchAll(/Peak:\s+(-?[\d.]+)/g)].at(-1)?.[1]) };
};
mix(0, `${dir}/sound.wav`);
let gain = -14 - loudness(`${dir}/sound.wav`).i;
mix(gain, `${dir}/sound.wav`);
gain += -14 - loudness(`${dir}/sound.wav`).i; // the limiter takes a little away
mix(gain, `${dir}/sound.wav`);
console.log(loudness(`${dir}/sound.wav`), 'voice', loudness(`${dir}/voice-loop.wav`), 'music', loudness(`${dir}/public/music.wav`));
