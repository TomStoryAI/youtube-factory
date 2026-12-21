import { loadFont as loadDisplay } from '@remotion/google-fonts/BricolageGrotesque';
import { loadFont as loadBody } from '@remotion/google-fonts/Figtree';
import { loadFont as loadMono } from '@remotion/google-fonts/JetBrainsMono';

/** Display + captions: Bricolage Grotesque 600/700/800. */
export const DISPLAY_FONT = loadDisplay('normal', {
  weights: ['600', '700', '800'],
  subsets: ['latin'],
}).fontFamily;

/** Body copy: Figtree. */
export const BODY_FONT = loadBody('normal', {
  weights: ['400', '500', '600', '700'],
  subsets: ['latin'],
}).fontFamily;

/** Code, labels and numbers: JetBrains Mono. */
export const MONO_FONT = loadMono('normal', {
  weights: ['400', '500', '600', '700'],
  subsets: ['latin'],
}).fontFamily;
