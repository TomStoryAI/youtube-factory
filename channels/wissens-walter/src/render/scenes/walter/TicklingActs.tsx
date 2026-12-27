import { useCurrentFrame } from '@youtube-factory/pipeline/render/scene-time';
import type React from 'react';
import { MONO_FONT } from '../../fonts';
import { PALETTE } from '../../theme';
import { walterHands } from './motion';
import {
  ArmchairBack,
  ArmchairFront,
  BubbleFrame,
  Card,
  Feather,
  LaughFace,
  Palm,
  Ripple,
  Spark,
  WalrusSilhouette,
} from './props';
import { ramp, Stage } from './stage';
import type { ActProps } from './types';
import { Walter } from './Walter';

/** Feather whose quill tip rests on the given palm point. */
function featherOnPalm(
  palm: { x: number; y: number },
  swish: number,
  scale: number,
): { x: number; y: number; angle: number } {
  const angle = -16 + swish * 20;
  const rad = (angle * Math.PI) / 180;
  const tip = 100 * scale;
  return {
    x: palm.x - tip * -Math.sin(rad) + swish * 26,
    y: palm.y - tip * Math.cos(rad),
    angle,
  };
}

/**
 * S01 hook and S10 payoff: Walter in his teal armchair, one flipper holding
 * the open palm, the other brushing a cream feather across it. Deadpan dry on
 * the hook (with a thought bubble of feather + laughing face crossed out);
 * knowing smile and inviting tilt on the payoff (bubble: laugh, a second
 * walrus and a feather).
 */
export const TickleAct: React.FC<ActProps> = ({ props, durationInFrames }) => {
  const frame = useCurrentFrame();
  const payoff = props.payoff === true;
  const pose = { x: 540, y: 760, scale: 0.78, armL: 75, armR: 250 } as const;
  const hands = walterHands(pose);
  const palm = hands.left;
  const cycles = payoff ? 1.5 : 3;
  const swish = Math.sin(ramp(frame, 0, durationInFrames, 0, Math.PI * cycles));
  const feather = featherOnPalm(palm, swish, 0.58);

  return (
    <Stage>
      <ArmchairBack />
      <Walter
        x={pose.x}
        y={pose.y}
        scale={pose.scale}
        mood={payoff ? 'knowing' : 'dry'}
        armL={pose.armL}
        armR={pose.armR}
        look={0.35}
        talk={0.45}
        tilt={payoff ? 3 : 0}
      />
      <ArmchairFront />
      <Palm x={palm.x} y={palm.y} scale={0.62} rotate={-8} />
      <Feather x={feather.x} y={feather.y} angle={feather.angle} scale={0.58} />
      {[0, 1, 2].map((i) => {
        const t = ((frame + i * 13) % 39) / 39;
        return (
          <Ripple
            key={i}
            x={palm.x}
            y={palm.y}
            r={14 + 28 * t}
            color={PALETTE.mustard}
            width={7}
            opacity={0.5 * (1 - t)}
          />
        );
      })}

      <BubbleFrame x={690} y={452} w={245} h={190} tail="left" />
      <g transform="translate(690 452)">
        {payoff ? (
          <>
            <LaughFace x={66} y={100} r={32} />
            <WalrusSilhouette x={150} y={106} scale={0.3} />
            <Feather x={210} y={100} angle={24} scale={0.28} />
          </>
        ) : (
          <>
            <Feather x={62} y={98} angle={20} scale={0.34} />
            <LaughFace x={128} y={104} r={36} />
            <g
              transform="translate(196 68)"
              stroke={PALETTE.tomato}
              strokeWidth={14}
              strokeLinecap="round"
            >
              <line x1={-24} y1={-24} x2={24} y2={24} />
              <line x1={24} y1={-24} x2={-24} y2={24} />
            </g>
          </>
        )}
      </g>
    </Stage>
  );
};

/**
 * S02: split stage — a foreign feather tickles Walter into a big laugh on the
 * left, his own hand barely does anything on the right (bored, tiny ripple,
 * one cricket).
 */
export const TickleCompareAct: React.FC<ActProps> = ({ props, durationInFrames }) => {
  const frame = useCurrentFrame();
  const left = props.items?.[0] ?? { label: 'Fremde Finger', value: 'sofort', amount: 100 };
  const right = props.items?.[1] ?? { label: 'Eigene Hand', value: 'fast nichts', amount: 12 };
  const tickleSpeed = 0.9 + (left.amount / 100) * 0.9;

  const happyPose = { x: 265, y: 850, scale: 0.42, armL: 150, armR: 160 } as const;
  const calmPose = { x: 725, y: 870, scale: 0.42, armL: 75, armR: 255 } as const;
  const calmHands = walterHands(calmPose);
  const calmSwish = Math.sin(frame / 14) * 0.6;
  const calmFeather = featherOnPalm(calmHands.left, calmSwish, 0.32);
  const chirp = ramp(frame, durationInFrames * 0.52, durationInFrames * 0.6);
  const chirpWave = chirp * (0.6 + 0.4 * Math.sin(frame / 3.5));

  return (
    <Stage>
      {/* left card: foreign fingers */}
      <Card x={60} y={540} w={410} h={730} />
      <text
        x={265}
        y={604}
        textAnchor="middle"
        fontFamily={MONO_FONT}
        fontWeight={700}
        fontSize={30}
        fill={PALETTE.ink}
      >
        {left.label}
      </text>
      <text
        x={265}
        y={682}
        textAnchor="middle"
        fontFamily="Anton, Impact, sans-serif"
        fontSize={68}
        fill={PALETTE.tomato}
      >
        {left.value}
      </text>
      {[0, 1, 2].map((i) => {
        const t = ((frame + i * 14) % 42) / 42;
        return (
          <Ripple
            key={i}
            x={265}
            y={860}
            r={108 + 68 * t}
            color={PALETTE.tomato}
            width={10}
            opacity={0.5 * (1 - t)}
          />
        );
      })}
      <Walter
        x={happyPose.x}
        y={happyPose.y}
        scale={happyPose.scale}
        armL={happyPose.armL}
        armR={happyPose.armR}
        mood="delighted"
        look={0.4}
        tilt={Math.sin(frame / 2.2) * 4}
      />
      {/* a foreign sleeve reaches in from the card's edge */}
      <line
        x1={452}
        y1={906}
        x2={384}
        y2={886}
        stroke={PALETTE.ink}
        strokeWidth={46}
        strokeLinecap="round"
      />
      <line
        x1={452}
        y1={906}
        x2={384}
        y2={886}
        stroke={PALETTE.mustard}
        strokeWidth={30}
        strokeLinecap="round"
      />
      <circle
        cx={384}
        cy={886}
        r={24}
        fill={PALETTE.walrus}
        stroke={PALETTE.ink}
        strokeWidth={10}
      />
      <Feather x={350} y={866} angle={-132 + Math.sin(frame * tickleSpeed) * 22} scale={0.44} />
      <Spark x={150} y={770} size={20} opacity={0.5 + 0.5 * Math.sin(frame / 4)} />
      <Spark x={382} y={782} size={16} opacity={0.5 + 0.5 * Math.sin(frame / 4 + 2)} />

      {/* right card: own hand */}
      <Card x={520} y={540} w={410} h={730} />
      <text
        x={725}
        y={604}
        textAnchor="middle"
        fontFamily={MONO_FONT}
        fontWeight={700}
        fontSize={30}
        fill={PALETTE.ink}
      >
        {right.label}
      </text>
      <text
        x={725}
        y={674}
        textAnchor="middle"
        fontFamily="Anton, Impact, sans-serif"
        fontSize={52}
        fill={PALETTE.teal}
      >
        {right.value}
      </text>
      <Walter
        x={calmPose.x}
        y={calmPose.y}
        scale={calmPose.scale}
        armL={calmPose.armL}
        armR={calmPose.armR}
        mood="bored"
        look={0.25}
      />
      <Palm x={calmHands.left.x} y={calmHands.left.y} scale={0.36} rotate={-8} />
      <Feather x={calmFeather.x} y={calmFeather.y} angle={calmFeather.angle} scale={0.32} />
      <Ripple
        x={calmHands.left.x}
        y={calmHands.left.y}
        r={10 + 10 * ((frame % 40) / 40)}
        color={PALETTE.teal}
        width={5}
        opacity={0.35 * (1 - (frame % 40) / 40)}
      />
      {/* one cricket, chirping when the sound cue hits */}
      <g transform="translate(846 1206)">
        <ellipse cx={0} cy={0} rx={22} ry={13} fill={PALETTE.ink} />
        <circle cx={20} cy={-7} r={9} fill={PALETTE.ink} />
        <path
          d="M 26 -14 Q 36 -34 46 -38 M 22 -16 Q 28 -40 36 -48"
          fill="none"
          stroke={PALETTE.ink}
          strokeWidth={4}
          strokeLinecap="round"
        />
        <path
          d="M -12 8 L -26 22 M 2 10 L -4 26"
          fill="none"
          stroke={PALETTE.ink}
          strokeWidth={4}
          strokeLinecap="round"
        />
        {chirp > 0
          ? [0, 1, 2].map((i) => (
              <Ripple
                key={i}
                x={40}
                y={-10}
                r={14 + i * 12 + chirpWave * 6}
                color={PALETTE.tomato}
                width={5}
                opacity={(0.8 - i * 0.2) * chirp}
              />
            ))
          : null}
      </g>

      {/* divider */}
      <line
        x1={495}
        y1={580}
        x2={495}
        y2={1230}
        stroke={PALETTE.ink}
        strokeWidth={8}
        strokeDasharray="16 16"
        opacity={0.45}
      />
    </Stage>
  );
};

/**
 * S09: Walter strokes his own forearm/palm gently with the feather — a small
 * amused look; left bubble: gentle tingle swirl ("ein bisschen"); right
 * bubble: laughing face with a thick tomato X ("nein").
 */
export const GentleStrokeAct: React.FC<ActProps> = ({ props, durationInFrames }) => {
  const frame = useCurrentFrame();
  const gentle = props.items?.[0] ?? { label: 'Streicheln', value: 'ein bisschen', amount: 22 };
  const laugh = props.items?.[1] ?? { label: 'Lach-Kitzeln', value: 'nein', amount: 0 };
  const pose = { x: 540, y: 760, scale: 0.78, armL: 75, armR: 250 } as const;
  const hands = walterHands(pose);
  const palm = hands.left;
  const swish = Math.sin(ramp(frame, 0, durationInFrames, 0, Math.PI * 2)) * 0.7;
  const feather = featherOnPalm(palm, swish, 0.58);

  return (
    <Stage>
      <ArmchairBack />
      <Walter
        x={pose.x}
        y={pose.y}
        scale={pose.scale}
        mood="dry"
        armL={pose.armL}
        armR={pose.armR}
        look={0.15}
        talk={0.4}
      />
      <ArmchairFront />
      <Palm x={palm.x} y={palm.y} scale={0.62} rotate={-8} />
      <Feather x={feather.x} y={feather.y} angle={feather.angle} scale={0.58} />
      {[0, 1].map((i) => {
        const t = ((frame + i * 16) % 32) / 32;
        return (
          <Ripple
            key={i}
            x={palm.x}
            y={palm.y}
            r={12 + 24 * t}
            color={PALETTE.mustard}
            width={6}
            opacity={0.5 * (1 - t)}
          />
        );
      })}

      {/* left bubble: gentle stroke */}
      <BubbleFrame x={50} y={480} w={330} h={270} tail="down" />
      <g transform="translate(50 480)">
        <text
          x={165}
          y={58}
          textAnchor="middle"
          fontFamily={MONO_FONT}
          fontWeight={700}
          fontSize={30}
          fill={PALETTE.ink}
        >
          {gentle.label}
        </text>
        {[0, 1, 2].map((i) => (
          <Ripple
            key={i}
            x={165}
            y={140}
            r={26 + i * 18 + Math.sin(frame / 7 + i) * 5}
            color={PALETTE.mustard}
            width={9}
            opacity={0.9 - i * 0.18}
          />
        ))}
        <Spark x={165} y={140} size={18} color={PALETTE.mustard} />
        <text
          x={165}
          y={244}
          textAnchor="middle"
          fontFamily="Anton, Impact, sans-serif"
          fontSize={40}
          fill={PALETTE.teal}
        >
          {gentle.value}
        </text>
      </g>

      {/* right bubble: laughing face crossed out */}
      <BubbleFrame x={650} y={480} w={290} h={270} tail="down" />
      <g transform="translate(650 480)">
        <text
          x={145}
          y={58}
          textAnchor="middle"
          fontFamily={MONO_FONT}
          fontWeight={700}
          fontSize={30}
          fill={PALETTE.ink}
        >
          {laugh.label}
        </text>
        <LaughFace x={145} y={138} r={44} />
        <g
          transform="translate(145 138)"
          stroke={PALETTE.tomato}
          strokeWidth={18}
          strokeLinecap="round"
        >
          <line x1={-50} y1={-50} x2={50} y2={50} />
          <line x1={50} y1={-50} x2={-50} y2={50} />
        </g>
        <text
          x={145}
          y={246}
          textAnchor="middle"
          fontFamily="Anton, Impact, sans-serif"
          fontSize={40}
          fill={PALETTE.tomato}
        >
          {laugh.value}
        </text>
      </g>
    </Stage>
  );
};
