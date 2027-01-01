/** Combs the coat of the cat for a picture in 4K: no dark skin between the hairs, no hair across the eyes. */
import * as THREE from 'three';

/** Skin in the colour of its hair, a little darker. */
export const SKIN = new THREE.Color(0.7, 0.67, 0.64);
/** How bright a hair is at its root; the kit's 0.42 shows as dark dots. */
export const ROOT = 0.68;
/** Radius of a lid in the measure of the head. */
const LID = 0.0121;

/** Every coat below `all`. `skull`: the coat around the `eyes`, which are given in its own measure. */
export function groom(all, skull, eyes) {
  const coats = [];
  all.traverse((o) => {
    const [skin, hair] = o.children;
    if (o.children.length === 2 && hair.isInstancedMesh && hair.geometry === skin.geometry)
      coats.push([skin, hair, o === skull]);
  });
  for (const [skin, hair, around] of coats) {
    skin.material.color.copy(SKIN);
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
      if (!around) return;
      const far = eyes.map(
        ({ x, y }) => `length(position.xy - vec2(${x.toFixed(5)}, ${y.toFixed(5)}))`,
      );
      swap('vertexShader', '#include <common>', '#include <common>\nvarying float vTrim;');
      swap(
        'vertexShader',
        'vec3 transformed =',
        `vTrim = position.z < 0. ? 1. : smoothstep(.98, 1.5, min(${far.join(', ')}) / ${LID});
        vec3 transformed =`,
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
