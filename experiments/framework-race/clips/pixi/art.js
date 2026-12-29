// All pictures are painted here with plain canvas gradients and handed to Pixi as textures.
import { Rectangle, Texture } from 'pixi.js';

const paint = (w, h, draw) => {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const texture = Texture.from(c);
  texture.source.autoGenerateMipmaps = true;
  texture.source.scaleMode = 'linear';
  return texture;
};
const stops = (g, list) => { for (const [at, colour] of list) g.addColorStop(at, colour); return g; };

export const glow = () => paint(128, 128, (c) => {
  c.fillStyle = stops(c.createRadialGradient(64, 64, 0, 64, 64, 64), [
    [0, 'rgba(255,255,255,1)'], [0.12, 'rgba(255,255,255,.72)'], [0.3, 'rgba(255,255,255,.26)'], [0.6, 'rgba(255,255,255,.06)'], [1, 'rgba(255,255,255,0)']]);
  c.fillRect(0, 0, 128, 128);
});

/** A strip with 16 poses of one tail beat. Head to the right. */
export const fishPoses = () => {
  const [w, h, n] = [128, 64, 16];
  const sheet = paint(w * n, h, (c) => {
    for (let i = 0; i < n; i++) {
      const beat = (i / n) * Math.PI * 2;
      const mid = (x) => 32 + Math.sin(beat + x * 0.045) * 9 * ((118 - x) / 118) ** 1.6;
      c.save();
      c.translate(i * w, 0);
      const line = (from, to, half) => {
        c.beginPath();
        for (let x = from; x <= to; x += 3) c.lineTo(x, mid(x) - half(x));
        for (let x = to; x >= from; x -= 3) c.lineTo(x, mid(x) + half(x));
        c.closePath();
      };
      // tail fin
      line(6, 40, (x) => 2 + 15 * ((40 - x) / 34) ** 1.3);
      c.fillStyle = 'rgba(255,255,255,.5)';
      c.fill();
      // side fins
      c.beginPath();
      c.moveTo(84, mid(84)); c.quadraticCurveTo(66, mid(70) - 24, 56, mid(60) - 20); c.quadraticCurveTo(64, mid(64), 84, mid(84));
      c.quadraticCurveTo(66, mid(70) + 24, 56, mid(60) + 20); c.quadraticCurveTo(64, mid(64), 84, mid(84));
      c.fill();
      line(28, 120, (x) => 11.5 * Math.sin(Math.PI * ((x - 28) / 92) ** 0.8) ** 0.7);
      c.fillStyle = stops(c.createLinearGradient(28, 0, 120, 0), [[0, '#8f98a8'], [0.55, '#e4e8f0'], [1, '#ffffff']]);
      c.fill();
      line(40, 112, (x) => 3.2 * Math.sin(Math.PI * ((x - 40) / 72)));
      c.fillStyle = 'rgba(255,255,255,.95)';
      c.fill();
      c.restore();
    }
  });
  return Array.from({ length: n }, (_, i) => new Texture({ source: sheet.source, frame: new Rectangle(i * w, 0, w, h) }));
};

/** Koi from above, tail left, head right. */
export const koi = (patch, base) => paint(640, 200, (c) => {
  const m = 100;
  const fin = (points, a) => {
    c.beginPath(); c.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 4) c.quadraticCurveTo(points[i], points[i + 1], points[i + 2], points[i + 3]);
    c.closePath(); c.fillStyle = a; c.fill();
  };
  for (const s of [-1, 1]) {
    const veil = stops(c.createLinearGradient(0, 0, 200, 0), [[0, 'rgba(255,190,150,.10)'], [0.5, 'rgba(255,160,110,.55)'], [1, patch]]);
    fin([200, m, 110, m + s * 12, 8, m + s * 78, 60, m + s * 26, 70, m + s * 6, 130, m, 200, m], veil);
    const side = stops(c.createRadialGradient(470, m, 10, 470, m, 130), [[0, patch], [0.5, 'rgba(255,190,150,.65)'], [1, 'rgba(255,225,205,.12)']]);
    fin([490, m + s * 30, 440, m + s * 100, 372, m + s * 92, 390, m + s * 50, 440, m + s * 28], side);
    fin([330, m + s * 24, 290, m + s * 64, 250, m + s * 58, 268, m + s * 30, 300, m + s * 18], side);
  }
  const body = new Path2D();
  const half = (x) => 41 * Math.sin(Math.PI * ((x - 130) / 480) ** 1.35) ** 0.62 + 2;
  for (let x = 130; x <= 610; x += 6) body.lineTo(x, m - half(x));
  for (let x = 610; x >= 130; x -= 6) body.lineTo(x, m + half(x));
  c.save();
  c.clip(body);
  c.fillStyle = base; c.fillRect(0, 0, 640, 200);
  c.fillStyle = patch; c.filter = 'blur(3px)';
  for (const [x, y, a, b, r] of [[555, 98, 34, 24, 0], [440, 84, 62, 32, 0.25], [420, 118, 34, 20, -0.3], [300, 112, 52, 26, -0.2], [205, 94, 34, 22, 0.1]]) {
    c.beginPath(); c.ellipse(x, y, a, b, r, 0, 7); c.fill();
  }
  c.filter = 'none';
  c.fillStyle = stops(c.createLinearGradient(0, m - 44, 0, m + 44), [[0, 'rgba(50,5,40,.6)'], [0.28, 'rgba(50,5,40,0)'], [0.5, 'rgba(255,255,255,.35)'], [0.72, 'rgba(50,5,40,0)'], [1, 'rgba(50,5,40,.6)']]);
  c.fillRect(0, 0, 640, 200);
  c.restore();
  c.fillStyle = '#12060c';
  for (const s of [-1, 1]) { c.beginPath(); c.arc(578, m + s * 23, 5.5, 0, 7); c.fill(); }
  c.strokeStyle = 'rgba(255,240,225,.6)'; c.lineWidth = 4;
  c.beginPath(); c.moveTo(400, m); c.quadraticCurveTo(320, m - 7, 250, m); c.stroke();
});

/** One lotus petal: root at the top of the picture, tip at the bottom. */
export const petal = () => paint(256, 512, (c) => {
  const shape = new Path2D('M128 4 C60 40 8 190 14 290 C20 390 88 450 128 508 C168 450 236 390 242 290 C248 190 196 40 128 4Z');
  c.save();
  c.clip(shape);
  c.fillStyle = stops(c.createLinearGradient(0, 0, 0, 512), [[0, '#ffe9a8'], [0.16, '#ffd0c4'], [0.42, '#ffa3cf'], [0.72, '#f2559f'], [1, '#d81b78']]);
  c.fillRect(0, 0, 256, 512);
  c.fillStyle = stops(c.createLinearGradient(0, 0, 256, 0), [[0, 'rgba(120,10,100,.55)'], [0.3, 'rgba(120,10,100,0)'], [0.5, 'rgba(255,245,250,.38)'], [0.7, 'rgba(120,10,100,0)'], [1, 'rgba(120,10,100,.55)']]);
  c.fillRect(0, 0, 256, 512);
  c.lineWidth = 1.6;
  for (let i = -8; i <= 8; i++) {
    c.strokeStyle = `rgba(190,20,110,${0.34 - Math.abs(i) * 0.02})`;
    c.beginPath(); c.moveTo(128, 6); c.bezierCurveTo(128 + i * 18, 170, 128 + i * 19, 340, 128 + i * 2, 506); c.stroke();
  }
  c.strokeStyle = 'rgba(255,225,240,.95)'; c.lineWidth = 7; c.stroke(shape);
  c.restore();
});

export const pad = () => paint(256, 256, (c) => {
  c.translate(128, 128);
  c.beginPath(); c.moveTo(18, 0); c.arc(0, 0, 122, 0.2, Math.PI * 2 - 0.2); c.closePath();
  c.save(); c.clip();
  c.fillStyle = stops(c.createRadialGradient(0, 0, 0, 0, 0, 122), [[0, '#2aa38c'], [0.55, '#0c5a5c'], [0.9, '#08384a'], [1, '#0f6f78']]);
  c.fillRect(-128, -128, 256, 256);
  c.strokeStyle = 'rgba(120,255,220,.5)'; c.lineWidth = 2;
  for (let i = 1; i < 18; i++) { const a = (i / 18) * Math.PI * 2; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * 122, Math.sin(a) * 122); c.stroke(); }
  c.restore();
  c.strokeStyle = 'rgba(130,255,235,.95)'; c.lineWidth = 4; c.stroke();
});

/** Soft glowing fibre for the ferns. */
export const fibre = () => paint(256, 32, (c) => {
  for (let x = 0; x < 256; x++) {
    const half = 3 + 9 * (1 - x / 256);
    c.fillStyle = stops(c.createLinearGradient(0, 16 - half - 4, 0, 16 + half + 4), [[0, 'rgba(255,255,255,0)'], [0.3, 'rgba(190,190,190,.75)'], [0.5, '#fff'], [0.7, 'rgba(190,190,190,.75)'], [1, 'rgba(255,255,255,0)']]);
    c.globalAlpha = Math.min(1, x / 24);
    c.fillRect(x, 0, 1, 32);
  }
});

/** Wall of the splash crown: thin at the foot, bright at the rim (top). */
export const crown = () => paint(1024, 128, (c) => {
  c.fillStyle = stops(c.createLinearGradient(0, 0, 0, 128), [[0, 'rgba(170,245,255,.9)'], [0.03, 'rgba(120,235,250,.62)'], [0.09, 'rgba(45,165,205,.30)'], [0.4, 'rgba(24,110,170,.20)'], [0.8, 'rgba(24,100,160,.16)'], [1, 'rgba(30,120,170,0)']]);
  c.fillRect(0, 0, 1024, 128);
  for (let i = 0; i < 64; i++) {
    const x = i * 16 + 6 * Math.sin(i * 2.4);
    c.fillStyle = stops(c.createLinearGradient(0, 0, 0, 128), [[0, 'rgba(160,240,255,.20)'], [1, 'rgba(255,255,255,0)']]);
    c.fillRect(x, 0, 2 + 2 * Math.sin(i * 5.1) ** 2, 128);
  }
});
