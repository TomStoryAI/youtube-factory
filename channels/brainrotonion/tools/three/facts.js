// "Did you know?" cards: made-up facts that pop up in the lower part of the picture.
import * as THREE from 'three';

const { min, max, sin, exp, cos, PI } = Math;
const W = 1080;
const H = 400;

function draw([, , head, text, source]) {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const pen = canvas.getContext('2d');
  const font = (size) => `900 ${size}px "Arial Black", Impact, sans-serif`;
  const box = (x, y, w, h, r, color) => {
    pen.fillStyle = color;
    pen.beginPath();
    pen.roundRect(x, y, w, h, r);
    pen.fill();
  };
  box(26, 74, W - 40, H - 88, 44, 'rgba(0,0,0,.35)');
  box(16, 60, W - 40, H - 88, 44, '#ffffff');
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.font = font(50);
  const wide = pen.measureText(head).width + 80;
  pen.save();
  pen.translate(W / 2, 58);
  pen.rotate(-0.025);
  box(-wide / 2, -46, wide, 92, 26, '#111111');
  pen.fillStyle = '#ffe600';
  pen.fillText(head, 0, 4);
  pen.restore();
  const lines = text.split('|');
  // The longest line decides how big all letters are.
  pen.font = font(100);
  const size = min(92, (100 * (W - 120)) / max(...lines.map((l) => pen.measureText(l).width)));
  pen.font = font(size);
  pen.fillStyle = '#111111';
  for (const [i, l] of lines.entries()) pen.fillText(l, W / 2 - 4, 158 + i * size * 1.1);
  pen.font = '700 38px Arial, sans-serif';
  pen.fillStyle = '#666666';
  pen.fillText(source, W / 2 - 4, H - 52);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}

/** list: [from beat, to beat, 'HEAD', 'LINE ONE|LINE TWO', 'Source: ...']. */
export function facts(camera, list, { y = -0.285, wide = 0.4 } = {}) {
  if (typeof document === 'undefined') return () => {};
  const cards = list.map((fact) => {
    const card = new THREE.Mesh(
      new THREE.PlaneGeometry(wide, (wide * H) / W),
      new THREE.MeshBasicMaterial({
        map: draw(fact),
        transparent: true,
        depthTest: false,
        depthWrite: false,
        fog: false,
      }),
    );
    card.renderOrder = 990;
    camera.add(card);
    return { card, from: fact[0], to: fact[1] };
  });
  return (b) => {
    const high = 2 * Math.tan((camera.fov * PI) / 360);
    for (const { card, from, to } of cards) {
      card.visible = b >= from && b < to;
      if (!card.visible) continue;
      const x = b - from;
      const pop = 1 - exp(-x * 6) * cos(x * 11);
      const gone = min(1, (to - b) / 0.25);
      card.position.set(-0.012 * high, (y - 0.1 * (1 - gone)) * high, -1);
      card.rotation.z = 0.018 * sin(b * PI * 0.5) - 0.12 * exp(-x * 5);
      card.scale.setScalar(high * max(0.01, pop) * (0.6 + 0.4 * gone));
      card.material.opacity = min(1, x * 6) * gone;
    }
  };
}
