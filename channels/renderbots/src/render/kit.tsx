import {
  SCENE_FPS,
  useCurrentFrame,
  useVideoConfig,
} from '@youtube-factory/pipeline/render/scene-time';
import type React from 'react';
import {
  AbsoluteFill,
  Easing,
  Img,
  interpolate,
  spring,
  staticFile,
  useVideoConfig as useRealConfig,
  useCurrentFrame as useRealFrame,
} from 'remotion';
import { DISPLAY, MONO, PALETTE } from './theme';

/** Pictures per second in the clips of tools/blender/clips.py. */
const CLIP_FPS = 60;
/** Number of pictures in each rendered clip; every clip repeats without a seam. */
export const CLIP_FRAMES = {
  hero: 60,
  wheel: 60,
  drop: 60,
  'clay-hero': 1,
  'orbit-blender': 180,
  'orbit-sculta': 180,
} as const;
export type ClipName = keyof typeof CLIP_FRAMES;

/** Picture index of a repeating clip at a scene time; negative times count back from the end. */
export function clipFrame(name: ClipName, frame: number): number {
  const count = CLIP_FRAMES[name];
  const picture = Math.floor((frame * CLIP_FPS) / SCENE_FPS + 1e-6);
  return ((picture % count) + count) % count;
}

export const Clip: React.FC<{
  name: ClipName;
  episode: string;
  frame: number;
  zoom?: number;
  style?: React.CSSProperties;
}> = ({ name, episode, frame, zoom = 1, style }) => {
  const index = String(clipFrame(name, frame)).padStart(4, '0');
  return (
    <Img
      src={staticFile(`clips/${episode}/${name}/f_${index}.jpg`)}
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        objectFit: 'cover',
        transform: `scale(${zoom})`,
        ...style,
      }}
    />
  );
};

/** The picture of a filmed shot that belongs to this moment, one per real frame. */
export function useFilmPicture(length: number): string {
  const { fps } = useRealConfig();
  const last = Math.round((length * fps) / SCENE_FPS) - 1;
  return `f_${String(Math.max(0, Math.min(useRealFrame(), last))).padStart(4, '0')}.jpg`;
}

/** 0 to 1 between two frames, eased out. */
export function ramp(frame: number, from: number, to: number): number {
  return interpolate(frame, [from, to], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
}

export function usePop(delay = 0): number {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: frame - delay, fps, config: { damping: 13, stiffness: 190, mass: 0.7 } });
}

/** Big headline. One line may sit on a coloured block. `still` shows it finished from frame 0. */
export const Headline: React.FC<{
  lines: string[];
  mark?: number;
  colour?: string;
  still?: boolean;
  size?: number;
  top?: number;
}> = ({ lines, mark, colour = PALETTE.yellow, still = false, size = 118, top = 215 }) => {
  const pops = [usePop(0), usePop(3), usePop(6)];
  return (
    <div style={{ position: 'absolute', top, left: 70, right: 130 }}>
      {lines.map((line, index) => {
        const pop = still ? 1 : pops[index];
        const marked = index === mark;
        return (
          <div key={line} style={{ marginBottom: 8 }}>
            <span
              style={{
                display: 'inline-block',
                fontFamily: DISPLAY,
                fontWeight: 900,
                fontSize: size,
                lineHeight: 1.02,
                letterSpacing: '-0.03em',
                color: marked ? PALETTE.ink : PALETTE.cream,
                background: marked ? colour : 'transparent',
                borderRadius: 22,
                padding: marked ? '4px 22px 10px' : 0,
                marginLeft: marked ? -6 : 0,
                textShadow: marked ? 'none' : '0 6px 26px rgba(27,33,64,0.55)',
                transform: `translateY(${(1 - pop) * 60}px) scale(${0.8 + 0.2 * pop})`,
                transformOrigin: 'left bottom',
                opacity: Math.min(1, pop * 1.6),
              }}
            >
              {line}
            </span>
          </div>
        );
      })}
    </div>
  );
};

/** Small label that says where a number comes from. */
export const Source: React.FC<{ children: string }> = ({ children }) => (
  <div
    style={{
      position: 'absolute',
      top: 150,
      left: 70,
      fontFamily: MONO,
      fontWeight: 700,
      fontSize: 29,
      color: PALETTE.cream,
      background: 'rgba(27,33,64,0.78)',
      borderRadius: 12,
      padding: '7px 16px',
    }}
  >
    {children}
  </div>
);

export const Paper: React.FC<{ colour: string; children: React.ReactNode }> = ({
  colour,
  children,
}) => (
  <AbsoluteFill style={{ backgroundColor: colour, overflow: 'hidden' }}>{children}</AbsoluteFill>
);
