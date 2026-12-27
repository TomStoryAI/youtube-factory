/**
 * Film 006: they were typing, then they stopped. One camera move from your phone through your head,
 * along a thread into another window, out over the whole city and back to your phone.
 * Everything is a function of the time t; glowing lines are painted on a canvas, figures and phones are drawn by React.
 */
import { gsap } from 'gsap';
import type React from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import {
  A,
  B,
  C,
  clamp,
  D,
  ease,
  G,
  type Mood,
  mix,
  Person,
  pop,
  YOU,
} from '../../src/drawn/people';
import { PHRASES, seconds, story } from '../audio/voice-006.mjs';

export { seconds };
export const fonts =
  'https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@800&display=block';

/** Length of the story; the voice stretches it to `seconds` of film. */
const T = 30;
const TAU = Math.PI * 2;
const FONT = "'Bricolage Grotesque'";
const text = { fontFamily: FONT, fontWeight: 800 } as const;
const rand = (n: number) => (((Math.sin(n * 127.1 + 311.7) * 43758.5453) % 1) + 1) % 1;
const swing = gsap.parseEase('power2.inOut');
const land = gsap.parseEase('power4.out');
/** 0 to 1 between a and b, with one of the GSAP curves. */
const move = (curve: (x: number) => number, t: number, a: number, b: number) =>
  curve(clamp((t - a) / (b - a)));
type Point = [number, number];

// ---- the city: every window is a small picture in the format of the film -------------------------------------------
const WIDE = 162;
const HIGH = 288;
/** At this size of the world one window fills the picture. */
const FULL = 1080 / WIDE;
const COLS = 9;
const ROWS = 12;
/** Neighbouring houses have their floors at different heights. */
const at = (col: number, row: number): Point => [
  col * 262,
  row * 392 + [0, 150, -70, 90][(((col >> 1) % 4) + 4) % 4],
];
const ME = at(3, 7);
const FRIEND = at(5, 4);
const MIDDLE = at(4, 5.6);
const NEAR = 0.98;
const FAR = 0.66;
const same = (a: Point, b: Point) => a[0] === b[0] && a[1] === b[1];

/** Way of a thread from phone to phone; low is where the first phone lies in its window. */
const curve = ([ax, ay]: Point, [bx, by]: Point, bend: number, low = 100) => {
  const [mx, my] = [(ax + bx) / 2 + (by - ay) * bend, (ay + by) / 2 - Math.abs(bx - ax) * 0.3 - 60];
  return (k: number): Point => {
    const n = 1 - k;
    return [
      n * n * ax + 2 * n * k * mx + k * k * bx,
      n * n * ay + 2 * n * k * my + k * k * by + mix(low, 100, k),
    ];
  };
};
type Edge = { way: (k: number) => Point; joins: number; waits: boolean; n: number };
const ours: Edge = { way: curve(ME, FRIEND, 0.12, 60), joins: 23.55, waits: true, n: 0 };
const edges: Edge[] = [ours];
for (let n = 1; n < 120; n++) {
  const col = Math.floor(rand(n) * COLS);
  const row = Math.floor(rand(n + 0.3) * ROWS);
  const to: Point = [
    col + Math.round((rand(n + 0.5) - 0.5) * 5),
    row + Math.round((rand(n + 0.7) - 0.5) * 4),
  ];
  if (to[0] < 0 || to[0] >= COLS || to[1] < 0 || to[1] >= ROWS) continue;
  const [a, b] = [at(col, row), at(...to)];
  if (same(a, b) || [a, b].some((p) => same(p, ME) || same(p, FRIEND))) continue;
  const [x, y] = ours.way(0.5);
  const away = Math.hypot((a[0] + b[0]) / 2 - x, (a[1] + b[1]) / 2 - y);
  edges.push({
    way: curve(a, b, (rand(n + 0.9) - 0.5) * 0.5),
    joins: 23.95 + away / 1150 + rand(n + 0.1) * 0.25,
    waits: n < 46,
    n,
  });
}

/** Camera over the city: middle of the picture and size. */
function camera(t: number): { x: number; y: number; s: number } {
  const zoom = (from: [Point, number], to: [Point, number], k: number) => {
    const s = Math.exp(mix(Math.log(from[1]), Math.log(to[1]), k));
    // The point that stays in place while zooming really stays in place.
    const w = from[1] === to[1] ? k : (1 / s - 1 / from[1]) / (1 / to[1] - 1 / from[1]);
    return { x: mix(from[0][0], to[0][0], w), y: mix(from[0][1], to[0][1], w), s };
  };
  if (t < 12.8) {
    const [x, y] = ours.way(spark(t));
    const near = mix(1, 0, ease(t, 9.3, 10.4)) + ease(t, 11.7, 12.75);
    const s = Math.exp(mix(Math.log(1.75), Math.log(FULL), near));
    const goal = t < 11 ? ME : FRIEND;
    const hold = near ** 0.6;
    return { x: mix(x, goal[0], hold), y: mix(y, goal[1], hold), s };
  }
  if (t < 20.9) return zoom([FRIEND, FULL], [MIDDLE, NEAR], move(swing, t, 18.5, 20.9));
  if (t < 25.9) return zoom([MIDDLE, NEAR], [MIDDLE, FAR], ease(t, 20.9, 25.9));
  return zoom([MIDDLE, FAR], [ME, FULL], move(swing, t, 25.9, 27.3));
}
/** How far the light has run from you to the friend. */
const spark = (t: number) => move(swing, t, 9.9, 12.1);

// ---- pictures of the people in the windows, painted once --------------------------------------------------------------
type Figure = typeof A | typeof B | typeof D | typeof G | typeof YOU;
const cast: Figure[] = [A, B, D, G];
const WALLS = ['#2c2a63', '#3a2a5c', '#26345f', '#40304f'];
/** A room at night; the same picture is used for the small windows and for the friend's scene. */
const Room: React.FC<{ wall: string; children: React.ReactNode }> = ({ wall, children }) => (
  <g>
    <defs>
      <radialGradient id="wall" cx=".5" cy=".62" r=".75">
        <stop offset="0" stopColor={wall} />
        <stop offset="1" stopColor="#0e1029" />
      </radialGradient>
      <radialGradient id="shine">
        <stop offset="0" stopColor="#9fd8ff" stopOpacity=".75" />
        <stop offset="1" stopColor="#9fd8ff" stopOpacity="0" />
      </radialGradient>
    </defs>
    <rect width={1080} height={1920} fill="url(#wall)" />
    <rect x={90} y={830} width={210} height={16} rx={8} fill="#0c0e24" />
    <rect x={120} y={730} width={34} height={100} rx={5} fill="#ff7a59" opacity={0.55} />
    <rect x={160} y={750} width={26} height={80} rx={5} fill="#39b58f" opacity={0.55} />
    <rect x={194} y={738} width={40} height={92} rx={5} fill="#f2c14e" opacity={0.5} />
    {children}
  </g>
);
/** So far down that nobody's jumper ends inside the picture. */
const LOW = 125;
const HANDS: [Point, Point] = [
  [-66, -262],
  [66, -262],
];
/** Somebody with a phone in both hands; its light falls on the face. */
const Sitting: React.FC<{
  t: number;
  who: Figure;
  mood: Mood;
  look?: Point;
  seed?: number;
}> = ({ t, who, mood, look = [0, 0.8], seed }) => (
  <g>
    <Person
      t={t}
      x={540}
      y={2010}
      s={1.9}
      {...who}
      seed={seed ?? who.seed}
      mood={mood}
      look={look}
      armL={HANDS[0]}
      armR={HANDS[1]}
    />
    <ellipse cx={540} cy={1330} rx={430} ry={400} fill="url(#shine)" opacity={0.3} />
    <rect x={432} y={1382} width={216} height={330} rx={34} fill="#0a0b18" />
    <rect x={440} y={1390} width={200} height={314} rx={28} fill="#23274d" />
    <circle cx={486} cy={1436} r={20} fill="#0a0b18" />
    {[-1, 1].map((k) => (
      <rect
        key={k}
        x={540 + k * 108 - 34}
        y={1500}
        width={68}
        height={42}
        rx={21}
        fill={who.skin}
      />
    ))}
  </g>
);

async function photo(content: React.ReactNode, width: number, height: number, small: number) {
  const box = document.createElement('div');
  flushSync(() =>
    createRoot(box).render(
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width={width * small}
        height={height * small}
        viewBox={`0 0 ${width} ${height}`}
      >
        <title>window</title>
        {content}
      </svg>,
    ),
  );
  const image = new Image();
  const drawing = new XMLSerializer().serializeToString(box.firstChild as Node);
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(drawing)}`;
  await image.decode();
  // Chrome would draw the vector picture again for every window.
  const c = document.createElement('canvas');
  c.width = width * small;
  c.height = height * small;
  c.getContext('2d')?.drawImage(image, 0, 0);
  return c;
}
const windowOf = (who: Figure, wall: string, mood: Mood) =>
  photo(
    <Room wall={wall}>
      <g transform={`translate(0,${LOW})`}>
        <Sitting t={0.4} who={who} mood={mood} />
      </g>
    </Room>,
    1080,
    1920,
    0.4,
  );
const everybody = await Promise.all(
  [...cast, YOU].map(async (who, i) => ({
    alone: await windowOf(who, WALLS[i % 4], 'worried'),
    glad: await windowOf(who, '#a4602f', 'smile'),
  })),
);
const little = await photo(
  <Person
    t={0.4}
    x={200}
    y={690}
    {...YOU}
    mood="worried"
    shrink={0.8}
    c="#4a66d6"
    skin="#c08f6e"
    look={[0, -0.6]}
    armL={[-88, -400]}
    armR={[88, -400]}
  />,
  400,
  720,
  1,
);

// ---- light ------------------------------------------------------------------------------------------------------------
type Pen = CanvasRenderingContext2D;
const dot = (c: Pen, x: number, y: number, r: number, color: string, k = 1) => {
  if (k <= 0) return;
  const g = c.createRadialGradient(x, y, 0, x, y, r * 4);
  g.addColorStop(0, color);
  g.addColorStop(1, 'transparent');
  c.globalAlpha = 0.5 * k;
  c.fillStyle = g;
  c.fillRect(x - r * 4, y - r * 4, r * 8, r * 8);
  c.globalAlpha = k;
  c.fillStyle = '#fffaf0';
  c.beginPath();
  c.arc(x, y, r * 0.62, 0, TAU);
  c.fill();
  c.globalAlpha = 1;
};
/** A line of light: wide and faint, then thin and bright. */
const glow = (c: Pen, points: Point[], color: string, width: number, k: number) => {
  if (points.length < 2 || k <= 0) return;
  c.strokeStyle = color;
  c.beginPath();
  points.forEach(([x, y], i) => {
    if (i) c.lineTo(x, y);
    else c.moveTo(x, y);
  });
  for (const [wide, faint] of [
    [9, 0.035],
    [6, 0.055],
    [3.5, 0.09],
    [2, 0.16],
  ]) {
    c.globalAlpha = faint * k;
    c.lineWidth = width * wide;
    c.stroke();
  }
  c.globalAlpha = 0.9 * k;
  c.lineWidth = width;
  c.stroke();
  c.globalAlpha = 1;
};
const part = (way: Edge['way'], from: number, to: number) => {
  const n = Math.max(2, Math.ceil(Math.abs(to - from) * 34));
  return Array.from({ length: n + 1 }, (_, i) => way(mix(from, to, i / n)));
};

// ---- the knot in your head ----------------------------------------------------------------------------------------------
const KNOT = 3400;
const knot = Array.from({ length: KNOT }, (_, i) => {
  const u = i / KNOT;
  const grow = 0.5 + 0.5 * Math.min(1, u * 2.4);
  const r = (330 + 105 * Math.sin(TAU * 13.7 * u) + 60 * Math.sin(TAU * 31.3 * u + 1)) * grow;
  const a = TAU * 31 * u + 1.4 * Math.sin(TAU * 7.3 * u);
  const b = 1.2 * Math.sin(TAU * 19.3 * u + 2 * Math.sin(TAU * 4.1 * u));
  return [r * Math.cos(a) * Math.cos(b), r * 1.18 * Math.sin(b), r * Math.sin(a) * Math.cos(b)];
});
const heat = (u: number) => {
  const h = u < 0.5 ? mix(192, 285, u * 2) : mix(285, 372, (u - 0.5) * 2);
  return `hsl(${h % 360} 95% ${u < 0.5 ? 62 : 64}%)`;
};
const FEARS: [number, number, number, number, string, string][] = [
  [4.5, 300, 720, -7, 'I said too much', '#6fe3ff'],
  [5.55, 770, 1580, -6, "it's my fault", '#ff6a6a'],
  [6.58, 770, 860, 6, "they're mad", '#c58bff'],
  [7.45, 290, 1490, 5, 'they forgot me', '#ff7ad0'],
  [8.45, 560, 620, 3, 'they never liked me', '#ff5b5b'],
];
/** Painted in the format of the film, so that it also fits into your window. */
function head(c: Pen, t: number) {
  c.fillStyle = '#05060f';
  c.fillRect(0, 0, 1080, 1920);
  const [cx, cy] = [540, 1130];
  const pull = ease(t, 9.35, 11);
  const drawn = clamp(((t - 3.75) / 5.3) ** 1.2) * KNOT;
  const start = t < 3.75 ? 0 : pull * KNOT;
  const beat = 1 + 0.035 * Math.max(0, Math.sin(t * mix(6, 13, ease(t, 4, 9))));
  const turn = t * 0.75;
  const place = (i: number): [number, number, number] => {
    const [x, y, z] = knot[i];
    const wobble = 1 + 0.05 * Math.sin(t * 2.3 + i * 0.02);
    const px = (x * Math.cos(turn) + z * Math.sin(turn)) * beat * wobble;
    const pz = -x * Math.sin(turn) + z * Math.cos(turn);
    const f = 1500 / (1500 + pz);
    return [cx + px * f, cy + y * f * beat * wobble, pz];
  };
  const side = (front: boolean) => {
    c.globalCompositeOperation = 'lighter';
    const step = 10;
    for (let i = Math.floor(start / step) * step; i < drawn - 1; i += step) {
      const points: Point[] = [];
      let deep = 0;
      for (let j = i; j <= Math.min(i + step, drawn - 1, KNOT - 1); j += 2) {
        const [x, y, z] = place(j);
        points.push([x, y]);
        deep = z;
      }
      if (deep < 0 !== front) continue;
      const near = clamp(0.5 - deep / 900, 0.12, 1);
      const fresh = clamp(1 - (drawn - i) / 260);
      glow(c, points, heat(i / KNOT), 2 + near * 3.4, 0.34 + near * 0.5 + fresh * 0.5);
    }
    c.globalCompositeOperation = 'source-over';
  };
  side(false);
  const size = mix(0.86, 0.56, ease(t, 4, 8.6));
  const shown = ease(t, 3.7, 4.3);
  if (shown > 0) {
    c.save();
    c.globalAlpha = shown;
    c.translate(cx, cy + 30);
    c.rotate(0.03 * Math.sin(t * 9) * ease(t, 5, 8));
    c.scale(size, size);
    c.drawImage(little, -200, -360);
    c.restore();
  }
  side(true);
  c.globalCompositeOperation = 'lighter';
  if (drawn > 2 && drawn < KNOT)
    dot(c, ...(place(Math.floor(drawn) - 1).slice(0, 2) as Point), 13, '#ffd9f2');
  // The three dots that vanished from the phone are still here.
  const gather = ease(t, 3.55, 3.85);
  for (const i of [0, 1, 2]) {
    const hop = -80 * Math.max(0, Math.sin(t * 9 - i * 0.9));
    const [x, y] = place(0);
    dot(
      c,
      mix(cx + (i - 1) * 170, x, gather),
      mix(cy + hop, y, gather),
      mix(42, 12, gather),
      '#6fe3ff',
      ease(t, 3.1, 3.3) * (1 - ease(t, 3.8, 3.95)),
    );
  }
  c.textAlign = 'center';
  c.lineJoin = 'round';
  for (const [from, x, y, lean, words, color] of FEARS) {
    const k = pop(t, from) * (1 - ease(t, 9.2, 9.7));
    if (k <= 0) continue;
    const dim = t - from < 0.4 && Math.sin((t - from) * 34) < -0.2 ? 0.35 : 1;
    c.save();
    c.translate(x, y + 8 * Math.sin(t * 1.7 + from));
    c.rotate((lean * Math.PI) / 180);
    c.scale(k, k);
    c.font = `800 62px ${FONT}`;
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 0.72 * Math.min(1, k);
    c.strokeStyle = '#05060f';
    c.lineWidth = 26;
    c.strokeText(words, 0, 0);
    c.globalCompositeOperation = 'lighter';
    c.strokeStyle = color;
    c.globalAlpha = 0.26 * dim;
    c.lineWidth = 14;
    c.strokeText(words, 0, 0);
    c.globalAlpha = dim;
    c.fillStyle = color;
    c.fillText(words, 0, 0);
    c.restore();
  }
  c.globalAlpha = 1;
  c.globalCompositeOperation = 'source-over';
}

// ---- the city -------------------------------------------------------------------------------------------------------------
function city(c: Pen, t: number) {
  const { x, y, s } = camera(t);
  const lit = t < 13 ? 0.16 : 1;
  c.fillStyle = '#090b1d';
  c.fillRect(0, 0, 1080, 1920);
  c.save();
  c.translate(540, 960);
  c.scale(s, s);
  c.translate(-x, -y);
  for (let col = -4; col < COLS + 4; col++) {
    c.fillStyle = ['#12163a', '#171b45', '#10142f'][(col + 6) % 3];
    c.fillRect(col * 262 - 131, -3000, 262, 9000);
  }
  for (let row = -2; row < ROWS + 2; row++)
    for (let col = -3; col < COLS + 3; col++) {
      const [wx, wy] = at(col, row);
      if (Math.abs(wx - x) * s > 640 + WIDE * s || Math.abs(wy - y) * s > 1060 + HIGH * s) continue;
      const me = same([wx, wy], ME);
      const friend = same([wx, wy], FRIEND);
      const n = Math.abs(col * 7 + row * 5);
      const who = everybody[me ? 4 : friend ? 0 : 1 + (n % 3)];
      const joined = me || friend ? ours.joins : 24.1 + Math.hypot(wx - x, wy - y) / 1250;
      const glad = ease(t, joined, joined + 0.45);
      c.fillStyle = '#070817';
      c.fillRect(wx - WIDE / 2 - 9, wy - HIGH / 2 - 9, WIDE + 18, HIGH + 18);
      if (me && t < 13) {
        c.save();
        c.beginPath();
        c.rect(wx - WIDE / 2, wy - HIGH / 2, WIDE, HIGH);
        c.clip();
        c.translate(wx - WIDE / 2, wy - HIGH / 2);
        c.scale(1 / FULL, 1 / FULL);
        head(c, t);
        c.restore();
      } else {
        c.globalAlpha = friend ? 1 : lit * (0.82 + 0.18 * rand(n));
        c.drawImage(who.alone, wx - WIDE / 2, wy - HIGH / 2, WIDE, HIGH);
        c.globalAlpha = glad;
        if (glad > 0) c.drawImage(who.glad, wx - WIDE / 2, wy - HIGH / 2, WIDE, HIGH);
        c.globalAlpha = 1;
      }
      c.fillStyle = '#2b3068';
      c.fillRect(wx - WIDE / 2 - 14, wy + HIGH / 2 + 9, WIDE + 28, 9);
    }
  c.globalCompositeOperation = 'lighter';
  c.lineCap = 'round';
  const thin = 2.7 / Math.max(s, 0.5) + 0.9;
  if (t < 13) {
    const k = spark(t);
    for (let i = 0; i < 12; i++) {
      const [from, to] = [
        Math.max(0, k - 0.55 * (1 - i / 12)),
        Math.max(0, k - 0.55 * (1 - (i + 1) / 12)),
      ];
      if (to > from)
        glow(
          c,
          part(ours.way, from, to),
          heat(1 - i / 24),
          thin * 1.3,
          ((i + 1) / 12) * (1 - ease(t, 12, 12.6)),
        );
    }
    if (k > 0 && k < 1) dot(c, ...ours.way(k), 11, '#ffd0ee');
  } else {
    for (const e of edges) {
      const come = ease(t, 19.3 + rand(e.n) * 0.9, 20.8 + rand(e.n) * 0.9);
      const joined = ease(t, e.joins, e.joins + 0.4);
      const reach = e.waits
        ? come * (0.3 + 0.05 * Math.sin(t * 2.2 + e.n) + 0.05 * Math.sin(t * 5.1 + e.n * 3))
        : 0;
      const k = mix(reach, 0.5, joined);
      if (k <= 0.06) continue;
      const color =
        joined > 0.5 ? (e.n % 4 ? '#ffb648' : '#ff8f6b') : e.n % 2 ? '#6fb8ff' : '#b98bff';
      const strong = joined > 0.5 ? (e.waits ? 1 : 0.6) : 1;
      const wide = e === ours ? 1.9 : 1;
      if (k > 0.499) glow(c, part(e.way, 0.05, 0.95), color, thin * wide, strong);
      else {
        glow(c, part(e.way, 0.05, k), color, thin * wide, strong);
        glow(c, part(e.way, 0.95, 1 - k), color, thin * wide, strong);
      }
      if (joined < 0.5) {
        // Each end wants to say something and does not.
        for (const end of [k, 1 - k])
          for (const i of [0, 1, 2]) {
            const [px, py] = e.way(end);
            const blink = clamp(Math.sin(t * 5 - i * 0.9 + e.n));
            dot(c, px + (i - 1) * 21, py - 20, 7, '#dff1ff', blink * come * (1 - joined * 2));
          }
        continue;
      }
      const since = t - e.joins - 0.3;
      const [mx, my] = e.way(0.5);
      if (since > 0 && since < 0.8)
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * TAU + e.n;
          const r = 150 * wide * land(since / 0.8) * (0.6 + 0.4 * rand(i + e.n));
          dot(c, mx + Math.cos(a) * r, my + Math.sin(a) * r, 5 * wide, '#ffcf7a', 1 - since / 0.8);
        }
      for (const i of [0, 1]) {
        const run = (since * 0.55 + i * 0.5 + rand(e.n)) % 1;
        const way = i ? 1 - run : run;
        dot(c, ...e.way(way), 5.5 * wide, '#ffd58a', Math.sin(run * Math.PI) * clamp(since * 3));
      }
    }
  }
  c.restore();
  c.globalCompositeOperation = 'source-over';
  c.globalAlpha = 1;
}

// ---- the phone ------------------------------------------------------------------------------------------------------------
const PHONE = { w: 690, h: 1290, y: 1165 };
const full: React.CSSProperties = {
  position: 'absolute',
  left: 0,
  top: 0,
  width: 1080,
  height: 1920,
};
const Message: React.FC<{ mine?: boolean; y: number; children: React.ReactNode }> = ({
  mine,
  y,
  children,
}) => (
  <div
    style={{
      position: 'absolute',
      top: y,
      [mine ? 'right' : 'left']: 34,
      maxWidth: 470,
      padding: '20px 32px 24px',
      borderRadius: 38,
      [mine ? 'borderBottomRightRadius' : 'borderBottomLeftRadius']: 10,
      background: mine ? '#5b7cfa' : '#343a70',
      color: C.cream,
      fontSize: 43,
      lineHeight: 1.12,
    }}
  >
    {children}
  </div>
);
const Chat: React.FC<{ status: string; hot?: boolean; children: React.ReactNode }> = ({
  status,
  hot,
  children,
}) => (
  <div
    style={{
      position: 'absolute',
      inset: 18,
      borderRadius: 74,
      overflow: 'hidden',
      background: 'linear-gradient(#20244f, #14173a)',
      ...text,
    }}
  >
    <div style={{ position: 'absolute', inset: '0 0 auto', height: 164, background: '#2a2f63' }} />
    <div
      style={{
        position: 'absolute',
        left: 34,
        top: 40,
        width: 96,
        height: 96,
        borderRadius: 48,
        background: 'linear-gradient(135deg, #ffb648, #ff7a59)',
        color: '#2a1730',
        fontSize: 58,
        lineHeight: '92px',
        textAlign: 'center',
      }}
    >
      A
    </div>
    <div style={{ position: 'absolute', left: 154, top: 36, color: C.cream, fontSize: 48 }}>
      Alex
    </div>
    <div
      style={{
        position: 'absolute',
        left: 154,
        top: 92,
        color: hot ? C.amber : '#9aa2dd',
        fontSize: 34,
      }}
    >
      {status}
    </div>
    <div
      style={{
        position: 'absolute',
        top: 196,
        width: '100%',
        textAlign: 'center',
        color: '#8088c4',
        fontSize: 32,
      }}
    >
      94 days ago
    </div>
    <Message y={258}>
      we have to meet
      <br />
      up again!
    </Message>
    <Message mine y={414}>
      yes!! soon
    </Message>
    {children}
  </div>
);

/** Middle of your right eye in the dark glass, seen from the corner of the picture. */
const EYE: Point = [540 + 36 * 2.5, 1178];
/** Your phone. s is negative just before the film starts again. */
const Typing: React.FC<{ s: number }> = ({ s }) => {
  const gone = s < 1.25 ? 0 : move(land, s, 1.25, 1.5);
  const off = ease(s, 1.6, 2.1);
  return (
    <Chat status={s < 1.3 ? 'typing…' : s < 1.95 ? 'online' : 'last seen just now'} hot={s < 1.3}>
      {gone < 1 && (
        <div
          style={{
            position: 'absolute',
            left: 34,
            top: 548,
            width: 330,
            height: 178,
            borderRadius: 80,
            borderBottomLeftRadius: 12,
            background: '#4a519a',
            transformOrigin: '20% 100%',
            transform: `scale(${(1 + 0.04 * Math.sin(s * 7)) * (1 - gone)})`,
          }}
        >
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              style={{
                position: 'absolute',
                left: 58 + i * 81,
                top: 63 - 36 * Math.max(0, Math.sin(s * 9 - i * 0.9)),
                width: 52,
                height: 52,
                borderRadius: 26,
                background: C.cream,
              }}
            />
          ))}
        </div>
      )}
      <div style={{ position: 'absolute', inset: 0, background: '#04050d', opacity: off * 0.9 }} />
      <svg
        width={1080}
        height={1920}
        style={{
          position: 'absolute',
          left: PHONE.w / 2 - 540 - 18,
          top: PHONE.h / 2 - PHONE.y - 18,
          opacity: off,
        }}
      >
        <title>your face in the dark glass</title>
        <Person
          t={0.2}
          x={540}
          y={EYE[1] + 505 * 2.5 - 3}
          s={2.5}
          {...YOU}
          mood={s > 1.9 ? 'shock' : 'worried'}
          armL={[-150, -60]}
          armR={[150, -60]}
        />
        <rect width={1080} height={1920} fill="#0a1030" opacity={0.28} />
      </svg>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: 'linear-gradient(115deg, rgba(255,255,255,.13) 0 24%, transparent 24.3%)',
        }}
      />
    </Chat>
  );
};
const written = (t: number, from: number, each: number, back: number, word: string) => {
  const n =
    t < back ? Math.floor((t - from) / each) + 1 : word.length - Math.floor((t - back) / 0.055) - 1;
  return word.slice(0, clamp(n, 0, word.length));
};
const Field: React.FC<{ t: number; value: string; size: number }> = ({ t, value, size }) => (
  <span style={{ fontSize: size, color: '#26284e', whiteSpace: 'pre' }}>
    {value}
    <span
      style={{
        display: 'inline-block',
        width: size * 0.08,
        height: size * 0.9,
        marginLeft: 6,
        verticalAlign: '-12%',
        borderRadius: 4,
        background: '#ff5b4d',
        opacity: Math.sin(t * 11) > -0.35 ? 1 : 0,
      }}
    />
  </span>
);
const Writing: React.FC<{ t: number }> = ({ t }) => (
  <Chat status="online">
    <div
      style={{
        position: 'absolute',
        left: 34,
        right: 34,
        top: 610,
        height: 190,
        borderRadius: 60,
        background: C.cream,
        padding: '34px 48px',
        boxSizing: 'border-box',
        boxShadow: '0 0 90px rgba(255,241,214,.35)',
      }}
    >
      <Field t={t} value={written(t, 27.35, 0.2, 28.45, 'hey')} size={104} />
    </div>
  </Chat>
);

/** Turn of the phone and way of the hands at the end, as one GSAP timeline. */
const pose = { turn: 180, hands: 0, lift: 0 };
const flip = gsap
  .timeline({ paused: true })
  .to(pose, { hands: 1, duration: 0.35, ease: 'power2.in' }, 28.75)
  .to(pose, { lift: 1, duration: 0.4, ease: 'power2.out' }, 28.8)
  .to(pose, { turn: 360, duration: 0.85, ease: 'power3.inOut' }, 28.8)
  .to(pose, { lift: 0, duration: 0.45, ease: 'power2.inOut' }, 29.25)
  .to(pose, { hands: 0, duration: 0.45, ease: 'power3.out' }, 29.4)
  .to({}, { duration: 0.15 }, T - 0.15);

const Phone: React.FC<{ t: number }> = ({ t }) => {
  const s = t > 15 ? t - T : t;
  flip.seek(t > 15 ? t : T, false);
  const steady = 1 - ease(s, 2.1, 2.6);
  const dive = s > 0 ? clamp((s - 2.5) / 0.68) ** 2.2 : 0;
  const zoom = Math.exp(dive * Math.log(36));
  const tilt = `rotateX(${4 * Math.cos(s * 1.1) * steady}deg) rotateY(${pose.turn + 7 * Math.sin(s * 1.3) * steady}deg)`;
  const flat: React.CSSProperties = {
    position: 'absolute',
    left: -PHONE.w / 2,
    top: -PHONE.h / 2,
    width: PHONE.w,
    height: PHONE.h,
    borderRadius: 92,
    backfaceVisibility: 'hidden',
  };
  const down = pose.hands * 1150;
  return (
    <div
      style={{
        ...full,
        transformOrigin: `${EYE[0]}px ${EYE[1]}px`,
        transform: `translate(${(540 - EYE[0]) * dive}px, ${(960 - EYE[1]) * dive}px) scale(${zoom})`,
      }}
    >
      <div
        style={{
          ...full,
          background: 'radial-gradient(circle at 50% 58%, #39407f 0, #1a1d48 42%, #0c0e25 78%)',
        }}
      />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            left: 1080 * rand(i + 40) - 90,
            top: 420 + 1300 * rand(i + 50) + 16 * Math.sin((s / T) * TAU * 6 + i),
            width: 180,
            height: 180,
            borderRadius: 90,
            background: i % 2 ? '#ffb648' : '#c06be0',
            opacity: 0.13,
            filter: 'blur(14px)',
          }}
        />
      ))}
      <svg width={1080} height={1920} style={{ ...full, overflow: 'visible' }}>
        <title>hands behind the phone</title>
        <g transform={`translate(0,${down})`}>
          <path d="M250,1500 Q80,1720 60,2100 H1020 Q1000,1720 830,1500 Z" fill={YOU.dark} />
        </g>
      </svg>
      <div style={{ ...full, perspective: 2100, perspectiveOrigin: '540px 1000px' }}>
        <div
          style={{
            position: 'absolute',
            left: 540,
            top: PHONE.y + 5 * Math.sin(s * 1.7) * steady,
            width: 0,
            height: 0,
            transformStyle: 'preserve-3d',
            transform: `translateZ(${-160 * pose.lift}px) ${tilt}`,
          }}
        >
          {Array.from({ length: 21 }, (_, i) => (
            <div
              key={i}
              style={{
                ...flat,
                backfaceVisibility: 'visible',
                background: i > 7 && i < 13 ? '#6a72b8' : '#4b5190',
                transform: `translateZ(${(i - 10) * 2}px)`,
              }}
            />
          ))}
          <div style={{ ...flat, background: '#0a0b18', transform: 'translateZ(23px)' }}>
            <Typing s={s} />
          </div>
          <div
            style={{
              ...flat,
              background: '#0a0b18',
              transform: 'rotateY(180deg) translateZ(23px)',
            }}
          >
            {t > 15 && <Writing t={t} />}
          </div>
        </div>
      </div>
      <svg width={1080} height={1920} style={{ ...full, overflow: 'visible' }}>
        <title>fingers</title>
        <g transform={`translate(0,${down})`}>
          {[0, 1, 2, 3].map((i) => (
            <rect
              key={i}
              x={152 + i * 7}
              y={1190 + i * 96}
              width={86}
              height={80}
              rx={40}
              fill={YOU.skin}
            />
          ))}
          <path
            d="M1010,1700 Q1000,1360 905,1215 Q868,1172 838,1212 Q826,1240 850,1300 Q892,1430 893,1700 Z"
            fill={YOU.skin}
          />
          <path
            d="M846,1222 Q868,1184 896,1216 Q906,1236 902,1256 Q872,1240 852,1256 Z"
            fill="#f6d0b4"
          />
          <path d="M888,1585 Q950,1540 1016,1580 Q1060,1800 1080,2100 H888 Z" fill={YOU.dark} />
          <path d="M888,1585 Q950,1540 1016,1580 L1022,1622 Q950,1582 888,1627 Z" fill={YOU.c} />
        </g>
      </svg>
    </div>
  );
};

// ---- the friend -------------------------------------------------------------------------------------------------------------
const DRAFTS: [number, number, number, string][] = [
  [13.05, 0.085, 14.05, 'I miss you'],
  [14.75, 0.05, 15.5, 'so this is random'],
  [16.35, 0.05, 16.95, 'how are you?'],
  [17.5, 0.1, 17.95, 'hey'],
];
const Friend: React.FC<{ t: number }> = ({ t }) => {
  const now = Math.max(
    0,
    DRAFTS.findLastIndex(([from]) => t >= from),
  );
  const value = t < DRAFTS[0][0] ? '' : written(t, ...DRAFTS[now]);
  const deleting = t > DRAFTS[now][2];
  const k = pop(t, 12.75) * (1 - ease(t, 18.45, 18.7));
  const count = DRAFTS.filter(([, , back]) => t > back + 0.1).length;
  return (
    <div style={full}>
      <svg width={1080} height={1920} style={full}>
        <title>the other side</title>
        <Room wall={WALLS[0]}>
          <g transform={`translate(0,${LOW})`}>
            <Sitting t={t} who={A} mood={deleting || t > 18.2 ? 'worried' : 'calm'} />
          </g>
        </Room>
      </svg>
      <div
        style={{
          position: 'absolute',
          left: 80,
          right: 80,
          top: 500,
          height: 176,
          borderRadius: 64,
          background: C.cream,
          padding: '34px 52px',
          boxSizing: 'border-box',
          boxShadow: '0 0 110px rgba(159,216,255,.4)',
          transform: `scale(${k}) translateX(${deleting && value ? 7 * Math.sin(t * 32) : 0}px)`,
          ...text,
        }}
      >
        <Field t={t} value={value} size={88} />
      </div>
      <div
        style={{
          position: 'absolute',
          top: 702,
          width: '100%',
          textAlign: 'center',
          opacity: clamp(k),
        }}
      >
        {DRAFTS.map(([, , back], i) => (
          <span
            key={back}
            style={{
              display: 'inline-block',
              width: 52,
              height: 52,
              margin: '0 11px',
              borderRadius: 26,
              background: i < count ? C.red : 'rgba(255,241,214,.16)',
              color: C.cream,
              fontSize: 40,
              lineHeight: '48px',
              transform: `scale(${i < count ? pop(t, back + 0.1) : 1})`,
              ...text,
            }}
          >
            {i < count ? '×' : ''}
          </span>
        ))}
      </div>
    </div>
  );
};

// ---- words ------------------------------------------------------------------------------------------------------------------
/** When a spoken phrase begins. */
const spoken = (words: string) => {
  const phrase = PHRASES.find((p) => p[1] === words);
  if (!phrase) throw new Error(`the voice does not say "${words}"`);
  return Number(phrase[0]);
};
/** Words that start with * are amber; each line may wait for its phrase. Times are those of the film, not of the story. */
const Say: React.FC<{
  t: number;
  starts?: number[];
  from: number;
  to: number;
  lines: string[];
  size?: number;
  still?: boolean;
}> = ({ t, from, to, lines, starts, size = 104, still }) => {
  if (t < from || t >= to) return null;
  let n = 0;
  return (
    <div
      style={{
        position: 'absolute',
        top: 215,
        left: 30,
        right: 30,
        textAlign: 'center',
        ...text,
        fontSize: size,
        lineHeight: 1.05,
        letterSpacing: '-0.025em',
        color: C.cream,
        opacity: 1 - ease(t, to - 0.18, to),
        textShadow: '0 6px 0 rgba(0,0,0,.45), 0 0 50px rgba(0,0,0,.8)',
      }}
    >
      {lines.map((line, row) => (
        <div key={line}>
          {line.split(' ').map((word) => {
            const i = n++;
            const at = starts
              ? starts[row] + 0.16 * line.split(' ').indexOf(word)
              : from + 0.17 * i;
            const k = still ? 1 : move(land, t, at, at + 0.45);
            return (
              <span
                key={i}
                style={{
                  display: 'inline-block',
                  margin: '0 .12em',
                  color: word.startsWith('*') ? C.amber : undefined,
                  opacity: clamp(k * 1.6),
                  transform: `translateY(${(1 - k) * 70}px) rotate(${(1 - k) * 5}deg)`,
                }}
              >
                {word.replace('*', '')}
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
};
const HOOK = ['They were typing.', '*Then *they *stopped.'];

const Film: React.FC<{ t: number; f: number }> = ({ t, f }) => {
  const { x, y, s } = camera(t);
  /** A full picture that sits exactly in one of the windows. */
  const inWindow = ([wx, wy]: Point, opacity: number): React.CSSProperties => ({
    ...full,
    opacity,
    overflow: 'hidden',
    transform: `translate(${(wx - x) * s}px, ${(wy - y) * s}px) scale(${s / FULL})`,
  });
  const friend = t > 11.6 && t < 21 ? clamp((s - 1.1) / 0.8) : 0;
  const phone = t < 3.15 ? 1 : t > 26 ? clamp((s - 1.1) / 1.2) : 0;
  const shade = t > 3.2 && t < 27 ? 0.8 : 0.5;
  return (
    <>
      {friend > 0 && (
        <div style={inWindow(FRIEND, friend)}>
          <Friend t={t} />
        </div>
      )}
      {phone > 0 && (
        <div style={t < 3.15 ? { ...full, overflow: 'hidden' } : inWindow(ME, phone)}>
          <Phone t={t} />
        </div>
      )}
      <div
        style={{
          ...full,
          background: '#05060f',
          opacity: t < 5 ? ease(t, 2.98, 3.14) * (1 - ease(t, 3.16, 3.3)) : 0,
        }}
      />
      <div
        style={{
          ...full,
          background: `linear-gradient(rgba(5,6,18,${shade}) 10%, transparent ${t > 12.8 && t < 18.5 ? 25 : 32}%)`,
        }}
      />
      <Say t={f} from={0} to={2.8} still lines={HOOK} />
      <Say
        t={f}
        from={spoken('Your brain fills in the rest.')}
        to={5.3}
        lines={['Your brain', '*fills *in *the *rest.']}
      />
      <Say
        t={f}
        from={spoken('Always with the worst.')}
        to={10.6}
        lines={['Always with', '*the *worst.']}
      />
      <Say
        t={f}
        from={spoken('But what really happened?')}
        to={13.9}
        lines={['But what', '*really *happened?']}
      />
      <Say
        t={f}
        from={spoken('They wrote to you.')}
        to={15.55}
        lines={['They wrote', '*to *you.']}
      />
      <Say
        t={f}
        from={spoken('And deleted it.')}
        to={19.7}
        lines={['And deleted it.', '*Four *times.']}
        starts={[spoken('And deleted it.'), spoken('Four times.')]}
      />
      <Say
        t={f}
        from={spoken('They were just as nervous as you.')}
        to={21.75}
        lines={['They were just', '*as *nervous *as *you.']}
      />
      <Say
        t={f}
        from={spoken('Everybody is waiting for the other one.')}
        to={24.7}
        lines={['Everybody is waiting', '*for *the *other *one.']}
        size={96}
      />
      <Say
        t={f}
        from={spoken('A small hello means more than you think.')}
        to={28.2}
        lines={['A small hello means', '*more *than *you *think.']}
        size={94}
      />
      {t > 24.2 && t < 26.7 && (
        <div style={{ position: 'absolute', top: 450, width: '100%', textAlign: 'center' }}>
          <span
            style={{
              ...text,
              fontSize: 36,
              color: C.cream,
              background: 'rgba(8,9,26,.88)',
              padding: '14px 28px',
              borderRadius: 18,
              opacity: ease(t, 24.2, 24.5) * (1 - ease(t, 26.4, 26.6)),
            }}
          >
            The surprise of reaching out · Liu et al., 2023
          </span>
        </div>
      )}
      <Say
        t={f}
        from={spoken('So you start typing.')}
        to={29.95}
        lines={['So you', '*start *typing.']}
      />
      <Say
        t={f}
        from={spoken('And then')}
        to={31.25}
        lines={['And then', '*you *stop.']}
        starts={[spoken('And then'), spoken('you stop.')]}
      />
      <Say t={f} from={31.25} to={99} still lines={HOOK} />
    </>
  );
};

export function film(root: HTMLElement) {
  root.style.background = '#05060f';
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1920;
  canvas.style.cssText = 'position:absolute;left:0;top:0';
  const layer = document.createElement('div');
  layer.style.cssText = 'position:absolute;left:0;top:0;width:1080px;height:1920px;overflow:hidden';
  root.append(canvas, layer);
  const c = canvas.getContext('2d') as Pen;
  const small = document.createElement('canvas');
  small.width = 270;
  small.height = 480;
  const soft = small.getContext('2d') as Pen;
  const react = createRoot(layer);
  return (second: number) => {
    const t = story(second);
    const painted = t > 3 && t < 27.4;
    canvas.style.visibility = painted ? 'visible' : 'hidden';
    if (painted) {
      if (t < 9.3) head(c, t);
      else if (t < 12.8 || t > 18.5) city(c, t);
      // Light spreads: a small blurred copy on top.
      soft.filter = 'blur(9px)';
      soft.globalCompositeOperation = 'copy';
      soft.drawImage(canvas, 0, 0, 270, 480);
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha = t < 9.3 ? 0.5 : 0.2;
      c.drawImage(small, 0, 0, 1080, 1920);
      c.globalCompositeOperation = 'source-over';
      c.globalAlpha = 1;
    }
    flushSync(() => react.render(<Film t={t} f={second} />));
  };
}
