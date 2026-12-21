import type { EpisodePaths } from './paths';
import type { Episode } from './schema';

/**
 * Rejects a manifest that points outside its own episode. `episode.json` is
 * editable, so a copied or stale manifest must fail loudly instead of letting
 * `episode:build 002` render episode 001's assets. Scene shots carry no image
 * and are owned by construction.
 */
export function assertEpisodeOwnership(
  id: string,
  episode: Episode,
  paths: EpisodePaths,
  manifestPath = paths.manifest,
): void {
  if (episode.id !== id) {
    throw new Error(`${manifestPath} belongs to episode ${episode.id}, not ${id}`);
  }

  const imagePrefix = `public/${paths.pickedShots}/`;
  const audioPrefix = `public/${paths.audioDir}/`;
  const captionsPrefix = `${paths.workDir}/`;

  for (const shot of episode.shots) {
    if (shot.image !== undefined && !shot.image.startsWith(imagePrefix)) {
      throw new Error(
        `${manifestPath}: shot ${shot.id} image ${shot.image} is outside ${imagePrefix}`,
      );
    }
    for (const sfx of shot.sfx ?? []) {
      if (!sfx.file.startsWith(audioPrefix)) {
        throw new Error(
          `${manifestPath}: shot ${shot.id} sfx ${sfx.file} is outside ${audioPrefix}`,
        );
      }
    }
  }

  if (!episode.vo.startsWith(audioPrefix)) {
    throw new Error(`${manifestPath}: voice-over ${episode.vo} is outside ${audioPrefix}`);
  }
  if (episode.music && !episode.music.file.startsWith(audioPrefix)) {
    throw new Error(`${manifestPath}: music ${episode.music.file} is outside ${audioPrefix}`);
  }
  if (episode.captionsFile && !episode.captionsFile.startsWith(captionsPrefix)) {
    throw new Error(
      `${manifestPath}: captions ${episode.captionsFile} is outside ${captionsPrefix}`,
    );
  }
}
