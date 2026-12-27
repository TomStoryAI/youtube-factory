import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { promisify } from 'node:util';
import { mixAudio } from '../audio/mix';
import { animationOf, loadPipelineConfig } from '../config';
import { remotionRenderArgs } from '../episodes/build';
import { episodePaths, stagedPath } from '../episodes/paths';
import { parseEpisode } from '../episodes/schema';
import { checkProbe, type ExpectedSpec, parseLoudness } from '../qa/check';
import { makePlaceholderImage } from './placeholders';
import { prepareAssets } from './prepare-assets';

const execFileAsync = promisify(execFile);

async function tone(out: string, frequency: number, seconds: number): Promise<void> {
  mkdirSync(dirname(out), { recursive: true });
  await execFileAsync('ffmpeg', [
    '-hide_banner',
    '-loglevel',
    'error',
    '-y',
    '-f',
    'lavfi',
    '-i',
    `sine=frequency=${frequency}:duration=${seconds}`,
    '-c:a',
    'libmp3lame',
    out,
  ]);
}

async function main() {
  const paths = episodePaths('dry-run', '');
  const manifestPath = paths.manifest;
  const config = await loadPipelineConfig();
  const spec: ExpectedSpec = {
    width: 1080,
    height: 1920,
    fps: animationOf(config).fps,
    codec: 'h264',
    audioCodec: 'aac',
    sampleRate: 48000,
    maxDurationSec: config.format.maxEpisodeSec,
    targetLufs: -14,
    toleranceLufs: 1,
  };
  const episode = parseEpisode(JSON.parse(readFileSync(manifestPath, 'utf8')), config);
  const duration = episode.shots[episode.shots.length - 1].end;

  for (const shot of episode.shots) {
    if (shot.image === undefined) continue;
    const source = shot.image.replace(/^public\//, '');
    await makePlaceholderImage(Number(shot.id), 1080, 1920, source);
  }

  await tone(`${paths.voDir}/vo.mp3`, 180, duration);
  await tone(`${paths.musicDir}/organ.mp3`, 110, duration);

  if (!existsSync(paths.captions)) {
    mkdirSync(dirname(paths.captions), { recursive: true });
    writeFileSync(paths.captions, '[]');
  }

  prepareAssets(episode);
  console.log('dry-run: assets prepared');

  mkdirSync(dirname(paths.outVisual), { recursive: true });
  await execFileAsync(
    process.execPath,
    remotionRenderArgs(manifestPath, paths.outVisual, {
      root: process.cwd(),
      renderEntry: config.format.renderEntry,
      compositionId: config.format.compositionId,
    }),
    { maxBuffer: 64 * 1024 * 1024 },
  );
  console.log('dry-run: visual rendered');

  const out = 'build/renders/dry-run/dry-run.mp4';
  mkdirSync(dirname(out), { recursive: true });
  await mixAudio({
    video: paths.outVisual,
    vo: episode.vo ? stagedPath(episode.vo) : undefined,
    music: episode.music ? stagedPath(episode.music.file) : undefined,
    sfx: [],
    out,
    duration,
  });
  console.log('dry-run: audio mixed');

  const { stdout } = await execFileAsync('ffprobe', [
    '-v',
    'error',
    '-print_format',
    'json',
    '-show_streams',
    '-show_format',
    out,
  ]);
  const measurement = await execFileAsync('ffmpeg', [
    '-hide_banner',
    '-i',
    out,
    '-af',
    'loudnorm=print_format=json',
    '-f',
    'null',
    '-',
  ]).catch((error: { stderr?: string }) => ({ stderr: error.stderr ?? '' }));

  const probe = {
    ...JSON.parse(stdout),
    loudness: parseLoudness(measurement.stderr ?? ''),
  };
  const result = checkProbe(probe, { ...spec, expectedDurationSec: duration });

  if (!result.ok) {
    console.error('dry-run: QA failed');
    for (const failure of result.failures) console.error(`  - ${failure}`);
    process.exit(1);
  }

  console.log(`dry-run: QA ok -> ${out}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
