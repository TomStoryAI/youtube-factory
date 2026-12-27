import { useCurrentFrame, useVideoConfig } from '@youtube-factory/pipeline/render/scene-time';
import type React from 'react';
import { AbsoluteFill } from 'remotion';

/**
 * Lightweight "living" layer: a few hand-drawn music notes and sparkles drift
 * slowly through the margins of the frame for the whole episode. Pure SVG +
 * frame math — no extra assets, no AI cost.
 *
 * Loop-safe: the layer is invisible on frame 0 and during the closing 0.8 s
 * loop-back segment, so the first and last frames stay identical to the plain
 * opening image. All motion is a closed cycle over the composition length.
 */

type Kind = 'note' | 'pair' | 'sparkle';

interface Element {
  kind: Kind;
  x: number;
  y: number;
  size: number;
  rise: number;
  wobble: number;
  cycles: number;
  turns: number;
  phase: number;
  color: string;
  opacity: number;
  outline: boolean;
}

// Positions stay in the left/right margins and the very top strip: the right
// 12 % stays quiet (UI safe zone) and the caption block in the centre is free.
const ELEMENTS: Element[] = [
  {
    kind: 'note',
    x: 96,
    y: 1500,
    size: 58,
    rise: 520,
    wobble: 18,
    cycles: 2,
    turns: 1,
    phase: 0.4,
    color: '#E0A526',
    opacity: 0.5,
    outline: false,
  },
  {
    kind: 'sparkle',
    x: 176,
    y: 1180,
    size: 34,
    rise: 300,
    wobble: 26,
    cycles: 3,
    turns: 0,
    phase: 1.9,
    color: '#D6452F',
    opacity: 0.5,
    outline: false,
  },
  {
    kind: 'pair',
    x: 78,
    y: 820,
    size: 46,
    rise: 380,
    wobble: 14,
    cycles: 1,
    turns: -1,
    phase: 3.1,
    color: '#1E1B18',
    opacity: 0.28,
    outline: false,
  },
  {
    kind: 'note',
    x: 220,
    y: 560,
    size: 38,
    rise: 260,
    wobble: 22,
    cycles: 2,
    turns: 1,
    phase: 4.6,
    color: '#D6452F',
    opacity: 0.45,
    outline: false,
  },
  {
    kind: 'sparkle',
    x: 60,
    y: 330,
    size: 30,
    rise: 180,
    wobble: 20,
    cycles: 3,
    turns: 0,
    phase: 2.4,
    color: '#E0A526',
    opacity: 0.55,
    outline: false,
  },
  {
    kind: 'note',
    x: 205,
    y: 1760,
    size: 34,
    rise: 420,
    wobble: 12,
    cycles: 1,
    turns: 1,
    phase: 5.2,
    color: '#1F5C63',
    opacity: 0.4,
    outline: false,
  },
  {
    kind: 'pair',
    x: 850,
    y: 1380,
    size: 44,
    rise: 420,
    wobble: 16,
    cycles: 2,
    turns: 1,
    phase: 0.9,
    color: '#E0A526',
    opacity: 0.5,
    outline: false,
  },
  {
    kind: 'sparkle',
    x: 900,
    y: 1040,
    size: 32,
    rise: 260,
    wobble: 22,
    cycles: 3,
    turns: 0,
    phase: 3.8,
    color: '#F4E9D2',
    opacity: 0.55,
    outline: true,
  },
  {
    kind: 'note',
    x: 800,
    y: 700,
    size: 40,
    rise: 300,
    wobble: 18,
    cycles: 1,
    turns: -1,
    phase: 1.2,
    color: '#D6452F',
    opacity: 0.42,
    outline: false,
  },
  {
    kind: 'sparkle',
    x: 870,
    y: 300,
    size: 28,
    rise: 160,
    wobble: 16,
    cycles: 2,
    turns: 0,
    phase: 5.9,
    color: '#E0A526',
    opacity: 0.5,
    outline: false,
  },
  {
    kind: 'sparkle',
    x: 360,
    y: 96,
    size: 28,
    rise: 80,
    wobble: 20,
    cycles: 3,
    turns: 0,
    phase: 0.2,
    color: '#F4E9D2',
    opacity: 0.5,
    outline: true,
  },
  {
    kind: 'note',
    x: 690,
    y: 150,
    size: 36,
    rise: 110,
    wobble: 18,
    cycles: 2,
    turns: 1,
    phase: 2.8,
    color: '#E0A526',
    opacity: 0.42,
    outline: false,
  },
];

function NoteGlyph({ outline, color }: { outline: boolean; color: string }) {
  const stroke = outline ? '#1E1B18' : 'none';
  return (
    <g fill={color} stroke={stroke} strokeWidth={outline ? 2 : 0}>
      <ellipse cx={-6} cy={14} rx={9} ry={6.5} transform="rotate(-18 -6 14)" />
      <rect x={1.5} y={-26} width={3.6} height={40} rx={1.6} />
      <path d="M5,-26 C18,-20 20,-8 11,2 C15,-7 12,-14 5,-16 Z" />
    </g>
  );
}

function PairGlyph({ outline, color }: { outline: boolean; color: string }) {
  const stroke = outline ? '#1E1B18' : 'none';
  return (
    <g fill={color} stroke={stroke} strokeWidth={outline ? 2 : 0}>
      <ellipse cx={-16} cy={14} rx={8} ry={6} transform="rotate(-18 -16 14)" />
      <ellipse cx={14} cy={8} rx={8} ry={6} transform="rotate(-18 14 8)" />
      <rect x={-9.6} y={-24} width={3.2} height={38} rx={1.4} />
      <rect x={20.4} y={-30} width={3.2} height={38} rx={1.4} />
      <path d="M-9.6,-24 L23.6,-30 L23.6,-22 L-9.6,-16 Z" />
    </g>
  );
}

function SparkleGlyph({ outline, color }: { outline: boolean; color: string }) {
  const stroke = outline ? '#1E1B18' : 'none';
  return (
    <path
      d="M0,-13 C2.2,-4 4,-2.2 13,0 C4,2.2 2.2,4 0,13 C-2.2,4 -4,2.2 -13,0 C-4,-2.2 -2.2,-4 0,-13 Z"
      fill={color}
      stroke={stroke}
      strokeWidth={outline ? 2 : 0}
    />
  );
}

export const AmbientLayer: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const loopFrames = Math.round(0.8 * fps);
  const fadeInFrames = 12;
  const fadeOutStart = durationInFrames - loopFrames - 18;
  const fadeOutEnd = durationInFrames - loopFrames - 2;

  const envIn = Math.min(1, Math.max(0, frame / fadeInFrames));
  const envOut =
    frame <= fadeOutStart
      ? 1
      : Math.max(0, 1 - (frame - fadeOutStart) / Math.max(1, fadeOutEnd - fadeOutStart));
  const envelope = Math.min(envIn, envOut);
  if (envelope <= 0) return null;

  // Closed-cycle phase: 0 at the first frame, 1 at the end of the composition.
  const phase = frame / durationInFrames;

  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <svg
        width="100%"
        height="100%"
        viewBox="0 0 1080 1920"
        preserveAspectRatio="xMidYMid slice"
        style={{ position: 'absolute', inset: 0 }}
      >
        {ELEMENTS.map((el, index) => {
          const angle = phase * Math.PI * 2;
          const x = el.x + Math.sin(angle * el.cycles + el.phase) * el.wobble;
          const y = el.y - el.rise * phase;
          const spin = el.turns * 360 * phase + Math.sin(angle * el.cycles + el.phase) * 8;
          const breathe = 1 + 0.08 * Math.sin(angle * el.cycles + el.phase * 1.7);
          const scale = (el.size / 40) * breathe;
          const opacity = el.opacity * envelope;
          return (
            <g
              key={index}
              transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${spin.toFixed(2)}) scale(${scale.toFixed(4)})`}
              opacity={opacity}
            >
              {el.kind === 'note' ? (
                <NoteGlyph outline={el.outline} color={el.color} />
              ) : el.kind === 'pair' ? (
                <PairGlyph outline={el.outline} color={el.color} />
              ) : (
                <SparkleGlyph outline={el.outline} color={el.color} />
              )}
            </g>
          );
        })}
      </svg>
    </AbsoluteFill>
  );
};
