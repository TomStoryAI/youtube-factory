import type { StorySceneProps } from '@youtube-factory/pipeline/episodes/scenes';
import { useCurrentFrame } from '@youtube-factory/pipeline/render/scene-time';
import type React from 'react';
import { AbsoluteFill } from 'remotion';
import { DISPLAY_FONT, MONO_FONT } from '../../fonts';
import { PALETTE } from '../../theme';
import type { SceneProps } from '../shared';
import { SIDE_COLORS } from './CompareActs';
import { Diver } from './Diver';
import { H, ramp, Stage, W } from './ocean';

type ActProps = SceneProps<StorySceneProps>;

const BIG = { x: 500, y: 905, scale: 1.3 };

/** A drawing turns into the finished figure: line art right of the edge, colour left of it. */
export const BlueprintAct: React.FC<ActProps> = ({ durationInFrames }) => {
  const frame = useCurrentFrame();
  const edge = ramp(frame, 12, durationInFrames * 0.66) * (W + 40) - 20;
  const alive = edge > W;
  const pose = {
    ...BIG,
    armFront: alive ? 150 + Math.sin(frame / 3) * 22 : 95,
    armBack: alive ? -50 : -95,
    mood: 'happy' as const,
    kick: alive ? 0.7 : 0,
  };
  return (
    <>
      <Stage>
        <Diver {...pose} />
      </Stage>
      <AbsoluteFill
        style={{ clipPath: `inset(0 0 0 ${Math.max(0, edge)}px)`, background: PALETTE.abyss }}
      >
        <Stage>
          <defs>
            <pattern id="blueprint-grid" width="60" height="60" patternUnits="userSpaceOnUse">
              <path
                d="M 60 0 H 0 V 60"
                fill="none"
                stroke={PALETTE.lagoon}
                strokeWidth={2}
                opacity={0.4}
              />
            </pattern>
            <filter id="line-art" x="-20%" y="-20%" width="140%" height="140%">
              <feConvolveMatrix
                order="3"
                kernelMatrix="-1 -1 -1 -1 8 -1 -1 -1 -1"
                preserveAlpha="true"
              />
              <feColorMatrix values="0 0 0 0 0.94  0 0 0 0 0.98  0 0 0 0 0.96  4 4 4 0 0" />
              <feMorphology operator="dilate" radius="1.4" />
            </filter>
          </defs>
          <rect width={W} height={H} fill="url(#blueprint-grid)" />
          <g filter="url(#line-art)">
            <rect x={-60} y={-60} width={W + 120} height={H + 120} fill={PALETTE.abyss} />
            <Diver {...pose} />
          </g>
          <g stroke={PALETTE.sun} strokeWidth={5} fill="none">
            <path d="M 860 785 V 1385 M 840 785 H 880 M 840 1385 H 880" />
          </g>
          <text
            x={905}
            y={1085}
            transform="rotate(90 905 1085)"
            textAnchor="middle"
            fontFamily={MONO_FONT}
            fontWeight={700}
            fontSize={40}
            fill={PALETTE.sun}
          >
            {'<Diver />'}
          </text>
        </Stage>
      </AbsoluteFill>
      {alive ? null : (
        <div
          style={{
            position: 'absolute',
            left: edge - 7,
            top: 0,
            width: 14,
            height: H,
            background: PALETTE.sun,
          }}
        />
      )}
    </>
  );
};

const TUBES = [255, 775];
const TUBE_TOP = 985;

/**
 * Which work goes where. Highlighted tubes take their parcels and show their
 * list. No highlight = the open question; both = the summary to screenshot.
 */
export const GatesAct: React.FC<ActProps> = ({ props }) => {
  const frame = useCurrentFrame();
  const items = props.items ?? [];
  const lit = items.map((item) => item.highlight === true);
  const open = !lit.includes(true);
  const both = lit.every(Boolean);
  const jobs = items.map((item) => item.value.split(',').map((name) => name.trim()));
  const sideOf = (i: number) => (both ? i % 2 : Math.max(0, lit.indexOf(true)));
  const strength = (side: number) => (open || lit[side] ? 1 : 0.35);
  const gulp = frame > 26 ? Math.max(0, Math.sin((frame - 26) / 3.2)) : 0;
  const swing = Math.sin(frame / 9);
  return (
    <Stage>
      {TUBES.map((x, side) => (
        <ellipse
          key={x}
          cx={x}
          cy={TUBE_TOP}
          rx={150}
          ry={36}
          fill={PALETTE.abyss}
          stroke={SIDE_COLORS[side]}
          strokeWidth={14}
          opacity={strength(side)}
        />
      ))}
      {open ? (
        <Parcel
          name="my next task"
          transform={`translate(${515 + swing * 215} ${790 + Math.abs(swing) * 60}) rotate(${swing * 13}) scale(${ramp(frame, 0, 7)})`}
        />
      ) : (
        [0, 1, 2, 3, 4].map((i) => {
          const p = ramp(frame, 3 + i * 17, 31 + i * 17);
          if (p === 0 || p === 1) return null;
          const side = sideOf(i);
          const over = Math.min(1, p / 0.6);
          const drop = Math.max(0, (p - 0.6) / 0.4);
          const list = jobs[side];
          const x = 515 + (TUBES[side] - 515) * over;
          const y = 700 - Math.sin(over * Math.PI) * 60 + over * 90 + drop * drop * 330;
          return (
            <Parcel
              key={i}
              name={list[(both ? Math.floor(i / 2) : i) % list.length]}
              transform={`translate(${x} ${y}) rotate(${(side ? 1 : -1) * Math.sin(over * Math.PI) * 12}) scale(${Math.min(1, p * 8) * (1 - drop * 0.25)})`}
            />
          );
        })
      )}
      {TUBES.map((x, side) => {
        const wide = lit[side] ? 150 + gulp * 12 : 150;
        return (
          <g key={x}>
            <path
              d={`M ${x - 150} ${TUBE_TOP} A 150 36 0 0 0 ${x + 150} ${TUBE_TOP} Q ${x + wide} 1200 ${x + 150} 1450 A 150 36 0 0 1 ${x - 150} 1450 Q ${x - wide} 1200 ${x - 150} ${TUBE_TOP} Z`}
              fill={SIDE_COLORS[side]}
              opacity={strength(side)}
            />
            <text
              x={x}
              y={1120}
              textAnchor="middle"
              fontFamily={DISPLAY_FONT}
              fontWeight={800}
              fontSize={52}
              fill={PALETTE.abyss}
              opacity={open || lit[side] ? 1 : 0.6}
            >
              {items[side].label}
            </text>
            {open ? (
              <text
                x={x}
                y={1330 + (side ? -swing : swing) * 14}
                textAnchor="middle"
                fontFamily={DISPLAY_FONT}
                fontWeight={800}
                fontSize={190}
                fill={PALETTE.abyss}
              >
                ?
              </text>
            ) : (
              jobs[side].map((job, i) => (
                <text
                  key={job}
                  x={x}
                  y={1205 + i * 62}
                  textAnchor="middle"
                  fontFamily={MONO_FONT}
                  fontWeight={700}
                  fontSize={34}
                  fill={PALETTE.abyss}
                  opacity={both ? 1 : lit[side] ? ramp(frame, 8 + i * 8, 14 + i * 8) : 0}
                >
                  {job}
                </text>
              ))
            )}
          </g>
        );
      })}
      <Diver
        x={515}
        y={1080}
        scale={0.6}
        flip={open ? swing < 0 : !both && lit[0]}
        armFront={both ? 150 + Math.sin(frame / 4) * 16 : 105 + Math.sin(frame / 4) * 12}
        armBack={both ? -150 - Math.sin(frame / 4) * 16 : -25}
        mood={open ? 'calm' : 'happy'}
        kick={0.6}
      />
    </Stage>
  );
};

const Parcel: React.FC<{ name: string; transform: string }> = ({ name, transform }) => {
  const width = name.length * 24 + 64;
  return (
    <g transform={transform}>
      <rect x={-width / 2} y={-42} width={width} height={84} rx={24} fill={PALETTE.foam} />
      <text
        textAnchor="middle"
        dominantBaseline="central"
        fontFamily={MONO_FONT}
        fontWeight={700}
        fontSize={40}
        fill={PALETTE.abyss}
      >
        {name}
      </text>
    </g>
  );
};
