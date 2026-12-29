#!/usr/bin/env node
/**
 * What each subagent used, read from its own log. Prints and writes numbers only, never contents.
 *   node measure.mjs <folder with agent-*.jsonl>
 * fresh = text the model read for the first time, cached = the same context read again in later steps.
 */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const folder = process.argv[2];
const NAMES = [
  ['Three.js', 'three'], ['Babylon.js', 'babylon'], ['p5.js', 'p5'], ['PixiJS', 'pixi'],
  ['GSAP with SVG', 'gsap'], ['Remotion', 'remotion'], ['a raw GLSL', 'glsl'], ['plain Canvas 2D', 'canvas'],
];
const runs = readFileSync('build/runs.jsonl', 'utf8').trim().split('\n').map((l) => JSON.parse(l));
const all = {};
for (const file of readdirSync(folder).filter((n) => /^agent-.*\.jsonl$/.test(n))) {
  const lines = readFileSync(join(folder, file), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
  const first = JSON.stringify(lines.find((l) => l.message?.role === 'user')?.message.content ?? '');
  if (!first.includes('comparison of animation frameworks')) continue;
  const id = NAMES.find(([name]) => first.includes(`**${name}`))?.[1];
  // One answer is logged in several lines; the last one has the final count.
  const answers = new Map();
  const tools = {};
  const seen = new Set();
  for (const { message } of lines) {
    if (message?.role !== 'assistant' || !message.usage) continue;
    answers.set(message.id, message.usage);
    for (const part of message.content) {
      if (part.type !== 'tool_use' || seen.has(part.id)) continue;
      seen.add(part.id);
      tools[part.name] = (tools[part.name] ?? 0) + 1;
    }
  }
  const u = [...answers.values()];
  const sum = (key) => u.reduce((n, x) => n + (x[key] ?? 0), 0);
  const context = (x) => x.input_tokens + (x.cache_read_input_tokens ?? 0) + (x.cache_creation_input_tokens ?? 0);
  const minutes = (new Date(lines.at(-1).timestamp) - new Date(lines[0].timestamp)) / 60000;
  const mine = runs.filter((r) => r.id === id && r.mode !== 'film' && new Date(r.at) <= new Date(lines.at(-1).timestamp));
  // Two queued commands may wait at the same time; that minute counts once.
  let until = 0;
  let waited = 0;
  for (const [from, to] of mine
    .map((r) => [Date.parse(r.at) - r.ranMs - r.waitedMs, Date.parse(r.at) - r.ranMs])
    .sort((a, b) => a[0] - b[0])) {
    if (to > until) waited += (to - Math.max(from, until)) / 60000;
    until = Math.max(until, to);
  }
  const code = readdirSync(`clips/${id}`, { recursive: true, encoding: 'utf8' })
    .filter((n) => /\.\w+$/.test(n)).map((n) => readFileSync(join('clips', id, n), 'utf8'));
  all[id] = {
    model: [...new Set(lines.map((l) => l.message?.model).filter(Boolean))].join(),
    outputTokens: sum('output_tokens'),
    freshTokens: sum('input_tokens') + sum('cache_creation_input_tokens'),
    cachedTokens: sum('cache_read_input_tokens'),
    contextAtStart: context(u[0]), contextAtEnd: context(u.at(-1)) + u.at(-1).output_tokens,
    steps: u.length, tools,
    minutes: Number(minutes.toFixed(1)), waitedForLockMinutes: Number(waited.toFixed(1)),
    workMinutes: Number((minutes - waited).toFixed(1)),
    stillRuns: mine.filter((r) => r.mode === 'stills').length, checkRuns: mine.filter((r) => r.mode === 'check').length,
    failedRuns: mine.filter((r) => r.failed).length,
    codeLines: code.reduce((n, c) => n + c.split('\n').length, 0), codeKb: Number((code.reduce((n, c) => n + c.length, 0) / 1024).toFixed(1)),
  };
}
mkdirSync('results', { recursive: true });
writeFileSync('results/agents.json', `${JSON.stringify(all, null, 2)}\n`);
console.table(Object.fromEntries(Object.entries(all).map(([id, { tools, model, ...rest }]) => [id, rest])));
