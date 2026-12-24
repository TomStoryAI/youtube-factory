import type React from 'react';
import { PALETTE } from '../../theme';

/** Puffy rain cloud, centred on (x, y). */
export const Cloud: React.FC<{ x: number; y: number; scale?: number; fill?: string }> = ({
  x,
  y,
  scale = 1,
  fill = PALETTE.tusk,
}) => (
  <g transform={`translate(${x} ${y}) scale(${scale})`}>
    <path
      d="M -150 40 Q -184 40 -184 6 Q -184 -34 -132 -36 Q -124 -92 -58 -94 Q -24 -140 34 -118 Q 98 -142 124 -78 Q 178 -76 180 -24 Q 190 40 136 40 Z"
      fill={fill}
      stroke={PALETTE.ink}
      strokeWidth={18}
      strokeLinejoin="round"
    />
    <path
      d="M -108 6 Q -70 -18 -30 2 M -6 -42 Q 34 -62 72 -36"
      fill="none"
      stroke={PALETTE.ink}
      strokeWidth={9}
      strokeLinecap="round"
      opacity={0.35}
    />
  </g>
);

/** Teardrop raindrop, tip up, centred on (x, y). */
export const RainDrop: React.FC<{
  x: number;
  y: number;
  scale?: number;
  angle?: number;
  fill?: string;
  opacity?: number;
}> = ({ x, y, scale = 1, angle = 0, fill = PALETTE.teal, opacity = 1 }) => (
  <g transform={`translate(${x} ${y}) rotate(${angle}) scale(${scale})`} opacity={opacity}>
    <path
      d="M 0 -26 C 9 -8 17 2 17 12 A 17 17 0 1 1 -17 12 C -17 2 -9 -8 0 -26 Z"
      fill={fill}
      stroke={PALETTE.ink}
      strokeWidth={9}
      strokeLinejoin="round"
    />
    <path
      d="M -7 10 Q -8 20 -1 24"
      fill="none"
      stroke={PALETTE.cream}
      strokeWidth={5}
      strokeLinecap="round"
      opacity={0.7}
    />
  </g>
);

/**
 * Streptomyces filament: a wavy hypha with a spiral spore chain at the tip.
 * `visibleSpores` (0…8) lets the act animate spore growth.
 */
export const Bacterium: React.FC<{
  x: number;
  y: number;
  scale?: number;
  rotate?: number;
  color?: string;
  sporeColor?: string;
  visibleSpores?: number;
}> = ({
  x,
  y,
  scale = 1,
  rotate = 0,
  color = PALETTE.teal,
  sporeColor = PALETTE.mustard,
  visibleSpores = 8,
}) => (
  <g transform={`translate(${x} ${y}) rotate(${rotate}) scale(${scale})`}>
    <path
      d="M -150 30 C -110 -40 -40 50 10 -10 C 40 -46 90 -30 130 -64"
      fill="none"
      stroke={PALETTE.ink}
      strokeWidth={22}
      strokeLinecap="round"
    />
    <path
      d="M -150 30 C -110 -40 -40 50 10 -10 C 40 -46 90 -30 130 -64"
      fill="none"
      stroke={color}
      strokeWidth={12}
      strokeLinecap="round"
    />
    <path
      d="M -80 10 C -100 60 -40 90 0 74"
      fill="none"
      stroke={PALETTE.ink}
      strokeWidth={18}
      strokeLinecap="round"
    />
    <path
      d="M -80 10 C -100 60 -40 90 0 74"
      fill="none"
      stroke={color}
      strokeWidth={9}
      strokeLinecap="round"
    />
    {/* spiral spore chain at the tip */}
    {Array.from({ length: 8 }, (_, i) => {
      if (i >= visibleSpores) return null;
      const a = i * 0.8;
      const r = 14 + i * 3;
      return (
        <circle
          key={i}
          cx={130 + Math.cos(a) * r}
          cy={-64 - 14 - Math.sin(a) * r * 0.7}
          r={9}
          fill={sporeColor}
          stroke={PALETTE.ink}
          strokeWidth={5}
        />
      );
    })}
  </g>
);

/** Geosmin molecule token: a mustard disc with a small branched ring. */
export const GeosminToken: React.FC<{ x: number; y: number; scale?: number; opacity?: number }> = ({
  x,
  y,
  scale = 1,
  opacity = 1,
}) => (
  <g transform={`translate(${x} ${y}) scale(${scale})`} opacity={opacity}>
    <circle r={26} fill={PALETTE.mustard} stroke={PALETTE.ink} strokeWidth={10} />
    <circle r={8} fill={PALETTE.ink} />
    <path
      d="M 0 -26 L 0 -40 M 22 12 L 36 20 M -22 12 L -36 20"
      stroke={PALETTE.ink}
      strokeWidth={6}
      strokeLinecap="round"
    />
    <circle cx={0} cy={-42} r={5} fill={PALETTE.tomato} />
    <circle cx={38} cy={21} r={5} fill={PALETTE.cream} stroke={PALETTE.ink} strokeWidth={2} />
    <circle cx={-38} cy={21} r={5} fill={PALETTE.cream} stroke={PALETTE.ink} strokeWidth={2} />
  </g>
);

/** A big flat carousel arrow arc used for spinning diagrams. */
export const SpinArc: React.FC<{
  x: number;
  y: number;
  r: number;
  start: number;
  sweep: number;
  color?: string;
  width?: number;
  opacity?: number;
}> = ({ x, y, r, start, sweep, color = PALETTE.mustard, width = 18, opacity = 1 }) => {
  const a0 = (start * Math.PI) / 180;
  const a1 = ((start + sweep) * Math.PI) / 180;
  const x0 = x + Math.cos(a0) * r;
  const y0 = y + Math.sin(a0) * r;
  const x1 = x + Math.cos(a1) * r;
  const y1 = y + Math.sin(a1) * r;
  const large = Math.abs(sweep) > 180 ? 1 : 0;
  const dir = sweep >= 0 ? 1 : 0;
  const tip = sweep >= 0 ? a1 : a1;
  const tx = x + Math.cos(tip) * r;
  const ty = y + Math.sin(tip) * r;
  const size = width * 1.9;
  const perp = tip + (sweep >= 0 ? Math.PI / 2 : -Math.PI / 2);
  const p1x = tx - Math.cos(tip) * size + Math.cos(perp) * size;
  const p1y = ty - Math.sin(tip) * size + Math.sin(perp) * size;
  const p2x = tx - Math.cos(tip) * size - Math.cos(perp) * size;
  const p2y = ty - Math.sin(tip) * size - Math.sin(perp) * size;
  return (
    <g opacity={opacity}>
      <path
        d={`M ${x0} ${y0} A ${r} ${r} 0 ${large} ${dir} ${x1} ${y1}`}
        fill="none"
        stroke={color}
        strokeWidth={width}
        strokeLinecap="round"
      />
      <path
        d={`M ${tx} ${ty} L ${p1x} ${p1y} L ${p2x} ${p2y} Z`}
        fill={color}
        stroke={color}
        strokeWidth={width * 0.4}
        strokeLinejoin="round"
      />
    </g>
  );
};

/** Big flat eye with offset iris, used for nystagmus and fixation acts. */
export const EyeBig: React.FC<{
  x: number;
  y: number;
  rx?: number;
  ry?: number;
  irisDx?: number;
  irisDy?: number;
  lid?: number;
}> = ({ x, y, rx = 140, ry = 92, irisDx = 0, irisDy = 0, lid = 0 }) => (
  <g transform={`translate(${x} ${y})`}>
    <path
      d={`M ${-rx} 0 Q 0 ${-ry * 1.55} ${rx} 0 Q 0 ${ry * 1.55} ${-rx} 0 Z`}
      fill={PALETTE.cream}
      stroke={PALETTE.ink}
      strokeWidth={20}
      strokeLinejoin="round"
    />
    <clipPath id={`eye-clip-${Math.round(x)}-${Math.round(y)}`}>
      <path d={`M ${-rx} 0 Q 0 ${-ry * 1.55} ${rx} 0 Q 0 ${ry * 1.55} ${-rx} 0 Z`} />
    </clipPath>
    <g clipPath={`url(#eye-clip-${Math.round(x)}-${Math.round(y)})`}>
      <circle
        cx={irisDx}
        cy={irisDy}
        r={ry * 0.64}
        fill={PALETTE.teal}
        stroke={PALETTE.ink}
        strokeWidth={12}
      />
      <circle cx={irisDx + 4} cy={irisDy + 2} r={ry * 0.32} fill={PALETTE.ink} />
      <circle cx={irisDx - 10} cy={irisDy - 14} r={ry * 0.11} fill={PALETTE.cream} />
      {lid > 0 ? (
        <rect
          x={-rx}
          y={-ry * 1.6}
          width={rx * 2}
          height={ry * 1.6 * lid + ry * 0.2}
          fill={PALETTE.walrus}
          stroke={PALETTE.ink}
          strokeWidth={12}
        />
      ) : null}
    </g>
  </g>
);
