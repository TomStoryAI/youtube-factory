/**
 * npm run comments:helper: reads views and comment counts of every channel with "commentHelper" through the official API.
 * "watch" only counts and says when something new is there. true would also like and answer through Studio: YouTube's rules
 * forbid engagement by automatic systems, so no channel is set to that (wiki/geld-verdienen.md).
 * npm run comments:helper -- --login: signs Claude Code in once, so that Haiku answers outside the app too.
 */
import { spawnSync } from 'node:child_process';
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { join, resolve } from 'node:path';
import { analyticsTokenFile, connectedChannelIds } from '../analytics/store';
import { DEFAULT_SHARED_SECRETS_DIR, FACTORY_ROOT } from '../channels/config';
import { discoverChannels } from '../channels/discover';
import {
  type Answer,
  askHaiku,
  claudePath,
  type OpenRow,
  runHelper,
  signedIn,
  watch,
} from '../comments/helper';
import { record } from '../manager/loop';
import { commentsVoiceFile } from '../paths';
import { redactSecrets } from '../security/redact';
import { ensureToken } from '../youtube/auth';
import { createYouTubeClient } from '../youtube/client';

const REPO = resolve(FACTORY_ROOT, '..', '..');
// .cache/ is not committed: what viewers write stays on this computer.
const DIR = join(FACTORY_ROOT, '.cache', 'comment-helper');
const LOG = join(DIR, 'log.txt');
mkdirSync(DIR, { recursive: true });
const log = (line: string): void => {
  const text = `${new Date().toLocaleString('sv')} ${redactSecrets(line)}`;
  console.log(text);
  if (existsSync(LOG) && statSync(LOG).size > 1_000_000)
    writeFileSync(LOG, readFileSync(LOG, 'utf8').slice(-300_000));
  appendFileSync(LOG, `${text}\n`);
};

function studio(...args: string[]): string {
  const run = spawnSync(
    process.execPath,
    [join(FACTORY_ROOT, 'tools', 'comments', 'studio.mjs'), ...args],
    {
      cwd: REPO,
      encoding: 'utf8',
      windowsHide: true,
      timeout: 5 * 60_000,
    },
  );
  if (run.status !== 0)
    throw new Error(/^\w*Error: (.*)$/m.exec(run.stderr)?.[1] ?? 'Studio did not answer');
  return run.stdout;
}

async function main(): Promise<void> {
  if (process.argv.includes('--login')) {
    process.exitCode = spawnSync(claudePath(), ['auth', 'login'], { stdio: 'inherit' }).status ?? 1;
    return;
  }
  const mode = (c: { config: unknown }) => (c.config as { commentHelper?: unknown }).commentHelper;
  const channels = discoverChannels().channels.filter(
    (c) => mode(c) === true || mode(c) === 'watch',
  );
  const ids = connectedChannelIds(DEFAULT_SHARED_SECRETS_DIR);
  const reader = channels
    .map((c) => c.config.youtube?.channelId)
    .find((id) => id && ids.includes(id));
  if (!reader) throw new Error('no channel is connected: npm run analytics:connect');
  const token = await ensureToken(analyticsTokenFile(DEFAULT_SHARED_SECRETS_DIR, reader));
  const client = createYouTubeClient();
  const voice = (slug: string) => {
    const file = commentsVoiceFile(join(REPO, 'channels', slug));
    return existsSync(file)
      ? readFileSync(file, 'utf8')
      : 'No own voice yet: warm, playful, a little absurd.';
  };
  const count = async (channelId: string): Promise<number> => {
    const videos = await client.getVideos(token, await client.getUploadsVideoIds(token, channelId));
    // The same answer holds the views: every round draws the curve of every film a bit further.
    record(
      join(FACTORY_ROOT, '.cache', 'loop', 'views.jsonl'),
      videos.map((v) => ({
        id: v.videoId,
        channel: channels.find((c) => c.config.youtube?.channelId === channelId)?.slug ?? '',
        published: v.publishedAt,
        title: v.title,
        views: v.viewCount,
      })),
      new Date(),
    );
    return videos.reduce((sum, video) => sum + video.commentCount, 0);
  };
  const watched = channels.filter((c) => mode(c) === 'watch');
  const lost = await watch({
    channels: watched.map((c) => ({
      slug: c.slug,
      channelId: String(c.config.youtube?.channelId),
    })),
    stateFile: join(DIR, 'watch.json'),
    count,
    log,
  });
  const active = channels.filter((c) => mode(c) === true);
  if (!active.length) {
    if (lost) process.exitCode = 1;
    return;
  }
  const failed = await runHelper({
    channels: active.map((c) => ({
      slug: c.slug,
      name: c.name,
      channelId: String(c.config.youtube?.channelId),
      voice: voice(c.slug),
    })),
    stateFile: join(DIR, 'state.json'),
    count,
    list: async (slug) => {
      if (!signedIn())
        throw new Error('new comments, but no login yet: npm run comments:helper -- --login');
      const out = studio('list', slug);
      return JSON.parse(out.slice(out.search(/^\[(\s*\{|\])/m))) as OpenRow[];
    },
    write: async (system, input) => {
      const file = join(DIR, 'prompt.txt');
      writeFileSync(file, system);
      return askHaiku(file, input);
    },
    post: async (slug, answers: Answer[]) => {
      const file = join(DIR, 'answers.json');
      writeFileSync(file, JSON.stringify(answers));
      for (const line of studio('answer', slug, file).trim().split('\n')) log(`  ${line}`);
    },
    log,
  });
  if (failed || lost) process.exitCode = 1;
}

main().catch((error) => {
  log(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
