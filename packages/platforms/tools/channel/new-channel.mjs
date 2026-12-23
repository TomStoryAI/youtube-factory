#!/usr/bin/env node
// Create a new channel from templates/channel/ with a rendered config, wiki
// and neutral avatar/banner. Refuses existing folders and cleans up on failure.
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { generateAssets } from './assets.mjs';
import { newChannelTemplate, nextFreePort, REPO_ROOT, saveChannel } from './config.mjs';

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const LANGUAGE_RE = /^[a-zA-Z][a-zA-Z0-9_-]*$/;
const TEXT_EXTENSIONS = new Set([
  '.json',
  '.ts',
  '.tsx',
  '.mjs',
  '.js',
  '.md',
  '.txt',
  '.yml',
  '.yaml',
  '.html',
]);

function escapeTsSingle(value) {
  return value.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\r?\n/g, '\\n');
}

function validateSlug(slug) {
  if (!slug || slug.length > 64 || !SLUG_RE.test(slug)) {
    throw new Error(
      `invalid slug "${slug ?? ''}": use lowercase letters, digits and single hyphens (e.g. my-channel)`,
    );
  }
}

function validateLanguage(language) {
  if (!language || !LANGUAGE_RE.test(language)) {
    throw new Error(
      `invalid language "${language ?? ''}": use a language code such as en, de or pt-BR`,
    );
  }
}

export function parseChannelArgs(argv) {
  const positional = [];
  let language = 'en';
  let handle;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--language') {
      language = argv[++i];
      if (!language) throw new Error('--language needs a value');
    } else if (arg === '--handle') {
      handle = argv[++i];
      if (!handle) throw new Error('--handle needs a value');
    } else if (arg.startsWith('--')) {
      throw new Error(`unknown option ${arg}`);
    } else {
      positional.push(arg);
    }
  }
  const [slug, ...nameParts] = positional;
  const name = nameParts.join(' ').trim();
  if (!slug || !name) {
    throw new Error('usage: npm run channel:new -- <slug> "<Name>" [--language en] [--handle x]');
  }
  validateSlug(slug);
  validateLanguage(language);
  const safeHandle = (handle || slug)
    .replace(/^@/, '')
    .replace(/[^a-zA-Z0-9_]/g, '')
    .toLowerCase();
  if (!safeHandle) throw new Error('handle must contain letters or numbers');
  return { slug, name, language, handle: safeHandle };
}

function copyAndRender(srcDir, destDir, tokens) {
  mkdirSync(destDir, { recursive: true });
  for (const entry of readdirSync(srcDir, { withFileTypes: true })) {
    const src = join(srcDir, entry.name);
    const dest = join(destDir, entry.name);
    if (entry.isDirectory()) {
      copyAndRender(src, dest, tokens);
    } else if (entry.isFile()) {
      if (TEXT_EXTENSIONS.has(extname(entry.name))) {
        let content = readFileSync(src, 'utf8');
        for (const [token, value] of tokens) content = content.replaceAll(token, value);
        writeFileSync(dest, content);
      } else {
        copyFileSync(src, dest);
      }
    }
  }
}

export async function createChannel({ slug, name, language = 'en', handle }) {
  validateSlug(slug);
  validateLanguage(language);
  const finalHandle = handle || slug;
  const channelsDir = join(REPO_ROOT, 'channels');
  const dest = join(channelsDir, slug);
  if (existsSync(dest)) throw new Error(`channel folder already exists: ${dest}`);
  const templateDir = join(REPO_ROOT, 'templates', 'channel');
  if (!existsSync(join(templateDir, 'package.json'))) {
    throw new Error(`channel template not found: ${templateDir}`);
  }

  mkdirSync(channelsDir, { recursive: true });
  const now = new Date().toISOString();
  const tokens = [
    ['__SLUG__', slug],
    ['__NAME_TS__', escapeTsSingle(name)],
    ['__NAME_JSON__', JSON.stringify(name).slice(1, -1)],
    ['__NAME__', name],
    ['__LANGUAGE__', language],
    ['__DATE__', now.slice(0, 10)],
    ['__TIMESTAMP__', now],
  ];

  let created = false;
  try {
    mkdirSync(dest);
    created = true;
    copyAndRender(templateDir, dest, tokens);
    const channel = newChannelTemplate({
      slug,
      name,
      handle: finalHandle,
      port: nextFreePort(),
    });
    saveChannel(slug, channel);
    await generateAssets(slug);
    return { slug, dir: dest, channel };
  } catch (error) {
    if (created) rmSync(dest, { recursive: true, force: true });
    throw error;
  }
}

async function main() {
  const options = parseChannelArgs(process.argv.slice(2));
  const created = await createChannel(options);
  console.log(`created channel ${created.slug} at ${created.dir}`);
  console.log(`first: npm run channel:handle -- ${created.channel.handle.replace(/^@/, '')}`);
  console.log('  (repo root; if the handle is not free, pick another name before you go on)');
  console.log('next steps:');
  console.log('  npm install');
  console.log(`  cd channels/${created.slug}`);
  console.log('  npm run dry-run');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(`error: ${error instanceof Error ? error.message : error}`);
    process.exit(1);
  });
}
