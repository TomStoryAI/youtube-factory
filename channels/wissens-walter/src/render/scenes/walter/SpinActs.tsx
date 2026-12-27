import { useCurrentFrame } from '@youtube-factory/pipeline/render/scene-time';
import type React from 'react';
import { CAPTION_FONT, MONO_FONT } from '../../fonts';
import { PALETTE } from '../../theme';
import { walterHands } from './motion';
import { EyeBig, RainDrop, SpinArc } from './natureProps';
import {
  ArmchairBack,
  ArmchairFront,
  Brain,
  Card,
  LabelPill,
  Pencil,
  Ripple,
  Spark,
} from './props';
import { ramp, Stage } from './stage';
import type { ActProps } from './types';
import { Walter } from './Walter';

/**
 * S01 hook and S10 payoff: Walter in the teal armchair spins inside a ring
 * of arrows; when he stops, the world around him keeps turning and his eyes
 * go wide. The payoff keeps him spinning with a knowing look.
 */
export const SpinHookAct: React.FC<ActProps> = ({ props, durationInFrames }) => {
  const frame = useCurrentFrame();
  const payoff = props.payoff === true;
  const stopAt = Math.round(durationInFrames * 0.46);
  const stopped = !payoff && frame >= stopAt;
  const spin = frame * 7;
  const spinning = payoff || !stopped;
  const tilt = spinning
    ? Math.sin(frame / 2.6) * 7
    : Math.sin((frame - stopAt) / 2) * 4 * Math.exp(-(frame - stopAt) / 8);
  const pose = { x: 540, y: 760, scale: 0.74, armL: 58, armR: 58 } as const;

  return (
    <Stage>
      <ArmchairBack />
      {[0, 1, 2, 3, 4].map((i) => {
        const a = ((spin + i * 72) * Math.PI) / 180;
        const cx = 540 + Math.cos(a) * 392;
        const cy = 900 + Math.sin(a) * 280;
        return i % 2 === 0 ? (
          <circle key={i} cx={cx} cy={cy} r={20} fill={PALETTE.tomato} opacity={0.85} />
        ) : (
          <Spark key={i} x={cx} y={cy} size={26} color={PALETTE.mustard} />
        );
      })}
      <SpinArc
        x={540}
        y={840}
        r={330}
        start={spin}
        sweep={118}
        color={PALETTE.mustard}
        width={20}
        opacity={0.85}
      />
      <SpinArc
        x={540}
        y={840}
        r={330}
        start={spin + 180}
        sweep={118}
        color={PALETTE.teal}
        width={20}
        opacity={0.85}
      />
      <Walter
        x={pose.x}
        y={pose.y}
        scale={pose.scale}
        mood={spinning ? 'delighted' : 'surprised'}
        armL={pose.armL}
        armR={pose.armR}
        tilt={tilt}
        talk={0.35}
      />
      <ArmchairFront />
    </Stage>
  );
};

/**
 * S02: inner ear with the three fluid-filled semicircular canals; bubbles
 * drift around the loops while Walter points with his pencil.
 */
export const CanalsAct: React.FC<ActProps> = ({ props }) => {
  const frame = useCurrentFrame();
  const labels = props.labels ?? ['Bogengänge', 'Flüssigkeit'];
  const pose = { x: 800, y: 1040, scale: 0.52, armL: 20, armR: 120, flip: true } as const;
  const hand = walterHands(pose).right;
  const loops = [
    { cx: 430, cy: 800, rx: 140, ry: 100, rot: -24 },
    { cx: 360, cy: 960, rx: 100, ry: 140, rot: 16 },
    { cx: 520, cy: 990, rx: 130, ry: 88, rot: 42 },
  ];
  return (
    <Stage>
      <circle cx={440} cy={1110} r={92} fill={PALETTE.tusk} stroke={PALETTE.ink} strokeWidth={20} />
      {loops.map((loop, i) => (
        <g key={i} transform={`translate(${loop.cx} ${loop.cy}) rotate(${loop.rot})`}>
          <ellipse rx={loop.rx} ry={loop.ry} fill="none" stroke={PALETTE.ink} strokeWidth={46} />
          <ellipse rx={loop.rx} ry={loop.ry} fill="none" stroke={PALETTE.teal} strokeWidth={26} />
          <ellipse
            rx={loop.rx}
            ry={loop.ry}
            fill="none"
            stroke={PALETTE.cream}
            strokeWidth={8}
            opacity={0.55}
            strokeDasharray="30 26"
            strokeDashoffset={-frame * 1.6}
          />
          {[0, 1, 2].map((b) => {
            const a = frame / 34 + b * 2.1 + i;
            return (
              <circle
                key={b}
                cx={Math.cos(a) * loop.rx}
                cy={Math.sin(a) * loop.ry}
                r={9}
                fill={PALETTE.cream}
                stroke={PALETTE.ink}
                strokeWidth={4}
              />
            );
          })}
        </g>
      ))}
      <LabelPill x={430} y={642} text={labels[0]} fill={PALETTE.teal} size={28} />
      <LabelPill
        x={430}
        y={1262}
        text={labels[1]}
        fill={PALETTE.mustard}
        color={PALETTE.ink}
        size={28}
      />
      <Walter
        x={pose.x}
        y={pose.y}
        scale={pose.scale}
        mood="focused"
        armL={pose.armL}
        armR={pose.armR}
        flip={pose.flip}
        look={-0.5}
        talk={0.4}
      />
      <Pencil x={hand.x} y={hand.y} angle={-125} scale={0.8} />
    </Stage>
  );
};

/**
 * S03: one enlarged canal ring turns; the fluid bubbles lag behind the ring
 * marker and bend the fine hair bundle in the ampulla.
 */
export const FluidLagAct: React.FC<ActProps> = ({ props, durationInFrames }) => {
  const frame = useCurrentFrame();
  const labels = props.labels ?? ['Flüssigkeit', 'Härchen'];
  const cx = 420;
  const cy = 930;
  const R = 226;
  const rot = ramp(frame, 4, durationInFrames * 0.85, 0, 110);
  const fluidRot = ramp(frame, 16, durationInFrames * 0.85 + 16, 0, 110);
  const rad = (rot * Math.PI) / 180;
  const bend = Math.sin(rad) * 40 * ramp(frame, 4, durationInFrames * 0.4);
  const pose = { x: 790, y: 1010, scale: 0.5, armL: 20, armR: 125, flip: true } as const;
  const hand = walterHands(pose).right;

  return (
    <Stage>
      <g transform={`rotate(${rot} ${cx} ${cy})`}>
        <circle cx={cx} cy={cy} r={R} fill="none" stroke={PALETTE.ink} strokeWidth={74} />
        <circle cx={cx} cy={cy} r={R} fill="none" stroke={PALETTE.tusk} strokeWidth={50} />
        <circle
          cx={cx}
          cy={cy}
          r={R}
          fill="none"
          stroke={PALETTE.mustard}
          strokeWidth={30}
          strokeDasharray="120 1320"
          strokeLinecap="round"
        />
      </g>
      <SpinArc
        x={cx}
        y={cy}
        r={R - 96}
        start={fluidRot * 1.6}
        sweep={105}
        color={PALETTE.teal}
        width={14}
        opacity={0.75}
      />
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const a = ((fluidRot - i * 60) * Math.PI) / 180 + Math.PI * 0.5;
        const wobble = Math.sin(frame / 5 + i) * 8;
        return (
          <circle
            key={i}
            cx={cx + Math.cos(a) * (R - wobble)}
            cy={cy + Math.sin(a) * (R - wobble)}
            r={15}
            fill={PALETTE.teal}
            stroke={PALETTE.ink}
            strokeWidth={7}
          />
        );
      })}
      <g transform={`translate(${cx} ${cy + R})`}>
        <rect
          x={-78}
          y={-6}
          width={156}
          height={34}
          rx={16}
          fill={PALETTE.walrusDark}
          stroke={PALETTE.ink}
          strokeWidth={12}
        />
        {[-54, -32, -10, 12, 34, 56].map((hx, i) => (
          <path
            key={hx}
            d={`M ${hx} -4 Q ${hx + bend * 0.5} -70 ${hx + bend + Math.sin(frame / 6 + i) * 6} -128`}
            fill="none"
            stroke={PALETTE.ink}
            strokeWidth={13}
            strokeLinecap="round"
          />
        ))}
        <ellipse
          cx={bend}
          cy={-134}
          rx={64}
          ry={20}
          fill={PALETTE.cream}
          opacity={0.9}
          stroke={PALETTE.ink}
          strokeWidth={9}
        />
      </g>
      <LabelPill x={750} y={760} text={labels[0]} fill={PALETTE.teal} size={28} />
      <LabelPill
        x={300}
        y={1330}
        text={labels[1]}
        fill={PALETTE.mustard}
        color={PALETTE.ink}
        size={28}
      />
      <Walter
        x={pose.x}
        y={pose.y}
        scale={pose.scale}
        mood="focused"
        armL={pose.armL}
        armR={pose.armR}
        flip={pose.flip}
        look={-0.5}
        talk={0.4}
      />
      <Pencil x={hand.x} y={hand.y} angle={-130} scale={0.8} />
    </Stage>
  );
};

/**
 * S04: the bent hair bundle sends sparks along a dashed path to the brain;
 * Walter watches from below.
 */
export const HairSignalAct: React.FC<ActProps> = ({ props }) => {
  const frame = useCurrentFrame();
  const labels = props.labels ?? ['Härchen', 'Signal'];
  const bend = 74 + Math.sin(frame / 7) * 14;
  const hairs = [180, 216, 252, 288, 324, 360, 396];
  return (
    <Stage>
      <rect
        x={140}
        y={1150}
        width={300}
        height={56}
        rx={22}
        fill={PALETTE.walrusDark}
        stroke={PALETTE.ink}
        strokeWidth={16}
      />
      {hairs.map((hx, i) => (
        <path
          key={hx}
          d={`M ${hx} 1150 Q ${hx + bend * 0.45} 990 ${hx + bend + Math.sin(frame / 6 + i * 0.8) * 8} ${840 + (i % 2) * 16}`}
          fill="none"
          stroke={PALETTE.ink}
          strokeWidth={16}
          strokeLinecap="round"
        />
      ))}
      {hairs.map((hx, i) => (
        <path
          key={`c-${hx}`}
          d={`M ${hx} 1150 Q ${hx + bend * 0.45} 990 ${hx + bend + Math.sin(frame / 6 + i * 0.8) * 8} ${840 + (i % 2) * 16}`}
          fill="none"
          stroke={PALETTE.mustard}
          strokeWidth={8}
          strokeLinecap="round"
        />
      ))}
      <ellipse
        cx={290 + bend}
        cy={826}
        rx={118}
        ry={34}
        fill={PALETTE.cream}
        opacity={0.85}
        stroke={PALETTE.ink}
        strokeWidth={12}
        transform={`rotate(8 ${290 + bend} 826)`}
      />
      <LabelPill
        x={290}
        y={1270}
        text={labels[0]}
        fill={PALETTE.mustard}
        color={PALETTE.ink}
        size={28}
      />

      <path
        d="M 470 860 Q 570 770 660 860"
        fill="none"
        stroke={PALETTE.ink}
        strokeWidth={10}
        strokeDasharray="16 16"
        opacity={0.55}
      />
      {[0, 1, 2].map((i) => {
        const t = ((frame + i * 16) % 48) / 48;
        const u = 1 - t;
        return (
          <Spark
            key={i}
            x={u * u * 470 + 2 * u * t * 570 + t * t * 660}
            y={u * u * 860 + 2 * u * t * 770 + t * t * 860}
            size={22}
            color={PALETTE.mustard}
          />
        );
      })}
      <Card x={660} y={740} w={220} h={240} />
      <Brain
        x={770}
        y={852}
        scale={0.3}
        cerebellumFill={PALETTE.mustard}
        stripFill={PALETTE.tomato}
        stripOpacity={0.4}
      />
      <LabelPill x={600} y={690} text={labels[1]} fill={PALETTE.teal} size={28} />
      <Walter
        x={540}
        y={1350}
        scale={0.45}
        mood="focused"
        armL={25}
        armR={25}
        look={0.3}
        talk={0.4}
      />
    </Stage>
  );
};

/**
 * S05: split shot — left Walter stands still; right the coffee cup still
 * swirls, just like the fluid in the inner ear.
 */
export const StillSpinningAct: React.FC<ActProps> = ({ props }) => {
  const frame = useCurrentFrame();
  const labels = props.labels ?? ['Körper: steht', 'Flüssigkeit: dreht'];
  return (
    <Stage>
      <line
        x1={500}
        y1={600}
        x2={500}
        y2={1320}
        stroke={PALETTE.ink}
        strokeWidth={8}
        strokeDasharray="16 16"
        opacity={0.45}
      />
      <LabelPill x={255} y={664} text={labels[0]} fill={PALETTE.teal} size={28} />
      <LabelPill
        x={740}
        y={664}
        text={labels[1]}
        fill={PALETTE.mustard}
        color={PALETTE.ink}
        size={28}
      />
      <Walter
        x={245}
        y={960}
        scale={0.6}
        mood="surprised"
        armL={25}
        armR={25}
        look={0.55}
        talk={0.4}
      />
      <ellipse
        cx={740}
        cy={1264}
        rx={190}
        ry={34}
        fill={PALETTE.tusk}
        stroke={PALETTE.ink}
        strokeWidth={16}
      />
      <path
        d="M 892 960 Q 986 980 976 1044 Q 964 1100 880 1096"
        fill="none"
        stroke={PALETTE.ink}
        strokeWidth={34}
        strokeLinecap="round"
      />
      <path
        d="M 892 960 Q 986 980 976 1044 Q 964 1100 880 1096"
        fill="none"
        stroke={PALETTE.cream}
        strokeWidth={16}
        strokeLinecap="round"
      />
      <rect
        x={600}
        y={880}
        width={280}
        height={340}
        rx={44}
        fill={PALETTE.cream}
        stroke={PALETTE.ink}
        strokeWidth={20}
      />
      <ellipse
        cx={740}
        cy={890}
        rx={140}
        ry={36}
        fill={PALETTE.cream}
        stroke={PALETTE.ink}
        strokeWidth={20}
      />
      <ellipse
        cx={740}
        cy={894}
        rx={114}
        ry={26}
        fill={PALETTE.walrusDark}
        stroke={PALETTE.ink}
        strokeWidth={12}
      />
      <g transform="translate(740 894)">
        {[0, 1, 2].map((i) => (
          <ellipse
            key={i}
            rx={92 - i * 24}
            ry={20 - i * 5}
            fill="none"
            stroke={PALETTE.cream}
            strokeWidth={7}
            strokeDasharray="34 22"
            strokeDashoffset={-frame * (2.4 + i)}
            opacity={0.85 - i * 0.15}
            transform={`rotate(${frame * 4 + i * 40})`}
          />
        ))}
      </g>
      <SpinArc
        x={740}
        y={1120}
        r={186}
        start={frame * 5}
        sweep={110}
        color={PALETTE.mustard}
        width={16}
        opacity={0.85}
      />
    </Stage>
  );
};

/**
 * S06: the ear card sends a turning signal to the brain, the eye card says
 * "standing still"; the brain believes the ear (check on the ear path, X on
 * the eye path).
 */
export const BrainBelievesAct: React.FC<ActProps> = ({ props }) => {
  const frame = useCurrentFrame();
  const labels = props.labels ?? ['Ohr: dreht sich', 'Auge: steht'];
  return (
    <Stage>
      <Card x={70} y={620} w={380} h={290} />
      <g transform="translate(260 742)">
        <path
          d="M -48 -44 Q -60 24 -24 50 Q 10 70 38 46 Q 62 20 44 -10 Q 28 -36 6 -38 Q -14 -40 -16 -18"
          fill="none"
          stroke={PALETTE.ink}
          strokeWidth={20}
          strokeLinecap="round"
        />
        <path
          d="M -48 -44 Q -60 24 -24 50 Q 10 70 38 46 Q 62 20 44 -10 Q 28 -36 6 -38 Q -14 -40 -16 -18"
          fill="none"
          stroke={PALETTE.teal}
          strokeWidth={10}
          strokeLinecap="round"
        />
        <SpinArc
          x={0}
          y={0}
          r={84}
          start={(frame * 6) % 360}
          sweep={90}
          color={PALETTE.mustard}
          width={12}
        />
      </g>
      <text
        x={260}
        y={872}
        textAnchor="middle"
        fontFamily={MONO_FONT}
        fontWeight={700}
        fontSize={26}
        fill={PALETTE.ink}
      >
        {labels[0]}
      </text>

      <Card x={70} y={980} w={380} h={290} />
      <g transform="translate(260 1092)">
        <path
          d="M -84 0 Q 0 -74 84 0 Q 0 74 -84 0 Z"
          fill={PALETTE.cream}
          stroke={PALETTE.ink}
          strokeWidth={16}
          strokeLinejoin="round"
        />
        <circle r={30} fill={PALETTE.teal} stroke={PALETTE.ink} strokeWidth={10} />
        <circle r={14} fill={PALETTE.ink} />
      </g>
      <text
        x={260}
        y={1228}
        textAnchor="middle"
        fontFamily={MONO_FONT}
        fontWeight={700}
        fontSize={26}
        fill={PALETTE.ink}
      >
        {labels[1]}
      </text>

      <path
        d="M 450 765 Q 600 790 640 900"
        fill="none"
        stroke={PALETTE.ink}
        strokeWidth={10}
        strokeDasharray="16 14"
        opacity={0.55}
      />
      {[0, 1, 2].map((i) => {
        const t = ((frame + i * 15) % 45) / 45;
        const u = 1 - t;
        return (
          <Spark
            key={i}
            x={u * u * 450 + 2 * u * t * 600 + t * t * 640}
            y={u * u * 765 + 2 * u * t * 790 + t * t * 900}
            size={20}
            color={PALETTE.mustard}
          />
        );
      })}
      <path
        d="M 540 800 L 556 818 L 590 776"
        fill="none"
        stroke={PALETTE.teal}
        strokeWidth={12}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M 450 1120 Q 590 1110 640 1010"
        fill="none"
        stroke={PALETTE.ink}
        strokeWidth={10}
        strokeDasharray="6 18"
        opacity={0.4}
      />
      <g
        transform="translate(530 1090)"
        stroke={PALETTE.tomato}
        strokeWidth={11}
        strokeLinecap="round"
      >
        <line x1={-15} y1={-15} x2={15} y2={15} />
        <line x1={15} y1={-15} x2={-15} y2={15} />
      </g>
      <Ripple
        x={740}
        y={950}
        r={112 + Math.sin(frame / 5) * 6}
        color={PALETTE.mustard}
        width={8}
        opacity={0.55}
      />
      <Brain
        x={740}
        y={950}
        scale={0.6}
        cerebellumFill={PALETTE.mustard}
        stripFill={PALETTE.tomato}
        stripOpacity={0.4}
      />
      <Walter x={540} y={1380} scale={0.4} mood="dry" armL={25} armR={25} look={0.3} talk={0.45} />
    </Stage>
  );
};

/**
 * S07: two big eyes replay the nystagmus: pupils drift slowly to one side,
 * then snap quickly back; the horizon behind them wobbles.
 */
export const EyeJerkAct: React.FC<ActProps> = ({ props }) => {
  const frame = useCurrentFrame();
  const labels = props.labels ?? ['langsam', 'schnell'];
  const period = 56;
  const p = (frame % period) / period;
  const pupil = p < 0.8 ? -70 + (p / 0.8) * 140 : 70 - ((p - 0.8) / 0.2) * 140;
  const sway = Math.sin(frame / 8) * 5;
  return (
    <Stage>
      <g transform={`rotate(${sway} 540 1180)`}>
        <rect
          x={-120}
          y={1160}
          width={1320}
          height={60}
          rx={24}
          fill={PALETTE.mustard}
          opacity={0.5}
        />
        <rect
          x={-120}
          y={1230}
          width={1320}
          height={40}
          rx={20}
          fill={PALETTE.teal}
          opacity={0.35}
        />
        {[160, 330, 700, 870].map((x) => (
          <rect
            key={x}
            x={x}
            y={1000}
            width={36}
            height={150}
            rx={16}
            fill={PALETTE.ink}
            opacity={0.1}
          />
        ))}
      </g>
      <EyeBig x={330} y={880} rx={140} ry={92} irisDx={pupil} />
      <EyeBig x={700} y={880} rx={140} ry={92} irisDx={pupil} />
      <SpinArc
        x={515}
        y={760}
        r={230}
        start={252}
        sweep={44}
        color={PALETTE.teal}
        width={14}
        opacity={0.85}
      />
      <SpinArc
        x={515}
        y={760}
        r={274}
        start={288}
        sweep={-44}
        color={PALETTE.tomato}
        width={18}
        opacity={0.9}
      />
      <LabelPill x={350} y={1092} text={labels[0]} fill={PALETTE.teal} size={28} />
      <LabelPill x={700} y={1092} text={labels[1]} fill={PALETTE.tomato} size={28} />
      <Walter
        x={160}
        y={1180}
        scale={0.4}
        mood="focused"
        armL={25}
        armR={25}
        look={0.5}
        talk={0.4}
      />
    </Stage>
  );
};

/**
 * S08: two draining gauges — the fluid signal in the ear drops fast (4–6 s),
 * the brain's motion memory keeps going much longer (10–20 s).
 */
export const SettleDialAct: React.FC<ActProps> = ({ props, durationInFrames }) => {
  const frame = useCurrentFrame();
  const labels = props.labels ?? ['4–6 s', '10–20 s'];
  const flow = Math.max(0, 1 - ramp(frame, 6, durationInFrames * 0.32)) ** 1.6;
  const memory = Math.max(0, 1 - ramp(frame, 6, durationInFrames * 0.96)) ** 1.2;
  return (
    <Stage>
      <Card x={70} y={620} w={410} h={580} />
      <text
        x={275}
        y={724}
        textAnchor="middle"
        fontFamily={CAPTION_FONT}
        fontSize={66}
        fill={PALETTE.teal}
      >
        {labels[0]}
      </text>
      <RainDrop x={275} y={806} scale={1.1} fill={PALETTE.teal} />
      <rect x={140} y={876} width={270} height={84} rx={42} fill={PALETTE.ink} opacity={0.14} />
      <rect
        x={140}
        y={876}
        width={Math.max(24, 270 * flow)}
        height={84}
        rx={42}
        fill={PALETTE.teal}
        stroke={PALETTE.ink}
        strokeWidth={10}
      />
      <text
        x={275}
        y={1062}
        textAnchor="middle"
        fontFamily={MONO_FONT}
        fontWeight={700}
        fontSize={26}
        fill={PALETTE.teal}
      >
        {flow > 0.08 ? 'aktiv' : 'ruhig'}
      </text>

      <Card x={600} y={620} w={330} h={580} />
      <text
        x={765}
        y={724}
        textAnchor="middle"
        fontFamily={CAPTION_FONT}
        fontSize={60}
        fill={PALETTE.tomato}
      >
        {labels[1]}
      </text>
      <Brain
        x={765}
        y={822}
        scale={0.22}
        cerebellumFill={PALETTE.mustard}
        stripFill={PALETTE.tomato}
        stripOpacity={0.4}
      />
      <rect x={660} y={900} width={210} height={72} rx={36} fill={PALETTE.ink} opacity={0.14} />
      <rect
        x={660}
        y={900}
        width={Math.max(20, 210 * memory)}
        height={72}
        rx={36}
        fill={PALETTE.tomato}
        stroke={PALETTE.ink}
        strokeWidth={10}
      />
      <text
        x={765}
        y={1040}
        textAnchor="middle"
        fontFamily={MONO_FONT}
        fontWeight={700}
        fontSize={26}
        fill={PALETTE.tomato}
      >
        {memory > 0.08 ? 'hält fest' : 'ruhig'}
      </text>

      <Walter x={540} y={1350} scale={0.44} mood="dry" armL={25} armR={25} look={0.4} talk={0.4} />
    </Stage>
  );
};

/**
 * S09: fix a mustard point — the wobble dies down, the pupil locks on; a
 * sit-down arrow over Walter and the doctor note.
 */
export const FixPointAct: React.FC<ActProps> = ({ props, durationInFrames }) => {
  const frame = useCurrentFrame();
  const labels = props.labels ?? ['Punkt fixieren', 'hinsetzen'];
  const lock = ramp(frame, 6, durationInFrames * 0.42);
  const wobble = (1 - lock) * Math.sin(frame / 4) * 46;
  const sway = (1 - lock) * Math.sin(frame / 8) * 6;
  return (
    <Stage>
      <g transform={`rotate(${sway} 540 1180)`}>
        <rect
          x={-120}
          y={1130}
          width={1320}
          height={54}
          rx={22}
          fill={PALETTE.mustard}
          opacity={0.45}
        />
        <rect
          x={-120}
          y={1194}
          width={1320}
          height={38}
          rx={18}
          fill={PALETTE.teal}
          opacity={0.32}
        />
      </g>
      <EyeBig x={430} y={860} rx={150} ry={100} irisDx={52 + wobble} />
      <circle
        cx={800}
        cy={860}
        r={30}
        fill={PALETTE.mustard}
        stroke={PALETTE.ink}
        strokeWidth={14}
      />
      {[0, 1].map((i) => (
        <Ripple
          key={i}
          x={800}
          y={860}
          r={48 + i * 26 + Math.sin(frame / 6 + i) * 5}
          color={PALETTE.mustard}
          width={8}
          opacity={0.75 - i * 0.25}
        />
      ))}
      <LabelPill
        x={800}
        y={730}
        text={labels[0]}
        fill={PALETTE.mustard}
        color={PALETTE.ink}
        size={28}
      />
      <line
        x1={430 + 52 + wobble}
        y1={860}
        x2={770}
        y2={860}
        stroke={PALETTE.tomato}
        strokeWidth={8}
        strokeDasharray="14 14"
        opacity={0.7 * lock + 0.15}
      />
      <LabelPill x={170} y={1100} text={labels[1]} fill={PALETTE.teal} size={28} />
      <path
        d={`M 170 1140 L 170 ${1168 + Math.sin(frame / 5) * 6}`}
        stroke={PALETTE.teal}
        strokeWidth={14}
        strokeLinecap="round"
      />
      <path
        d="M 140 1196 L 170 1236 L 200 1196"
        fill="none"
        stroke={PALETTE.teal}
        strokeWidth={14}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Walter
        x={170}
        y={1350}
        scale={0.42}
        mood="knowing"
        armL={25}
        armR={25}
        look={0.5}
        talk={0.4}
      />
    </Stage>
  );
};
