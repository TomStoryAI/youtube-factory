/** Combs the coat of the cat for a picture in 4K: no dark skin between the hairs, no hair across the eyes. */
import * as THREE from 'three';

/** Skin in the colour of its hair, a little darker. */
export const SKIN = new THREE.Color(0.7, 0.67, 0.64);
/** How bright a hair is at its root; the kit's 0.42 shows as dark dots. */
export const ROOT = 0.68;
/** Radius of a lid in the measure of the head. */
const LID = 0.0121;

/** What her face can do besides looking. gape: how far the mouth is open, puff: full cheeks, shut: each lid, 0 to 1. */
export const FACE = {
  gape: { value: 0 },
  puff: { value: 0 },
  shut: { value: new THREE.Vector2(1, 1) },
};
/** Where her mouth is and how wide it opens, in the measure of the head. */
export const MOUTH = { x: 0, y: -0.0155, wide: 0.0115, high: 0.0095 };
const CHEEKS = `
  float full = puff * exp(-pow((abs(position.x) - .029) / .013, 2.) - pow((position.y + .013) / .012, 2.)) * smoothstep(.0, .012, position.z);`;

/** How far the skin of the head reaches forward at this place. */
export function skinAt(skull, x, y) {
  const ray = new THREE.Raycaster(new THREE.Vector3(x, y, 1), new THREE.Vector3(0, 0, -1));
  return ray.intersectObject(new THREE.Mesh(skull.children[0].geometry))[0].point.z;
}
/** The kit's nose floats in front of the fur, which shows from the side. Its back goes into the skin. Returns what is left of the gap. */
export function seatNose(face, skull) {
  const nose = face.children.find(
    (o) => o.isMesh && o.material.clearcoat === 0.6 && o.material.color.getHexString() === 'e8707a',
  );
  nose.geometry.computeBoundingBox();
  const { min, max } = nose.geometry.boundingBox;
  const y = (min.y + max.y) / 2;
  nose.position.z = skinAt(skull, 0, y) + HOLD - min.z;
  return () => min.z + nose.position.z - skinAt(skull, 0, y);
}
/** So deep sits the nose in the skin. */
const HOLD = -0.0006;

/** Every coat below `all`. `skull`: the coat around the `eyes`, which are given in its own measure. */
export function groom(all, skull, eyes, lids = []) {
  const coats = [];
  all.traverse((o) => {
    const [skin, hair] = o.children;
    if (o.children.length === 2 && hair.isInstancedMesh && hair.geometry === skin.geometry)
      coats.push([skin, hair, o === skull, lids.includes(o)]);
  });
  for (const [skin, hair, around, lid] of coats) {
    skin.material.color.copy(SKIN);
    if (around) {
      // The cheeks: the skin swells together with its hair.
      skin.material.onBeforeCompile = (s) => {
        Object.assign(s.uniforms, FACE);
        s.vertexShader = s.vertexShader
          .replace('#include <common>', '#include <common>\nuniform float puff;')
          .replace(
            '#include <begin_vertex>',
            `#include <begin_vertex>${CHEEKS}\ntransformed += normal * .0085 * full;`,
          );
      };
      skin.material.customProgramCacheKey = () => 'cheeks';
    }
    const m = hair.material;
    const old = m.onBeforeCompile;
    m.onBeforeCompile = (s) => {
      old(s);
      const swap = (part, a, b) => {
        if (!s[part].includes(a)) throw new Error(`The coat of the kit has changed: ${a}`);
        s[part] = s[part].replace(a, b);
      };
      s.fragmentShader = s.fragmentShader.replace(
        /mix\((0\.\d+), 1\.12, vShell\)/,
        (_, root) => `mix(${Math.max(Number(root), ROOT).toFixed(2)}, 1.12, vShell)`,
      );
      if (lid) {
        // A lid wears the same hair as the head around it, otherwise it looks like a bare dome.
        s.uniforms.hairs.value = 0.0024;
        s.uniforms.dense.value = 1500;
      }
      if (!around) return;
      Object.assign(s.uniforms, FACE);
      // Over a shut eye the hair closes up to the lid, an open one stays free.
      const free = eyes.map(
        ({ x, y }, i) =>
          `smoothstep(mix(.98, .8, shut[${i}]), mix(1.5, 1.1, shut[${i}]), length(position.xy - vec2(${x.toFixed(5)}, ${y.toFixed(5)})) / ${LID})`,
      );
      swap(
        'vertexShader',
        '#include <common>',
        '#include <common>\nvarying float vTrim; uniform float gape, puff; uniform vec2 shut;',
      );
      swap(
        'vertexShader',
        'vec3 transformed =',
        `float lips = length((position.xy - vec2(${MOUTH.x.toFixed(4)}, ${MOUTH.y.toFixed(4)})) / vec2(${MOUTH.wide}, ${MOUTH.high}));
        vTrim = position.z < 0. ? 1. : min(min(${free.join(', ')}), smoothstep(gape * .85, gape * 1.25 + .001, lips));
        // No hair across the nose either.
        if (position.z > 0.) vTrim = min(vTrim, smoothstep(.95, 1.7, length((position.xy - vec2(0., -.0045)) / vec2(.0036, .0025))));${CHEEKS}
        vec3 transformed = normal * .0085 * full +`,
      );
      swap('vertexShader', '* hairs * vShell;', '* hairs * vTrim * vShell;');
      swap('fragmentShader', '#include <common>', '#include <common>\nvarying float vTrim;');
      swap('fragmentShader', 'vec3 g = vRoot', 'if (vTrim < .03) discard;\n        vec3 g = vRoot');
    };
    // Three.js tells programs apart by this name alone, and layers and roots are written into them.
    m.customProgramCacheKey = () => `groomed ${hair.uuid}`;
  }
  return coats.length;
}
