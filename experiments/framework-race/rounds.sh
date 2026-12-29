#!/usr/bin/env bash
# Two timed rounds, one clip at a time, in opposite order. Nothing else should run meanwhile.
cd "$(dirname "$0")"
for id in canvas p5 pixi gsap remotion three babylon glsl; do bash race.sh $id film; done
mkdir -p results/round1 && mv results/{canvas,p5,pixi,gsap,remotion,three,babylon,glsl}.json results/round1/
for id in glsl babylon three remotion gsap pixi p5 canvas; do bash race.sh $id film; done
mkdir -p results/round2 && mv results/{canvas,p5,pixi,gsap,remotion,three,babylon,glsl}.json results/round2/
echo ALL DONE
