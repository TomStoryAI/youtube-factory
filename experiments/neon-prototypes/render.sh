#!/usr/bin/env bash
# bash render.sh <three|p5|gsap> stills 0,1.5   |   bash render.sh <three|p5|gsap> film
export PATH="/c/Programmierung/tools/node-v22.24.0-win-x64:/c/Programmierung/tools/ffmpeg-9.1-essentials_build/bin:$PATH"
cd "$(dirname "$0")" && exec node render.mjs "$@"
