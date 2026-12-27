import type { StoryItem, StorySceneProps } from '@youtube-factory/pipeline/episodes/scenes';
import { useCurrentFrame } from '@youtube-factory/pipeline/render/scene-time';
import type React from 'react';
import { AbsoluteFill } from 'remotion';
import { DISPLAY_FONT, MONO_FONT } from '../../fonts';
import { PALETTE } from '../../theme';
import type { SceneProps } from '../shared';
import { BlueprintAct, GatesAct } from './BuildActs';
import { BalanceAct, CoinsAct } from './CompareActs';
import { Diver } from './Diver';
import { LogbookAct, RepoAct } from './HistoryActs';
import { H, Headline, Note, Ocean, ramp, SourceTag, Stage, useSpring } from './ocean';
import { CargoAct, ReviewsAct, TerminalsAct } from './WorkActs';

type ActProps = SceneProps<StorySceneProps>;

const DEPTH: Record<StorySceneProps['act'], number> = {
  dial: 0.45,
  game: 0.3,
  race: 0.55,
  bars: 0.75,
  route: 0.15,
  swarm: 0.4,
  command: 0.6,
  balance: 0.45,
  logbook: 0.6,
  coins: 0.7,
  blueprint: 0.3,
  gates: 0.5,
  repo: 0.4,
  cargo: 0.65,
  reviews: 0.5,
  terminals: 0.35,
};

/**
 * One illustrated story shot. A dial without `fromLevel` or a balance without
 * `previous` is the opening: its text stands from frame 0, because that frame
 * is thumbnail and loop point.
 */
export const StoryScene: React.FC<ActProps> = ({ props, durationInFrames }) => {
  const frame = useCurrentFrame();
  const opening =
    props.opening === true ||
    (props.act === 'dial' && props.fromLevel === undefined) ||
    (props.act === 'balance' && !props.previous);
  const Act = ACTS[props.act];
  // A slow push-in keeps every shot moving, even after its springs settle.
  const push = 1 + ramp(frame, 0, durationInFrames) * 0.035;
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: PALETTE.deep }}>
      <AbsoluteFill style={{ transform: `scale(${push})`, transformOrigin: '50% 58%' }}>
        <Ocean depth={DEPTH[props.act]} scroll={frame * (props.act === 'route' ? 9 : 2.4)} />
        <Act props={props} durationInFrames={durationInFrames} />
      </AbsoluteFill>
      {props.source ? <SourceTag text={props.source} /> : null}
      <Headline lines={props.lines} highlightIndex={props.highlightIndex} instant={opening} />
      {props.note ? <Note text={props.note} /> : null}
    </AbsoluteFill>
  );
};

function polar(cx: number, cy: number, r: number, deg: number): [number, number] {
  const rad = (deg * Math.PI) / 180;
  return [cx + Math.cos(rad) * r, cy + Math.sin(rad) * r];
}

function arcPath(cx: number, cy: number, r: number, from: number, to: number): string {
  const [x1, y1] = polar(cx, cy, r, from);
  const [x2, y2] = polar(cx, cy, r, to);
  return `M ${x1} ${y1} A ${r} ${r} 0 0 1 ${x2} ${y2}`;
}

const LEVELS = ['low', 'medium', 'high', 'xhigh', 'max'];
const LEVEL_COLORS = [PALETTE.shallow, PALETTE.foam, PALETTE.sun, PALETTE.orange, PALETTE.coral];

/** The effort dial. The diver hangs on the needle and swings it. */
const DialAct: React.FC<ActProps> = ({ props }) => {
  const frame = useCurrentFrame();
  const level = props.level ?? 4;
  const from = props.fromLevel ?? level;
  const turn = useSpring(8, 11, 95);
  const current = from + (level - from) * turn;
  const hot = Math.max(0, current - 3);
  const shake = frame === 0 ? 0 : Math.sin(frame * 1.9) * 2.6 * hot;
  const angle = 180 + 18 + current * 36 + shake;
  const cx = 500;
  const cy = 1370;
  const r = 370;
  const [nx, ny] = polar(cx, cy, r - 60, angle);
  const active = Math.round(current);
  // The diver hangs on the inner side of the needle, so the label stays readable.
  const leftSide = current < 2;
  return (
    <Stage>
      <circle cx={cx} cy={cy} r={r + 76} fill={PALETTE.abyss} opacity={0.5} />
      {LEVELS.map((name, i) => {
        const a = 180 + i * 36;
        const on = i === active;
        const [tx, ty] = polar(cx, cy, r + 4, a + 18);
        return (
          <g key={name}>
            <path
              d={arcPath(cx, cy, r, a + 2.5, a + 33.5)}
              fill="none"
              stroke={LEVEL_COLORS[i]}
              strokeWidth={on ? 118 : 92}
              opacity={on ? 1 : 0.5}
            />
            <text
              x={tx}
              y={ty}
              transform={`rotate(${a + 18 + 90} ${tx} ${ty})`}
              textAnchor="middle"
              dominantBaseline="central"
              fontFamily={MONO_FONT}
              fontWeight={700}
              fontSize={on ? 46 : 36}
              fill={PALETTE.abyss}
            >
              {name}
            </text>
          </g>
        );
      })}
      {hot > 0.2
        ? [0, 1, 2, 3, 4].map((i) => {
            const t = ((frame + i * 9) % 45) / 45;
            const [sx, sy] = polar(cx, cy, r + 90, 344);
            return (
              <circle
                key={i}
                cx={sx + Math.sin(i * 2 + t * 5) * 36}
                cy={sy - t * 300}
                r={16 + t * 34}
                fill={PALETTE.foam}
                opacity={(1 - t) * 0.6 * hot}
              />
            );
          })
        : null}
      <path
        d={`M ${cx} ${cy} L ${nx} ${ny}`}
        stroke={PALETTE.foam}
        strokeWidth={26}
        strokeLinecap="round"
      />
      <circle cx={cx} cy={cy} r={52} fill={PALETTE.foam} />
      <circle cx={cx} cy={cy} r={22} fill={PALETTE.coral} />
      <Diver
        x={leftSide ? nx + 150 : nx - 118}
        y={leftSide ? ny + 34 : ny - 34}
        scale={0.92}
        tilt={leftSide ? -6 : -12 + (current - 2) * 7}
        flip={leftSide}
        armFront={82}
        armBack={102}
        mood={hot > 0.5 ? 'strain' : 'happy'}
        kick={hot > 0.5 ? 1 : 0.45}
      />
    </Stage>
  );
};

const TRACK: Array<[number, number]> = [
  [-60, 830],
  [330, 830],
  [330, 1110],
  [760, 1110],
  [760, 830],
  [1140, 830],
];

function onTrack(distance: number): [number, number] {
  let left = distance;
  for (let i = 1; i < TRACK.length; i++) {
    const [ax, ay] = TRACK[i - 1];
    const [bx, by] = TRACK[i];
    const len = Math.hypot(bx - ax, by - ay);
    if (left <= len) return [ax + ((bx - ax) * left) / len, ay + ((by - ay) * left) / len];
    left -= len;
  }
  return TRACK[TRACK.length - 1];
}

/** A tiny tower defence game with its row of checks turning green. */
const GameAct: React.FC<ActProps> = ({ props, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { pass, total, from = pass } = props.checks ?? { pass: 0, total: 1 };
  const green = Math.round(
    from + (pass - from) * ramp(frame, 8, Math.max(20, durationInFrames * 0.6)),
  );
  const healthy = green >= total;
  const boardIn = useSpring(0, 14, 120);
  const creeps = [0, 1, 2, 3].map((i) => onTrack(1330 - i * 210 + frame * 6));
  const target = creeps.reduce((best, creep) =>
    Math.hypot(creep[0] - 545, creep[1] - 900) < Math.hypot(best[0] - 545, best[1] - 900)
      ? creep
      : best,
  );
  // A broken tower points the wrong way and misses; a fixed one tracks its target.
  const aim = healthy ? target : [120 + Math.sin(frame / 5) * 120, 650];
  const deg = (Math.atan2(aim[1] - 900, aim[0] - 545) * 180) / Math.PI;
  const shot = (frame % 12) / 12;
  const cell = Math.min(74, 860 / total);
  return (
    <Stage>
      <g transform={`translate(0 ${(1 - boardIn) * 260})`}>
        <polyline
          points={TRACK.map((point) => point.join(',')).join(' ')}
          fill="none"
          stroke={PALETTE.abyss}
          strokeOpacity={0.55}
          strokeWidth={104}
          strokeLinejoin="round"
        />
        <polyline
          points={TRACK.map((point) => point.join(',')).join(' ')}
          fill="none"
          stroke={PALETTE.foam}
          strokeOpacity={0.5}
          strokeWidth={6}
          strokeDasharray="22 24"
          strokeDashoffset={-frame * 4}
        />
        {creeps.map(([cx, cy], i) => (
          <g key={i} transform={`translate(${cx} ${cy + Math.sin(frame / 4 + i) * 6})`}>
            <path
              d="M -40 24 Q -44 -40 0 -42 Q 44 -40 40 24 L 22 12 L 0 28 L -22 12 Z"
              fill={i % 2 ? PALETTE.coral : PALETTE.sun}
            />
            <circle cx={-13} cy={-12} r={7} fill={PALETTE.abyss} />
            <circle cx={13} cy={-12} r={7} fill={PALETTE.abyss} />
          </g>
        ))}
        <circle cx={545} cy={900} r={86} fill={PALETTE.foam} />
        <circle cx={545} cy={900} r={60} fill={PALETTE.orange} />
        <g transform={`translate(545 900) rotate(${deg})`}>
          <rect x={0} y={-21} width={112} height={42} rx={14} fill={PALETTE.abyss} />
          <circle cx={118 + shot * 150} cy={0} r={13} fill={PALETTE.sun} opacity={1 - shot} />
        </g>
        {Array.from({ length: total }, (_, i) => {
          const on = i < green;
          const left = 500 - (total * cell) / 2 + i * cell;
          return (
            <g key={i} transform={`translate(${left + cell / 2} 1300)`}>
              <rect
                x={-cell / 2 + 5}
                y={-cell / 2 + 5}
                width={cell - 10}
                height={cell - 10}
                rx={14}
                fill={on ? PALETTE.kelp : PALETTE.coral}
              />
              <path
                d={on ? 'M -14 1 L -4 12 L 15 -11' : 'M -11 -11 L 11 11 M 11 -11 L -11 11'}
                fill="none"
                stroke={PALETTE.foam}
                strokeWidth={8}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          );
        })}
      </g>
    </Stage>
  );
};

const LANE_COLORS = [PALETTE.shallow, PALETTE.sun, PALETTE.coral, PALETTE.foam];

/** Divers sink as deep as their measured value; every lane ends at its number. */
const RaceAct: React.FC<ActProps> = ({ props, durationInFrames }) => {
  const frame = useCurrentFrame();
  const items = props.items ?? [];
  const lane = 900 / items.length;
  return (
    <Stage>
      {items.map((item, i) => {
        const x = 500 - 450 + lane * (i + 0.5);
        const travel = ramp(frame, 3, Math.max(24, durationInFrames - 16));
        const eased = 1 - (1 - travel) ** 2;
        const y = 790 + eased * item.amount * 3.9;
        return (
          <g key={item.label}>
            <rect
              x={x - lane / 2 + 14}
              y={660}
              width={lane - 28}
              height={860}
              rx={40}
              fill={PALETTE.abyss}
              opacity={0.28}
            />
            <path
              d={`M ${x} 670 L ${x} ${y - 70}`}
              stroke={LANE_COLORS[i]}
              strokeWidth={10}
              strokeDasharray="4 22"
              strokeLinecap="round"
            />
            <text
              x={x}
              y={632}
              textAnchor="middle"
              fontFamily={MONO_FONT}
              fontWeight={700}
              fontSize={44}
              fill={LANE_COLORS[i]}
            >
              {item.label}
            </text>
            <Diver
              x={x}
              y={y}
              scale={0.55}
              tilt={8}
              armFront={150 - travel * 90}
              armBack={-40}
              mood={item.highlight ? 'happy' : i === items.length - 1 ? 'strain' : 'calm'}
              kick={travel < 1 ? 1 : 0.3}
              suit={item.highlight ? PALETTE.orange : PALETTE.rust}
            />
            <text
              x={x}
              y={y + 300}
              textAnchor="middle"
              fontFamily={DISPLAY_FONT}
              fontWeight={800}
              fontSize={Math.min(86, (lane - 30) / (item.value.length * 0.56))}
              fill={PALETTE.foam}
              opacity={ramp(frame, durationInFrames * 0.4, durationInFrames * 0.4 + 8)}
            >
              {item.value}
            </text>
          </g>
        );
      })}
    </Stage>
  );
};

/** Horizontal air hoses that fill up to the measured value. */
const BarsAct: React.FC<ActProps> = ({ props }) => {
  const frame = useCurrentFrame();
  const items = props.items ?? [];
  const relieved = items.at(-1)?.highlight === true;
  const roomy = items.length < 3;
  return (
    <Stage>
      <Diver
        x={roomy ? 300 : 800}
        y={roomy ? 1190 : 1385}
        scale={roomy ? 0.68 : 0.5}
        tilt={relieved ? 24 : -8}
        armFront={relieved ? 135 : 60}
        armBack={relieved ? -120 : 30}
        mood={relieved ? 'happy' : 'strain'}
        kick={relieved ? 1 : 0.4}
      />
      {items.map((item, i) => {
        const y = 760 + i * 215;
        const p = ramp(frame, 5 + i * 5, 26 + i * 5);
        const width = Math.max(90, (1 - (1 - p) ** 3) * item.amount * 8.7);
        const color = item.highlight ? PALETTE.sun : LANE_COLORS[i];
        return (
          <g key={item.label}>
            <text
              x={76}
              y={y - 24}
              fontFamily={MONO_FONT}
              fontWeight={700}
              fontSize={42}
              fill={PALETTE.foam}
            >
              {item.label}
            </text>
            <rect x={70} y={y} width={880} height={96} rx={48} fill={PALETTE.abyss} opacity={0.5} />
            <rect x={70} y={y} width={width} height={96} rx={48} fill={color} />
            {[0, 1, 2].map((b) => (
              <circle
                key={b}
                cx={70 + ((frame * 7 + b * 150) % Math.max(100, width - 30))}
                cy={y + 48 + Math.sin(frame / 5 + b) * 16}
                r={9}
                fill={PALETTE.foam}
                opacity={0.6}
              />
            ))}
            <text
              x={940}
              y={y - 24}
              textAnchor="end"
              fontFamily={DISPLAY_FONT}
              fontWeight={800}
              fontSize={64}
              fill={color}
              opacity={p}
            >
              {item.value}
            </text>
          </g>
        );
      })}
    </Stage>
  );
};

const ROUTE: Array<[number, number]> = [
  [170, 1290],
  [380, 1010],
  [620, 1180],
  [860, 820],
];

/** The plan is drawn first, then the diver follows it. */
const RouteAct: React.FC<ActProps> = ({ durationInFrames }) => {
  const frame = useCurrentFrame();
  const split = durationInFrames * 0.5;
  const drawn = ramp(frame, 2, split);
  const swim = ramp(frame, split, durationInFrames - 4) * (ROUTE.length - 1);
  const leg = Math.min(ROUTE.length - 2, Math.floor(swim));
  const t = swim - leg;
  const x = ROUTE[leg][0] + (ROUTE[leg + 1][0] - ROUTE[leg][0]) * t;
  const y = ROUTE[leg][1] + (ROUTE[leg + 1][1] - ROUTE[leg][1]) * t;
  const points = ROUTE.map((point) => point.join(',')).join(' ');
  return (
    <Stage>
      <defs>
        <clipPath id="route-reveal">
          <rect x={0} y={0} width={110 + drawn * 860} height={H} />
        </clipPath>
      </defs>
      <g clipPath="url(#route-reveal)">
        <polyline
          points={points}
          fill="none"
          stroke={PALETTE.foam}
          strokeWidth={16}
          strokeDasharray="2 34"
          strokeLinecap="round"
        />
        {ROUTE.map(([px, py], i) => (
          <g key={px} transform={`translate(${px} ${py})`}>
            <circle r={54} fill={swim >= i && frame > split ? PALETTE.kelp : PALETTE.sun} />
            <text
              textAnchor="middle"
              dominantBaseline="central"
              fontFamily={DISPLAY_FONT}
              fontWeight={800}
              fontSize={56}
              fill={PALETTE.abyss}
            >
              {i + 1}
            </text>
          </g>
        ))}
      </g>
      <Diver
        x={x - 10}
        y={y - 190}
        scale={0.82}
        tilt={swim > 0 ? 38 : 0}
        armFront={swim > 0 ? 130 : 95}
        armBack={swim > 0 ? 100 : 20}
        mood="happy"
        kick={swim > 0 ? 1 : 0.3}
        lamp
      />
    </Stage>
  );
};

/** Four checks in one queue against four checks carried at the same time. */
const SwarmAct: React.FC<ActProps> = ({ durationInFrames }) => {
  const frame = useCurrentFrame();
  const split = ramp(frame, durationInFrames * 0.3, durationInFrames * 0.52);
  const go = ramp(frame, durationInFrames * 0.52, durationInFrames - 4);
  return (
    <Stage>
      <line
        x1={905}
        y1={690}
        x2={905}
        y2={1430}
        stroke={PALETTE.foam}
        strokeWidth={10}
        strokeDasharray="26 22"
      />
      {[0, 1, 2, 3].map((i) => {
        const queueX = 640 - i * 185 + Math.min(frame, 40) * 1.2;
        const laneY = 780 + i * 190;
        const x = queueX * (1 - split) + 200 * split + go * 640;
        const y = 1060 * (1 - split) + laneY * split + Math.sin(frame / 7 + i * 1.4) * 9;
        const done = go > 0.93;
        return (
          <g key={i} transform={`translate(${x} ${y})`}>
            {go > 0
              ? [0, 1, 2].map((k) => (
                  <rect
                    key={k}
                    x={-150 - k * 62 - go * 30}
                    y={-26 + k * 22}
                    width={64}
                    height={9}
                    rx={4}
                    fill={PALETTE.foam}
                    opacity={0.5}
                  />
                ))
              : null}
            <path
              d={`M -72 0 L -118 ${-34 + Math.sin(frame / 2.4 + i) * 12} L -118 ${34 + Math.sin(frame / 2.4 + i) * 12} Z`}
              fill={PALETTE.rust}
            />
            <ellipse rx={84} ry={54} fill={i % 2 ? PALETTE.orange : PALETTE.sun} />
            <circle cx={42} cy={-13} r={15} fill={PALETTE.foam} />
            <circle cx={46} cy={-13} r={7} fill={PALETTE.abyss} />
            <rect
              x={-52}
              y={-24}
              width={66}
              height={50}
              rx={12}
              fill={done ? PALETTE.kelp : PALETTE.abyss}
            />
            <path
              d={done ? 'M -33 1 L -22 12 L -4 -10' : 'M -36 1 L -2 1'}
              fill="none"
              stroke={PALETTE.foam}
              strokeWidth={8}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        );
      })}
    </Stage>
  );
};

/** The one command to copy, typed into a panel the diver presents. */
const CommandAct: React.FC<ActProps> = ({ props }) => {
  const frame = useCurrentFrame();
  const command = props.command ?? '';
  const typed = command.slice(0, Math.floor(ramp(frame, 4, 34, 0, command.length)));
  const pop = useSpring(0, 13, 140);
  const size = Math.min(56, Math.floor(770 / ((command.length + 3) * 0.6)));
  return (
    <>
      <Stage>
        <Diver
          x={690}
          y={1165}
          scale={1.05}
          armFront={128 + Math.sin(frame / 5) * 8}
          armBack={-30}
          mood="happy"
          flip
        />
      </Stage>
      <div
        style={{
          position: 'absolute',
          left: 76,
          top: 710,
          width: 880,
          transform: `scale(${pop}) rotate(${(1 - pop) * -5}deg)`,
          borderRadius: 40,
          background: PALETTE.foam,
          padding: '34px 44px 46px',
          boxShadow: '0 34px 70px rgba(8, 38, 45, 0.35)',
        }}
      >
        <div style={{ display: 'flex', gap: 14, marginBottom: 32 }}>
          {[PALETTE.coral, PALETTE.sun, PALETTE.kelp].map((color) => (
            <span
              key={color}
              style={{ width: 24, height: 24, borderRadius: 12, background: color }}
            />
          ))}
        </div>
        <div
          style={{
            fontFamily: MONO_FONT,
            fontWeight: 700,
            fontSize: size,
            color: PALETTE.abyss,
            whiteSpace: 'pre',
          }}
        >
          <span style={{ color: PALETTE.coral }}>{'> '}</span>
          {typed}
          <span style={{ opacity: frame % 16 < 9 ? 1 : 0 }}>▍</span>
        </div>
      </div>
    </>
  );
};

const ACTS: Record<StorySceneProps['act'], React.FC<ActProps>> = {
  dial: DialAct,
  game: GameAct,
  race: RaceAct,
  bars: BarsAct,
  route: RouteAct,
  swarm: SwarmAct,
  command: CommandAct,
  balance: BalanceAct,
  logbook: LogbookAct,
  coins: CoinsAct,
  blueprint: BlueprintAct,
  gates: GatesAct,
  repo: RepoAct,
  cargo: CargoAct,
  reviews: ReviewsAct,
  terminals: TerminalsAct,
};

export type { StoryItem };
