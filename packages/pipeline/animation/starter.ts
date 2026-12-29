import type { EngineId } from './config';

/** First film for the three engine: it moves, follows the shots of the episode and closes its loop. */
export function threeStarter(id: string): string {
  return `// Film ${id}. Everything is a function of the time t in seconds; the engine asks for every picture.
import * as THREE from 'three';

const TAU = Math.PI * 2;
const COLOURS = [0xffb13b, 0x3fa7ff, 0xff5b4d, 0x3ddc97];

export function film(scene, camera, { episode, seconds }) {
  scene.background = new THREE.Color(0x0d1b2a);
  scene.fog = new THREE.Fog(0x0d1b2a, 14, 34);
  scene.add(new THREE.HemisphereLight(0xbfd8ff, 0x10202f, 1.4));
  const sun = new THREE.DirectionalLight(0xfff1d6, 3.2);
  sun.position.set(5, 9, 7);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  for (const side of ['left', 'bottom']) sun.shadow.camera[side] = -9;
  for (const side of ['right', 'top']) sun.shadow.camera[side] = 9;
  scene.add(sun);

  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(40, 64),
    new THREE.MeshStandardMaterial({ color: 0x16324a, roughness: 0.75 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  // One block per shot, placed on a ring. The block of the current shot rises.
  const shots = episode?.shots.filter((s) => !s.loopBack) ?? [{ start: 0, end: seconds }];
  const blocks = shots.map((shot, i) => {
    const block = new THREE.Mesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshStandardMaterial({ color: COLOURS[i % COLOURS.length], roughness: 0.35 }),
    );
    const angle = (i / shots.length) * TAU;
    block.position.set(Math.sin(angle) * 1.6, 0.5, Math.cos(angle) * 1.6);
    block.castShadow = true;
    block.receiveShadow = true;
    scene.add(block);
    return { block, shot, angle };
  });

  return (t) => {
    // Whole turns only, so that the last picture leads into the first one.
    const turn = (t / seconds) * TAU;
    for (const { block, shot, angle } of blocks) {
      const on =
        THREE.MathUtils.smoothstep(t, shot.start, shot.start + 0.5) *
        (1 - THREE.MathUtils.smoothstep(t, shot.end - 0.5, shot.end));
      block.position.y = 0.5 + on * 1.6;
      block.rotation.set(on * 0.4, angle + turn * 3, 0);
    }
    camera.position.set(Math.sin(turn) * 12, 5.5, Math.cos(turn) * 12);
    camera.lookAt(0, 1.2, 0);
  };
}
`;
}

/** First film for the gsap engine: one card per shot flows in, and the last one leads into the first. */
export function gsapStarter(id: string): string {
  return `// Film ${id}. Build one paused timeline, then only move it to the time the engine asks for.
export function film(root, { gsap, episode, seconds }) {
  root.style.cssText += 'background:#0f4f5c;perspective:2000px';
  const shots = episode?.shots.filter((s) => !s.loopBack) ?? [{ id: '01', start: 0, end: seconds }];
  const tl = gsap.timeline({ paused: true });
  shots.forEach((shot, i) => {
    const card = document.createElement('div');
    card.textContent = shot.id;
    card.style.cssText =
      'position:absolute;left:140px;top:760px;width:800px;height:400px;border-radius:40px;background:#effbf6;color:#08313d;font:800 160px/400px sans-serif;text-align:center';
    root.append(card);
    const enter = { x: 0, rotationY: 0, duration: 0.8, ease: 'power3.out' };
    const leave = { x: -1400, rotationY: -60, duration: 0.8, ease: 'power3.in' };
    if (i > 0) tl.fromTo(card, { x: 1400, rotationY: 60 }, enter, shot.start - 0.4);
    if (shots.length > 1) tl.to(card, leave, shot.end - 0.6);
    // The first card comes back at the end, exactly to where the film starts.
    if (i === 0) tl.fromTo(card, { x: 1400, rotationY: 60 }, { ...enter, immediateRender: false }, seconds - 0.8);
    tl.fromTo(card, { y: 0 }, { y: -30, duration: seconds / 6, ease: 'sine.inOut', yoyo: true, repeat: 5 }, 0);
  });
  return (t) => tl.seek(t, false);
}
`;
}

/** First film for the p5 engine: strands of light sway and open once per film, with sparks at their tips. */
export function p5Starter(id: string): string {
  return `// Film ${id}. Everything is a function of the time t in seconds; p.random() is the same on every run.
const TAU = Math.PI * 2;

export function film(p, { episode, seconds }) {
  p.createCanvas(1080, 1920);
  p.colorMode(p.HSB, 360, 100, 100, 1);
  const strands = Array.from({ length: 260 }, () => ({
    lean: p.random(-1, 1),
    long: p.random(0.55, 1),
    hue: p.random(-35, 35),
    beat: p.random(TAU),
    // Whole swings only, so that the last picture leads into the first one.
    swings: p.floor(p.random(1, 4)),
  }));
  const shots = episode?.shots.filter((s) => !s.loopBack) ?? [{ start: 0, end: seconds }];
  // Every shot gets its own colour, and the colour of the last one flows back to the first.
  const hueAt = (t) => {
    const i = Math.max(0, shots.findLastIndex((s) => s.start <= t));
    const mix = p.constrain((t - shots[i].start) / 0.6, 0, 1);
    const hue = (n) => 185 + (((n + shots.length) % shots.length) / shots.length) * 150;
    return p.lerp(hue(i - 1), hue(i), mix * mix * (3 - 2 * mix));
  };

  return (t) => {
    const turn = (t / seconds) * TAU;
    const open = 0.75 - 0.25 * Math.cos(turn);
    const hue = hueAt(t);
    p.blendMode(p.BLEND);
    p.background(232, 70, 9);
    p.blendMode(p.ADD);
    p.noFill();
    for (const s of strands) {
      const sway = Math.sin(turn * s.swings + s.beat) * 60;
      const x = 540 + s.lean * 620 * open + sway;
      const y = 1500 - (1250 - Math.abs(s.lean) * 480) * s.long * open;
      const own = (hue + s.hue + 360) % 360;
      const line = [540 + s.lean * 330, 1960, 540 + s.lean * 90, 1350, 540 + s.lean * 240, y + 260, x, y];
      p.stroke(own, 90, 90, 0.045);
      p.strokeWeight(14);
      p.bezier(...line);
      p.stroke(own, 80, 100, 0.3);
      p.strokeWeight(2.5);
      p.bezier(...line);
      const spark = 0.65 + 0.35 * Math.sin(turn * (s.swings + 2) + s.beat);
      p.noStroke();
      p.fill(own, 70, 100, 0.16);
      p.circle(x, y, 46 * spark);
      p.fill(own, 15, 100, 0.95);
      p.circle(x, y, 11 * spark);
      p.noFill();
    }
  };
}
`;
}

/** First film for the pixi engine: one swarm that changes its shape with every shot. */
export function pixiStarter(id: string): string {
  return `// Film ${id}. Everything is a function of the time t in seconds; no Math.random(), so every run is the same.
const TAU = Math.PI * 2;
const COUNT = 2600;
const COLOURS = [0x5ad7ff, 0xff7ac8, 0xffc05a, 0x9b8cff, 0x6df2b4];
/** Same number for the same i on every run, spread evenly between 0 and 1. */
const spread = (i, step) => (i * step) % 1;

/** Shapes the swarm can take: number of the fish and turn in, place out. */
const SHAPES = [
  (i, turn) => {
    const r = 90 + 400 * Math.sqrt(spread(i, 0.754877));
    const a = spread(i, 0.569841) * TAU + turn;
    return [540 + Math.cos(a) * r, 900 + Math.sin(a) * r];
  },
  (i, turn) => {
    const a = spread(i, 0.618034) * TAU + turn;
    const r = 270 + 70 * Math.sin(a * 5) + 190 * spread(i, 0.754877);
    return [540 + Math.cos(a) * r, 900 + Math.sin(a) * r * 1.35];
  },
  (i, turn) => {
    const up = spread(i, 0.618034);
    const a = up * TAU * 2 + turn + (i % 2) * Math.PI;
    return [540 + Math.cos(a) * (230 + 230 * spread(i, 0.569841)), 200 + up * 1400];
  },
];

export function film(stage, { app, PIXI, episode, seconds }) {
  app.renderer.background.color = 0x07102a;
  const drawing = new PIXI.Graphics().ellipse(0, 0, 17, 6).poly([-13, 0, -27, -8, -27, 8]).fill(0xffffff);
  const texture = app.renderer.generateTexture({ target: drawing, resolution: 2, antialias: true });
  const swarm = new PIXI.ParticleContainer({ dynamicProperties: { position: true, rotation: true } });
  const fish = Array.from({ length: COUNT }, (_, i) => {
    const size = 0.6 + 0.8 * spread(i, 0.438579);
    return new PIXI.Particle({ texture, anchorX: 0.5, anchorY: 0.5, scaleX: size, scaleY: size, alpha: 0.9, tint: COLOURS[i % COLOURS.length] });
  });
  swarm.addParticle(...fish);
  stage.addChild(swarm);

  const shots = episode?.shots.filter((s) => !s.loopBack) ?? SHAPES.map((_, i) => ({ start: (i * seconds) / SHAPES.length }));
  const shapeOf = (n) => SHAPES[((n + shots.length) % shots.length) % SHAPES.length];
  const place = (i, t) => {
    // Whole turns only, so that the last picture leads into the first one.
    const turn = (t / seconds) * TAU * 2;
    const n = Math.max(0, shots.findLastIndex((s) => s.start <= t));
    const mix = Math.min(1, Math.max(0, (t - shots[n].start - spread(i, 0.754877) * 0.4) / 0.9));
    const soft = mix * mix * (3 - 2 * mix);
    const [ax, ay] = shapeOf(n - 1)(i, turn);
    const [bx, by] = shapeOf(n)(i, turn);
    const wave = Math.sin(turn * 3 + i) * 7;
    return [ax + (bx - ax) * soft + wave, ay + (by - ay) * soft + wave];
  };

  return (t) => {
    fish.forEach((one, i) => {
      const [x, y] = place(i, t);
      const [nx, ny] = place(i, t + 0.02);
      one.x = x;
      one.y = y;
      one.rotation = Math.atan2(ny - y, nx - x);
    });
  };
}
`;
}

/** Engines whose first film the animation command writes itself (with --episode). */
export const STARTERS: Partial<Record<EngineId, (id: string) => string>> = {
  three: threeStarter,
  gsap: gsapStarter,
  p5: p5Starter,
  pixi: pixiStarter,
};
