import { execFile } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { promisify } from 'node:util';
import { episodePaths, resolveEpisodeSlug } from '../episodes/paths';
import { checkProbe, parseLoudness, type ExpectedSpec } from '../qa/check';

const execFileAsync = promisify(execFile);

const spec: ExpectedSpec = {
  width: 1080,
  height: 1920,
  fps: 30,
  codec: 'h264',
  audioCodec: 'aac',
  sampleRate: 48000,
  maxDurationSec: 60,
  targetLufs: -14,
  toleranceLufs: 1,
};

async function main() {
  const episode = process.argv[2] ?? '001';

  let defaultFile: string | undefined;
  try {
    defaultFile = episodePaths(episode, resolveEpisodeSlug(episode)).final;
  } catch {
    defaultFile = undefined;
  }
  const file = process.argv[3] ?? defaultFile;

  if (!file) {
    console.error(`usage: npm run qa -- <episode> <file>`);
    process.exit(1);
  }

  let expectedDurationSec: number | undefined;
  try {
    const manifest = JSON.parse(
      readFileSync(`episodes/${episode}/episode.json`, 'utf8'),
    ) as { shots: { end: number }[] };
    expectedDurationSec = manifest.shots[manifest.shots.length - 1].end;
  } catch {
    // No manifest (e.g. an ad-hoc file): keep the 60 s cap only.
  }

  const expectedSpec = { ...spec, expectedDurationSec };

  const { stdout } = await execFileAsync('ffprobe', [
    '-v',
    'error',
    '-print_format',
    'json',
    '-show_streams',
    '-show_format',
    file,
  ]);

  const measurement = await execFileAsync('ffmpeg', [
    '-hide_banner',
    '-i',
    file,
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

  const result = checkProbe(probe, expectedSpec);
  if (result.ok) {
    console.log(`QA ok: ${file}`);
    return;
  }

  console.error(`QA failed for ${file}:`);
  for (const failure of result.failures) console.error(`  - ${failure}`);
  process.exit(1);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
