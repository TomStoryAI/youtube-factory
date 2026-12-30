import { useCurrentFrame } from '@youtube-factory/pipeline/render/scene-time';
import type React from 'react';
import { PALETTE } from '../../theme';

/** 'tricked' is only drawn by the robot. */
export type DiverMood = 'calm' | 'strain' | 'happy' | 'tricked';

export interface DiverProps {
  /** Centre of the helmet in the parent SVG. */
  x: number;
  y: number;
  scale?: number;
  /** Body rotation in degrees; 0 = upright, 70 = swimming to the right. */
  tilt?: number;
  /** Arm angles in degrees: 0 = straight down, 90 = forward, 180 = up. */
  armFront?: number;
  armBack?: number;
  mood?: DiverMood;
  /** Kick strength 0–1. */
  kick?: number;
  suit?: string;
  lamp?: boolean;
  flip?: boolean;
}

/**
 * The channel's figure: a small deep-sea diver, drawn as one SVG rig so every
 * act can pose it. Swimming, blinking and breathing run on the frame clock.
 */
export const Diver: React.FC<DiverProps> = ({
  x,
  y,
  scale = 1,
  tilt = 0,
  armFront = 40,
  armBack = 20,
  mood = 'calm',
  kick = 0.5,
  suit = PALETTE.orange,
  lamp = false,
  flip = false,
}) => {
  const frame = useCurrentFrame();
  const bob = Math.sin(frame / 11) * 7;
  const legSwing = Math.sin(frame / 3.4) * 26 * kick;
  const blinking = frame % 74 > 69;
  const eyeHeight = blinking ? 3 : mood === 'strain' ? 11 : 24;

  const arm = (angle: number) => {
    const rad = (angle * Math.PI) / 180;
    return { ex: Math.sin(rad) * 98, ey: Math.cos(rad) * 98 };
  };
  const front = arm(armFront);
  const back = arm(armBack);

  return (
    <g
      transform={`translate(${x} ${y + bob}) scale(${flip ? -scale : scale} ${scale}) rotate(${tilt})`}
    >
      {lamp ? <polygon points="66,-52 470,-190 470,120" fill={PALETTE.sun} opacity={0.2} /> : null}

      <path
        d={`M -34 108 L ${-34 + back.ex} ${108 + back.ey}`}
        stroke={PALETTE.rust}
        strokeWidth={38}
        strokeLinecap="round"
      />
      <circle cx={-34 + back.ex} cy={108 + back.ey} r={23} fill={PALETTE.abyss} />

      <rect x={-104} y={70} width={58} height={142} rx={27} fill={PALETTE.sun} />
      <rect x={-104} y={106} width={58} height={16} fill={PALETTE.abyss} opacity={0.75} />

      <Leg x={-26} y={212} angle={legSwing} color={PALETTE.rust} />
      <Leg x={24} y={212} angle={-legSwing} color={suit} />

      <rect x={-64} y={66} width={128} height={166} rx={58} fill={suit} />
      <rect x={-64} y={168} width={128} height={20} fill={PALETTE.abyss} />
      <rect x={-18} y={161} width={36} height={34} rx={8} fill={PALETTE.sun} />

      <path
        d="M -76 104 C -132 70, -128 -20, -78 -28"
        fill="none"
        stroke={PALETTE.abyss}
        strokeWidth={13}
        strokeLinecap="round"
      />

      <circle r={92} fill={PALETTE.foam} />
      <path d="M -92 0 A 92 92 0 0 0 92 0 A 100 100 0 0 1 -92 0" fill={PALETTE.shallow} />
      <rect x={-66} y={70} width={132} height={26} rx={13} fill={PALETTE.sun} />
      <circle cx={18} cy={-4} r={66} fill={PALETTE.abyss} />
      <circle
        cx={18}
        cy={-4}
        r={66}
        fill="none"
        stroke={mood === 'strain' ? PALETTE.coral : PALETTE.orange}
        strokeWidth={13}
      />
      <Eye x={2} height={eyeHeight} mood={mood} blinking={blinking} />
      <Eye x={48} height={eyeHeight} mood={mood} blinking={blinking} />
      {mood === 'strain' ? (
        <path
          d="M 6 32 q 6 -9 12 0 t 12 0 t 12 0"
          fill="none"
          stroke={PALETTE.foam}
          strokeWidth={6}
          strokeLinecap="round"
        />
      ) : (
        <path
          d={mood === 'happy' ? 'M 6 24 Q 24 48 44 24' : 'M 14 30 Q 25 37 37 30'}
          fill="none"
          stroke={PALETTE.foam}
          strokeWidth={6}
          strokeLinecap="round"
        />
      )}
      <path
        d="M -20 -44 A 56 56 0 0 1 16 -58"
        fill="none"
        stroke={PALETTE.foam}
        strokeWidth={8}
        strokeLinecap="round"
        opacity={0.55}
      />
      <rect x={-2} y={-116} width={44} height={30} rx={10} fill={PALETTE.sun} />

      <path
        d={`M 38 112 L ${38 + front.ex} ${112 + front.ey}`}
        stroke={suit}
        strokeWidth={40}
        strokeLinecap="round"
      />
      <circle cx={38 + front.ex} cy={112 + front.ey} r={25} fill={PALETTE.abyss} />
    </g>
  );
};

const Eye: React.FC<{ x: number; height: number; mood: DiverMood; blinking: boolean }> = ({
  x,
  height,
  mood,
  blinking,
}) =>
  mood === 'happy' && !blinking ? (
    <path
      d={`M ${x - 11} -8 Q ${x} -26 ${x + 11} -8`}
      fill="none"
      stroke={PALETTE.foam}
      strokeWidth={8}
      strokeLinecap="round"
    />
  ) : (
    <ellipse cx={x} cy={-12} rx={10} ry={height / 2} fill={PALETTE.foam} />
  );

const Leg: React.FC<{ x: number; y: number; angle: number; color: string }> = ({
  x,
  y,
  angle,
  color,
}) => (
  <g transform={`translate(${x} ${y}) rotate(${angle})`}>
    <path d="M 0 0 L 0 76" stroke={color} strokeWidth={42} strokeLinecap="round" />
    <path d="M -18 78 L 18 78 L 40 150 Q 0 168 -32 150 Z" fill={PALETTE.sun} />
  </g>
);
