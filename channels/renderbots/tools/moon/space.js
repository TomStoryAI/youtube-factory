/** Everything above the city: night sky, clouds from above, the globe and the Moon. */
import * as THREE from 'three';
import { earthMap } from '/table/earth.js';

const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const NOISE = `float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
  float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
  float fbm(vec2 p){ float s=0.,a=.5; for(int i=0;i<6;i++){ s+=a*n(p); p=p*2.03+7.; a*=.5; } return s; }
  // Without what is finer than a pixel: from far above nothing flickers.
  float soft(vec2 p){ float s=0.,a=.5,w=max(length(dFdx(p)),length(dFdy(p))); for(int i=0;i<6;i++){ s+=a*mix(n(p),.5,smoothstep(.25,.8,w)); p=p*2.03+7.; w*=2.03; a*=.5; } return s; }`;

/** `space`: 0 on the ground, 1 where the sky is black. */
export function makeSky(space) {
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(5e4, 48, 32),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      depthTest: false,
      fog: false,
      uniforms: { space },
      vertexShader:
        'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*vec4(mat3(modelViewMatrix)*position,1.); }',
      fragmentShader: `varying vec3 d; uniform float space; ${NOISE}
        float stars(vec3 e, float fine, float few){ vec3 a=abs(e); vec2 p=a.x>a.y&&a.x>a.z?e.yz/a.x:a.y>a.z?e.xz/a.y:e.xy/a.z;
          p=p*fine+20.; vec2 i=floor(p); float k=h(i+floor(e.x*2.)*7.); if(k<few) return 0.;
          vec2 c=vec2(h(i+3.),h(i+9.))*.6+.2; float r=length(fract(p)-c); return smoothstep(.11,.0,r)*(.25+1.6*pow((k-few)/(1.-few),3.)); }
        void main(){ vec3 e=normalize(d); float y=max(e.y,0.);
          vec3 c=mix(vec3(.20,.17,.24),vec3(.055,.10,.23),smoothstep(0.,.2,y)); c=mix(c,vec3(.012,.026,.085),smoothstep(.12,.8,y));
          float cl=smoothstep(.52,.8,fbm(e.xz/(y+.16)*1.5+3.))*smoothstep(.03,.2,y);
          c=mix(c,vec3(.13,.17,.28),cl*.6);
          float milk=pow(max(0.,1.-abs(dot(e,normalize(vec3(.5,.62,-.6))))*2.6),2.)*fbm(e.xz*5.+e.y*3.);
          c=mix(c,vec3(.004,.005,.012)+vec3(.035,.035,.06)*milk,space);
          float s=stars(e,26.,.86)+stars(e.zxy,55.,.84)*.7;
          c+=s*mix(.5*smoothstep(.04,.3,y)*(1.-cl),1.,space)*mix(vec3(1.,.9,.8),vec3(.8,.9,1.),h(floor(e.xy*40.)));
          gl_FragColor=vec4(c,1.); }`,
    }),
  );
  sky.frustumCulled = false;
  sky.renderOrder = -10;
  return sky;
}

/** Moonlit clouds 2.6 km above the ground, seen from below and from above. */
export function makeClouds(size, globe) {
  const g = new THREE.RingGeometry(0.001, 1, 96, 90).rotateX(-Math.PI / 2);
  const at = g.attributes.position;
  for (let i = 0; i < at.count; i++) {
    const r = Math.hypot(at.getX(i), at.getZ(i));
    const far = r < 0.002 ? 1 : (0.05 * 6000 ** r) / r;
    at.setX(i, at.getX(i) * far);
    at.setZ(i, at.getZ(i) * far);
  }
  const strength = { value: 1 };
  const clouds = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: { size, globe, strength },
      vertexShader: `varying vec2 p; varying float away; uniform float size, globe;
        #include <common>
        #include <logdepthbuf_pars_vertex>
        void main(){ vec4 w=modelMatrix*vec4(position,1.); float r=length(w.xz), q=min(r,globe*.999); w.xz*=q/max(r,1e-6); w.y=2600./size-q*q/(globe+sqrt(globe*globe-q*q));
          p=w.xz*size; away=length(w.xyz-cameraPosition); gl_Position=projectionMatrix*viewMatrix*w;
          #include <logdepthbuf_vertex>
        }`,
      fragmentShader: `varying vec2 p; varying float away; uniform float strength, size; ${NOISE}
        #include <common>
        #include <logdepthbuf_pars_fragment>
        void main(){
          #include <logdepthbuf_fragment>
          float big=soft(p/420000.+3.), mid=soft(p/60000.+5.), a=soft(p/7000.+9.), b=soft(p/7000.+9.+vec2(.06,-.05));
          float w=max(length(dFdx(p)),length(dFdy(p)))/7000.;
          float thick=mix(smoothstep(.48,.72,a+.5*(mid-.5)),smoothstep(.46,.68,mid*.6+big*.4),clamp(w*2.,0.,1.));
          float lit=clamp(.62+(a-b)*4.,.25,1.25);
          gl_FragColor=vec4(vec3(.42,.52,.74)*lit,thick*strength*.92*smoothstep(.2,1.6,away)); }`,
    }),
  );
  clouds.frustumCulled = false;
  return { clouds, strength };
}

/** The Earth as a ball: New York on top, the chain runs east over the Atlantic. */
export function makeEarth() {
  const { map, rough } = earthMap();
  const globe = new THREE.Mesh(
    new THREE.SphereGeometry(1, 128, 96),
    new THREE.MeshStandardMaterial({
      map,
      roughnessMap: rough,
      roughness: 1,
      transparent: true,
      fog: false,
    }),
  );
  const on = (lon, lat) => {
    const [phi, theta] = [((lon + 180) / 180) * Math.PI, ((90 - lat) / 180) * Math.PI];
    return v(-Math.cos(phi) * Math.sin(theta), Math.cos(theta), Math.sin(phi) * Math.sin(theta));
  };
  const up = on(-74, 40.7);
  const east = on(-73, 40.7).sub(up).normalize();
  const basis = new THREE.Matrix4().makeBasis(east, up, east.clone().cross(up));
  globe.quaternion.setFromRotationMatrix(basis.transpose());
  const air = new THREE.Mesh(
    new THREE.SphereGeometry(1.045, 96, 64),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      uniforms: { strength: { value: 1 } },
      vertexShader: `varying vec3 a, b;
        #include <common>
        #include <logdepthbuf_pars_vertex>
        void main(){ a=normalize(mat3(modelViewMatrix)*normal); vec4 mvPosition=modelViewMatrix*vec4(position,1.); b=normalize(-mvPosition.xyz); gl_Position=projectionMatrix*mvPosition;
          #include <logdepthbuf_vertex>
        }`,
      fragmentShader: `varying vec3 a, b; uniform float strength;
        #include <common>
        #include <logdepthbuf_pars_fragment>
        void main(){
          #include <logdepthbuf_fragment>
          float k=pow(clamp(-dot(a,b)*2.6,0.,1.),2.2); gl_FragColor=vec4(vec3(.25,.55,1.)*k*strength,1.); }`,
    }),
  );
  const all = new THREE.Group();
  all.add(globe, air);
  return { all, globe, air };
}

/** Seas, bright rays and craters, drawn by chance but always the same. */
export function makeMoon() {
  const [W, H] = [2048, 1024];
  const sheet = () => {
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    return [c, c.getContext('2d')];
  };
  let seed = 7;
  const chance = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const [colour, a] = sheet();
  const [bump, b] = sheet();
  a.fillStyle = '#d3d0c8';
  a.fillRect(0, 0, W, H);
  b.fillStyle = '#808080';
  b.fillRect(0, 0, W, H);
  const spot = (g, x, y, r, stops) => {
    // Circles stay round on the ball: wider towards the poles, and once more across the seam.
    const wide = 1 / Math.max(0.2, Math.sin((y / H) * Math.PI));
    for (const shift of [-W, 0, W]) {
      g.save();
      g.translate(x + shift, y);
      g.scale(wide, 1);
      const f = g.createRadialGradient(0, 0, 0, 0, 0, r);
      for (const [k, c] of stops) f.addColorStop(k, c);
      g.fillStyle = f;
      g.beginPath();
      g.arc(0, 0, r, 0, 7);
      g.fill();
      g.restore();
    }
  };
  for (let i = 0; i < 46; i++) {
    const [x, y] = [W * (0.5 + 0.22 * (chance() - 0.5) * 2.2), H * (0.2 + 0.5 * chance())];
    spot(a, x, y, 40 + 95 * chance(), [
      [0, 'rgba(92,94,104,.42)'],
      [0.7, 'rgba(92,94,104,.3)'],
      [1, 'rgba(92,94,104,0)'],
    ]);
  }
  for (let i = 0; i < 2600; i++) {
    const r = 2 + 46 * chance() ** 9 + 7 * chance() ** 3;
    const [x, y] = [W * chance(), H * (0.03 + 0.94 * chance())];
    spot(b, x, y, r, [
      [0, 'rgba(40,40,40,.75)'],
      [0.62, 'rgba(60,60,60,.7)'],
      [0.8, 'rgba(235,235,235,.75)'],
      [1, 'rgba(128,128,128,0)'],
    ]);
    if (chance() > 0.55)
      spot(a, x, y, r * 1.5, [
        [0, 'rgba(240,238,230,.3)'],
        [1, 'rgba(240,238,230,0)'],
      ]);
  }
  const texture = (c, srgb) => {
    const t = new THREE.CanvasTexture(c);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 16;
    return t;
  };
  const map = texture(colour, true);
  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(1, 160, 120),
    new THREE.MeshStandardMaterial({
      map,
      bumpMap: texture(bump),
      bumpScale: 5,
      roughness: 1,
      emissive: '#fff4dc',
      emissiveMap: map,
      fog: false,
    }),
  );
  moon.rotation.y = -0.4;
  return moon;
}
