#!/usr/bin/env node
/**
 * Rough sketches over a finished picture; Wan paints them afterwards (still.mjs). So place, light and ring stay the same in every shot.
 *   node tools/wan/sketch.mjs <sketch> <base.png> <out.png>
 */
import sharp from 'sharp';

const [X, Y] = [340, 745];
const wall = `<rect x="110" y="500" width="406" height="455" fill="#018fb4"/>`;
/** A thick rubber ring; the hole is dark, the room behind it has no light. */
const ring = (outer, inner, x = X, y = Y) =>
  `<ellipse cx="${x + 8}" cy="${y + 14}" rx="${outer + 6}" ry="${outer + 6}" fill="#046a86" opacity=".6"/>
   <circle cx="${x}" cy="${y}" r="${outer}" fill="url(#rubber)"/>
   <circle cx="${x}" cy="${y}" r="${(outer + inner) / 2 - 6}" fill="none" stroke="#ff9dbc" stroke-width="16" opacity=".55"/>
   <circle cx="${x}" cy="${y}" r="${inner}" fill="#3a1420"/>`;
const defs = `<defs>
  <radialGradient id="rubber" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="#ff8fb0"/><stop offset="1" stop-color="#e0446f"/></radialGradient>
  <radialGradient id="fur" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="#e99a3a"/><stop offset=".6" stop-color="#cc7420"/><stop offset="1" stop-color="#8a4510"/></radialGradient>
  <filter id="soft"><feTurbulence baseFrequency=".09 .03" numOctaves="3" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="26"/></filter></defs>`;
const SKETCH = {
  // Her behind fills the ring and bulges over it, hind legs on the floor, tail up.
  behind: `${wall}${ring(196, 150)}<g filter="url(#soft)">
    <path d="M225 870 q-22 110 -8 190 h84 q8 -90 10 -170z" fill="#c06c1e"/><path d="M385 890 q0 100 -4 170 h84 q14 -90 -2 -190z" fill="#b8651a"/>
    <ellipse cx="258" cy="1072" rx="54" ry="26" fill="#fdf8f0"/><ellipse cx="426" cy="1072" rx="54" ry="26" fill="#fdf8f0"/>
    <ellipse cx="${X}" cy="${Y + 38}" rx="176" ry="172" fill="url(#fur)"/>
    <path d="M200 700 q60 60 40 150 M480 700 q-60 60 -40 150 M260 640 q40 50 34 100 M420 640 q-40 50 -34 100" stroke="#9a4f12" stroke-width="20" fill="none" opacity=".6"/>
    <path d="M${X} 690 q-14 -120 44 -190 q34 -44 10 -100" stroke="#c87424" stroke-width="54" stroke-linecap="round" fill="none"/>
    <path d="M394 420 q4 -10 0 -22" stroke="#fdf8f0" stroke-width="50" stroke-linecap="round" fill="none"/></g>`,
  // Only the nose fits through the smallest hole.
  nose: `${wall}${ring(186, 50)}<g filter="url(#soft)"><ellipse cx="${X - 21}" cy="${Y + 12}" rx="34" ry="30" fill="#fdf8f0"/><ellipse cx="${X + 21}" cy="${Y + 12}" rx="34" ry="30" fill="#fdf8f0"/></g>
    <path d="M${X - 17} ${Y - 16} h34 q-4 20 -17 22 q-13 -2 -17 -22z" fill="#d9786a"/><path d="M${X} ${Y + 6} v16" stroke="#7a4a40" stroke-width="4"/>
    ${[-1, 1].map((s) => [-14, 2, 18].map((d) => `<path d="M${X + 34 * s} ${Y + 14} q${60 * s} ${d - 6} ${125 * s} ${d * 2}" stroke="#fff" stroke-width="2.5" fill="none"/>`).join('')).join('')}`,
  empty: `${wall}${ring(196, 150)}`,
  // The clean ring next to the open door.
  door: `<rect x="0" y="560" width="238" height="390" fill="#018fb4"/>${ring(140, 34, 70, 750)}`,
};
const [name, base, out] = process.argv.slice(2);
if (!SKETCH[name] || !out)
  throw new Error(`usage: sketch.mjs ${Object.keys(SKETCH).join('|')} <base.png> <out.png>`);
await sharp(base)
  .composite([
    {
      input: Buffer.from(
        `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="1280">${defs}${SKETCH[name]}</svg>`,
      ),
    },
  ])
  .png()
  .toFile(out);
