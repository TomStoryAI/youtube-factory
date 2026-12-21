import { z } from 'zod';

export const SCENE_KINDS = ['hook', 'statement', 'terminal', 'bars', 'file-tree', 'loop'] as const;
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

export interface SceneSpecMap {
  hook: HookSceneProps;
  statement: StatementSceneProps;
  terminal: TerminalSceneProps;
  bars: BarsSceneProps;
  'file-tree': FileTreeSceneProps;
  loop: LoopSceneProps;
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

const PROPS_SCHEMAS: Record<SceneKind, z.ZodType> = {
  hook: hookProps,
  statement: statementProps,
  terminal: terminalProps,
  bars: barsProps,
  'file-tree': fileTreeProps,
  loop: loopProps,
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
