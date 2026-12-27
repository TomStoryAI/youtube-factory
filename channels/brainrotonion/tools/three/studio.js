// Film renderer on top of Three.js. Every picture is the average of many quick ones: each has the lamps, the lens and the
// moment moved a little. That gives soft shadows, light from the whole sky, depth of field and motion blur without tricks.
import * as THREE from 'three';

const W = 1080;
const H = 1920;
const TAU = Math.PI * 2;
const GOLD = 2.399963;
const smooth = (a, b, x) => {
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

// --- changes to the light code of Three.js, before any material is built
const chunk = THREE.ShaderChunk;
const swap = (name, from, to) => {
  if (!chunk[name].includes(from)) throw new Error(`Three.js changed: ${name} has no "${from}"`);
  chunk[name] = chunk[name].replace(from, to);
};
// The sky is a directional light that stands somewhere else in every quick picture. It must not make highlights.
{
  const at = chunk.lights_fragment_begin.indexOf('#if ( NUM_DIR_LIGHTS > 0 )');
  chunk.lights_fragment_begin =
    chunk.lights_fragment_begin.slice(0, at) +
    chunk.lights_fragment_begin.slice(at).replace('RE_Direct( directLight', 'RE_Dome( directLight');
}
swap('lights_fragment_maps', 'irradiance += getIBLIrradiance( geometryNormal );', '');
const ARGS =
  'const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight';
chunk.lights_physical_pars_fragment += `
#ifdef SOFT
  // Light creeps round the edge of flesh and shines through thin skin.
  uniform vec3 softColor;
  vec3 creep( const in vec3 n, const in vec3 l ) {
    float d = dot( n, l );
    vec3 w = softColor * .55;
    return max( ( vec3( d ) + w ) / ( ( 1. + w ) * ( 1. + w ) ), 0. );
  }
#endif
void RE_Direct_Film( ${ARGS} ) {
  RE_Direct_Physical( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
  #ifdef SOFT
    vec3 more = creep( geometryNormal, directLight.direction ) - vec3( saturate( dot( geometryNormal, directLight.direction ) ) );
    more += softColor * pow( saturate( dot( geometryViewDir, - directLight.direction ) ), 5. ) * .5;
    reflectedLight.directDiffuse += max( more, 0. ) * directLight.color * BRDF_Lambert( material.diffuseContribution );
  #endif
}
void RE_Dome( ${ARGS} ) {
  #ifdef SOFT
    vec3 e = creep( geometryNormal, directLight.direction );
  #else
    vec3 e = vec3( saturate( dot( geometryNormal, directLight.direction ) ) );
  #endif
  reflectedLight.directDiffuse += e * directLight.color * BRDF_Lambert( material.diffuseContribution );
}
#undef RE_Direct
#define RE_Direct RE_Direct_Film
`;
export const LIGHT_ARGS = ARGS;

const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const pass = (fragmentShader, uniforms, more = {}) => {
  const scene = new THREE.Scene();
  const material = new THREE.ShaderMaterial({
    uniforms: Object.fromEntries(Object.entries(uniforms).map(([k, value]) => [k, { value }])),
    vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: `varying vec2 v; ${fragmentShader}`,
    depthTest: false,
    depthWrite: false,
    ...more,
  });
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material));
  return { scene, u: material.uniforms };
};

/**
 * Runs a film: `film.pose(t)` moves everything and returns the look of the moment:
 *   { from, at, lens, tilt, focus, blur, key, rim, sky, area, env, exposure, glow, mirror, picture }
 * The shared stage asks for pictures through window.picture; this renderer answers in its place.
 */
export function studio({ seconds, fps, build }) {
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    preserveDrawingBuffer: true,
    powerPreference: 'high-performance',
  });
  renderer.setSize(W, H, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.autoClear = false;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, W / H, 0.05, 900);
  scene.add(camera);
  const over = new THREE.Scene();
  const overCamera = new THREE.PerspectiveCamera(50, W / H, 0.1, 10);
  over.add(overCamera);

  const lamp = (size) => {
    const light = new THREE.SpotLight(0xffffff, 1, 0, 0.5, 0.6, 0);
    light.castShadow = true;
    light.shadow.mapSize.set(size, size);
    light.shadow.bias = -0.0004;
    light.shadow.normalBias = 0.012;
    light.shadow.radius = 1.5;
    scene.add(light, light.target);
    return light;
  };
  const key = lamp(2048);
  const rim = lamp(2048);
  const sky = new THREE.DirectionalLight(0xffffff, 1);
  sky.castShadow = true;
  sky.shadow.mapSize.set(1536, 1536);
  sky.shadow.bias = -0.0008;
  sky.shadow.normalBias = 0.02;
  sky.shadow.radius = 2;
  const bounce = new THREE.HemisphereLight(0x000000, 0xffffff, 1);
  scene.add(sky, sky.target, bounce);

  const type = THREE.HalfFloatType;
  const single = new THREE.WebGLRenderTarget(W, H, { type, samples: 4 });
  const sum = new THREE.WebGLRenderTarget(W, H, { type: THREE.FloatType, depthBuffer: false });
  const mirror = new THREE.WebGLRenderTarget(W / 2, H / 2, { type, samples: 2 });
  const add = pass(
    'uniform sampler2D map; uniform float part; void main(){ vec3 c=texture2D(map,v).rgb; gl_FragColor=vec4(min(c,vec3(24.))*part,1.); }',
    { map: single.texture, part: 1 },
    { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor },
  );
  // Glow: the picture gets smaller and smaller and comes back softly.
  const LEVELS = 6;
  const small = Array.from({ length: LEVELS }, (_, i) => {
    const size = [W >> (i + 1), H >> (i + 1)];
    return [0, 1].map(() => new THREE.WebGLRenderTarget(...size, { type, depthBuffer: false }));
  });
  const down = pass(
    `uniform sampler2D map; uniform vec2 px; uniform float cut;
    void main(){ vec3 c=vec3(0.); for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++){ vec3 s=texture2D(map,v+vec2(x,y)*px*1.2).rgb; float w=(x==0?2.:1.)*(y==0?2.:1.); c+=max(s-cut,0.)*w; } gl_FragColor=vec4(min(c/16.,vec3(12.)),1.); }`,
    { map: null, px: new THREE.Vector2(), cut: 0 },
  );
  const up = pass(
    `uniform sampler2D map, more; uniform vec2 px;
    void main(){ vec3 c=vec3(0.); for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++){ float w=(x==0?2.:1.)*(y==0?2.:1.); c+=texture2D(more,v+vec2(x,y)*px).rgb*w; } gl_FragColor=vec4(texture2D(map,v).rgb*.6+c/16.,1.); }`,
    { map: null, more: null, px: new THREE.Vector2() },
  );
  const show = pass(
    `uniform sampler2D map, glow; uniform float amount, exposure, split;
    vec3 film(vec3 x){ const mat3 a=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777); const mat3 b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602); x=a*x; x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.432951)+.238081); return clamp(b*x,0.,1.); }
    void main(){
      vec2 q=v-.5; vec2 s=q*dot(q,q)*split;
      vec3 c=vec3(texture2D(map,v+s).r,texture2D(map,v).g,texture2D(map,v-s).b);
      c+=texture2D(glow,v).rgb*amount;
      c*=exposure*1.5; c*=1.-dot(q*vec2(.8,1.),q*vec2(.8,1.))*.75;
      c=film(c); float g=dot(c,vec3(.21,.72,.07)); c=mix(vec3(g),c,1.2);
      c=mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,c));
      gl_FragColor=vec4(c,1.); }`,
    { map: sum.texture, glow: small[0][1].texture, amount: 0.1, exposure: 1, split: 0.006 },
  );
  const run = (p, target) => {
    renderer.setRenderTarget(target);
    renderer.clear();
    renderer.render(p.scene, flat);
  };

  const film = build({ scene, camera, over, overCamera, renderer, mirror });
  const right = new THREE.Vector3();
  const upward = new THREE.Vector3();
  const way = new THREE.Vector3();
  const tint = new THREE.Color();
  const other = new THREE.Color();

  function aim(light, set, i, n) {
    light.visible = Boolean(set?.power);
    if (!light.visible) return;
    light.position.set(...set.from);
    light.target.position.set(...(set.at ?? [0, 1, 0]));
    way.copy(light.target.position).sub(light.position);
    const far = way.length();
    right.set(0, 1, 0).cross(way).normalize();
    upward.copy(way).cross(right).normalize();
    // Big lamps have soft shadows.
    const r = set.size * Math.sqrt((i + 0.5) / n);
    light.position.addScaledVector(right, Math.cos(i * GOLD) * r);
    light.position.addScaledVector(upward, Math.sin(i * GOLD) * r);
    light.color.set(set.color);
    light.intensity = set.power;
    light.angle = Math.atan2(set.wide ?? 4, far);
    light.shadow.camera.near = Math.max(0.1, far - (set.deep ?? 12));
    light.shadow.camera.far = far + (set.deep ?? 12);
    light.target.updateMatrixWorld();
  }

  function draw(t, samples, target) {
    let look;
    renderer.setRenderTarget(sum);
    renderer.setClearColor(0x000000, 1);
    renderer.clear();
    add.u.part.value = 1 / samples;
    for (let i = 0; i < samples; i++) {
      const at = t + (((i * 0.61803) % 1) * 0.5) / fps;
      look = film.pose(at >= seconds ? at - seconds : at, at >= seconds ? 0 : t);
      scene.environment = look.env ?? null;
      scene.environmentIntensity = look.shine ?? 1;
      aim(key, look.key, i, samples);
      aim(rim, look.rim, (i * 7 + 3) % samples, samples);
      // One direction of the sky after the other, evenly spread.
      const h = (((i * 5) % samples) + 0.5) / samples;
      const a = i * GOLD;
      const flatness = Math.sqrt(1 - h * h);
      const { area = [0, 1, 0, 4] } = look;
      way.set(Math.cos(a) * flatness, h + 0.04, Math.sin(a) * flatness);
      sky.target.position.set(area[0], area[1], area[2]);
      sky.position.copy(sky.target.position).addScaledVector(way, 40);
      const c = sky.shadow.camera;
      if (c.right !== area[3]) {
        c.left = c.bottom = -area[3];
        c.right = c.top = area[3];
        c.near = 40 - area[3] * 3;
        c.far = 40 + area[3] * 3;
        c.updateProjectionMatrix();
      }
      sky.color.copy(tint.set(look.sky.low)).lerp(other.set(look.sky.top), smooth(0, 0.8, h));
      sky.intensity = TAU * look.sky.power;
      bounce.groundColor.set(look.sky.bounce ?? '#555');
      bounce.color.set(look.sky.bounce ?? '#555').multiplyScalar(0.35);
      bounce.intensity = look.sky.power * 1.6;

      camera.fov = look.lens;
      camera.position.set(...look.from);
      camera.up.set(0, 1, 0);
      camera.lookAt(...look.at);
      if (look.tilt) camera.rotateZ(look.tilt);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      const r = (look.blur ?? 0) * Math.sqrt((((i * 11) % samples) + 0.5) / samples);
      const dx = Math.cos(i * GOLD * 1.7) * r;
      const dy = Math.sin(i * GOLD * 1.7) * r;
      const e = camera.projectionMatrix.elements;
      e[8] = (-e[0] * dx) / look.focus + ((((i * 0.7549) % 1) - 0.5) * 2) / W;
      e[9] = (-e[5] * dy) / look.focus + ((((i * 0.5698) % 1) - 0.5) * 2) / H;
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      camera.translateX(dx);
      camera.translateY(dy);
      camera.updateMatrixWorld();
      if (look.mirror) film.reflect?.({ target: mirror, i, samples, look });
      renderer.setRenderTarget(single);
      renderer.clear();
      renderer.render(scene, camera);
      renderer.setRenderTarget(sum);
      renderer.render(add.scene, flat);
    }
    let source = sum;
    for (let i = 0; i < LEVELS; i++) {
      down.u.map.value = source.texture;
      down.u.px.value.set(1 / source.width, 1 / source.height);
      down.u.cut.value = i ? 0 : (look.cut ?? 0.9);
      run(down, small[i][0]);
      source = small[i][0];
    }
    for (let i = LEVELS - 1; i >= 0; i--) {
      up.u.map.value = small[i][0].texture;
      up.u.more.value = (i === LEVELS - 1 ? small[i][0] : small[i + 1][1]).texture;
      up.u.px.value.set(2 ** (i + 2) / W, 2 ** (i + 2) / H);
      run(up, small[i][1]);
    }
    show.u.exposure.value = look.exposure ?? 1;
    show.u.amount.value = look.glow ?? 0.12;
    show.u.split.value = look.split ?? 0.006;
    run(show, target);
    renderer.render(over, overCamera);
  }

  const picture = async (t, blur, quality) => {
    // The shared renderer asks with 8 for the film and 3 for stills and drafts, which differ in quality.
    draw(t, blur >= 8 ? 36 : quality < 0.95 ? 32 : 8, null);
    const blob = await new Promise((done) =>
      renderer.domElement.toBlob(done, 'image/jpeg', quality),
    );
    const bytes = new Uint8Array(await blob.arrayBuffer());
    let text = '';
    for (let i = 0; i < bytes.length; i += 32768)
      text += String.fromCharCode(...bytes.subarray(i, i + 32768));
    return btoa(text);
  };
  // The stage sets its own picture function after the film is loaded; ours stays.
  Object.defineProperty(window, 'picture', { get: () => picture, set() {} });
}

/** Light of a room or landscape for reflections: a gradient and some bright cards [direction, size, colour, power]. */
export function surroundings(renderer, { top, mid, low, cards = [] }) {
  const scene = new THREE.Scene();
  scene.add(
    new THREE.Mesh(
      new THREE.SphereGeometry(50, 48, 32),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        uniforms: {
          top: { value: new THREE.Color(top) },
          mid: { value: new THREE.Color(mid) },
          low: { value: new THREE.Color(low) },
        },
        vertexShader:
          'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader:
          'varying vec3 d; uniform vec3 top,mid,low; void main(){ float h=normalize(d).y; gl_FragColor=vec4(h>0.?mix(mid,top,pow(h,.6)):mix(mid,low,smoothstep(0.,.25,-h)),1.); }',
      }),
    ),
  );
  for (const [direction, [wide, high], color, power] of cards) {
    const card = new THREE.Mesh(
      new THREE.PlaneGeometry(wide, high),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(color).multiplyScalar(power),
        side: THREE.DoubleSide,
      }),
    );
    card.position.set(...direction).setLength(20);
    card.lookAt(0, 0, 0);
    scene.add(card);
  }
  const maker = new THREE.PMREMGenerator(renderer);
  const { texture } = maker.fromScene(scene, 0.01, 0.1, 100);
  maker.dispose();
  return texture;
}
