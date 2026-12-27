import type { StorySceneProps } from '@youtube-factory/pipeline/episodes/scenes';
import { useCurrentFrame } from '@youtube-factory/pipeline/render/scene-time';
import type React from 'react';
import { DISPLAY_FONT, MONO_FONT } from '../../fonts';
import { PALETTE } from '../../theme';
import type { SceneProps } from '../shared';
import { SIDE_COLORS } from './CompareActs';
import { Diver } from './Diver';
import { ramp, Stage, useSpring } from './ocean';

type ActProps = SceneProps<StorySceneProps>;

const CHART = { left: 84, right: 946, base: 1400, height: 520 };

/** Middle of the longest run of empty days, measured in bars from the left. */
function longestBreak(days: Array<[number, number]>): { middle: number } | undefined {
  let best = { start: 0, length: 0 };
  let start = 0;
  days.forEach(([a, b], i) => {
    if (a + b > 0) start = i + 1;
    else if (i + 1 - start > best.length) best = { start, length: i + 1 - start };
  });
  return best.length >= 3 ? { middle: best.start + best.length / 2 } : undefined;
}

/** The personal logbook: one bar per day, stacked by model, with a running total. */
export const LogbookAct: React.FC<ActProps> = ({ props, durationInFrames }) => {
  const frame = useCurrentFrame();
  const days = props.days ?? [];
  const first = props.firstDay ?? 1;
  const top = Math.max(...days.map(([a, b]) => a + b));
  const slot = (CHART.right - CHART.left) / days.length;
  const grow = ramp(frame, 3, durationInFrames * 0.72) * days.length;
  const counted = days.reduce(
    (sum, [a, b], i) => sum + (a + b) * Math.max(0, Math.min(1, grow - i)),
    0,
  );
  const height = (value: number) => (value / top) * CHART.height;
  // The diver floats over the longest break, so no bar is ever covered.
  const rest = longestBreak(days);
  const spot = rest
    ? { x: CHART.left + slot * rest.middle, y: 1185 + Math.sin(frame / 9) * 14 }
    : { x: 880, y: 640 };
  const done = grow >= days.length;
  return (
    <Stage>
      <text
        x={84}
        y={742}
        fontFamily={DISPLAY_FONT}
        fontWeight={800}
        fontSize={150}
        fill={PALETTE.foam}
      >
        {Math.round(counted).toLocaleString('en-US')}
      </text>
      <text
        x={90}
        y={800}
        fontFamily={MONO_FONT}
        fontWeight={700}
        fontSize={38}
        fill={PALETTE.foam}
      >
        AI answers
      </text>
      {days.map(([a, b], i) => {
        const p = Math.max(0, Math.min(1, grow - i));
        const x = CHART.left + slot * i + 5;
        const ha = height(a) * p;
        const hb = height(b) * p;
        return (
          <g key={first + i}>
            <rect
              x={x}
              y={CHART.base - ha}
              width={slot - 10}
              height={ha}
              rx={Math.min(8, ha / 2)}
              fill={SIDE_COLORS[0]}
            />
            <rect
              x={x}
              y={CHART.base - ha - hb}
              width={slot - 10}
              height={hb}
              rx={Math.min(8, hb / 2)}
              fill={SIDE_COLORS[1]}
            />
            <text
              x={x + slot / 2 - 5}
              y={CHART.base + 42}
              textAnchor="middle"
              fontFamily={MONO_FONT}
              fontWeight={700}
              fontSize={29}
              fill={PALETTE.foam}
              opacity={i <= grow ? 1 : 0.4}
            >
              {first + i}
            </text>
          </g>
        );
      })}
      {(props.items ?? []).map((item, i) => (
        <g key={item.label} transform={`translate(${430 + i * 270} 787)`}>
          <circle r={15} cy={-1} fill={SIDE_COLORS[i]} />
          <text
            x={28}
            y={13}
            fontFamily={MONO_FONT}
            fontWeight={700}
            fontSize={38}
            fill={PALETTE.foam}
          >
            {item.label}
          </text>
        </g>
      ))}
      <Diver
        x={spot.x}
        y={spot.y}
        scale={0.42}
        tilt={done ? 0 : 10}
        armFront={done ? 160 : 112}
        armBack={done ? -160 : -20}
        mood="happy"
        kick={0.6}
      />
    </Stage>
  );
};

/** The call to action: where the tool is, the one command, and what it prints. */
export const RepoAct: React.FC<ActProps> = ({ props }) => {
  const frame = useCurrentFrame();
  const pop = useSpring(0, 13, 140);
  const command = props.command ?? '';
  const typed = command.slice(0, Math.floor(ramp(frame, 16, 36, 0, command.length)));
  const [owner, name] = (props.repo ?? '/').split('/');
  const size = Math.min(42, Math.floor(728 / ((command.length + 3) * 0.6)));
  return (
    <>
      <Stage>
        <Diver
          x={735}
          y={1235}
          scale={0.72}
          flip
          armFront={140 + Math.sin(frame / 4) * 12}
          armBack={-30}
          mood="happy"
        />
      </Stage>
      <div
        style={{
          position: 'absolute',
          left: 76,
          top: 610,
          width: 890,
          transform: `scale(${pop}) rotate(${(1 - pop) * -5}deg)`,
          borderRadius: 40,
          background: PALETTE.foam,
          padding: '38px 44px 42px',
          boxShadow: '0 34px 70px rgba(8, 38, 45, 0.35)',
          fontFamily: MONO_FONT,
          fontWeight: 700,
          color: PALETTE.abyss,
        }}
      >
        <div style={{ fontSize: 34, color: PALETTE.reef }}>github.com/{owner}/</div>
        <div style={{ fontFamily: DISPLAY_FONT, fontWeight: 800, fontSize: 88, lineHeight: 1.15 }}>
          {name}
        </div>
        <div
          style={{
            marginTop: 26,
            borderRadius: 24,
            background: PALETTE.abyss,
            color: PALETTE.foam,
            padding: '26px 32px 30px',
            fontSize: size,
            whiteSpace: 'pre',
          }}
        >
          <span style={{ color: PALETTE.sun }}>{'$ '}</span>
          {typed}
          <span style={{ opacity: frame % 16 < 9 ? 1 : 0 }}>▍</span>
          {(props.items ?? []).map((item, i) => {
            const p = ramp(frame, 42 + i * 7, 60 + i * 7);
            return (
              <div
                key={item.label}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 20,
                  marginTop: 18,
                  fontSize: 34,
                }}
              >
                <span style={{ width: 190, opacity: Math.min(1, p * 4) }}>{item.label}</span>
                <span
                  style={{
                    width: 400 * (item.amount / 100) * p,
                    height: 34,
                    borderRadius: 17,
                    background: SIDE_COLORS[i],
                  }}
                />
                <span style={{ opacity: p }}>{item.value}</span>
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
};
