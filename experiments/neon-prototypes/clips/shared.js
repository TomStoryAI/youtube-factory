// What all prototypes share: the timing of episode 005, captions, headlines, sky, motion blur.
import captions from '../../../channels/deepbuildlab/episodes/005-i-made-opus-deepseek-s-boss/work/captions.json';

export const W = 1080, H = 1920, END = 18.6;
/** Starts of the shots, from the episode's own voice timing. */
export const CUT = { order: 2.447, report: 5.967, checks: 9.62, opusPass: 11.434, deepPass: 13.22, price: 14.561, eighty: 15.407, eleven: 17.367 };
export const OPUS = '#ff5fa8', DEEP = '#2ff3e0', GOLD = '#ffd36b', INK = '#050716', FOAM = '#f1f5ff';

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mix = (a, b, s) => a + (b - a) * s;
export const smooth = (a, b, x) => { const s = clamp((x - a) / (b - a)); return s * s * s * (s * (s * 6 - 15) + 10); };
export const outExpo = (a, b, x) => { const s = clamp((x - a) / (b - a)); return 1 - (1 - s) ** 5; };
export const backOut = (a, b, x, k = 1.2) => { const s = clamp((x - a) / (b - a)) - 1; return 1 + (k + 1) * s ** 3 + k * s * s; };
/** Glides through [time, value, ...] keys, rests softly on each one. */
export const keys = (...k) => (t) => {
  let v = k[0][1];
  for (let i = 1; i < k.length; i++) v = mix(v, k[i][1], smooth(k[i - 1][0], k[i][0], t));
  return v;
};
export function seeded(a) {
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

export const DISPLAY = '"Bricolage Grotesque"', MONO = '"JetBrains Mono"';
export async function fonts() {
  await Promise.all([document.fonts.load(`800 60px ${DISPLAY}`, 'Aa81$'), document.fonts.load(`700 40px ${MONO}`, 'Aa81$')]);
  if (!document.fonts.check(`800 60px ${DISPLAY}`) || document.fonts.size === 0) throw new Error('fonts missing');
}

export const HEADLINES = [
  { from: -1, to: 1.98, lines: ['I made Opus', "DeepSeek's boss"], color: GOLD },
  { from: 2.45, to: 5.5, lines: ['Opus sends', 'the job'], color: OPUS, source: 'My test, 3 jobs, Dec 24, 2026' },
  { from: 5.97, to: 9.15, lines: ['DeepSeek', 'reports back'], color: DEEP, source: 'My test, 3 jobs, Dec 24, 2026' },
  { from: 9.62, to: 14.08, lines: ['51 hidden checks', 'Both: all passed'], color: GOLD, second: 13.3, source: 'My test, 3 jobs, Dec 24, 2026' },
  { from: 14.56, to: 99, lines: ['Same score,', '7 times the price'], color: OPUS, second: 15.4, source: 'At API list prices' },
];
/** Two lines that rise out of nothing and leave upwards. */
export function drawHeadlines(c, t) {
  c.save();
  c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  for (const h of HEADLINES) {
    if (t < h.from - 0.05 || t > h.to + 0.5) continue;
    if (h.source) {
      c.globalAlpha = 0.75 * smooth(h.from + 0.2, h.from + 0.8, t) * (1 - smooth(h.to, h.to + 0.35, t));
      c.font = `700 30px ${MONO}`; c.fillStyle = FOAM; c.fillText(h.source, 72, 180);
    }
    h.lines.forEach((line, i) => {
      const start = i && h.second ? h.second : h.from + i * 0.11;
      const come = outExpo(start, start + 0.75, t), go = smooth(h.to + i * 0.05, h.to + 0.4 + i * 0.05, t);
      if (come <= 0 || go >= 1) return;
      c.font = `800 120px ${DISPLAY}`;
      const size = Math.min(120, (120 * 880) / c.measureText(line).width);
      const y = 312 + i * 128;
      c.save();
      c.beginPath(); c.rect(0, y - 112, W, 146); c.clip();
      c.globalAlpha = Math.min(1, come * 1.6) * (1 - go);
      c.font = `800 ${size}px ${DISPLAY}`;
      c.fillStyle = i ? h.color : FOAM;
      if (i) { c.shadowColor = h.color; c.shadowBlur = 34; }
      c.fillText(line, 72, y + (1 - come) * 130 - go * 130);
      c.restore();
    });
  }
  c.restore();
}

export const pages = captions.pages ?? captions;
export function drawCaptions(c, t) {
  const ms = t * 1000;
  const page = pages.find((p) => ms >= p.startMs && ms < p.endMs);
  if (!page || t < 0.02 || page.startMs > 18200) return;
  const enter = outExpo(page.startMs / 1000, page.startMs / 1000 + 0.22, t);
  c.save();
  c.font = `800 60px ${DISPLAY}`; c.textBaseline = 'middle'; c.textAlign = 'left';
  const words = page.tokens.map((w) => ({ ...w, text: w.text.trim().toUpperCase() }));
  const gap = 17, wide = words.map((w) => c.measureText(w.text).width);
  const all = wide.reduce((a, b) => a + b, 0) + gap * (words.length - 1);
  const s = Math.min(1, 860 / all) * (0.95 + 0.05 * enter);
  c.translate(520, 1640 + (1 - enter) * 16); c.scale(s, s); c.globalAlpha = enter;
  c.fillStyle = 'rgba(5,7,22,.82)';
  c.beginPath(); c.roundRect(-all / 2 - 30, -50, all + 60, 100, 30); c.fill();
  let x = -all / 2;
  words.forEach((w, i) => {
    const on = ms >= w.startMs && (i === words.length - 1 || ms < words[i + 1].startMs);
    c.fillStyle = on ? GOLD : FOAM;
    c.fillText(w.text, x, 3); x += wide[i] + gap;
  });
  c.restore();
}

/** Averages several moments of one picture like an open camera shutter, then lays the text on top. */
export function shutter(source, render, over, samples = 4) {
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  document.body.append(canvas);
  const c = canvas.getContext('2d');
  return {
    canvas,
    draw(t) {
      for (let k = 0; k < samples; k++) {
        render(clamp(t + ((k + 0.5) / samples - 0.5) * (0.55 / 60), 0, END));
        c.globalAlpha = 1 / (k + 1);
        c.drawImage(source, 0, 0, W, H);
      }
      c.globalAlpha = 1;
      over?.(c, t);
      drawHeadlines(c, t);
      drawCaptions(c, t);
    },
  };
}

/** Night sky with an aurora; `uv` runs 0 to 1, y up. */
export const SKY = `
float h21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ return .55*vn(p) + .28*vn(p*2.03+7.1) + .17*vn(p*4.1+3.7); }
vec3 sky(vec2 uv, float t){
  vec3 c = mix(vec3(.012,.030,.105), vec3(.010,.006,.038), smoothstep(.15,1.,uv.y));
  for (int i = 0; i < 3; i++) {
    float k = float(i);
    float x = uv.x*1.5 + k*1.7 + .35*sin(uv.y*3. + t*.22 + k*2.);
    float band = pow(clamp(fbm(vec2(x*1.6, uv.y*.7 - t*.05 + k*9.)), 0., 1.), 3.5);
    float rays = .7 + .3*vn(vec2(x*16. + t*.3, uv.y*1.2 + k));
    c += band*rays*(k < .5 ? vec3(.05,.55,.70) : k < 1.5 ? vec3(.45,.08,.75) : vec3(.70,.08,.42))*.62*smoothstep(.1,.5,uv.y);
  }
  vec2 g = uv*vec2(54.,96.); vec2 id = floor(g); float s = h21(id);
  vec2 o = vec2(h21(id+3.1), h21(id+8.7))*.6 + .2;
  c += step(.93, s)*smoothstep(.10,.0,length(fract(g)-o))*(.45+.4*sin(t*1.5 + s*300.))*smoothstep(.3,.6,uv.y);
  return c;
}`;
