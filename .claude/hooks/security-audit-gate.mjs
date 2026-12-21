#!/usr/bin/env node
/**
 * Security audit gate before `git push`.
 *
 * Claude Code PreToolUse hook (matcher: Bash|PowerShell).
 * Blocks any `git push` unless a passed security audit is recorded for the
 * current HEAD commit. After running the security-review skill and fixing
 * findings, mark the current HEAD as audited:
 *
 *   node .claude/hooks/security-audit-gate.mjs --pass
 *
 * The marker lives in the git dir (never committed) and is bound to the HEAD
 * SHA, so any new commit invalidates it and requires a fresh review.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

function git(args) {
  return execFileSync('git', args, {
    cwd: repoRoot,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();
}

function currentHead() {
  try {
    return git(['rev-parse', 'HEAD']);
  } catch {
    return null;
  }
}

function markerPath() {
  return path.join(git(['rev-parse', '--absolute-git-dir']), 'security-audit.json');
}

function readMarker() {
  try {
    return JSON.parse(fs.readFileSync(markerPath(), 'utf8'));
  } catch {
    return null;
  }
}

function markPass() {
  const head = currentHead();
  if (!head) {
    console.error('Cannot record audit: not inside a git repository with a HEAD commit.');
    process.exit(1);
  }
  const marker = { head, passedAt: new Date().toISOString() };
  fs.writeFileSync(markerPath(), `${JSON.stringify(marker, null, 2)}\n`, 'utf8');
  console.log(
    `Security audit recorded as passed for HEAD ${head.slice(0, 12)}. Push is allowed for this HEAD.`,
  );
}

function revoke() {
  try {
    fs.unlinkSync(markerPath());
  } catch {
    // no marker
  }
  console.log('Security audit marker removed.');
}

function status() {
  const head = currentHead();
  const marker = readMarker();
  if (!head) {
    console.log('Not a git repository with a HEAD commit.');
    return;
  }
  if (marker && marker.head === head) {
    console.log(
      `PASSED for HEAD ${head.slice(0, 12)} (recorded ${marker.passedAt}). Push allowed.`,
    );
  } else if (marker) {
    console.log(
      `STALE: marker is for HEAD ${String(marker.head).slice(0, 12)}, current HEAD is ${head.slice(0, 12)}. Push blocked.`,
    );
  } else {
    console.log(`NOT AUDITED: no marker for HEAD ${head.slice(0, 12)}. Push blocked.`);
  }
}

const VALUE_FLAGS = new Set([
  '-C',
  '-c',
  '--git-dir',
  '--work-tree',
  '--namespace',
  '--super-prefix',
  '--config-env',
]);
const SHELLS = new Set(['bash', 'sh', 'zsh', 'pwsh', 'powershell', 'cmd']);
const WRAPPERS = new Set(['env', 'sudo', 'time', 'command']);
const SHELL_KEYWORDS = new Set(['if', 'then', 'elif', 'else', 'while', 'until', 'do', '!']);

function tokenize(segment) {
  const matches = segment.match(/"[^"]*"|'[^']*'|[^\s]+/g) || [];
  return matches.map((t) => t.replace(/^["']|["']$/g, ''));
}

function tokensAreGitPush(rawTokens, depth = 0) {
  if (depth > 4) return false;
  const tokens = rawTokens;
  let i = 0;
  while (i < tokens.length) {
    const token = tokens[i];
    if (/^[A-Za-z_][A-Za-z0-9_]*=/.test(token) || SHELL_KEYWORDS.has(token.toLowerCase())) {
      i++;
      continue;
    }
    break;
  }
  while (i < tokens.length && WRAPPERS.has(tokens[i].toLowerCase())) {
    i++;
    while (i < tokens.length && tokens[i].startsWith('-')) i++;
    while (i < tokens.length && /^[A-Za-z_][A-Za-z0-9_]*=/.test(tokens[i])) i++;
  }
  if (i >= tokens.length) return false;
  const exe = path
    .basename(tokens[i])
    .replace(/\.exe$/i, '')
    .toLowerCase();
  if (SHELLS.has(exe)) {
    // Handle wrappers like: bash -lc "git push origin main" or cmd /c "git push"
    const rest = tokens
      .slice(i + 1)
      .filter((t) => !/^[-/]/.test(t))
      .join(' ');
    return isGitPushCommand(rest, depth + 1);
  }
  if (exe === 'xargs') {
    let j = i + 1;
    while (j < tokens.length && tokens[j].startsWith('-')) {
      if (/^-(n|I|L|P|d|s|E|a)$/.test(tokens[j])) j++;
      j++;
    }
    return tokensAreGitPush(tokens.slice(j), depth + 1);
  }
  if (exe !== 'git') return false;
  i++;
  while (i < tokens.length && tokens[i].startsWith('-')) {
    const flag = tokens[i];
    if (
      (flag === '-c' || flag === '--config-env') &&
      /alias\.[^=]+=.*\bpush\b/i.test(tokens[i + 1] ?? '')
    ) {
      return true;
    }
    if (VALUE_FLAGS.has(flag)) i++;
    i++;
  }
  return i < tokens.length && tokens[i].toLowerCase() === 'push';
}

function segmentIsGitPush(segment) {
  const seg = segment.trim();
  if (!seg) return false;
  return tokensAreGitPush(tokenize(seg));
}

function splitSegments(command) {
  let s = String(command);
  // Command substitutions run as their own commands; inline them as segments.
  s = s.replace(/\$\(([^()]*)\)/g, (_m, inner) => ` ; ${inner} ; `);
  s = s.replace(/`([^`]*)`/g, (_m, inner) => ` ; ${inner} ; `);
  const segments = [];
  let cur = '';
  let quote = null;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (quote) {
      cur += ch;
      if (ch === quote && s[i - 1] !== '\\') quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      cur += ch;
      continue;
    }
    if (ch === '(' || ch === ')' || ch === '{' || ch === '}') {
      segments.push(cur);
      cur = '';
      continue;
    }
    if (ch === '\n' || ch === '\r' || ch === ';' || ch === '|') {
      if (ch === '|' && s[i + 1] === '|') i++;
      segments.push(cur);
      cur = '';
      continue;
    }
    if (ch === '&') {
      if (s[i + 1] === '&') {
        i++;
        segments.push(cur);
        cur = '';
        continue;
      }
      const prev = s[i - 1] ?? '';
      const next = s[i + 1] ?? '';
      if (prev === '>' || next === '>' || prev === '|') {
        cur += ch;
        continue;
      }
      segments.push(cur);
      cur = '';
      continue;
    }
    cur += ch;
  }
  segments.push(cur);
  return segments;
}

export function isGitPushCommand(command, depth = 0) {
  if (depth > 4) return false;
  return splitSegments(command).some(segmentIsGitPush);
}

function hookMode() {
  let raw = '';
  try {
    raw = fs.readFileSync(0, 'utf8');
  } catch {
    process.exit(0);
  }
  let input;
  try {
    input = JSON.parse(raw);
  } catch {
    process.exit(0);
  }
  if (input.tool_name !== 'Bash' && input.tool_name !== 'PowerShell') process.exit(0);
  const command = input.tool_input?.command || '';
  if (!isGitPushCommand(command)) process.exit(0);

  const head = currentHead();
  if (!head) process.exit(0); // no commits yet: nothing to audit or push

  const marker = readMarker();
  if (marker && marker.head === head) process.exit(0); // audit passed for this HEAD

  const short = head.slice(0, 12);
  const reason =
    `Security audit required before git push. No passed audit is recorded for HEAD ${short}.\n` +
    `Steps:\n` +
    `1. Run the security-review skill on the pending changes (Skill tool, skill: "security-review").\n` +
    `2. Fix confirmed findings, run npm test, and commit. If HEAD changes, re-run the review on the final HEAD.\n` +
    `3. Record the passed audit for this HEAD: node .claude/hooks/security-audit-gate.mjs --pass\n` +
    `4. Retry the git push.`;

  console.log(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: 'PreToolUse',
        permissionDecision: 'deny',
        permissionDecisionReason: reason,
      },
    }),
  );
}

const invokedDirectly =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (invokedDirectly) {
  const args = process.argv.slice(2);
  if (args.includes('--pass')) markPass();
  else if (args.includes('--revoke')) revoke();
  else if (args.includes('--status')) status();
  else hookMode();
}
