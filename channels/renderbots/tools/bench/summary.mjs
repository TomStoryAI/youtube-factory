#!/usr/bin/env node
// Collects run folders into the evidence file of an episode.
// Usage: node tools/bench/summary.mjs <out.json> <run dir> [<run dir> ...]
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = sorted.length >> 1;
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
};

const [out, ...dirs] = process.argv.slice(2);
const runs = dirs.map((dir) => {
  const run = JSON.parse(readFileSync(join(dir, 'run.json'), 'utf8'));
  const script = ['build.py', 'build.sculta'].map((f) => join(dir, f)).find((f) => existsSync(f));
  return { ...run, codeBytes: statSync(script).size };
});
const summary = {};
for (const tool of ['blender', 'sculta']) {
  const own = runs.filter((run) => run.tool === tool);
  const mid = (key) => median(own.map((run) => run[key]));
  summary[tool] = {
    runs: own.length,
    seconds: Math.round(mid('wallMs') / 1000),
    outputTokens: mid('outputTokens'),
    costUsd: Number(mid('costUsd').toFixed(2)),
    codeKb: Number((mid('codeBytes') / 1000).toFixed(1)),
    checks: own.map((run) => `${run.pass}/${run.total}`),
  };
}
writeFileSync(out, `${JSON.stringify({ measuredAt: '2026-12-23', summary, runs }, null, 2)}\n`);
console.log(JSON.stringify(summary, null, 2));
