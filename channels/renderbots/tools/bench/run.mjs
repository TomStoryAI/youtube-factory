#!/usr/bin/env node
// Gives Claude the same task once with Blender and once with Sculta and
// records time, tokens and the measured result.
// Usage: node tools/bench/run.mjs --out <dir> --sculta <package dir> [--rounds 3]
import { spawn } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { checkParts, readGlb } from './check-glb.mjs';

const { values } = parseArgs({
  options: {
    out: { type: 'string' },
    sculta: { type: 'string' },
    rounds: { type: 'string', default: '3' },
    python: { type: 'string', default: 'E:/Python/python.exe' },
    model: { type: 'string', default: 'claude-opus-5-6' },
    effort: { type: 'string', default: 'medium' },
  },
});
if (!values.out || !values.sculta) throw new Error('--out and --sculta are required');
const here = import.meta.dirname;
const out = resolve(values.out);
const sculta = resolve(values.sculta).replaceAll('\\', '/');
const guard = resolve(here, '../../../pysio/tools/blender/guard.py').replaceAll('\\', '/');
const task = readFileSync(join(here, 'task.md'), 'utf8');

const TOOLS = {
  blender: `Use Blender 4.5 without a window. Write a Python script and run it with exactly this command (never start Blender in another way):
"${values.python}" "${guard}" blender -b --factory-startup --python build.py`,
  sculta: `Use Sculta, a small 3D modelling engine. Its guide is SCULTA.md in this folder. Write a script and run it with:
node "${sculta}/bin/sculta.mjs" eval --strict --scene --out machine.glb build.sculta`,
};

function claude(dir, prompt) {
  // Sessions hand their own settings to child processes; a fair run needs none of them.
  const env = Object.fromEntries(
    Object.entries(process.env).filter(
      ([k]) => !/^(CLAUDE|ANTHROPIC_(DEFAULT|MODEL|SMALL))/.test(k),
    ),
  );
  const args = [
    '-p',
    '--model',
    values.model,
    '--effort',
    values.effort,
    '--output-format',
    'json',
    '--setting-sources',
    'project',
    '--strict-mcp-config',
    '--allowedTools',
    'Bash,Read,Write,Edit',
  ];
  return new Promise((done, fail) => {
    const child = spawn('claude', args, { cwd: dir, env, windowsHide: true });
    let stdout = '';
    let stderr = '';
    const timer = setTimeout(() => child.kill(), 15 * 60_000);
    child.stdout.on('data', (d) => (stdout += d));
    child.stderr.on('data', (d) => (stderr += d));
    child.on('error', fail);
    child.on('close', () => {
      clearTimeout(timer);
      const line = stdout.trim().split(/\r?\n/).at(-1);
      try {
        done(JSON.parse(line));
      } catch {
        fail(new Error(`no result: ${stderr.slice(-400)} ${stdout.slice(-400)}`));
      }
    });
    child.stdin.end(prompt);
  });
}

async function one(tool, rep) {
  const dir = join(out, `${tool}-${rep}`);
  mkdirSync(dir, { recursive: true });
  if (tool === 'sculta') copyFileSync(join(sculta, 'SKILL.md'), join(dir, 'SCULTA.md'));
  const started = Date.now();
  const result = await claude(dir, `${task}\n${TOOLS[tool]}\n`);
  const wallMs = Date.now() - started;
  const glb = join(dir, 'machine.glb');
  let check = { pass: 0, total: 44, failed: ['no machine.glb'], extra: [] };
  if (existsSync(glb)) {
    try {
      check = checkParts(readGlb(readFileSync(glb)));
    } catch (error) {
      check.failed = [String(error)];
    }
  }
  const run = {
    tool,
    rep,
    wallMs,
    apiMs: result.duration_api_ms,
    turns: result.num_turns,
    outputTokens: result.usage?.output_tokens,
    costUsd: result.total_cost_usd,
    models: Object.keys(result.modelUsage ?? {}),
    isError: result.is_error,
    ...check,
  };
  writeFileSync(join(dir, 'run.json'), JSON.stringify(run, null, 2));
  console.log(JSON.stringify(run));
  return run;
}

const runs = [];
for (let rep = 1; rep <= Number(values.rounds); rep++) {
  // One of each at a time: the same network and load for both, one Blender only.
  runs.push(...(await Promise.all([one('blender', rep), one('sculta', rep)])));
}
writeFileSync(
  join(out, 'runs.json'),
  JSON.stringify({ model: values.model, effort: values.effort, runs }, null, 2),
);
