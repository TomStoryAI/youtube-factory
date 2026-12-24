import { z } from 'zod';

export const SCENE_KINDS = [
  'hook',
  'statement',
  'terminal',
  'bars',
  'file-tree',
  'loop',
  'story',
  'cartoon',
  'walter',
] as const;
export type SceneKind = (typeof SCENE_KINDS)[number];

export const SCENE_TONES = ['default', 'dim', 'gold', 'orange', 'pine', 'mark'] as const;
export type SceneTone = (typeof SCENE_TONES)[number];

export interface SceneLine {
  text: string;
  tone?: SceneTone;
}

export interface HookSceneProps {
  eyebrow: string;
  tag: string;
  terminal: string[];
  lines: string[];
  highlightLast?: boolean;
  sticker?: string;
}

export interface StatementSceneProps {
  eyebrow: string;
  tag: string;
  lines: string[];
  highlightIndex?: number;
  note?: string;
  star?: boolean;
}

export interface TerminalLine {
  segments: SceneLine[];
  atMs: number;
}

export interface TerminalBar {
  label: string;
  valueLabel: string;
  fillPct: number;
  atMs: number;
}

export interface TerminalSceneProps {
  eyebrow: string;
  tag: string;
  title: string;
  badge?: string;
  lines: TerminalLine[];
  bar?: TerminalBar;
  callout?: string;
}

export interface BarsRow {
  label: string;
  fillPct: number;
  tone: 'orange' | 'pine';
  tag: string;
  atMs: number;
}

export interface BarsSceneProps {
  eyebrow: string;
  tag: string;
  title: string;
  highlightWord?: string;
  rows: BarsRow[];
  legend: string[];
}

export interface FileTreeSpec {
  root: string;
  leaves: string[];
  pickIndex: number;
  note: string;
  atMs: number;
}

export interface FileTreeSceneProps {
  eyebrow: string;
  tag: string;
  fileName: string;
  badge?: string;
  lines: TerminalLine[];
  tree: FileTreeSpec;
}

export interface LoopSceneProps {
  eyebrow: string;
  tag: string;
  lines: string[];
  highlightLast?: boolean;
  ringLabel: string;
  note: string;
}

/** Illustrated acts of a `story` scene; the channel's renderer draws them. */
export const STORY_ACTS = [
  'dial',
  'game',
  'race',
  'bars',
  'route',
  'swarm',
  'command',
  'balance',
  'logbook',
  'coins',
  'blueprint',
  'gates',
  'repo',
  'cargo',
  'reviews',
  'terminals',
] as const;
export type StoryAct = (typeof STORY_ACTS)[number];
export const STORY_UNITS = ['answers', 'coins'] as const;

export interface StoryItem {
  label: string;
  value: string;
  /** Relative size 0–100, derived from the measured value. */
  amount: number;
  highlight?: boolean;
}

export interface StorySceneProps {
  act: StoryAct;
  lines: string[];
  highlightIndex?: number;
  /** Where the claim comes from, shown as a small label. */
  source?: string;
  note?: string;
  /** `dial`: target step 0 (lowest) to 4 (highest) and optional start step. */
  level?: number;
  fromLevel?: number;
  /** `game`: how many checks are green at the end of the shot. */
  checks?: { from?: number; pass: number; total: number };
  /**
   * `race` and `bars`: the measured values. `balance`, `coins` and `gates`
   * compare exactly two; for `coins` the amount is the number of coins.
   */
  items?: StoryItem[];
  /** `balance`: the values the scale swings away from. */
  previous?: StoryItem[];
  /** `balance`: what lies on the scale. */
  unit?: (typeof STORY_UNITS)[number];
  /** `logbook`: one entry per day with the values of both sides. */
  days?: Array<[number, number]>;
  /** `logbook`: day of the month of the first entry. */
  firstDay?: number;
  /** `repo`: `owner/name`; the command to run comes from `command`. */
  repo?: string;
  /** `command`: the text that is typed. */
  command?: string;
  /** `reviews`: how many problems each review of the same code found. */
  counts?: number[];
  /** First shot: text and picture stand from frame 0 (thumbnail and loop point). */
  opening?: boolean;
}

/** Kit scene of a cartoon channel; the channel owns and checks the details. */
export interface CartoonSceneProps {
  set: string;
  [key: string]: unknown;
}

/** Animated acts of the `walter` scene kind; the owning channel draws them. */
export const WALTER_ACTS = [
  'tickle',
  'tickleCompare',
  'gentleStroke',
  'brainCopy',
  'cerebellumDesk',
  'volumeKnob',
  'studyScans',
  'cableLink',
  'delayArc',
  'rainHook',
  'geosminSource',
  'streptoSpores',
  'noseSpoon',
  'rainDrop',
  'bubbleBurst',
  'dryOils',
  'petrichorCard',
  'scentMix',
  'spinHook',
  'canals',
  'fluidLag',
  'hairSignal',
  'stillSpinning',
  'brainBelieves',
  'eyeJerk',
  'settleDial',
  'fixPoint',
] as const;
export type WalterAct = (typeof WALTER_ACTS)[number];

export interface WalterItem {
  label: string;
  value: string;
  /** Relative strength 0–100 (wave size, spot size, cable glow). */
  amount: number;
}

export interface WalterSceneProps {
  act: WalterAct;
  /** Poster headline, 1–4 lines, short; one line may sit on mustard. */
  lines: string[];
  highlightIndex?: number;
  note?: string;
  source?: string;
  /** `tickle`: knowing smile and inviting flipper (payoff shot). */
  payoff?: boolean;
  /** Two items for tickleCompare, gentleStroke, studyScans and delayArc. */
  items?: WalterItem[];
  /** `brainCopy` labels. */
  command?: string;
  copy?: string;
  target?: string;
  /** `cerebellumDesk` labels. */
  when?: string;
  where?: string;
  prediction?: string;
  /** `volumeKnob`: knob position 0–100 before and after, bubble text. */
  from?: number;
  to?: number;
  knowLabel?: string;
  /** `studyScans`: year on the board. */
  year?: string;
  /** `cableLink`: connection strength 0–100 and label of the touch area. */
  strength?: number;
  touch?: string;
  /** `delayArc`: delay shown on the dial in milliseconds. */
  delayMs?: number;
  /** Short labels for acts that need text in a fixed order (up to 8). */
  labels?: string[];
}

export interface SceneSpecMap {
  hook: HookSceneProps;
  statement: StatementSceneProps;
  terminal: TerminalSceneProps;
  bars: BarsSceneProps;
  'file-tree': FileTreeSceneProps;
  loop: LoopSceneProps;
  story: StorySceneProps;
  cartoon: CartoonSceneProps;
  walter: WalterSceneProps;
}

export interface SceneSpec<K extends SceneKind = SceneKind> {
  kind: K;
  props: SceneSpecMap[K];
  frozenFrame?: number;
}

const text = z.string().min(1);
const lines = z.array(text).min(1).max(8);
const atMs = z.number().min(0).max(60000);
const fillPct = z.number().min(0).max(100);
const tone = z.enum(SCENE_TONES);

const sceneLine = z.object({
  text,
  tone: tone.optional(),
});

const terminalLine = z.object({
  segments: z.array(sceneLine).min(1).max(8),
  atMs,
});

const hookProps = z.object({
  eyebrow: text,
  tag: text,
  terminal: z.array(text).min(1).max(8),
  lines,
  highlightLast: z.boolean().optional(),
  sticker: text.optional(),
});

const statementProps = z
  .object({
    eyebrow: text,
    tag: text,
    lines,
    highlightIndex: z.number().int().min(0).optional(),
    note: text.optional(),
    star: z.boolean().optional(),
  })
  .superRefine((value, ctx) => {
    if (value.highlightIndex !== undefined && value.highlightIndex >= value.lines.length) {
      ctx.addIssue({
        code: 'custom',
        message: `highlightIndex ${value.highlightIndex} is out of range for ${value.lines.length} lines`,
      });
    }
  });

const terminalProps = z.object({
  eyebrow: text,
  tag: text,
  title: text,
  badge: text.optional(),
  lines: z.array(terminalLine).min(1).max(8),
  bar: z
    .object({
      label: text,
      valueLabel: text,
      fillPct,
      atMs,
    })
    .optional(),
  callout: text.optional(),
});

const barsProps = z.object({
  eyebrow: text,
  tag: text,
  title: text,
  highlightWord: text.optional(),
  rows: z
    .array(
      z.object({
        label: text,
        fillPct,
        tone: z.enum(['orange', 'pine']),
        tag: text,
        atMs,
      }),
    )
    .min(1)
    .max(8),
  legend: z.array(text).max(6),
});

const fileTreeProps = z.object({
  eyebrow: text,
  tag: text,
  fileName: text,
  badge: text.optional(),
  lines: z.array(terminalLine).min(1).max(8),
  tree: z
    .object({
      root: text,
      leaves: z.array(text).min(1).max(6),
      pickIndex: z.number().int().min(0),
      note: text,
      atMs,
    })
    .superRefine((value, ctx) => {
      if (value.pickIndex >= value.leaves.length) {
        ctx.addIssue({
          code: 'custom',
          message: `pickIndex ${value.pickIndex} is out of range for ${value.leaves.length} leaves`,
        });
      }
    }),
});

const loopProps = z.object({
  eyebrow: text,
  tag: text,
  lines,
  highlightLast: z.boolean().optional(),
  ringLabel: text,
  note: text,
});

const dialLevel = z.number().int().min(0).max(4);

const storyItems = z
  .array(z.object({ label: text, value: text, amount: fillPct, highlight: z.boolean().optional() }))
  .min(1)
  .max(4);

const storyProps = z
  .object({
    act: z.enum(STORY_ACTS),
    lines: z.array(text).min(1).max(4),
    highlightIndex: z.number().int().min(0).optional(),
    source: text.optional(),
    note: text.optional(),
    level: dialLevel.optional(),
    fromLevel: dialLevel.optional(),
    checks: z
      .object({
        from: z.number().int().min(0).optional(),
        pass: z.number().int().min(0),
        total: z.number().int().min(1).max(20),
      })
      .optional(),
    items: storyItems.optional(),
    previous: storyItems.optional(),
    unit: z.enum(STORY_UNITS).optional(),
    days: z
      .array(z.tuple([z.number().int().min(0), z.number().int().min(0)]))
      .min(2)
      .max(31)
      .optional(),
    firstDay: z.number().int().min(1).max(31).optional(),
    repo: z
      .string()
      .regex(/^[\w.-]+\/[\w.-]+$/)
      .optional(),
    command: text.optional(),
    counts: z.array(z.number().int().min(0).max(99)).min(1).max(10).optional(),
    opening: z.boolean().optional(),
  })
  .superRefine((value, ctx) => {
    const fail = (message: string) => ctx.addIssue({ code: 'custom', message });
    if (value.highlightIndex !== undefined && value.highlightIndex >= value.lines.length) {
      fail(`highlightIndex ${value.highlightIndex} is out of range for ${value.lines.length} lines`);
    }
    if (value.act === 'dial' && value.level === undefined) fail('act dial needs a level');
    if (value.act === 'game' && !value.checks) fail('act game needs checks');
    if (value.checks && Math.max(value.checks.pass, value.checks.from ?? 0) > value.checks.total) {
      fail('checks cannot exceed checks.total');
    }
    if (['race', 'bars', 'cargo'].includes(value.act) && !value.items) {
      fail(`act ${value.act} needs items`);
    }
    if (value.act === 'command' && !value.command) fail('act command needs a command');
    if (['balance', 'coins', 'gates', 'terminals'].includes(value.act) && value.items?.length !== 2) {
      fail(`act ${value.act} needs exactly two items`);
    }
    if (value.previous && value.previous.length !== 2) fail('previous needs exactly two items');
    if (value.act === 'reviews' && !value.counts) fail('act reviews needs counts');
    if (value.act === 'logbook' && !value.days) fail('act logbook needs days');
    if (value.act === 'repo' && !(value.repo && value.command)) {
      fail('act repo needs a repo and a command');
    }
  });

const percent = z.number().min(0).max(100);

const walterItems = z
  .array(
    z.object({
      label: text,
      value: text,
      amount: percent,
    }),
  )
  .min(1)
  .max(4);

const walterProps = z
  .object({
    act: z.enum(WALTER_ACTS),
    lines: z.array(text).min(1).max(4),
    highlightIndex: z.number().int().min(0).optional(),
    note: text.optional(),
    source: text.optional(),
    payoff: z.boolean().optional(),
    items: walterItems.optional(),
    command: text.optional(),
    copy: text.optional(),
    target: text.optional(),
    when: text.optional(),
    where: text.optional(),
    prediction: text.optional(),
    from: percent.optional(),
    to: percent.optional(),
    knowLabel: text.optional(),
    year: text.optional(),
    strength: percent.optional(),
    touch: text.optional(),
    delayMs: z.number().int().min(50).max(2000).optional(),
    labels: z.array(text).min(1).max(8).optional(),
  })
  .superRefine((value, ctx) => {
    const fail = (message: string) => ctx.addIssue({ code: 'custom', message });
    if (value.highlightIndex !== undefined && value.highlightIndex >= value.lines.length) {
      fail(`highlightIndex ${value.highlightIndex} is out of range for ${value.lines.length} lines`);
    }
    const pairActs = ['tickleCompare', 'gentleStroke', 'studyScans', 'delayArc'];
    if (pairActs.includes(value.act) && value.items?.length !== 2) {
      fail(`act ${value.act} needs exactly two items`);
    }
    if (value.act === 'brainCopy' && !(value.command && value.copy && value.target)) {
      fail('act brainCopy needs command, copy and target');
    }
    if (value.act === 'cerebellumDesk' && !(value.when && value.where && value.prediction)) {
      fail('act cerebellumDesk needs when, where and prediction');
    }
    if (value.act === 'volumeKnob' && !(value.from !== undefined && value.to !== undefined && value.knowLabel)) {
      fail('act volumeKnob needs from, to and knowLabel');
    }
    if (value.act === 'studyScans' && !value.year) {
      fail('act studyScans needs year');
    }
    if (value.act === 'cableLink' && !(value.strength !== undefined && value.touch)) {
      fail('act cableLink needs strength and touch');
    }
    if (value.act === 'delayArc' && value.delayMs === undefined) {
      fail('act delayArc needs delayMs');
    }
  });

const PROPS_SCHEMAS: Record<SceneKind, z.ZodType> = {
  hook: hookProps,
  statement: statementProps,
  terminal: terminalProps,
  bars: barsProps,
  'file-tree': fileTreeProps,
  loop: loopProps,
  story: storyProps,
  cartoon: z.looseObject({ set: text }),
  walter: walterProps,
};

const sceneEnvelope = z.object({
  kind: z.enum(SCENE_KINDS),
  props: z.unknown(),
  frozenFrame: z.number().int().min(0).optional(),
});

/**
 * Validates a typed Remotion scene: the `kind` picks the props schema, so an
 * unknown kind, a missing prop or an out-of-range value fails loudly before
 * anything reaches the renderer.
 */
export function parseScene(input: unknown): SceneSpec {
  const envelope = sceneEnvelope.safeParse(input);
  if (!envelope.success) {
    throw new Error(`invalid scene: ${envelope.error.message}`);
  }
  const props = PROPS_SCHEMAS[envelope.data.kind].safeParse(envelope.data.props);
  if (!props.success) {
    throw new Error(`invalid scene: ${props.error.message}`);
  }
  const scene: Record<string, unknown> = { kind: envelope.data.kind, props: props.data };
  if (envelope.data.frozenFrame !== undefined) scene.frozenFrame = envelope.data.frozenFrame;
  return scene as unknown as SceneSpec;
}
