import type React from 'react';
import { CAPTION_FONT, MONO_FONT } from '../../fonts';
import { PALETTE } from '../../theme';

/** Cream feather with ink outline and mustard shaft. Origin = middle of the vane. */
export const Feather: React.FC<{ x: number; y: number; angle?: number; scale?: number }> = ({
  x,
  y,
  angle = 0,
  scale = 1,
}) => (
  <g transform={`translate(${x} ${y}) rotate(${angle}) scale(${scale})`}>
    <path
      d="M 0 -150 C 62 -104 64 -12 4 64 C -2 76 -8 86 -12 96 L -20 92 C -14 80 -8 68 -4 58 C -64 -12 -60 -104 0 -150 Z"
      fill={PALETTE.cream}
      stroke={PALETTE.ink}
      strokeWidth={14}
      strokeLinejoin="round"
    />
    <path d="M 0 -128 L -2 52" stroke={PALETTE.mustard} strokeWidth={9} strokeLinecap="round" />
    <path
      d="M -4 58 Q -10 84 -22 108"
      fill="none"
      stroke={PALETTE.ink}
      strokeWidth={11}
      strokeLinecap="round"
    />
    {[-84, -40, 4].map((yy) => (
      <g key={yy} stroke={PALETTE.ink} strokeWidth={6} strokeLinecap="round" opacity={0.45}>
        <path d={`M 0 ${yy} L 32 ${yy - 22}`} fill="none" />
        <path d={`M 0 ${yy + 18} L -32 ${yy - 4}`} fill="none" />
      </g>
    ))}
  </g>
);

/** Open walrus flipper palm, centred on (x, y). */
export const Palm: React.FC<{
  x: number;
  y: number;
  scale?: number;
  rotate?: number;
  tint?: string;
}> = ({ x, y, scale = 1, rotate = 0, tint = PALETTE.walrus }) => (
  <g transform={`translate(${x} ${y}) rotate(${rotate}) scale(${scale})`}>
    <path
      d="M -96 6 C -104 -44 -66 -70 -18 -64 C -2 -86 26 -88 42 -66 C 66 -76 96 -58 98 -26 C 108 6 92 40 60 52 C 20 68 -42 64 -74 44 C -88 36 -94 22 -96 6 Z"
      fill={tint}
      stroke={PALETTE.ink}
      strokeWidth={16}
      strokeLinejoin="round"
    />
    <path
      d="M -52 18 C -28 -8 22 -10 52 12 C 30 44 -22 48 -52 18 Z"
      fill={PALETTE.cream}
      opacity={0.42}
    />
    <path
      d="M -34 -58 L -30 -34 M 6 -74 L 4 -48 M 46 -66 L 34 -42"
      stroke={PALETTE.ink}
      strokeWidth={9}
      strokeLinecap="round"
      opacity={0.5}
    />
  </g>
);

/** Teal armchair backrest; pair with `ArmchairFront` drawn after Walter. */
export const ArmchairBack: React.FC<{ x?: number; y?: number }> = ({ x = 540, y = 560 }) => (
  <g>
    <rect
      x={x - 210}
      y={y}
      width={420}
      height={560}
      rx={96}
      fill={PALETTE.teal}
      stroke={PALETTE.ink}
      strokeWidth={22}
    />
    <rect
      x={x - 156}
      y={y + 46}
      width={312}
      height={468}
      rx={64}
      fill="none"
      stroke={PALETTE.mustard}
      strokeWidth={12}
      opacity={0.85}
    />
    <circle cx={x - 70} cy={y + 190} r={13} fill={PALETTE.cream} opacity={0.85} />
    <circle cx={x} cy={y + 300} r={13} fill={PALETTE.cream} opacity={0.85} />
    <circle cx={x + 70} cy={y + 190} r={13} fill={PALETTE.cream} opacity={0.85} />
  </g>
);

/** Armrests and seat cushion drawn over Walter so he sits in the chair. */
export const ArmchairFront: React.FC<{ x?: number; y?: number }> = ({ x = 540, y = 560 }) => (
  <g>
    <rect
      x={x - 250}
      y={y + 250}
      width={96}
      height={430}
      rx={48}
      fill={PALETTE.teal}
      stroke={PALETTE.ink}
      strokeWidth={22}
    />
    <rect
      x={x + 154}
      y={y + 250}
      width={96}
      height={430}
      rx={48}
      fill={PALETTE.teal}
      stroke={PALETTE.ink}
      strokeWidth={22}
    />
    <rect
      x={x - 200}
      y={y + 600}
      width={400}
      height={250}
      rx={54}
      fill={PALETTE.tealDark}
      stroke={PALETTE.ink}
      strokeWidth={22}
    />
    <path
      d={`M ${x - 150} ${y + 646} Q ${x} ${y + 624} ${x + 150} ${y + 646}`}
      fill="none"
      stroke={PALETTE.mustard}
      strokeWidth={10}
      opacity={0.6}
      strokeLinecap="round"
    />
  </g>
);

/** Brain diagram anchor points in brain-local units (centre = 0, 0). */
export const BRAIN_CEREBELLUM = { x: 198, y: 146 } as const;
export const BRAIN_STRIP = { x: 30, y: -196 } as const;
export const BRAIN_COMMAND = { x: -170, y: -40 } as const;

export function brainPoint(
  pose: { x: number; y: number; scale?: number },
  local: { x: number; y: number },
): { x: number; y: number } {
  const s = pose.scale ?? 1;
  return { x: pose.x + local.x * s, y: pose.y + local.y * s };
}

/** Side-profile brain: cerebrum, top touch strip and bottom-right cerebellum. */
export const Brain: React.FC<{
  x: number;
  y: number;
  scale?: number;
  cerebellumFill?: string;
  stripFill?: string;
  stripOpacity?: number;
}> = ({
  x,
  y,
  scale = 1,
  cerebellumFill = PALETTE.teal,
  stripFill = PALETTE.tomato,
  stripOpacity = 1,
}) => (
  <g transform={`translate(${x} ${y}) scale(${scale})`}>
    <path
      d="M 120 140 Q 150 220 128 300 L 86 300 Q 96 210 76 150 Z"
      fill={PALETTE.tealDark}
      stroke={PALETTE.ink}
      strokeWidth={18}
      strokeLinejoin="round"
    />
    <path
      d="M -276 14 C -286 -140 -160 -236 -4 -226 C 154 -220 292 -126 292 10 C 294 100 232 152 146 142 C 106 206 24 226 -56 198 C -118 238 -228 210 -262 122 C -282 90 -282 54 -276 14 Z"
      fill={PALETTE.cream}
      stroke={PALETTE.ink}
      strokeWidth={20}
      strokeLinejoin="round"
    />
    <g fill="none" stroke={PALETTE.walrusDark} strokeWidth={12} strokeLinecap="round" opacity={0.8}>
      <path d="M -206 -58 Q -150 -110 -84 -64 Q -48 -38 -78 4" />
      <path d="M -140 -152 Q -80 -120 -24 -148" />
      <path d="M -130 -18 Q -84 22 -34 -8 Q 16 -38 66 -4" />
      <path d="M 110 -96 Q 162 -42 120 12" />
    </g>
    <rect
      x={-72}
      y={-232}
      width={204}
      height={62}
      rx={31}
      fill={stripFill}
      opacity={stripOpacity}
      stroke={PALETTE.ink}
      strokeWidth={16}
    />
    <g transform={`translate(${BRAIN_CEREBELLUM.x} ${BRAIN_CEREBELLUM.y})`}>
      <ellipse rx={112} ry={86} fill={cerebellumFill} stroke={PALETTE.ink} strokeWidth={20} />
      <path
        d="M -74 -22 Q 0 -46 74 -22 M -84 10 Q 0 -14 84 10 M -66 42 Q 0 20 66 42"
        fill="none"
        stroke={PALETTE.ink}
        strokeWidth={10}
        strokeLinecap="round"
        opacity={0.55}
      />
    </g>
  </g>
);

/** Thought bubble frame; children can be drawn on top. */
export const BubbleFrame: React.FC<{
  x: number;
  y: number;
  w: number;
  h: number;
  tail?: 'left' | 'right' | 'down';
}> = ({ x, y, w, h, tail = 'left' }) => {
  const radius = Math.min(h / 2, 64);
  const tails: Array<[number, number, number]> =
    tail === 'left'
      ? [
          [-16, h * 0.62, 24],
          [-46, h * 0.8, 16],
          [-72, h * 0.94, 10],
        ]
      : tail === 'right'
        ? [
            [w + 16, h * 0.62, 24],
            [w + 46, h * 0.8, 16],
            [w + 72, h * 0.94, 10],
          ]
        : [
            [w * 0.28, h + 16, 22],
            [w * 0.22, h + 46, 14],
            [w * 0.18, h + 72, 9],
          ];
  return (
    <g transform={`translate(${x} ${y})`}>
      {tails.map(([cx, cy, r], i) => (
        <circle
          key={i}
          cx={cx}
          cy={cy}
          r={r}
          fill={PALETTE.cream}
          stroke={PALETTE.ink}
          strokeWidth={12}
        />
      ))}
      <rect
        width={w}
        height={h}
        rx={radius}
        fill={PALETTE.cream}
        stroke={PALETTE.ink}
        strokeWidth={16}
      />
    </g>
  );
};

/** Flat poster card with a flat offset block shadow. Origin = top-left. */
export const Card: React.FC<{
  x: number;
  y: number;
  w: number;
  h: number;
  fill?: string;
  rotate?: number;
}> = ({ x, y, w, h, fill = PALETTE.cream, rotate = 0 }) => (
  <g transform={`translate(${x} ${y}) rotate(${rotate})`}>
    <rect x={10} y={12} width={w} height={h} rx={30} fill={PALETTE.tealDark} opacity={0.22} />
    <rect
      x={0}
      y={0}
      width={w}
      height={h}
      rx={30}
      fill={fill}
      stroke={PALETTE.ink}
      strokeWidth={16}
    />
  </g>
);

/** Rounded label pill centred on (x, y). */
export const LabelPill: React.FC<{
  x: number;
  y: number;
  text: string;
  fill?: string;
  color?: string;
  size?: number;
  mono?: boolean;
}> = ({ x, y, text, fill = PALETTE.teal, color = PALETTE.cream, size = 34, mono = true }) => {
  const w = Math.ceil(text.length * size * (mono ? 0.62 : 0.55) + 46);
  const h = size + 24;
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect
        x={-w / 2}
        y={-h / 2}
        width={w}
        height={h}
        rx={h / 2}
        fill={fill}
        stroke={PALETTE.ink}
        strokeWidth={10}
      />
      <text
        x={0}
        y={size * 0.34}
        textAnchor="middle"
        fontFamily={mono ? MONO_FONT : CAPTION_FONT}
        fontWeight={700}
        fontSize={size}
        fill={color}
      >
        {text}
      </text>
    </g>
  );
};

/** Laughing face used in bubbles. */
export const LaughFace: React.FC<{ x: number; y: number; r?: number; color?: string }> = ({
  x,
  y,
  r = 70,
  color = PALETTE.mustard,
}) => (
  <g transform={`translate(${x} ${y})`}>
    <circle r={r} fill={color} stroke={PALETTE.ink} strokeWidth={14} />
    <path
      d={`M ${-r * 0.5} ${-r * 0.1} Q ${-r * 0.32} ${-r * 0.36} ${-r * 0.14} ${-r * 0.1}`}
      fill="none"
      stroke={PALETTE.ink}
      strokeWidth={11}
      strokeLinecap="round"
    />
    <path
      d={`M ${r * 0.14} ${-r * 0.1} Q ${r * 0.32} ${-r * 0.36} ${r * 0.5} ${-r * 0.1}`}
      fill="none"
      stroke={PALETTE.ink}
      strokeWidth={11}
      strokeLinecap="round"
    />
    <path
      d={`M ${-r * 0.46} ${r * 0.16} Q 0 ${r * 0.78} ${r * 0.46} ${r * 0.16} Z`}
      fill={PALETTE.ink}
      stroke={PALETTE.ink}
      strokeWidth={8}
      strokeLinejoin="round"
    />
    <path
      d={`M ${-r * 0.2} ${r * 0.44} Q 0 ${r * 0.6} ${r * 0.2} ${r * 0.44}`}
      fill="none"
      stroke={PALETTE.tomato}
      strokeWidth={9}
      strokeLinecap="round"
    />
  </g>
);

export const Ripple: React.FC<{
  x: number;
  y: number;
  r: number;
  color?: string;
  width?: number;
  opacity?: number;
}> = ({ x, y, r, color = PALETTE.mustard, width = 12, opacity = 1 }) => (
  <circle cx={x} cy={y} r={r} fill="none" stroke={color} strokeWidth={width} opacity={opacity} />
);

export const Spark: React.FC<{
  x: number;
  y: number;
  size?: number;
  color?: string;
  opacity?: number;
}> = ({ x, y, size = 26, color = PALETTE.mustard, opacity = 1 }) => (
  <path
    transform={`translate(${x} ${y}) scale(${size / 26})`}
    d="M 0 -26 C 4 -8 8 -4 26 0 C 8 4 4 8 0 26 C -4 8 -8 4 -26 0 C -8 -4 -4 -8 0 -26 Z"
    fill={color}
    opacity={opacity}
  />
);

/** Retro time dial. `angle` 0 = pointing up, positive clockwise. */
export const Dial: React.FC<{
  x: number;
  y: number;
  r: number;
  angle: number;
  color?: string;
  ticks?: number;
}> = ({ x, y, r, angle, color = PALETTE.tomato, ticks = 12 }) => {
  const rad = (angle * Math.PI) / 180;
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r={r} fill={PALETTE.cream} stroke={PALETTE.ink} strokeWidth={20} />
      {Array.from({ length: ticks }, (_, i) => {
        const a = ((i - (ticks - 1) / 2) / ((ticks - 1) / 2)) * 120 * (Math.PI / 180);
        const inner = r * 0.7;
        const outer = r * 0.86;
        const strong = i === Math.floor(ticks / 2);
        return (
          <line
            key={i}
            x1={Math.sin(a) * inner}
            y1={-Math.cos(a) * inner}
            x2={Math.sin(a) * outer}
            y2={-Math.cos(a) * outer}
            stroke={PALETTE.ink}
            strokeWidth={strong ? 12 : 8}
            strokeLinecap="round"
            opacity={0.7}
          />
        );
      })}
      <line
        x1={0}
        y1={0}
        x2={Math.sin(rad) * r * 0.72}
        y2={-Math.cos(rad) * r * 0.72}
        stroke={color}
        strokeWidth={16}
        strokeLinecap="round"
      />
      <circle r={r * 0.16} fill={PALETTE.ink} />
    </g>
  );
};

/** Retro volume knob; value 0–100 maps to −135°…+135°. */
export const Knob: React.FC<{ x: number; y: number; r: number; value: number }> = ({
  x,
  y,
  r,
  value,
}) => {
  const angle = -135 + (Math.min(100, Math.max(0, value)) / 100) * 270;
  const rad = (angle * Math.PI) / 180;
  return (
    <g transform={`translate(${x} ${y})`}>
      {Array.from({ length: 11 }, (_, i) => {
        const a = ((-135 + i * 27) * Math.PI) / 180;
        return (
          <line
            key={i}
            x1={Math.sin(a) * (r + 26)}
            y1={-Math.cos(a) * (r + 26)}
            x2={Math.sin(a) * (r + 48)}
            y2={-Math.cos(a) * (r + 48)}
            stroke={PALETTE.ink}
            strokeWidth={10}
            strokeLinecap="round"
            opacity={0.65}
          />
        );
      })}
      <circle r={r} fill={PALETTE.teal} stroke={PALETTE.ink} strokeWidth={20} />
      <circle r={r * 0.68} fill={PALETTE.mustard} stroke={PALETTE.ink} strokeWidth={14} />
      <line
        x1={0}
        y1={0}
        x2={Math.sin(rad) * r * 0.56}
        y2={-Math.cos(rad) * r * 0.56}
        stroke={PALETTE.ink}
        strokeWidth={16}
        strokeLinecap="round"
      />
      <circle r={r * 0.16} fill={PALETTE.ink} />
    </g>
  );
};

/** Yellow pencil held in a flipper. Origin = middle of the pencil, tip at +x. */
export const Pencil: React.FC<{ x: number; y: number; angle?: number; scale?: number }> = ({
  x,
  y,
  angle = 0,
  scale = 1,
}) => (
  <g transform={`translate(${x} ${y}) rotate(${angle}) scale(${scale})`}>
    <rect
      x={-110}
      y={-17}
      width={190}
      height={34}
      rx={7}
      fill={PALETTE.mustard}
      stroke={PALETTE.ink}
      strokeWidth={12}
    />
    <rect
      x={-110}
      y={-17}
      width={36}
      height={34}
      rx={7}
      fill={PALETTE.tomato}
      stroke={PALETTE.ink}
      strokeWidth={10}
    />
    <path
      d="M 80 -17 L 126 0 L 80 17 Z"
      fill={PALETTE.cream}
      stroke={PALETTE.ink}
      strokeWidth={10}
      strokeLinejoin="round"
    />
    <path d="M 112 -5 L 126 0 L 112 5 Z" fill={PALETTE.ink} />
  </g>
);

/** Clipboard held by the researcher. Origin = centre. */
export const Clipboard: React.FC<{ x: number; y: number; angle?: number; scale?: number }> = ({
  x,
  y,
  angle = 0,
  scale = 1,
}) => (
  <g transform={`translate(${x} ${y}) rotate(${angle}) scale(${scale})`}>
    <rect
      x={-95}
      y={-120}
      width={190}
      height={240}
      rx={18}
      fill={PALETTE.tealDark}
      stroke={PALETTE.ink}
      strokeWidth={14}
    />
    <rect
      x={-70}
      y={-92}
      width={140}
      height={190}
      rx={8}
      fill={PALETTE.cream}
      stroke={PALETTE.ink}
      strokeWidth={10}
    />
    <rect
      x={-32}
      y={-132}
      width={64}
      height={28}
      rx={8}
      fill={PALETTE.mustard}
      stroke={PALETTE.ink}
      strokeWidth={10}
    />
    {[-50, -16, 18, 52].map((yy, i) => (
      <rect
        key={yy}
        x={-48}
        y={yy}
        width={i % 2 === 0 ? 96 : 64}
        height={8}
        rx={4}
        fill={PALETTE.ink}
        opacity={0.55}
      />
    ))}
  </g>
);

/** Small walrus silhouette in profile for thought bubbles (facing left). */
export const WalrusSilhouette: React.FC<{
  x: number;
  y: number;
  scale?: number;
  fill?: string;
}> = ({ x, y, scale = 1, fill = PALETTE.teal }) => (
  <g transform={`translate(${x} ${y}) scale(${scale})`}>
    <path
      d="M 118 62 C 156 40 154 -12 112 -32 C 80 -74 8 -84 -44 -54 C -96 -34 -126 2 -136 42 C -146 72 -124 92 -92 92 L 92 92 C 114 92 126 78 118 62 Z"
      fill={fill}
      stroke={PALETTE.ink}
      strokeWidth={10}
      strokeLinejoin="round"
    />
    <path
      d="M -80 64 Q -88 102 -68 122 Q -52 98 -54 70 Z"
      fill={PALETTE.tusk}
      stroke={PALETTE.ink}
      strokeWidth={8}
      strokeLinejoin="round"
    />
    <path
      d="M -40 66 Q -44 98 -32 112 Q -20 94 -22 70 Z"
      fill={PALETTE.tusk}
      stroke={PALETTE.ink}
      strokeWidth={8}
      strokeLinejoin="round"
    />
    <path
      d="M -134 46 Q -104 32 -72 46 Q -62 60 -80 66 Q -104 72 -122 62 Z"
      fill={PALETTE.moustache}
      stroke={PALETTE.ink}
      strokeWidth={8}
      strokeLinejoin="round"
    />
    <circle cx={-42} cy={4} r={9} fill={PALETTE.cream} />
  </g>
);
