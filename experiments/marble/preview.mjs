// Silent preview: build/preview/more-preview-2.mp4. Every "more" is typed and sent; the picture changes on send.
//   node preview.mjs   (run in experiments/marble, after the four films are rendered)
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import sharp from 'sharp';

const OUT = 'build/preview';
mkdirSync(OUT, { recursive: true });
const TYPING = 78;
/** Pictures of each part: clip, first picture, how many. Picture 359 of a clip repeats picture 0 and is never used. */
const PARTS = [
  { clip: '001', from: 132, count: 176 },
  { clip: '002', from: 60, count: 240 },
  { clip: '003', from: 90, count: 240 },
  { clip: '004', from: 0, count: 359 },
  { clip: '004', from: 0, count: 231 },
];
const FADE = 21;

const label = (text, y = 1190) => {
  const w = text.length * 31 + 80;
  return `<rect x="${540 - w / 2}" y="${y}" width="${w}" height="92" rx="24" fill="#16203a"/>
  <text x="540" y="${y + 64}" text-anchor="middle" font-family="Segoe UI Black" font-weight="900" font-size="54" fill="#fff">${text}</text>`;
};
const bubble = (text) => `<rect x="120" y="1306" width="840" height="128" rx="56" fill="#2f7bff"/>
  <text x="540" y="1390" text-anchor="middle" font-family="Segoe UI" font-weight="600" font-size="60" fill="#fff">${text}</text>`;
const input = (text, sent) => `<rect x="120" y="1306" width="840" height="128" rx="64" fill="#fff" stroke="#c9d1e0" stroke-width="4"/>
  <text x="180" y="1391" font-family="Segoe UI" font-weight="600" font-size="64" fill="#16203a">${text}<tspan fill="#2f7bff">${sent ? '' : '|'}</tspan></text>
  <circle cx="894" cy="1370" r="${sent ? 54 : 46}" fill="${sent ? '#1552c9' : text ? '#2f7bff' : '#b8c2d6'}"/>
  <path d="M894 1392V1350M874 1369L894 1348L914 1369" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>`;

let at = 0;
const starts = PARTS.map(({ count }) => (at += count) - count);
const total = at;
/** [svg, first picture, last picture] */
const shown = [];
const typed = (text, end) => {
  const first = end - TYPING;
  const steps = [['', 0], ['m', 26], ['mo', 34], ['mor', 41], ['more', 49], ['more', 68]];
  steps.forEach(([word, on], i) => {
    const last = i + 1 < steps.length ? first + steps[i + 1][1] - 1 : end - 1;
    shown.push([label(text) + input(word, i === 5), first + on, last]);
  });
};
shown.push([label('We asked an AI:') + bubble('one marble on one ramp'), 0, starts[1] - TYPING - 1]);
typed('Then we only answered:', starts[1]);
typed('And again:', starts[2]);
typed('One last time:', starts[3]);
shown.push([label('It put the same world', 1230) + label('inside the marble.', 1330), starts[3] + 235, starts[4] - 1]);
shown.push([label('So we started again.', 1280), starts[4] + 12, starts[4] + 140]);

await Promise.all(shown.map(([svg], i) =>
  sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920">${svg}</svg>`)).png().toFile(`${OUT}/text-${i}.png`)));

const clip = (id, from) => ['-framerate', '60', '-start_number', String(from), '-i', `build/public/clips/${id}/f_%04d.jpg`];
const steady = 'settb=1/60,setpts=N,fps=60,format=yuv420p';
const inputs = [...PARTS, { clip: PARTS[0].clip, from: PARTS[0].from - FADE, count: FADE }];
const graph = inputs.map(({ count }, i) => `[${i}]trim=end_frame=${count},${steady}[p${i}]`);
graph.push(`[p4][p5]xfade=transition=fade:duration=${FADE / 60}:offset=${(PARTS[4].count - FADE) / 60}[p6]`);
graph.push('[p0][p1][p2][p3][p6]concat=n=5:v=1[t0]');
shown.forEach(([, from, to], i) => {
  graph.push(`[t${i}][${inputs.length + i}]overlay=enable='between(n,${from},${to})'[t${i + 1}]`);
});
execFileSync('ffmpeg', ['-v', 'error', '-y',
  ...inputs.flatMap((p) => clip(p.clip, p.from)),
  ...shown.flatMap((_, i) => ['-i', `${OUT}/text-${i}.png`]),
  '-filter_complex', graph.join(';'), '-map', `[t${shown.length}]`, '-frames:v', String(total), '-r', '60',
  '-c:v', 'libx264', '-preset', 'fast', '-crf', '18', `${OUT}/more-preview-2.mp4`], { stdio: 'inherit' });
console.log(`${total} pictures, ${(total / 60).toFixed(1)} s, parts start at ${starts.join(', ')}`);
