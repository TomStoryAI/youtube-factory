import { useCurrentFrame } from '@youtube-factory/pipeline/render/scene-time';
import type React from 'react';
import { CAPTION_FONT } from '../../fonts';
import { PALETTE } from '../../theme';
import { walterHands } from './motion';
import { Bacterium, Cloud, GeosminToken, RainDrop } from './natureProps';
import { Card, Clipboard, LabelPill, Pencil, Ripple, Spark } from './props';
import { ramp, Stage } from './stage';
import type { ActProps } from './types';
import { Walter } from './Walter';

const DROPS = [
  { x: 620, phase: 0 },
  { x: 668, phase: 14 },
  { x: 712, phase: 27 },
  { x: 756, phase: 6 },
  { x: 800, phase: 21 },
  { x: 846, phase: 33 },
  { x: 884, phase: 10 },
  { x: 730, phase: 38 },
];
const SCENTS = [620, 690, 760, 830];
const SOIL_PORES: Array<[number, number, number]> = [
  [130, 1250, 9],
  [180, 1340, 7],
  [260, 1290, 10],
  [330, 1380, 6],
  [420, 1260, 8],
  [500, 1350, 9],
  [590, 1280, 7],
  [680, 1370, 10],
  [760, 1260, 8],
  [830, 1340, 7],
  [890, 1250, 9],
  [230, 1205, 6],
  [640, 1205, 6],
];

/**
 * S01 hook and S10 payoff: Walter under a tomato umbrella sniffing the rain;
 * a cloud rains onto dry soil and scent waves rise. Payoff adds drifting
 * bacteria dots and sparks in the scent.
 */
export const RainHookAct: React.FC<ActProps> = ({ props }) => {
  const frame = useCurrentFrame();
  const payoff = props.payoff === true;
  const pose = { x: 285, y: 1010, scale: 0.72, armL: 150, armR: 35 } as const;
  const hand = walterHands(pose).left;

  return (
    <Stage>
      <Cloud x={760} y={640} scale={0.85} />
      <rect
        x={480}
        y={1330}
        width={450}
        height={72}
        rx={18}
        fill={PALETTE.walrusDark}
        stroke={PALETTE.ink}
        strokeWidth={18}
      />
      <ellipse cx={690} cy={1340} rx={70} ry={12} fill={PALETTE.teal} opacity={0.55} />

      {DROPS.map((drop, i) => {
        const t = ((frame + drop.phase) % 40) / 40;
        const y = 706 + t * 610;
        const opacity = t < 0.86 ? 1 : (1 - t) / 0.14;
        return <RainDrop key={i} x={drop.x} y={y} scale={0.9} opacity={opacity} />;
      })}

      {SCENTS.map((x, i) => {
        const wobble = Math.sin(frame / 9 + i * 1.7) * 10;
        const opacity = 0.5 + 0.3 * Math.sin(frame / 8 + i);
        return (
          <path
            key={x}
            d={`M ${x + wobble} 1320 q 16 -34 0 -68 t 0 -68 t 0 -68`}
            fill="none"
            stroke={i % 2 === 0 ? PALETTE.mustard : PALETTE.teal}
            strokeWidth={12}
            strokeLinecap="round"
            opacity={opacity}
            strokeDasharray="24 18"
          />
        );
      })}
      {payoff
        ? Array.from({ length: 6 }, (_, i) => {
            const t = ((frame + i * 13) % 72) / 72;
            return (
              <circle
                key={i}
                cx={700 + Math.sin(i * 2.1 + t * 5) * 130}
                cy={1280 - t * 430}
                r={8}
                fill={i % 2 === 0 ? PALETTE.teal : PALETTE.tomato}
                opacity={1 - t}
              />
            );
          })
        : null}
      {payoff ? <Spark x={690} y={960} size={26} color={PALETTE.mustard} /> : null}

      <line
        x1={hand.x}
        y1={hand.y}
        x2={hand.x}
        y2={750}
        stroke={PALETTE.ink}
        strokeWidth={12}
        strokeLinecap="round"
      />
      <path
        d={`M ${hand.x - 165} 760 Q ${hand.x} 600 ${hand.x + 165} 760 Z`}
        fill={PALETTE.tomato}
        stroke={PALETTE.ink}
        strokeWidth={18}
        strokeLinejoin="round"
      />
      <path
        d={`M ${hand.x - 84} 760 Q ${hand.x - 70} 668 ${hand.x} 640 Q ${hand.x + 70} 668 ${hand.x + 84} 760`}
        fill="none"
        stroke={PALETTE.ink}
        strokeWidth={9}
        opacity={0.5}
      />
      <circle cx={hand.x} cy={666} r={14} fill={PALETTE.ink} />

      <Walter
        x={pose.x}
        y={pose.y}
        scale={pose.scale}
        mood={payoff ? 'knowing' : 'dry'}
        armL={pose.armL}
        armR={pose.armR}
        look={0.55}
        talk={0.45}
      />
    </Stage>
  );
};

/**
 * S02: soil cross-section with Streptomyces filaments; geosmin tokens rise
 * from the soil through the smell trail to Walter's sniffing nose.
 */
export const GeosminSourceAct: React.FC<ActProps> = ({ props }) => {
  const frame = useCurrentFrame();
  const labels = props.labels ?? ['Streptomyces', 'Geosmin'];
  return (
    <Stage>
      <Card x={100} y={620} w={540} h={640} fill={PALETTE.walrusDark} />
      <path
        d="M 132 700 L 608 700"
        stroke={PALETTE.cream}
        strokeWidth={14}
        strokeLinecap="round"
        opacity={0.5}
      />
      <Bacterium
        x={230}
        y={980}
        scale={0.8}
        rotate={8}
        color={PALETTE.cream}
        sporeColor={PALETTE.mustard}
      />
      <Bacterium
        x={360}
        y={1120}
        scale={0.7}
        rotate={-14}
        color={PALETTE.teal}
        sporeColor={PALETTE.mustard}
      />
      <Bacterium
        x={230}
        y={1170}
        scale={0.55}
        rotate={20}
        color={PALETTE.cream}
        sporeColor={PALETTE.tomato}
      />
      <LabelPill x={238} y={1232} text={labels[0]} fill={PALETTE.teal} size={26} />

      {[0, 1, 2, 3, 4].map((i) => {
        const t = ((frame + i * 19) % 95) / 95;
        const x = 420 + Math.sin(t * 6 + i * 1.4) * 46 + (i % 2 ? 22 : -12);
        const y = 1120 - t * 470;
        const opacity = t < 0.85 ? 1 : (1 - t) / 0.15;
        return <GeosminToken key={i} x={x} y={y} scale={0.84} opacity={opacity} />;
      })}
      <LabelPill
        x={430}
        y={668}
        text={labels[1]}
        fill={PALETTE.mustard}
        color={PALETTE.ink}
        size={28}
      />

      <path
        d="M 560 730 Q 668 770 710 900"
        fill="none"
        stroke={PALETTE.teal}
        strokeWidth={10}
        strokeDasharray="14 16"
        strokeDashoffset={-frame * 2.4}
        strokeLinecap="round"
        opacity={0.6}
      />
      <Walter x={785} y={1030} scale={0.54} mood="dry" look={-0.6} talk={0.4} />
      {[0, 1].map((i) => (
        <Ripple
          key={i}
          x={764}
          y={1048}
          r={18 + i * 16 + Math.sin(frame / 7 + i) * 5}
          color={PALETTE.teal}
          width={7}
          opacity={0.7 - i * 0.2}
        />
      ))}
    </Stage>
  );
};

/**
 * S03: magnifier close-up of Streptomyces filaments; spore chains grow and
 * release geosmin tokens while Walter points with his pencil.
 */
export const StreptoSporesAct: React.FC<ActProps> = ({ props, durationInFrames }) => {
  const frame = useCurrentFrame();
  const labels = props.labels ?? ['Sporen', 'Geosmin'];
  const grow = Math.floor(ramp(frame, 6, durationInFrames * 0.62, 0, 8));
  const pose = { x: 790, y: 1020, scale: 0.56, armL: 20, armR: 110, flip: true } as const;
  const hand = walterHands(pose).right;

  return (
    <Stage>
      <line
        x1={610}
        y1={1120}
        x2={720}
        y2={1270}
        stroke={PALETTE.ink}
        strokeWidth={46}
        strokeLinecap="round"
      />
      <line
        x1={610}
        y1={1120}
        x2={720}
        y2={1270}
        stroke={PALETTE.mustard}
        strokeWidth={26}
        strokeLinecap="round"
      />
      <circle
        cx={420}
        cy={930}
        r={262}
        fill={PALETTE.cream}
        stroke={PALETTE.ink}
        strokeWidth={26}
      />
      <circle cx={420} cy={930} r={234} fill={PALETTE.tusk} />
      <Bacterium
        x={320}
        y={990}
        scale={1.05}
        rotate={-6}
        color={PALETTE.teal}
        sporeColor={PALETTE.mustard}
        visibleSpores={grow}
      />
      <Bacterium
        x={370}
        y={1070}
        scale={0.88}
        rotate={18}
        color={PALETTE.mustard}
        sporeColor={PALETTE.tomato}
        visibleSpores={grow}
      />
      <Bacterium
        x={300}
        y={860}
        scale={0.72}
        rotate={-28}
        color={PALETTE.teal}
        sporeColor={PALETTE.mustard}
        visibleSpores={grow}
      />
      <LabelPill x={340} y={1284} text={labels[0]} fill={PALETTE.tomato} size={28} />

      {[0, 1, 2, 3].map((i) => {
        const t = ((frame + i * 20) % 90) / 90;
        const x = 540 + t * 170 + Math.sin(t * 5 + i) * 16;
        const y = 920 - t * 120 + Math.sin(t * 4 + i * 2) * 12;
        const opacity = t < 0.85 ? 1 : (1 - t) / 0.15;
        return <GeosminToken key={i} x={x} y={y} scale={0.8} opacity={opacity} />;
      })}
      <LabelPill
        x={636}
        y={748}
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
      <Pencil x={hand.x} y={hand.y} angle={-114} scale={0.8} />
    </Stage>
  );
};

/**
 * S04: big walrus nose on the left, teaspoon and 200 Olympic pools on the
 * right; geosmin tokens stream into the nose past the 4 ng/L badge.
 */
export const NoseSpoonAct: React.FC<ActProps> = ({ props }) => {
  const frame = useCurrentFrame();
  const labels = props.labels ?? ['4 ng/L', '1 Teelöffel', '200 Olympia-Becken'];
  return (
    <Stage>
      <Card x={70} y={610} w={400} h={500} />
      <path
        d="M 250 670 Q 214 780 182 860 Q 150 930 190 976 Q 226 1006 270 984 Q 314 1006 350 976 Q 390 930 358 860 Q 326 780 290 670 Z"
        fill={PALETTE.walrus}
        stroke={PALETTE.ink}
        strokeWidth={20}
        strokeLinejoin="round"
      />
      <ellipse cx={234} cy={946} rx={26} ry={16} fill={PALETTE.ink} />
      <ellipse cx={306} cy={946} rx={26} ry={16} fill={PALETTE.ink} />
      <path
        d="M 200 1000 Q 140 1010 104 1052 M 340 1000 Q 400 1010 436 1052"
        fill="none"
        stroke={PALETTE.moustache}
        strokeWidth={28}
        strokeLinecap="round"
      />
      {[0, 1, 2].map((i) => {
        const t = ((frame + i * 18) % 54) / 54;
        return (
          <GeosminToken
            key={i}
            x={410 - t * 90}
            y={850 - t * 34 + Math.sin(t * 6 + i) * 16}
            scale={0.6}
            opacity={1 - t}
          />
        );
      })}
      <LabelPill x={270} y={1056} text={labels[0]} fill={PALETTE.tomato} size={32} />

      <Card x={520} y={610} w={400} h={500} />
      <g transform="translate(596 764)">
        <ellipse
          cx={0}
          cy={0}
          rx={52}
          ry={33}
          fill={PALETTE.cream}
          stroke={PALETTE.ink}
          strokeWidth={14}
        />
        <rect
          x={42}
          y={-11}
          width={132}
          height={22}
          rx={11}
          fill={PALETTE.cream}
          stroke={PALETTE.ink}
          strokeWidth={14}
        />
        <circle cx={-10} cy={-6} r={9} fill={PALETTE.tomato} />
      </g>
      <LabelPill
        x={742}
        y={668}
        text={labels[1]}
        fill={PALETTE.mustard}
        color={PALETTE.ink}
        size={28}
      />
      {Array.from({ length: 10 }, (_, i) => {
        const col = i % 5;
        const row = Math.floor(i / 5);
        const x = 560 + col * 72;
        const y = 886 + row * 66;
        const hot = i === 6;
        const pulse = hot ? 1 + Math.sin(frame / 6) * 0.08 : 1;
        return (
          <g key={i} transform={`translate(${x} ${y}) scale(${pulse})`}>
            <rect
              x={-28}
              y={-20}
              width={56}
              height={40}
              rx={12}
              fill={hot ? PALETTE.tomato : PALETTE.teal}
              stroke={PALETTE.ink}
              strokeWidth={8}
            />
            <path
              d="M -16 0 q 8 -8 16 0 t 16 0"
              fill="none"
              stroke={PALETTE.cream}
              strokeWidth={5}
              strokeLinecap="round"
              opacity={0.85}
            />
          </g>
        );
      })}
      <LabelPill x={720} y={1056} text={labels[2]} fill={PALETTE.teal} size={28} />

      <Walter
        x={540}
        y={1290}
        scale={0.55}
        mood="focused"
        armL={30}
        armR={60}
        look={0.3}
        talk={0.4}
      />
    </Stage>
  );
};

/**
 * S05: a single raindrop falls from a cloud onto dry, porous soil and
 * splashes; the label names the dry soil.
 */
export const RainDropAct: React.FC<ActProps> = ({ props, durationInFrames }) => {
  const frame = useCurrentFrame();
  const labels = props.labels ?? ['trockener Boden'];
  const fall = ramp(frame, 4, durationInFrames * 0.5);
  const impactAt = durationInFrames * 0.5;
  const impact = frame >= impactAt;
  const tAfter = ramp(frame, impactAt, impactAt + 30);
  return (
    <Stage>
      <rect
        x={70}
        y={1180}
        width={880}
        height={270}
        rx={26}
        fill={PALETTE.walrusDark}
        stroke={PALETTE.ink}
        strokeWidth={20}
      />
      {SOIL_PORES.map(([cx, cy, r], i) => (
        <circle key={i} cx={cx} cy={cy} r={r} fill={PALETTE.ink} opacity={0.35} />
      ))}
      <path
        d="M 620 1220 L 650 1266 L 640 1316 M 772 1226 L 752 1276"
        fill="none"
        stroke={PALETTE.ink}
        strokeWidth={7}
        strokeLinecap="round"
        opacity={0.4}
      />
      <Cloud x={540} y={610} scale={0.75} />
      {!impact ? (
        <RainDrop x={540} y={700 + fall * fall * 460} scale={2.4} opacity={0.95} />
      ) : (
        <>
          <Ripple
            x={540}
            y={1180}
            r={26 + 150 * tAfter}
            color={PALETTE.teal}
            width={14}
            opacity={1 - tAfter}
          />
          {tAfter > 0.18 ? (
            <Ripple
              x={540}
              y={1180}
              r={26 + 150 * (tAfter - 0.18)}
              color={PALETTE.mustard}
              width={10}
              opacity={0.9 * (1 - tAfter)}
            />
          ) : null}
          {[-1, 1].map((side) => (
            <RainDrop
              key={side}
              x={540 + side * (60 + 90 * tAfter)}
              y={1150 - 150 * tAfter + 260 * tAfter * tAfter}
              scale={0.7}
              opacity={(1 - tAfter) * 0.9}
            />
          ))}
        </>
      )}
      <Walter
        x={200}
        y={824}
        scale={0.55}
        mood="focused"
        armL={20}
        armR={30}
        look={0.6}
        talk={0.4}
      />
      <LabelPill x={790} y={1280} text={labels[0]} fill={PALETTE.teal} size={28} />
    </Stage>
  );
};

/**
 * S06: the raindrop dome on porous soil traps air bubbles; they rise, burst
 * at the water surface and throw tiny scented aerosols into the air.
 */
export const BubbleBurstAct: React.FC<ActProps> = ({ props }) => {
  const frame = useCurrentFrame();
  const labels = props.labels ?? ['Luftbläschen', 'Sprühnebel'];
  const bubbleXs = [290, 390, 480, 570, 670, 760, 820];
  return (
    <Stage>
      <rect
        x={70}
        y={1180}
        width={880}
        height={230}
        rx={26}
        fill={PALETTE.walrusDark}
        stroke={PALETTE.ink}
        strokeWidth={20}
      />
      {SOIL_PORES.map(([cx, cy, r], i) => (
        <circle key={i} cx={cx} cy={Math.min(cy, 1390)} r={r} fill={PALETTE.ink} opacity={0.35} />
      ))}
      <path
        d="M 200 1180 Q 190 860 540 860 Q 890 860 880 1180 Z"
        fill={PALETTE.teal}
        stroke={PALETTE.ink}
        strokeWidth={22}
        strokeLinejoin="round"
      />
      <path
        d="M 300 1000 Q 340 930 420 940"
        fill="none"
        stroke={PALETTE.cream}
        strokeWidth={10}
        opacity={0.4}
        strokeLinecap="round"
      />
      {bubbleXs.map((bx, i) => {
        const t = ((frame + i * 15) % 70) / 70;
        const edge = (bx - 540) / 340;
        const yTop = 1180 - 312 * Math.sqrt(Math.max(0, 1 - edge * edge));
        if (t < 0.72) {
          const p = t / 0.72;
          return (
            <circle
              key={i}
              cx={bx + Math.sin(p * 7 + i) * 8}
              cy={1150 - p * (1150 - yTop)}
              r={15 + p * 16}
              fill={PALETTE.cream}
              opacity={0.95}
              stroke={PALETTE.ink}
              strokeWidth={7}
            />
          );
        }
        const q = (t - 0.72) / 0.28;
        return (
          <g key={i}>
            <circle
              cx={bx}
              cy={yTop}
              r={10 + q * 28}
              fill="none"
              stroke={PALETTE.cream}
              strokeWidth={8}
              opacity={1 - q}
            />
            {[-1, 0, 1].map((side) => (
              <circle
                key={side}
                cx={bx + side * (12 + 50 * q)}
                cy={yTop - 20 - 140 * q + 70 * q * q}
                r={11}
                fill={side === 0 ? PALETTE.mustard : PALETTE.cream}
                stroke={PALETTE.ink}
                strokeWidth={5}
                opacity={1 - q}
              />
            ))}
          </g>
        );
      })}
      <LabelPill x={300} y={724} text={labels[0]} fill={PALETTE.teal} size={28} />
      <LabelPill
        x={744}
        y={684}
        text={labels[1]}
        fill={PALETTE.mustard}
        color={PALETTE.ink}
        size={28}
      />
      <Walter
        x={820}
        y={900}
        scale={0.46}
        mood="focused"
        armL={150}
        armR={25}
        look={-0.6}
        talk={0.4}
      />
    </Stage>
  );
};

/**
 * S07: dry-season sun over a drooping plant; oily drops seep into the clay
 * soil where they stay stored until the next rain.
 */
export const DryOilsAct: React.FC<ActProps> = ({ props }) => {
  const frame = useCurrentFrame();
  const labels = props.labels ?? ['Trockenzeit', 'Pflanzenöle'];
  const pose = { x: 225, y: 1000, scale: 0.62, armL: 25, armR: 150 } as const;
  const hand = walterHands(pose).right;
  const leaves = [
    { x: 728, y: 846, a: -162, c: PALETTE.mustard, s: 0.86 },
    { x: 712, y: 910, a: 168, c: PALETTE.teal, s: 0.95 },
    { x: 724, y: 976, a: -155, c: PALETTE.mustard, s: 0.9 },
    { x: 714, y: 1042, a: 158, c: PALETTE.teal, s: 0.82 },
    { x: 720, y: 1100, a: -172, c: PALETTE.mustard, s: 0.7 },
  ];
  const oilDrops = [
    [628, 900],
    [806, 920],
    [640, 1010],
    [800, 1030],
  ];
  return (
    <Stage>
      <g transform={`rotate(${Math.sin(frame / 60) * 6} 760 650)`}>
        {Array.from({ length: 10 }, (_, i) => {
          const a = (i * 36 * Math.PI) / 180;
          return (
            <line
              key={i}
              x1={760 + Math.cos(a) * 108}
              y1={650 + Math.sin(a) * 108}
              x2={760 + Math.cos(a) * 150}
              y2={650 + Math.sin(a) * 150}
              stroke={PALETTE.mustard}
              strokeWidth={16}
              strokeLinecap="round"
            />
          );
        })}
        <circle
          cx={760}
          cy={650}
          r={80}
          fill={PALETTE.mustard}
          stroke={PALETTE.ink}
          strokeWidth={18}
        />
      </g>
      <LabelPill x={260} y={680} text={labels[0]} fill={PALETTE.tomato} size={28} />

      <rect
        x={500}
        y={1140}
        width={430}
        height={240}
        rx={26}
        fill={PALETTE.walrusDark}
        stroke={PALETTE.ink}
        strokeWidth={20}
      />
      <path
        d="M 720 1140 Q 700 990 730 820"
        fill="none"
        stroke={PALETTE.ink}
        strokeWidth={24}
        strokeLinecap="round"
      />
      <path
        d="M 720 1140 Q 700 990 730 820"
        fill="none"
        stroke={PALETTE.teal}
        strokeWidth={12}
        strokeLinecap="round"
      />
      {leaves.map((leaf, i) => {
        const sway = Math.sin(frame / 11 + i * 1.3) * 5;
        return (
          <path
            key={i}
            d="M 0 0 Q 78 -48 162 0 Q 78 44 0 0 Z"
            transform={`translate(${leaf.x} ${leaf.y}) rotate(${leaf.a + sway}) scale(${leaf.s})`}
            fill={leaf.c}
            stroke={PALETTE.ink}
            strokeWidth={14}
            strokeLinejoin="round"
          />
        );
      })}
      {oilDrops.map(([x, y0], i) => {
        const t = ((frame + i * 17) % 68) / 68;
        const y = y0 + t * (1150 - y0);
        return (
          <circle
            key={i}
            cx={x}
            cy={y}
            r={11}
            fill={PALETTE.mustard}
            stroke={PALETTE.ink}
            strokeWidth={6}
            opacity={t < 0.85 ? 1 : (1 - t) / 0.15}
          />
        );
      })}
      {[
        [590, 1232],
        [662, 1280],
        [732, 1240],
        [802, 1290],
        [862, 1240],
      ].map(([x, y], i) => (
        <circle
          key={i}
          cx={x}
          cy={y}
          r={10 + Math.sin(frame / 8 + i) * 2}
          fill={PALETTE.mustard}
          stroke={PALETTE.ink}
          strokeWidth={5}
        />
      ))}
      <LabelPill
        x={812}
        y={980}
        text={labels[1]}
        fill={PALETTE.mustard}
        color={PALETTE.ink}
        size={28}
      />
      <Walter
        x={pose.x}
        y={pose.y}
        scale={pose.scale}
        mood="dry"
        armL={pose.armL}
        armR={pose.armR}
        look={0.6}
        talk={0.4}
      />
      <Pencil x={hand.x} y={hand.y} angle={-65} scale={0.8} />
    </Stage>
  );
};

/**
 * S08: the 1964 plaque — petra (stone) + ichor (blood of the gods) =
 * petrichor, with researcher Walter reading from his clipboard.
 */
export const PetrichorCardAct: React.FC<ActProps> = ({ props }) => {
  const frame = useCurrentFrame();
  const labels = props.labels ?? ['petra = Stein', 'ichor = Götterblut', 'PETRICHOR'];
  const word = labels[2] ?? 'PETRICHOR';
  const pose = { x: 160, y: 1110, scale: 0.5, armL: 60, armR: 150 } as const;
  const hands = walterHands(pose);
  const lineT = ramp(frame, 4, 26);
  return (
    <Stage>
      <Card x={300} y={600} w={640} h={760} fill={PALETTE.tusk} />
      <text
        x={620}
        y={672}
        textAnchor="middle"
        fontFamily={CAPTION_FONT}
        fontSize={46}
        fill={PALETTE.tomato}
      >
        {props.year ?? '1964'}
      </text>
      <rect
        x={340}
        y={690}
        width={560}
        height={128}
        rx={28}
        fill={PALETTE.mustard}
        stroke={PALETTE.ink}
        strokeWidth={16}
      />
      <text
        x={620}
        y={782}
        textAnchor="middle"
        fontFamily={CAPTION_FONT}
        fontSize={Math.min(86, Math.floor(500 / (word.length * 0.5)))}
        fill={PALETTE.ink}
      >
        {word}
      </text>
      <g transform="translate(410 936)">
        <path
          d="M -52 22 Q -62 -22 -18 -36 Q 30 -48 54 -12 Q 66 18 34 34 Q -14 44 -52 22 Z"
          fill={PALETTE.walrus}
          stroke={PALETTE.ink}
          strokeWidth={14}
        />
        <path
          d="M -22 -22 L 8 6 L -12 24"
          fill="none"
          stroke={PALETTE.ink}
          strokeWidth={8}
          strokeLinecap="round"
          opacity={0.5}
        />
      </g>
      <line
        x1={478}
        y1={936}
        x2={478 + 34 * lineT}
        y2={936}
        stroke={PALETTE.ink}
        strokeWidth={6}
        strokeDasharray="8 8"
        opacity={0.5}
      />
      <LabelPill x={666} y={936} text={labels[0]} fill={PALETTE.tomato} size={30} />
      <RainDrop x={410} y={1060} scale={1.5} fill={PALETTE.tomato} />
      <line
        x1={478}
        y1={1060}
        x2={478 + 34 * lineT}
        y2={1060}
        stroke={PALETTE.ink}
        strokeWidth={6}
        strokeDasharray="8 8"
        opacity={0.5}
      />
      <LabelPill x={666} y={1060} text={labels[1]} fill={PALETTE.teal} size={30} />

      <Walter
        x={pose.x}
        y={pose.y}
        scale={pose.scale}
        mood="focused"
        armL={pose.armL}
        armR={pose.armR}
        look={0.6}
        talk={0.4}
      />
      <Clipboard x={hands.left.x} y={hands.left.y - 10} angle={-8} scale={0.72} />
      <Pencil x={hands.right.x} y={hands.right.y} angle={-55} scale={0.75} />
    </Stage>
  );
};

/**
 * S09: the honest caveat — a scent cloud full of drifting molecules and
 * four named compounds around the promise of 58 volatile substances.
 */
export const ScentMixAct: React.FC<ActProps> = ({ props }) => {
  const frame = useCurrentFrame();
  const labels = props.labels ?? ['Geosmin', '2-MIB', 'Terpene', 'Pflanzenöle', '58 Duftstoffe'];
  const chips = [
    { x: 236, y: 752, fill: PALETTE.mustard, color: PALETTE.ink, label: labels[0] },
    { x: 828, y: 752, fill: PALETTE.teal, color: PALETTE.cream, label: labels[1] },
    { x: 232, y: 1010, fill: PALETTE.tomato, color: PALETTE.cream, label: labels[2] },
    { x: 806, y: 1010, fill: PALETTE.mustard, color: PALETTE.ink, label: labels[3] },
  ];
  return (
    <Stage>
      <g transform={`translate(540 ${900 + Math.sin(frame / 16) * 8})`}>
        <path
          d="M -290 90 Q -350 70 -336 0 Q -330 -70 -250 -78 Q -246 -160 -150 -166 Q -96 -224 0 -196 Q 96 -224 156 -166 Q 250 -164 254 -80 Q 336 -72 338 0 Q 350 74 286 92 Q 0 120 -290 90 Z"
          fill={PALETTE.tusk}
          stroke={PALETTE.ink}
          strokeWidth={18}
          strokeLinejoin="round"
        />
      </g>
      {Array.from({ length: 9 }, (_, i) => {
        const a = frame / 50 + i * 0.7;
        const r = 70 + (i % 3) * 42;
        return (
          <circle
            key={i}
            cx={540 + Math.cos(a) * r * 1.5}
            cy={880 + Math.sin(a * 1.2 + i) * r * 0.55}
            r={11}
            fill={i % 2 ? PALETTE.mustard : PALETTE.teal}
            opacity={0.85}
          />
        );
      })}
      <text
        x={540}
        y={930}
        textAnchor="middle"
        fontFamily={CAPTION_FONT}
        fontSize={64}
        fill={PALETTE.ink}
      >
        {labels[4]}
      </text>
      {chips.map((chip, i) => (
        <g key={chip.label} transform={`translate(0 ${Math.sin(frame / 20 + i * 1.4) * 8})`}>
          <LabelPill
            x={chip.x}
            y={chip.y}
            text={chip.label}
            fill={chip.fill}
            color={chip.color}
            size={28}
          />
        </g>
      ))}
      <Walter
        x={210}
        y={1190}
        scale={0.54}
        mood="knowing"
        armL={25}
        armR={115}
        look={0.5}
        talk={0.4}
      />
    </Stage>
  );
};
