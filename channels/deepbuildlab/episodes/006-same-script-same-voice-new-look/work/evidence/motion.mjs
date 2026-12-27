#!/usr/bin/env node
/**
 * How does a film move? Average brightness change (0 to 255) from picture to picture, in the area
 * between headline and captions. Usage: node motion.mjs <name=film.mp4> ...
 */
import { spawnSync } from 'node:child_process';

const quantile = (list, q) => [...list].sort((a, b) => a - b)[Math.floor(q * (list.length - 1))];
const report = {};
for (const arg of process.argv.slice(2)) {
  const [name, file] = arg.split('=');
  const { stdout } = spawnSync('ffmpeg', [
    ...['-hide_banner', '-loglevel', 'error', '-i', file, '-an', '-vf'],
    'crop=1080:1000:0:560,scale=270:-2:flags=area,format=gray,tblend=all_mode=difference,signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=-',
    ...['-f', 'null', '-'],
  ], { encoding: 'utf8', maxBuffer: 1 << 28 });
  // The first value has no picture before it.
  const v = [...stdout.matchAll(/YAVG=([\d.e+-]+)/g)].map((m) => Number(m[1])).slice(1);
  const jumps = v.flatMap((x, i) => {
    const near = [v[i - 2], v[i - 1], v[i + 1], v[i + 2]].filter((y) => y !== undefined);
    return x > 1 && x > 3 * (Math.max(...near) + 0.15) ? [Number(((i + 1) / 60).toFixed(2))] : [];
  });
  report[name] = {
    pictures: v.length + 1,
    unchanged: v.filter((x) => x < 0.012).length,
    median: quantile(v, 0.5),
    p90: quantile(v, 0.9),
    biggest: Math.max(...v),
    hardCuts: jumps,
    calmShare: Number((v.filter((x) => x < 0.5).length / v.length).toFixed(2)),
  };
}
console.log(JSON.stringify(report, null, 1));
