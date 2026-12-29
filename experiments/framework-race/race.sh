#!/usr/bin/env bash
# Puts Node 22 and ffmpeg on the path of this computer, then starts race.mjs.
export PATH="/c/Programmierung/tools/node-v22.24.0-win-x64:/c/Programmierung/tools/ffmpeg-9.1-essentials_build/bin:$PATH"
cd "$(dirname "$0")" && exec node race.mjs "$@"
