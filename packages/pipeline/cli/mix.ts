import { mkdirSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { type MixInputs, mixAudio } from '../audio/mix';
import { loadPipelineConfig } from '../config';
import { assertEpisodeOwnership } from '../episodes/ownership';
import { episodePaths, resolveEpisodeSlug, stagedPath } from '../episodes/paths';
import { parseEpisode } from '../episodes/schema';

async function main() {
  const config = await loadPipelineConfig();
  const episodeId = process.argv[2] ?? '001';
  const paths = episodePaths(episodeId, resolveEpisodeSlug(episodeId));
  const episode = parseEpisode(JSON.parse(readFileSync(paths.manifest, 'utf8')), config);
  assertEpisodeOwnership(episodeId, episode, paths, paths.manifest);

  const out = paths.final;
  const inputs: MixInputs = {
    video: paths.outVisual,
    vo: episode.vo ? stagedPath(episode.vo) : undefined,
    music: episode.music ? stagedPath(episode.music.file) : undefined,
    sfx: episode.shots.flatMap((shot) =>
      (shot.sfx ?? []).map((sfx) => ({ ...sfx, file: stagedPath(sfx.file) })),
    ),
    out,
    duration: episode.shots[episode.shots.length - 1].end,
  };

  mkdirSync(dirname(out), { recursive: true });
  await mixAudio(inputs);
  console.log(`mixed ${out}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
