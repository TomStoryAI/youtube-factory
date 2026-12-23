import { loadFont as loadDisplay } from '@remotion/google-fonts/Rubik';
import { loadFont as loadMono } from '@remotion/google-fonts/SpaceMono';

/** Toy-box colours; the same ones the 3D machine wears (tools/blender/machine.py). */
export const PALETTE = {
  ink: '#1B2140',
  cream: '#FBF5E6',
  sky: '#8CC7FA',
  red: '#FF5447',
  yellow: '#FFB829',
  green: '#24C294',
  blue: '#3D80FF',
  grey: '#8A90A6',
} as const;

export const DISPLAY = loadDisplay('normal', {
  weights: ['700', '900'],
  subsets: ['latin'],
}).fontFamily;
export const MONO = loadMono('normal', { weights: ['400', '700'], subsets: ['latin'] }).fontFamily;
