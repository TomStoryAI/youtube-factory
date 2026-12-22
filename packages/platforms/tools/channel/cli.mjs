#!/usr/bin/env node
// Channel CLI: list | new | launch | check | setup | assets | env
//
//   npm run channel:list
//   node tools/channel/cli.mjs new <slug> "<Name>" [--handle <handle>] [--port 9231]
//   npm run channel:launch -- <slug> --site instagram|tiktok|youtube|brief
//   npm run channel:check -- <slug>
//   npm run channel:setup -- <slug> [--platform youtube|instagram|tiktok]
//   npm run channel:assets -- <slug>
//   node tools/channel/cli.mjs env <slug>
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { generateAssets } from './assets.mjs';
import { writeBrief } from './brief.mjs';
import {
  cdpAlive,
  connect,
  hasCookie,
  launchChrome,
  openTab,
  writeProfileMarker,
} from './browser.mjs';
import {
  CHANNELS_DIR,
  channelDir,
  channelFile,
  listChannelSlugs,
  loadChannel,
  newChannelTemplate,
  nextFreePort,
  platformSession,
  REPO_ROOT,
  resolveChannelSlug,
  saveChannel,
} from './config.mjs';
import { runSetup } from './setup.mjs';

const [command, ...rest] = process.argv.slice(2);

function arg(name, fallback) {
  const index = rest.indexOf(`--${name}`);
  return index >= 0 && rest[index + 1] ? rest[index + 1] : fallback;
}
function _flag(name) {
  return rest.includes(`--${name}`);
}
function positional() {
  const out = [];
  for (let i = 0; i < rest.length; i++) {
    if (rest[i].startsWith('--')) {
      if (!['site', 'platform', 'handle', 'port', 'name'].includes(rest[i].slice(2))) continue;
      i += 1;
      continue;
    }
    out.push(rest[i]);
  }
  return out;
}

const SITES = {
  instagram: 'https://www.instagram.com/accounts/emailsignup/',
  instagramLogin: 'https://www.instagram.com/',
  tiktok: 'https://www.tiktok.com/signup',
  tiktokLogin: 'https://www.tiktok.com/login',
  youtube: 'https://www.youtube.com/channel_switcher',
  youtubeStudio: 'https://studio.youtube.com',
};

async function cmdList() {
  const slugs = listChannelSlugs();
  if (slugs.length === 0) {
    console.log('no channels yet — node tools/channel/cli.mjs new <slug> "<Name>"');
    return;
  }
  for (const slug of slugs) {
    const c = loadChannel(slug);
    const yt = c.youtube?.channelId ? `✓ ${c.youtube.channelId}` : '– offen';
    const ig =
      c.instagram?.status === 'done'
        ? `✓ @${c.instagram.account}`
        : `– offen (@${c.instagram?.account ?? '?'})`;
    const tt =
      c.tiktok?.status === 'done'
        ? `✓ @${c.tiktok.account}`
        : `– offen (@${c.tiktok?.account ?? '?'})`;
    console.log(
      `${slug.padEnd(18)} port ${String(c.cdpPort).padEnd(5)} YT ${yt.padEnd(28)} IG ${ig.padEnd(24)} TT ${tt}`,
    );
  }
}

async function cmdNew() {
  const [slug] = positional();
  const name =
    arg('name') ??
    rest
      .filter((a) => !a.startsWith('--'))
      .slice(1)
      .join(' ');
  if (!slug || !name) {
    console.error(
      'usage: node tools/channel/cli.mjs new <slug> "<Name>" [--handle <handle>] [--port 9231]',
    );
    process.exit(1);
  }
  if (existsSync(channelFile(slug))) {
    console.error(`channel ${slug} already exists: ${channelFile(slug)}`);
    process.exit(1);
  }
  const port = Number(arg('port', nextFreePort()));
  const handle = arg('handle', slug.replace(/-/g, ''));
  const channel = newChannelTemplate({ slug, name, handle, port });
  saveChannel(slug, channel);
  const assets = await generateAssets(slug);
  const brief = writeBrief(slug);
  console.log(
    `created channels/${slug}/channel.json (port ${port}, handle @${handle.replace(/^@/, '')})`,
  );
  console.log(`  avatar ${assets.avatar}`);
  console.log(`  banner ${assets.banner}`);
  console.log(`  brief  ${brief}`);
  console.log(`next: npm run channel:launch -- ${slug} --site instagram`);
}

async function cmdLaunch() {
  const [slugArg] = positional();
  const slug = slugArg ?? resolveChannelSlug({ env: process.env, cwd: process.cwd() });
  const site = arg('site', 'brief');
  const channel = loadChannel(slug);
  const brief = writeBrief(slug);

  if (site === 'brief') {
    // Open the brief in the default browser (no CDP profile needed).
    const url = pathToFileURL(brief).href;
    const platform = process.platform;
    const { spawn } = await import('node:child_process');
    const cmd = platform === 'win32' ? 'cmd' : platform === 'darwin' ? 'open' : 'xdg-open';
    const args = platform === 'win32' ? ['/c', 'start', '', url] : [url];
    spawn(cmd, args, { detached: true, stdio: 'ignore' }).unref();
    console.log(`opened ${brief}`);
    return;
  }

  const platformName = site === 'youtube' ? 'youtube' : site;
  const session = platformSession(channel, platformName);
  writeProfileMarker(session.profileDir, { slug, platform: platformName });
  if (site === 'youtube') {
    await launchChrome({ port: session.port, profileDir: session.profileDir, url: SITES.youtube });
    console.log(`YouTube (shared Google profile) open on port ${session.port}`);
    return;
  }
  const url = SITES[site] ?? 'about:blank';
  await launchChrome({ port: session.port, profileDir: session.profileDir, url });
  console.log(
    `${channel.name}: Chrome profile ${session.profileDir} | CDP ${session.port} | ${url}`,
  );
  console.log(
    'Log in / sign up in that window, then run: npm run channel:setup -- ' +
      slug +
      ' --platform ' +
      site,
  );
}

async function cmdCheck() {
  const slugs = positional();
  const targets = slugs.length ? slugs : listChannelSlugs();
  for (const slug of targets) {
    const channel = loadChannel(slug);
    console.log(`\n${channel.name} (${slug})`);
    for (const platform of ['youtube', 'instagram', 'tiktok']) {
      const session = platformSession(channel, platform);
      const alive = await cdpAlive(session.port);
      let loggedIn = '–';
      if (alive) {
        try {
          const { browser, context } = await connect(session.port);
          if (platform === 'instagram') {
            loggedIn = (await hasCookie(context, 'sessionid', 'instagram.com'))
              ? 'login ✓'
              : 'login ✗';
          } else if (platform === 'tiktok') {
            const ok =
              (await hasCookie(context, 'sessionid', 'tiktok.com')) ||
              (await hasCookie(context, 'sessionid_ss', 'tiktok.com'));
            loggedIn = ok ? 'login ✓' : 'login ✗';
          } else {
            loggedIn = (await hasCookie(context, 'SID', 'google.com'))
              ? 'google login ✓'
              : 'google login ?';
          }
          await browser.close().catch(() => {});
        } catch (error) {
          loggedIn = `check error: ${String(error.message).split('\n')[0]}`;
        }
      }
      const configured =
        platform === 'youtube'
          ? channel.youtube?.channelId || 'channelId open'
          : channel[platform]?.status === 'done'
            ? `@${channel[platform].account} ✓`
            : `@${channel[platform]?.account ?? '?'} open`;
      console.log(
        `  ${platform.padEnd(10)} port ${String(session.port).padEnd(5)} ${alive ? 'CDP ✓' : 'CDP –'}  ${String(loggedIn).padEnd(16)} ${configured}`,
      );
    }
  }
}

function cmdEnv() {
  const [slugArg] = positional();
  const slug = slugArg ?? resolveChannelSlug({ env: process.env, cwd: process.cwd() });
  const channel = loadChannel(slug);
  const ig = platformSession(channel, 'instagram');
  const tt = platformSession(channel, 'tiktok');
  const yt = platformSession(channel, 'youtube');
  console.log(`# ${channel.name} — set these before running the upload tools`);
  console.log(`YT_CDP_PORT=${yt.port}`);
  console.log(`YT_CDP_PROFILE=${yt.profileDir}`);
  console.log(`IG_CDP_PORT=${ig.port}`);
  console.log(`IG_CDP_PROFILE=${ig.profileDir}`);
  console.log(`IG_ACCOUNT=${ig.account}`);
  console.log(`TT_CDP_PORT=${tt.port}`);
  console.log(`TT_CDP_PROFILE=${tt.profileDir}`);
  console.log(`TT_ACCOUNT=${tt.account}`);
}

async function cmdSetup() {
  const [slugArg] = positional();
  const slug = slugArg ?? resolveChannelSlug({ env: process.env, cwd: process.cwd() });
  const platform = arg('platform');
  await runSetup(slug, { platforms: platform ? [platform] : undefined });
}

async function cmdAssets() {
  const slugs = positional();
  const targets = slugs.length ? slugs : listChannelSlugs();
  const force = rest.includes('--force');
  for (const slug of targets) {
    const assets = await generateAssets(slug, { force });
    const brief = writeBrief(slug);
    console.log(`${slug}: ${assets.avatar} | ${assets.banner} | ${brief}`);
  }
}

try {
  if (command === 'list') await cmdList();
  else if (command === 'new') await cmdNew();
  else if (command === 'launch') await cmdLaunch();
  else if (command === 'check') await cmdCheck();
  else if (command === 'setup') await cmdSetup();
  else if (command === 'assets') await cmdAssets();
  else if (command === 'env') cmdEnv();
  else {
    console.log(`usage: node tools/channel/cli.mjs <list|new|launch|check|setup|assets|env> [slug] [options]
  list                           show all channels + status
  new <slug> "<Name>"            create channels/<slug>/channel.json + assets + brief
  launch <slug> --site <site>    start the channel Chrome (instagram|tiktok|youtube|brief)
  check [slug]                   CDP reachability + login status per platform
  setup <slug> [--platform p]    human-in-the-loop account setup wizard
  assets <slug> [--force]        generate avatar/banner + setup brief (refuses to overwrite without --force)
  env <slug>                     print upload-tool env variables`);
    if (command) process.exit(1);
  }
} catch (error) {
  console.error(`error: ${error instanceof Error ? error.message : error}`);
  process.exit(1);
}

// keep unused imports referenced for tooling clarity
void CHANNELS_DIR;
void REPO_ROOT;
void channelDir;
void join;
void openTab;
