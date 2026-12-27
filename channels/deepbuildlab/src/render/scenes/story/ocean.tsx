import { useCurrentFrame, useVideoConfig } from '@youtube-factory/pipeline/render/scene-time';
import type React from 'react';
import { AbsoluteFill, interpolate, interpolateColors, random, spring } from 'remotion';
import { DISPLAY_FONT, MONO_FONT } from '../../fonts';
import { PALETTE } from '../../theme';

export const W = 1080;
export const H = 1920;

/** Frame-clamped interpolation: every act animates with this one helper. */
export function ramp(frame: number, from: number, to: number, a = 0, b = 1): number {
  return interpolate(frame, [from, Math.max(from + 1, to)], [a, b], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
}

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

const DEPTH_STOPS = [0, 0.35, 0.7, 1];
const TOP_COLORS = [PALETTE.shallow, PALETTE.lagoon, PALETTE.reef, PALETTE.deep];
const BOTTOM_COLORS = [PALETTE.lagoon, PALETTE.reef, PALETTE.deep, PALETTE.abyss];

/**
 * The shared world of every story act: water that darkens with depth, moving
 * light rays, three layers of seabed that scroll at different speeds, bubbles.
 * `scroll` moves the layers sideways, `depth` 0 = surface, 1 = deepest.
 */
export const Ocean: React.FC<{ depth: number; scroll?: number; floor?: boolean }> = ({
  depth,
  scroll = 0,
  floor = true,
}) => {
  const frame = useCurrentFrame();
  const top = interpolateColors(depth, DEPTH_STOPS, TOP_COLORS);
  const bottom = interpolateColors(depth, DEPTH_STOPS, BOTTOM_COLORS);
  const rayOpacity = 0.26 * (1 - depth * 0.75);
  return (
    <AbsoluteFill style={{ background: `linear-gradient(180deg, ${top}, ${bottom})` }}>
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} aria-hidden="true">
        <defs>
          <linearGradient id="ray" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={PALETTE.foam} stopOpacity="0.9" />
            <stop offset="1" stopColor={PALETTE.foam} stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0, 1, 2, 3].map((i) => {
          const sway = Math.sin(frame / 38 + i * 1.7) * 46;
          const x = 60 + i * 290;
          return (
            <polygon
              key={i}
              points={`${x},-20 ${x + 110},-20 ${x + 330 + sway},1500 ${x + 60 + sway},1500`}
              fill="url(#ray)"
              opacity={rayOpacity * (i % 2 ? 0.6 : 1)}
            />
          );
        })}
        {floor ? (
          <>
            <Seabed y={1600} speed={0.25} scroll={scroll} color={bottom} shade={0.12} seed="far" />
            <Seabed y={1700} speed={0.55} scroll={scroll} color={bottom} shade={0.26} seed="mid" />
            <Seabed y={1800} speed={1} scroll={scroll} color={bottom} shade={0.42} seed="near" />
          </>
        ) : null}
        {Array.from({ length: 18 }, (_, i) => {
          const size = 5 + random(`size-${i}`) * 17;
          const speed = 2.2 + random(`speed-${i}`) * 4;
          const start = random(`y-${i}`) * (H + 200);
          const y = H + 100 - ((start + frame * speed) % (H + 200));
          const x = random(`x-${i}`) * W + Math.sin(frame / 14 + i) * 12;
          return (
            <circle
              key={i}
              cx={x}
              cy={y}
              r={size}
              fill={PALETTE.foam}
              fillOpacity={0.1}
              stroke={PALETTE.foam}
              strokeOpacity={0.42}
              strokeWidth={3}
            />
          );
        })}
      </svg>
    </AbsoluteFill>
  );
};

const Seabed: React.FC<{
  y: number;
  speed: number;
  scroll: number;
  color: string;
  shade: number;
  seed: string;
}> = ({ y, speed, scroll, color, shade, seed }) => {
  const step = 180;
  const offset = scroll * speed;
  const first = Math.floor(offset / step) - 1;
  const points = Array.from({ length: 10 }, (_, i) => {
    const index = first + i;
    return [index * step - offset, y - random(`${seed}-${index}`) * 95] as const;
  });
  let d = `M ${points[0][0]} ${H} L ${points[0][0]} ${points[0][1]}`;
  for (let i = 1; i < points.length; i++) {
    const [px, py] = points[i - 1];
    const [x, cy] = points[i];
    d += ` C ${px + step / 2} ${py}, ${x - step / 2} ${cy}, ${x} ${cy}`;
  }
  d += ` L ${points[points.length - 1][0]} ${H} Z`;
  return (
    <>
      <path d={d} fill={color} />
      <path d={d} fill={PALETTE.abyss} opacity={shade} />
    </>
  );
};

/**
 * Headline that fits the safe width by itself. Lines slide up out of a mask;
 * `instant` shows them from frame 0 (opening shot = thumbnail and loop frame).
 */
export const Headline: React.FC<{
  lines: string[];
  highlightIndex?: number;
  instant?: boolean;
}> = ({ lines, highlightIndex, instant = false }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const longest = Math.max(...lines.map((line) => line.length));
  const fontSize = Math.min(136, Math.floor(880 / (longest * 0.6)));
  return (
    <div style={{ position: 'absolute', top: 226, left: 76, width: 930 }}>
      {lines.map((line, index) => {
        const p = instant
          ? 1
          : spring({ frame: frame - index * 3, fps, config: { damping: 15, stiffness: 190 } });
        const highlighted = index === highlightIndex;
        return (
          <div key={line} style={{ overflow: 'hidden', height: fontSize * 1.16 }}>
            <span
              style={{
                display: 'inline-block',
                transform: `translateY(${(1 - p) * 110}%)`,
                fontFamily: DISPLAY_FONT,
                fontWeight: 800,
                fontSize,
                lineHeight: 1.12,
                letterSpacing: '-0.025em',
                textTransform: 'uppercase',
                whiteSpace: 'nowrap',
                padding: highlighted ? '0 18px' : 0,
                marginLeft: highlighted ? -6 : 0,
                borderRadius: 16,
                color: highlighted ? PALETTE.abyss : PALETTE.foam,
                background: highlighted ? PALETTE.sun : undefined,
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

/** Small label that says where a claim comes from. */
export const SourceTag: React.FC<{ text: string }> = ({ text }) => (
  <div
    style={{
      position: 'absolute',
      top: 150,
      left: 76,
      display: 'flex',
      alignItems: 'center',
      gap: 14,
      fontFamily: MONO_FONT,
      fontWeight: 700,
      fontSize: 29,
      letterSpacing: '0.02em',
      color: PALETTE.foam,
    }}
  >
    <span style={{ width: 18, height: 18, borderRadius: 9, background: PALETTE.coral }} />
    {text}
  </div>
);

export const Note: React.FC<{ text: string; delay?: number }> = ({ text, delay = 14 }) => {
  const p = useSpring(delay);
  return (
    <div
      style={{
        position: 'absolute',
        left: 76,
        right: 130,
        top: 1452,
        display: 'flex',
        justifyContent: 'center',
        opacity: Math.min(1, p),
        transform: `translateY(${(1 - p) * 50}px)`,
      }}
    >
      <span
        style={{
          fontFamily: MONO_FONT,
          fontWeight: 700,
          fontSize: 34,
          color: PALETTE.abyss,
          background: PALETTE.foam,
          borderRadius: 999,
          padding: '16px 32px',
          textAlign: 'center',
        }}
      >
        {text}
      </span>
    </div>
  );
};
