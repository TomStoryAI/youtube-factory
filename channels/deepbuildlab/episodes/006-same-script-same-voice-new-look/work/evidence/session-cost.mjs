#!/usr/bin/env node
/**
 * What did a piece of work in Claude Code cost at API list prices? Reads one local transcript and
 * prints sums only: no prompts, no paths, no session ids.
 *
 *   node session-cost.mjs <transcript.jsonl> [name=<ISO start time> ...]
 *
 * Each name=time opens a phase that lasts until the next one. An answer is counted once by its
 * message id (transcripts repeat lines). Prices: Claude Opus 5.6, platform docs, 2026-12-27.
 */
import { createReadStream } from 'node:fs';
import { createInterface } from 'node:readline';

const PRICE = { input: 4, output: 20, write5m: 5, write1h: 8, read: 0.2 }; // $ per million tokens
const [file, ...marks] = process.argv.slice(2);
const phases = marks.map((m) => ({ name: m.slice(0, m.indexOf('=')), from: m.slice(m.indexOf('=') + 1) }));
const answers = new Map();
const tools = new Map();
const models = new Set();
for await (const line of createInterface({ input: createReadStream(file) })) {
  let row;
  try { row = JSON.parse(line); } catch { continue; }
  if (row.type !== 'assistant' || !row.message?.usage) continue;
  const { id, usage, content, model } = row.message;
  const old = answers.get(id);
  models.add(model);
  if (!old || usage.output_tokens >= old.usage.output_tokens)
    answers.set(id, { at: old && old.at < row.timestamp ? old.at : row.timestamp, usage });
  for (const part of content ?? []) if (part.type === 'tool_use') tools.set(part.id, row.timestamp);
}
const phaseOf = (at) => phases.findLast((p) => at >= p.from)?.name ?? 'before';
const sums = {};
const of = (name) => (sums[name] ??= { answers: 0, toolCalls: 0, input: 0, output: 0, write5m: 0, write1h: 0, read: 0, usd: 0 });
for (const { at, usage: u } of answers.values()) {
  const c = u.cache_creation ?? {};
  const n = { input: u.input_tokens ?? 0, output: u.output_tokens ?? 0, write5m: c.ephemeral_5m_input_tokens ?? 0, write1h: c.ephemeral_1h_input_tokens ?? 0, read: u.cache_read_input_tokens ?? 0 };
  for (const name of [phaseOf(at), 'total']) {
    const s = of(name);
    s.answers++;
    for (const k in n) { s[k] += n[k]; s.usd += (n[k] * PRICE[k]) / 1e6; }
  }
}
for (const at of tools.values()) for (const name of [phaseOf(at), 'total']) of(name).toolCalls++;
for (const s of Object.values(sums)) s.usd = Number(s.usd.toFixed(2));
console.log(JSON.stringify({ models: [...models], price: PRICE, phases: sums }, null, 1));
