#!/usr/bin/env node
// Asks AI models for a design: one JSON answer, no tools, no testing.
// Usage: node tools/arena/ask.mjs <task.md> <out dir> [--rounds 3] [--parallel 5]
//        [--effort medium] [--models haiku,sonnet,opus]   also: deepseek, through ~/.claude/deepseek.ps1
//        [--minutes 20] a bot that needs longer counts as failed; effort max can need more than 20
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    rounds: { type: 'string', default: '3' },
    parallel: { type: 'string', default: '5' },
    effort: { type: 'string', default: 'medium' },
    models: { type: 'string', default: 'haiku,sonnet,opus' },
    minutes: { type: 'string', default: '20' },
  },
});
const MODELS = {
  haiku: 'claude-haiku-5-5',
  sonnet: 'claude-sonnet-5-6',
  opus: 'claude-opus-5-6',
  deepseek: 'deepseek-flash[1m]',
};
const LAUNCHER = join(homedir(), '.claude', 'deepseek.ps1');
const task = readFileSync(positionals[0], 'utf8');
const out = resolve(positionals[1]);
mkdirSync(out, { recursive: true });
// An empty folder, so no project notes reach the bots.
const cwd = join(tmpdir(), 'clanker-arena');
mkdirSync(cwd, { recursive: true });
// The DeepSeek launcher sets effort max in the environment; these settings give both sides the same effort.
const same = join(cwd, `effort-${values.effort}.json`);
writeFileSync(same, JSON.stringify({ env: { CLAUDE_CODE_EFFORT_LEVEL: values.effort } }));
const env = Object.fromEntries(
  Object.entries(process.env).filter(([k]) => !/^(CLAUDE|ANTHROPIC_(DEFAULT|MODEL|SMALL))/.test(k)),
);

function ask(model) {
  const other = model.startsWith('deepseek');
  const args = ['-p', '--output-format', 'json'];
  args.push('--settings', same, '--effort', values.effort);
  if (!other) args.push('--model', model);
  // "--tools=" in one piece: PowerShell drops an empty argument, and the bots must have no tools.
  args.push('--setting-sources', 'project', '--strict-mcp-config', '--tools=');
  return new Promise((done, fail) => {
    const shell = ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', LAUNCHER];
    const child = other
      ? spawn('powershell.exe', [...shell, ...args], { cwd, env, windowsHide: true })
      : spawn(process.env.CLAUDE_CLI_PATH ?? 'claude', args, { cwd, env, windowsHide: true });
    let stdout = '';
    let stderr = '';
    // The launcher starts a second program, so the whole family is stopped.
    const stop = () => spawnSync('taskkill', ['/T', '/F', '/PID', String(child.pid)]);
    const timer = setTimeout(stop, Number(values.minutes) * 60_000);
    child.stdout.on('data', (d) => (stdout += d));
    child.stderr.on('data', (d) => (stderr += d));
    child.on('error', fail);
    child.on('close', () => {
      clearTimeout(timer);
      try {
        const result = JSON.parse(stdout.trim().split(/\r?\n/).at(-1));
        if (result.is_error) fail(new Error(String(result.result)));
        else done(result);
      } catch {
        fail(new Error(`no result: ${stderr.slice(-300)} ${stdout.slice(-300)}`));
      }
    });
    child.stdin.end(task);
  });
}

const jobs = [];
for (let rep = 1; rep <= Number(values.rounds); rep++) {
  for (const name of values.models.split(',')) {
    if (!MODELS[name]) throw new Error(`unknown model ${name}`);
    jobs.push({ name, model: MODELS[name], rep });
  }
}

async function worker() {
  for (let job = jobs.shift(); job; job = jobs.shift()) {
    const file = join(out, `${job.name}-${job.rep}.json`);
    // Never ask twice: the first answer counts, good or bad.
    if (existsSync(file)) continue;
    try {
      const result = await ask(job.model);
      const text = String(result.result ?? '');
      let design = null;
      try {
        design = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
      } catch {
        // An unreadable answer is a result too.
      }
      const run = {
        ...job,
        used: Object.keys(result.modelUsage ?? {}),
        costUsd: result.total_cost_usd,
        apiMs: result.duration_api_ms,
        effort: values.effort,
        outputTokens: result.usage?.output_tokens,
        design,
        text,
      };
      writeFileSync(file, `${JSON.stringify(run, null, 1)}\n`);
      console.log(job.name, job.rep, run.used.join(), run.costUsd, design ? 'ok' : 'UNREADABLE');
    } catch (error) {
      process.exitCode = 1;
      console.log(job.name, job.rep, 'FAILED', String(error));
    }
  }
}
await Promise.all(Array.from({ length: Number(values.parallel) }, worker));
