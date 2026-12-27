import { useCurrentFrame } from '@youtube-factory/pipeline/render/scene-time';
import type React from 'react';
import { MONO_FONT } from '../../fonts';
import { PALETTE } from '../../theme';
import { walterHands } from './motion';
import {
  BRAIN_CEREBELLUM,
  BRAIN_COMMAND,
  BRAIN_STRIP,
  Brain,
  BubbleFrame,
  brainPoint,
  Card,
  Dial,
  Feather,
  Knob,
  LabelPill,
  Palm,
  Pencil,
  Ripple,
  Spark,
  WalrusSilhouette,
} from './props';
import { ramp, Stage } from './stage';
import type { ActProps } from './types';
import { Walter } from './Walter';

interface Point {
  x: number;
  y: number;
}

function quad(p0: Point, ctrl: Point, p1: Point, t: number): Point {
  const u = 1 - t;
  return {
    x: u * u * p0.x + 2 * u * t * ctrl.x + t * t * p1.x,
    y: u * u * p0.y + 2 * u * t * ctrl.y + t * t * p1.y,
  };
}

function cubic(p0: Point, c1: Point, c2: Point, p1: Point, t: number): Point {
  const u = 1 - t;
  return {
    x: u ** 3 * p0.x + 3 * u * u * t * c1.x + 3 * u * t * t * c2.x + t ** 3 * p1.x,
    y: u ** 3 * p0.y + 3 * u * u * t * c1.y + 3 * u * t * t * c2.y + t ** 3 * p1.y,
  };
}

function easeInOut(t: number): number {
  return t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
}

/**
 * S03: side-profile brain diagram; a glowing mustard copy of the movement
 * command zips along a dashed path from the front of the brain into the
 * cerebellum, while Walter points at it with his pencil.
 */
export const BrainCopyAct: React.FC<ActProps> = ({ props, durationInFrames }) => {
  const frame = useCurrentFrame();
  const brainPose = { x: 600, y: 940, scale: 0.88 };
  const start = brainPoint(brainPose, BRAIN_COMMAND);
  const target = brainPoint(brainPose, BRAIN_CEREBELLUM);
  const ctrl = { x: 760, y: 680 };
  const tRaw = ramp(frame, 12, durationInFrames * 0.72);
  const t = easeInOut(tRaw);
  const token = quad(start, ctrl, target, t);
  const glow = ramp(frame, durationInFrames * 0.72, durationInFrames * 0.72 + 12);
  const arrived = tRaw >= 0.999;

  const walterPose = { x: 190, y: 840, scale: 0.58, armL: 15, armR: 120 } as const;
  const hand = walterHands(walterPose).right;

  return (
    <Stage>
      {/* dashed route */}
      <path
        d={`M ${start.x} ${start.y} Q ${ctrl.x} ${ctrl.y} ${target.x} ${target.y}`}
        fill="none"
        stroke={PALETTE.ink}
        strokeWidth={10}
        strokeDasharray="16 16"
        strokeLinecap="round"
        opacity={0.55}
      />
      <Brain
        x={brainPose.x}
        y={brainPose.y}
        scale={brainPose.scale}
        cerebellumFill={PALETTE.mustard}
        stripFill={PALETTE.tomato}
        stripOpacity={0.35}
      />
      {/* arrival pulse on the cerebellum */}
      {glow > 0 && glow < 1 ? (
        <Ripple
          x={target.x}
          y={target.y}
          r={70 + 80 * glow}
          color={PALETTE.mustard}
          width={12}
          opacity={1 - glow}
        />
      ) : null}
      {arrived ? (
        <Ripple
          x={target.x}
          y={target.y}
          r={82 + Math.sin(frame / 5) * 6}
          color={PALETTE.tomato}
          width={8}
          opacity={0.8}
        />
      ) : null}

      {/* command, copy and target labels */}
      <LabelPill x={430} y={716} text={props.command ?? 'Bewegung'} fill={PALETTE.teal} size={30} />
      <LabelPill
        x={target.x - 10}
        y={target.y + 132}
        text={props.target ?? 'Kleinhirn'}
        fill={PALETTE.mustard}
        color={PALETTE.ink}
        size={30}
      />

      {/* the glowing copy token */}
      {frame >= 10 ? (
        <g>
          {[0.05, 0.1].map((lag) =>
            t - lag > 0 ? (
              <circle
                key={lag}
                cx={quad(start, ctrl, target, t - lag).x}
                cy={quad(start, ctrl, target, t - lag).y}
                r={16 - lag * 80}
                fill={PALETTE.mustard}
                opacity={0.35}
              />
            ) : null,
          )}
          <g transform={`translate(${token.x} ${token.y})`}>
            <circle r={40} fill={PALETTE.mustard} stroke={PALETTE.ink} strokeWidth={14} />
            <path
              d="M -15 10 L 0 -13 L 15 10"
              fill="none"
              stroke={PALETTE.ink}
              strokeWidth={10}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
          <LabelPill
            x={token.x}
            y={token.y - 72}
            text={props.copy ?? 'Kopie'}
            fill={PALETTE.ink}
            color={PALETTE.cream}
            size={26}
          />
        </g>
      ) : null}

      <Walter
        x={walterPose.x}
        y={walterPose.y}
        scale={walterPose.scale}
        mood="focused"
        armL={walterPose.armL}
        armR={walterPose.armR}
        look={0.6}
        talk={0.4}
      />
      <Pencil x={hand.x} y={hand.y} angle={-34} scale={0.85} />
    </Stage>
  );
};

/**
 * S04: the cerebellum as a tiny control desk — retro time dial on the left,
 * palm map with a converging crosshair on the right, a dashed prediction
 * arrow between them; Walter points with his pencil.
 */
export const CerebellumDeskAct: React.FC<ActProps> = ({ props, durationInFrames }) => {
  const frame = useCurrentFrame();
  const walterPose = { x: 175, y: 850, scale: 0.56, armL: 15, armR: 112 } as const;
  const hand = walterHands(walterPose).right;

  const sweep = Math.sin(ramp(frame, 0, durationInFrames, 0, Math.PI * 2)) * 95;
  const converge = easeInOut(ramp(frame, 6, durationInFrames * 0.55));
  const crossX = 775 + (1 - converge) * 40;
  const crossY = 985 - (1 - converge) * 34;
  const arrowProgress = easeInOut(ramp(frame, 8, durationInFrames * 0.5));

  return (
    <Stage>
      {/* control desk */}
      <rect
        x={330}
        y={1130}
        width={610}
        height={74}
        rx={24}
        fill={PALETTE.teal}
        stroke={PALETTE.ink}
        strokeWidth={18}
      />
      <rect
        x={372}
        y={1204}
        width={526}
        height={150}
        rx={26}
        fill={PALETTE.tealDark}
        stroke={PALETTE.ink}
        strokeWidth={18}
      />
      <circle cx={430} cy={1280} r={12} fill={PALETTE.mustard} />
      <circle cx={470} cy={1280} r={12} fill={PALETTE.tomato} />
      <circle cx={510} cy={1280} r={12} fill={PALETTE.cream} />

      {/* retro time dial */}
      <Dial x={480} y={990} r={105} angle={sweep} />
      <LabelPill
        x={480}
        y={842}
        text={props.when ?? 'wann?'}
        fill={PALETTE.mustard}
        color={PALETTE.ink}
        size={30}
      />

      {/* palm map card */}
      <Card x={635} y={820} w={280} h={310} />
      <text
        x={775}
        y={866}
        textAnchor="middle"
        fontFamily={MONO_FONT}
        fontWeight={700}
        fontSize={28}
        fill={PALETTE.ink}
      >
        {props.where ?? 'wo?'}
      </text>
      <Palm x={775} y={990} scale={0.72} rotate={-8} tint={PALETTE.teal} />
      {/* dashed map axes and converging crosshair */}
      <line
        x1={662}
        y1={990}
        x2={888}
        y2={990}
        stroke={PALETTE.ink}
        strokeWidth={5}
        strokeDasharray="10 12"
        opacity={0.4}
      />
      <line
        x1={775}
        y1={880}
        x2={775}
        y2={1105}
        stroke={PALETTE.ink}
        strokeWidth={5}
        strokeDasharray="10 12"
        opacity={0.4}
      />
      <g transform={`translate(${crossX} ${crossY})`}>
        <Ripple x={0} y={0} r={34} color={PALETTE.tomato} width={9} />
        <line
          x1={-52}
          y1={0}
          x2={52}
          y2={0}
          stroke={PALETTE.tomato}
          strokeWidth={8}
          strokeLinecap="round"
        />
        <line
          x1={0}
          y1={-52}
          x2={0}
          y2={52}
          stroke={PALETTE.tomato}
          strokeWidth={8}
          strokeLinecap="round"
        />
        <circle r={7} fill={PALETTE.tomato} />
      </g>

      {/* dashed prediction arrow from the dial to the map */}
      <defs>
        <clipPath id="walter-pred-arrow">
          <rect x={580} y={900} width={110 * arrowProgress} height={140} />
        </clipPath>
      </defs>
      <g clipPath="url(#walter-pred-arrow)">
        <path
          d="M 590 985 Q 628 936 668 964"
          fill="none"
          stroke={PALETTE.tomato}
          strokeWidth={12}
          strokeDasharray="14 12"
          strokeLinecap="round"
        />
        <path
          d="M 660 948 L 686 968 L 656 982"
          fill="none"
          stroke={PALETTE.tomato}
          strokeWidth={12}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
      <LabelPill
        x={650}
        y={720}
        text={props.prediction ?? 'Vorhersage'}
        fill={PALETTE.teal}
        size={30}
      />

      <Walter
        x={walterPose.x}
        y={walterPose.y}
        scale={walterPose.scale}
        mood="focused"
        armL={walterPose.armL}
        armR={walterPose.armR}
        look={0.6}
        talk={0.4}
      />
      <Pencil x={hand.x} y={hand.y} angle={-32} scale={0.85} />
    </Stage>
  );
};

/**
 * S05: Walter twists a big retro volume knob down; the tap wave shrinks on
 * its way to the touch card; thought bubble: walrus silhouette "Das bin ich".
 */
export const VolumeKnobAct: React.FC<ActProps> = ({ props, durationInFrames }) => {
  const frame = useCurrentFrame();
  const from = props.from ?? 85;
  const to = props.to ?? 20;
  const turn = easeInOut(ramp(frame, 8, durationInFrames * 0.62));
  const value = from + (to - from) * turn;
  const walterPose = { x: 185, y: 850, scale: 0.56, armL: 15, armR: 100 - turn * 12 } as const;

  return (
    <Stage>
      <Knob x={520} y={930} r={160} value={value} />

      {/* shrinking signal along the way to the touch card */}
      <line
        x1={682}
        y1={930}
        x2={770}
        y2={930}
        stroke={PALETTE.ink}
        strokeWidth={8}
        strokeDasharray="14 14"
        opacity={0.5}
      />
      {[0, 1, 2].map((i) => {
        const t = ((frame + i * 14) % 42) / 42;
        return (
          <Ripple
            key={i}
            x={682 + 86 * t}
            y={930}
            r={34 - 20 * t}
            color={PALETTE.mustard}
            width={6}
            opacity={0.9 * (1 - t)}
          />
        );
      })}
      <Card x={770} y={840} w={160} h={200} />
      <rect
        x={796}
        y={878}
        width={108}
        height={124}
        rx={26}
        fill={PALETTE.tomato}
        stroke={PALETTE.ink}
        strokeWidth={14}
      />
      {[
        [824, 916],
        [852, 946],
        [878, 912],
        [840, 972],
      ].map(([cx, cy]) => (
        <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={7} fill={PALETTE.cream} opacity={0.7} />
      ))}

      {/* thought bubble: the walrus silhouette */}
      <BubbleFrame x={655} y={470} w={280} h={210} tail="down" />
      <WalrusSilhouette x={145 + 655} y={84 + 470} scale={0.5} />
      <text
        x={795}
        y={648}
        textAnchor="middle"
        fontFamily={MONO_FONT}
        fontWeight={700}
        fontSize={30}
        fill={PALETTE.ink}
      >
        {props.knowLabel ?? 'Das bin ich'}
      </text>

      <Walter
        x={walterPose.x}
        y={walterPose.y}
        scale={walterPose.scale}
        mood="knowing"
        armL={walterPose.armL}
        armR={walterPose.armR}
        look={0.5}
        talk={0.4}
      />
    </Stage>
  );
};

/**
 * S07: cerebellum and touch strip joined by a thick glowing mustard cable,
 * sparks running along it (strength drives the thickness); below, a palm with
 * a tiny swirl; Walter nods dryly.
 */
export const CableLinkAct: React.FC<ActProps> = ({ props }) => {
  const frame = useCurrentFrame();
  const brainPose = { x: 540, y: 880, scale: 0.84 };
  const cer = brainPoint(brainPose, BRAIN_CEREBELLUM);
  const strip = brainPoint(brainPose, BRAIN_STRIP);
  const c1 = { x: 930, y: 1000 };
  const c2 = { x: 940, y: 700 };
  const strength = props.strength ?? 60;
  const cable = 14 + (strength / 100) * 22;
  const pathD = `M ${cer.x} ${cer.y} C ${c1.x} ${c1.y} ${c2.x} ${c2.y} ${strip.x} ${strip.y}`;

  return (
    <Stage>
      {/* cable behind the brain, glowing outer + solid core */}
      <path
        d={pathD}
        fill="none"
        stroke={PALETTE.mustard}
        strokeWidth={cable + 30}
        strokeLinecap="round"
        opacity={0.3}
      />
      <path
        d={pathD}
        fill="none"
        stroke={PALETTE.ink}
        strokeWidth={cable + 22}
        strokeLinecap="round"
      />
      <path
        d={pathD}
        fill="none"
        stroke={PALETTE.mustard}
        strokeWidth={cable}
        strokeLinecap="round"
      />
      <path
        d={pathD}
        fill="none"
        stroke={PALETTE.cream}
        strokeWidth={4}
        strokeDasharray="12 26"
        strokeDashoffset={-frame * 3}
        strokeLinecap="round"
        opacity={0.6}
      />

      <Brain
        x={brainPose.x}
        y={brainPose.y}
        scale={brainPose.scale}
        cerebellumFill={PALETTE.mustard}
        stripFill={PALETTE.tomato}
        stripOpacity={1}
      />

      {/* sparks travelling along the cable */}
      {[0, 1, 2, 3, 4].map((i) => {
        const u = ((frame * 1.4 + i * 17) % 85) / 85;
        const p = cubic(cer, c1, c2, strip, u);
        return (
          <Spark
            key={i}
            x={p.x}
            y={p.y}
            size={18 + 4 * Math.sin(frame / 3 + i)}
            color={i % 2 === 0 ? PALETTE.cream : PALETTE.tomato}
            opacity={0.95}
          />
        );
      })}

      <LabelPill
        x={565}
        y={632}
        text={props.touch ?? 'Tastzentrum'}
        fill={PALETTE.tomato}
        size={30}
      />

      {/* palm with a tiny swirl */}
      <Palm x={540} y={1300} scale={1} rotate={-4} />
      {[0, 1].map((i) => {
        const radius = 20 + (1 - strength / 100) * 40 + i * 16 + Math.sin(frame / 6 + i) * 4;
        return (
          <Ripple
            key={i}
            x={540}
            y={1296}
            r={radius}
            color={PALETTE.mustard}
            width={8}
            opacity={0.85 - i * 0.25}
          />
        );
      })}
      <Spark x={540} y={1296} size={16} color={PALETTE.mustard} />

      <Walter
        x={165}
        y={1220}
        scale={0.54}
        mood="dry"
        armL={20}
        armR={15}
        look={0.5}
        talk={0.4}
        tilt={2 + Math.sin(frame / 8) * 2.4}
      />
    </Stage>
  );
};

/**
 * S08: Walter at the retro lab table. The feather leaves his palm; a dashed
 * arc and a sweeping time dial mark the 200 ms delay; then the touch arrives
 * late as a double ripple wave and Walter's eyes widen in surprise.
 */
export const DelayArcAct: React.FC<ActProps> = ({ props, durationInFrames }) => {
  const frame = useCurrentFrame();
  const delayMs = props.delayMs ?? 200;
  const items = props.items ?? [
    { label: 'sofort', value: 'kaum Kitzel', amount: 15 },
    { label: '200 ms später', value: 'kitzliger', amount: 100 },
  ];
  const arrival = Math.round(durationInFrames * 0.62);
  const arrived = frame >= arrival;

  const pose = { x: 540, y: 800, scale: 0.68, armL: 70, armR: 270 } as const;
  const hands = walterHands(pose);
  const palm = hands.left;

  const lift = ramp(frame, durationInFrames * 0.12, durationInFrames * 0.3);
  const swishSpeed = arrived ? 0.9 : 0.35;
  const swish = Math.sin(frame * swishSpeed) * (arrived ? 32 : 13);
  const angle = -16 + swish * 0.7;
  const rad = (angle * Math.PI) / 180;
  const feather = {
    x: palm.x + 50 * Math.sin(rad) + swish + lift * 78,
    y: palm.y - 50 * Math.cos(rad) - lift * 16,
    angle,
  };

  const needle = -120 + 240 * easeInOut(ramp(frame, durationInFrames * 0.12, arrival));
  const early =
    ramp(frame, 2, 8) * (1 - ramp(frame, durationInFrames * 0.22, durationInFrames * 0.32));
  const tA = ramp(frame, arrival, arrival + 26);
  const late = ramp(frame, arrival, arrival + 6);

  return (
    <Stage>
      {/* big dashed arc: the delayed path */}
      <path
        d="M 590 1128 C 640 840 840 690 900 800 C 950 900 920 1060 840 1110 C 780 1146 660 1150 590 1128"
        fill="none"
        stroke={PALETTE.ink}
        strokeWidth={12}
        strokeDasharray="18 18"
        strokeDashoffset={-frame * 1.5}
        strokeLinecap="round"
        opacity={0.6}
      />

      {/* time dial counting the delay */}
      <Dial x={820} y={810} r={76} angle={needle} />
      <text
        x={820}
        y={956}
        textAnchor="middle"
        fontFamily={MONO_FONT}
        fontWeight={700}
        fontSize={30}
        fill={PALETTE.ink}
      >
        {delayMs} ms
      </text>

      <Walter
        x={pose.x}
        y={pose.y}
        scale={pose.scale}
        mood={arrived ? 'surprised' : 'dry'}
        armL={pose.armL}
        armR={pose.armR}
        look={0.4}
        talk={0.4}
      />

      {/* retro lab table in front */}
      <rect
        x={50}
        y={1120}
        width={890}
        height={130}
        rx={30}
        fill={PALETTE.teal}
        stroke={PALETTE.ink}
        strokeWidth={20}
      />
      <rect
        x={80}
        y={1250}
        width={830}
        height={56}
        rx={20}
        fill={PALETTE.tealDark}
        stroke={PALETTE.ink}
        strokeWidth={16}
      />

      <Palm x={palm.x} y={palm.y} scale={0.72} rotate={-8} />
      <Feather x={feather.x} y={feather.y} angle={feather.angle} scale={0.5} />

      {/* first touch: small wave */}
      {frame < durationInFrames * 0.3 ? (
        <Ripple
          x={palm.x}
          y={palm.y}
          r={16 + 42 * ramp(frame, 2, durationInFrames * 0.3)}
          color={PALETTE.mustard}
          width={8}
          opacity={0.85 * (1 - ramp(frame, 2, durationInFrames * 0.3))}
        />
      ) : null}

      {/* delayed touch: double ripple wave */}
      {arrived ? (
        <>
          <Ripple
            x={palm.x}
            y={palm.y}
            r={26 + 160 * tA}
            color={PALETTE.tomato}
            width={14}
            opacity={1 - tA}
          />
          {tA > 0.2 ? (
            <Ripple
              x={palm.x}
              y={palm.y}
              r={26 + 160 * (tA - 0.2)}
              color={PALETTE.mustard}
              width={12}
              opacity={0.95 * (1 - tA)}
            />
          ) : null}
          <Spark
            x={palm.x - 96}
            y={palm.y - 60}
            size={24}
            opacity={1 - ramp(frame, arrival + 12, arrival + 30)}
          />
          <Spark
            x={palm.x + 92}
            y={palm.y - 78}
            size={18}
            opacity={1 - ramp(frame, arrival + 12, arrival + 30)}
          />
        </>
      ) : null}

      <g opacity={early}>
        <LabelPill x={540} y={1420} text={items[0].value} fill={PALETTE.teal} size={28} />
      </g>
      {arrived ? (
        <g opacity={late}>
          <LabelPill x={760} y={1430} text={items[1].value} fill={PALETTE.tomato} size={32} />
        </g>
      ) : null}
    </Stage>
  );
};
