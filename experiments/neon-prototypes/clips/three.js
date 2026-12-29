// Three.js, "One take": a single camera flight. The lens zooms from telephoto (looks 2D) to wide (3D).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { CUT, DEEP, DISPLAY, END, FOAM, GOLD, H, MONO, OPUS, SKY, W, backOut, clamp, keys, mix, outExpo, seeded, shutter, smooth } from './shared.js';

const VIEW = 14; // world units from the top to the bottom of the picture, whatever the lens does
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const wrap = (text, n) => text.split(' ').reduce((l, w) => { if (l.length && (l.at(-1) + ' ' + w).length <= n) l[l.length - 1] += ` ${w}`; else l.push(w); return l; }, []);

export async function setup() {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setSize(W, H); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, W / H, 0.1, 600);
  const time = { value: 0 };

  const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false, uniforms: { uT: time },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 1., 1.); }',
    fragmentShader: `varying vec2 vUv; uniform float uT; ${SKY} void main(){ gl_FragColor = vec4(sky(vUv, uT), 1.); }`,
  }));
  sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);

  const hits = { value: [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()] };
  const water = new Reflector(new THREE.PlaneGeometry(400, 400), {
    textureWidth: 810, textureHeight: 1440, clipBias: 0.002,
    shader: {
      name: 'Water',
      uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, uT: { value: 0 }, uHit: { value: [] } },
      vertexShader: 'uniform mat4 textureMatrix; varying vec4 vP; varying vec3 vW; void main(){ vP = textureMatrix*vec4(position,1.); vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
      fragmentShader: `uniform sampler2D tDiffuse; uniform float uT; uniform vec4 uHit[4]; varying vec4 vP; varying vec3 vW;
        void main(){ vec2 n = .006*vec2(sin(vW.z*2.3+uT*1.3)+.6*sin(vW.x*1.7+vW.z*4.1-uT*1.9), .7*cos(vW.z*3.1-uT*1.5)); float ring = 0.;
          for (int i=0;i<4;i++){ vec4 h = uHit[i]; float a = uT-h.z; if (a>0. && a<4.) { float d = length(vW.xz-h.xy); float w = exp(-pow((d-a*3.2)*1.5,2.))*exp(-a*1.0)*h.w; float s = sin((d-a*3.2)*7.); n += .02*w*s; ring += w*max(s,0.); } }
          vec2 uv = vP.xy/vP.w + n; vec3 c = texture2D(tDiffuse, uv).rgb*.55 + texture2D(tDiffuse, uv+vec2(0.,.006)).rgb*.2;
          float far = smoothstep(70., 12., length(vW.xz));
          gl_FragColor = vec4(c*vec3(.62,.74,1.) + ring*vec3(.08,.45,.55) + vec3(.002,.006,.018), far); }`,
    },
  });
  water.material.transparent = true; water.material.uniforms.uHit = hits;
  water.rotation.x = -Math.PI / 2; scene.add(water);

  /* ---------- terminals: glass slabs with a neon edge ---------- */
  const TW = 6.1, TH = 2.75, TD = 0.42;
  const outline = new THREE.Shape();
  { const x = TW / 2, y = TH / 2, r = 0.34;
    outline.moveTo(-x + r, -y); outline.lineTo(x - r, -y); outline.absarc(x - r, -y + r, r, -Math.PI / 2, 0); outline.lineTo(x, y - r); outline.absarc(x - r, y - r, r, 0, Math.PI / 2);
    outline.lineTo(-x + r, y); outline.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI); outline.lineTo(-x, -y + r); outline.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5); }
  const rim = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(outline.getSpacedPoints(220).slice(0, -1).map((p) => v3(p.x, p.y, 0)), true), 440, 0.032, 8, true);
  const slab = new THREE.ExtrudeGeometry(outline, { depth: TD, bevelEnabled: false, curveSegments: 16 }); slab.translate(0, 0, -TD / 2);
  function terminal(name, color, lines) {
    const group = new THREE.Group(), paper = document.createElement('canvas');
    paper.width = 1220; paper.height = 550;
    const c = paper.getContext('2d'), map = new THREE.CanvasTexture(paper);
    map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; map.generateMipmaps = true;
    const glow = new THREE.Color(color);
    group.add(new THREE.Mesh(slab, new THREE.MeshBasicMaterial({ color: new THREE.Color('#0a1030').lerp(glow, 0.07), transparent: true, opacity: 0.93 })));
    const edge = new THREE.MeshBasicMaterial({ color: glow.clone().multiplyScalar(1.5) });
    for (const z of [TD / 2, -TD / 2]) { const m = new THREE.Mesh(rim, edge); m.position.z = z; group.add(m); }
    const face = new THREE.Mesh(new THREE.PlaneGeometry(TW, TH), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }));
    face.position.z = TD / 2 + 0.012; group.add(face); scene.add(group);
    let last = '';
    const type = (t) => {
      const line = lines.findLast((l) => t >= l.at) ?? lines[0];
      const n = clamp((t - line.at) * 34, 0, line.text.length), blink = Math.sin(t * 7) > -0.2, id = `${line.text}${n.toFixed(1)}${blink}`;
      if (id === last) return; last = id;
      c.clearRect(0, 0, 1220, 550);
      c.fillStyle = color; c.beginPath(); c.arc(74, 82, 17, 0, 7); c.fill();
      c.font = `800 72px ${DISPLAY}`; c.textBaseline = 'middle'; c.fillText(name, 116, 86);
      c.globalAlpha = 0.35; c.fillRect(54, 150, 1112, 3); c.globalAlpha = 1;
      c.font = `700 62px ${MONO}`; c.fillStyle = FOAM;
      let used = 0, x = 54, y = 232;
      wrap(line.text, 26).forEach((part, i) => {
        [...part].forEach((ch, j) => { const a = clamp(n - used - j); if (a > 0) { c.globalAlpha = a; c.fillText(ch, 54 + j * 38, 232 + i * 88); x = 54 + (j + 1) * 38; y = 232 + i * 88; } });
        used += part.length + 1;
      });
      c.globalAlpha = blink ? 1 : 0.15; c.fillStyle = color; c.fillRect(x + 8, y - 30, 26, 58); c.globalAlpha = 1;
      map.needsUpdate = true;
    };
    return { group, type };
  }
  const opus = terminal('Opus 5.6', OPUS, [{ at: -9, text: 'Three build jobs for you.' }, { at: 5.9, text: 'Reviewing...' }]);
  const deep = terminal('DeepSeek', DEEP, [{ at: -9, text: 'Waiting for the boss' }, { at: 5.0, text: 'Reading BRIEF.md' }, { at: 7.3, text: 'All three jobs are built. Unsure about: fractional cents' }]);

  /* ---------- 132 light blocks: buildings, then checks, then cents ---------- */
  const rand = seeded(5), N_O = 81, N_D = 51, N = N_O + N_D;
  const box = new THREE.BoxGeometry(1, 1, 1), lit = new THREE.InstancedBufferAttribute(new Float32Array(N), 1);
  box.setAttribute('aLit', lit);
  const blocks = new THREE.InstancedMesh(box, new THREE.ShaderMaterial({
    vertexShader: `attribute float aLit; varying vec2 vUv; varying vec3 vN, vC; varying float vL; varying vec3 vS;
      void main(){ vUv = uv; vL = aLit; vC = instanceColor; vN = normalize(mat3(instanceMatrix)*normal);
        vec3 s = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
        vS = abs(normal.x) > .5 ? vec3(s.zy, 0.) : abs(normal.y) > .5 ? vec3(s.xz, 0.) : vec3(s.xy, 0.);
        gl_Position = projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.); }`,
    fragmentShader: `varying vec2 vUv; varying vec3 vN, vC, vS; varying float vL;
      void main(){ vec2 d = min(vUv, 1.-vUv)*vS.xy; float e = max(min(d.x, d.y), 0.); float w = min(fwidth(e), .04);
        float line = 1. - smoothstep(.022, .022 + max(w,.012), e); float halo = exp(-e*14.);
        float light = .42 + .38*max(vN.y,0.) + .30*max(vN.z,0.) + .12*max(vN.x,0.);
        vec3 c = vC*(light*mix(.05,.30,vL) + halo*mix(.05,.20,vL) + line*mix(.35,1.25,vL));
        gl_FragColor = vec4(c, 1.); }`,
  }), N);
  blocks.frustumCulled = false; blocks.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(blocks);
  const cO = new THREE.Color(OPUS), cD = new THREE.Color(DEEP);
  for (let i = 0; i < N; i++) blocks.setColorAt(i, i < N_O ? cO : cD);
  const wild = Array.from({ length: N }, () => ({ a: rand(), b: rand(), c: rand(), axis: v3(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize() }));
  const grid = (i, y) => ({ p: v3((i % 17 - 8) * 0.415 - 0.1, y + (1 - Math.floor(i / 17)) * 0.75, 0), s: v3(0.33, 0.62, 0.33) });
  const house = (i) => { // three jobs, 17 blocks each
    const h = Math.floor(i / 17), k = i % 17, top = k === 16;
    return { p: v3((h - 1) * 2.05 + (top ? 0 : (k % 2 - 0.5) * 0.55), 0.28 + (top ? 4 : Math.floor(k / 4)) * 0.55, 1.7 + (top ? 0 : (Math.floor(k / 2) % 2 - 0.5) * 0.55)), s: v3(0.5, 0.5, 0.5) };
  };
  const COIN = 0.072;
  const coin = (i, x) => ({ p: v3(x, 0.06 + i * COIN, 0), s: v3(2.05, COIN * 0.8, 2.05) });
  const dummy = new THREE.Object3D(), q1 = new THREE.Quaternion(), pos = v3(), size = v3();
  /** From a to b on a bow, turning once around itself on the way. */
  const fly = (a, b, s, w, bow) => { pos.lerpVectors(a.p, b.p, s); const k = Math.sin(s * Math.PI); pos.y += bow * k; pos.z += bow * 0.9 * k * (w.c - 0.2); pos.x += (w.a - 0.5) * 1.6 * k; size.lerpVectors(a.s, b.s, s); };
  const nothing = v3(0.0001, 0.0001, 0.0001);
  function setBlocks(t, from) {
    for (let i = 0; i < N; i++) {
      const w = wild[i], isO = i < N_O, k = isO ? i : i - N_O;
      let turn = 0, light = 1;
      if (isO) {
        const cell = grid(Math.min(k, 50), 5.75), col = coin(k, -1.75), start = { p: from.clone().add(v3((w.a - 0.5) * 5.4, (w.b - 0.5) * 2.2, 0)), s: nothing };
        const s = k < 51 ? smooth(9.55 + 0.035 * (k % 17), 10.75 + 0.035 * (k % 17), t) : 0;
        const go = 14.5 + k * 0.0145, c = smooth(go, go + 0.85, t);
        if (k < 51) { fly(start, cell, s, w, 0.9); turn = s * Math.PI * 2; if (c > 0) { fly(cell, col, c, w, 1.7); size.lerpVectors(cell.s, col.s, smooth(0.45, 1, c)); turn = c * Math.PI * 2; } }
        else { fly({ p: v3(-1.75 + (w.a - 0.5) * 4, 6.6 + w.b * 1.2, -4 - w.c * 5), s: v3(0.5, COIN * 0.8, 0.5) }, col, c, w, 0); size.lerpVectors(v3(0.3, 0.06, 0.3), col.s, smooth(0.45, 1, c)); turn = c * Math.PI * 2; if (c <= 0) size.copy(nothing); }
        const pass = 11.45 + 0.085 * (k % 17) + 0.05 * Math.floor(k / 17), on = smooth(pass, pass + 0.25, t);
        light = mix(Math.max(on, c), 0.72, c); pos.z += 0.75 * Math.sin(clamp((t - pass) / 0.7) * Math.PI);
      } else {
        const h = house(k), cell = grid(k, 2.35);
        const lay = 5.75 + (k % 17) * 0.085 + Math.floor(k / 17) * 0.13, up = smooth(lay, lay + 0.75, t);
        fly({ p: v3(h.p.x + (w.a - 0.5) * 2, -1.2, h.p.z + (w.b - 0.5) * 2), s: v3(0.2, 0.2, 0.2) }, h, up, w, 1.8); turn = up * Math.PI;
        const s = smooth(9.6 + 0.028 * (k % 17), 10.9 + 0.028 * (k % 17), t);
        if (s > 0) { fly(h, cell, s, w, 1.7); turn = s * Math.PI * 2; }
        const pass = 13.2 + 0.05 * (k % 17) + 0.04 * Math.floor(k / 17), on = smooth(pass, pass + 0.22, t);
        light = Math.max(up * (1 - s), on); pos.z += 0.75 * Math.sin(clamp((t - pass) / 0.65) * Math.PI);
        const go = 16.35 + k * 0.05, c = k < 11 ? smooth(go, go + 0.8, t) : 0;
        if (c > 0) { const e = coin(k, 1.75); fly(cell, e, c, w, 1.2); size.lerpVectors(cell.s, e.s, smooth(0.45, 1, c)); turn = c * Math.PI * 2; }
        if (k >= 11) { const off = smooth(14.5 + 0.02 * (k % 17), 15.7 + 0.02 * (k % 17), t); pos.y -= off * off * 7; turn += off * 4; size.multiplyScalar(1 - 0.9 * off); }
      }
      q1.setFromAxisAngle(w.axis, turn >= Math.PI * 1.9999 ? 0 : turn);
      if (!isO && t < 9.6 && turn > Math.PI * 0.9999) q1.identity();
      if (!isO && t < 9.6 && turn < Math.PI) q1.setFromAxisAngle(w.axis, Math.PI - turn);
      dummy.position.copy(pos); dummy.quaternion.copy(q1); dummy.scale.copy(size); dummy.updateMatrix();
      blocks.setMatrixAt(i, dummy.matrix); lit.array[i] = light;
    }
    blocks.instanceMatrix.needsUpdate = true; lit.needsUpdate = true;
  }

  /* ---------- the message: a comet with a tail ---------- */
  const TAIL = 90, comet = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 10), new THREE.MeshBasicMaterial(), TAIL);
  comet.frustumCulled = false; scene.add(comet);
  for (let i = 0; i < TAIL; i++) comet.setColorAt(i, cO);
  function setComet(t, a, b) {
    const back = t > 6.6, [from, to, t0, t1, col] = back ? [b, a, 7.75, 8.95, cD] : [a, b, 3.75, 5.05, cO];
    const m1 = from.clone().add(v3(back ? 4.6 : -5.2, back ? 0.4 : 0.6, 3.4)), curve = new THREE.CubicBezierCurve3(from, m1, to.clone().add(v3(back ? 4.4 : -4.8, 0.4, 3.8)), to), tint = new THREE.Color();
    for (let i = 0; i < TAIL; i++) {
      const at = t - i * 0.0052, s = smooth(t0, t1, at), show = smooth(t0 - 0.15, t0 + 0.1, at) * (1 - smooth(t1 - 0.05, t1 + 0.06, at));
      dummy.position.copy(curve.getPoint(s)); dummy.quaternion.identity();
      dummy.scale.setScalar(Math.max(1e-4, show * (i ? 0.17 * (1 - i / TAIL) ** 1.3 : 0.26))); dummy.updateMatrix();
      comet.setMatrixAt(i, dummy.matrix); comet.setColorAt(i, tint.copy(col).multiplyScalar(2.6 * (1 - 0.6 * i / TAIL)));
    }
    comet.instanceMatrix.needsUpdate = true; comet.instanceColor.needsUpdate = true;
  }

  /* ---------- dust of light ---------- */
  const dust = new THREE.BufferGeometry(), dp = [], dk = [];
  for (let i = 0; i < 1300; i++) { dp.push((rand() - 0.5) * 26, rand() * 15, (rand() - 0.6) * 24); dk.push(rand(), rand(), rand()); }
  dust.setAttribute('position', new THREE.Float32BufferAttribute(dp, 3)); dust.setAttribute('aK', new THREE.Float32BufferAttribute(dk, 3));
  const dustMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: time, uD: { value: 1 } },
    vertexShader: 'attribute vec3 aK; uniform float uT, uD; varying vec3 vC; void main(){ vec3 p = position; p.y = mod(p.y + uT*(.15+.35*aK.x), 15.); p.x += .5*sin(uT*.6 + aK.y*40.); vec4 m = viewMatrix*vec4(p,1.); gl_Position = projectionMatrix*m; gl_PointSize = clamp((3. + 12.*aK.z*aK.z*aK.z)*uD/-m.z, 1.5, 34.); vC = mix(vec3(.2,.9,1.), vec3(1.,.35,.7), step(.5,aK.y))*(.35+.35*sin(uT*2.+aK.x*50.))*smoothstep(0.,1.,p.y)*smoothstep(15.,12.,p.y); }',
    fragmentShader: 'varying vec3 vC; void main(){ float d = length(gl_PointCoord-.5)*2.; gl_FragColor = vec4(vC*exp(-d*d*4.), 1.); }' });
  const points = new THREE.Points(dust, dustMat); points.frustumCulled = false; scene.add(points);

  const target = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.38, 0.6, 0.85));
  composer.addPass(new OutputPass());

  /* ---------- the one camera move ---------- */
  const fov = keys([0, 40], [2.5, 5], [3.5, 5], [4.7, 46], [9.5, 44], [10.9, 4], [11.7, 4], [13.0, 42], [16.4, 48], [17.9, 4]);
  const yaw = keys([0, 0.62], [2.5, 0], [3.4, 0], [4.8, -0.72], [7.2, 0.2], [9.2, 0.42], [10.9, 0], [11.7, 0], [13.2, -0.55], [14.6, -0.35], [16.4, 0.6], [17.9, 0]);
  const pitch = keys([0, 0.16], [2.5, 0.0], [3.4, 0], [4.8, 0.24], [7.4, 0.3], [9.2, 0.2], [10.9, 0], [11.7, 0], [13.2, 0.16], [16.4, 0.26], [17.9, 0.0]);
  const lookY = keys([0, 4.95], [5.2, 4.95], [6.9, 3.5], [9.3, 3.5], [10.9, 4.5], [14.6, 4.4], [16.4, 4.0], [17.9, 4.2]);
  const zoom = keys([0, 0.93], [2.5, 1], [4.6, 1.1], [7, 1.12], [9.3, 1.1], [10.9, 1], [13, 1.08], [14.6, 1.05], [16.4, 1.12], [17.9, 1.0]);
  const aim = (t) => {
    const f = fov(t), a = yaw(t) + 0.02 * Math.sin(t * 0.9), b = Math.max(0.006, pitch(t) + 0.008 * Math.sin(t * 0.7)), y = lookY(t);
    const d = (VIEW * zoom(t)) / 2 / Math.tan((f * Math.PI) / 360);
    camera.fov = f; camera.near = Math.max(0.5, d - 40); camera.far = d + 150;
    camera.position.set(Math.sin(a) * Math.cos(b) * d, y + Math.sin(b) * d, Math.cos(a) * Math.cos(b) * d);
    camera.lookAt(0, y, 0); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    dustMat.uniforms.uD.value = d;
  };

  function render(t) {
    time.value = t; water.material.uniforms.uT.value = t; aim(t);
    const bob = Math.sin(t * 1.3) * 0.07, away = smooth(9.35, 10.35, t);
    const lift = smooth(5.6, 7.0, t);
    opus.group.position.set(mix(-0.1, -0.1, lift), mix(6.45, 5.95, lift) + bob + away * 9, mix(0.2, -1.4, lift));
    deep.group.position.set(0.1, mix(2.95, 3.55, lift) - bob + away * 11, mix(0.5, -1.2, lift));
    opus.group.scale.setScalar(mix(1, 0.8, lift)); deep.group.scale.setScalar(mix(1, 0.8, lift));
    opus.group.rotation.set(0, away * 2.4, away * 0.25); deep.group.rotation.set(0, -away * 2.4, -away * 0.2);
    const push = 0.22 * Math.sin(smooth(5.0, 5.5, t) * Math.PI); deep.group.position.z -= push;
    opus.group.position.z -= 0.22 * Math.sin(smooth(8.9, 9.4, t) * Math.PI);
    opus.group.visible = deep.group.visible = away < 1;
    opus.type(t); deep.type(t);
    setBlocks(t, v3(-0.1, 5.95, -1.2));
    setComet(t, opus.group.position.clone(), deep.group.position.clone());
    hits.value[0].set(0, 0.5, 5.05, 1); hits.value[1].set(0, 2.6, 5.9, 1); hits.value[2].set(-1.75, 0, 15.2, 1.2); hits.value[3].set(1.75, 0, 17.1, 1);
    composer.render();
  }
  const spot = v3();
  const over = (c, t) => {
    aim(t);
    const label = (text, name, x, y, color, a, s = 1) => {
      if (a <= 0) return; spot.set(x, y, 0).project(camera);
      const X = (spot.x + 1) * W / 2, Y = (1 - spot.y) * H / 2;
      c.save(); c.globalAlpha = a; c.textAlign = 'center'; c.translate(X, Y); c.scale(s, s);
      c.shadowColor = color; c.shadowBlur = 30; c.fillStyle = FOAM; c.font = `800 118px ${DISPLAY}`; c.fillText(text, 0, -76);
      c.shadowBlur = 0; c.fillStyle = color; c.font = `700 38px ${MONO}`; c.fillText(name, 0, -30); c.restore();
    };
    const inA = smooth(10.6, 11.2, t) * (1 - smooth(14.4, 14.7, t)), nO = Math.round(51 * smooth(11.45, 13.05, t)), nD = Math.round(51 * smooth(13.2, 14.25, t));
    label(`${nO} / 51`, 'Opus alone', 0, 7.02, OPUS, inA, 0.8); label(`${nD} / 51`, 'DeepSeek', 0, 3.62, DEEP, inA, 0.8);
    const cents = Math.round(81 * smooth(14.9, 16.4, t)), few = Math.round(11 * smooth(16.8, 17.7, t));
    label(`$0.${String(cents).padStart(2, '0')}`, 'Opus alone', -1.75, 0.1 + 81 * COIN * smooth(14.9, 16.4, t), OPUS, smooth(15.0, 15.4, t), 0.85);
    label(`$0.${String(few).padStart(2, '0')}`, 'DeepSeek', 1.75, 0.1 + 11 * COIN * smooth(16.8, 17.7, t), DEEP, smooth(16.7, 17.1, t), 0.85);
  };
  return shutter(renderer.domElement, render, over, 4);
}
