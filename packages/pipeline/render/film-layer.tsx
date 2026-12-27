import type React from 'react';
import { Img, staticFile, useCurrentFrame } from 'remotion';

/** Name of a picture in a finished film; every engine writes this pattern. */
export const pictureName = (index: number): string => `f_${String(index).padStart(4, '0')}.jpg`;

/** A film from the blender or three engine as the picture of an episode; captions go on top. */
export const FilmLayer: React.FC<{ dir: string }> = ({ dir }) => (
  <Img
    src={staticFile(`${dir}/${pictureName(useCurrentFrame())}`)}
    style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
  />
);
