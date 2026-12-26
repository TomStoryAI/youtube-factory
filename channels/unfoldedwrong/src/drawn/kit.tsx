import { loadFont } from '@remotion/google-fonts/BricolageGrotesque';
import type React from 'react';
import { AbsoluteFill } from 'remotion';
import { C, clamp, ease, pop } from './people';

const { fontFamily } = loadFont('normal', { weights: ['800'], subsets: ['latin'] });
export const type = { fontFamily, fontWeight: 800 };
export type Cam = [number, number, number];

/** Words that start with * are amber. */
export const Say: React.FC<{
  t: number;
  from: number;
  to: number;
  lines: string[];
  size?: number;
  still?: boolean;
  y?: number;
}> = ({ t, from, to, lines, size = 98, still, y = 250 }) => {
  if (t < from || t >= to) return null;
  let w = 0;
  return (
    <div
      style={{
        position: 'absolute',
        top: y,
        left: 50,
        right: 50,
        textAlign: 'center',
        ...type,
        fontSize: size,
        lineHeight: 1.04,
        letterSpacing: '-0.025em',
        color: C.cream,
        opacity: 1 - ease(t, to - 0.18, to),
        textShadow: '0 6px 0 rgba(0,0,0,.45), 0 0 50px rgba(0,0,0,.7)',
      }}
    >
      {lines.map((l) => (
        <div key={l}>
          {l.split(' ').map((word) => {
            const i = w++;
            const k = still ? 1 : pop(t, from + 0.09 * i);
            return (
              <span
                key={i}
                style={{
                  display: 'inline-block',
                  margin: '0 .12em',
                  color: word.startsWith('*') ? C.amber : undefined,
                  opacity: clamp(k * 2),
                  transform: `translateY(${(1 - k) * 40}px)`,
                }}
              >
                {word.replace('*', '')}
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
};

export const Svg: React.FC<{ children: React.ReactNode; cam?: Cam; bg: string }> = ({
  children,
  cam = [540, 960, 1],
  bg,
}) => (
  <AbsoluteFill style={{ background: bg }}>
    <svg width={1080} height={1920} viewBox="0 0 1080 1920">
      <g transform={`translate(540,960) scale(${cam[2]}) translate(${-cam[0]},${-cam[1]})`}>
        {children}
      </g>
    </svg>
  </AbsoluteFill>
);

export const Bubble: React.FC<{
  t: number;
  at: number;
  x: number;
  y: number;
  lines: string[];
  tail: number;
  said?: boolean;
}> = ({ t, at, x, y, lines, tail, said }) => {
  const k = pop(t, at);
  if (k <= 0) return null;
  const w = Math.max(...lines.map((l) => l.length)) * 23 + 70;
  const h = lines.length * 54 + 44;
  return (
    <g transform={`translate(${x},${y + 5 * Math.sin(t * 2 + at)}) scale(${k})`}>
      {said && (
        <path
          d={`M${tail - 22},${h / 2 - 8} L${tail},${h / 2 + 62} L${tail + 34},${h / 2 - 8} Z`}
          fill={C.cream}
        />
      )}
      {!said && <circle cx={tail * 0.75} cy={h / 2 + 26} r={16} fill={C.cream} />}
      {!said && <circle cx={tail} cy={h / 2 + 60} r={9} fill={C.cream} />}
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={44} fill={C.cream} />
      {lines.map((l, i) => (
        <text
          key={l}
          textAnchor="middle"
          y={-h / 2 + 64 + i * 54}
          {...type}
          fontSize={46}
          fill="#26284e"
        >
          {l}
        </text>
      ))}
    </g>
  );
};

/** Where a fact comes from, low on the picture but above the buttons of the app. */
export const Source: React.FC<{ children: string; bottom?: number }> = ({
  children,
  bottom = 420,
}) => (
  <div style={{ position: 'absolute', bottom, width: '100%', textAlign: 'center' }}>
    <span
      style={{
        ...type,
        fontSize: 38,
        color: C.cream,
        background: 'rgba(8,9,26,.88)',
        padding: '16px 30px',
        borderRadius: 18,
      }}
    >
      {children}
    </span>
  </div>
);
