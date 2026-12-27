import { useCurrentFrame } from '@youtube-factory/pipeline/render/scene-time';
import type React from 'react';
import { CAPTION_FONT } from '../../fonts';
import { PALETTE } from '../../theme';
import { walterHands } from './motion';
import {
  BRAIN_STRIP,
  Brain,
  brainPoint,
  Card,
  Clipboard,
  LabelPill,
  Pencil,
  Ripple,
} from './props';
import { Stage } from './stage';
import type { ActProps } from './types';
import { Walter } from './Walter';

/**
 * S06: Walter as researcher (clipboard + pencil) in front of the experiment
 * board: year 1998, two brain-scan cards. Left: foreign feather, a big
 * tomato-red spot in the touch strip. Right: own hand, only a small pale
 * spot. A retro scanner ring sweeps over each strip.
 */
export const StudyScanAct: React.FC<ActProps> = ({ props }) => {
  const frame = useCurrentFrame();
  const items = props.items ?? [
    { label: 'Fremde Feder', value: 'laut', amount: 100 },
    { label: 'Eigene Hand', value: 'leise', amount: 22 },
  ];

  const walterPose = { x: 126, y: 1120, scale: 0.44, armL: 60, armR: 150 } as const;
  const hands = walterHands(walterPose);

  const cards = [
    { x: 292, center: 438, item: items[0], big: true, color: PALETTE.tomato },
    { x: 604, center: 750, item: items[1], big: false, color: PALETTE.teal },
  ];
  const scanT = (frame % 44) / 44;

  return (
    <Stage>
      {/* experiment board */}
      <Card x={270} y={560} w={670} h={880} fill={PALETTE.tusk} />
      <text x={306} y={676} fontFamily={CAPTION_FONT} fontSize={70} fill={PALETTE.tomato}>
        {props.year ?? '1998'}
      </text>
      <line
        x1={490}
        y1={652}
        x2={900}
        y2={652}
        stroke={PALETTE.ink}
        strokeWidth={8}
        strokeDasharray="18 14"
        opacity={0.45}
        strokeLinecap="round"
      />

      {cards.map(({ x, center, item, big, color }) => {
        const brainPose = { x: center, y: 930, scale: 0.4 };
        const strip = brainPoint(brainPose, BRAIN_STRIP);
        return (
          <g key={item.label}>
            <Card x={x} y={740} w={292} h={560} />
            <Brain
              x={brainPose.x}
              y={brainPose.y}
              scale={brainPose.scale}
              cerebellumFill={PALETTE.teal}
              stripFill={PALETTE.tomato}
              stripOpacity={big ? 1 : 0.25}
            />
            {big ? (
              <ellipse
                cx={strip.x}
                cy={strip.y}
                rx={56}
                ry={34}
                fill={PALETTE.tomato}
                stroke={PALETTE.ink}
                strokeWidth={12}
              />
            ) : (
              <ellipse
                cx={strip.x}
                cy={strip.y}
                rx={20}
                ry={13}
                fill={PALETTE.tomato}
                opacity={0.65}
              />
            )}
            {/* retro scanner ring */}
            <Ripple
              x={strip.x}
              y={strip.y}
              r={30 + (big ? 70 : 44) * scanT}
              color={PALETTE.mustard}
              width={8}
              opacity={0.85 * (1 - scanT)}
            />
            <LabelPill x={center} y={1160} text={item.label} fill={PALETTE.teal} size={26} />
            <text
              x={center}
              y={1262}
              textAnchor="middle"
              fontFamily={CAPTION_FONT}
              fontSize={46}
              fill={color}
            >
              {item.value}
            </text>
          </g>
        );
      })}

      {/* Walter as researcher */}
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
      <Clipboard x={hands.left.x} y={hands.left.y - 10} angle={-8} scale={0.72} />
      <Pencil x={hands.right.x} y={hands.right.y} angle={-75} scale={0.7} />
    </Stage>
  );
};
