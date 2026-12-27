/** Building blocks for the channel's GSAP films: solid boxes in CSS 3D, headlines, soft landings. */
import { gsap } from 'gsap';
import { CustomEase } from 'gsap/CustomEase';
import { PALETTE as P } from '../../src/render/theme';

export const FONTS =
  'https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@800&family=JetBrains+Mono:wght@700&display=block';
export const W = 1080;
export const H = 1920;
export const DISPLAY = "'Bricolage Grotesque'";
export const MONO = "'JetBrains Mono'";

gsap.registerPlugin(CustomEase);
/** Slow, fast, very long landing. */
export const glide = CustomEase.create('glide', 'M0,0 C0.55,0 0.1,1 1,1');
export const soft = 'sine.inOut';

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => {
  const s = clamp((x - a) / (b - a));
  return s * s * s * (s * (s * 6 - 15) + 10);
};
const outExpo = (a, b, x) => 1 - (1 - clamp((x - a) / (b - a))) ** 5;

export const el = (parent, css, html = '') => {
  const d = document.createElement('div');
  d.style.cssText = `position:absolute;${css}`;
  d.innerHTML = html;
  parent.append(d);
  return d;
};

/** Warm colours get a warm shadow. */
const shade = (color, k) =>
  `color-mix(in srgb, ${color} ${100 - k}%, ${color === P.sun || color === P.orange ? P.rust : P.abyss})`;

/** A rounded slab out of thin layers; its middle lies on the origin of the parent. */
export function slab(
  parent,
  w,
  h,
  d,
  color,
  { front = '', back = '', radius = 38, side = color } = {},
) {
  const g = el(parent, 'left:0;top:0;width:0;height:0;transform-style:preserve-3d');
  const face = (move, paint, html = '') =>
    el(
      g,
      `width:${w}px;height:${h}px;left:${-w / 2}px;top:${-h / 2}px;transform:${move};border-radius:${radius}px;overflow:hidden;background:${paint}`,
      html,
    );
  face(`rotateX(180deg) translateZ(${d / 2}px)`, back ? color : shade(side, 45), back);
  for (let z = -d / 2 + 4; z < d / 2; z += 4) face(`translateZ(${z}px)`, shade(side, 34));
  face(`translateZ(${d / 2}px)`, color, front);
  return g;
}

/** Headline and source as in the channel: capitals, the second line on yellow. */
export function headlines(c, t, list) {
  for (const h of list) {
    if (t < h.from - 0.05 || t > h.to + 0.5) continue;
    if (h.source) {
      c.globalAlpha = smooth(h.from + 0.15, h.from + 0.6, t) * (1 - smooth(h.to, h.to + 0.35, t));
      c.fillStyle = P.coral;
      c.beginPath();
      c.arc(85, 165, 9, 0, 7);
      c.fill();
      c.font = `700 29px ${MONO}`;
      c.fillStyle = P.foam;
      c.textBaseline = 'middle';
      c.fillText(h.source, 108, 167);
      c.globalAlpha = 1;
    }
    const lines = h.lines.map((l) => l.toUpperCase());
    c.font = `800 100px ${DISPLAY}`;
    c.letterSpacing = '-2.5px';
    const size = Math.min(132, 86000 / Math.max(...lines.map((l) => c.measureText(l).width)));
    const high = size * 1.16;
    lines.forEach((line, i) => {
      const start = i && h.second ? h.second : h.from + i * 0.1;
      const come = outExpo(start, start + 0.7, t);
      const go = smooth(h.to + i * 0.05, h.to + 0.4 + i * 0.05, t);
      const y = 226 + i * high;
      if (come <= 0 || go >= 1) return;
      c.save();
      c.beginPath();
      c.rect(0, y, W, high);
      c.clip();
      c.translate(0, (1 - come - go) * high * 1.05);
      c.font = `800 ${size}px ${DISPLAY}`;
      c.letterSpacing = `${-0.025 * size}px`;
      c.textBaseline = 'alphabetic';
      if (i) {
        c.fillStyle = P.sun;
        c.beginPath();
        c.roundRect(70, y, c.measureText(line).width + 36, size * 1.12, 16);
        c.fill();
      }
      c.fillStyle = i ? P.abyss : P.foam;
      c.fillText(line, i ? 88 : 76, y + size * 0.91);
      c.restore();
    });
  }
}

/** Stand-in for the burned-in captions while there is no voice yet. */
export function draftCaption(c, text) {
  c.font = `800 54px ${DISPLAY}`;
  c.letterSpacing = '-0.5px';
  const words = text.toUpperCase();
  const wide = c.measureText(words).width + 56;
  c.fillStyle = P.abyss;
  c.beginPath();
  c.roundRect((W - wide) / 2, 1682, wide, 88, 26);
  c.fill();
  c.fillStyle = P.foam;
  c.textBaseline = 'middle';
  c.fillText(words, (W - wide) / 2 + 28, 1729);
}
