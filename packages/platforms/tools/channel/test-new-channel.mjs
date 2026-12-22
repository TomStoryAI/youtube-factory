#!/usr/bin/env node
// End-to-end smoke test for the channel generator. Creates channels/test-new-channel,
// checks typecheck, lint, tests, wiki:check, episode:new and dry-run, then removes
// only that folder — also when a step fails.
import { spawnSync } from 'node:child_process';
import { existsSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { REPO_ROOT } from './config.mjs';
import { createChannel } from './new-channel.mjs';

const TMP_SLUG = 'test-new-channel';
const channelDir = join(REPO_ROOT, 'channels', TMP_SLUG);

function step(label, args, cwd) {
  console.log(`\n[test:new-channel] ${label}: npm ${args.join(' ')}`);
  const result = spawnSync('npm', args, {
    cwd,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
  if (result.status !== 0) {
    throw new Error(`${label} failed (exit ${result.status ?? 'unknown'})`);
  }
}

async function main() {
  if (existsSync(channelDir)) {
    console.error(
      `refusing to start: temporary channel folder already exists: ${channelDir} (remove it first)`,
    );
    process.exit(1);
  }

  let created = false;
  try {
    created = true;
    await createChannel({
      slug: TMP_SLUG,
      name: 'Test New Channel',
      language: 'en',
      handle: 'testnewchannel',
    });
    step('typecheck', ['run', 'typecheck'], channelDir);
    step('tests', ['test'], channelDir);
    step('lint', ['run', 'lint'], REPO_ROOT);
    step('wiki check', ['run', 'wiki:check'], REPO_ROOT);
    step('episode:new', ['run', 'episode:new', '--', '099', 'Test Episode'], channelDir);
    step('dry-run', ['run', 'dry-run'], channelDir);
    console.log('\n[test:new-channel] ok');
  } catch (error) {
    console.error(`\n[test:new-channel] failed: ${error instanceof Error ? error.message : error}`);
    process.exitCode = 1;
  } finally {
    if (created && existsSync(channelDir)) {
      rmSync(channelDir, { recursive: true, force: true });
      console.log(`[test:new-channel] removed ${channelDir}`);
    }
  }
}

main();
