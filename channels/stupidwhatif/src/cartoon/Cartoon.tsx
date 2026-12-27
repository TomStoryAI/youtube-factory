import { hold, useCurrentFrame } from '@youtube-factory/pipeline/render/scene-time';
import type React from 'react';
import { Dave } from './Dave';
import { Face } from './Face';
import { ball, box, group, line, shape } from './ink';
import { type Placed, place } from './motion';
import { type Cartoon as CartoonData, type DaveSpec, parseCartoon, type ThingSpec } from './schema';
import { SETS } from './sets';
import { PALETTE as C, DISPLAY, LINE, TYPEWRITER } from './theme';
import { THINGS } from './things';
import type { Mood, Pose } from './words';

/** Copies of a thing with `count`: sideways, back, in steps of its own width. */
const CROWD: [number, number][] = [
  [0, 0],
  [-0.95, -0.12],
  [0.95, -0.12],
  [-0.5, -0.4],
  [0.5, -0.4],
  [-1.4, -0.5],
  [1.4, -0.5],
];

/** One shot, drawn from its data. Nothing in here belongs to a single episode. */
export const Cartoon: React.FC<{
  props: unknown;
  length: number;
  frozenFrame?: number;
  /** New drawings per second if the channel wants fewer than frames, 15 is the classic look. */
  poses?: number;
}> = ({ props, length, frozenFrame, poses }) => {
  const current = useCurrentFrame();
  const scene = parseCartoon(props);
  const frame = hold(frozenFrame ?? current, poses);
  // The hand-drawn wobble of the lines: three versions, five changes per second. Smooth films
  // flow from one version to the next, stepped ones jump.
  const boil = Math.floor(frame / 6);
  const flow = poses === undefined ? (frame % 6) / 6 : 0;
  const things = scene.things ?? [];
  const view = cameraView(scene.camera ?? 'push', frame, length);

  const cast = (front: boolean) =>
    things.map((item, index) =>
      Boolean(item.front) === front ? (
        <ThingActor key={index} item={item} frame={frame} length={length} seed={index + 1} />
      ) : null,
    );

  return (
    <svg
      viewBox="0 0 1080 1920"
      width="1080"
      height="1920"
      role="img"
      aria-label={scene.fig ?? scene.set}
    >
      <defs>
        <filter id="boil" x="0" y="0" width="100%" height="100%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.011"
            numOctaves="1"
            seed={(boil % 3) + 2}
            result="now"
          />
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.011"
            numOctaves="1"
            seed={((boil + 1) % 3) + 2}
            result="next"
          />
          <feComposite
            in="now"
            in2="next"
            operator="arithmetic"
            k1={0}
            k2={1 - flow}
            k3={flow}
            k4={0}
            result="wobble"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="wobble"
            scale="13"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
        <radialGradient id="glow" cx="50%" cy="56%" r="58%">
          <stop offset="0.3" stopColor={C.night} stopOpacity="0" />
          <stop offset="1" stopColor={C.night} stopOpacity="0.88" />
        </radialGradient>
      </defs>
      <g filter="url(#boil)">
        <g transform={`translate(${view.x} ${view.y}) scale(${view.zoom}) translate(-540 -${EYE})`}>
          {SETS[scene.set].draw()}
          {cast(false)}
          {scene.dave ? <DaveActor item={scene.dave} frame={frame} length={length} /> : null}
          {cast(true)}
        </g>
        <Effect name={scene.effect} frame={frame} />
      </g>
      <Light name={scene.light} frame={frame} />
      <Bubbles scene={scene} frame={frame} length={length} view={view} />
      <Lettering scene={scene} frame={frame} />
    </svg>
  );
};

/** Height the camera looks at, and how close it is at rest. */
const EYE = 1240;
const CLOSE = 1.14;

interface View {
  x: number;
  y: number;
  zoom: number;
}

function cameraView(camera: string, frame: number, length: number): View {
  const t = frame / Math.max(1, length);
  const step = camera === 'push' ? t * 0.08 : camera === 'pull' ? 0.08 - t * 0.08 : 0.03;
  const force = camera === 'shake' ? Math.max(0, 1 - frame / 24) * 26 : 0;
  const dx = Math.sin(frame * 0.84) * force;
  const dy = Math.cos(frame * 1.9) * force;
  return { x: 540 + dx, y: EYE + dy, zoom: CLOSE + step };
}

const transformOf = (spot: Placed, size = 1, flip = false) =>
  `translate(${spot.x} ${spot.y}) rotate(${spot.turn}) scale(${spot.scaleX * size * (flip ? -1 : 1)} ${spot.scaleY * size})`;

const Shadow: React.FC<{ width: number }> = ({ width }) => (
  <ellipse cx={0} cy={0} rx={width * 0.55} ry={20} fill={C.ink} opacity={0.22} />
);
const onGround = (at: string) => !/-(air|high)$/.test(at);

interface ActorProps<T> {
  item: T;
  frame: number;
  length: number;
  seed?: number;
}

const DaveActor: React.FC<ActorProps<DaveSpec>> = ({ item, frame, length }) => {
  const spot = place(item, frame, length);
  if (!spot) return null;
  const later = item.change && frame / length >= item.change.at ? item.change : undefined;
  return (
    <g transform={transformOf(spot, item.size, item.flip)}>
      {onGround(item.at) ? <Shadow width={230} /> : null}
      <Dave
        pose={(later?.pose ?? item.pose) as Pose}
        face={(later?.face ?? item.face) as Mood}
        frame={frame}
        holds={later?.holds === undefined ? item.holds : later.holds}
        wears={item.wears}
        beard={item.beard}
        belly={later?.belly ?? item.belly}
      />
    </g>
  );
};

const ThingActor: React.FC<ActorProps<ThingSpec>> = ({ item, frame, length, seed = 0 }) => {
  const def = THINGS[item.what];
  const later = item.change && frame / length >= item.change.at ? item.change : undefined;
  const mood = (later?.face ?? item.face) as Mood | undefined;
  const label = later?.label ?? item.label;
  const [fx, fy, fs] = def.face;
  const copies = CROWD.slice(0, item.count ?? 1).map(([cx, cy], index) => ({ cx, cy, index }));
  // The ones further back are drawn first.
  copies.sort((a, b) => a.cy - b.cy);
  return (
    <>
      {copies.map(({ cx, cy, index }) => {
        const spot = place(item, frame, length, seed + index * 2);
        if (!spot) return null;
        const size = item.size ?? 1;
        const moved = { ...spot, x: spot.x + cx * def.size[0] * size, y: spot.y + cy * 200 * size };
        return (
          <g key={index} transform={transformOf(moved, size)}>
            {onGround(item.at) ? <Shadow width={def.size[0]} /> : null}
            {/* A flipped thing turns around, its lettering stays readable. */}
            <g transform={item.flip && !label ? 'scale(-1 1)' : undefined}>
              {def.draw(label)}
              {mood ? (
                <g transform={`translate(${fx} ${fy}) scale(${fs})`}>
                  <Face mood={mood} frame={frame} seed={seed + index} />
                </g>
              ) : null}
            </g>
          </g>
        );
      })}
    </>
  );
};

const Light: React.FC<{ name?: string; frame: number }> = ({ name, frame }) => {
  const full = { width: 1080, height: 1920 };
  if (name === 'night') return <rect {...full} fill={C.night} opacity={0.5} />;
  if (name === 'candle')
    return <rect {...full} fill="url(#glow)" opacity={0.93 + Math.sin(frame / 3) * 0.05} />;
  if (name === 'alarm')
    return <rect {...full} fill={C.brick} opacity={0.2 + Math.abs(Math.sin(frame / 7)) * 0.28} />;
  return null;
};

const Effect: React.FC<{ name?: string; frame: number }> = ({ name, frame }) => {
  if (!name) return null;
  const pieces = Array.from({ length: name === 'confetti' ? 34 : 9 }, (_, i) => {
    const x = (i * 331 + 70) % 1080;
    const speed = 7 + (i % 5) * 2;
    const fall = 420 + ((i * 197 + frame * speed) % 1200);
    const colour = [C.orange, C.mustard, C.teal, C.pink, C.paper][i % 5];
    if (name === 'confetti') {
      return (
        <g key={i} transform={`translate(${x} ${fall}) rotate(${frame * 5 + i * 40})`}>
          <rect width={26} height={16} fill={colour} stroke={C.ink} strokeWidth={4} />
        </g>
      );
    }
    if (name === 'hearts') {
      return (
        <g
          key={i}
          transform={`translate(${x} ${1500 - ((i * 197 + frame * 5) % 1000)}) scale(1.3)`}
        >
          {shape('M 0 22 C -44 -6 -24 -36 0 -14 C 24 -36 44 -6 0 22 Z', C.brick)}
        </g>
      );
    }
    if (name === 'dust') {
      return (
        <g key={i}>
          {ball(
            (x + frame * 3) % 1080,
            620 + ((i * 97) % 700) + Math.sin(frame / 9 + i) * 20,
            14 + (i % 3) * 6,
            C.grey,
          )}
        </g>
      );
    }
    const lit = Math.floor(frame / 4 + i) % 3 === 0;
    return lit ? (
      <g key={i} transform={`translate(${x} ${640 + ((i * 149) % 620)})`}>
        {shape('M 0 -46 L 12 -12 L 46 0 L 12 12 L 0 46 L -12 12 L -46 0 L -12 -12 Z', C.mustard)}
      </g>
    ) : null;
  });
  return <>{pieces}</>;
};

function wrap(text: string, max: number): string[] {
  const lines: string[] = [];
  for (const part of text.split(' ')) {
    const last = lines[lines.length - 1];
    if (last !== undefined && last.length + part.length < max)
      lines[lines.length - 1] = `${last} ${part}`;
    else lines.push(part);
  }
  return lines;
}

/** Speech bubbles sit above the speaker and always stay inside the frame. */
const Bubbles: React.FC<{ scene: CartoonData; frame: number; length: number; view: View }> = ({
  scene,
  frame,
  length,
  view,
}) => {
  const speakers = [
    ...(scene.dave
      ? [
          {
            item: scene.dave,
            height: scene.dave.pose === 'lie' ? 260 : scene.dave.pose === 'sit' ? 560 : 620,
          },
        ]
      : []),
    ...(scene.things ?? []).map((item) => ({ item, height: THINGS[item.what].size[1] })),
  ];
  return (
    <>
      {speakers.map(({ item, height }, index) => {
        const [from, to] = item.saysWhen ?? [item.when?.[0] ?? 0, 1];
        const t = frame / length;
        const placed = place(item, frame, length);
        if (!item.says || !placed || t < from || t > to) return null;
        const spot = {
          x: view.x + (placed.x - 540) * view.zoom,
          y: view.y + (placed.y - height * (item.size ?? 1) - EYE) * view.zoom,
        };
        const text = wrap(item.says, 13);
        const width = Math.max(...text.map((row) => row.length)) * 35 + 70;
        const tall = text.length * 58 + 48;
        const x = Math.min(1050 - width / 2, Math.max(30 + width / 2, spot.x));
        const y = Math.max(500, spot.y - tall - 44);
        const grow = Math.min(1, 0.6 + (frame - from * length) / 10);
        return (
          <g
            key={index}
            transform={`translate(${x} ${y + tall}) scale(${grow}) translate(${-x} ${-y - tall})`}
          >
            {group(
              shape(
                `M ${spot.x - 26} ${y + tall - 14} L ${spot.x} ${y + tall + 42} L ${spot.x + 26} ${y + tall - 14} Z`,
                C.paper,
              ),
              box(x - width / 2, y, width, tall, C.paper, 34),
              line(
                `M ${spot.x - 18} ${y + tall - 1} L ${spot.x + 18} ${y + tall - 1}`,
                LINE + 3,
                C.paper,
              ),
            )}
            {text.map((row, i) => (
              <text
                key={i}
                x={x}
                y={y + 56 + i * 58}
                textAnchor="middle"
                dominantBaseline="central"
                fontFamily={DISPLAY}
                fontSize={46}
                fill={C.ink}
              >
                {row}
              </text>
            ))}
          </g>
        );
      })}
    </>
  );
};

/** The question, the day card and the deadpan figure line at the top. */
const Lettering: React.FC<{ scene: CartoonData; frame: number }> = ({ scene, frame }) => {
  const stamp = 1 + Math.max(0, 1 - frame / 7) * 0.7;
  return (
    <>
      {scene.title ? (
        <g>
          {scene.title.map((row, i) => {
            const size = Math.min(118, 920 / (row.length * 0.8));
            const y = 210 + i * 132;
            const last = i === (scene.title?.length ?? 0) - 1;
            return (
              <g key={i}>
                {box(
                  540 - (row.length * size * 0.8) / 2 - 34,
                  y - 66,
                  row.length * size * 0.8 + 68,
                  126,
                  last ? C.orange : C.paper,
                  8,
                )}
                <text
                  x={540}
                  y={y}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontFamily={DISPLAY}
                  fontSize={size}
                  fill={last ? C.paper : C.ink}
                >
                  {row}
                </text>
              </g>
            );
          })}
        </g>
      ) : null}
      {scene.card ? (
        <g transform={`translate(540 280) rotate(-4) scale(${stamp})`}>
          {box(-290, -92, 580, 184, C.orange, 12)}
          <text
            textAnchor="middle"
            dominantBaseline="central"
            fontFamily={DISPLAY}
            fontSize={Math.min(124, 520 / (scene.card.length * 0.8))}
            fill={C.paper}
          >
            {scene.card}
          </text>
        </g>
      ) : null}
      {scene.fig ? (
        <g transform={`translate(540 ${scene.title ? 210 + scene.title.length * 132 : 452})`}>
          {box(-(scene.fig.length * 28) / 2 - 26, -42, scene.fig.length * 28 + 52, 84, C.paper, 4)}
          <text
            textAnchor="middle"
            dominantBaseline="central"
            fontFamily={TYPEWRITER}
            fontSize={50}
            fill={C.ink}
          >
            {scene.fig}
          </text>
        </g>
      ) : null}
    </>
  );
};
