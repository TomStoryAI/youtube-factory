import { useCurrentFrame } from '@youtube-factory/pipeline/render/scene-time';
import type React from 'react';
import { PALETTE as P } from '../../theme';
import type { DiverMood, DiverProps } from './Diver';

/**
 * The channel's figure since film 010: the agent, a diving helmet on two feet. The helmet is the whole body: a screen for the
 * face, a small rotor on top, short paddle hands at the sides. Same props and about the same size as the diver, so both can
 * play in one scene. It is our own figure: no mascot or logo of Anthropic.
 */
export const Robot: React.FC<DiverProps> = ({
  x,
  y,
  scale = 1,
  tilt = 0,
  armFront = 40,
  armBack = 20,
  mood = 'calm',
  kick = 0.5,
  suit = P.orange,
  lamp = false,
  flip = false,
}) => {
  const frame = useCurrentFrame();
  const bob = Math.sin(frame / 11) * 7;
  const step = Math.sin(frame / 3.4) * 20 * kick;
  const side = suit === P.orange ? P.rust : P.abyss;
  const alarm = mood === 'strain';

  return (
    <g
      transform={`translate(${x} ${y + bob}) scale(${flip ? -scale : scale} ${scale}) rotate(${tilt})`}
    >
      {lamp ? <polygon points="120,20 520,-110 520,200" fill={P.sun} opacity={0.2} /> : null}

      <Foot x={-58} angle={step} color={side} />
      <Foot x={58} angle={-step} color={side} />
      <Hand x={-134} angle={-Math.abs(armBack)} color={side} />

      <Rotor turn={frame * 0.29} hub={alarm ? P.coral : P.sun} />

      {/* the helmet is the body */}
      <rect x={-46} y={-76} width={92} height={30} rx={12} fill={P.sun} />
      <rect x={-146} y={-58} width={292} height={256} rx={78} fill={suit} />
      <path
        d="M -146 112 V 120 A 78 78 0 0 0 -68 198 H 68 A 78 78 0 0 0 146 120 V 112 A 90 60 0 0 1 60 168 H -60 A 90 60 0 0 1 -146 112"
        fill={side}
        opacity={0.45}
      />
      <rect
        x={-98}
        y={-18}
        width={222}
        height={158}
        rx={50}
        fill={P.abyss}
        stroke={alarm ? P.coral : P.foam}
        strokeWidth={15}
      />
      <path
        d="M -66 26 Q -62 8 -44 5"
        fill="none"
        stroke={P.shallow}
        strokeWidth={9}
        strokeLinecap="round"
      />
      <Face mood={mood} blinking={frame % 74 > 69} spin={frame * 7} cursor={frame % 46 < 30} />
      {[-122, 134].map((bolt) => (
        <circle key={bolt} cx={bolt} cy={62} r={bolt < 0 ? 9 : 0} fill={P.sun} />
      ))}

      <Hand x={134} angle={armFront} color={suit} />
    </g>
  );
};

/**
 * The rotor never stops (the owner, 2026-12-30). Three blades on a tilted circle: at every moment at least two are long, so it is
 * seen turning in each picture. The dark edge keeps it visible on yellow and white.
 */
const Rotor: React.FC<{ turn: number; hub: string }> = ({ turn, hub }) => {
  const blades = [0, 1, 2]
    .map((i) => turn + (i * Math.PI * 2) / 3)
    .map((angle) => ({ x: Math.cos(angle) * 88, y: Math.sin(angle) * 25 }));
  const draw = (front: boolean) =>
    blades.map(({ x, y }, i) =>
      y >= 0 === front ? (
        <g key={['a', 'b', 'c'][i]} strokeLinecap="round">
          <line x2={x} y2={y} stroke={P.abyss} strokeWidth={31} />
          <line x2={x} y2={y} stroke={i ? P.foam : P.shallow} strokeWidth={19} />
        </g>
      ) : null,
    );
  return (
    <g transform="translate(0 -122)">
      <ellipse rx={100} ry={33} fill={P.foam} opacity={0.22} />
      {draw(false)}
      <rect x={-10} y={0} width={20} height={62} rx={6} fill={P.abyss} />
      {draw(true)}
      <circle r={15} fill={hub} stroke={P.abyss} strokeWidth={6} />
    </g>
  );
};

const SPIRAL = `M ${Array.from({ length: 34 }, (_, i) => `${(Math.cos(i * 0.4) * i * 0.95).toFixed(1)} ${(Math.sin(i * 0.4) * i * 0.95).toFixed(1)}`).join(' L ')}`;

/** Eyes and mouth as signs on the screen. */
const Face: React.FC<{ mood: DiverMood; blinking: boolean; cursor: boolean; spin: number }> = ({
  mood,
  blinking,
  cursor,
  spin,
}) => {
  const line = {
    fill: 'none',
    stroke: P.foam,
    strokeWidth: 15,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
  } as const;
  if (mood === 'strain')
    return (
      <g {...line}>
        <path d="M -40 26 L -14 44 L -40 62 M 66 26 L 40 44 L 66 62" />
        <path d="M -12 104 L 0 94 L 13 104 L 26 94 L 38 104" strokeWidth={10} />
      </g>
    );
  if (mood === 'tricked')
    return (
      <g {...line} strokeWidth={9}>
        {[-28, 54].map((eye) => (
          <path key={eye} d={SPIRAL} transform={`translate(${eye} 46) rotate(${spin})`} />
        ))}
        <path d="M -10 104 Q 0 94 11 104 T 34 104" />
      </g>
    );
  if (mood === 'happy')
    return (
      <g {...line}>
        <path d="M -44 58 L -26 32 L -8 58 M 34 58 L 52 32 L 70 58" />
        <path d="M -6 88 Q 13 114 32 88" strokeWidth={12} />
      </g>
    );
  return (
    <g fill={P.foam}>
      <rect x={-39} y={blinking ? 44 : 20} width={26} height={blinking ? 9 : 54} rx={7} />
      <rect x={39} y={blinking ? 44 : 20} width={26} height={blinking ? 9 : 54} rx={7} />
      <rect x={-6} y={94} width={38} height={11} rx={4} fill={P.sun} opacity={cursor ? 1 : 0.35} />
    </g>
  );
};

/** A short, soft paddle: no fingers, no joints. 0 hangs down, 90 points forward, 180 up. */
const Hand: React.FC<{ x: number; angle: number; color: string }> = ({ x, angle, color }) => (
  <g transform={`translate(${x} 88) rotate(${-angle})`}>
    <rect x={-27} y={-22} width={54} height={104} rx={25} fill={color} />
  </g>
);

/** The feet come straight out of the helmet. */
const Foot: React.FC<{ x: number; angle: number; color: string }> = ({ x, angle, color }) => (
  <g transform={`translate(${x} 186) rotate(${angle})`}>
    <rect x={-23} y={-14} width={46} height={64} rx={12} fill={color} />
    <path d="M -30 40 H 26 L 50 78 Q 52 92 38 92 H -34 Q -46 92 -43 78 Z" fill={P.sun} />
  </g>
);
