import { type ChildProcess, spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { commentsVoiceFile } from '../paths';
import type { CommentPlatform } from '../stats/types';
import { appendCost, totalCostUsd } from './history';
import { commentsPaths } from './paths';

export interface SuggestionComment {
  platform: CommentPlatform;
  id: string;
  author: string;
  text: string;
  videoTitle: string;
}

export interface SuggestionCacheEntry {
  text: string;
  generatedAt: string;
  model: string;
}

export interface ClaudeRunOutput {
  result: string;
  structuredOutput?: unknown;
  totalCostUsd: number;
  model: string;
}

export type RunClaude = (input: {
  model: string;
  systemPrompt: string;
  userInput: string;
}) => Promise<ClaudeRunOutput>;

export interface SuggestOptions {
  channelName: string;
  root?: string;
  comments: SuggestionComment[];
  regenerateKeys?: string[];
  wikiDir?: string;
  /** Default: COMMENTS_SUGGEST_MODEL or deepseek-flash. */
  model?: string;
  /** Override the suggestion CLI; default is the deepseek wrapper (see resolveSuggestCliPath). */
  claudePath?: string;
  runClaude?: RunClaude;
  now?: () => Date;
  timeoutMs?: number;
}

export interface SuggestResult {
  suggestions: Record<string, string>;
  errors: Record<string, string>;
  generatedCount: number;
  costUsd: number;
  costTotalUsd: number;
}

export interface ParsedSuggestions {
  suggestions: Record<string, string>;
  errors: Record<string, string>;
}

const MAX_SUGGESTION_CHARS = 220;
const DEFAULT_TIMEOUT_MS = 120_000;
const DEFAULT_SUGGEST_MODEL = 'deepseek-flash';
const WINDOWS_POWERSHELL = 'powershell.exe';

const REPLY_SCHEMA = {
  type: 'object',
  properties: {
    replies: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          key: { type: 'string' },
          text: { type: 'string' },
        },
        required: ['key', 'text'],
        additionalProperties: false,
      },
    },
  },
  required: ['replies'],
  additionalProperties: false,
};

export function defaultSuggestCliPath(
  platform: NodeJS.Platform = process.platform,
  home: string = homedir(),
): string {
  if (platform === 'win32') {
    const ps1 = join(home, '.claude', 'deepseek.ps1');
    if (existsSync(ps1)) return ps1;
  }
  return 'deepseek';
}

export function resolveSuggestCliPath(
  options: {
    cliPath?: string;
    env?: NodeJS.ProcessEnv;
    platform?: NodeJS.Platform;
    home?: string;
  } = {},
): string {
  const env = options.env ?? process.env;
  return (
    options.cliPath ??
    env.DEEPSEEK_CLI_PATH ??
    env.CLAUDE_CLI_PATH ??
    defaultSuggestCliPath(options.platform, options.home)
  );
}

export interface SuggestCliInvocation {
  command: string;
  args: string[];
}

// Windows PowerShell 5.1 wraps arguments containing spaces in quotes but does not escape
// embedded double quotes when forwarding to a native executable. Backslash-escaped quotes
// survive the wrapper and are decoded back to plain quotes by the executable.
function escapePowerShellNativeArg(value: string): string {
  return value.replace(/"/g, '\\"');
}

export function buildSuggestCliInvocation(input: {
  cliPath: string;
  model: string;
  systemPromptFile: string;
  platform?: NodeJS.Platform;
}): SuggestCliInvocation {
  const platform = input.platform ?? process.platform;
  const viaPowerShell = platform === 'win32' && /\.ps1$/i.test(input.cliPath);
  const schema = JSON.stringify(REPLY_SCHEMA);
  const args = [
    '-p',
    '--output-format',
    'json',
    '--model',
    input.model,
    '--tools=',
    '--strict-mcp-config',
    '--no-session-persistence',
    '--system-prompt-file',
    input.systemPromptFile,
    '--json-schema',
    viaPowerShell ? escapePowerShellNativeArg(schema) : schema,
  ];
  if (viaPowerShell) {
    return {
      command: WINDOWS_POWERSHELL,
      args: ['-NoProfile', '-File', input.cliPath, ...args],
    };
  }
  return { command: input.cliPath, args };
}

function baseInstructions(channelName: string): string {
  return `Du bist die Stimme des Kanals ${channelName} und antwortest auf Kommentare von Zuschauern unter unseren eigenen Videos.
Schreibe für jeden Kommentar genau eine Antwort auf Deutsch:
- 1 bis 2 Sätze, höchstens 200 Zeichen (für TikTok-Kommentare höchstens 150 Zeichen).
- Beziehe dich auf das, was der Zuschauer geschrieben hat oder auf das Video.
- Keine Emojis, keine Links, keine Eigenwerbung, keine Beleidigungen.
Antworte ausschließlich mit JSON in exakt dieser Form: {"replies":[{"key":"<key>","text":"<Antwort>"}]}
Verwende die keys exakt so, wie sie in der Eingabe stehen.`;
}

export function commentKey(platform: string, id: string): string {
  return `${platform}:${id}`;
}

function stripFrontmatter(markdown: string): string {
  const lines = markdown.split(/\r?\n/);
  if (lines[0]?.trim() !== '---') return markdown;
  const end = lines.findIndex((line, index) => index > 0 && line.trim() === '---');
  if (end === -1) return markdown;
  return lines
    .slice(end + 1)
    .join('\n')
    .trim();
}

function extractSection(markdown: string, heading: string): string | null {
  const lines = markdown.split(/\r?\n/);
  const start = lines.findIndex((line) => {
    const trimmed = line.trim();
    return trimmed === heading || trimmed.startsWith(`${heading} `);
  });
  if (start === -1) return null;
  const out: string[] = [];
  for (let i = start + 1; i < lines.length; i += 1) {
    if (/^##\s/.test(lines[i])) break;
    out.push(lines[i]);
  }
  const text = out.join('\n').trim();
  return text || null;
}

function readOptional(path: string): string | null {
  try {
    return readFileSync(path, 'utf8');
  } catch {
    return null;
  }
}

export interface SystemPromptOptions {
  channelName: string;
  projectRoot?: string;
  wikiDir?: string;
}

export function buildSystemPrompt(options: SystemPromptOptions): string {
  const { channelName, projectRoot = '', wikiDir } = options;
  const parts = [baseInstructions(channelName)];
  if (projectRoot) {
    const voice = readOptional(commentsVoiceFile(projectRoot));
    if (voice) parts.push(stripFrontmatter(voice));
  }
  const wiki = wikiDir ?? join(projectRoot, 'docs/wiki');
  for (const rel of ['voice/tone.md', 'voice/comment-format.md', 'rules/avoid.md']) {
    const raw = readOptional(join(wiki, rel));
    if (raw) parts.push(stripFrontmatter(raw));
  }
  const ownComments = readOptional(join(wiki, 'factory', 'own-comments.md'));
  if (ownComments) {
    const examples = extractSection(stripFrontmatter(ownComments), '## Beispiele aus der Praxis');
    if (examples) parts.push(`Beispiele aus der Praxis:\n${examples}`);
  }
  return parts.join('\n\n');
}

function stripCodeFence(text: string): string {
  const trimmed = text.trim();
  if (!trimmed.startsWith('```')) return trimmed;
  const withoutOpen = trimmed.replace(/^```[a-zA-Z0-9_-]*\s*\n?/, '');
  return withoutOpen.replace(/\n?```\s*$/, '').trim();
}

function invalidOutput(requestedKeys: string[]): ParsedSuggestions {
  const errors: Record<string, string> = {};
  for (const key of requestedKeys) errors[key] = 'Invalid suggestion output';
  return { suggestions: {}, errors };
}

export function parseSuggestions(
  output: ClaudeRunOutput,
  requestedKeys: string[],
): ParsedSuggestions {
  let data: unknown;
  try {
    if (output.structuredOutput !== undefined) {
      data =
        typeof output.structuredOutput === 'string'
          ? JSON.parse(stripCodeFence(output.structuredOutput))
          : output.structuredOutput;
    } else {
      data = JSON.parse(stripCodeFence(output.result));
    }
  } catch {
    return invalidOutput(requestedKeys);
  }
  const replies = (data as { replies?: unknown } | null)?.replies;
  if (!Array.isArray(replies)) return invalidOutput(requestedKeys);

  const byKey: Record<string, string> = {};
  for (const entry of replies) {
    if (!entry || typeof entry !== 'object') continue;
    const { key, text } = entry as { key?: unknown; text?: unknown };
    if (typeof key !== 'string' || typeof text !== 'string') continue;
    const clean = text.trim().slice(0, MAX_SUGGESTION_CHARS);
    if (clean) byKey[key] = clean;
  }

  const suggestions: Record<string, string> = {};
  const errors: Record<string, string> = {};
  for (const key of requestedKeys) {
    if (byKey[key]) suggestions[key] = byKey[key];
    else errors[key] = 'No suggestion returned';
  }
  return { suggestions, errors };
}

function readCache(path: string): Record<string, SuggestionCacheEntry> {
  if (!existsSync(path)) return {};
  try {
    const parsed: unknown = JSON.parse(readFileSync(path, 'utf8'));
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, SuggestionCacheEntry>;
    }
  } catch {
    // corrupt cache: start fresh
  }
  return {};
}

function writeCache(path: string, cache: Record<string, SuggestionCacheEntry>): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${JSON.stringify(cache, null, 2)}\n`);
}

function suggestionsFromCache(
  comments: SuggestionComment[],
  cache: Record<string, SuggestionCacheEntry>,
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const comment of comments) {
    const key = commentKey(comment.platform, comment.id);
    if (cache[key]) out[key] = cache[key].text;
  }
  return out;
}

function runClaudeCli(args: {
  model: string;
  systemPrompt: string;
  userInput: string;
  claudePath: string;
  timeoutMs: number;
}): Promise<ClaudeRunOutput> {
  return new Promise((resolve, reject) => {
    const env = { ...process.env };
    delete env.CLAUDECODE;
    delete env.CLAUDE_CODE_ENTRYPOINT;
    const systemPromptFile = join(tmpdir(), `comments-suggest-${randomUUID()}.txt`);
    writeFileSync(systemPromptFile, args.systemPrompt, { encoding: 'utf8', mode: 0o600 });
    const removePromptFile = () => {
      try {
        unlinkSync(systemPromptFile);
      } catch {
        // best effort cleanup
      }
    };
    const { command, args: cliArgs } = buildSuggestCliInvocation({
      cliPath: args.claudePath,
      model: args.model,
      systemPromptFile,
    });
    let child: ChildProcess;
    try {
      child = spawn(command, cliArgs, {
        env,
        windowsHide: true,
        stdio: ['pipe', 'pipe', 'pipe'],
      });
    } catch (error) {
      removePromptFile();
      reject(error);
      return;
    }
    let stdout = '';
    let stderr = '';
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      child.kill();
      removePromptFile();
      reject(new Error('deepseek CLI timed out'));
    }, args.timeoutMs);
    const finish = (fn: () => void) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      removePromptFile();
      fn();
    };
    child.stdout?.on('data', (chunk) => {
      stdout += String(chunk);
    });
    child.stderr?.on('data', (chunk) => {
      stderr += String(chunk);
    });
    child.on('error', (error) => {
      finish(() => reject(new Error(`deepseek CLI failed: ${error.message}`)));
    });
    child.on('close', (code) => {
      finish(() => {
        if (code !== 0) {
          const detail = (stderr || stdout).trim().slice(0, 500);
          reject(new Error(`deepseek CLI failed (${code}): ${detail}`));
          return;
        }
        try {
          const outer = JSON.parse(stdout) as {
            result?: unknown;
            structured_output?: unknown;
            total_cost_usd?: unknown;
            model?: unknown;
          };
          resolve({
            result: typeof outer.result === 'string' ? outer.result : '',
            structuredOutput: outer.structured_output,
            totalCostUsd: Number(outer.total_cost_usd ?? 0) || 0,
            model: typeof outer.model === 'string' && outer.model ? outer.model : args.model,
          });
        } catch {
          reject(new Error('deepseek CLI returned invalid JSON'));
        }
      });
    });
    child.stdin?.on('error', () => {});
    child.stdin?.end(args.userInput);
  });
}

export async function suggestComments(options: SuggestOptions): Promise<SuggestResult> {
  const paths = commentsPaths(options.root ?? '');
  const now = options.now ?? (() => new Date());
  const model = options.model ?? process.env.COMMENTS_SUGGEST_MODEL ?? DEFAULT_SUGGEST_MODEL;
  const comments = options.comments;

  const cache = readCache(paths.suggestions);
  const openKeys = new Set(comments.map((c) => commentKey(c.platform, c.id)));
  const pruned: Record<string, SuggestionCacheEntry> = {};
  for (const [key, entry] of Object.entries(cache)) {
    if (openKeys.has(key)) pruned[key] = entry;
  }
  const cacheChanged = Object.keys(pruned).length !== Object.keys(cache).length;

  const regenerate = new Set(options.regenerateKeys ?? []);
  const toGenerate = comments.filter((c) => {
    const key = commentKey(c.platform, c.id);
    return !pruned[key] || regenerate.has(key);
  });

  if (toGenerate.length === 0) {
    if (cacheChanged) writeCache(paths.suggestions, pruned);
    return {
      suggestions: suggestionsFromCache(comments, pruned),
      errors: {},
      generatedCount: 0,
      costUsd: 0,
      costTotalUsd: totalCostUsd(paths.cost),
    };
  }

  const requestedKeys = toGenerate.map((c) => commentKey(c.platform, c.id));
  const claudePath = resolveSuggestCliPath({ cliPath: options.claudePath });
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const run =
    options.runClaude ??
    ((input: { model: string; systemPrompt: string; userInput: string }) =>
      runClaudeCli({ ...input, claudePath, timeoutMs }));
  const systemPrompt = buildSystemPrompt({
    channelName: options.channelName,
    projectRoot: options.root ?? '',
    wikiDir: options.wikiDir,
  });
  const userInput = JSON.stringify({
    comments: toGenerate.map((c) => ({
      key: commentKey(c.platform, c.id),
      author: c.author,
      text: c.text,
      videoTitle: c.videoTitle,
    })),
  });

  let output: ClaudeRunOutput;
  try {
    output = await run({ model, systemPrompt, userInput });
  } catch (error) {
    writeCache(paths.suggestions, pruned);
    const message = error instanceof Error ? error.message : String(error);
    const errors: Record<string, string> = {};
    for (const key of requestedKeys) errors[key] = message;
    return {
      suggestions: suggestionsFromCache(comments, pruned),
      errors,
      generatedCount: 0,
      costUsd: 0,
      costTotalUsd: totalCostUsd(paths.cost),
    };
  }

  const parsed = parseSuggestions(output, requestedKeys);
  const generatedAt = now().toISOString();
  for (const [key, text] of Object.entries(parsed.suggestions)) {
    pruned[key] = { text, generatedAt, model: output.model || model };
  }
  writeCache(paths.suggestions, pruned);
  if (output.totalCostUsd > 0) {
    appendCost(paths.cost, {
      ts: generatedAt,
      model,
      count: toGenerate.length,
      costUsd: output.totalCostUsd,
    });
  }

  return {
    suggestions: suggestionsFromCache(comments, pruned),
    errors: parsed.errors,
    generatedCount: Object.keys(parsed.suggestions).length,
    costUsd: output.totalCostUsd,
    costTotalUsd: totalCostUsd(paths.cost),
  };
}
