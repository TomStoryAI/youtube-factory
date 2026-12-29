// Raw WebGL2: one ray marched scene pass, a second one that refines only its edges, a small bloom chain, one grading pass.
import { scene } from './scene.js';

const hash = (n) => { const x = Math.sin(n * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };
const turn = (a) => [Math.cos(a), Math.sin(a)];
const VERT = `#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}`;
const HEAD = `#version 300 es
precision highp float; out vec4 o; uniform sampler2D a,b; uniform vec2 uRes; uniform float k;
`;
const DOWN = `${HEAD}void main(){vec2 u=gl_FragCoord.xy/uRes,e=.5/uRes;
 vec3 c=texture(a,u).rgb*4.;
 c+=texture(a,u+e).rgb+texture(a,u-e).rgb+texture(a,u+vec2(e.x,-e.y)).rgb+texture(a,u-vec2(e.x,-e.y)).rgb;
 c/=8.; if(k>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(.5,2.4,l);} o=vec4(c,1);}`;
const UP = `${HEAD}void main(){vec2 u=gl_FragCoord.xy/uRes,e=k/vec2(textureSize(a,0));
 vec3 c=vec3(0);
 c+=texture(a,u+vec2(-2,0)*e).rgb+texture(a,u+vec2(2,0)*e).rgb+texture(a,u+vec2(0,2)*e).rgb+texture(a,u+vec2(0,-2)*e).rgb;
 c+=2.*(texture(a,u+vec2(1,1)*e).rgb+texture(a,u+vec2(-1,1)*e).rgb+texture(a,u+vec2(1,-1)*e).rgb+texture(a,u+vec2(-1,-1)*e).rgb);
 o=vec4(c/12.+texture(b,u).rgb,1);}`;
const GRADE = `${HEAD}
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 aces(vec3 x){return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec2 u=gl_FragCoord.xy/uRes,c=u-.5; vec2 s=c*dot(c,c)*.010;
 vec3 x=vec3(texture(a,u-s).r,texture(a,u).g,texture(a,u+s).b)+texture(b,u).rgb*.13;
 x*=1.-.75*dot(c,c); x=pow(aces(x*1.12),vec3(1./2.2));
 x=mix(x,x*x*(3.-2.*x),.25);
 o=vec4(x+(h(gl_FragCoord.xy)-.5)/200.,1);}`;

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const ease = (a, b, t) => { const x = clamp01((t - a) / (b - a)); return x * x * x * (x * (x * 6 - 15) + 10); };
const mix = (a, b, x) => a + (b - a) * x;
const TOP = 2.35;

function coreY(t) {
  if (t < 1.35) return TOP - TOP * t * t;
  const s = 10 - t;
  const up = mix(-0.45, 1.62, ease(1.2, 3.3, t)) + 0.05 * Math.sin((t - 3) * 1.6) * ease(3, 4.5, t);
  return mix(up, TOP - (TOP * s * s) / (1 + 1.7 * s * s), ease(6.9, 9.1, t));
}

function spores(t, grow) {
  const place = [], glow = [];
  for (let f = 0; f < 26; f++) {
    const s = hash(f + 60), an = f * 2.4 + t * (0.1 + 0.16 * s), r = 0.9 + 2.3 * hash(f + 80);
    const life = (hash(f + 20) + t * (0.1 + 0.07 * s)) % 1;
    place.push(Math.cos(an) * r + 0.12 * Math.sin(t * 1.1 + f), life * (2.6 + 1.4 * s), Math.sin(an) * r,
      (0.011 + 0.012 * s) * (hash(f + 5) > 0.62 ? -1 : 1));
    glow.push(grow * Math.sin(life * Math.PI), 0);
  }
  return { 'uSpore[0]': place, 'uGlow[0]': glow };
}

function timeline(t) {
  const ph = (t / 10) * Math.PI * 2;
  const y = coreY(t);
  const inWorld = ease(3.0, 5.0, t) * (1 - ease(6.9, 8.5, t));
  const R = t < 1.35 ? 0.37 * (1 - ease(1.06, 1.3, t))
    : mix(mix(0.24 * ease(1.36, 1.9, t), 1.02, ease(2.3, 4.6, t)), 0.37, ease(7.0, 8.8, t));
  const v = (coreY(t + 1e-3) - coreY(t - 1e-3)) / 2e-3;
  const free = t < 1.3 ? 1 : ease(8.5, 9.2, t);
  const age = Math.max(0, t - 1.02);
  const ringOn = ease(1.0, 1.25, t) * (1 - ease(3.6, 6.2, t));
  const s = 8.75 - t;
  const backOn = ease(7.0, 8.2, t) * (1 - ease(8.7, 9.9, t));
  const low = ease(1.7, 4.6, t) * (1 - ease(7.4, 9.8, t)); // camera sinks for the world
  const an = 0.30 * Math.sin(ph) + 0.12 * Math.sin(ph * 2);
  const dist = mix(6.1, 7.3, low);
  const grow = (d) => ease(2.3 + d, 4.3 + d, t) * (1 - ease(7.6 - d, 8.7 - d, t));
  const orbit = ease(3.9, 5.5, t) * (1 - ease(6.7, 8.0, t));
  return {
    uT: [t], uPh: [ph],
    uCam: [Math.sin(an) * dist, mix(2.95, 1.75, low), Math.cos(an) * dist],
    uAt: [0, mix(1.15, 1.22, low), 0], uZoom: [mix(3.2, 3.55, low)],
    uCore: [y, R, inWorld, (t < 1.35 ? 1 - ease(1.0, 1.25, t) : ease(1.5, 2.3, t)) * mix(1, 0.75, inWorld)],
    uTail: [Math.max(0, -v) * 0.13 * free, Math.max(0, v) * 0.16 * free],
    uCrown: [0.34 + 0.75 * (1 - Math.exp(-2.4 * age)), 0.95 * Math.sin(Math.PI * clamp01(age / 1.05) ** 0.7),
      0.05 * ease(0, 0.12, age) * (1 - ease(0.65, 1.15, age)), age],
    uJet: [y, 0.12 * ease(1.45, 1.9, t) - 0.17 * ease(2.5, 3.5, t), t > 1.4 && t < 3.5 ? 1 : 0],
    uRing: [age * 1.25, (0.11 * ringOn) / (1 + age * 0.7), 0.25 + 0.42 * age, (0.8 * ringOn) / (1 + age * 0.5)],
    uBack: [Math.sqrt(s * s + 0.01) * 1.6, 0.055 * backOn, 0.6, 0.3 * backOn],
    uGrow: [grow(0), grow(0.35), grow(0.7)],
    uOrbit: [1.62 * orbit, 0.075 * ease(3.9, 4.6, t) * (1 - ease(7.4, 8.0, t)), t * 0.8, -t * 0.65],
    uFlash: [1.7 * ease(0.96, 1.12, t) * (1 - ease(1.2, 3.0, t)), 0.45 + 0.75 * age],
    uSpin: turn(t * 0.32), uTurnA: turn(0.55 * Math.sin(t * 0.9 + 0.6)), uTurnB: turn(t * 0.75),
    ...spores(t, grow(0.35)),
  };
}

export async function setup({ width, height }) {
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  document.body.appendChild(canvas);
  const gl = canvas.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false, alpha: false, powerPreference: 'high-performance' });
  if (!gl.getExtension('EXT_color_buffer_float')) throw new Error('no float targets');
  gl.bindVertexArray(gl.createVertexArray());

  const program = (frag) => {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, frag]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const at = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
      const { name } = gl.getActiveUniform(p, i);
      at[name] = gl.getUniformLocation(p, name);
    }
    return { p, at };
  };
  const target = (w, h) => {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, w, h);
    for (const f of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, f, gl.LINEAR);
    for (const f of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, f, gl.CLAMP_TO_EDGE);
    const fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return { tex, fb, w, h };
  };
  const [world, down, up, grade] = [scene, DOWN, UP, GRADE].map(program);
  const [first, black] = [target(width, height), target(1, 1)];
  const full = target(width, height);
  const levels = [1, 2, 3, 4, 5, 6].map((i) => target(width >> i, height >> i));
  const ups = levels.slice(0, -1).map((l) => target(l.w, l.h));

  const pass = ({ p, at }, to, values, textures = []) => {
    gl.useProgram(p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, to.fb);
    gl.viewport(0, 0, to.w, to.h);
    gl.uniform2f(at.uRes, to.w, to.h);
    for (const [name, v] of Object.entries(values)) if (at[name]) gl[`uniform${name === 'uSpore[0]' ? 4 : name === 'uGlow[0]' ? 2 : v.length}fv`](at[name], v);
    textures.forEach((x, i) => {
      gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x.tex);
      gl.uniform1i(at['ab'[i]], i);
    });
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  return {
    canvas,
    draw(t) {
      const values = timeline(((t % 10) + 10) % 10);
      pass(world, first, { ...values, uPass: [0] }, [black]); gl.flush();
      pass(world, full, { ...values, uPass: [1] }, [first]); gl.flush();
      levels.forEach((l, i) => pass(down, l, { k: [i ? 0 : 1] }, [i ? levels[i - 1] : full]));
      let from = levels.at(-1);
      for (let i = ups.length - 1; i >= 0; i--) { pass(up, ups[i], { k: [0.7] }, [from, levels[i]]); from = ups[i]; }
      pass(grade, { fb: null, w: width, h: height }, {}, [full, from]);
    },
  };
}
