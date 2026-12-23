import type React from 'react';
import { AbsoluteFill } from 'remotion';
import { DISPLAY, PALETTE } from './theme';

/** The bot: a wheel for a head, two marbles for eyes. */
const Bot: React.FC<{ size: number }> = ({ size }) => (
  <svg
    width={size}
    height={size}
    viewBox="-100 -100 200 200"
    role="img"
    aria-label="Clanker Studio"
  >
    <circle r="74" fill={PALETTE.cream} />
    {Array.from({ length: 12 }, (_, i) => {
      const a = (i * Math.PI) / 6;
      return (
        <circle
          key={a}
          cx={74 * Math.cos(a)}
          cy={74 * Math.sin(a)}
          r="11"
          fill={i % 2 ? PALETTE.red : PALETTE.yellow}
        />
      );
    })}
    {[-26, 26].map((x) => (
      <g key={x}>
        <circle cx={x} cy="-8" r="19" fill={PALETTE.ink} />
        <circle cx={x + 6} cy="-15" r="6" fill={PALETTE.cream} />
      </g>
    ))}
    <rect x="-26" y="26" width="52" height="13" rx="6.5" fill={PALETTE.blue} />
  </svg>
);

export const Avatar: React.FC = () => (
  <AbsoluteFill
    style={{ background: PALETTE.blue, alignItems: 'center', justifyContent: 'center' }}
  >
    <Bot size={960} />
  </AbsoluteFill>
);

/** Text stays inside the 1235 x 338 area that every device shows. */
export const Banner: React.FC = () => (
  <AbsoluteFill
    style={{ background: PALETTE.blue, alignItems: 'center', justifyContent: 'center' }}
  >
    <div style={{ display: 'flex', alignItems: 'center', gap: 44, width: 1180 }}>
      <Bot size={320} />
      <div style={{ fontFamily: DISPLAY, fontWeight: 900, color: PALETTE.cream }}>
        <div
          style={{ fontSize: 102, whiteSpace: 'nowrap', lineHeight: 1, letterSpacing: '-0.03em' }}
        >
          Clanker Studio
        </div>
        <div style={{ fontSize: 42, whiteSpace: 'nowrap', marginTop: 18, color: PALETTE.yellow }}>
          We make AI bots build and animate.
        </div>
      </div>
    </div>
  </AbsoluteFill>
);
