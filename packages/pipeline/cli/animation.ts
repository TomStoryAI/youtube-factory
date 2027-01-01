import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import {
  ANIMATION_FILE,
  type AnimationConfig,
  DEFAULT_ANIMATION,
  ENGINE_IDS,
  engineOf,
  hasOwnPipeline,
  isEngine,
  loadAnimation,
  missingFiles,
  saveAnimation,
} from '../animation/config';
import { STARTERS } from '../animation/starter';

const USAGE = `usage:
  npm run animation                                       all channels
  npm run animation -- <channel> <engine>                 change the engine of a channel
  npm run animation -- <channel> <engine> --episode 006   only for one episode, to try an engine
  npm run animation -- <channel> --poses 12               stop-motion look; 60 is smooth
engines:
${ENGINE_IDS.map((id) => `  ${id.padEnd(14)} ${engineOf(id).about}`).join('\n')}`;

const CHANNELS = resolve(import.meta.dirname, '../../../channels');

function overview(): void {
  const row = (cells: string[]) =>
    console.log(
      cells
        .map((cell, i) => cell.padEnd([16, 15, 5, 7, 0][i]))
        .join(' ')
        .trimEnd(),
    );
  row(['channel', 'engine', 'fps', 'poses', 'other engine for']);
  for (const slug of readdirSync(CHANNELS).sort()) {
    if (!existsSync(join(CHANNELS, slug, 'channel.json'))) continue;
    if (!existsSync(join(CHANNELS, slug, ANIMATION_FILE))) {
      row([slug, hasOwnPipeline(join(CHANNELS, slug)) ? 'its own tools' : 'missing', '-', '-']);
      continue;
    }
    const { engine, fps, poses, episodes } = loadAnimation(join(CHANNELS, slug));
    const others = Object.entries(episodes ?? {}).map(([id, other]) => `${id} ${other}`);
    row([slug, engine, String(fps), String(poses), others.join(', ')]);
  }
}

function option(args: string[], name: string): string | undefined {
  const at = args.indexOf(name);
  if (at < 0) return undefined;
  const [, value] = args.splice(at, 2);
  if (value === undefined) throw new Error(`${name} needs a value`);
  return value;
}

function change(args: string[]): void {
  const episode = option(args, '--episode');
  const poses = option(args, '--poses');
  const [slug, engine, ...rest] = args;
  if (rest.length > 0 || (engine === undefined && poses === undefined)) throw new Error(USAGE);
  const root = join(CHANNELS, slug);
  if (!/^[a-z0-9-]+$/.test(slug) || !existsSync(join(root, 'channel.json'))) {
    throw new Error(`no channel "${slug}" in channels/`);
  }
  if (hasOwnPipeline(root)) throw new Error(`${slug} makes its films with its own tools`);
  if (episode !== undefined && !/^\d{3}$/.test(episode)) {
    throw new Error(`--episode needs a number like 006, got "${episode}"`);
  }
  if (episode !== undefined && engine === undefined) {
    throw new Error('--episode needs an engine; poses count for the whole channel');
  }

  const now: AnimationConfig = existsSync(join(root, ANIMATION_FILE))
    ? loadAnimation(root)
    : DEFAULT_ANIMATION;
  const next: AnimationConfig = { ...now, ...(poses ? { poses: Number(poses) } : {}) };
  if (engine !== undefined) {
    if (!isEngine(engine)) throw new Error(`unknown engine "${engine}"\n${USAGE}`);
    const missing = missingFiles(root, engine);
    if (missing.length > 0) {
      throw new Error(`${slug} cannot use ${engine} yet, missing: ${missing.join(', ')}`);
    }
    if (episode === undefined) next.engine = engine;
    else {
      const { [episode]: _, ...others } = now.episodes ?? {};
      next.episodes = engine === next.engine ? others : { ...others, [episode]: engine };
      if (Object.keys(next.episodes).length === 0) delete next.episodes;
    }
  }
  saveAnimation(root, next);
  console.log(`channels/${slug}/${ANIMATION_FILE}: ${JSON.stringify(next)}`);

  if (episode === undefined || engine === undefined || !isEngine(engine)) return;
  for (const file of missingFiles(root, engine, episode)) {
    const starter = STARTERS[engine];
    if (starter) {
      mkdirSync(dirname(join(root, file)), { recursive: true });
      writeFileSync(join(root, file), starter(episode));
      console.log(`wrote a moving starter film to channels/${slug}/${file}`);
    } else console.log(`next: write channels/${slug}/${file}`);
  }
}

try {
  const args = process.argv.slice(2);
  if (args.includes('--help')) console.log(USAGE);
  else if (args.length === 0) overview();
  else change(args);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
