import { execFile } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { promisify } from 'node:util';
import { loadPipelineConfig } from '@youtube-factory/pipeline/config';
import { remotionCli } from '@youtube-factory/pipeline/episodes/build';
import { episodePaths, stagedPath } from '@youtube-factory/pipeline/episodes/paths';
import { loadPlan } from '@youtube-factory/pipeline/episodes/plan';
import { buildPreviewManifest } from '@youtube-factory/pipeline/episodes/preview';
import { renderEpisodeContactHtml } from '../contact/episode-sheet';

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
  const manifest = buildPreviewManifest(plan, paths, config);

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

  const stills: Record<string, string> = {};
  let renderedStills = 0;
  for (const shot of plan.shots) {
    if (shot.source !== 'scene') continue;
    const stillRel = `${paths.stillsDir}/${shot.id}.png`;
    stills[shot.id] = `stills/${shot.id}.png`;
    if (noRender) continue;
    const timed = manifest.shots.find((candidate) => candidate.id === shot.id);
    if (!timed) throw new Error(`shot ${shot.id} missing from preview manifest`);
    const frame = Math.round((timed.start + 0.65 * (timed.end - timed.start)) * manifest.fps);
    mkdirSync(dirname(stillRel), { recursive: true });
    await execFileAsync(
      process.execPath,
      [
        cli,
        'still',
        config.format.renderEntry,
        config.format.compositionId,
        stillRel,
        `--props=${paths.previewManifest}`,
        `--frame=${frame}`,
      ],
      { maxBuffer: 64 * 1024 * 1024 },
    );
    renderedStills += 1;
  }

  mkdirSync(dirname(paths.contact), { recursive: true });
  writeFileSync(paths.contact, renderEpisodeContactHtml(plan, stills));
  console.log(
    `wrote ${paths.contact} (${plan.shots.length} shots, ${captureCount} captures, ${renderedStills} stills rendered)`,
  );
}

main(id).catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
