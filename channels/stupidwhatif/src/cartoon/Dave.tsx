import type React from 'react';
import { Face } from './Face';
import { ball, box, group, line, shape, tube } from './ink';
import { PALETTE as C } from './theme';
import { THINGS } from './things';
import type { Mood, Pose } from './words';

/** Shoulder and elbow angle in degrees: 0 hangs down, 90 points outwards, 180 up. */
type Arm = [shoulder: number, elbow: number];
interface Rig {
  left: Arm;
  right: Arm;
  /** Leg swing in degrees. */
  legs?: number;
}

const rad = (degrees: number) => (degrees * Math.PI) / 180;

function rig(pose: Pose, frame: number): Rig {
  const swing = Math.sin(frame / 3.2);
  switch (pose) {
    case 'walk':
      return { left: [14 + swing * 22, 14], right: [14 - swing * 22, 14], legs: swing * 24 };
    case 'run': {
      const fast = Math.sin(frame / 1.8);
      return { left: [120 + fast * 45, 40], right: [120 - fast * 45, 40], legs: fast * 40 };
    }
    case 'sit':
      return { left: [28, -12], right: [28, -12] };
    case 'lie':
      return { left: [18, 0], right: [18, 0] };
    case 'hold':
      return { left: [14, 6], right: [52, 62] };
    case 'eat':
      return { left: [14, 6], right: [70 + Math.sin(frame / 3) * 9, 146] };
    case 'point':
      return { left: [16, 8], right: [92 + swing * 2, 0] };
    case 'shrug':
      return { left: [44, 84 + swing * 4], right: [44, 84 + swing * 4] };
    case 'cheer':
      return { left: [142 + swing * 12, 18], right: [142 - swing * 12, 18] };
    case 'salute':
      return { left: [12, 4], right: [130, 78] };
    case 'hug':
      return { left: [82 + swing * 5, 18], right: [82 - swing * 5, 18] };
    case 'think':
      return { left: [40, -98], right: [38, 172] };
    default:
      return { left: [13, 5], right: [13, 5] };
  }
}

function arm(side: -1 | 1, [shoulder, elbow]: Arm, from = { x: 66, y: -326 }) {
  const start = { x: side * from.x, y: from.y };
  const mid = {
    x: start.x + side * Math.sin(rad(shoulder)) * 92,
    y: start.y + Math.cos(rad(shoulder)) * 92,
  };
  const end = {
    x: mid.x + side * Math.sin(rad(shoulder + elbow)) * 92,
    y: mid.y + Math.cos(rad(shoulder + elbow)) * 92,
  };
  return { path: `M ${start.x} ${start.y} L ${mid.x} ${mid.y} L ${end.x} ${end.y}`, end };
}

const BEARDS = [
  null,
  'M -78 26 Q -70 104 0 112 Q 70 104 78 26 Q 40 62 0 60 Q -40 62 -78 26 Z',
  'M -86 14 Q -92 150 0 178 Q 92 150 86 14 Q 44 58 0 56 Q -44 58 -86 14 Z',
  'M -92 6 Q -116 210 -28 292 Q 0 262 22 304 Q 118 210 92 6 Q 46 56 0 54 Q -46 56 -92 6 Z',
];

/** Half width and half height of the inflated body; it always rests on the legs. */
const BELLIES: ([number, number] | null)[] = [null, [150, 150], [215, 190], [300, 255], [400, 330]];
const HEM = -90;

export interface DaveProps {
  pose: Pose;
  face: Mood;
  frame: number;
  holds?: string | null;
  wears?: string[];
  beard?: number;
  belly?: number;
}

/** Dave. 620 high, feet at 0,0. Dressing gown, three hairs, no plan. */
export const Dave: React.FC<DaveProps> = ({
  pose,
  face,
  frame,
  holds,
  wears = [],
  beard = 0,
  belly = 0,
}) => {
  const { left, right, legs = 0 } = rig(pose, frame);
  const round = BELLIES[belly];
  const shoulder = round ? { x: round[0] * 0.8, y: HEM - round[1] * 1.6 } : undefined;
  const leftArm = arm(-1, left, shoulder);
  const rightArm = arm(1, right, shoulder);
  const top = round ? HEM - round[1] * 2 : -352;
  const hip = 36 + (round ? round[0] * 0.2 : 0);
  const sitting = pose === 'sit';
  const held = holds ? THINGS[holds] : undefined;
  const heldScale = held ? Math.min(0.85, 190 / Math.max(...held.size)) : 1;

  const leg = (side: -1 | 1) =>
    sitting ? (
      group(
        tube(`M ${side * 40} -100 L ${side * 108} -52`, 36, C.skin),
        ball(side * 128, -46, 34, C.orange, 42),
      )
    ) : (
      <g transform={`translate(${side * hip} -120) rotate(${side * legs})`}>
        {tube('M 0 0 L 0 92', 36, C.skin)}
        {ball(side * 10, 104, 44, C.orange, 22)}
      </g>
    );

  const body = (
    <>
      {wears.includes('cape')
        ? shape('M -96 -350 L 96 -350 L 206 -40 Q 0 -90 -206 -40 Z', C.brick)
        : null}
      {sitting ? null : group(leg(-1), leg(1))}
      <g transform={`translate(0 ${sitting ? 62 : 0})`}>
        {round
          ? group(
              ball(0, HEM - round[1], round[0], C.teal, round[1]),
              shape(`M -40 ${top + 6} L 0 ${top + 96} L 40 ${top + 6} Z`, C.paper),
              line(
                `M ${-round[0] * 0.95} ${HEM - round[1] * 0.75} Q 0 ${HEM - round[1] * 0.45} ${round[0] * 0.95} ${HEM - round[1] * 0.75}`,
                24,
                C.mustard,
              ),
            )
          : group(
              shape('M -70 -352 Q -102 -210 -106 -98 L 106 -98 Q 102 -210 70 -352 Z', C.teal),
              shape('M -34 -354 L 0 -262 L 34 -354 Z', C.paper),
              line('M 0 -262 L 14 -100'),
              line('M -92 -196 L 92 -196', 24, C.mustard),
            )}
        {wears.includes('tie')
          ? shape('M -12 -346 L 12 -346 L 20 -230 L 0 -206 L -20 -230 Z', C.brick)
          : null}
      </g>
      {sitting ? group(leg(-1), leg(1)) : null}
      <g transform={`translate(0 ${sitting ? 62 : 0})`}>
        {tube(leftArm.path, 38, C.teal)}
        {ball(leftArm.end.x, leftArm.end.y, 25, C.skin)}
        <g transform={`translate(0 ${top - 118}) rotate(${Math.sin(frame / 17) * 2})`}>
          {line(
            'M -26 -112 Q -40 -150 -62 -146 M 0 -116 Q 2 -158 -8 -170 M 26 -112 Q 44 -146 60 -138',
            8,
          )}
          {ball(-100, 4, 22, C.skin)}
          {ball(100, 4, 22, C.skin)}
          {shape(
            'M -96 -20 Q -96 -122 0 -122 Q 96 -122 96 -20 Q 112 98 0 100 Q -112 98 -96 -20 Z',
            C.skin,
          )}
          {beard > 0 ? shape(BEARDS[beard] ?? '', C.brown) : null}
          <g transform="translate(0 -16) scale(1.18)">
            <Face mood={face} frame={frame} />
          </g>
          {ball(4, 0, 19, C.pink, 22)}
          <Hats wears={wears} />
        </g>
        {held ? (
          <g
            transform={`translate(${rightArm.end.x} ${rightArm.end.y + (held.size[1] * heldScale) / 2}) scale(${heldScale})`}
          >
            {held.draw()}
          </g>
        ) : null}
        {tube(rightArm.path, 38, C.teal)}
        {ball(rightArm.end.x, rightArm.end.y, 25, C.skin)}
      </g>
    </>
  );

  return pose === 'lie' ? <g transform="translate(290 -106) rotate(-90)">{body}</g> : body;
};

const Hats: React.FC<{ wears: string[] }> = ({ wears }) => (
  <>
    {wears.includes('crown') ? <g transform="translate(0 -92)">{THINGS.crown.draw()}</g> : null}
    {wears.includes('pot')
      ? group(line('M 100 -110 L 200 -130', 22), box(-108, -186, 216, 104, C.grey, 26))
      : null}
    {wears.includes('party-hat') ? shape('M -58 -98 L 6 -240 L 62 -96 Z', C.orange) : null}
    {wears.includes('santa-hat')
      ? group(
          shape('M -92 -84 Q -60 -220 50 -210 Q 130 -186 146 -96 L 92 -84 Z', C.brick),
          ball(148, -84, 25, C.paper),
          box(-106, -106, 212, 42, C.paper, 21),
        )
      : null}
    {wears.includes('elf-hat')
      ? group(
          shape('M -96 -84 Q -40 -180 60 -262 Q 70 -160 96 -84 Z', C.teal),
          ball(62, -262, 20, C.mustard),
          shape('M -110 -96 L -66 -66 L -34 -96 L 0 -62 L 34 -96 L 66 -66 L 110 -96 Z', C.brick),
        )
      : null}
  </>
);
