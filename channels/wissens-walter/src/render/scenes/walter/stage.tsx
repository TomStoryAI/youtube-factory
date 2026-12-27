import { useCurrentFrame, useVideoConfig } from '@youtube-factory/pipeline/render/scene-time';
import type React from 'react';
import { AbsoluteFill, interpolateColors, spring } from 'remotion';
import { CAPTION_FONT, MONO_FONT } from '../../fonts';
import { PALETTE } from '../../theme';
import { H, ramp, W } from './motion';

export { H, ramp, W };

/** Spring that starts at `delay` frames; settles at 1. */
export function useSpring(delay = 0, damping = 13, stiffness = 130): number {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: frame - delay, fps, config: { damping, stiffness, mass: 0.7 } });
}

/** Full-frame SVG layer every act draws on. */
export const Stage: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <svg
    viewBox={`0 0 ${W} ${H}`}
    width={W}
    height={H}
    style={{ position: 'absolute', inset: 0 }}
    aria-hidden="true"
  >
    {children}
  </svg>
);

export type BackdropVariant = 'room' | 'lab' | 'brain' | 'board';

/** Deterministic paper-grain specks (no Math.random, same every frame). */
const GRAIN = Array.from({ length: 26 }, (_, i) => {
  const a = Math.sin((i + 1) * 12.9898) * 43758.5453;
  const b = Math.sin((i + 1) * 78.233 + 1.7) * 43758.5453;
  const c = Math.sin((i + 1) * 39.425 + 4.1) * 43758.5453;
  return {
    x: (a - Math.floor(a)) * 120,
    y: (b - Math.floor(b)) * 120,
    r: 0.7 + (c - Math.floor(c)) * 1.7,
    o: 0.05 + (a - Math.floor(a)) * 0.06,
  };
});

/**
 * Warm cream paper with deterministic grain and a few flat mid-century
 * shapes that drift slowly. The right 12 % stays visually quiet.
 */
export const PaperBackdrop: React.FC<{ variant: BackdropVariant }> = ({ variant }) => {
  const frame = useCurrentFrame();
  const drift = Math.sin(frame / 70) * 10;
  const spin = Math.sin(frame / 95) * 3;
  return (
    <AbsoluteFill style={{ background: PALETTE.cream }}>
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} aria-hidden="true">
        <defs>
          <pattern id="walter-grain" width="120" height="120" patternUnits="userSpaceOnUse">
            {GRAIN.map((dot, i) => (
              <circle key={i} cx={dot.x} cy={dot.y} r={dot.r} fill={PALETTE.ink} opacity={dot.o} />
            ))}
          </pattern>
          <pattern id="walter-halftone" width="46" height="46" patternUnits="userSpaceOnUse">
            <circle cx="12" cy="12" r="5" fill={PALETTE.teal} opacity="0.16" />
            <circle cx="35" cy="35" r="5" fill={PALETTE.teal} opacity="0.16" />
          </pattern>
        </defs>

        {variant === 'room' ? (
          <>
            <g transform={`rotate(${spin} 110 560)`}>
              <circle
                cx="110"
                cy="560"
                r="250"
                fill="none"
                stroke={PALETTE.mustard}
                strokeWidth="40"
                opacity="0.5"
              />
            </g>
            <circle cx={540 + drift} cy={980} r={370} fill={PALETTE.teal} opacity="0.08" />
            <circle cx="120" cy="1310" r="44" fill={PALETTE.tomato} opacity="0.75" />
            {[0, 1, 2, 3, 4].map((i) => (
              <rect
                key={i}
                x={-46}
                y={760 + i * 78}
                width={96}
                height={34}
                fill={PALETTE.teal}
                opacity="0.28"
              />
            ))}
          </>
        ) : null}

        {variant === 'lab' ? (
          <>
            <circle cx={540 + drift} cy={960} r={350} fill={PALETTE.mustard} opacity="0.16" />
            <rect x="0" y="1408" width={W} height="26" fill={PALETTE.tealDark} opacity="0.18" />
            {Array.from({ length: 9 }, (_, i) => (
              <rect
                key={i}
                x="54"
                y={700 + i * 70}
                width={i % 2 === 0 ? 46 : 26}
                height="10"
                rx="5"
                fill={PALETTE.teal}
                opacity="0.4"
              />
            ))}
            <g transform={`rotate(${-spin * 1.4} 120 430)`}>
              <rect
                x="70"
                y="380"
                width="100"
                height="100"
                rx="18"
                fill="none"
                stroke={PALETTE.tomato}
                strokeWidth="22"
                opacity="0.6"
              />
            </g>
          </>
        ) : null}

        {variant === 'brain' ? (
          <>
            <rect x="0" y="420" width="420" height="1060" fill="url(#walter-halftone)" />
            <g transform={`rotate(${-spin} 820 640)`}>
              <circle
                cx="820"
                cy="640"
                r="118"
                fill="none"
                stroke={PALETTE.mustard}
                strokeWidth="32"
                opacity="0.55"
              />
            </g>
            <circle cx={150 + drift} cy={1480} r={54} fill={PALETTE.tomato} opacity="0.35" />
            <rect x="0" y="0" width="34" height={H} fill={PALETTE.teal} opacity="0.18" />
          </>
        ) : null}

        {variant === 'board' ? (
          <>
            <g transform={`rotate(${1.5 + spin * 0.2} 540 1000)`}>
              <rect
                x="70"
                y="700"
                width="860"
                height="740"
                rx="44"
                fill={PALETTE.mustard}
                opacity="0.13"
              />
            </g>
            <circle cx="850" cy="1450" r="110" fill={PALETTE.teal} opacity="0.12" />
            {[0, 1, 2, 3].map((i) => (
              <circle
                key={i}
                cx={96 + i * 46}
                cy={520}
                r={11}
                fill={PALETTE.tomato}
                opacity="0.5"
              />
            ))}
          </>
        ) : null}

        <rect width={W} height={H} fill="url(#walter-grain)" />
      </svg>
    </AbsoluteFill>
  );
};

/**
 * Poster headline at the top: Anton uppercase, ink on cream, one line on a
 * flat mustard block. Fits the safe width by itself and stands from frame 0.
 */
export const Headline: React.FC<{ lines: string[]; highlightIndex?: number }> = ({
  lines,
  highlightIndex,
}) => {
  const longest = Math.max(...lines.map((line) => line.length));
  const fontSize = Math.min(78, Math.floor(900 / (longest * 0.47)));
  return (
    <div
      style={{
        position: 'absolute',
        top: 116,
        left: 70,
        width: 900,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
      }}
    >
      {lines.map((line, index) => {
        const highlighted = index === highlightIndex;
        return (
          <div
            key={line}
            style={{
              background: highlighted ? PALETTE.mustard : 'transparent',
              borderRadius: 14,
              padding: highlighted ? '0 16px 4px' : '0',
              marginLeft: highlighted ? -8 : 0,
              marginTop: index === 0 ? 0 : 6,
            }}
          >
            <span
              style={{
                display: 'inline-block',
                fontFamily: CAPTION_FONT,
                fontSize,
                lineHeight: 1.08,
                letterSpacing: '0.008em',
                textTransform: 'uppercase',
                color: PALETTE.ink,
                whiteSpace: 'nowrap',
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

/** Small source tag above the headline. */
export const SourceTag: React.FC<{ text: string }> = ({ text }) => (
  <div
    style={{
      position: 'absolute',
      top: 54,
      left: 72,
      display: 'flex',
      alignItems: 'center',
      gap: 12,
      fontFamily: MONO_FONT,
      fontWeight: 700,
      fontSize: 26,
      letterSpacing: '0.01em',
      color: PALETTE.tealDark,
    }}
  >
    <span style={{ width: 14, height: 14, borderRadius: 7, background: PALETTE.tomato }} />
    {text}
  </div>
);

/** Small pill note under the stage, above the caption plate. */
export const Note: React.FC<{ text: string }> = ({ text }) => (
  <div
    style={{
      position: 'absolute',
      left: 70,
      width: 900,
      top: 1462,
      display: 'flex',
      justifyContent: 'center',
    }}
  >
    <span
      style={{
        fontFamily: MONO_FONT,
        fontWeight: 700,
        fontSize: 28,
        color: PALETTE.cream,
        background: PALETTE.teal,
        borderRadius: 999,
        padding: '10px 26px',
        textAlign: 'center',
      }}
    >
      {text}
    </span>
  </div>
);

/** Helper for acts that need a flat colour mix (kept for shared use). */
export function mix(from: string, to: string, t: number): string {
  return interpolateColors(Math.min(1, Math.max(0, t)), [0, 1], [from, to]);
}
