import { loadFont } from '@remotion/google-fonts/Anton';
import { loadFont as loadMono } from '@remotion/google-fonts/JetBrainsMono';

const { fontFamily } = loadFont();

/** Headline and captions: Anton, uppercase. */
export const CAPTION_FONT = fontFamily;

/** Labels, numbers and source tags: JetBrains Mono. */
export const MONO_FONT = loadMono('normal', {
  weights: ['500', '700'],
  subsets: ['latin'],
}).fontFamily;

export const textShadow = '0 4px 18px rgba(0,0,0,.85), 0 0 3px rgba(0,0,0,.9)';
