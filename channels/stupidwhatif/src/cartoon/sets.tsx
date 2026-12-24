import type { ReactNode } from 'react';
import { ball, box, group, line, shape } from './ink';
import { PALETTE as C } from './theme';

/** Backgrounds, 1080 x 1920. The floor starts at y 1290, feet stand at 1480. */
export interface CartoonSet {
  about: string;
  draw: () => ReactNode;
}

const FLOOR = 1290;
const many = (count: number, draw: (index: number) => ReactNode) =>
  group(...Array.from({ length: count }, (_, index) => draw(index)));
const faint = (d: string, colour: string, width = 10) => (
  <path d={d} stroke={colour} strokeWidth={width} fill="none" opacity={0.45} />
);
const room = (wall: string, floor: string, pattern: ReactNode, ...decor: ReactNode[]) =>
  group(
    <rect width={1080} height={FLOOR} fill={wall} />,
    pattern,
    <rect y={FLOOR} width={1080} height={1920 - FLOOR} fill={floor} />,
    <rect x={-20} y={FLOOR - 34} width={1120} height={34} fill={C.paper} />,
    line(`M -20 ${FLOOR} L 1100 ${FLOOR} M -20 ${FLOOR - 34} L 1100 ${FLOOR - 34}`),
    ...decor,
  );
const tiles = (colour: string) =>
  group(
    many(9, (i) => faint(`M ${i * 135} 0 V ${FLOOR}`, colour, 7)),
    many(10, (i) => faint(`M 0 ${i * 135} H 1080`, colour, 7)),
  );
const pane = (x: number, y: number) =>
  group(
    box(x, y, 250, 300, C.night),
    line(`M ${x + 125} ${y} v 300 M ${x} ${y + 150} h 250`),
    box(x - 20, y + 296, 290, 30, C.paper),
  );

export const SETS: Record<string, CartoonSet> = {
  'living-room': {
    about: 'striped yellow wallpaper, window, picture',
    draw: () =>
      room(
        C.mustard,
        C.brown,
        many(12, (i) => faint(`M ${45 + i * 90} 0 V ${FLOOR}`, C.cream, 34)),
        pane(60, 640),
        box(800, 660, 190, 150, C.paper, 4),
        shape('M 815 795 L 870 710 L 905 760 L 935 730 L 975 795 Z', C.teal),
        many(4, (i) => faint(`M 0 ${1370 + i * 130} H 1080`, C.ink, 5)),
      ),
  },
  kitchen: {
    about: 'mint tiles, cupboard, counter on the right',
    draw: () =>
      room(
        C.mint,
        C.cream,
        tiles(C.teal),
        box(-20, 560, 420, 190, C.orange),
        line('M 190 560 V 750 M 150 700 V 725 M 230 700 V 725'),
        box(700, 1020, 400, 250, C.orange, 4),
        box(680, 980, 420, 46, C.paper, 6),
        line('M 890 1040 V 1266'),
      ),
  },
  hallway: {
    about: 'pink wall, coat hooks, meter box; a door fits here',
    draw: () =>
      room(
        C.pink,
        C.grey,
        many(6, (i) => faint(`M ${90 + i * 180} 980 V ${FLOOR - 40}`, C.brick, 8)),
        faint('M 0 980 H 1080', C.brick, 14),
        box(60, 640, 260, 34, C.brown),
        line('M 110 674 v 40 M 190 674 v 40 M 270 674 v 40', 14),
        box(850, 640, 150, 190, C.grey),
      ),
  },
  bathroom: {
    about: 'blue-green tiles, mirror, pipe',
    draw: () =>
      room(
        C.teal,
        C.mint,
        tiles(C.mint),
        ball(250, 760, 120, C.paper, 150),
        line('M 1000 0 V 1250', 34, C.grey),
      ),
  },
  bedroom: {
    about: 'cream wall with dots, window on the right',
    draw: () =>
      room(
        C.cream,
        C.teal,
        many(54, (i) => (
          <circle
            cx={45 + (i % 6) * 180 + (Math.floor(i / 6) % 2) * 90}
            cy={60 + Math.floor(i / 6) * 145}
            r={16}
            fill={C.pink}
          />
        )),
        pane(760, 640),
      ),
  },
  street: {
    about: 'outside: houses, sky, road',
    draw: () =>
      group(
        <rect width={1080} height={1920} fill={C.mint} />,
        ball(850, 620, 80, C.mustard),
        many(5, (i) =>
          group(
            box(-40 + i * 235, 860 + (i % 3) * 90, 220, 500, [C.brick, C.cream, C.pink][i % 3], 4),
            box(i * 235, 920 + (i % 3) * 90, 50, 70, C.night, 4),
            box(90 + i * 235, 920 + (i % 3) * 90, 50, 70, C.mustard, 4),
          ),
        ),
        <rect y={FLOOR} width={1080} height={640} fill={C.grey} />,
        line(`M -20 ${FLOOR} H 1100`),
        many(4, (i) => line(`M ${30 + i * 290} 1590 h 150`, 20, C.paper)),
      ),
  },
  space: {
    about: 'dark sky with stars, ground of a small planet',
    draw: () =>
      group(
        <rect width={1080} height={1920} fill={C.night} />,
        many(46, (i) => (
          <circle cx={(i * 397) % 1080} cy={(i * 241) % 1250} r={4 + (i % 3) * 3} fill={C.cream} />
        )),
        ball(540, 2110, 1150, C.pink, 800),
        ball(250, 1640, 90, C.brick, 30),
        ball(800, 1580, 70, C.brick, 22),
      ),
  },
  office: {
    about: 'office with a window and a chart that only goes up',
    draw: () =>
      room(
        C.cream,
        C.grey,
        many(6, (i) => faint(`M ${90 + i * 180} 0 V ${FLOOR}`, C.mustard, 12)),
        pane(60, 640),
        box(700, 640, 310, 230, C.paper, 4),
        line('M 730 840 L 800 790 L 850 810 L 970 680', 14, C.brick),
      ),
  },
  elevator: {
    about: 'steel elevator, no way out; button panel on the right',
    draw: () =>
      room(
        C.grey,
        C.brown,
        many(5, (i) => box(-20 + i * 224, -20, 212, 1240, C.mint, 6)),
        line('M -20 1010 H 1100', 26, C.mustard),
        box(850, 700, 130, 260, C.paper, 12),
        many(6, (i) => ball(888 + (i % 2) * 54, 750 + Math.floor(i / 2) * 76, 19, C.orange)),
      ),
  },
  sky: {
    about: 'high in the sky: clouds, tiny houses far below; use air and high spots',
    draw: () =>
      group(
        <rect width={1080} height={1920} fill={C.mint} />,
        many(5, (i) =>
          ball([140, 900, 260, 840, 480][i], [700, 640, 1180, 1100, 1420][i], 150, C.paper, 52),
        ),
        ball(540, 2140, 900, C.teal, 560),
        many(7, (i) =>
          group(
            box(150 + i * 120, 1650 - (i % 3) * 22, 60, 70, [C.brick, C.cream, C.pink][i % 3], 4),
            shape(`M ${140 + i * 120} ${1652 - (i % 3) * 22} l 40 -44 l 40 44 Z`, C.brown),
          ),
        ),
      ),
  },
  burst: {
    about: 'rays behind one important thing, no room',
    draw: () =>
      group(
        <rect width={1080} height={1920} fill={C.orange} />,
        many(12, (i) => {
          const angle = (i * Math.PI) / 6;
          const far = (a: number) => `${540 + Math.cos(a) * 1700} ${1080 + Math.sin(a) * 1700}`;
          return (
            <path
              d={`M 540 1080 L ${far(angle)} L ${far(angle + Math.PI / 12)} Z`}
              fill={C.mustard}
            />
          );
        }),
      ),
  },
};
