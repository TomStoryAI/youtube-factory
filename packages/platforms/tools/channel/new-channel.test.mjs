import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tempDir } from '@youtube-factory/pipeline/testing/temp-dir';
import { describe, expect, it } from 'vitest';

const SCRIPT = resolve(import.meta.dirname, 'new-channel.mjs');
const REPO_ROOT = resolve(import.meta.dirname, '../../../..');
const TEMPLATE = join(REPO_ROOT, 'templates', 'channel');

function tempRepo() {
  const root = tempDir('channel-new-');
  writeFileSync(join(root, 'package.json'), JSON.stringify({ workspaces: ['channels/*'] }));
  mkdirSync(join(root, 'channels'), { recursive: true });
  cpSync(TEMPLATE, join(root, 'templates', 'channel'), { recursive: true });
  return root;
}

function runCli(root, args) {
  return spawnSync(process.execPath, [SCRIPT, ...args], {
    cwd: root,
    env: { ...process.env, YOUTUBE_FACTORY_ROOT: root },
    encoding: 'utf8',
  });
}

describe('channel:new', () => {
  it('creates a renderable channel scaffold from the template', () => {
    const root = tempRepo();
    const result = runCli(root, [
      'demo-channel',
      'Demo Channel',
      '--language',
      'fr',
      '--handle',
      '@demohandle',
    ]);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain('npm install');
    expect(result.stdout).toContain('cd channels/demo-channel');
    expect(result.stdout).toContain('npm run dry-run');

    const dir = join(root, 'channels', 'demo-channel');
    for (const file of [
      'package.json',
      'pipeline.config.ts',
      'tsconfig.json',
      'remotion.config.ts',
      'vitest.config.ts',
      '.gitignore',
      'README.md',
      'src/render/index.ts',
      'content/bible/look.md',
      'content/voice.md',
      'docs/wiki/index.md',
      'docs/wiki/log.md',
      'docs/wiki/look.md',
      'docs/wiki/voice.md',
      'episodes/dry-run/work/episode.json',
      'episodes/dry-run/work/captions.json',
      'assets/avatar.png',
      'assets/banner.png',
    ]) {
      expect(existsSync(join(dir, file)), file).toBe(true);
    }
    const pipeline = readFileSync(join(dir, 'pipeline.config.ts'), 'utf8');
    expect(pipeline).not.toContain('__');
    expect(pipeline).toContain("slug: 'demo-channel'");
    expect(pipeline).toContain("name: 'Demo Channel'");
    expect(pipeline).toContain("language: 'fr'");
    const channel = JSON.parse(readFileSync(join(dir, 'channel.json'), 'utf8'));
    expect(channel.slug).toBe('demo-channel');
    expect(channel.name).toBe('Demo Channel');
    expect(channel.handle).toBe('@demohandle');
    expect(channel.profileDir).toBeUndefined();
    expect(channel.youtube.profileDir).toBeUndefined();
    expect(channel.youtube.status).toBe('todo');
    expect(channel.instagram.status).toBe('todo');
    expect(channel.tiktok.status).toBe('todo');
    const banner = readFileSync(join(dir, 'assets/banner.svg'), 'utf8');
    expect(banner).toContain('DEMO CHANNEL');
    expect(banner).not.toMatch(/wissens-walter|walrus|walross/i);
    expect(JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')).name).toBe('demo-channel');
  }, 60000);

  it('rejects invalid slugs and existing channel folders without deleting them', () => {
    const root = tempRepo();
    const invalid = runCli(root, ['Bad_Slug', 'Bad']);
    expect(invalid.status).toBe(1);
    expect(existsSync(join(root, 'channels', 'Bad_Slug'))).toBe(false);

    const existing = join(root, 'channels', 'existing');
    mkdirSync(existing, { recursive: true });
    writeFileSync(join(existing, 'channel.json'), '{"slug":"existing"}');
    const result = runCli(root, ['existing', 'Existing']);
    expect(result.status).toBe(1);
    expect(readFileSync(join(existing, 'channel.json'), 'utf8')).toBe('{"slug":"existing"}');
  });

  it('removes only the new channel folder when generation fails', () => {
    const root = tempRepo();
    mkdirSync(join(root, 'templates', 'channel', 'channel.json'), { recursive: true });
    mkdirSync(join(root, 'channels', 'keep-me'), { recursive: true });
    writeFileSync(join(root, 'channels', 'keep-me', 'sentinel.txt'), 'x');
    const result = runCli(root, ['broken-channel', 'Broken Channel']);
    expect(result.status).toBe(1);
    expect(existsSync(join(root, 'channels', 'broken-channel'))).toBe(false);
    expect(readFileSync(join(root, 'channels', 'keep-me', 'sentinel.txt'), 'utf8')).toBe('x');
  });
});
