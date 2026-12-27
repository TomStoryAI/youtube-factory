/** First film for the three engine: it moves, follows the shots of the episode and closes its loop. */
export function threeStarter(id: string): string {
  return `// Film ${id}. Everything is a function of the time t in seconds; the engine asks for every picture.
import * as THREE from 'three';

const TAU = Math.PI * 2;
const COLOURS = [0xffb13b, 0x3fa7ff, 0xff5b4d, 0x3ddc97];

export function film(scene, camera, { episode, seconds }) {
  scene.background = new THREE.Color(0x0d1b2a);
  scene.fog = new THREE.Fog(0x0d1b2a, 14, 34);
  scene.add(new THREE.HemisphereLight(0xbfd8ff, 0x10202f, 1.4));
  const sun = new THREE.DirectionalLight(0xfff1d6, 3.2);
  sun.position.set(5, 9, 7);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  for (const side of ['left', 'bottom']) sun.shadow.camera[side] = -9;
  for (const side of ['right', 'top']) sun.shadow.camera[side] = 9;
  scene.add(sun);

  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(40, 64),
    new THREE.MeshStandardMaterial({ color: 0x16324a, roughness: 0.75 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  // One block per shot, placed on a ring. The block of the current shot rises.
  const shots = episode?.shots.filter((s) => !s.loopBack) ?? [{ start: 0, end: seconds }];
  const blocks = shots.map((shot, i) => {
    const block = new THREE.Mesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshStandardMaterial({ color: COLOURS[i % COLOURS.length], roughness: 0.35 }),
    );
    const angle = (i / shots.length) * TAU;
    block.position.set(Math.sin(angle) * 1.6, 0.5, Math.cos(angle) * 1.6);
    block.castShadow = true;
    block.receiveShadow = true;
    scene.add(block);
    return { block, shot, angle };
  });

  return (t) => {
    // Whole turns only, so that the last picture leads into the first one.
    const turn = (t / seconds) * TAU;
    for (const { block, shot, angle } of blocks) {
      const on =
        THREE.MathUtils.smoothstep(t, shot.start, shot.start + 0.5) *
        (1 - THREE.MathUtils.smoothstep(t, shot.end - 0.5, shot.end));
      block.position.y = 0.5 + on * 1.6;
      block.rotation.set(on * 0.4, angle + turn * 3, 0);
    }
    camera.position.set(Math.sin(turn) * 12, 5.5, Math.cos(turn) * 12);
    camera.lookAt(0, 1.2, 0);
  };
}
`;
}
