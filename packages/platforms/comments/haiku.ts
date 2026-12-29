import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { claudePath } from './helper';

export interface HaikuAnswer {
  output: unknown;
  costUsd: number;
}

export type AskHaiku = (input: {
  system: string;
  input: string;
  schema: object;
}) => Promise<HaikuAnswer>;

// Claude Code needs these to start and to find its login. Everything else in our environment stays here.
const PASSED_ON = [
  ...['PATH', 'SYSTEMROOT', 'SYSTEMDRIVE', 'COMSPEC', 'WINDIR', 'TEMP', 'TMP', 'PROGRAMDATA'],
  ...['USERPROFILE', 'HOMEDRIVE', 'HOMEPATH', 'APPDATA', 'LOCALAPPDATA', 'HOME', 'USER', 'LANG'],
  ...['XDG_CONFIG_HOME', 'HTTPS_PROXY', 'HTTP_PROXY', 'NO_PROXY'],
];

export function closedEnv(env: NodeJS.ProcessEnv = process.env): NodeJS.ProcessEnv {
  return Object.fromEntries(
    Object.entries(env).filter(([name]) => PASSED_ON.includes(name.toUpperCase())),
  );
}

export function closedArgs(promptFile: string, schema: object): string[] {
  return [
    ...['-p', '--model', 'haiku', '--tools=', '--strict-mcp-config', '--safe-mode', '--no-chrome'],
    ...['--no-session-persistence', '--output-format', 'json', '--system-prompt-file', promptFile],
    ...['--json-schema', JSON.stringify(schema)],
  ];
}

/**
 * One question to Haiku that can end in text and in nothing else: no tools, no settings, an empty folder, none of our environment.
 * The stranger's text goes in by stdin, so nothing in it can become a command.
 */
export const askClosedHaiku: AskHaiku = ({ system, input, schema }) => {
  const dir = mkdtempSync(join(tmpdir(), 'comment-draft-'));
  const promptFile = join(dir, 'persona.txt');
  writeFileSync(promptFile, system, { mode: 0o600 });
  return new Promise<HaikuAnswer>((done, fail) => {
    const child = spawn(claudePath(), closedArgs(promptFile, schema), {
      cwd: dir,
      env: closedEnv(),
      windowsHide: true,
    });
    const timer = setTimeout(() => child.kill(), 60_000);
    let out = '';
    child.stdout.on('data', (chunk) => {
      out += String(chunk);
    });
    child.stderr.resume();
    child.stdin.on('error', () => {});
    child.on('error', (error) => {
      clearTimeout(timer);
      fail(new Error(`Claude Code does not start (${error.message})`));
    });
    child.on('close', () => {
      clearTimeout(timer);
      try {
        const answer = JSON.parse(out) as Record<string, unknown>;
        if (answer.is_error || !answer.structured_output)
          return fail(new Error(`Haiku: ${String(answer.result ?? 'no answer').slice(0, 200)}`));
        done({
          output: answer.structured_output,
          costUsd: Number(answer.total_cost_usd ?? 0) || 0,
        });
      } catch {
        fail(new Error('Haiku gave no readable answer'));
      }
    });
    child.stdin.end(input);
  }).finally(() => {
    try {
      rmSync(dir, { recursive: true, force: true });
    } catch {
      // Windows may still hold the folder for a moment; it contains only the public persona.
    }
  });
};
