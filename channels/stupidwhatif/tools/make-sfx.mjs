#!/usr/bin/env node
/**
 * Writes a few cartoon sounds made from numbers (no licence to clear), for
 * jokes the free libraries do not cover.
 *
 * Usage: node tools/make-sfx.mjs <output folder>   (needs ffmpeg)
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';

const RATE = 48000;
const TAU = Math.PI * 2;
const out = process.argv[2];
if (!out) {
  console.error('usage: node tools/make-sfx.mjs <output folder>');
  process.exit(1);
}

let noise = 11;
const random = () => {
  noise = (noise * 16807) % 2147483647;
  return (noise / 2147483647) * 2 - 1;
};
const saw = (phase) => 2 * (phase - Math.floor(phase + 0.5));

/** Two-pole resonance: gives a buzz a nose or a throat. */
function resonator(freq, width) {
  const r = Math.exp((-Math.PI * width) / RATE);
  const a = 2 * r * Math.cos((TAU * freq) / RATE);
  let y1 = 0;
  let y2 = 0;
  return (x) => {
    const y = x * (1 - r) + a * y1 - r * r * y2;
    y2 = y1;
    y1 = y;
    return y;
  };
}

/** `voice(t, dt)` returns one sample at t seconds. */
function sound(seconds, voice) {
  const track = new Float32Array(Math.round(seconds * RATE));
  for (let i = 0; i < track.length; i++) track[i] = voice(i / RATE, 1 / RATE);
  return track;
}

/** Quick attack, hold, quick release inside [from, from + length]. */
const gate = (t, from, length, edge = 0.012) =>
  Math.max(0, Math.min(1, (t - from) / edge, (from + length - t) / edge));

const quack = () => {
  let phase = 0;
  const throat = [resonator(950, 160), resonator(1500, 200), resonator(2600, 300)];
  return sound(0.62, (t, dt) => {
    const at = t < 0.3 ? t : t - 0.32;
    phase += dt * (410 - 480 * Math.max(0, at));
    const buzz = saw(phase) + random() * 0.15;
    const level = gate(t, 0, 0.21) + 0.8 * gate(t, 0.32, 0.26);
    return throat.reduce((sum, tube) => sum + tube(buzz), 0) * level;
  });
};

const fanfare = () => {
  // Start, length, note number: ta-ta-ta-taaa-ta-taaaa.
  const notes = [
    [0, 0.13, 67],
    [0.16, 0.13, 67],
    [0.32, 0.13, 67],
    [0.48, 0.42, 72],
    [0.94, 0.2, 67],
    [1.18, 0.85, 76],
  ];
  let phase = 0;
  const tubes = [resonator(1100, 500), resonator(2300, 700)];
  return sound(2.1, (t, dt) => {
    const note = notes.findLast(([start]) => t >= start);
    const wobble = 1 + 0.012 * Math.sin(TAU * 6.5 * t);
    phase += dt * 440 * 2 ** ((note[2] - 69) / 12) * wobble;
    const reed = Math.tanh(3 * saw(phase)) * (1 + random() * 0.25);
    return (tubes[0](reed) + tubes[1](reed) + reed * 0.05) * gate(t, note[0], note[1], 0.02);
  });
};

const squeak = () => {
  let phase = 0;
  return sound(0.75, (t, dt) => {
    phase += dt * (900 + 700 * Math.sin(TAU * 1.5 * t) + 60 * Math.sin(TAU * 43 * t));
    const level = gate(t, 0, 0.3, 0.05) + 0.7 * gate(t, 0.38, 0.34, 0.05);
    return (Math.sin(TAU * phase) + 0.4 * Math.sin(TAU * 2 * phase)) * level;
  });
};

const creak = () => {
  let phase = 0;
  const wood = [resonator(520, 90), resonator(1180, 120), resonator(2050, 180)];
  return sound(1.5, (t, dt) => {
    const before = phase;
    phase += dt * (38 + 75 * t + 18 * Math.sin(TAU * 1.7 * t) + random() * 14);
    const tick = Math.floor(phase) > Math.floor(before) ? 30 + random() * 10 : 0;
    return wood.reduce((sum, board) => sum + board(tick), 0) * gate(t, 0, 1.5, 0.15);
  });
};

const slam = () => {
  let phase = 0;
  const panel = [resonator(190, 60), resonator(420, 110)];
  return sound(0.9, (t, dt) => {
    phase += dt * (60 + 70 * Math.exp(-t * 30));
    const hit = random() * Math.exp(-t * 55);
    const rattle = t > 0.09 ? random() * 0.25 * Math.exp(-(t - 0.09) * 60) : 0;
    const boom = Math.sin(TAU * phase) * Math.exp(-t * 11);
    return boom + panel.reduce((sum, board) => sum + board(hit) * 6, 0) + hit * 0.4 + rattle;
  });
};

/** Lips of rubber: rough bursts that slow down. Loud above 500 Hz, or phones stay silent. */
const fart = (seconds, pitch) => () => {
  let phase = 0;
  let strength = 1;
  const cheeks = [
    [resonator(330, 160), 1],
    [resonator(760, 260), 2.6],
    [resonator(1500, 420), 3.4],
    [resonator(2700, 800), 3],
  ];
  return sound(seconds, (t, dt) => {
    const p = t / seconds;
    const before = phase;
    phase += dt * pitch * (1.1 - 0.55 * p * p + 0.16 * Math.sin(TAU * 4.3 * t) + random() * 0.25);
    if (Math.floor(phase) > Math.floor(before)) strength = 0.7 + 0.45 * Math.abs(random());
    const inside = phase - Math.floor(phase);
    const burst = Math.exp(-inside * 7) * strength;
    const breath = random() * burst * 0.9 + (inside < 0.08 ? burst : -burst * 0.12);
    return (
      cheeks.reduce((sum, [tube, gain]) => sum + tube(breath) * gain, 0) * gate(t, 0, seconds, 0.02)
    );
  });
};

const stretch = () => {
  let phase = 0;
  const rubber = [resonator(820, 90), resonator(1650, 140)];
  return sound(0.9, (t, dt) => {
    const before = phase;
    phase += dt * (55 + 190 * t * t + random() * 12);
    const tick = Math.floor(phase) > Math.floor(before) ? 22 : 0;
    return rubber.reduce((sum, band) => sum + band(tick), 0) * gate(t, 0, 0.9, 0.08);
  });
};

const ding = () =>
  sound(1.3, (t) =>
    [1318, 2637, 3951].reduce(
      (sum, freq, i) => sum + (Math.sin(TAU * freq * t) * Math.exp(-t * (3 + i * 2))) / (i + 1),
      0,
    ),
  );

const meow = () => {
  let phase = 0;
  const [nose, bright, open] = [resonator(420, 120), resonator(2100, 260), resonator(1000, 220)];
  return sound(0.85, (t, dt) => {
    const p = t / 0.85;
    phase += dt * (430 + 330 * Math.sin(Math.PI * p ** 0.7) + 8 * Math.sin(TAU * 6 * t));
    const cords = saw(phase) + random() * 0.05;
    const m = Math.max(0, 1 - p * 5);
    const e = Math.max(0, 1 - Math.abs(p - 0.35) * 3);
    const o = Math.max(0, 1 - Math.abs(p - 0.7) * 2.6);
    return (nose(cords) * (m + 0.3) + bright(cords) * e + open(cords) * o) * gate(t, 0, 0.85, 0.12);
  });
};

const purr = () => {
  const chest = [resonator(140, 90), resonator(330, 140)];
  return sound(1.8, (t) => {
    const puff = Math.max(0, Math.sin(TAU * 25 * t)) ** 2;
    const breath = 0.6 + 0.4 * Math.sin(TAU * 0.9 * t);
    return (
      chest.reduce((sum, tube) => sum + tube(random() * puff), 0) * breath * gate(t, 0, 1.8, 0.2)
    );
  });
};

const bells = () => {
  const metal = [resonator(4700, 70), resonator(6100, 90), resonator(7600, 120)];
  return sound(1.7, (t) => {
    const hit = Math.exp(-(t % 0.2) * 60) * (Math.floor(t / 0.2) % 2 ? 0.6 : 1);
    return metal.reduce((sum, bell) => sum + bell(random() * hit), 0) * gate(t, 0, 1.6, 0.02);
  });
};

const sneeze = () => {
  let phase = 0;
  const throat = [resonator(700, 150), resonator(1200, 200)];
  const teeth = resonator(3300, 1500);
  return sound(0.95, (t, dt) => {
    phase += dt * (t < 0.42 ? 150 + 170 * t : 260 - 180 * (t - 0.42));
    const ah = gate(t, 0, 0.36, 0.1) * 0.5;
    const choo = t > 0.42 ? Math.exp(-(t - 0.42) * 7) : 0;
    const voice = saw(phase) * (ah + choo * 0.7) + random() * ah * 0.3;
    return throat.reduce((sum, tube) => sum + tube(voice), 0) + teeth(random()) * choo * 1.6;
  });
};

const whoosh = () => {
  const air = [resonator(500, 500), resonator(1400, 900)];
  return sound(0.9, (t) => {
    const swell = Math.sin((Math.PI * t) / 0.9) ** 2;
    return air.reduce((sum, band, i) => sum + band(random()) * (i ? swell : 1), 0) * swell;
  });
};

const typing = () => {
  const key = [resonator(1900, 500), resonator(420, 200)];
  const taps = [0.02, 0.13, 0.2, 0.34, 0.41, 0.52, 0.66, 0.72, 0.85, 1.0];
  return sound(1.15, (t) => {
    const last = taps.findLast((at) => t >= at) ?? 9;
    const hit = t >= last ? Math.exp(-(t - last) * 160) : 0;
    return key.reduce((sum, band) => sum + band(random() * hit), 0);
  });
};

const cues = {
  quack,
  fanfare,
  'sofa-squeak': squeak,
  'door-creak': creak,
  'door-slam': slam,
  fart: fart(1.45, 82),
  'fart-tiny': fart(0.34, 150),
  stretch,
  ding,
  meow,
  purr,
  bells,
  sneeze,
  whoosh,
  typing,
};
mkdirSync(out, { recursive: true });
mkdirSync('build', { recursive: true });
for (const [name, make] of Object.entries(cues)) {
  const track = make();
  const peak = track.reduce((max, value) => Math.max(max, Math.abs(value)), 0);
  const pcm = Int16Array.from(track, (value) => (value / peak) * 23000);
  writeFileSync('build/cue.pcm', Buffer.from(pcm.buffer));
  execFileSync('ffmpeg', [
    ...['-loglevel', 'error', '-y', '-f', 's16le', '-ar', String(RATE), '-ac', '1'],
    ...['-i', 'build/cue.pcm', '-af', 'aecho=0.9:0.5:28:0.18,lowpass=f=9000'],
    ...['-ac', '2', '-b:a', '192k', `${out}/${name}.mp3`],
  ]);
  console.log(`wrote ${out}/${name}.mp3`);
}
rmSync('build/cue.pcm');
