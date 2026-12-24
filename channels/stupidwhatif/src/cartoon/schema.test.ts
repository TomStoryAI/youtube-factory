import { describe, expect, it } from 'vitest';
import { checkShots, parseCartoon } from './schema';

const twelve = 'one two three four five six seven eight nine ten eleven twelve';
const shot = (id: string, props: object, scriptLine = twelve) => ({
  id,
  scriptLine,
  scene: { props },
});
const dave = { at: 'center', pose: 'stand', face: 'blank' };
const opening = shot('01', { set: 'kitchen', title: ['WHAT IF?'], dave });
const pops = (at: string) => ({ what: 'fridge', at, enter: 'pop', when: [0.2, 1] });
const second = (props: object, text?: string) =>
  checkShots([opening, shot('02', props, text)]).filter((line) => line.startsWith('shot 02'));

describe('parseCartoon', () => {
  it('names the wrong word and lists the allowed ones', () => {
    expect(() => parseCartoon({ set: 'kitchen', dave: { ...dave, pose: 'fly' } })).toThrow(
      /dave\.pose: unknown pose "fly"\. Use one of: stand, walk/,
    );
    expect(() =>
      parseCartoon({ set: 'kitchen', things: [{ what: 'dragon', at: 'left' }] }),
    ).toThrow(/things\.0\.what: unknown thing "dragon"/);
    expect(() => parseCartoon({ set: 'kitchen', dave: { ...dave, at: 'middle' } })).toThrow(
      /unknown spot "middle"/,
    );
  });

  it('refuses unknown fields, backwards times and text that leaves the frame', () => {
    expect(() => parseCartoon({ set: 'kitchen', colour: 'red' })).toThrow(/colour/);
    expect(() => parseCartoon({ set: 'kitchen', dave: { ...dave, when: [0.8, 0.2] } })).toThrow(
      /earlier start/,
    );
    expect(() => parseCartoon({ set: 'kitchen', dave: { ...dave, says: 'x'.repeat(37) } })).toThrow(
      /at most 36/,
    );
  });
});

it('lets Dave inflate, but only up to the balloon', () => {
  const grow = (belly: number) => ({ ...dave, belly: 1, change: { at: 0.5, belly } });
  expect(parseCartoon({ set: 'kitchen', dave: grow(4) }).dave?.change?.belly).toBe(4);
  expect(() => parseCartoon({ set: 'kitchen', dave: grow(5) })).toThrow(/change\.belly/);
});

describe('checkShots', () => {
  it('accepts a clean episode and compares it with spoken.md', () => {
    const rest = ['02', '03', '04', '05'].map((id, index) =>
      shot(id, { set: index % 2 ? 'kitchen' : 'street', dave, things: [pops('left')] }),
    );
    const shots = [opening, ...rest];
    expect(checkShots(shots, shots.map((item) => item.scriptLine).join('\n'))).toEqual([]);
    expect(checkShots(shots, 'something else')[0]).toMatch(/spoken\.md/);
  });

  it('finds two things on one spot, unless they are nudged or never meet', () => {
    expect(second({ set: 'kitchen', dave, things: [pops('center')] })[0]).toMatch(/same spot/);
    const nudged = { ...pops('center'), nudge: [0, -300] };
    expect(second({ set: 'kitchen', dave, things: [nudged] })).toEqual([]);
    const gone = { ...dave, when: [0, 0.2] };
    expect(second({ set: 'kitchen', dave: gone, things: [pops('center')] })).toEqual([]);
  });

  it('keeps frame 0 complete so the loop does not jump', () => {
    const jumpy = shot('01', { set: 'kitchen', title: ['A'], dave: { ...dave, enter: 'pop' } });
    expect(checkShots([jumpy])[0]).toMatch(/last frame of the loop/);
  });

  it('asks for action, a day card and a change of set', () => {
    const calm = { set: 'kitchen', dave };
    const busy = { ...calm, things: [pops('left')] };
    expect(second(calm)[0]).toMatch(/nothing happens/);
    expect(second(busy, 'Day two. Dave sits.')[0]).toMatch(/card/);
    const same = ['02', '03', '04'].map((id) => shot(id, busy));
    expect(checkShots([opening, ...same]).join()).toMatch(/shot 04: is the fourth/);
  });
});
