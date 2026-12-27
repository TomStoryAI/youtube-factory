import type { StoryItem, StorySceneProps } from '@youtube-factory/pipeline/episodes/scenes';
import { useCurrentFrame } from '@youtube-factory/pipeline/render/scene-time';
import type React from 'react';
import { random } from 'remotion';
import { DISPLAY_FONT, MONO_FONT } from '../../fonts';
import { PALETTE } from '../../theme';
import type { SceneProps } from '../shared';
import { Diver } from './Diver';
import { ramp, Stage, useSpring } from './ocean';

type ActProps = SceneProps<StorySceneProps>;

/** The two sides of every comparison keep their colour through the episode. */
export const SIDE_COLORS = [PALETTE.shallow, PALETTE.sun];

type Unit = NonNullable<StorySceneProps['unit']>;

/** One loose piece on the scale: a speech bubble (an answer) or a coin. */
const Piece: React.FC<{ unit: Unit; color: string }> = ({ unit, color }) =>
  unit === 'coins' ? (
    <>
      <circle r={18} fill={PALETTE.rust} />
      <circle r={18} cy={-3} fill={PALETTE.sun} />
      <circle r={10} cy={-3} fill="none" stroke={PALETTE.rust} strokeWidth={3} />
    </>
  ) : (
    <>
      <path d="M -17 -15 h 34 v 24 h -20 l -9 9 v -9 h -5 Z" fill={color} strokeLinejoin="round" />
      <path d="M -9 -7 h 18 M -9 1 h 11" stroke={PALETTE.abyss} strokeWidth={4} />
    </>
  );

/** Slots of a tidy heap: 7 pieces in the first row, one less in every row above. */
const SLOTS = [7, 6, 5, 4, 3, 2, 1].flatMap((size, row) =>
  Array.from({ length: size }, (_, k) => [(k - (size - 1) / 2) * 38, -20 - row * 33] as const),
);
const PIECES = 30;
const piecesFor = (item: StoryItem) =>
  item.amount === 0
    ? 0
    : Math.max(1, Math.min(SLOTS.length, Math.round((item.amount / 100) * PIECES)));

const BEAM = { cx: 515, cy: 1010, half: 300, hang: 250 };
const beamAngle = ([left, right]: StoryItem[]) => ((right.amount - left.amount) / 100) * 15;

/** A scale: 30 pieces are split like the measured shares. The diver stands on the beam. */
export const BalanceAct: React.FC<ActProps> = ({ props, durationInFrames }) => {
  const frame = useCurrentFrame();
  const items = props.items ?? [];
  const { previous, unit = 'answers' } = props;
  // Short shots drop their pieces faster, so the heap is complete at the cut.
  const pace = Math.min(1, durationInFrames / 60);
  const swing = useSpring(12 * pace, 6, 55 / pace);
  const target = beamAngle(items);
  const start = previous ? beamAngle(previous) : target;
  const angle = start + (target - start) * (previous ? swing : 1) + Math.sin(frame / 12) * 1.3;
  const rad = (angle * Math.PI) / 180;
  const { cx, cy, half, hang } = BEAM;
  const leaving = ramp(frame, 0, 9);
  return (
    <Stage>
      <path d={`M ${cx} ${cy} L ${cx} 1470`} stroke={PALETTE.abyss} strokeWidth={30} />
      <path d={`M ${cx - 130} 1490 Q ${cx} 1400 ${cx + 130} 1490 Z`} fill={PALETTE.abyss} />
      {items.map((item, side) => {
        const dir = side === 0 ? -1 : 1;
        const ex = cx + dir * Math.cos(rad) * half;
        const ey = cy + dir * Math.sin(rad) * half;
        const old = previous?.[side];
        return (
          <g key={item.label} transform={`translate(${ex} ${ey})`}>
            <path
              d={`M 0 0 L -140 ${hang} M 0 0 L 140 ${hang}`}
              stroke={PALETTE.foam}
              strokeWidth={6}
            />
            <g transform={`translate(0 ${hang})`}>
              {old && leaving < 1
                ? SLOTS.slice(0, piecesFor(old)).map(([x, y]) => (
                    <g
                      key={`old-${x}-${y}`}
                      transform={`translate(${x * (1 + leaving * 2)} ${y - leaving * 260}) scale(${1 - leaving})`}
                    >
                      <Piece
                        unit={unit === 'coins' ? 'answers' : 'coins'}
                        color={SIDE_COLORS[side]}
                      />
                    </g>
                  ))
                : null}
              {SLOTS.slice(0, piecesFor(item)).map(([x, y], i) => {
                const fall = previous
                  ? ramp(frame, (6 + i * 0.9) * pace, (17 + i * 0.9) * pace)
                  : 1;
                return fall > 0 ? (
                  <g
                    key={`${x}-${y}`}
                    transform={`translate(${x} ${y - (1 - fall * fall) * 620}) rotate(${(1 - fall) * 200})`}
                  >
                    <Piece unit={unit} color={SIDE_COLORS[side]} />
                  </g>
                ) : null;
              })}
              <path d="M -146 -6 H 146 Q 128 118 0 118 Q -128 118 -146 -6 Z" fill={PALETTE.abyss} />
              <text
                y={62}
                textAnchor="middle"
                fontFamily={DISPLAY_FONT}
                fontWeight={800}
                fontSize={74}
                fill={SIDE_COLORS[side]}
              >
                {item.value}
              </text>
              <text
                y={166}
                textAnchor="middle"
                fontFamily={MONO_FONT}
                fontWeight={700}
                fontSize={42}
                fill={PALETTE.foam}
              >
                {item.label}
              </text>
            </g>
          </g>
        );
      })}
      <g transform={`rotate(${angle} ${cx} ${cy})`}>
        <rect
          x={cx - half - 16}
          y={cy - 15}
          width={half * 2 + 32}
          height={30}
          rx={15}
          fill={PALETTE.foam}
        />
      </g>
      <circle cx={cx} cy={cy} r={34} fill={PALETTE.coral} />
      <Diver
        x={cx}
        y={cy - 232}
        scale={0.6}
        tilt={angle * 0.55}
        armFront={92 - angle * 1.6}
        armBack={-92 - angle * 1.6}
        mood={previous && frame < 34 ? 'strain' : 'happy'}
        kick={previous && frame < 40 ? 0.9 : 0.15}
      />
    </Stage>
  );
};

const COIN_STEP = 9.3;
const COIN_FLOOR = 1390;

const FlatCoin: React.FC<{ x: number; y: number; opacity: number }> = ({ x, y, opacity }) => (
  <g transform={`translate(${x} ${y})`} opacity={opacity}>
    <path d="M -92 0 v 8 A 92 24 0 0 0 92 8 v -8 Z" fill={PALETTE.rust} />
    <ellipse rx={92} ry={24} fill={PALETTE.sun} />
    <ellipse rx={62} ry={14} fill="none" stroke={PALETTE.rust} strokeWidth={4} opacity={0.6} />
  </g>
);

/** Price of one answer in coins: one coin here, a whole tower there. */
export const CoinsAct: React.FC<ActProps> = ({ props, durationInFrames }) => {
  const frame = useCurrentFrame();
  const [small, big] = props.items ?? [];
  const landed = durationInFrames * 0.62;
  const towerX = 765;
  const coins = (item: StoryItem, x: number, from: number, until: number) =>
    Array.from({ length: item.amount }, (_, i) => {
      const at = from + ((until - from) * i) / Math.max(1, item.amount - 1);
      const fall = ramp(frame, at - 9, at);
      if (fall === 0) return null;
      const sway = Math.sin(frame / 9 + i * 0.05) * 13 * (i / 70) ** 1.5;
      return (
        <FlatCoin
          key={i}
          opacity={Math.min(1, fall * 4)}
          x={x + sway + (random(`coin-${i}`) - 0.5) * 7}
          y={COIN_FLOOR - i * COIN_STEP - (1 - fall * fall) * 230}
        />
      );
    });
  const top = COIN_FLOOR - big.amount * COIN_STEP;
  const label = (item: StoryItem, x: number, y: number, at: number, color: string) => (
    <g opacity={ramp(frame, at, at + 6)}>
      <text
        x={x}
        y={y}
        textAnchor="middle"
        fontFamily={DISPLAY_FONT}
        fontWeight={800}
        fontSize={78}
        fill={color}
      >
        {item.value}
      </text>
    </g>
  );
  return (
    <Stage>
      {[small, big].map((item, i) => (
        <text
          key={item.label}
          x={i ? towerX : 215}
          y={1482}
          textAnchor="middle"
          fontFamily={MONO_FONT}
          fontWeight={700}
          fontSize={42}
          fill={PALETTE.foam}
        >
          {item.label}
        </text>
      ))}
      {coins(small, 215, 10, 10)}
      {coins(big, towerX, 22, landed)}
      {label(small, 215, COIN_FLOOR - 50, 12, SIDE_COLORS[0])}
      {label(big, towerX, top - 44, landed, SIDE_COLORS[1])}
      <Diver
        x={478}
        y={1108}
        scale={0.72}
        tilt={-6 - ramp(frame, 20, landed) * 10}
        armFront={60 + ramp(frame, 20, landed) * 80}
        armBack={-20}
        mood={frame > 30 ? 'strain' : 'happy'}
        kick={0.35}
      />
    </Stage>
  );
};
