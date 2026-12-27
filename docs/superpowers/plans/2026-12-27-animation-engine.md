# Plan: animation engine per channel

Spec: `docs/superpowers/specs/2026-12-27-animation-engine-design.md`

- [x] Setting, engine list and tests (`packages/pipeline/animation/config.ts`)
- [x] Scene time and shot times, all scenes moved to it
- [x] Three.js stage moved from Last One Running to `packages/pipeline/animation/three/`
- [x] `npm run animation`, `episode:animate`, engine-aware `episode:build`
- [x] Motion check in QA
- [x] Blender scripts read rate and poses from `animation.json`
- [x] Real renders: Remotion, Three.js with captions, drawn film, Clanker with stand-in clips
- [ ] First real render of Clanker, Clay Thieves and Paper Mishap at 60 fps on the computer with Blender
