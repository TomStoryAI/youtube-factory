import type { ReactNode } from 'react';
import { ball, box, group, line, print, shape, tube } from './ink';
import { PALETTE as C } from './theme';

/**
 * The prop box. Point 0,0 is the middle of the thing's feet, up is minus.
 * Dave is 620 high. HOW TO ADD ONE: copy a similar entry, draw only with the
 * tools from ink.tsx and the colours from theme.ts, set `size` and `face`,
 * then run `npm run catalog` and look at the picture it writes.
 */
export interface Thing {
  about: string;
  /** Width and height of the drawing. */
  size: [number, number];
  /** Where a face goes when it comes alive: x, y, scale. */
  face: [number, number, number];
  draw: (label?: string) => ReactNode;
}

const person = (coat: string, hat: ReactNode) =>
  group(
    tube('M -34 -110 L -36 -20', 40, C.night),
    tube('M 34 -110 L 36 -20', 40, C.night),
    tube('M -72 -325 L -120 -230 L -100 -150', 38, coat),
    tube('M 72 -325 L 120 -230 L 100 -150', 38, coat),
    shape('M -74 -350 Q -96 -200 -92 -95 L 92 -95 Q 96 -200 74 -350 Z', coat),
    line('M -86 -190 L 86 -190', 22, C.mustard),
    ball(0, -450, 92, C.skin, 100),
    hat,
  );

const cat = (tie: ReactNode) =>
  group(
    tube('M 84 -26 Q 190 -30 166 -150', 26, C.orange),
    shape('M -70 -200 Q -122 -60 -106 0 L 106 0 Q 122 -60 70 -200 Z', C.orange),
    ball(0, -62, 54, C.cream, 58),
    ball(-44, -12, 36, C.cream, 20),
    ball(44, -12, 36, C.cream, 20),
    shape('M -98 -250 L -100 -372 L -28 -318 Z', C.orange),
    shape('M 98 -250 L 100 -372 L 28 -318 Z', C.orange),
    ball(0, -245, 110, C.orange, 90),
    line('M -20 -330 L -14 -300 M 0 -334 L 0 -300 M 20 -330 L 14 -300', 10, C.brown),
    line('M -84 -212 L -152 -224 M -84 -196 L -150 -186', 6),
    line('M 84 -212 L 152 -224 M 84 -196 L 150 -186', 6),
    ball(0, -222, 10, C.pink, 7),
    tie,
  );

export const THINGS: Record<string, Thing> = {
  santa: {
    about: 'Santa, big and not leaving; needs a face',
    size: [410, 650],
    face: [0, -430, 1],
    draw: () =>
      group(
        box(-108, -44, 92, 44, C.night),
        box(16, -44, 92, 44, C.night),
        shape('M -90 -350 Q -192 -230 -170 -40 L 170 -40 Q 192 -230 90 -350 Z', C.brick),
        line('M 0 -330 L 0 -60', 26, C.paper),
        line('M -158 -54 L 158 -54', 26, C.paper),
        line('M -174 -150 L 174 -150', 34, C.night),
        box(-34, -178, 68, 56, C.mustard, 6),
        tube('M -112 -306 L -194 -220 L -150 -140', 44, C.brick),
        tube('M 112 -306 L 194 -220 L 150 -140', 44, C.brick),
        ball(-150, -136, 30, C.paper),
        ball(150, -136, 30, C.paper),
        ball(0, -450, 94, C.skin, 98),
        shape(
          'M -100 -444 Q -134 -270 0 -236 Q 134 -270 100 -444 Q 62 -396 0 -402 Q -62 -396 -100 -444 Z',
          C.paper,
        ),
        shape('M -96 -500 Q -60 -646 56 -632 Q 138 -606 152 -510 L 96 -496 Z', C.brick),
        ball(154, -498, 27, C.paper),
        box(-112, -526, 224, 44, C.paper, 22),
      ),
  },
  reindeer: {
    about: 'reindeer with a red nose; needs a face',
    size: [330, 610],
    face: [0, -376, 0.8],
    draw: () =>
      group(
        tube('M -58 -120 L -58 -14', 30, C.brown),
        tube('M 58 -120 L 58 -14', 30, C.brown),
        ball(0, -186, 112, C.brown, 108),
        ball(0, -166, 58, C.cream, 66),
        tube('M -40 -440 L -84 -530 L -64 -596 M -84 -530 L -146 -566', 14, C.cream),
        tube('M 40 -440 L 84 -530 L 64 -596 M 84 -530 L 146 -566', 14, C.cream),
        ball(-104, -414, 40, C.brown, 20),
        ball(104, -414, 40, C.brown, 20),
        ball(0, -370, 84, C.brown, 96),
        ball(0, -354, 20, C.brick),
      ),
  },
  cookies: {
    about: 'plate of cookies',
    size: [260, 110],
    face: [0, -30, 0.4],
    draw: () =>
      group(
        ball(0, -26, 130, C.paper, 26),
        ball(-56, -56, 46, C.brown, 28),
        ball(52, -54, 46, C.brown, 28),
        ball(0, -80, 48, C.brown, 28),
        line('M -12 -86 h 1 M 14 -76 h 1 M -66 -60 h 1 M 60 -58 h 1', 13),
      ),
  },
  fireplace: {
    about: 'fireplace with a chimney; people come out of it',
    size: [470, 560],
    face: [0, -420, 1],
    draw: () =>
      group(
        box(-190, -560, 380, 560, C.brick, 6),
        line('M -190 -470 H 190 M -60 -560 V -470 M 80 -560 V -470', 6),
        box(-235, -380, 470, 48, C.brown, 6),
        shape('M -130 0 L -130 -210 Q 0 -330 130 -210 L 130 0 Z', C.night),
        shape('M -70 -6 Q -86 -90 -30 -120 Q -14 -90 0 -170 Q 60 -110 72 -6 Z', C.orange),
        tube('M -84 -10 L 84 -10', 22, C.brown),
      ),
  },
  tree: {
    about: 'Christmas tree with a star',
    size: [400, 650],
    face: [0, -190, 1],
    draw: () =>
      group(
        box(-30, -70, 60, 70, C.brown, 4),
        shape('M 0 -420 L 200 -60 L -200 -60 Z', C.teal),
        shape('M 0 -510 L 160 -210 L -160 -210 Z', C.teal),
        shape('M 0 -590 L 115 -360 L -115 -360 Z', C.teal),
        ball(-110, -100, 20, C.brick),
        ball(100, -110, 20, C.mustard),
        ball(-70, -260, 20, C.pink),
        ball(76, -270, 20, C.brick),
        ball(0, -400, 20, C.mustard),
        shape(
          'M 0 -650 L 14 -606 L 60 -606 L 24 -578 L 36 -534 L 0 -560 L -36 -534 L -24 -578 L -60 -606 L -14 -606 Z',
          C.mustard,
        ),
      ),
  },
  sack: {
    about: 'huge sack; label is on the front',
    size: [370, 420],
    face: [0, -170, 1],
    draw: (label) =>
      group(
        shape('M -60 -350 L -96 -420 L 0 -396 L 96 -420 L 60 -350 Z', C.brown),
        shape(
          'M -56 -350 Q -210 -250 -176 -40 Q -160 0 0 0 Q 160 0 176 -40 Q 210 -250 56 -350 Z',
          C.brown,
        ),
        line('M -66 -346 L 66 -346', 20, C.mustard),
        label && print(label, 0, -160, 280, 78, C.cream),
      ),
  },
  remote: {
    about: 'remote control of the television',
    size: [100, 230],
    face: [0, -70, 0.45],
    draw: () =>
      group(
        box(-46, -226, 92, 226, C.night, 18),
        ball(0, -190, 15, C.brick),
        ball(-20, -140, 11, C.mustard),
        ball(20, -140, 11, C.mustard),
        ball(-20, -104, 11, C.mustard),
        ball(20, -104, 11, C.mustard),
      ),
  },
  cat: {
    about: 'orange cat, looks at you; needs a face',
    size: [330, 375],
    face: [0, -246, 0.86],
    draw: () => cat(null),
  },
  'office-cat': {
    about: 'the cat with a tie, qualified for everything; needs a face',
    size: [330, 375],
    face: [0, -246, 0.86],
    draw: () =>
      cat(shape('M -20 -158 L 20 -158 L 12 -132 L 28 -52 L 0 -24 L -28 -52 L -12 -132 Z', C.night)),
  },
  desk: {
    about: 'office desk; use front to put it before someone, label is a name plate',
    size: [640, 290],
    face: [0, -130, 1],
    draw: (label) =>
      group(
        box(-290, -250, 580, 250, C.brown, 6),
        box(-320, -290, 640, 52, C.orange, 8),
        label && group(box(-150, -180, 300, 100, C.mustard), print(label, 0, -128, 270, 66)),
      ),
  },
  laptop: {
    about: 'open laptop from behind; label is on the lid',
    size: [270, 190],
    face: [0, -104, 0.7],
    draw: (label) =>
      group(
        box(-120, -186, 240, 160, C.grey, 16),
        box(-135, -26, 270, 26, C.night, 10),
        label && print(label, 0, -106, 200, 54),
      ),
  },
  printer: {
    about: 'office printer; everybody hates it',
    size: [290, 230],
    face: [0, -90, 0.8],
    draw: () =>
      group(
        box(-80, -230, 160, 90, C.paper, 2),
        box(-145, -160, 290, 160, C.grey, 18),
        box(-100, -34, 200, 26, C.night, 4),
        ball(112, -130, 12, C.brick),
      ),
  },
  bowl: {
    about: 'pet bowl; label is the name on it',
    size: [240, 110],
    face: [0, -42, 0.5],
    draw: (label) =>
      group(
        ball(0, -92, 86, C.brown, 26),
        shape('M -92 -96 L 92 -96 L 120 0 L -120 0 Z', C.brick),
        label && print(label, 0, -44, 180, 58, C.paper),
      ),
  },
  plane: {
    about: 'passenger plane flying to the left; put it in the air',
    size: [570, 260],
    face: [-190, -110, 0.6],
    draw: () =>
      group(
        shape('M 170 -130 L 260 -260 L 280 -110 Z', C.orange),
        shape(
          'M -280 -90 Q -230 -170 -100 -170 L 200 -160 Q 280 -140 280 -100 Q 240 -40 60 -40 L -200 -40 Q -270 -50 -280 -90 Z',
          C.paper,
        ),
        ...[-80, -20, 40, 100, 160].map((x) => ball(x, -122, 15, C.teal)),
        shape('M -60 -80 L 90 -80 L 190 0 L 90 0 Z', C.orange),
      ),
  },
  earth: {
    about: 'planet Earth, best in the air or in space',
    size: [340, 340],
    face: [0, -170, 1.5],
    draw: () =>
      group(
        ball(0, -170, 168, C.teal),
        shape('M -150 -210 Q -120 -320 -30 -322 Q 10 -280 -50 -250 Q -60 -200 -110 -190 Z', C.mint),
        shape('M 40 -140 Q 130 -180 154 -130 Q 130 -50 70 -30 Q 30 -70 40 -140 Z', C.mint),
        shape('M -110 -100 Q -60 -120 -40 -70 Q -50 -30 -80 -36 Q -110 -60 -110 -100 Z', C.mint),
      ),
  },
  gas: {
    about: 'suspicious green cloud',
    size: [380, 240],
    face: [0, -110, 1],
    draw: () =>
      shape(
        'M -120 -10 Q -200 -10 -186 -84 Q -190 -150 -116 -146 Q -96 -236 -10 -220 Q 70 -250 104 -166 Q 190 -170 184 -86 Q 190 -10 110 -12 Q 60 14 0 -8 Q -60 14 -120 -10 Z',
        C.mint,
      ),
  },
  fridge: {
    about: 'big old fridge; label becomes a sticker',
    size: [300, 580],
    face: [0, -230, 1.2],
    draw: (label) =>
      group(
        box(-150, -575, 300, 565, C.mint, 34),
        line('M -150 -390 L 150 -390'),
        line('M 112 -520 L 112 -440', 18),
        line('M 112 -340 L 112 -200', 18),
        label && group(box(-118, -520, 200, 86, C.mustard), print(label, -18, -475, 178, 44)),
      ),
  },
  sofa: {
    about: 'wide orange sofa',
    size: [580, 280],
    face: [0, -208, 0.9],
    draw: () =>
      group(
        box(-230, -280, 460, 190, C.orange, 46),
        box(-250, -140, 500, 110, C.orange, 26),
        line('M 0 -136 L 0 -36'),
        box(-290, -190, 82, 180, C.brick, 36),
        box(208, -190, 82, 180, C.brick, 36),
      ),
  },
  door: {
    about: 'apartment door; label becomes a sign on it',
    size: [330, 660],
    face: [0, -470, 1.1],
    draw: (label) =>
      group(
        box(-165, -660, 330, 660, C.brown, 6),
        box(-140, -632, 280, 632, C.brick, 6),
        box(-96, -250, 192, 190, C.brick, 6),
        ball(104, -310, 20, C.mustard),
        label && group(box(-112, -560, 224, 116, C.paper), print(label, 0, -500, 196, 76)),
      ),
  },
  doormat: {
    about: 'welcome mat; label is the text on it',
    size: [390, 100],
    face: [0, -56, 0.6],
    draw: (label) =>
      group(
        shape('M -150 -100 L 150 -100 L 195 0 L -195 0 Z', C.brown),
        label && print(label, 0, -48, 290, 58, C.cream),
      ),
  },
  can: {
    about: 'food can; label is the content',
    size: [120, 160],
    face: [0, -80, 0.6],
    draw: (label) =>
      group(
        box(-58, -150, 116, 150, C.grey, 16),
        box(-58, -112, 116, 76, C.orange, 2),
        label && print(label, 0, -73, 100, 34, C.paper),
      ),
  },
  phone: {
    about: 'smartphone; label is on the screen',
    size: [130, 230],
    face: [0, -122, 0.7],
    draw: (label) =>
      group(
        box(-64, -226, 128, 226, C.ink, 22),
        box(-48, -200, 96, 168, C.mint, 6),
        label && print(label, 0, -116, 88, 34),
      ),
  },
  lamp: {
    about: 'standing lamp, slim and mysterious',
    size: [230, 480],
    face: [0, -372, 0.85],
    draw: () =>
      group(
        tube('M 0 -300 L 0 -30', 12, C.brown),
        ball(0, -18, 74, C.brown, 18),
        shape('M -66 -470 L 66 -470 L 112 -290 L -112 -290 Z', C.mustard),
      ),
  },
  candle: {
    about: 'burning candle',
    size: [80, 210],
    face: [0, -62, 0.5],
    draw: () =>
      group(
        box(-36, -130, 72, 130, C.paper, 12),
        line('M 0 -130 L 0 -146'),
        shape('M 0 -212 Q 36 -170 0 -142 Q -36 -170 0 -212 Z', C.orange),
      ),
  },
  tv: {
    about: 'old television; label is on the screen',
    size: [360, 330],
    face: [-30, -150, 1.1],
    draw: (label) =>
      group(
        line('M -20 -270 L -90 -330 M 0 -270 L 70 -330'),
        box(-180, -270, 360, 260, C.brown, 30),
        box(-150, -242, 240, 194, C.mint, 34),
        ball(134, -190, 18, C.mustard),
        ball(134, -130, 18, C.mustard),
        label && print(label, -30, -146, 210, 70),
      ),
  },
  bed: {
    about: 'single bed, seen from the side',
    size: [600, 300],
    face: [0, -116, 0.8],
    draw: () =>
      group(
        box(-300, -300, 40, 290, C.brown),
        box(262, -190, 36, 180, C.brown),
        box(-262, -170, 526, 110, C.teal, 30),
        box(-250, -216, 150, 80, C.paper, 32),
      ),
  },
  toilet: {
    about: 'toilet, usable as a throne',
    size: [260, 360],
    face: [0, -285, 0.75],
    draw: () =>
      group(
        box(-110, -360, 220, 160, C.paper, 16),
        shape(
          'M -120 -200 L 120 -200 Q 116 -90 56 -76 L 62 0 L -62 0 L -56 -76 Q -116 -90 -120 -200 Z',
          C.paper,
        ),
        line('M -126 -200 L 126 -200', 24),
      ),
  },
  plant: {
    about: 'pot plant with big leaves',
    size: [260, 390],
    face: [0, -66, 0.6],
    draw: () =>
      group(
        shape('M 0 -130 Q -150 -190 -120 -340 Q 0 -300 0 -130 Z', C.teal),
        shape('M 0 -130 Q 150 -190 120 -340 Q 0 -300 0 -130 Z', C.teal),
        shape('M 0 -130 Q -56 -260 0 -384 Q 56 -260 0 -130 Z', C.mint),
        shape('M -80 -130 L 80 -130 L 58 0 L -58 0 Z', C.orange),
      ),
  },
  cactus: {
    about: 'cactus, a bad hugger',
    size: [260, 380],
    face: [0, -240, 0.7],
    draw: () =>
      group(
        tube('M -40 -200 L -96 -200 L -96 -270', 40, C.teal),
        tube('M 40 -170 L 96 -170 L 96 -250', 40, C.teal),
        box(-56, -370, 112, 270, C.teal, 56),
        shape('M -74 -110 L 74 -110 L 54 0 L -54 0 Z', C.orange),
      ),
  },
  'dust-bunny': {
    about: 'ball of dust with ears; best with a face and count',
    size: [180, 210],
    face: [0, -72, 0.8],
    draw: () =>
      group(
        ball(-30, -160, 17, C.grey, 48),
        ball(30, -160, 17, C.grey, 48),
        shape(
          'M -78 -60 Q -96 -96 -62 -110 Q -50 -148 -12 -134 Q 26 -156 48 -118 Q 90 -112 78 -70 Q 96 -30 58 -18 Q 40 8 4 -4 Q -34 12 -54 -14 Q -92 -20 -78 -60 Z',
          C.grey,
        ),
      ),
  },
  'ballot-box': {
    about: 'voting box; label is on the front',
    size: [260, 260],
    face: [0, -90, 0.9],
    draw: (label) =>
      group(
        box(-46, -258, 92, 90, C.paper, 4),
        box(-130, -200, 260, 200, C.teal),
        line('M -64 -178 L 64 -178', 16),
        label && print(label, 0, -88, 220, 62, C.paper),
      ),
  },
  podium: {
    about: 'winner stairs 2-1-3',
    size: [600, 220],
    face: [0, -44, 0.6],
    draw: () =>
      group(
        box(-300, -140, 200, 140, C.grey, 4),
        box(100, -90, 200, 90, C.brown, 4),
        box(-100, -210, 200, 210, C.mustard, 4),
        print('2', -200, -70, 100, 80),
        print('1', 0, -140, 100, 100),
        print('3', 200, -46, 100, 60),
      ),
  },
  flag: {
    about: 'flag on a pole; label is on the cloth',
    size: [310, 450],
    face: [66, -346, 0.8],
    draw: (label) =>
      group(
        tube('M -80 0 L -80 -440', 12, C.brown),
        shape(
          'M -72 -434 Q 40 -470 110 -430 Q 160 -404 210 -426 L 210 -260 Q 160 -236 110 -262 Q 40 -300 -72 -264 Z',
          C.orange,
        ),
        label && print(label, 68, -348, 220, 70, C.paper),
      ),
  },
  passport: {
    about: 'passport; label is the country',
    size: [160, 220],
    face: [0, -130, 0.7],
    draw: (label) =>
      group(
        box(-78, -220, 156, 220, C.night, 14),
        ball(0, -130, 38, C.mustard),
        print(label ?? 'PASS', 0, -48, 130, 34, C.mustard),
      ),
  },
  cheese: {
    about: 'piece of cheese',
    size: [240, 170],
    face: [30, -52, 0.6],
    draw: () =>
      group(
        shape('M -120 -100 L 90 -170 L 120 -100 Z', C.cream),
        shape('M -120 -100 L 120 -100 L 120 0 L -120 0 Z', C.mustard),
        ball(-70, -34, 16, C.orange),
        ball(-34, -74, 10, C.orange),
      ),
  },
  crown: {
    about: 'crown lying around; Dave puts one on with wears',
    size: [200, 140],
    face: [0, -40, 0.45],
    draw: () =>
      shape('M -90 0 L -100 -120 L -45 -66 L 0 -140 L 45 -66 L 100 -120 L 90 0 Z', C.mustard),
  },
  clock: {
    about: 'round wall clock at twenty to ten',
    size: [200, 200],
    face: [0, -100, 0.8],
    draw: () =>
      group(
        ball(0, -100, 98, C.paper),
        line('M 0 -100 L -44 -124', 14),
        line('M 0 -100 L -58 -56', 10),
      ),
  },
  spoon: {
    about: 'spoon, good in holds',
    size: [70, 240],
    face: [0, -196, 0.4],
    draw: () => group(tube('M 0 0 L 0 -160', 10, C.grey), ball(0, -196, 32, C.grey, 44)),
  },
  pigeon: {
    about: 'pigeon with opinions',
    size: [240, 200],
    face: [52, -158, 0.5],
    draw: () =>
      group(
        line('M -14 -40 L -18 0 M 22 -40 L 26 0', 10, C.orange),
        shape('M -110 -70 Q -40 -160 30 -150 Q 90 -110 60 -60 Q 10 -20 -50 -50 Z', C.grey),
        ball(52, -156, 44, C.teal),
        shape('M 92 -160 L 132 -146 L 92 -134 Z', C.mustard),
      ),
  },
  spider: {
    about: 'friendly spider',
    size: [270, 180],
    face: [0, -90, 0.8],
    draw: () =>
      group(
        line('M -50 -90 L -110 -160 L -130 0 M -50 -70 L -86 -110 L -92 0', 10),
        line('M 50 -90 L 110 -160 L 130 0 M 50 -70 L 86 -110 L 92 0', 10),
        ball(0, -90, 66, C.brown),
      ),
  },
  sock: {
    about: 'single sock',
    size: [170, 210],
    face: [-12, -140, 0.5],
    draw: () =>
      group(
        shape(
          'M -52 -210 L 30 -210 L 34 -96 Q 104 -76 92 -24 Q 80 0 30 0 L -20 0 Q -60 -10 -54 -80 Z',
          C.paper,
        ),
        line('M -44 -188 L 24 -188', 16, C.brick),
      ),
  },
  sign: {
    about: 'wooden sign on a post; label is the text',
    size: [340, 420],
    face: [0, -320, 0.9],
    draw: (label) =>
      group(
        tube('M 0 0 L 0 -240', 24, C.brown),
        box(-170, -420, 340, 190, C.mustard, 12),
        label && print(label, 0, -322, 300, 100),
      ),
  },
  box: {
    about: 'cardboard box; label is on the front',
    size: [360, 230],
    face: [0, -90, 0.9],
    draw: (label) =>
      group(
        shape(
          'M -140 -180 L -180 -230 L -40 -214 L 0 -180 L 40 -214 L 180 -230 L 140 -180 Z',
          C.cream,
        ),
        box(-140, -180, 280, 180, C.brown, 4),
        label && print(label, 0, -88, 240, 64, C.cream),
      ),
  },
  trophy: {
    about: 'golden cup',
    size: [230, 260],
    face: [0, -190, 0.6],
    draw: () =>
      group(
        line('M -60 -230 Q -120 -220 -92 -160 Q -80 -140 -50 -140', 14),
        line('M 60 -230 Q 120 -220 92 -160 Q 80 -140 50 -140', 14),
        shape(
          'M -70 -254 L 70 -254 Q 70 -120 14 -104 L 14 -50 L -14 -50 L -14 -104 Q -70 -120 -70 -254 Z',
          C.mustard,
        ),
        box(-60, -52, 120, 52, C.brown, 6),
      ),
  },
  duck: {
    about: 'rubber duck, knows too much',
    size: [250, 210],
    face: [30, -152, 0.6],
    draw: () =>
      group(
        shape(
          'M -110 -100 Q -60 -70 -20 -92 L 70 -92 Q 112 -40 50 0 L -60 0 Q -112 -30 -110 -100 Z',
          C.mustard,
        ),
        ball(34, -146, 58, C.mustard),
        shape('M 86 -150 L 134 -136 L 86 -120 Z', C.orange),
      ),
  },
  banana: {
    about: 'banana',
    size: [220, 160],
    face: [-10, -32, 0.4],
    draw: () =>
      shape(
        'M -96 -150 Q -70 -40 40 -50 Q 80 -56 100 -90 Q 100 0 0 0 Q -110 -10 -116 -140 Z',
        C.mustard,
      ),
  },
  money: {
    about: 'bundle of notes',
    size: [220, 130],
    face: [0, -56, 0.6],
    draw: () =>
      group(
        box(-110, -130, 220, 110, C.teal, 6),
        box(-110, -110, 220, 110, C.mint, 6),
        ball(0, -55, 32, C.paper),
      ),
  },
  bomb: {
    about: 'round cartoon bomb with a fuse',
    size: [210, 240],
    face: [0, -88, 0.9],
    draw: () =>
      group(
        line('M 20 -170 Q 40 -230 84 -216', 12, C.brown),
        ball(0, -90, 88, C.night),
        ball(88, -216, 16, C.orange),
      ),
  },
  ufo: {
    about: 'flying saucer; put it in the air',
    size: [430, 210],
    face: [0, -142, 0.7],
    draw: () =>
      group(
        ball(0, -124, 96, C.mint, 80),
        ball(0, -60, 210, C.grey, 56),
        ...[-120, -40, 40, 120].map((x) => ball(x, -46, 14, C.mustard)),
      ),
  },
  moon: {
    about: 'the moon, best in the air',
    size: [340, 340],
    face: [0, -170, 1.7],
    draw: () =>
      group(
        ball(0, -170, 168, C.cream),
        ball(-96, -250, 24, C.grey),
        ball(96, -80, 30, C.grey),
        ball(80, -280, 16, C.grey),
      ),
  },
  rescuer: {
    about: 'firefighter who came to help; needs a face',
    size: [290, 600],
    face: [0, -430, 1],
    draw: () =>
      person(
        C.brick,
        group(
          shape('M -96 -486 Q -90 -600 0 -600 Q 90 -600 96 -486 Z', C.mustard),
          line('M -124 -484 L 124 -484', 24),
        ),
      ),
  },
  official: {
    about: 'man from the authorities in a grey coat; needs a face',
    size: [290, 650],
    face: [0, -430, 1],
    draw: () =>
      person(
        C.grey,
        group(box(-66, -645, 132, 128, C.night, 8), line('M -108 -518 L 108 -518', 22)),
      ),
  },
};
