import type React from 'react';

export const C = {
  night: '#12142b',
  cream: '#fff1d6',
  amber: '#ffb648',
  red: '#f0353f',
  ink: '#0b0c1a',
};
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
/** 0..1 between a and b, eased */
export const ease = (t: number, a: number, b: number) => {
  const x = clamp((t - a) / (b - a));
  return x * x * (3 - 2 * x);
};
export const pop = (t: number, a: number) => {
  const x = t - a;
  return x <= 0 ? 0 : 1 - Math.exp(-9 * x) * Math.cos(16 * x);
};
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;

export type Mood = 'calm' | 'worried' | 'shock' | 'laugh' | 'smile' | 'sleep';
type P = {
  t: number;
  x: number;
  y: number;
  s?: number;
  c: string;
  dark: string;
  skin: string;
  hairC: string;
  hair: 0 | 1 | 2 | 3;
  mood: Mood;
  look?: [number, number];
  laugh?: number;
  shrink?: number;
  armL?: [number, number];
  armR?: [number, number];
  seed?: number;
};

export const Person: React.FC<P> = ({
  t,
  x,
  y,
  s = 1,
  c,
  dark,
  skin,
  hairC,
  hair,
  mood,
  look = [0, 0],
  laugh = 0,
  shrink = 0,
  armL = [-105, -190],
  armR = [105, -190],
  seed = 0,
}) => {
  const id = `p${seed}-${c.slice(1)}`;
  const br = Math.sin(t * 2.1 + seed * 2);
  const ha = laugh * Math.abs(Math.sin(t * 13 + seed));
  const tilt = laugh * 7 * Math.sin(t * 3 + seed) + (mood === 'worried' ? 5 : 0);
  const hy = -505 + 34 * shrink - 16 * ha + 3 * br;
  const sh = -352 - 24 * shrink + 2 * br - 8 * ha; // shoulders come up when scared
  const blink = mood !== 'shock' && (t * 0.37 + seed * 0.31) % 1 > 0.965 ? 0.1 : 1;
  const big = mood === 'shock' ? 1.32 : 1;
  const brow = mood === 'worried' ? 13 : mood === 'shock' ? 7 : 0;
  const browUp = mood === 'shock' ? -20 : mood === 'laugh' ? -8 : 0;
  const arm = (side: 1 | -1, h: [number, number]) => (
    <g>
      <path
        d={`M${side * 78},${sh + 28} Q${side * 150},${(sh + h[1]) / 2 + 40} ${h[0]},${h[1]}`}
        fill="none"
        stroke={dark}
        strokeWidth={46}
        strokeLinecap="round"
      />
      <circle cx={h[0]} cy={h[1]} r={25} fill={skin} />
    </g>
  );
  return (
    <g transform={`translate(${x},${y}) scale(${s})`}>
      <defs>
        <linearGradient id={id} x1="0" x2="1">
          <stop offset="0" stopColor={dark} />
          <stop offset=".55" stopColor={c} />
        </linearGradient>
      </defs>
      <ellipse cx={0} cy={4} rx={130} ry={18} fill="#000" opacity={0.35} />
      {[-1, 1].map((k) => (
        <g key={k}>
          <path
            d={`M${k * 40},-150 L${k * 44},-18`}
            stroke="#20233f"
            strokeWidth={54}
            strokeLinecap="round"
          />
          <ellipse cx={k * 52} cy={-8} rx={42} ry={17} fill={C.ink} />
        </g>
      ))}
      <g transform={`rotate(${tilt * 0.4},0,-150)`}>
        {hair === 2 && (
          <path
            d={`M-108,${hy} C-120,${hy - 150} 120,${hy - 150} 108,${hy} L118,${hy + 170} Q0,${hy + 210} -118,${hy + 170} Z`}
            fill={hairC}
          />
        )}
        {arm(-1, armL)}
        <path
          d={`M-98,-110 C-118,-290 -104,${sh} -46,${sh - 8} L46,${sh - 8} C104,${sh} 118,-290 98,-110 Q0,-88 -98,-110 Z`}
          fill={`url(#${id})`}
        />
        <rect
          x={-27}
          y={hy + 70}
          width={54}
          height={Math.max(10, sh - hy - 50)}
          rx={24}
          fill={skin}
        />
        <path d={`M-40,${sh - 8} Q0,${sh + 34} 40,${sh - 8}`} fill={skin} />
        <g transform={`rotate(${tilt},0,${hy + 80})`}>
          {hair === 1 && <circle cx={14} cy={hy - 128} r={44} fill={hairC} />}
          <circle cx={-92} cy={hy + 10} r={19} fill={skin} />
          <circle cx={92} cy={hy + 10} r={19} fill={skin} />
          <ellipse cx={0} cy={hy} rx={94} ry={106} fill={skin} />
          <ellipse cx={-54} cy={hy + 38} rx={20} ry={12} fill={C.red} opacity={0.22} />
          <ellipse cx={54} cy={hy + 38} rx={20} ry={12} fill={C.red} opacity={0.22} />
          {hair === 3 ? (
            [-88, -58, -20, 22, 60, 88].map((q, i) => (
              <circle key={q} cx={q} cy={hy - 66 - [0, 34, 52, 52, 34, 0][i]} r={42} fill={hairC} />
            ))
          ) : (
            <path
              d={`M-98,${hy + 2} C-112,${hy - 140} 112,${hy - 146} 98,${hy + 2} C84,${hy - 52} 40,${hy - 60} ${hair === 0 ? 24 : -10},${hy - 74} C-20,${hy - 48} -80,${hy - 50} -98,${hy + 2} Z`}
              fill={hairC}
            />
          )}
          {[-1, 1].map((k) => (
            <g key={k}>
              {mood === 'laugh' || mood === 'sleep' ? (
                <path
                  d={`M${k * 36 - 18},${hy + 4} q18,${mood === 'sleep' ? 20 : -24} 36,0`}
                  fill="none"
                  stroke={C.ink}
                  strokeWidth={8}
                  strokeLinecap="round"
                />
              ) : (
                <g transform={`translate(${k * 36},${hy}) scale(${big},${big * blink})`}>
                  <ellipse rx={18} ry={22} fill="#fff" />
                  <circle cx={look[0] * 8} cy={look[1] * 9} r={10} fill={C.ink} />
                  <circle cx={look[0] * 8 + 3} cy={look[1] * 9 - 4} r={3} fill="#fff" />
                </g>
              )}
              <path
                d={`M${k * 18},${hy - 36 + browUp - brow} L${k * 56},${hy - 38 + browUp + brow}`}
                stroke={hairC}
                strokeWidth={9}
                strokeLinecap="round"
              />
            </g>
          ))}
          <path
            d={`M0,${hy + 14} q9,14 -3,18`}
            fill="none"
            stroke="#000"
            opacity={0.3}
            strokeWidth={5}
            strokeLinecap="round"
          />
          {mood === 'laugh' && (
            <g>
              <path
                d={`M-38,${hy + 44} H38 C36,${hy + 74 + 22 * ha} -36,${hy + 74 + 22 * ha} -38,${hy + 44} Z`}
                fill="#5a1022"
              />
              <rect x={-30} y={hy + 44} width={60} height={11} rx={4} fill="#fff" />
            </g>
          )}
          {(mood === 'smile' || mood === 'sleep') && (
            <path
              d={`M-28,${hy + 50} q28,28 56,0`}
              fill="none"
              stroke={C.ink}
              strokeWidth={7}
              strokeLinecap="round"
            />
          )}
          {mood === 'calm' && (
            <path d={`M-18,${hy + 58} h36`} stroke={C.ink} strokeWidth={7} strokeLinecap="round" />
          )}
          {mood === 'worried' && (
            <path
              d={`M-20,${hy + 63} q10,-13 20,-3 t20,0`}
              fill="none"
              stroke={C.ink}
              strokeWidth={7}
              strokeLinecap="round"
            />
          )}
          {mood === 'shock' && <ellipse cx={0} cy={hy + 62} rx={12} ry={16} fill="#5a1022" />}
        </g>
        {arm(1, armR)}
      </g>
    </g>
  );
};

export const YOU = {
  c: '#5b7cfa',
  dark: '#3a51b8',
  skin: '#e9b48f',
  hairC: '#2a1c2e',
  hair: 0 as const,
  seed: 0,
};
export const A = {
  c: '#ff7a59',
  dark: '#c14e38',
  skin: '#8f5a3c',
  hairC: '#1c1220',
  hair: 3 as const,
  seed: 1,
};
export const B = {
  c: '#39b58f',
  dark: '#22806a',
  skin: '#f3c6a4',
  hairC: '#b4532a',
  hair: 2 as const,
  seed: 2,
};
export const D = {
  c: '#f2c14e',
  dark: '#bd8a25',
  skin: '#d79a70',
  hairC: '#3b2a28',
  hair: 0 as const,
  seed: 3,
};
export const G = {
  c: '#c06be0',
  dark: '#8443a3',
  skin: '#f0bd9c',
  hairC: '#443058',
  hair: 1 as const,
  seed: 4,
};
