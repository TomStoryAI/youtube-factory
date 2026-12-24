import { z } from 'zod';
import { SETS } from './sets';
import { THINGS } from './things';
import * as W from './words';

const word = (what: string, allowed: readonly string[]) =>
  z.string().superRefine((value, ctx) => {
    if (!allowed.includes(value)) {
      ctx.addIssue({
        code: 'custom',
        message: `unknown ${what} "${value}". Use one of: ${allowed.join(', ')}`,
      });
    }
  });
const keys = (list: object) => Object.keys(list);

const spot = word('spot', W.SPOTS);
const face = word('face', keys(W.FACES));
const pose = word('pose', keys(W.POSES));
const thingName = word('thing', keys(THINGS));
const moment = z.number().min(0).max(1);
const span = z
  .tuple([moment, moment])
  .refine(([from, to]) => from < to, 'needs an earlier start than end, like [0.2, 1]');
const belly = z.number().int().min(0).max(4);
const label = z.string().min(1).max(10, 'a label has at most 10 characters');

const shared = {
  at: spot,
  nudge: z.tuple([z.number(), z.number()]).optional(),
  size: z.number().min(0.2).max(2).optional(),
  flip: z.boolean().optional(),
  move: word('move', keys(W.MOVES)).optional(),
  enter: word('enter', keys(W.ENTERS)).optional(),
  when: span.optional(),
  goTo: spot.optional(),
  goWhen: span.optional(),
  says: z.string().min(1).max(36, 'a speech bubble has at most 36 characters').optional(),
  saysWhen: span.optional(),
};

const dave = z.strictObject({
  ...shared,
  pose,
  face,
  holds: thingName.optional(),
  wears: z.array(word('piece of clothing', keys(W.WEARS))).optional(),
  beard: z.number().int().min(0).max(3).optional(),
  belly: belly.optional(),
  change: z
    .strictObject({
      at: moment,
      pose: pose.optional(),
      face: face.optional(),
      holds: thingName.nullable().optional(),
      belly: belly.optional(),
    })
    .optional(),
});

const thing = z.strictObject({
  ...shared,
  what: thingName,
  face: face.optional(),
  label: label.optional(),
  count: z.number().int().min(1).max(7).optional(),
  front: z.boolean().optional(),
  change: z.strictObject({ at: moment, face: face.optional(), label: label.optional() }).optional(),
});

const cartoon = z.strictObject({
  set: word('set', keys(SETS)),
  light: word('light', keys(W.LIGHTS)).optional(),
  camera: word('camera', keys(W.CAMERAS)).optional(),
  effect: word('effect', keys(W.EFFECTS)).optional(),
  title: z
    .array(z.string().min(1).max(18, 'a title line has at most 18 characters'))
    .min(1)
    .max(4)
    .optional(),
  card: z.string().min(1).max(12, 'a card has at most 12 characters').optional(),
  fig: z.string().min(1).max(28, 'a fig line has at most 28 characters').optional(),
  dave: dave.optional(),
  things: z.array(thing).max(7).optional(),
});

export type Cartoon = z.infer<typeof cartoon>;
export type DaveSpec = z.infer<typeof dave>;
export type ThingSpec = z.infer<typeof thing>;

export function parseCartoon(input: unknown): Cartoon {
  const result = cartoon.safeParse(input);
  if (result.success) return result.data;
  throw new Error(
    result.error.issues
      .map((issue) => `${issue.path.join('.') || 'scene'}: ${issue.message}`)
      .join('\n'),
  );
}

export interface CheckedShot {
  id: string;
  scriptLine: string;
  scene?: { props: unknown };
}

const words = (text: string) => text.split(/\s+/).filter(Boolean).length;
const plain = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

function checkScene(scene: Cartoon, first: boolean, say: (message: string) => void) {
  const cast = [
    ...(scene.dave ? [{ name: 'dave', ...scene.dave }] : []),
    ...(scene.things ?? []).map((item) => ({ name: item.what, ...item })),
  ];
  if (cast.length === 0) say('is empty; add dave or a thing');

  for (const item of cast) {
    const [from, to] = item.when ?? [0, 1];
    const enters = (item.enter ?? 'none') !== 'none';
    if (item.change && (item.change.at <= from || item.change.at >= to)) {
      say(`${item.name}.change.at must lie between ${from} and ${to}`);
    }
    if (first && from === 0 && enters) {
      say(
        `${item.name} may not use enter at the start: frame 0 is also the last frame of the loop`,
      );
    }
    if (from > 0 && !enters) {
      say(`${item.name} appears later, so it needs an enter word such as pop`);
    }
  }
  cast.forEach((one, a) => {
    for (const two of cast.slice(a + 1)) {
      const [f1, t1] = one.when ?? [0, 1];
      const [f2, t2] = two.when ?? [0, 1];
      if (one.at === two.at && !one.nudge && !two.nudge && f1 < t2 && f2 < t1) {
        say(
          `${one.name} and ${two.name} stand on the same spot "${one.at}"; move one or add nudge`,
        );
      }
    }
  });
  const happens = cast.some(
    (item) => item.change || item.goTo || item.says || (item.enter ?? 'none') !== 'none',
  );
  if (!first && !happens) say('nothing happens; add change, goTo, enter or says to someone');
}

/** Every broken rule of an episode, one readable sentence each. */
export function checkShots(shots: CheckedShot[], spoken?: string): string[] {
  const problems: string[] = [];
  const looks: string[] = [];

  shots.forEach((shot, index) => {
    const say = (message: string) => problems.push(`shot ${shot.id}: ${message}`);
    let scene: Cartoon;
    try {
      scene = parseCartoon(shot.scene?.props);
    } catch (error) {
      for (const message of (error as Error).message.split('\n')) say(message);
      looks.push(`? ${index}`);
      return;
    }
    looks.push(`${scene.set}, ${scene.light ?? 'day'}`);
    checkScene(scene, index === 0, say);

    if (index === 0 && !scene.title) say('the first shot needs a title with the question');
    if (index === 0 && words(shot.scriptLine) > 14) {
      say('the opening question has at most 14 words');
    }
    if (/^day\b/i.test(shot.scriptLine) && !/^day \d+$/i.test(scene.card ?? '')) {
      say('starts with "Day", so it needs a card like "DAY 12"');
    }
    if (index > 2 && looks.slice(-4).every((look) => look === looks[index])) {
      say(`is the fourth shot in a row in "${looks[index]}"; change the set or the light`);
    }
  });

  const script = shots.map((shot) => shot.scriptLine).join(' ');
  const total = words(script);
  if (total < 60 || total > 120) problems.push(`episode: ${total} spoken words; use 60 to 120`);
  if (spoken !== undefined && plain(spoken) !== plain(script)) {
    problems.push('episode: spoken.md and the scriptLine texts in plan.json differ');
  }
  return problems;
}
