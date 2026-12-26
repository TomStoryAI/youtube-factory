import { definePipelineConfig } from '@youtube-factory/pipeline/config';
import { silentFilmConfig } from '@youtube-factory/pipeline/film-config';

const base = silentFilmConfig({ slug: 'unfoldedwrong', name: 'Unfolded Wrong' });

/** Unfolded Wrong: drawn films with text instead of a voice; a story may take a little longer than in the other film channels. */
export default definePipelineConfig({
  ...base,
  format: { ...base.format, maxEpisodeSec: 41, targetDuration: { min: 20, max: 40 } },
});
