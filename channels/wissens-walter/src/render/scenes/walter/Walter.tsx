import { useCurrentFrame } from '@youtube-factory/pipeline/render/scene-time';
import type React from 'react';
import { PALETTE } from '../../theme';
import { armVector, SHOULDER_LEFT, SHOULDER_RIGHT } from './motion';

export type WalterMood =
  'dry' | 'knowing' | 'bored' | 'surprised' | 'delighted' | 'strained' | 'focused';

export interface WalterProps {
  /** Scene position of the head centre. */
  x: number;
  y: number;
  scale?: number;
  tilt?: number;
  flip?: boolean;
  mood?: WalterMood;
  /** Arm angles: 0 = down, 90 = +x, 180 = up (see motion.ts). */
  armL?: number;
  armR?: number;
  /** -1…1: eyes/head turn towards that side. */
  look?: number;
  /** 0…1: subtle talking mouth movement. */
  talk?: number;
}

interface FaceSpec {
  liftL: number;
  liftR: number;
  rotL: number;
  rotR: number;
  eyeRy: number;
  eyes: 'dot' | 'happy' | 'wide' | 'half';
  mouth: 'soft' | 'knowing' | 'flat' | 'wavy' | 'round' | 'open';
}

const FACES: Record<WalterMood, FaceSpec> = {
  dry: { liftL: 0, liftR: -24, rotL: 0, rotR: -5, eyeRy: 22, eyes: 'dot', mouth: 'soft' },
  knowing: {
    liftL: 0,
    liftR: -28,
    rotL: 0,
    rotR: -8,
    eyeRy: 19,
    eyes: 'dot',
    mouth: 'knowing',
  },
  bored: { liftL: 12, liftR: 12, rotL: 6, rotR: 6, eyeRy: 11, eyes: 'half', mouth: 'flat' },
  surprised: {
    liftL: -34,
    liftR: -34,
    rotL: 0,
    rotR: 0,
    eyeRy: 28,
    eyes: 'wide',
    mouth: 'round',
  },
  delighted: {
    liftL: -22,
    liftR: -22,
    rotL: 0,
    rotR: 0,
    eyeRy: 20,
    eyes: 'happy',
    mouth: 'open',
  },
  strained: { liftL: 14, liftR: 14, rotL: 8, rotR: 8, eyeRy: 8, eyes: 'half', mouth: 'wavy' },
  focused: { liftL: 2, liftR: 2, rotL: 0, rotR: 0, eyeRy: 20, eyes: 'dot', mouth: 'flat' },
};

const Arm: React.FC<{ shoulder: { x: number; y: number }; angle: number }> = ({
  shoulder,
  angle,
}) => {
  const v = armVector(angle);
  const ex = shoulder.x + v.x;
  const ey = shoulder.y + v.y;
  return (
    <g>
      <line
        x1={shoulder.x}
        y1={shoulder.y}
        x2={ex}
        y2={ey}
        stroke={PALETTE.ink}
        strokeWidth={104}
        strokeLinecap="round"
      />
      <line
        x1={shoulder.x}
        y1={shoulder.y}
        x2={ex}
        y2={ey}
        stroke={PALETTE.mustard}
        strokeWidth={76}
        strokeLinecap="round"
      />
      <circle cx={ex} cy={ey} r={56} fill={PALETTE.walrus} stroke={PALETTE.ink} strokeWidth={16} />
      <path
        d={`M ${ex - 16} ${ey + 18} q 16 12 32 0`}
        fill="none"
        stroke={PALETTE.ink}
        strokeWidth={8}
        strokeLinecap="round"
        opacity={0.55}
      />
    </g>
  );
};

const Torso: React.FC = () => (
  <g>
    <path
      d="M -170 220 Q -330 270 -360 660 L 360 660 Q 330 270 170 220 Z"
      fill={PALETTE.mustard}
      stroke={PALETTE.ink}
      strokeWidth={22}
      strokeLinejoin="round"
    />
    <path
      d="M -150 270 L -44 530"
      fill="none"
      stroke={PALETTE.ink}
      strokeWidth={10}
      strokeLinecap="round"
      opacity={0.32}
    />
    <path
      d="M 150 270 L 44 530"
      fill="none"
      stroke={PALETTE.ink}
      strokeWidth={10}
      strokeLinecap="round"
      opacity={0.32}
    />
    <path
      d="M -118 238 L 0 402 L 118 238 Z"
      fill={PALETTE.cream}
      stroke={PALETTE.ink}
      strokeWidth={18}
      strokeLinejoin="round"
    />
    <path
      d="M 0 330 L -122 268 L -122 392 Z"
      fill={PALETTE.tealDark}
      stroke={PALETTE.ink}
      strokeWidth={16}
      strokeLinejoin="round"
    />
    <path
      d="M 0 330 L 122 268 L 122 392 Z"
      fill={PALETTE.tealDark}
      stroke={PALETTE.ink}
      strokeWidth={16}
      strokeLinejoin="round"
    />
    <circle cx={0} cy={330} r={30} fill={PALETTE.tealDark} stroke={PALETTE.ink} strokeWidth={14} />
    <circle cx={214} cy={478} r={26} fill={PALETTE.blue} stroke={PALETTE.ink} strokeWidth={12} />
  </g>
);

const Head: React.FC<{
  face: FaceSpec;
  look: number;
  talk: number;
  talking: boolean;
  blinking: boolean;
  frame: number;
}> = ({ face, look, talk, talking, blinking, frame }) => {
  const eyeDx = look * 10;
  const closed = blinking && face.eyes === 'dot';
  return (
    <g transform={`translate(${look * 8} 0) rotate(${look * 2.4} 0 200)`}>
      {/* yellow pencil tucked behind the ear */}
      <g transform="rotate(-18 -212 -190)">
        <rect
          x={-404}
          y={-210}
          width={264}
          height={40}
          rx={8}
          fill={PALETTE.mustard}
          stroke={PALETTE.ink}
          strokeWidth={14}
        />
        <rect
          x={-404}
          y={-210}
          width={42}
          height={40}
          rx={8}
          fill={PALETTE.tomato}
          stroke={PALETTE.ink}
          strokeWidth={12}
        />
        <path
          d="M -140 -210 L -92 -190 L -140 -170 Z"
          fill={PALETTE.cream}
          stroke={PALETTE.ink}
          strokeWidth={12}
        />
      </g>

      <ellipse
        cx={0}
        cy={0}
        rx={275}
        ry={245}
        fill={PALETTE.walrus}
        stroke={PALETTE.ink}
        strokeWidth={22}
      />
      <path
        d="M -100 -192 Q 0 -220 100 -192"
        fill="none"
        stroke={PALETTE.walrusDark}
        strokeWidth={14}
        strokeLinecap="round"
      />
      <path
        d="M -70 -162 Q 0 -180 70 -162"
        fill="none"
        stroke={PALETTE.walrusDark}
        strokeWidth={11}
        strokeLinecap="round"
      />

      {/* eyes */}
      {face.eyes === 'happy' ? (
        <>
          <path
            d={`M ${-105 + eyeDx - 26} -22 Q ${-105 + eyeDx} -52 ${-105 + eyeDx + 26} -22`}
            fill="none"
            stroke={PALETTE.ink}
            strokeWidth={14}
            strokeLinecap="round"
          />
          <path
            d={`M ${105 + eyeDx - 26} -22 Q ${105 + eyeDx} -52 ${105 + eyeDx + 26} -22`}
            fill="none"
            stroke={PALETTE.ink}
            strokeWidth={14}
            strokeLinecap="round"
          />
        </>
      ) : closed ? (
        <>
          <path
            d={`M ${-105 + eyeDx - 20} -30 Q ${-105 + eyeDx} -18 ${-105 + eyeDx + 20} -30`}
            fill="none"
            stroke={PALETTE.ink}
            strokeWidth={13}
            strokeLinecap="round"
          />
          <path
            d={`M ${105 + eyeDx - 20} -30 Q ${105 + eyeDx} -18 ${105 + eyeDx + 20} -30`}
            fill="none"
            stroke={PALETTE.ink}
            strokeWidth={13}
            strokeLinecap="round"
          />
        </>
      ) : (
        <>
          <ellipse cx={-105 + eyeDx} cy={-30} rx={21} ry={face.eyeRy} fill={PALETTE.ink} />
          <ellipse cx={105 + eyeDx} cy={-30} rx={21} ry={face.eyeRy} fill={PALETTE.ink} />
          <circle cx={-112 + eyeDx} cy={-38} r={7} fill={PALETTE.cream} />
          <circle cx={98 + eyeDx} cy={-38} r={7} fill={PALETTE.cream} />
        </>
      )}

      {/* bushy cream eyebrows */}
      <path
        d="M -200 -132 Q -128 -178 -42 -138"
        fill="none"
        stroke={PALETTE.moustache}
        strokeWidth={34}
        strokeLinecap="round"
        transform={`translate(0 ${face.liftL}) rotate(${face.rotL} -120 -150)`}
      />
      <path
        d="M 42 -138 Q 128 -178 200 -132"
        fill="none"
        stroke={PALETTE.moustache}
        strokeWidth={34}
        strokeLinecap="round"
        transform={`translate(0 ${face.liftR}) rotate(${face.rotR} 120 -150)`}
      />

      {/* round brass wire glasses */}
      <circle
        cx={-105}
        cy={-30}
        r={78}
        fill={PALETTE.cream}
        fillOpacity={0.22}
        stroke={PALETTE.ink}
        strokeWidth={22}
      />
      <circle
        cx={105}
        cy={-30}
        r={78}
        fill={PALETTE.cream}
        fillOpacity={0.22}
        stroke={PALETTE.ink}
        strokeWidth={22}
      />
      <path
        d="M -27 -30 L 27 -30"
        fill="none"
        stroke={PALETTE.ink}
        strokeWidth={22}
        strokeLinecap="round"
      />
      <path
        d="M -183 -34 L -260 -56 M 183 -34 L 260 -56"
        fill="none"
        stroke={PALETTE.ink}
        strokeWidth={20}
        strokeLinecap="round"
      />

      {/* nose and whisker dots */}
      <ellipse
        cx={0}
        cy={58}
        rx={36}
        ry={23}
        fill={PALETTE.walrusDark}
        stroke={PALETTE.ink}
        strokeWidth={15}
      />
      <g fill={PALETTE.ink} opacity={0.55}>
        <circle cx={-60} cy={96} r={8} />
        <circle cx={-104} cy={112} r={8} />
        <circle cx={-42} cy={128} r={8} />
        <circle cx={60} cy={96} r={8} />
        <circle cx={104} cy={112} r={8} />
        <circle cx={42} cy={128} r={8} />
      </g>

      {/* tusks under the moustache */}
      <path
        d="M -80 190 Q -95 270 -70 335 Q -45 360 -30 325 Q -25 255 -40 200 Z"
        fill={PALETTE.tusk}
        stroke={PALETTE.ink}
        strokeWidth={20}
        strokeLinejoin="round"
      />
      <path
        d="M 80 190 Q 95 270 70 335 Q 45 360 30 325 Q 25 255 40 200 Z"
        fill={PALETTE.tusk}
        stroke={PALETTE.ink}
        strokeWidth={20}
        strokeLinejoin="round"
      />

      {/* big bushy cream-white walrus moustache */}
      <path
        d="M 0 135 Q -70 75 -170 110 Q -230 145 -200 195 Q -145 240 -70 215 Q -20 205 0 165 Z"
        fill={PALETTE.moustache}
        stroke={PALETTE.ink}
        strokeWidth={22}
        strokeLinejoin="round"
      />
      <path
        d="M 0 135 Q 70 75 170 110 Q 230 145 200 195 Q 145 240 70 215 Q 20 205 0 165 Z"
        fill={PALETTE.moustache}
        stroke={PALETTE.ink}
        strokeWidth={22}
        strokeLinejoin="round"
      />

      {/* mouth */}
      {talking && (face.mouth === 'soft' || face.mouth === 'knowing' || face.mouth === 'flat') ? (
        <ellipse
          cx={0}
          cy={264}
          rx={24}
          ry={9 + 16 * talk * (0.5 + 0.5 * Math.sin(frame / 2.4))}
          fill={PALETTE.ink}
        />
      ) : face.mouth === 'soft' ? (
        <path
          d="M -52 250 Q 0 280 52 250"
          fill="none"
          stroke={PALETTE.ink}
          strokeWidth={16}
          strokeLinecap="round"
        />
      ) : face.mouth === 'knowing' ? (
        <>
          <path
            d="M -64 246 Q 0 292 70 238"
            fill="none"
            stroke={PALETTE.ink}
            strokeWidth={16}
            strokeLinecap="round"
          />
          <path
            d="M 78 226 Q 92 232 96 246"
            fill="none"
            stroke={PALETTE.ink}
            strokeWidth={11}
            strokeLinecap="round"
          />
        </>
      ) : face.mouth === 'flat' ? (
        <path
          d="M -34 258 L 34 258"
          fill="none"
          stroke={PALETTE.ink}
          strokeWidth={15}
          strokeLinecap="round"
        />
      ) : face.mouth === 'wavy' ? (
        <path
          d="M -52 258 q 13 -16 26 0 t 26 0 t 26 0"
          fill="none"
          stroke={PALETTE.ink}
          strokeWidth={14}
          strokeLinecap="round"
        />
      ) : face.mouth === 'open' ? (
        <>
          <path
            d="M -60 240 Q 0 322 60 240 Z"
            fill={PALETTE.ink}
            stroke={PALETTE.ink}
            strokeWidth={12}
            strokeLinejoin="round"
          />
          <path
            d="M -34 262 Q 0 280 34 262"
            fill="none"
            stroke={PALETTE.tomato}
            strokeWidth={9}
            strokeLinecap="round"
          />
        </>
      ) : (
        <ellipse cx={0} cy={268} rx={24} ry={30} fill={PALETTE.ink} />
      )}
    </g>
  );
};

/**
 * Wissens-Walter, the channel's walrus professor, as one SVG rig: torso,
 * flipper arms and an expressive head, posed only through props. Breathing
 * and blinking run on the frame clock.
 */
export const Walter: React.FC<WalterProps> = ({
  x,
  y,
  scale = 1,
  tilt = 0,
  flip = false,
  mood = 'dry',
  armL = 25,
  armR = 25,
  look = 0,
  talk = 0,
}) => {
  const frame = useCurrentFrame();
  const bob = Math.sin(frame / 14) * 6;
  const face = FACES[mood];
  const blinking = frame % 82 > 77;
  const talking = talk > 0.05;

  return (
    <g
      transform={`translate(${x} ${y + bob}) scale(${flip ? -scale : scale} ${scale}) rotate(${tilt})`}
    >
      <Torso />
      <Arm shoulder={SHOULDER_LEFT} angle={armL} />
      <Arm shoulder={SHOULDER_RIGHT} angle={armR} />
      <Head
        face={face}
        look={look}
        talk={talk}
        talking={talking}
        blinking={blinking}
        frame={frame}
      />
    </g>
  );
};
