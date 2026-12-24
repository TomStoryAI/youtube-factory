import { execFile } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { promisify } from 'node:util';
import { loadPipelineConfig } from '@youtube-factory/pipeline/config';
import { remotionCli } from '@youtube-factory/pipeline/episodes/build';
import { episodePaths, stagedPath } from '@youtube-factory/pipeline/episodes/paths';
import { loadPlan } from '@youtube-factory/pipeline/episodes/plan';
import { renderEpisodeContactHtml } from '../contact/episode-sheet';
import { previewManifestFor } from '../contact/preview';

const execFileAsync = promisify(execFile);

const args = process.argv.slice(2);
const id = args.find((arg) => !arg.startsWith('--'));
const noRender = args.includes('--no-render');

if (!id) {
  console.error('usage: npm run episode:contact -- <id> [--no-render]');
  process.exit(1);
}

async function main(episodeId: string) {
  const config = await loadPipelineConfig();
  const cli = remotionCli(process.cwd());
  const plan = loadPlan(episodeId, '.', config);
  const paths = episodePaths(episodeId, plan.slug);
  const choice = previewManifestFor(plan, paths, config);
  const manifest = choice.manifest;

  mkdirSync(dirname(paths.previewManifest), { recursive: true });
  writeFileSync(paths.previewManifest, `${JSON.stringify(manifest, null, 2)}\n`);

  const captureCount = plan.shots.filter((shot) => shot.source === 'capture').length;
  for (const shot of plan.shots) {
    if (shot.source !== 'capture') continue;
    const source = `${paths.pickedShots}/${shot.id}.png`;
    if (!existsSync(source)) continue;
    const dest = stagedPath(`public/${paths.pickedShots}/${shot.id}.png`);
    mkdirSync(dirname(dest), { recursive: true });
    copyFileSync(source, dest);
  }

  if (choice.withCaptions) {
    const dest = stagedPath(`public/${paths.captions}`);
    mkdirSync(dirname(dest), { recursive: true });
    copyFileSync(paths.captions, dest);
  }

  // One small render serves every card: the clips loop their part of it and the
  // stills are cut from it. Three workers at most, so other work keeps running.
  const preview = `${paths.stillsDir}/preview.mp4`;
  mkdirSync(paths.stillsDir, { recursive: true });
  if (!noRender) {
    await execFileAsync(
      process.execPath,
      [
        cli,
        'render',
        config.format.renderEntry,
        config.format.compositionId,
        preview,
        `--props=${paths.previewManifest}`,
        '--scale=0.5',
        '--concurrency=3',
        '--muted',
      ],
      { maxBuffer: 64 * 1024 * 1024 },
    );
  }

  const stills: Record<string, string> = {};
  const ranges: Record<string, [number, number]> = {};
  for (const shot of plan.shots) {
    if (shot.source !== 'scene') continue;
    const timed = manifest.shots.find((candidate) => candidate.id === shot.id);
    if (!timed) throw new Error(`shot ${shot.id} missing from preview manifest`);
    stills[shot.id] = `stills/${shot.id}.png`;
    ranges[shot.id] = [timed.start, timed.end];
    if (noRender) continue;
    const at = timed.start + 0.8 * (timed.end - timed.start);
    await execFileAsync('ffmpeg', [
      '-hide_banner',
      '-loglevel',
      'error',
      '-y',
      '-ss',
      at.toFixed(3),
      '-i',
      preview,
      '-frames:v',
      '1',
      `${paths.stillsDir}/${shot.id}.png`,
    ]);
  }

  mkdirSync(dirname(paths.contact), { recursive: true });
  const clips = existsSync(preview) ? { src: 'stills/preview.mp4', ranges } : undefined;
  writeFileSync(paths.contact, renderEpisodeContactHtml(plan, stills, clips));
  console.log(
    `wrote ${paths.contact} (${plan.shots.length} shots, ${captureCount} captures, ${
      choice.withCaptions ? 'captions on' : 'no captions'
    }, ${clips ? 'animated' : 'stills only'})`,
  );
}

main(id).catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
