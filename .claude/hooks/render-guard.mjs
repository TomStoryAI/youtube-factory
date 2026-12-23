#!/usr/bin/env node
/**
 * Render guard: no Blender outside the overload guard.
 *
 * Claude Code PreToolUse hook (matcher: Bash|PowerShell). On 2026-12-22 a dozen Blenders started
 * side by side took the whole computer down. `channels/pysio/tools/blender/guard.py` limits how many
 * run at once on the machine; this hook blocks commands that start blender.exe directly and so
 * go around that limit.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const EXE = String.raw`(?:[^\s"'|;&(){}]*[\\/])?blender(?:\.exe)?`;
// At the start of a command, after an operator, or behind something that starts programs.
const START = String.raw`(?:^|[\n;|&({]|\b(?:start-process(?:\s+-filepath)?|start|nohup|exec|time|env|then|do|else|cmd(?:\.exe)?\s+/c|-l?c)\s)`;
const DIRECT = new RegExp(`${START}\\s*&?\\s*["']*${EXE}["']*(?=$|[\\s;|&)}])`, 'i');
// The path kept in a variable and started later: $B='...\blender.exe'; Start-Process $B
const VARIABLE = new RegExp(`\\$?(\\w+)\\s*=\\s*["']?${EXE}["']?(?=$|[\\s;|&)}])`, 'gi');

export function startsBlenderDirectly(command) {
  const text = String(command);
  if (DIRECT.test(text)) return true;
  for (const [, name] of text.matchAll(VARIABLE)) {
    const use = new RegExp(`${START}\\s*&?\\s*["']?\\$\\{?${name}\\b`, 'i');
    if (use.test(text)) return true;
  }
  return false;
}

function hookMode() {
  let input;
  try {
    input = JSON.parse(fs.readFileSync(0, 'utf8'));
  } catch {
    process.exit(0);
  }
  if (input.tool_name !== 'Bash' && input.tool_name !== 'PowerShell') process.exit(0);
  if (!startsBlenderDirectly(input.tool_input?.command || '')) process.exit(0);
  console.log(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: 'PreToolUse',
        permissionDecision: 'deny',
        permissionDecisionReason:
          'Blender must not be started directly: too many at once crashed this computer.\n' +
          'Use the overload guard instead (same arguments, waits for a free place):\n' +
          '  cd channels/pysio/tools/blender\n' +
          '  ../../.cache/venv/Scripts/python.exe guard.py blender -b --factory-startup -P SCRIPT.py -- ARGS\n' +
          'Whole scenes: kit.py (already guarded). What is free: guard.py status',
      },
    }),
  );
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) hookMode();
