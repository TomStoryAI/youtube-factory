/** Deck, garden path, square and streets. Rings that get wider keep the ground exact close to the lens. */
import * as THREE from 'three';

/**
 * size: uniform, metres per unit. globe: uniform, radius of the Earth in units; without it the ground is flat.
 * shift: metres that the middle of the scene lies along the chain. lane: half the width of the square along it, in GLSL.
 * beyond: GLSL that may change the colour `c`, the roughness `shiny` and the light `lamps` at the place `p` (metres).
 */
export function makeGround(
  size,
  { globe, beyond = '', shift = 0, lane = 'max(.9, p.x*.21+1.4)' } = {},
) {
  const rings = 54;
  const around = 72;
  const at = [];
  const index = [];
  for (let i = 0; i <= rings; i++) {
    const r = i === 0 ? 0 : 0.4 * 1.26 ** i;
    for (let j = 0; j <= around; j++)
      at.push(
        Math.cos((j / around) * Math.PI * 2) * r,
        0,
        Math.sin((j / around) * Math.PI * 2) * r,
      );
  }
  for (let i = 0; i < rings; i++)
    for (let j = 0; j < around; j++) {
      const a = i * (around + 1) + j;
      index.push(a, a + 1, a + around + 1, a + 1, a + around + 2, a + around + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute(
    'normal',
    new THREE.Float32BufferAttribute(
      at.map((_, i) => (i % 3 === 1 ? 1 : 0)),
      3,
    ),
  );
  g.setIndex(index);
  const material = new THREE.MeshStandardMaterial({ color: '#fff', roughness: 0.7 });
  material.onBeforeCompile = (s) => {
    s.uniforms.size = size;
    if (globe) s.uniforms.globe = globe;
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec2 vG;${globe ? ' uniform float globe;' : ''}`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>\nvG = (modelMatrix*vec4(position,1.)).xz;${
          globe
            ? ' { float far=length(vG), q=min(far, globe*.999); vec2 k=vG*(q/max(far,1e-6)); transformed.xz+=k-vG; vG=k; transformed.y -= q*q/(globe+sqrt(globe*globe-q*q)); }'
            : ''
        }`,
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec2 vG; uniform float size; float shiny; vec3 lamps;
        float h2(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
        float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
        float fine(vec2 p){ vec2 w=fwidth(p); return mix(n2(p), .5, clamp(max(w.x,w.y)*1.2-.2,0.,1.)); }
        float line(float x, float half_){ float w=fwidth(x); return (1.-smoothstep(half_-w,half_+w,abs(x)))*clamp(1.6-w*2.,0.,1.); }
        vec3 lin(vec3 c){ return pow(c, vec3(2.2)); }`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        { vec2 p = vG*size+vec2(${shift.toFixed(1)},0.); shiny=.75; lamps=vec3(0.); vec3 c;
          float lane = ${lane};
          float deck = step(abs(p.y),1.5)*step(-1.4,p.x)*step(p.x,1.75);
          float grass = fine(p*3.)*.5+fine(p*17.)*.3+fine(p*90.)*.4;
          vec3 green = lin(mix(vec3(.30,.44,.16),vec3(.56,.66,.27),grass));
          if (deck>.5) {
            float k=p.y/.13+.45, id=floor(k), g=line(abs(fract(k)-.5)-.5,.022);
            float grain=fine(vec2(p.x*9.+id*7.3,p.y*160.))*.45+fine(vec2(p.x*42.+id*3.1,p.y*900.))*.35+fine(vec2(p.x*260.,p.y*4200.))*.3;
            float ringy=.5+.5*sin((p.y*230.+fine(vec2(p.x*5.+id*13.,p.y*24.))*9.));
            c=mix(vec3(.44,.23,.10),vec3(.82,.52,.27),clamp(grain*.8+ringy*.22,0.,1.))*(.86+.24*h2(vec2(id,3.)));
            c=lin(c)*(1.-.85*g); shiny=.42+.25*grain;
          } else if (p.x<14.) {
            vec2 k=p/vec2(.9,.6); k.x+=.5*mod(floor(k.y),2.); vec2 f=abs(fract(k)-.5)-.5;
            float g=max(line(f.x,.014),line(f.y,.02));
            vec3 stone=lin(vec3(.80,.73,.63)*(.86+.2*h2(floor(k))+.12*fine(p*14.)-.05))*(1.-.6*g);
            c=mix(green,stone,step(abs(p.y),lane)*step(1.75,p.x));
          } else {
            bool near=p.x<400.&&abs(p.y)<450.; float step_=near?34.:74., from=near?70.:380.;
            vec2 q=vec2((p.x-from)/step_, p.y/step_), f=abs(fract(q+.5)-.5);
            float road=step(.40,max(f.x,f.y));
            vec2 e=abs(f-.5)*step_;
            float dash=max(line(e.x,.35)*step(.5,fract(p.y/9.)),line(e.y,.35)*step(.5,fract(p.x/9.)));
            vec3 walk=lin(vec3(.72,.68,.61)*(.9+.16*fine(p*.4)));
            vec3 street=lin(vec3(.36,.36,.39)*(.9+.2*fine(p*.8)))+dash*.4;
            c=mix(walk,street,road); c=mix(c,lin(vec3(.50,.55,.42)),smoothstep(2400.,3300.,length(p))); if(p.x<66.&&abs(p.y)<450.) c=green;
            // The square along the chain, its slabs grow with it.
            float s=pow(2.,floor(log2(max(p.x,1.)*.16))); vec2 k=p/s, g=abs(fract(k)-.5)-.5;
            float j=max(line(g.x,.012),line(g.y,.012));
            vec3 slab=lin(vec3(.86,.78,.66)*(.9+.14*h2(floor(k))+.08*fine(p*7./s)))*(1.-.45*j);
            c=mix(c,slab,smoothstep(.0,.02,(lane-abs(p.y))/lane)); shiny=.62;
          }
          ${beyond}
          diffuseColor.rgb=c; }`,
      )
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = shiny;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += lamps;');
  };
  const ground = new THREE.Mesh(g, material);
  ground.receiveShadow = true;
  ground.frustumCulled = false;
  return ground;
}
