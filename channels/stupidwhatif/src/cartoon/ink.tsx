import type { ReactNode } from 'react';
import { DISPLAY, LINE, PALETTE } from './theme';

/** Drawing tools: every shape gets the same ink line. x/y as in SVG, up is minus. */
const ink = {
  stroke: PALETTE.ink,
  strokeWidth: LINE,
  strokeLinejoin: 'round',
  strokeLinecap: 'round',
} as const;

export const box = (x: number, y: number, w: number, h: number, fill: string, round = 10) => (
  <rect x={x} y={y} width={w} height={h} rx={round} fill={fill} {...ink} />
);

export const ball = (x: number, y: number, r: number, fill: string, ry = r) => (
  <ellipse cx={x} cy={y} rx={r} ry={ry} fill={fill} {...ink} />
);

export const shape = (d: string, fill: string) => <path d={d} fill={fill} {...ink} />;

export const line = (d: string, width: number = LINE, colour: string = PALETTE.ink) => (
  <path d={d} fill="none" {...ink} strokeWidth={width} stroke={colour} />
);

/** A thick limb or pipe with an ink outline. */
export const tube = (d: string, width: number, colour: string) => (
  <>
    {line(d, width + LINE * 2)}
    {line(d, width, colour)}
  </>
);

/** Text that always fits into `width`. */
export const print = (
  text: string,
  x: number,
  y: number,
  width: number,
  size = 60,
  fill: string = PALETTE.ink,
) => (
  <text
    x={x}
    y={y}
    textAnchor="middle"
    dominantBaseline="central"
    fontFamily={DISPLAY}
    fontSize={Math.min(size, width / (text.length * 0.8))}
    fill={fill}
  >
    {text}
  </text>
);

export const group = (...parts: ReactNode[]) => (
  <>
    {parts.map((part, index) => (
      <g key={index}>{part}</g>
    ))}
  </>
);
