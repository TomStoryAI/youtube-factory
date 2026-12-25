import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { promisify } from 'node:util';
import { mixAudio } from '../audio/mix';
import { loadPipelineConfig } from '../config';
import { framesRenderArgs, remotionRenderArgs } from '../episodes/build';
import { assertEpisodeOwnership } from '../episodes/ownership';
import { episodePaths, stagedPath } from '../episodes/paths';
import { loadPlan } from '../episodes/plan';
import { parseEpisode } from '../episodes/schema';
import { checkLoopSeam } from '../qa/loop';
import { qaFile } from '../qa/run';
import { assertCaptions, prepareAssets } from './prepare-assets';

const execFileAsync = promisify(execFile);

function errorTail(error: unknown): string {
  const candidate = error as { stderr?: string; message?: string };
  const raw = candidate.stderr || candidate.message || String(error);
  return raw.trim().split(/\r?\n/).slice(-20).join('\n');
}

async function stage<T>(name: string, action: () => Promise<T> | T): Promise<T> {
  try {
    return await action();
  } catch (error) {
    console.error(`[${name}] failed`);
    console.error(errorTail(error));
    process.exit(1);
  }
}

async function main() {
  const args = process.argv.slice(2);
  const id = args.find((arg) => !arg.startsWith('--'));
  const force = args.includes('--force');

  if (!id) {
    console.error('usage: npm run episode:build -- <id> [--force]');
    process.exit(1);
  }

  const config = await loadPipelineConfig();
  const plan = loadPlan(id, '.', config);
  const paths = episodePaths(id, plan.slug);

  if (!existsSync(paths.manifest)) {
    throw new Error(`missing ${paths.manifest} - run npm run episode:timeline -- ${id} first`);
  }
  if (!force && existsSync(paths.final)) {
    throw new Error(`${paths.final} exists - pass --force to rebuild`);
  }

  const episode = parseEpisode(JSON.parse(readFileSync(paths.manifest, 'utf8')), config);
  assertEpisodeOwnership(id, episode, paths, paths.manifest);
  const duration = episode.shots[episode.shots.length - 1].end;

  await stage('prepare', () => {
    assertCaptions(episode, config);
    prepareAssets(episode);
  });

  mkdirSync(dirname(paths.outVisual), { recursive: true });
  const { frames } = config.format;
  await stage('render', () =>
    frames
      ? execFileAsync('ffmpeg', framesRenderArgs(join(frames, id), duration, paths.outVisual))
      : execFileAsync(
          process.execPath,
          remotionRenderArgs(paths.manifest, paths.outVisual, {
            root: process.cwd(),
            renderEntry: config.format.renderEntry,
            compositionId: config.format.compositionId,
          }),
          { maxBuffer: 64 * 1024 * 1024 },
        ),
  );

  mkdirSync(dirname(paths.final), { recursive: true });

  await stage('mix', () =>
    mixAudio({
      video: paths.outVisual,
      vo: episode.vo ? stagedPath(episode.vo) : undefined,
      music: episode.music ? stagedPath(episode.music.file) : undefined,
      musicGainDb: episode.music?.gainDb,
      sfx: episode.shots.flatMap((shot) =>
        (shot.sfx ?? []).map((sfx) => ({ ...sfx, file: stagedPath(sfx.file) })),
      ),
      out: paths.final,
      duration,
    }),
  );

  await stage('qa', async () => {
    const result = await qaFile(paths.final, duration, config);
    if (!result.ok) throw new Error(result.failures.join('\n'));
    if (config.format.loopSeamQa) {
      const seam = await checkLoopSeam(paths.final, duration);
      if (!seam.ok) throw new Error(seam.failures.join('\n'));
    }
  });

  console.log(`built ${paths.final}`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
