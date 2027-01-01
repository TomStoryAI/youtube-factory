import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

/** Every channel plays this many pictures per second. YouTube, Instagram and TikTok show no more. */
export const REQUIRED_FPS = 60;
export const ANIMATION_FILE = 'animation.json';

export interface Engine {
  /** One line for the overview. */
  about: string;
  /**
   * `scenes`: the channel's Remotion renderer draws every shot during episode:build.
   * `pictures`: episode:animate makes the whole film as `build/public/clips/<id>/f_0000.jpg` first.
   */
  output: 'scenes' | 'pictures';
  /** Files the channel needs before it can use the engine at all. */
  channelFiles: string[];
  /** The film script of one episode, if the engine works with one. */
  filmScript?: (id: string) => string;
  /** Command of episode:animate, run in the channel folder; none when episode:build does all the drawing. */
  command?: (job: AnimateJob) => string[];
}

export interface AnimateJob {
  slug: string;
  id: string;
  /** Episode folder, `episodes/<id>-<slug>`. */
  folder: string;
  /** What to make, e.g. `film`, `draft` or `stills 0,1.5`; passed on to the engine. */
  args: string[];
}

export const ENGINES = {
  remotion: {
    about: 'scenes drawn in code by the Remotion renderer of the channel',
    output: 'scenes',
    channelFiles: ['src/render/index.ts'],
  },
  'blender-clips': {
    about: 'Blender clips per shot, text on top in Remotion; for old films, too heavy for new ones',
    output: 'scenes',
    channelFiles: ['src/render/index.ts', 'tools/blender/race_film.py'],
    command: ({ folder, args }) => ['python', 'tools/blender/race_film.py', folder, ...args],
  },
  blender: {
    about: 'one Blender film per episode; for old films, too heavy for new ones',
    output: 'pictures',
    channelFiles: [],
    filmScript: (id) => `tools/blender/e${id}.py`,
    command: ({ slug, id, args }) => [
      'python',
      '../unfoldedwrong/tools/blender/render.py',
      slug,
      id,
      ...(args.length > 0 ? args : ['film']),
    ],
  },
  three: {
    about: 'one Three.js film per episode, drawn by the graphics card in Chrome',
    output: 'pictures',
    channelFiles: [],
    filmScript: (id) => `tools/three/e${id}.js`,
    command: ({ id, args }) => [
      'node',
      '../../packages/pipeline/animation/three/render.mjs',
      id,
      ...(args.length > 0 ? args : ['film']),
    ],
  },
  gsap: {
    about: 'one GSAP film per episode: slides and boxes in CSS 3D, photographed in Chrome',
    output: 'pictures',
    channelFiles: [],
    filmScript: (id) => `tools/gsap/e${id}.tsx`,
    command: ({ id, args }) => [
      'node',
      '../../packages/pipeline/animation/web/render.mjs',
      'gsap',
      id,
      ...(args.length > 0 ? args : ['film']),
    ],
  },
  p5: {
    about: 'one p5.js film per episode: glowing lines, sparks and growing shapes',
    output: 'pictures',
    channelFiles: [],
    filmScript: (id) => `tools/p5/e${id}.js`,
    command: ({ id, args }) => [
      'node',
      '../../packages/pipeline/animation/web/render.mjs',
      'p5',
      id,
      ...(args.length > 0 ? args : ['film']),
    ],
  },
  pixi: {
    about: 'one PixiJS film per episode: swarms of thousands of small pictures',
    output: 'pictures',
    channelFiles: [],
    filmScript: (id) => `tools/pixi/e${id}.js`,
    command: ({ id, args }) => [
      'node',
      '../../packages/pipeline/animation/web/render.mjs',
      'pixi',
      id,
      ...(args.length > 0 ? args : ['film']),
    ],
  },
  drawn: {
    about: 'one drawn Remotion film per episode, with text instead of a voice',
    output: 'pictures',
    channelFiles: ['tools/film.mjs', 'src/drawn/index.tsx'],
    command: ({ id, args }) => ['node', 'tools/film.mjs', id, ...args],
  },
} satisfies Record<string, Engine>;

export type EngineId = keyof typeof ENGINES;
export const ENGINE_IDS = Object.keys(ENGINES) as EngineId[];

/** `channels/<slug>/animation.json`. Python and plain Node tools read the same file. */
export interface AnimationConfig {
  engine: EngineId;
  fps: number;
  /** New poses per second; equal to fps for smooth motion, 12 or 15 for a deliberate stop-motion look. */
  poses: number;
  /** Episodes that use another engine than the channel. */
  episodes?: Record<string, EngineId>;
}

export const DEFAULT_ANIMATION: AnimationConfig = {
  engine: 'remotion',
  fps: REQUIRED_FPS,
  poses: REQUIRED_FPS,
};

export function engineOf(id: EngineId): Engine {
  return ENGINES[id];
}

export function isEngine(value: unknown): value is EngineId {
  return typeof value === 'string' && Object.hasOwn(ENGINES, value);
}

export function parseAnimation(input: unknown, source = ANIMATION_FILE): AnimationConfig {
  const fail = (message: string): never => {
    throw new Error(`${source}: ${message}`);
  };
  if (typeof input !== 'object' || input === null || Array.isArray(input)) {
    return fail('must be an object');
  }
  const data = input as Record<string, unknown>;
  for (const key of Object.keys(data)) {
    if (!['engine', 'fps', 'poses', 'episodes'].includes(key)) fail(`unknown setting "${key}"`);
  }
  const known = `use one of ${ENGINE_IDS.join(', ')}`;
  if (!isEngine(data.engine)) return fail(`unknown engine "${data.engine}", ${known}`);
  if (data.fps !== REQUIRED_FPS) {
    return fail(`every channel needs ${REQUIRED_FPS} fps, got ${data.fps}`);
  }
  const poses = data.poses ?? data.fps;
  if (typeof poses !== 'number' || !Number.isInteger(poses) || poses < 1 || REQUIRED_FPS % poses) {
    return fail(`poses must divide ${REQUIRED_FPS} evenly (60, 30, 15, 12), got ${poses}`);
  }
  const animation: AnimationConfig = { engine: data.engine, fps: data.fps, poses };
  if (data.episodes !== undefined) {
    if (typeof data.episodes !== 'object' || data.episodes === null)
      fail('episodes must be an object');
    const episodes = Object.entries(data.episodes as Record<string, unknown>);
    animation.episodes = Object.fromEntries(
      episodes.map(([id, engine]) =>
        isEngine(engine)
          ? [id, engine]
          : fail(`episode ${id}: unknown engine "${engine}", ${known}`),
      ),
    );
  }
  return animation;
}

/** `"ownPipeline": true` in channel.json: the channel makes its films with its own tools, without settings file and episode:animate. */
export function hasOwnPipeline(root: string): boolean {
  return JSON.parse(readFileSync(join(root, 'channel.json'), 'utf8')).ownPipeline === true;
}

export function loadAnimation(root = '.'): AnimationConfig {
  const file = join(root, ANIMATION_FILE);
  if (!existsSync(file)) {
    throw new Error(
      `missing ${file} - choose an engine with npm run animation -- <channel> <engine>`,
    );
  }
  return parseAnimation(JSON.parse(readFileSync(file, 'utf8')), file);
}

export function saveAnimation(root: string, animation: AnimationConfig): void {
  const checked = parseAnimation(animation);
  writeFileSync(join(root, ANIMATION_FILE), `${JSON.stringify(checked, null, 2)}\n`);
}

/** The engine of one episode: its own choice, otherwise the one of the channel. */
export function engineFor(animation: AnimationConfig, episode: string): EngineId {
  return animation.episodes?.[episode] ?? animation.engine;
}

/** Files the engine needs and the channel does not have. */
export function missingFiles(root: string, engine: EngineId, episode?: string): string[] {
  const { channelFiles, filmScript } = engineOf(engine);
  const files = [...channelFiles, ...(filmScript && episode ? [filmScript(episode)] : [])];
  return files.filter((file) => !existsSync(join(root, file)));
}
