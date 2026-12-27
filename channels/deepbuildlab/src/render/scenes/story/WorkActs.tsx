import type { StorySceneProps } from '@youtube-factory/pipeline/episodes/scenes';
import { useCurrentFrame } from '@youtube-factory/pipeline/render/scene-time';
import type React from 'react';
import { DISPLAY_FONT, MONO_FONT } from '../../fonts';
import { PALETTE } from '../../theme';
import type { SceneProps } from '../shared';
import { SIDE_COLORS } from './CompareActs';
import { Diver } from './Diver';
import { ramp, Stage } from './ocean';

type ActProps = SceneProps<StorySceneProps>;

const CRATE_COLORS = [PALETTE.shallow, PALETTE.foam, PALETTE.sun, PALETTE.coral];
const STACK_BOTTOM = 1420;
const STACK_HEIGHT = 640;

/**
 * Everything the diver has to haul, one crate per item, as tall as its value.
 * Highlighted crates are cut loose and float away.
 */
export const CargoAct: React.FC<ActProps> = ({ props, durationInFrames }) => {
  const frame = useCurrentFrame();
  const items = props.items ?? [];
  const cutting = items.some((item) => item.highlight);
  const loaded = props.opening || cutting;
  const loose = cutting ? ramp(frame, durationInFrames * 0.35, durationInFrames * 0.85) : 0;
  const landed = items.map((_, i) => (loaded ? 1 : ramp(frame, 4 + i * 9, 16 + i * 9)));
  let floor = STACK_BOTTOM;
  const crates = items.map((item, i) => {
    const height = Math.max(76, (item.amount / 100) * STACK_HEIGHT);
    floor -= height;
    const fall = (1 - landed[i] ** 2) * -900;
    const rise = item.highlight ? -(loose ** 2) * 1500 : 0;
    return { item, i, height, y: floor + fall + rise, gone: item.highlight ? loose : 0 };
  });
  const relieved = loose > 0.3;
  const strain = loaded ? 1 : landed.reduce((sum, value) => sum + value, 0) / items.length;
  const diverY = 900 + (relieved ? -90 * loose : strain * 120);
  const tug = frame === 0 ? 0 : Math.sin(frame / 4) * 5 * strain * (1 - loose);
  return (
    <Stage>
      <path
        d={`M ${270 + tug} ${diverY + 120} Q 340 1330 430 ${STACK_BOTTOM - 40}`}
        fill="none"
        stroke={PALETTE.foam}
        strokeWidth={12}
        strokeLinecap="round"
      />
      <rect x={392} y={STACK_BOTTOM} width={576} height={24} rx={12} fill={PALETTE.abyss} />
      {crates.map(({ item, i, height, y, gone }) => (
        <g
          key={item.label}
          transform={`translate(${680 + gone * 60} ${y + height / 2}) rotate(${gone * 14})`}
          opacity={1 - Math.max(0, gone - 0.7) * 3}
        >
          <rect
            x={-270}
            y={-height / 2 + 4}
            width={540}
            height={height - 8}
            rx={20}
            fill={CRATE_COLORS[i % CRATE_COLORS.length]}
          />
          <text
            x={-240}
            dominantBaseline="central"
            fontFamily={MONO_FONT}
            fontWeight={700}
            fontSize={Math.min(36, 310 / (item.label.length * 0.6))}
            fill={PALETTE.abyss}
          >
            {item.label}
          </text>
          <text
            x={244}
            textAnchor="end"
            dominantBaseline="central"
            fontFamily={DISPLAY_FONT}
            fontWeight={800}
            fontSize={50}
            fill={PALETTE.abyss}
          >
            {item.value}
          </text>
        </g>
      ))}
      <Diver
        x={215 + tug}
        y={diverY}
        scale={0.86}
        tilt={relieved ? 0 : -10}
        armFront={relieved ? 150 + Math.sin(frame / 4) * 15 : 48}
        armBack={relieved ? -130 : 30}
        mood={relieved ? 'happy' : strain > 0.4 ? 'strain' : 'calm'}
        kick={relieved ? 0.6 : 1}
      />
    </Stage>
  );
};

/** The same code reviewed again and again; every ticket shows what one review found. */
export const ReviewsAct: React.FC<ActProps> = ({ props, durationInFrames }) => {
  const frame = useCurrentFrame();
  const counts = props.counts ?? [];
  const columns = Math.min(5, counts.length);
  const rows = Math.ceil(counts.length / columns);
  const cell = Math.min(270, 890 / columns);
  const size = cell - 24;
  const step = Math.min(24, (durationInFrames * 0.6) / counts.length);
  const seen = props.opening ? counts.length : Math.max(0, (frame - 4) / step);
  const at = Math.min(counts.length - 1, Math.floor(seen));
  const clean = counts[at] === 0;
  return (
    <Stage>
      {counts.map((count, i) => {
        const x = 515 + ((i % columns) - (columns - 1) / 2) * cell;
        const y = 790 + Math.floor(i / columns) * (cell + 14);
        const shown = props.opening ? 1 : ramp(frame, 4 + i * step, 11 + i * step);
        const pop = 1 + Math.sin(shown * Math.PI) * 0.16;
        const wobble = shown === 1 && count > 0 && frame > 0 ? Math.sin(frame / 4 + i) * 2.5 : 0;
        return (
          <g
            key={`${i}-${count}`}
            transform={`translate(${x} ${y}) scale(${pop}) rotate(${wobble})`}
          >
            <rect
              x={-size / 2}
              y={-size / 2}
              width={size}
              height={size}
              rx={28}
              fill={shown < 0.5 ? PALETTE.abyss : count ? PALETTE.coral : PALETTE.kelp}
              opacity={shown < 0.5 ? 0.45 : 1}
            />
            {shown < 0.5 ? null : (
              <text
                textAnchor="middle"
                dominantBaseline="central"
                fontFamily={DISPLAY_FONT}
                fontWeight={800}
                fontSize={size * 0.62}
                fill={PALETTE.foam}
              >
                {count}
              </text>
            )}
          </g>
        );
      })}
      <Diver
        x={515 + Math.sin(frame / 16) * 60}
        y={rows > 1 ? 1240 : 1130}
        scale={rows > 1 ? 0.62 : 0.82}
        armFront={clean ? 150 : 125 + Math.sin(frame / 2.5) * 12}
        armBack={clean ? -30 : -125 - Math.sin(frame / 2.5) * 12}
        mood={clean ? 'happy' : 'strain'}
        kick={0.6}
      />
    </Stage>
  );
};

const WINDOWS = [660, 1120];
const WINDOW_HEIGHT = 300;

function wrap(text: string, width: number): string[] {
  const out: string[] = [];
  for (const word of text.split(' ')) {
    const last = out.at(-1);
    if (last !== undefined && last.length + word.length < width) out[out.length - 1] += ` ${word}`;
    else out.push(word);
  }
  return out;
}

/** Two terminals; the highlighted one types and the diver carries its message across. */
export const TerminalsAct: React.FC<ActProps> = ({ props, durationInFrames }) => {
  const frame = useCurrentFrame();
  const items = props.items ?? [];
  const sender = Math.max(
    0,
    items.findIndex((item) => item.highlight),
  );
  const typed = props.opening ? 1 : ramp(frame, 3, durationInFrames * 0.42);
  const trip = props.opening ? 0.5 : ramp(frame, durationInFrames * 0.42, durationInFrames * 0.76);
  const answer = props.opening ? 1 : ramp(frame, durationInFrames * 0.76, durationInFrames - 6);
  const middle = [WINDOWS[0] + 210, WINDOWS[1] + 60];
  const y = middle[sender] + (middle[1 - sender] - middle[sender]) * trip;
  return (
    <Stage>
      {items.map((item, side) => {
        const active = side === sender ? trip < 1 : trip === 1;
        const visible = Math.floor(item.value.length * (side === sender ? typed : answer));
        let used = 0;
        return (
          <g key={item.label} transform={`translate(76 ${WINDOWS[side]})`}>
            <rect width={888} height={WINDOW_HEIGHT} rx={34} fill={PALETTE.foam} />
            <path
              d="M 0 78 V 34 A 34 34 0 0 1 34 0 H 854 A 34 34 0 0 1 888 34 V 78 Z"
              fill={SIDE_COLORS[side]}
            />
            <text
              x={36}
              y={42}
              dominantBaseline="central"
              fontFamily={DISPLAY_FONT}
              fontWeight={800}
              fontSize={44}
              fill={PALETTE.abyss}
            >
              {item.label}
            </text>
            {wrap(item.value, 24).map((line, i) => {
              const part = line.slice(0, Math.max(0, visible - used));
              used += line.length + 1;
              return (
                <text
                  key={line}
                  x={36}
                  y={140 + i * 58}
                  dominantBaseline="central"
                  fontFamily={MONO_FONT}
                  fontWeight={700}
                  fontSize={42}
                  fill={PALETTE.abyss}
                >
                  {i === 0 ? '> ' : '  '}
                  {part}
                </text>
              );
            })}
            {active && frame % 16 < 9 ? (
              <rect x={820} y={236} width={26} height={40} fill={PALETTE.coral} />
            ) : null}
          </g>
        );
      })}
      <Diver
        x={855}
        y={y}
        scale={0.6}
        flip
        armFront={95}
        armBack={sender ? 150 : -40}
        mood="happy"
        kick={trip > 0 && trip < 1 ? 1 : 0.4}
      />
      <g transform={`translate(765 ${y + 76}) rotate(${Math.sin(frame / 6) * 6})`}>
        <rect x={-62} y={-42} width={124} height={84} rx={12} fill={PALETTE.sun} />
        <path
          d="M -58 -36 L 0 10 L 58 -36"
          fill="none"
          stroke={PALETTE.abyss}
          strokeWidth={9}
          strokeLinejoin="round"
        />
      </g>
    </Stage>
  );
};
