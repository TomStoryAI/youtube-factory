// Four figures of Greek black-figure pottery fight on a plate. The plate remembers: it cracks and gets spattered.
import { ease, frameAt, hash, pop, TAU, writer } from './kit.js';
import { FIGHTERS, LOOK, PLATE, SPEAR } from './sim.mjs';

const CLAY = '#D9743A';
const LIGHT = '#F0A968';
const BLACK = '#17100D';
const CREAM = '#FBE9C8';
const RED = '#A3231A';
const STONE = '#A9A59B';
const CY = 1030;

export function monsters(show, c) {
  const write = writer(c, 'Georgia, "Times New Roman", serif');
  const deaths = show.events.filter((e) => e.kind === 'dead');
  const over = show.events.find((e) => e.kind === 'win').t;
  const hits = show.events.filter((e) => e.kind === 'hit');
  const base = plate();

  /** Everything of the plate that never changes, drawn once. */
  function plate() {
    const sheet = document.createElement('canvas');
    [sheet.width, sheet.height] = show.size;
    const p = sheet.getContext('2d');
    p.fillStyle = '#7E2F18';
    p.fillRect(0, 0, 1080, 1920);
    const wall = p.createRadialGradient(540, CY, 300, 540, CY, 1250);
    wall.addColorStop(0, '#B4502A');
    wall.addColorStop(1, '#5B1E10');
    p.fillStyle = wall;
    p.fillRect(0, 0, 1080, 1920);
    p.save();
    p.shadowColor = 'rgba(0,0,0,.6)';
    p.shadowBlur = 60;
    p.shadowOffsetY = 26;
    p.fillStyle = BLACK;
    p.beginPath();
    p.arc(540, CY, PLATE.r + 74, 0, TAU);
    p.fill();
    p.restore();
    const clay = p.createRadialGradient(430, CY - 130, 60, 540, CY, PLATE.r);
    clay.addColorStop(0, LIGHT);
    clay.addColorStop(1, CLAY);
    p.fillStyle = clay;
    p.beginPath();
    p.arc(540, CY, PLATE.r, 0, TAU);
    p.fill();
    // The Greek key runs around the rim.
    p.strokeStyle = CLAY;
    p.lineWidth = 6;
    const many = 34;
    for (let i = 0; i < many; i++) {
      const at = (u, v) => {
        const a = ((i + u) / many) * TAU;
        const r = PLATE.r + 14 + v * 46;
        return [540 + Math.cos(a) * r, CY + Math.sin(a) * r];
      };
      p.beginPath();
      [
        [0, 0],
        [0, 1],
        [0.8, 1],
        [0.8, 0.3],
        [0.35, 0.3],
        [0.35, 0.65],
      ].forEach(([u, v], k) => {
        p[k ? 'lineTo' : 'moveTo'](...at(u, v));
      });
      p.stroke();
    }
    p.lineWidth = 4;
    for (const r of [PLATE.r + 5, PLATE.r + 68]) {
      p.beginPath();
      p.arc(540, CY, r, 0, TAU);
      p.stroke();
    }
    // Grain of the clay.
    for (let i = 0; i < 9000; i++) {
      p.fillStyle = hash(i) > 0.5 ? 'rgba(255,220,170,.06)' : 'rgba(40,10,0,.09)';
      p.fillRect(hash(i + 0.3) * 1080, hash(i + 0.6) * 1920, 3, 3);
    }
    return sheet;
  }

  function cracks(t) {
    c.lineCap = 'round';
    deaths.forEach((e, n) => {
      const age = t - e.t;
      if (age < 0) return;
      const grow = ease(age / 0.25);
      for (let arm = 0; arm < 7; arm++) {
        let a = (arm / 7) * TAU + hash(n * 9 + arm);
        let [x, y] = [e.x, e.y];
        c.beginPath();
        c.moveTo(x, y);
        for (let k = 0; k < 9 * grow; k++) {
          a += (hash(n * 77 + arm * 13 + k) - 0.5) * 1.1;
          x += Math.cos(a) * 48;
          y += Math.sin(a) * 48;
          if (Math.hypot(x, y) > PLATE.r) break;
          c.lineTo(x, y);
        }
        c.strokeStyle = 'rgba(70,22,8,.85)';
        c.lineWidth = 5;
        c.stroke();
      }
    });
  }

  function spatter(t) {
    hits.forEach((e, n) => {
      if (e.t > t) return;
      const k = ease((t - e.t) / 0.12);
      c.fillStyle = e.who === 1 ? 'rgba(45,84,40,.75)' : 'rgba(120,18,12,.72)';
      for (let i = 0; i < 7; i++) {
        const a = hash(n * 31 + i) * TAU;
        const d = (18 + hash(n * 17 + i) * 78) * k;
        const [x, y] = [e.x + Math.cos(a) * d, e.y + Math.sin(a) * d];
        if (Math.hypot(x, y) > PLATE.r - 8) continue;
        c.beginPath();
        c.ellipse(x, y, 3 + hash(n + i * 3) * 9, 3 + hash(n + i * 5) * 5, a, 0, TAU);
        c.fill();
      }
    });
  }

  const line = (color, width) => {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.lineCap = 'round';
    c.lineJoin = 'round';
  };
  const path = (points, close) => {
    c.beginPath();
    points.forEach(([x, y], i) => {
      c[i ? 'lineTo' : 'moveTo'](x, y);
    });
    if (close) c.closePath();
  };
  const dot = (x, y, r, color) => {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.fill();
  };

  /** Every figure is drawn in a circle of radius 100 and scaled to its size. */
  const FIGURE = {
    medusa(b, t, ink, cut) {
      for (let i = 0; i < 11; i++) {
        const a = Math.PI + (i / 10) * Math.PI * 1.24 - 0.38;
        const wave = (k) => Math.sin(t * 9 + i * 1.7 + k * 3) * 16 * k;
        const p = (k) => {
          const r = 78 + k * 74;
          const [nx, ny] = [Math.cos(a), Math.sin(a)];
          return [nx * r - ny * wave(k), ny * r + nx * wave(k)];
        };
        line(ink, 17);
        path([0, 0.25, 0.5, 0.75, 1].map(p));
        c.stroke();
        const [x, y] = p(1);
        dot(x, y, 13, ink);
        dot(x + Math.cos(a) * 4 - 4, y - 3, 3.4, cut);
        line(RED, 4);
        path([
          [x + Math.cos(a) * 12, y + Math.sin(a) * 12],
          [x + Math.cos(a) * 26, y + Math.sin(a) * 26],
        ]);
        c.stroke();
      }
      dot(0, 4, 92, ink);
      dot(0, 12, 74, cut);
      // Eyes that never look away.
      for (const s of [-1, 1]) {
        c.fillStyle = ink;
        c.beginPath();
        c.ellipse(s * 30, 0, 24, 17, s * 0.16, 0, TAU);
        c.fill();
        dot(s * 30, 0, 12, '#5DBB63');
        dot(s * 30 + Math.cos(b.a) * 5, Math.sin(b.a) * 5, 6, BLACK);
        line(ink, 8);
        path([
          [s * 8, -20],
          [s * 34, -34],
          [s * 60, -22],
        ]);
        c.stroke();
      }
      line(ink, 6);
      path([
        [0, 2],
        [-9, 28],
        [6, 30],
      ]);
      c.stroke();
      c.fillStyle = RED;
      c.beginPath();
      c.ellipse(0, 54, 30, 13, 0, 0, TAU);
      c.fill();
      c.fillStyle = cut;
      for (const s of [-1, 1]) {
        path(
          [
            [s * 22, 46],
            [s * 12, 46],
            [s * 17, 66],
          ],
          true,
        );
        c.fill();
      }
    },
    hydra(b, t, ink, cut) {
      const heads = [-0.95, 0, 0.95];
      heads.forEach((lean, i) => {
        const sway = Math.sin(t * 5 + i * 2 + b.id) * 14;
        const [x, y] = [lean * 86 + sway, -112 + Math.abs(lean) * 34];
        line(ink, 34);
        c.beginPath();
        c.moveTo(lean * 40, 10);
        c.quadraticCurveTo(lean * 118, -40, x, y);
        c.stroke();
        line(cut, 4);
        for (let k = 1; k < 4; k++) {
          const u = k / 4;
          const px = (1 - u) ** 2 * lean * 40 + 2 * u * (1 - u) * lean * 118 + u * u * x;
          const py = (1 - u) ** 2 * 10 + 2 * u * (1 - u) * -40 + u * u * y;
          c.beginPath();
          c.arc(px, py, 9, 0.2, Math.PI - 0.2);
          c.stroke();
        }
        const face = lean < 0 ? -1 : 1;
        const bite = 0.18 + 0.22 * Math.abs(Math.sin(t * 7 + i * 1.3));
        for (const jaw of [-1, 1]) {
          c.save();
          c.translate(x, y);
          c.scale(face, 1);
          c.rotate(jaw * bite);
          c.fillStyle = ink;
          path(
            [
              [-24, jaw * 20],
              [14, jaw * 24],
              [60, jaw * 5],
              [58, 0],
              [-20, 0],
            ],
            true,
          );
          c.fill();
          c.fillStyle = cut;
          for (let k = 0; k < 3; k++) {
            path(
              [
                [22 + k * 12, 0],
                [30 + k * 12, 0],
                [26 + k * 12, -jaw * 12],
              ],
              true,
            );
            c.fill();
          }
          if (jaw === -1) dot(6, -13, 6, '#FFC53D');
          c.restore();
        }
      });
      dot(0, 14, 84, ink);
      line(cut, 5);
      for (let row = 0; row < 4; row++)
        for (let k = -2; k <= 2; k++) {
          const [x, y] = [k * 32 + (row % 2) * 16 - 8, -26 + row * 28];
          if (Math.hypot(x, y - 14) > 62) continue;
          c.beginPath();
          c.arc(x, y, 15, 0.15, Math.PI - 0.15);
          c.stroke();
        }
    },
    minotaur(b, t, ink, cut) {
      const rage = Math.min(1, b.charge / 6);
      for (const s of [-1, 1]) {
        c.fillStyle = cut;
        c.beginPath();
        c.moveTo(s * 50, -58);
        c.bezierCurveTo(s * 128, -62, s * 138, -122, s * 96, -156);
        c.bezierCurveTo(s * 112, -112, s * 88, -92, s * 34, -88);
        c.fill();
        line(ink, 6);
        c.stroke();
        c.fillStyle = ink;
        c.beginPath();
        c.ellipse(s * 92, -34, 30, 14, s * 0.5, 0, TAU);
        c.fill();
      }
      c.fillStyle = ink;
      c.beginPath();
      c.moveTo(-76, -64);
      c.bezierCurveTo(-96, 10, -58, 66, -46, 88);
      c.quadraticCurveTo(0, 122, 46, 88);
      c.bezierCurveTo(58, 66, 96, 10, 76, -64);
      c.quadraticCurveTo(0, -112, -76, -64);
      c.fill();
      line(cut, 6);
      for (let i = -2; i <= 2; i++) {
        c.beginPath();
        c.arc(i * 17, -62, 12, Math.PI * 0.95, Math.PI * 2.4);
        c.stroke();
      }
      c.fillStyle = cut;
      c.beginPath();
      c.ellipse(0, 66, 44, 30, 0, 0, TAU);
      c.fill();
      for (const s of [-1, 1]) {
        dot(s * 19, 62, 9, ink);
        c.fillStyle = rage > 0.3 ? '#FF3B1F' : cut;
        path(
          [
            [s * 16, -14],
            [s * 56, -32],
            [s * 48, 2],
          ],
          true,
        );
        c.fill();
        dot(s * 38, -12, 6, ink);
      }
      line('#FFC53D', 7);
      c.beginPath();
      c.arc(0, 82, 19, 0.1, Math.PI - 0.1);
      c.stroke();
      if (rage > 0.2) {
        c.fillStyle = `rgba(251,233,200,${0.5 * rage})`;
        for (const s of [-1, 1])
          for (let i = 0; i < 3; i++) {
            const k = (t * 2.4 + i / 3) % 1;
            c.beginPath();
            c.arc(s * (30 + k * 74), 78 + k * 26, 8 + k * 16, 0, TAU);
            c.fill();
          }
      }
    },
    achilles(_b, t, ink, cut) {
      // The crest waves in the wind of the turn.
      c.fillStyle = RED;
      c.beginPath();
      c.moveTo(-74, 34);
      c.bezierCurveTo(-138, -30, -96, -150, 8, -146);
      c.bezierCurveTo(70, -144, 96, -112, 100, -80);
      c.bezierCurveTo(60, -112, -20, -112, -52, -54);
      c.closePath();
      c.fill();
      line(ink, 5);
      for (let i = 0; i < 8; i++) {
        const a = Math.PI * (0.98 + i * 0.095);
        const w = Math.sin(t * 8 + i) * 4;
        path([
          [Math.cos(a) * 92, Math.sin(a) * 92],
          [Math.cos(a) * 130 + w, Math.sin(a) * 130 + w],
        ]);
        c.stroke();
      }
      dot(0, 0, 92, ink);
      c.fillStyle = '#C8902B';
      c.beginPath();
      c.arc(0, -2, 78, Math.PI * 0.86, Math.PI * 2.14);
      c.lineTo(52, 80);
      c.lineTo(14, 60);
      c.lineTo(14, 8);
      c.lineTo(-14, 8);
      c.lineTo(-14, 60);
      c.lineTo(-52, 80);
      c.closePath();
      c.fill();
      line(ink, 5);
      c.stroke();
      for (const s of [-1, 1]) {
        c.fillStyle = ink;
        c.beginPath();
        c.ellipse(s * 35, 0, 24, 15, s * -0.2, 0, TAU);
        c.fill();
        dot(s * 33, 0, 7, cut);
      }
      line(cut, 5);
      c.beginPath();
      c.arc(0, -8, 58, Math.PI * 1.15, Math.PI * 1.85);
      c.stroke();
    },
  };
  const NAMES = ['medusa', 'hydra', 'minotaur', 'achilles'];

  function figure(b, t, size = b.r) {
    const still = t < b.stone;
    const hurt = b.safe > t && b.safe - t > 0.2;
    c.save();
    c.translate(b.x, b.y);
    c.rotate(still ? 0 : Math.max(-0.3, Math.min(0.3, (b.vx ?? 0) / 1800)));
    const s = (size / 100) * (hurt ? 1.14 : 1);
    c.scale(s, s);
    const ink = still ? '#6B675F' : hurt ? RED : BLACK;
    FIGURE[NAMES[b.kind]](b, still ? b.stone : t, ink, still ? STONE : CREAM);
    if (still) {
      line('#4A463F', 4);
      path([
        [-60, -50],
        [-20, -20],
        [-34, 16],
        [10, 44],
        [2, 80],
      ]);
      c.stroke();
    }
    c.restore();
  }

  function spear(b, t) {
    if (t < b.stone) return;
    c.save();
    c.translate(b.x, b.y);
    c.rotate(b.a);
    // A sweep behind the point shows how fast it turns.
    for (let i = 1; i < 9; i++) {
      c.strokeStyle = `rgba(23,16,13,${0.17 - i * 0.018})`;
      c.lineWidth = 20;
      c.beginPath();
      c.arc(0, 0, b.r + SPEAR - 20, -i * 0.07 - 0.07, -i * 0.07);
      c.stroke();
    }
    line(BLACK, 11);
    path([
      [b.r * 0.6, 0],
      [b.r + SPEAR - 34, 0],
    ]);
    c.stroke();
    c.fillStyle = CREAM;
    path(
      [
        [b.r + SPEAR - 44, 0],
        [b.r + SPEAR - 32, -15],
        [b.r + SPEAR + 8, 0],
        [b.r + SPEAR - 32, 15],
      ],
      true,
    );
    c.fill();
    line(BLACK, 5);
    c.stroke();
    c.restore();
  }

  function look(b, t) {
    if (t < b.stone) return;
    c.save();
    c.beginPath();
    c.arc(0, 0, PLATE.r, 0, TAU);
    c.clip();
    c.translate(b.x, b.y);
    c.rotate(b.a);
    const beam = c.createLinearGradient(0, 0, LOOK + 60, 0);
    beam.addColorStop(0, 'rgba(190,255,170,.85)');
    beam.addColorStop(0.75, 'rgba(190,255,170,.38)');
    beam.addColorStop(1, 'rgba(190,255,170,0)');
    c.fillStyle = beam;
    path(
      [
        [0, -8],
        [LOOK + 60, -(LOOK + 60) * 0.2],
        [LOOK + 60, (LOOK + 60) * 0.2],
        [0, 8],
      ],
      true,
    );
    c.fill();
    c.restore();
  }

  function shards(t) {
    for (const e of show.events) {
      if (e.kind !== 'dead' && e.kind !== 'head') continue;
      const age = t - e.t;
      if (age < 0 || age > 1.3) continue;
      const many = e.kind === 'dead' ? 26 : 9;
      for (let i = 0; i < many; i++) {
        const a = hash(i * 3 + e.t) * TAU;
        const v = 240 + hash(i * 7 + e.t) * 620;
        const d = (v * (1 - Math.exp(-age * 3))) / 3;
        c.save();
        c.translate(e.x + Math.cos(a) * d, e.y + Math.sin(a) * d + 420 * age * age);
        c.rotate(a + age * (hash(i) - 0.5) * 16);
        c.globalAlpha = 1 - ease((age - 0.8) / 0.5);
        const s = 12 + hash(i * 11) * 30;
        c.fillStyle = i % 3 ? BLACK : CREAM;
        path(
          [
            [-s, -s * 0.5],
            [s * 0.7, -s * 0.8],
            [s, s * 0.5],
            [-s * 0.3, s * 0.8],
          ],
          true,
        );
        c.fill();
        c.restore();
      }
    }
  }

  const life = (frame, kind) =>
    frame.filter((b) => b.kind === kind).reduce((sum, b) => sum + Math.max(0, b.life), 0);
  const most = (kind, t) => {
    // The hydra can grow past its first life, so its bar is measured against the most it ever had.
    let top = 100;
    for (let f = 0; f <= t * 60 && f < show.frames.length; f += 6)
      top = Math.max(top, life(show.frames[f], kind));
    return top;
  };

  function board(frame, t) {
    FIGHTERS.forEach((fighter, i) => {
      const x = 156 + i * 256;
      const now = life(frame, i);
      const dead = now <= 0;
      c.globalAlpha = dead ? 0.55 : 1;
      c.fillStyle = BLACK;
      c.beginPath();
      c.roundRect(x - 118, 318, 236, 118, 16);
      c.fill();
      c.save();
      c.translate(x - 74, 384);
      c.beginPath();
      c.arc(0, 0, 42, 0, TAU);
      c.fillStyle = LIGHT;
      c.fill();
      c.clip();
      const still = {
        kind: i,
        id: i,
        a: 0,
        x: 0,
        y: 6,
        r: 25,
        stone: dead ? 99 : 0,
        safe: 0,
        charge: 0,
      };
      figure(still, t);
      c.restore();
      write(fighter.name, x + 42, 356, 29, CREAM, { width: 136 });
      c.fillStyle = '#5b4a3f';
      c.beginPath();
      c.roundRect(x - 22, 386, 128, 26, 13);
      c.fill();
      if (!dead) {
        const part = now / most(i, t);
        c.fillStyle = part > 0.5 ? '#7CB342' : part > 0.25 ? '#FFB829' : '#F0432E';
        c.beginPath();
        c.roundRect(x - 22, 386, Math.max(26, 128 * part), 26, 13);
        c.fill();
      }
      c.globalAlpha = 1;
      if (dead) write('OUT', x, 380, 74, '#FF6A52', { edge: BLACK });
    });
  }

  return function paint(t) {
    const frame = frameAt(show, t);
    const shock = deaths.reduce((s, e) => s + (t >= e.t ? Math.exp(-(t - e.t) * 7) : 0), 0);
    c.drawImage(base, 0, 0);
    c.save();
    c.translate(540 + Math.sin(t * 91) * 20 * shock, CY + Math.cos(t * 77) * 20 * shock);
    c.save();
    c.beginPath();
    c.arc(0, 0, PLATE.r, 0, TAU);
    c.clip();
    cracks(t);
    spatter(t);
    c.restore();
    for (const b of frame) if (b.kind === 0) look(b, t);
    for (const b of frame) {
      c.fillStyle = 'rgba(60,15,0,.28)';
      c.beginPath();
      c.ellipse(b.x + 10, b.y + b.r * 0.9, b.r * 0.95, b.r * 0.35, 0, 0, TAU);
      c.fill();
      if (b.kind === 2 && b.charge > 2)
        for (let i = 1; i < 6; i++) {
          c.globalAlpha = 0.16 - i * 0.024;
          figure({ ...b, x: b.x - b.vx * i * 0.017, y: b.y - b.vy * i * 0.017 }, t);
          c.globalAlpha = 1;
        }
      if (b.kind === 3) spear(b, t);
      figure(b, t, b.r * 1.16);
    }
    shards(t);
    if (t < 2.4)
      for (const b of frame) {
        if (b.id > 3) continue; // one name for all the heads of the hydra
        const k = ease((2.4 - t) / 0.4);
        c.globalAlpha = k;
        write(FIGHTERS[b.kind].name, b.x, b.y + b.r + 34, 36, CREAM, {
          edge: BLACK,
          edgeWidth: 0.28,
        });
        c.globalAlpha = 1;
      }
    c.restore();
    board(frame, t);

    const kinds = new Set(frame.map((b) => b.kind)).size;
    const last = deaths.findLast((e) => e.t <= t);
    if (t > over) {
      const k = pop((t - over) / 0.4);
      const night = c.createLinearGradient(0, 440, 0, 640);
      night.addColorStop(0, 'rgba(23,16,13,0)');
      night.addColorStop(1, 'rgba(23,16,13,.72)');
      c.globalAlpha = ease((t - over) / 0.3);
      c.fillStyle = night;
      c.fillRect(0, 440, 1080, 1480);
      c.globalAlpha = 1;
      figure(
        { kind: show.winner, id: 0, a: t, x: 540, y: 960, r: 0, stone: 0, safe: 0, charge: 0 },
        t,
        215 * k,
      );
      write(`${FIGHTERS[show.winner].name} WINS`, 540, 190, 130, '#FFC53D', {
        width: 980,
        edge: BLACK,
      });
      write('Did you pick right?', 540, 1360, 74, CREAM, { edge: BLACK });
      write('Who should enter the plate next?', 540, 1450, 52, CREAM, { width: 860, edge: BLACK });
    } else if (last && t - last.t < 1.7) {
      write(
        `${FIGHTERS[last.who].name} IS OUT`,
        540,
        190,
        116 * pop((t - last.t) / 0.25),
        '#FF6A52',
        {
          width: 980,
          edge: BLACK,
        },
      );
    } else if (t < 4.2) {
      write('PICK YOUR FIGHTER', 540, 150, 104, '#FFC53D', { width: 990, edge: BLACK });
      write('Only one survives', 540, 254, 60, CREAM, { edge: BLACK });
    } else {
      // One power at a time, so the rules explain themselves while it is going on.
      const show4 = Math.floor((t - 4.2) / 2.6);
      if (show4 < 4) {
        const f = FIGHTERS[show4];
        write(f.name, 540, 140, 92, '#FFC53D', { edge: BLACK });
        write(f.power, 540, 240, 62, CREAM, { width: 980, edge: BLACK });
      } else write(`${kinds} LEFT`, 540, 190, 130, '#FFC53D', { edge: BLACK });
    }
  };
}
