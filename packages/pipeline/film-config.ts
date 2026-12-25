import { definePipelineConfig, type PipelineConfig } from './config';
import type { EpisodePlan } from './episodes/plan';

/**
 * Format of the channels whose episodes are finished films without a voice:
 * the pictures come from `tools/blender/e<id>.py` as `build/public/clips/<id>/f_0000.jpg`,
 * the pipeline adds music and sounds and checks the result.
 */
export function silentFilmConfig({ slug, name }: { slug: string; name: string }): PipelineConfig {
  return definePipelineConfig({
    slug,
    format: {
      silent: true,
      frames: 'build/public/clips',
      maxEpisodeSec: 31,
      targetDuration: { min: 20, max: 30 },
      planShots: { min: 3, max: 16 },
      allowedMotions: ['static'],
      loopBackSeconds: 0,
      scenes: true,
      promptBased: false,
      defaultTargetDuration: 24,
      defaultImageOptions: 1,
      defaultMusicGainDb: -14,
      whisperLanguage: 'en',
      stripDotsInSlug: true,
      loopSeamQa: true,
      syncPromptsFromSheet: false,
      promptsMode: 'shot-sheet',
      styleSuffixFromLook: false,
      renderEntry: '',
      compositionId: '',
    },
    brand: {
      name,
      language: 'en',
      episodeLabel: 'Film',
      scaffold: ({ id, title }) => ({
        script: `# ${title}\n\n**Film ${id}** · no voice · beats, sounds and texts live in \`content/films.json\`\n`,
        spokenScript: `# ${title}\n\nThis film has no voice.\n`,
      }),
      uploadSheet: (plan: EpisodePlan) =>
        `# ${plan.title}: upload sheet\n\nTitle, description and settings: \`work/upload.json\`.\n`,
    },
  });
}
