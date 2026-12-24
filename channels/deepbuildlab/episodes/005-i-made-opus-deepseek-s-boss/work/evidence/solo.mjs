// Opus alone builds the three briefs, one fresh session each.
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const env = { ...process.env };
for (const k of Object.keys(env)) {
  if (/^(CLAUDECODE$|CLAUDE_CODE_|ANTHROPIC_)/.test(k) && !/OAUTH|API_KEY|AUTH_TOKEN|GIT_BASH/.test(k)) delete env[k];
}
const run = (job) =>
  new Promise((ok) => {
    const t = Date.now();
    const p = spawn(
      'claude',
      ['-p', '--model', 'claude-opus-5-6', '--effort', 'medium', '--output-format', 'json', '--permission-mode', 'acceptEdits', '--allowedTools', 'Bash(node:*)', '--setting-sources', '', '--strict-mcp-config', '--disable-slash-commands'],
      { env, cwd: join(root, 'opus-solo', job) },
    );
    let o = '';
    p.stdout.on('data', (x) => (o += x));
    p.stdin.end('Read BRIEF.md in this folder and do the job.');
    p.on('close', () => {
      try {
        const j = JSON.parse(o);
        ok({ job, sec: Math.round((Date.now() - t) / 1000), costUsd: j.total_cost_usd, turns: j.num_turns, isError: j.is_error, outputTokens: j.usage.output_tokens });
      } catch (e) {
        ok({ job, error: `${e.message} ${o.slice(0, 200)}` });
      }
    });
  });
const out = await Promise.all(['checkout', 'csv', 'cron'].map(run));
writeFileSync(join(root, 'opus-solo', 'runs.json'), JSON.stringify(out, null, 1));
console.log(out);
