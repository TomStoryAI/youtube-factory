import { createRoot, DEFAULT_LOOK_THEME, type LookTheme } from '@youtube-factory/pipeline/look';
import { registerRoot } from 'remotion';

/** Change colours, font and caption position to make this look your own. */
export const theme: LookTheme = {
  ...DEFAULT_LOOK_THEME,
};

registerRoot(createRoot(theme));
