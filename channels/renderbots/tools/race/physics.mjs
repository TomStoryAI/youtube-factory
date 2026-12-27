/**
 * Marbles on an upright track, seen from the front. Same input, same race: nothing here knows who should
 * win. Length in units (a marble is one unit wide), y grows upwards, the marbles run down.
 */
export const R = 0.5;
export const FPS = 60;
const STEPS = 16; // physics steps per picture
const GRAVITY = -19;
const DRAG = 0.045;
const CELL = 4;

/** Small repeatable random numbers (mulberry32). */
export function random(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Where a part is at time t, and how fast its ends move. Parts without motion never change. */
export function place(part, t) {
  const m = part.motion;
  if (!m) return part;
  if (m.type === 'gate') return t >= m.openAt ? null : part;
  if (m.type === 'spin' || m.type === 'swing') {
    const angle =
      m.type === 'spin' ? m.phase + m.speed * t : m.wide * Math.sin(m.phase + m.speed * t);
    const [c, s] = [Math.cos(angle), Math.sin(angle)];
    const turn = (x, y) => [m.cx + x * c - y * s, m.cy + x * s + y * c];
    const [ax, ay] = turn(part.ax, part.ay);
    const [bx, by] = turn(part.bx, part.by);
    return { ...part, ax, ay, bx, by };
  }
  const angle = m.phase + m.speed * t;
  const [x, y] = [m.dx * Math.sin(angle), m.dy * Math.sin(angle)];
  return { ...part, ax: part.ax + x, ay: part.ay + y, bx: part.bx + x, by: part.by + y };
}

function surfaceSpeed(part, t, x, y) {
  const m = part.motion;
  if (m?.type === 'spin' || m?.type === 'swing') {
    const turn = m.type === 'spin' ? m.speed : m.wide * m.speed * Math.cos(m.phase + m.speed * t);
    return [-turn * (y - m.cy), turn * (x - m.cx)];
  }
  if (m?.type === 'slide') {
    const k = m.speed * Math.cos(m.phase + m.speed * t);
    return [m.dx * k, m.dy * k];
  }
  return [0, 0];
}

function reach(part) {
  const m = part.motion;
  if (m?.type === 'spin' || m?.type === 'swing') {
    const r = Math.max(Math.hypot(part.ax, part.ay), Math.hypot(part.bx, part.by));
    return [m.cy - r - part.r, m.cy + r + part.r];
  }
  const extra = part.r + (m?.type === 'slide' ? Math.abs(m.dy) : 0);
  return [Math.min(part.ay, part.by) - extra, Math.max(part.ay, part.by) + extra];
}

/** Pushes ball b out of a surface with normal (nx, ny). Returns the speed of the hit. */
function bounce(b, nx, ny, sx, sy, e, mu) {
  const vx = b.vx + b.w * ny * R - sx;
  const vy = b.vy - b.w * nx * R - sy;
  const vn = vx * nx + vy * ny;
  if (vn >= 0) return 0;
  const jn = -(1 + (vn < -1.2 ? e : 0)) * vn;
  const vt = -vx * ny + vy * nx;
  const jt = Math.max(-mu * jn, Math.min(mu * jn, (-vt * 2) / 7));
  b.vx += jn * nx - jt * ny;
  b.vy += jn * ny + jt * nx;
  b.w -= jt / (0.4 * R);
  return -vn;
}

/**
 * Runs one race. `air` changes the world: gravity, grip and bounce are factors, wind is a push that
 * swings from side to side. Ends `tail` seconds after `places` marbles crossed the line, or after `limit` seconds.
 * @returns {{seconds:number, frames:Float32Array[], order:{racer:number,t:number}[], hits:number[][],
 *   nudges:number[][]}} each frame holds x, y and angle of every marble
 */
export function race(
  track,
  count,
  { seed = 1, places = count, tail = 4, limit = 240, air = {} } = {},
) {
  const { gravity = 1, grip = 1, bounce: spring = 1, wind = 0 } = air;
  const rand = random(seed);
  const slots = track.start.slice(0, count);
  if (slots.length < count) throw new Error(`track has ${slots.length} start places for ${count}`);
  for (let i = slots.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [slots[i], slots[j]] = [slots[j], slots[i]];
  }
  const balls = slots.map(([x, y]) => ({
    x: x + (rand() - 0.5) * 0.06,
    y: y + (rand() - 0.5) * 0.06,
    vx: 0,
    vy: 0,
    a: (rand() - 0.5) * 0.3, // upright at the gate, so every flag can be read
    w: 0,
    deepest: y,
    restAt: 0,
  }));
  const cells = new Map();
  for (const part of track.parts) {
    const [low, high] = reach(part);
    for (let c = Math.floor((low - R) / CELL); c <= Math.floor((high + R) / CELL); c++) {
      if (!cells.has(c)) cells.set(c, []);
      cells.get(c).push(part);
    }
  }
  const dt = 1 / FPS / STEPS;
  const frames = [];
  const hits = [];
  const order = [];
  const done = new Set();
  const nudges = [];
  let endAt = limit;
  for (let f = 0; f / FPS < endAt; f++) {
    const frame = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) frame.set([balls[i].x, balls[i].y, balls[i].a], i * 3);
    frames.push(frame);
    const loudest = new Map();
    for (let step = 0; step < STEPS; step++) {
      const t = f / FPS + step * dt;
      const placed = new Map();
      for (let i = 0; i < count; i++) {
        const b = balls[i];
        b.vy += GRAVITY * gravity * dt;
        if (wind && t > track.opens) b.vx += wind * Math.sin((t - track.opens) * 1.1) * dt;
        const drag = 1 - DRAG * dt * Math.hypot(b.vx, b.vy);
        b.vx *= drag;
        b.vy *= drag;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.a += b.w * dt;
        for (const part of cells.get(Math.floor(b.y / CELL)) ?? []) {
          if (!placed.has(part)) placed.set(part, place(part, t));
          const p = placed.get(part);
          if (!p) continue;
          const [ex, ey] = [p.bx - p.ax, p.by - p.ay];
          const length = ex * ex + ey * ey;
          const k = length
            ? Math.max(0, Math.min(1, ((b.x - p.ax) * ex + (b.y - p.ay) * ey) / length))
            : 0;
          const [px, py] = [p.ax + ex * k, p.ay + ey * k];
          let [nx, ny] = [b.x - px, b.y - py];
          const d = Math.hypot(nx, ny);
          if (d >= R + p.r || d === 0) continue;
          nx /= d;
          ny /= d;
          b.x += nx * (R + p.r - d) * 0.6;
          b.y += ny * (R + p.r - d) * 0.6;
          const [sx, sy] = surfaceSpeed(part, t, px, py);
          const speed = bounce(b, nx, ny, sx, sy, Math.min(1.15, p.e * spring), p.mu * grip);
          if (speed > 2.5 && speed > (loudest.get(i)?.[3] ?? 0))
            loudest.set(i, [t, px, py, speed, p.sound]);
        }
      }
      for (let i = 0; i < count; i++)
        for (let j = i + 1; j < count; j++) {
          const [a, b] = [balls[i], balls[j]];
          const dy = a.y - b.y;
          if (dy > 1 || dy < -1) continue;
          const dx = a.x - b.x;
          const d = Math.hypot(dx, dy);
          if (d >= 2 * R || d === 0) continue;
          const [nx, ny] = [dx / d, dy / d];
          const push = (2 * R - d) * 0.3;
          a.x += nx * push;
          a.y += ny * push;
          b.x -= nx * push;
          b.y -= ny * push;
          const vn = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
          if (vn >= 0) continue;
          const jn = (-(1 + (vn < -1.2 ? 0.55 : 0)) * vn) / 2;
          const vt =
            -(a.vx + a.w * ny * R - b.vx + b.w * ny * R) * ny +
            (a.vy - a.w * nx * R - b.vy - b.w * nx * R) * nx;
          const jt = Math.max(-0.12 * jn, Math.min(0.12 * jn, -vt / 7));
          a.vx += jn * nx - jt * ny;
          a.vy += jn * ny + jt * nx;
          b.vx -= jn * nx - jt * ny;
          b.vy -= jn * ny + jt * nx;
          a.w -= jt / (0.4 * R);
          b.w -= jt / (0.4 * R);
          if (-vn > 2.5 && -vn > (loudest.get(i)?.[3] ?? 0))
            loudest.set(i, [t, (a.x + b.x) / 2, (a.y + b.y) / 2, -vn, 'marble']);
        }
      for (let i = 0; i < count; i++)
        if (!done.has(i) && balls[i].y < track.finish) {
          done.add(i);
          order.push({ racer: i, t });
          if (order.length === places) endAt = Math.min(limit, t + tail);
        }
    }
    for (const hit of loudest.values()) hits.push(hit);
    // A marble that gets no deeper for fifteen seconds gets a small kick. It is counted: a good track needs none.
    const now = f / FPS;
    for (let i = 0; i < count; i++) {
      const b = balls[i];
      if (done.has(i) || now < track.opens || b.y < b.deepest - 0.5) {
        b.deepest = b.y;
        b.restAt = now;
      } else if (now - b.restAt > 15) {
        b.vx += (rand() - 0.5) * 14;
        b.vy += 6;
        b.restAt = now;
        nudges.push([now, b.x, b.y]);
      }
    }
  }
  return { seconds: frames.length / FPS, frames, order, hits, nudges };
}
