#!/usr/bin/env node
// Which way to build props is cheapest? Four ways, same six props (props.md), real cost per run.
// Usage: node tools/bench/props.mjs --out <dir> --sculta <package dir> [--rounds 2] [--budget 5]
import { execFileSync, spawn } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { readGlb } from './check-glb.mjs';
import { checkProps, TOTAL } from './check-props.mjs';

const { values } = parseArgs({
  options: {
    out: { type: 'string' },
    sculta: { type: 'string' },
    rounds: { type: 'string', default: '2' },
    budget: { type: 'string', default: '5' },
    python: { type: 'string', default: 'E:/Python/python.exe' },
  },
});
if (!values.out || !values.sculta) throw new Error('--out and --sculta are required');
const here = import.meta.dirname;
const out = resolve(values.out);
const sculta = resolve(values.sculta).replaceAll('\\', '/');
const cli = `${sculta}/bin/sculta.mjs`;
const guard = resolve(here, '../../../pysio/tools/blender/guard.py').replaceAll('\\', '/');
const task = readFileSync(join(here, 'props.md'), 'utf8');
const short = readFileSync(join(here, 'sculta-short.md'), 'utf8');
const rounds = Number(values.rounds);

const AGENT = 'Check your own result before you finish, then reply with DONE.';
const ANSWER =
  'Reply with one complete Sculta-Pipe script in a single code block and nothing else. You cannot run it; a program runs it exactly once.';
const WAYS = {
  A: {
    model: 'claude-opus-5-6',
    prompt: `${task}\nUse Blender 4.5 without a window. Write a Python script and run it with exactly this command (never start Blender in another way):\n"${values.python}" "${guard}" blender -b --factory-startup --python build.py\n${AGENT}`,
  },
  B: {
    model: 'claude-opus-5-6',
    guide: true,
    prompt: `${task}\nUse Sculta, a small 3D modelling engine. Its guide is SCULTA.md in this folder. Write a script and run it with:\nnode "${cli}" eval --strict --scene --out props.glb build.sculta\n${AGENT}`,
  },
  C: { model: 'claude-opus-5-6', once: true, prompt: `${short}\n${task}\n${ANSWER}` },
  D: { model: 'claude-sonnet-5-6', once: true, prompt: `${short}\n${task}\n${ANSWER}` },
};
/** No single run may use more than its share, so the whole test stays inside the budget. */
const share = Number(values.budget) / (Object.keys(WAYS).length * rounds);

function claude(dir, way) {
  const env = Object.fromEntries(
    Object.entries(process.env).filter(
      ([k]) => !/^(CLAUDE|ANTHROPIC_(DEFAULT|MODEL|SMALL))/.test(k),
    ),
  );
  const args = ['-p', '--model', way.model, '--effort', 'medium', '--output-format', 'json'];
  args.push('--setting-sources', 'project', '--strict-mcp-config', '--no-session-persistence');
  args.push('--max-budget-usd', share.toFixed(2));
  if (way.once) args.push('--tools=', '--system-prompt', 'You write Sculta-Pipe scripts.');
  else args.push('--allowedTools', 'Bash,Read,Write,Edit');
  return new Promise((done, fail) => {
    const child = spawn('claude', args, { cwd: dir, env, windowsHide: true });
    let stdout = '';
    let stderr = '';
    const timer = setTimeout(() => child.kill(), 10 * 60_000);
    child.stdout.on('data', (d) => (stdout += d));
    child.stderr.on('data', (d) => (stderr += d));
    child.on('error', fail);
    child.on('close', () => {
      clearTimeout(timer);
      try {
        done(JSON.parse(stdout.trim().split(/\r?\n/).at(-1)));
      } catch {
        // Killed or broken: the cost is unknown, so the caller counts the full share.
        done({ is_error: true, subtype: `no result: ${(stderr || stdout).slice(-400)}` });
      }
    });
    child.stdin.end(way.prompt);
  });
}

function runScript(dir, answer) {
  const code = /```[a-z-]*\r?\n([\s\S]*?)```/i.exec(answer)?.[1] ?? answer;
  writeFileSync(join(dir, 'build.sculta'), code);
  try {
    const args = [cli, 'eval', '--strict', '--scene', '--out', 'props.glb', 'build.sculta'];
    execFileSync(process.execPath, args, { cwd: dir, timeout: 60_000, stdio: 'pipe' });
  } catch (error) {
    return String(error.stderr || error.stdout || error.message).slice(0, 600);
  }
}

async function one(name, rep) {
  const way = WAYS[name];
  const dir = join(out, `${name}-${rep}`);
  mkdirSync(dir, { recursive: true });
  if (way.guide) copyFileSync(join(sculta, 'SKILL.md'), join(dir, 'SCULTA.md'));
  const started = Date.now();
  const result = await claude(dir, way);
  const scriptError = way.once ? runScript(dir, result.result ?? '') : undefined;
  const glb = join(dir, 'props.glb');
  let check = { pass: 0, total: TOTAL, failed: ['no props.glb'], extra: [] };
  if (existsSync(glb)) {
    try {
      check = checkProps(readGlb(readFileSync(glb)));
    } catch (error) {
      check.failed = [String(error)];
    }
  }
  const run = {
    way: name,
    rep,
    model: way.model,
    wallMs: Date.now() - started,
    turns: result.num_turns,
    usage: result.usage,
    costUsd: result.total_cost_usd,
    isError: result.is_error,
    subtype: result.subtype,
    scriptError,
    ...check,
  };
  writeFileSync(join(dir, 'run.json'), JSON.stringify(run, null, 2));
  const seconds = Math.round(run.wallMs / 1000);
  console.log(
    `${name}-${rep} $${run.costUsd?.toFixed(3)} ${seconds} s, ${run.turns} turns, ${run.pass}/${run.total}`,
    run.subtype,
    run.failed.join('; '),
    scriptError ?? '',
  );
  return run;
}

const runs = [];
let spent = 0;
for (let rep = 1; rep <= rounds; rep++) {
  for (const name of Object.keys(WAYS)) {
    if (spent + share > Number(values.budget) + 1e-9) {
      console.log(`${name}-${rep} skipped, $${spent.toFixed(2)} spent`);
      continue;
    }
    const run = await one(name, rep);
    spent += run.costUsd ?? share;
    runs.push(run);
  }
}
writeFileSync(join(out, 'runs.json'), JSON.stringify({ spent, runs }, null, 2));
console.log(`spent $${spent.toFixed(2)}`);
