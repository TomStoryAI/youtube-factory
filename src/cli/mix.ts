import { mkdirSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { mixAudio, type MixInputs } from '../audio/mix';
import { parseEpisode } from '../episodes/schema';

async function main() {
  const episodeId = process.argv[2] ?? '001';
  const manifest = `episodes/${episodeId}/episode.json`;
  const episode = parseEpisode(JSON.parse(readFileSync(manifest, 'utf8')));

  const out = `renders/${episode.id}/die-arche-des-bizeps_v1.mp4`;
  const inputs: MixInputs = {
    video: `out/${episode.id}-visual.mp4`,
    vo: episode.vo,
    music: episode.music?.file,
    sfx: episode.shots.flatMap((shot) => shot.sfx ?? []),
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
