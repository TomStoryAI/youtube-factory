/** Flags drawn in code for a round marble: the middle of a 256 square is what the camera sees. */
const S = 256;
const stripes = (c, colors, upright) =>
  colors.forEach((color, i) => {
    c.fillStyle = color;
    const w = S / colors.length;
    if (upright) c.fillRect(i * w, 0, w + 1, S);
    else c.fillRect(0, i * w, S, w + 1);
  });
const weighted = (c, rows) => {
  let y = 0;
  for (const [color, part] of rows) {
    c.fillStyle = color;
    c.fillRect(0, y * S, S, part * S + 1);
    y += part;
  }
};
const disc = (c, x, y, r, color) => {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.fill();
};
const star = (c, x, y, r, color, points = 5, inner = 0.382, turn = 0) => {
  c.fillStyle = color;
  c.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = (i / points) * Math.PI - Math.PI / 2 + turn;
    const q = i % 2 ? r * inner : r;
    c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  c.fill();
};
const line = (c, color, width, ...p) => {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.beginPath();
  c.moveTo(p[0], p[1]);
  for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
  c.stroke();
};
const union = (c, x, y, w, h) => {
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  c.fillStyle = '#012169';
  c.fillRect(x, y, w, h);
  for (const [color, k] of [
    ['#fff', 0.2],
    ['#c8102e', 0.075],
  ]) {
    line(c, color, h * k, x, y, x + w, y + h);
    line(c, color, h * k, x + w, y, x, y + h);
  }
  for (const [color, k] of [
    ['#fff', 0.33],
    ['#c8102e', 0.2],
  ]) {
    line(c, color, h * k, x + w / 2, y, x + w / 2, y + h);
    line(c, color, h * k, x, y + h / 2, x + w, y + h / 2);
  }
  c.restore();
};
const crescent = (c, x, y, r, back, turn = 0) => {
  disc(c, x, y, r, '#fff');
  disc(c, x + Math.cos(turn) * r * 0.28, y + Math.sin(turn) * r * 0.28, r * 0.8, back);
};

const DRAW = {
  USA(c) {
    stripes(
      c,
      Array.from({ length: 13 }, (_, i) => (i % 2 ? '#fff' : '#b22234')),
    );
    c.fillStyle = '#3c3b6e';
    c.fillRect(0, 0, 138, 138);
    for (let y = 0; y < 5; y++)
      for (let x = 0; x < 5; x++) star(c, 24 + x * 25 + (y % 2) * 8, 24 + y * 24, 9, '#fff');
  },
  IND(c) {
    stripes(c, ['#ff9933', '#fff', '#138808']);
    c.strokeStyle = '#000080';
    c.lineWidth = 5;
    c.beginPath();
    c.arc(128, 128, 34, 0, 7);
    c.stroke();
    for (let i = 0; i < 24; i++) {
      const a = (i / 12) * Math.PI;
      line(c, '#000080', 2, 128, 128, 128 + Math.cos(a) * 34, 128 + Math.sin(a) * 34);
    }
  },
  BRA(c) {
    stripes(c, ['#009c3b']);
    c.fillStyle = '#ffdf00';
    c.beginPath();
    for (const [x, y] of [
      [128, 38],
      [238, 128],
      [128, 218],
      [18, 128],
    ])
      c.lineTo(x, y);
    c.fill();
    disc(c, 128, 128, 48, '#002776');
    c.strokeStyle = '#fff';
    c.lineWidth = 9;
    c.beginPath();
    c.arc(108, 218, 98, -1.93, -0.86);
    c.save();
    c.clip();
    c.restore();
    c.stroke();
  },
  GBR: (c) => union(c, 0, 0, S, S),
  DEU: (c) => stripes(c, ['#111', '#dd0000', '#ffce00']),
  FRA: (c) => stripes(c, ['#0055a4', '#fff', '#ef4135'], true),
  ITA: (c) => stripes(c, ['#009246', '#fff', '#ce2b37'], true),
  JPN(c) {
    stripes(c, ['#fff']);
    disc(c, 128, 128, 62, '#bc002d');
  },
  CAN(c) {
    weighted(c, [['#fff', 1]]);
    c.fillStyle = '#d52b1e';
    c.fillRect(0, 0, 52, S);
    c.fillRect(S - 52, 0, 52, S);
    const half = [
      [0, -62],
      [13, -38],
      [26, -45],
      [20, -10],
      [38, -28],
      [42, -18],
      [62, -22],
      [54, 0],
      [62, 6],
      [32, 30],
      [36, 42],
      [4, 37],
      [5, 66],
    ];
    c.beginPath();
    for (const [x, y] of half) c.lineTo(128 + x, 128 + y);
    for (const [x, y] of half.toReversed()) c.lineTo(128 - x, 128 + y);
    c.fill();
  },
  PHL(c) {
    stripes(c, ['#0038a8', '#ce1126']);
    c.fillStyle = '#fff';
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(190, 128);
    c.lineTo(0, S);
    c.fill();
    star(c, 84, 128, 42, '#fcd116', 8, 0.5);
    for (const [x, y] of [
      [30, 48],
      [30, 208],
      [152, 128],
    ])
      star(c, x, y, 13, '#fcd116');
  },
  IDN: (c) => stripes(c, ['#ce1126', '#fff']),
  TUR(c) {
    stripes(c, ['#e30a17']);
    crescent(c, 108, 128, 56, '#e30a17');
    star(c, 178, 128, 25, '#fff', 5, 0.382, -0.3);
  },
  PAK(c) {
    stripes(c, ['#01411c']);
    c.fillStyle = '#fff';
    c.fillRect(0, 0, 58, S);
    crescent(c, 142, 128, 54, '#01411c', -0.7);
    star(c, 170, 100, 20, '#fff', 5, 0.382, 0.4);
  },
  KOR(c) {
    stripes(c, ['#fff']);
    c.save();
    c.translate(128, 128);
    c.rotate(0.59);
    c.fillStyle = '#cd2e3a';
    c.beginPath();
    c.arc(0, 0, 50, Math.PI, 0);
    c.fill();
    c.fillStyle = '#0047a0';
    c.beginPath();
    c.arc(0, 0, 50, 0, Math.PI);
    c.fill();
    disc(c, -25, 0, 25, '#cd2e3a');
    disc(c, 25, 0, 25, '#0047a0');
    c.restore();
    // Three bars each; 1 is a whole bar, 0 a broken one.
    for (const [sx, sy, bars] of [
      [-1, -1, [1, 1, 1]],
      [1, 1, [0, 0, 0]],
      [1, -1, [0, 1, 0]],
      [-1, 1, [1, 0, 1]],
    ]) {
      c.save();
      c.translate(128 + sx * 70, 128 + sy * 56);
      c.rotate(Math.atan2(sy * 56, sx * 70) + Math.PI / 2);
      c.fillStyle = '#111';
      bars.forEach((whole, i) => {
        const y = (i - 1) * 11 - 3.5;
        if (whole) c.fillRect(-20, y, 40, 7);
        else {
          c.fillRect(-20, y, 18, 7);
          c.fillRect(2, y, 18, 7);
        }
      });
      c.restore();
    }
  },
  VNM(c) {
    stripes(c, ['#da251d']);
    star(c, 128, 134, 72, '#ff0');
  },
  NGA: (c) => stripes(c, ['#008751', '#fff', '#008751'], true),
  ARG(c) {
    stripes(c, ['#74acdf', '#fff', '#74acdf']);
    star(c, 128, 128, 36, '#f6b40e', 16, 0.6);
    disc(c, 128, 128, 19, '#f6b40e');
  },
  POL: (c) => stripes(c, ['#fff', '#dc143c']),
  UKR: (c) => stripes(c, ['#0057b7', '#ffd700']),
  SWE(c) {
    stripes(c, ['#006aa7']);
    c.fillStyle = '#fecc00';
    c.fillRect(82, 0, 46, S);
    c.fillRect(0, 105, S, 46);
  },
  NLD: (c) => stripes(c, ['#ae1c28', '#fff', '#21468b']),
  ESP: (c) =>
    weighted(c, [
      ['#aa151b', 0.25],
      ['#f1bf00', 0.5],
      ['#aa151b', 0.25],
    ]),
  COL: (c) =>
    weighted(c, [
      ['#fcd116', 0.5],
      ['#003893', 0.25],
      ['#ce1126', 0.25],
    ]),
  AUS(c) {
    stripes(c, ['#012169']);
    union(c, 20, 30, 118, 88);
    star(c, 80, 176, 27, '#fff', 7, 0.5);
    for (const [x, y] of [
      [188, 62],
      [160, 118],
      [216, 106],
      [190, 190],
    ])
      star(c, x, y, 14, '#fff', 7, 0.5);
  },
};

export function flag(code) {
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  DRAW[code](canvas.getContext('2d'));
  return canvas;
}
