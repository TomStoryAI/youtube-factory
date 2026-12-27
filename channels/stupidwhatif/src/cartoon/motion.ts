import { type Enter, type Move, spotXY } from './words';

export interface Travel {
  at: string;
  nudge?: [number, number];
  enter?: string;
  when?: [number, number];
  goTo?: string;
  goWhen?: [number, number];
  move?: string;
}

export interface Placed {
  x: number;
  y: number;
  scaleX: number;
  scaleY: number;
  turn: number;
}

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2);
const easeOut = (t: number) => 1 - (1 - t) ** 3;
/** Shoots a little over the goal and comes back. */
const overshoot = (t: number) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;

const ENTER_FRAMES = 12;

/**
 * Where someone is in this frame, or null while they are off stage. `frame`
 * counts inside the shot, `length` is the shot's length in frames, so all
 * times stay right when a new voice take changes the length.
 */
export function place(item: Travel, frame: number, length: number, seed = 0): Placed | null {
  const [from, to] = item.when ?? [0, 1];
  const progress = frame / Math.max(1, length);
  if (progress < from || (to < 1 && progress >= to)) return null;

  let [x, y] = spotXY(item.at);
  x += item.nudge?.[0] ?? 0;
  y += item.nudge?.[1] ?? 0;
  const base = { scaleX: 1, scaleY: 1, turn: 0 };

  if (item.goTo) {
    const [gx, gy] = spotXY(item.goTo);
    const [a, b] = item.goWhen ?? [0.2, 0.8];
    const t = easeInOut(clamp((progress - a) / Math.max(0.01, b - a)));
    x += (gx + (item.nudge?.[0] ?? 0) - x) * t;
    y += (gy + (item.nudge?.[1] ?? 0) - y) * t;
  }

  const since = frame - from * length;
  const t = clamp(since / ENTER_FRAMES);
  switch ((item.enter ?? 'none') as Enter) {
    case 'pop':
      base.scaleX = Math.max(0.01, overshoot(t));
      base.scaleY = base.scaleX;
      break;
    case 'drop': {
      y -= (1 - t * t) * 1500;
      const squash = t >= 1 ? Math.max(0, 1 - (since - ENTER_FRAMES) / 8) * 0.22 : 0;
      base.scaleX = 1 + squash;
      base.scaleY = 1 - squash;
      break;
    }
    case 'rise':
      y += (1 - easeOut(t)) * 900;
      break;
    case 'from-left':
      x -= (1 - easeOut(t)) * 1100;
      break;
    case 'from-right':
      x += (1 - easeOut(t)) * 1100;
      break;
  }

  const clock = frame + seed * 11;
  switch ((item.move ?? 'still') as Move) {
    case 'hop': {
      const jump = Math.abs(Math.sin(clock / 5));
      y -= jump * 70;
      base.scaleY *= 0.94 + jump * 0.08;
      break;
    }
    case 'shake':
      // About 5 times per second; faster turns into a blur at 60 pictures per second.
      x += Math.sin(clock * 1.04) * 7;
      base.turn = Math.sin(clock * 1.44) * 2.5;
      break;
    case 'sway':
      base.turn = Math.sin(clock / 9) * 6;
      break;
    case 'float':
      y += Math.sin(clock / 11) * 24;
      break;
    case 'march':
      y -= Math.abs(Math.sin(clock / 4)) * 22;
      base.turn = Math.sin(clock / 4) * 6;
      break;
    case 'spin':
      base.turn = clock * 9;
      break;
    default:
      base.scaleY *= 1 + Math.sin(clock / 12) * 0.008;
  }
  return { x, y, ...base };
}
