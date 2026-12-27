// Draws one picture of a film. Several moments within a picture are added up, which gives real motion blur.
import * as THREE from 'three';

const W = 1080;
const H = 1920;
const query = new URLSearchParams(location.search);
const renderer = new THREE.WebGLRenderer({
  antialias: false,
  preserveDrawingBuffer: true,
  powerPreference: 'high-performance',
});
renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.NoToneMapping;
document.body.append(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, W / H, 0.1, 600);
const fps = Number(query.get('fps'));
// Length, shots and texts of the episode, once episode:timeline has written them.
const answer = await fetch('/episode.json');
const episode = answer.ok ? await answer.json() : undefined;
const module = await import(`/e${query.get('id')}.js`);
const seconds = module.seconds ?? episode?.shots.at(-1).end;
if (!seconds) throw new Error('the film exports no seconds and the episode has no timeline yet');
const pose = module.film(scene, camera, { episode, seconds });

const half = { type: THREE.HalfFloatType };
const single = new THREE.WebGLRenderTarget(W, H, { ...half, samples: 4 });
const sum = new THREE.WebGLRenderTarget(W, H, {
  ...half,
  type: THREE.FloatType,
  depthBuffer: false,
});
const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const quad = (material) => {
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material));
  return s;
};
const vertexShader = 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }';
const add = new THREE.ShaderMaterial({
  uniforms: { map: { value: single.texture }, part: { value: 1 } },
  vertexShader,
  fragmentShader:
    'varying vec2 v; uniform sampler2D map; uniform float part; void main(){ gl_FragColor=vec4(min(texture2D(map,v).rgb,vec3(6.))*part,1.); }',
  blending: THREE.CustomBlending,
  blendSrc: THREE.OneFactor,
  blendDst: THREE.OneFactor,
  depthTest: false,
  depthWrite: false,
});
const out = new THREE.ShaderMaterial({
  uniforms: { map: { value: sum.texture } },
  vertexShader,
  fragmentShader: `varying vec2 v; uniform sampler2D map;
    vec3 film(vec3 x){ x*=.82; return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
    void main(){
      vec3 c=texture2D(map,v).rgb, glow=vec3(0.); float all=0.;
      for(int i=0;i<32;i++){ float a=float(i)*2.39996, r=sqrt(float(i)+.5)*.0068; vec3 s=texture2D(map,v+vec2(cos(a)*1.78,sin(a))*r).rgb; float w=exp(-float(i)*.06); glow+=max(s-1.05,0.)*w; all+=w; }
      c+=glow/all*.55;
      c=film(c); float g=dot(c,vec3(.3,.59,.11)); c=mix(vec3(g),c,1.1);
      vec2 q=v-.5; c*=1.-dot(q,q)*.42;
      c=mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,c));
      gl_FragColor=vec4(c,1.); }`,
  depthTest: false,
  depthWrite: false,
});
const adding = quad(add);
const showing = quad(out);
renderer.autoClear = false;

function draw(t, blur = 1) {
  renderer.setRenderTarget(sum);
  renderer.setClearColor(0x000000, 1);
  renderer.clear();
  add.uniforms.part.value = 1 / blur;
  for (let i = 0; i < blur; i++) {
    const at = t + ((i / blur) * 0.5) / fps;
    pose(at >= seconds ? at - seconds : at);
    renderer.setRenderTarget(single);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.setRenderTarget(sum);
    renderer.render(adding, flat);
  }
  renderer.setRenderTarget(null);
  renderer.clear();
  renderer.render(showing, flat);
}
window.filmSeconds = seconds;
window.picture = async (t, blur, quality) => {
  draw(t, blur);
  const blob = await new Promise((done) => renderer.domElement.toBlob(done, 'image/jpeg', quality));
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let text = '';
  for (let i = 0; i < bytes.length; i += 32768)
    text += String.fromCharCode(...bytes.subarray(i, i + 32768));
  return btoa(text);
};
if (query.has('play')) {
  const start = performance.now();
  renderer.setAnimationLoop(() => draw(((performance.now() - start) / 1000) % seconds));
}
window.ready = true;
