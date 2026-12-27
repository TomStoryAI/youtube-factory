import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { hold, shotTimes } from './scene-time';

describe('shotTimes', () => {
  it('keeps the timing of a scene at both frame rates', () => {
    const shot = { start: 1, end: 3.5 };
    expect(shotTimes(shot, 30)).toEqual({
      from: 30,
      durationInFrames: 75,
      sceneFrom: 30,
      sceneLength: 75,
    });
    expect(shotTimes(shot, 60)).toEqual({
      from: 60,
      durationInFrames: 150,
      sceneFrom: 30,
      sceneLength: 75,
    });
  });

  it('leaves no empty picture between two shots', () => {
    // 19.951 s is a cut of Deep Build Lab 004 that used to flash the background.
    const cuts = [0, 1.017, 1.525, 4.342, 17.008, 19.951, 24.117];
    for (const fps of [30, 60]) {
      const shots = cuts.slice(1).map((end, i) => shotTimes({ start: cuts[i], end }, fps));
      shots.slice(1).forEach((shot, i) => {
        expect(shots[i].from + shots[i].durationInFrames).toBe(shot.from);
      });
    }
  });
});

describe('hold', () => {
  it('changes nothing in smooth channels', () => {
    for (const frame of [0, 0.5, 7, 7.5]) {
      expect(hold(frame)).toBe(frame);
      expect(hold(frame, 60)).toBe(frame);
    }
  });

  it('keeps a drawing at fewer poses', () => {
    expect([0, 0.5, 1, 1.5, 2, 2.5].map((frame) => hold(frame, 15))).toEqual([0, 0, 0, 0, 2, 2]);
    const frames = Array.from({ length: 60 }, (_, i) => i / 2);
    expect(new Set(frames.map((frame) => hold(frame, 12))).size).toBe(12);
  });
});

it('no scene reads real frames by accident', () => {
  const channels = resolve(import.meta.dirname, '../../../channels');
  const files = readdirSync(channels).flatMap((slug) => {
    try {
      const src = join(channels, slug, 'src');
      return readdirSync(src, { recursive: true, encoding: 'utf8' }).map((name) => join(src, name));
    } catch {
      return [];
    }
  });
  const scenes = files.filter((file) => file.endsWith('.tsx'));
  expect(scenes.length).toBeGreaterThan(30);
  for (const file of scenes) {
    const [, names = ''] =
      /import \{([^}]*)\} from 'remotion'/.exec(readFileSync(file, 'utf8')) ?? [];
    expect(names, file).not.toMatch(/useCurrentFrame(?! as useRealFrame)/);
  }
});
