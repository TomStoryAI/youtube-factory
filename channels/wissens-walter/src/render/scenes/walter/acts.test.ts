import { readFileSync } from 'node:fs';
import { loadPlan } from '@youtube-factory/pipeline/episodes/plan';
import { parseScene, WALTER_ACTS } from '@youtube-factory/pipeline/episodes/scenes';
import { buildTimeline } from '@youtube-factory/pipeline/episodes/timeline';
import { expect, it } from 'vitest';
import config from '../../../../pipeline.config';
import { ACT_COMPONENTS } from './WalterScene';

const planPath = 'episodes/005-warum-du-dich-nicht-selbst-kitzeln-kannst/work/plan.json';
const captionsPath = 'episodes/005-warum-du-dich-nicht-selbst-kitzeln-kannst/work/captions.json';

it('has an animated component for every validated walter act', () => {
  expect(Object.keys(ACT_COMPONENTS).sort()).toEqual([...WALTER_ACTS].sort());
});

it('gives every 005 shot a valid walter scene', () => {
  const raw = JSON.parse(readFileSync(planPath, 'utf8'));
  expect(raw.shots).toHaveLength(10);
  for (const shot of raw.shots) {
    expect(shot.source).toBe('scene');
    expect(parseScene(shot.scene).kind).toBe('walter');
  }
  expect(
    raw.shots.map((shot: { scene: { props: { act: string } } }) => shot.scene.props.act),
  ).toEqual([
    'tickle',
    'tickleCompare',
    'brainCopy',
    'cerebellumDesk',
    'volumeKnob',
    'studyScans',
    'cableLink',
    'delayArc',
    'gentleStroke',
    'tickle',
  ]);
  expect(raw.shots[9].scene.props.payoff).toBe(true);
});

it('gives every 006 and 007 shot a valid walter scene and loop payoff', () => {
  const plans: Array<[string, string[]]> = [
    [
      'episodes/006-warum-regen-nach-erde-riecht/work/plan.json',
      [
        'rainHook',
        'geosminSource',
        'streptoSpores',
        'noseSpoon',
        'rainDrop',
        'bubbleBurst',
        'dryOils',
        'petrichorCard',
        'scentMix',
        'rainHook',
      ],
    ],
    [
      'episodes/007-warum-sich-nach-dem-drehen-die-welt-weiterdreht/work/plan.json',
      [
        'spinHook',
        'canals',
        'fluidLag',
        'hairSignal',
        'stillSpinning',
        'brainBelieves',
        'eyeJerk',
        'settleDial',
        'fixPoint',
        'spinHook',
      ],
    ],
  ];
  for (const [planPath, acts] of plans) {
    const raw = JSON.parse(readFileSync(planPath, 'utf8'));
    expect(raw.shots).toHaveLength(10);
    for (const shot of raw.shots) {
      expect(shot.source).toBe('scene');
      expect(parseScene(shot.scene).kind).toBe('walter');
    }
    expect(
      raw.shots.map((shot: { scene: { props: { act: string } } }) => shot.scene.props.act),
    ).toEqual(acts);
    expect(raw.shots[9].scene.props.payoff).toBe(true);
  }
});

it('keeps the approved caption-anchored timeline and freezes scene 01 on the loop-back', () => {
  const plan = loadPlan('005', '.', config);
  const captions = JSON.parse(readFileSync(captionsPath, 'utf8'));
  const shots = buildTimeline(plan, captions, undefined, config);
  expect(shots.slice(0, 10).map((shot) => shot.start)).toEqual([
    0, 2.48, 6.52, 11.26, 16.18, 21.04, 26.81, 31.11, 36.63, 42.44,
  ]);
  expect(shots[9].end).toBe(47.2);
  const loop = shots[10];
  expect(loop.id).toBe('10-loop');
  expect(loop.start).toBe(47.2);
  expect(loop.end).toBe(48);
  expect(loop.loopBack).toBe(true);
  expect(loop.motion.type).toBe('static');
  expect(loop.scene?.frozenFrame).toBe(0);
});
