#!/usr/bin/env bash
# bash smooth.sh <id>: does every picture move, and does any one jump? Also makes a sheet with one picture per 0.8 s.
export PATH="/c/Programmierung/tools/node-v22.24.0-win-x64:/c/Programmierung/tools/ffmpeg-9.1-essentials_build/bin:$PATH"
cd "$(dirname "$0")"
ffprobe -v error -show_entries stream=codec_type,width,height,avg_frame_rate,nb_frames,duration -of csv=p=0 build/$1.mp4
ffmpeg -hide_banner -loglevel error -y -i build/$1.mp4 -vf "fps=1.25,scale=240:-2,tile=8x3:padding=4" -frames:v 1 build/$1-film.jpg
ffmpeg -hide_banner -loglevel error -i build/$1.mp4 -an -vf "scale=360:-2:flags=area,format=gray,tblend=all_mode=difference,signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=-" -f null - |
  node -e "
const v=[...require('fs').readFileSync(0,'utf8').matchAll(/YAVG=([\d.e+-]+)/g)].map(m=>+m[1]);
const still=v.filter(x=>x<0.012).length;
const jump=v.map((x,i)=>{const n=[v[i-2],v[i-1],v[i+1],v[i+2]].filter(y=>y!==undefined).sort((a,b)=>a-b);return [((i+1)/60).toFixed(2),x,x/(n[n.length-1]+0.15)]}).filter(j=>j[2]>1.8);
console.log('$1: pictures',v.length+1,'| unchanged',still,'| jumps',jump.length,jump.slice(0,12).map(j=>j[0]+'s '+j[1].toFixed(2)+' x'+j[2].toFixed(1)).join(', '));"
