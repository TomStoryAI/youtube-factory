import type React from 'react';
import { ball, group, line, shape } from './ink';
import { PALETTE as C } from './theme';
import type { Mood } from './words';

/** Eye radius, pupil radius, pupil offset, how far the lid is closed (0 to 1). */
const EYES: Record<Mood, { r: number; pupil: number; look?: [number, number]; lid?: number }> = {
  blank: { r: 25, pupil: 8 },
  happy: { r: 25, pupil: 11 },
  worried: { r: 27, pupil: 8, look: [5, 3] },
  scared: { r: 36, pupil: 5 },
  crazy: { r: 33, pupil: 7 },
  smug: { r: 25, pupil: 10, look: [8, 4], lid: 0.55 },
  sad: { r: 26, pupil: 10, look: [0, 8], lid: 0.35 },
  angry: { r: 25, pupil: 9 },
  eating: { r: 25, pupil: 9, look: [0, 8] },
  love: { r: 25, pupil: 0 },
  dead: { r: 25, pupil: 0 },
  strain: { r: 25, pupil: 0 },
};

const HEART = 'M 0 22 C -44 -6 -24 -36 0 -14 C 24 -36 44 -6 0 22 Z';

/** The same googly face for Dave and for every object that comes alive. */
export const Face: React.FC<{ mood: Mood; frame: number; seed?: number }> = ({
  mood,
  frame,
  seed = 0,
}) => {
  const eye = EYES[mood];
  const blink = (frame + 40 + seed * 37) % 96 < 4 && !['dead', 'love', 'strain'].includes(mood);
  const jitter = mood === 'scared' ? Math.sin(frame * 1.24) * 3 : 0;
  const glance = mood === 'blank' && Math.floor((frame + seed * 53) / 70) % 3 === 1 ? 7 : 0;

  const drawEye = (side: -1 | 1) => {
    const x = side * 32;
    if (mood === 'dead') return line(`M ${x - 15} -29 l 30 30 M ${x + 15} -29 l -30 30`, 11);
    if (mood === 'strain') {
      const tip = x - side * 16;
      return line(`M ${x + side * 20} -34 L ${tip} -14 L ${x + side * 20} 6`, 12);
    }
    if (mood === 'love') return <g transform={`translate(${x} -14)`}>{shape(HEART, C.brick)}</g>;
    if (blink) return line(`M ${x - 24} -14 h 48`, 11);
    const r = mood === 'crazy' && side === 1 ? eye.r * 0.62 : eye.r;
    const [dx, dy] = eye.look ?? [glance, 0];
    const lidY = -14 - r + r * 2 * (eye.lid ?? 0);
    return group(
      ball(x, -14, r, C.paper),
      <circle cx={x + dx + jitter} cy={-14 + dy} r={eye.pupil} fill={C.ink} />,
      eye.lid ? line(`M ${x - r} ${lidY} h ${r * 2}`, 11) : null,
    );
  };

  return (
    <g>
      {drawEye(-1)}
      {drawEye(1)}
      <Brows mood={mood} />
      <Mouth mood={mood} frame={frame} />
    </g>
  );
};

const Brows: React.FC<{ mood: Mood }> = ({ mood }) => {
  if (mood === 'angry' || mood === 'strain')
    return line('M -62 -58 L -14 -38 M 62 -58 L 14 -38', 13);
  if (mood === 'worried' || mood === 'sad')
    return line('M -60 -48 L -18 -64 M 60 -48 L 18 -64', 12);
  if (mood === 'scared') return line('M -60 -70 Q -34 -88 -12 -74 M 60 -70 Q 34 -88 12 -74', 11);
  if (mood === 'smug') return line('M -56 -48 h 42 M 14 -62 Q 36 -76 60 -60', 11);
  return null;
};

const Mouth: React.FC<{ mood: Mood; frame: number }> = ({ mood, frame }) => {
  switch (mood) {
    case 'happy':
    case 'love':
      return shape('M -34 36 Q 0 82 34 36 Z', C.brick);
    case 'worried':
      return line('M -28 48 q 9 -13 18 0 t 18 0 t 18 0', 9);
    case 'scared':
      return ball(0, 58, 19, C.brick, 25);
    case 'crazy':
      return group(
        shape('M -44 32 Q 0 92 44 32 Z', C.paper),
        line('M -20 37 v 22 M 0 37 v 28 M 20 37 v 22', 6),
      );
    case 'smug':
      return line('M -20 48 Q 14 58 34 34', 10);
    case 'sad':
      return line('M -26 58 Q 0 32 26 58', 10);
    case 'angry':
      return line('M -26 54 Q 0 38 26 54', 11);
    case 'strain':
      return group(
        ball(-60, 34, 25, C.brick),
        ball(60, 34, 25, C.brick),
        line(`M -26 ${50 + Math.sin(frame * 1.14) * 3} q 9 -14 18 0 t 18 0 t 18 0`, 11),
      );
    case 'eating':
      return ball(
        Math.sin(frame / 2.4) * 7,
        50,
        20,
        C.brick,
        5 + Math.abs(Math.sin(frame / 3)) * 13,
      );
    default:
      return line('M -22 48 h 44', 10);
  }
};
