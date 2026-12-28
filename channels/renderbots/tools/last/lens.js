/** The camera of the lit 3D films: many moments, lens points and light points are added up to one picture. */
import * as THREE from 'three';

const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const frac = (x) => x - Math.floor(x);
const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const pass = (fragmentShader, uniforms, more = {}) => {
  const s = new THREE.Scene();
  s.add(
    new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }',
        fragmentShader,
        uniforms,
        depthTest: false,
        depthWrite: false,
        ...more,
      }),
    ),
  );
  return { s, uniforms };
};

export function stage(W, H) {
  const renderer = new THREE.WebGLRenderer({
    antialias: false,
    preserveDrawingBuffer: true,
    powerPreference: 'high-performance',
  });
  renderer.setSize(W, H, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.autoClear = false;
  return renderer;
}

/**
 * lights: [{ light, dir, wide, centre, reach }], each one a lamp with shadows, `wide` = how big it is.
 * place(t) moves everything and answers { from, look, focus, open, fov }.
 */
export function lens({ renderer, scene, W, H, SECONDS, SAMPLES, lights, place }) {
  const camera = new THREE.PerspectiveCamera(34, W / H, 0.3, 200);
  const single = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType });
  const sum = new THREE.WebGLRenderTarget(W, H, { type: THREE.FloatType, depthBuffer: false });
  const add = pass(
    'varying vec2 v; uniform sampler2D map; uniform float part; void main(){ gl_FragColor=vec4(min(texture2D(map,v).rgb,vec3(6.))*part,1.); }',
    { map: { value: single.texture }, part: { value: 1 / SAMPLES } },
    { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor },
  );
  const show = pass(
    `varying vec2 v; uniform sampler2D map;
    vec3 film(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
    void main(){ vec3 c=texture2D(map,v).rgb, glow=vec3(0.); float all=0.;
      for(int i=0;i<48;i++){ float a=float(i)*2.39996, r=sqrt(float(i)+.5)*.0085; vec3 s=texture2D(map,v+vec2(cos(a)*1.78,sin(a))*r).rgb; float w=exp(-float(i)*.045); glow+=max(s-.85,0.)*w; all+=w; }
      c+=glow/all*.75; c=film(c); float g=dot(c,vec3(.3,.59,.11)); c=mix(vec3(g),c,1.18);
      vec2 q=v-.5; c*=1.-dot(q,q)*.5;
      c=mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,c)); gl_FragColor=vec4(c,1.); }`,
    { map: { value: sum.texture } },
  );
  for (const { light, reach } of lights) {
    const q = light.shadow.camera;
    q.left = q.bottom = -reach;
    q.right = q.top = reach;
    q.near = 1;
    q.far = 60;
    q.updateProjectionMatrix();
    scene.add(light, light.target);
  }

  return (time) => {
    const t0 = Math.min(time, SECONDS - 1e-4);
    renderer.setRenderTarget(sum);
    renderer.setClearColor(0x000000, 1);
    renderer.clear();
    for (let i = 0; i < SAMPLES; i++) {
      const [a, b, c, d] = [0.7548777, 0.5698403, 0.8191725, 0.6710436].map((x, j) =>
        frac(0.5 + x * (i + 1) + j * 0.13),
      );
      let at = t0 + ((i / SAMPLES) * 0.5) / 60;
      if (at >= SECONDS) at -= SECONDS;
      const s = place(at);
      const way = v().subVectors(s.look, s.from).normalize();
      const right = v()
        .crossVectors(way, v(0, 1, 0))
        .normalize();
      const up = v().crossVectors(right, way);
      // The lens turns about the sharp plane, not about the point it looks at.
      const far = v().subVectors(s.focus, s.from).dot(way);
      const sharp = s.from.clone().addScaledVector(way, far);
      const r = Math.sqrt((i + 0.5) / SAMPLES) * s.open;
      const turn = i * 2.39996;
      camera.position
        .copy(s.from)
        .addScaledVector(right, Math.cos(turn) * r)
        .addScaledVector(up, Math.sin(turn) * r);
      camera.fov = s.fov ?? 34;
      camera.setViewOffset(W, H, a - 0.5, b - 0.5, W, H);
      camera.lookAt(sharp);
      camera.updateProjectionMatrix();
      for (const { light, dir, wide, centre } of lights) {
        const ray = dir
          .clone()
          .normalize()
          .add(v(c - 0.5, d - 0.5, a - 0.5).multiplyScalar(wide));
        light.target.position.copy(centre);
        light.position.copy(centre).addScaledVector(ray.normalize(), 25);
      }
      renderer.setRenderTarget(single);
      renderer.clear();
      renderer.render(scene, camera);
      renderer.setRenderTarget(sum);
      renderer.render(add.s, flat);
    }
    renderer.setRenderTarget(null);
    renderer.clear();
    renderer.render(show.s, flat);
    return t0;
  };
}
