import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseClaudeJson, summarize, writeSandboxes } from './measure-context.mjs';

describe('parseClaudeJson', () => {
  it('ignores warning lines and reads the last JSON line with usage.input_tokens', () => {
    const stdout = [
      'npm warn something noisy',
      '{"type":"result","usage":{"input_tokens":10,"output_tokens":1}}',
      '{"type":"result","duration_ms":1234,"total_cost_usd":0.001,"result":"OK","usage":{"input_tokens":420,"output_tokens":7},"modelUsage":{"deepseek-flash[1m]":{}}}',
      '',
    ].join('\n');
    expect(parseClaudeJson(stdout)).toEqual({
      inputTokens: 420,
      outputTokens: 7,
      costUsd: 0.001,
      model: 'deepseek-flash[1m]',
      durationMs: 1234,
    });
  });

  it('throws when no usage JSON line is present', () => {
    expect(() => parseClaudeJson('only warnings\nno json')).toThrow(/usage\.input_tokens/);
  });
});

describe('summarize', () => {
  it('computes deltaInputTokens = fat.inputTokens - thin.inputTokens', () => {
    const report = summarize({
      thin: { inputTokens: 1200, claudeMdBytes: 180, wikiPages: 3 },
      fat: { inputTokens: 4567, claudeMdBytes: 12000 },
      measuredAt: '2026-12-21T18:00:00.000Z',
      model: 'deepseek-flash[1m]',
      prompt: 'Reply with the single word OK.',
    });
    expect(report.deltaInputTokens).toBe(3367);
    expect(report.thin).toEqual({ inputTokens: 1200, claudeMdBytes: 180, wikiPages: 3 });
    expect(report.fat).toEqual({ inputTokens: 4567, claudeMdBytes: 12000 });
    expect(report.caveat).toBe(
      'Same prompt, same CLI/model; delta = cost of extra CLAUDE.md text per request.',
    );
  });
});

describe('writeSandboxes', () => {
  it('writes CLAUDE.md and wiki files in both sandboxes with the fat CLAUDE.md larger', () => {
    const root = mkdtempSync(join(tmpdir(), 'measure-sandbox-'));
    try {
      const repoRoot = join(root, 'repo');
      const repoWiki = join(repoRoot, 'wiki');
      const channelFactory = join(repoRoot, 'channels', 'pumper-papst', 'docs', 'wiki', 'factory');
      mkdirSync(repoWiki, { recursive: true });
      mkdirSync(channelFactory, { recursive: true });
      writeFileSync(
        join(repoWiki, 'index.md'),
        '# Index\n\n* [Hooks](hooks.md)\n* [Context](context-und-token-sparen.md)\n',
      );
      writeFileSync(join(repoWiki, 'hooks.md'), '# Hooks\n\nHook research and patterns.\n');
      writeFileSync(
        join(channelFactory, 'marketing-100k.md'),
        '# Marketing\n\nRetention and series.\n',
      );
      writeFileSync(
        join(repoWiki, 'context-und-token-sparen.md'),
        '# Context\n\nRead only the page you need.\n',
      );

      const thinDir = join(root, 'thin');
      const fatDir = join(root, 'fat');
      const sizes = writeSandboxes({ thinDir, fatDir, repoRoot });

      for (const dir of [thinDir, fatDir]) {
        expect(existsSync(join(dir, 'CLAUDE.md'))).toBe(true);
        expect(existsSync(join(dir, 'wiki', 'index.md'))).toBe(true);
        expect(existsSync(join(dir, 'wiki', 'hooks.md'))).toBe(true);
        expect(existsSync(join(dir, 'wiki', 'marketing-100k.md'))).toBe(true);
        expect(existsSync(join(dir, 'wiki', 'context-und-token-sparen.md'))).toBe(true);
      }

      const thinClaude = readFileSync(join(thinDir, 'CLAUDE.md'), 'utf8');
      const fatClaude = readFileSync(join(fatDir, 'CLAUDE.md'), 'utf8');
      expect(thinClaude).toContain('wiki/index.md');
      expect(thinClaude).toMatch(/Read only the page you need/);
      expect(fatClaude.length).toBeGreaterThan(thinClaude.length);
      expect(fatClaude).toContain('Hook research and patterns.');
      expect(sizes.thinClaudeMdBytes).toBe(statSync(join(thinDir, 'CLAUDE.md')).size);
      expect(sizes.fatClaudeMdBytes).toBe(statSync(join(fatDir, 'CLAUDE.md')).size);
      expect(sizes.wikiPages).toBe(3);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
