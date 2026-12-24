/** Pure frame and rig geometry for the Walter scenes (no Remotion imports). */

export const W = 1080;
export const H = 1920;

/** Sleeve length from shoulder to flipper hand in rig units. */
export const ARM_LENGTH = 250;
/** Shoulder pivots in rig units (head centre = origin). */
export const SHOULDER_LEFT = { x: -250, y: 400 } as const;
export const SHOULDER_RIGHT = { x: 250, y: 400 } as const;

/** Frame-clamped interpolation: every act animates with this one helper. */
export function ramp(frame: number, from: number, to: number, a = 0, b = 1): number {
  if (to <= from) return frame >= to ? b : a;
  const t = Math.min(1, Math.max(0, (frame - from) / (to - from)));
  return a + (b - a) * t;
}

/** Arm direction: 0 = straight down, 90 = out to +x, 180 = up. */
export function armVector(angleDeg: number, length = ARM_LENGTH): { x: number; y: number } {
  const rad = (angleDeg * Math.PI) / 180;
  return { x: Math.sin(rad) * length, y: Math.cos(rad) * length };
}

export interface WalterPose {
  /** Head centre in scene coordinates. */
  x: number;
  y: number;
  scale?: number;
  /** Body rotation in degrees around the head centre. */
  tilt?: number;
  flip?: boolean;
  /** Arm angles: 0 = down, 90 = +x, 180 = up (`left` starts at x = -250). */
  armL?: number;
  armR?: number;
}

function toWorld(lx: number, ly: number, pose: WalterPose): { x: number; y: number } {
  const scale = pose.scale ?? 1;
  let x = lx * scale;
  const y = ly * scale;
  if (pose.flip) x = -x;
  const rad = ((pose.tilt ?? 0) * Math.PI) / 180;
  return {
    x: pose.x + x * Math.cos(rad) - y * Math.sin(rad),
    y: pose.y + x * Math.sin(rad) + y * Math.cos(rad),
  };
}

/** World position of both flipper hands for a pose, in the walrus's own left/right. */
export function walterHands(pose: WalterPose): {
  left: { x: number; y: number };
  right: { x: number; y: number };
} {
  const l = armVector(pose.armL ?? 25);
  const r = armVector(pose.armR ?? 25);
  return {
    left: toWorld(SHOULDER_LEFT.x + l.x, SHOULDER_LEFT.y + l.y, pose),
    right: toWorld(SHOULDER_RIGHT.x + r.x, SHOULDER_RIGHT.y + r.y, pose),
  };
}
