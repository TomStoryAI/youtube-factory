import { useCurrentFrame } from '@youtube-factory/pipeline/render/scene-time';
import type React from 'react';
import { PALETTE as P } from '../../theme';
import type { DiverMood, DiverProps } from './Diver';

/**
 * The channel's figure since film 010: a small diving robot, the agent. Same props, size and joints as the diver, so both can
 * play in one scene: the robot is the agent, the diver is the human.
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
  const legSwing = Math.sin(frame / 3.4) * 22 * kick;
  const blade = Math.cos(frame / 1.7);
  const lit = frame % 46 < 30;

  return (
    <g
      transform={`translate(${x} ${y + bob}) scale(${flip ? -scale : scale} ${scale}) rotate(${tilt})`}
    >
      {lamp ? <polygon points="66,-52 470,-190 470,120" fill={P.sun} opacity={0.2} /> : null}

      <Arm x={-40} y={112} angle={armBack} color={P.rust} />

      {/* the drive on its back */}
      <rect x={-112} y={96} width={62} height={96} rx={18} fill={P.sun} />
      <rect x={-112} y={132} width={62} height={14} fill={P.abyss} opacity={0.75} />
      <rect x={-128} y={136} width={20} height={16} rx={6} fill={P.abyss} />
      <ellipse cx={-132} cy={144} rx={9} ry={12 + 44 * Math.abs(blade)} fill={P.shallow} />

      <Leg x={-30} angle={legSwing} color={P.rust} />
      <Leg x={28} angle={-legSwing} color={suit} />

      {/* body with a small display */}
      <rect x={-70} y={96} width={140} height={132} rx={30} fill={suit} />
      <rect x={-70} y={188} width={140} height={14} fill={P.rust} opacity={0.55} />
      <rect x={-34} y={118} width={84} height={52} rx={12} fill={P.abyss} />
      {[P.kelp, P.sun, P.shallow].map((color, i) => (
        <circle
          key={color}
          cx={-14 + i * 22}
          cy={144}
          r={7}
          fill={color}
          opacity={Math.floor(frame / 9) % 3 === i ? 1 : 0.4}
        />
      ))}

      {/* neck out of rings */}
      <rect x={-34} y={72} width={68} height={28} fill={P.abyss} />
      <rect x={-44} y={80} width={88} height={10} rx={5} fill={P.shallow} />

      {/* aerial */}
      <path d="M 22 -84 L 22 -122" stroke={P.abyss} strokeWidth={10} strokeLinecap="round" />
      <circle
        cx={22}
        cy={-130}
        r={16}
        fill={mood === 'strain' ? P.coral : P.sun}
        opacity={lit ? 1 : 0.55}
      />

      {/* head: a box with a screen */}
      <rect x={-114} y={-28} width={30} height={56} rx={12} fill={P.abyss} />
      <rect x={-98} y={-88} width={200} height={166} rx={46} fill={P.foam} />
      <path
        d="M -98 20 V 32 A 46 46 0 0 0 -52 78 H 56 A 46 46 0 0 0 102 32 V 20 A 60 46 0 0 1 42 58 H -38 A 60 46 0 0 1 -98 20"
        fill={P.shallow}
      />
      <circle cx={-76} cy={-4} r={9} fill={P.shallow} />
      <rect
        x={-54}
        y={-62}
        width={146}
        height={112}
        rx={28}
        fill={P.abyss}
        stroke={mood === 'strain' ? P.coral : suit}
        strokeWidth={13}
      />
      <Face mood={mood} blinking={frame % 74 > 69} cursor={lit} />

      <Arm x={48} y={118} angle={armFront} color={suit} />
    </g>
  );
};

/** Eyes and mouth as signs on a screen. */
const Face: React.FC<{ mood: DiverMood; blinking: boolean; cursor: boolean }> = ({
  mood,
  blinking,
  cursor,
}) => {
  const line = {
    fill: 'none',
    stroke: P.foam,
    strokeWidth: 11,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
  } as const;
  if (mood === 'strain')
    return (
      <g {...line}>
        <path d="M -16 -34 L 4 -20 L -16 -6 M 54 -34 L 34 -20 L 54 -6" />
        <path d="M -8 26 L 4 18 L 16 26 L 28 18 L 40 26" strokeWidth={8} />
      </g>
    );
  if (mood === 'happy')
    return (
      <g {...line}>
        <path d="M -20 -10 L -6 -30 L 8 -10 M 30 -10 L 44 -30 L 58 -10" />
        <path d="M 0 14 L 8 26 L 30 26 L 38 14" strokeWidth={9} />
      </g>
    );
  return (
    <g fill={P.foam}>
      <rect x={-15} y={blinking ? -20 : -38} width={18} height={blinking ? 7 : 38} rx={4} />
      <rect x={35} y={blinking ? -20 : -38} width={18} height={blinking ? 7 : 38} rx={4} />
      <rect x={4} y={18} width={30} height={9} rx={3} fill={P.sun} opacity={cursor ? 1 : 0.35} />
    </g>
  );
};

/** Shoulder, tube, and a gripper that opens in the direction of the arm. */
const Arm: React.FC<{ x: number; y: number; angle: number; color: string }> = ({
  x,
  y,
  angle,
  color,
}) => (
  <g transform={`translate(${x} ${y}) rotate(${-angle})`}>
    <rect x={-12} y={0} width={24} height={82} fill={P.shallow} />
    <rect x={-19} y={6} width={38} height={34} rx={10} fill={color} />
    <rect x={-17} y={50} width={34} height={28} rx={8} fill={color} />
    <path
      d="M -10 84 C -30 92 -30 116 -14 126 M 10 84 C 30 92 30 116 14 126"
      fill="none"
      stroke={P.abyss}
      strokeWidth={15}
      strokeLinecap="round"
    />
    <circle cy={84} r={16} fill={P.abyss} />
    <circle r={24} fill={color} />
    <circle r={9} fill={P.abyss} />
  </g>
);

const Leg: React.FC<{ x: number; angle: number; color: string }> = ({ x, angle, color }) => (
  <g transform={`translate(${x} 222) rotate(${angle})`}>
    <rect x={-11} y={0} width={22} height={72} fill={P.shallow} />
    <rect x={-20} y={8} width={40} height={36} rx={10} fill={color} />
    <path d="M -22 66 H 22 L 40 112 Q 40 122 30 122 H -26 Q -34 122 -32 112 Z" fill={P.sun} />
  </g>
);
