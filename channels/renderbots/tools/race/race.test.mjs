import { describe, expect, it } from 'vitest';
import { playCup } from './cup.mjs';
import { camera, commentary, ranking, shots } from './director.mjs';
import { place, R, race } from './physics.mjs';
import { fileFor } from './render.mjs';
import { SHOWS, timeline } from './shows.mjs';
import { TEAMS } from './teams.mjs';
import { buildTrack, HALF } from './track.mjs';

const sprint = SHOWS.short1;
const teams = sprint.teams.map((code) => TEAMS.find((t) => t.code === code));
const options = { seed: sprint.seed, rounds: sprint.rounds, tail: sprint.tail };
const [round] = playCup(teams, options);

describe('physics', () => {
  it('plays the same race for the same seed', () => {
    const [again] = playCup(teams, options);
    expect(again.order).toEqual(round.order);
    expect(again.frames.at(-1)).toEqual(round.frames.at(-1));
  });
  it('plays another race for another seed', () => {
    const [other] = playCup(teams, { ...options, seed: 12 });
    expect(other.order).not.toEqual(round.order);
  });
  it('keeps every marble between the walls and off its neighbours', () => {
    for (const frame of round.frames) {
      for (let i = 0; i < teams.length; i++) {
        expect(Math.abs(frame[i * 3])).toBeLessThan(HALF);
        for (let j = 0; j < i; j++) {
          const gap = Math.hypot(frame[i * 3] - frame[j * 3], frame[i * 3 + 1] - frame[j * 3 + 1]);
          expect(gap).toBeGreaterThan(R * 2 * 0.85);
        }
      }
    }
  });
  it('holds the marbles until the gate opens', () => {
    const track = buildTrack({ seed: 1, plan: [['pins', 2]] });
    const { frames } = race(track, 3, { limit: 2.9 });
    for (const frame of frames)
      for (let i = 0; i < 3; i++) expect(frame[i * 3 + 1]).toBeGreaterThan(0.4);
    const gate = track.parts.find((p) => p.kind === 'gate');
    expect([place(gate, 2.9), place(gate, 3)]).toEqual([gate, null]);
  });
});

describe('cup', () => {
  it('sends exactly the first ones on and nobody twice', () => {
    const small = [
      { name: 'a', keep: 4, plan: [['pins', 3]] },
      { name: 'b', keep: 1, plan: [['zigzag', 2]] },
    ];
    const [a, b] = playCup(teams, { seed: 3, rounds: small, tail: 1 });
    expect(a.through).toHaveLength(4);
    expect([...a.through, ...a.out].sort()).toEqual(teams.map((_, i) => i));
    expect(b.starters.toSorted()).toEqual(a.through.toSorted());
    expect(b.through).toEqual([b.order[0].team]);
  });
});

describe('director', () => {
  const ranks = ranking(round);
  it('ranks by depth and puts the winner first at the end', () => {
    expect(ranks.at(-1)[round.starters.indexOf(round.order[0].team)]).toBe(0);
    expect([...ranks[200]].sort()).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
  });
  it('covers the whole race with shots and never looks below the finish', () => {
    const list = shots({ ...round, keep: 20, starters: Array(24).fill(0) });
    expect(list[0].from).toBe(0);
    expect(list.at(-1).to).toBe(round.seconds);
    for (let i = 1; i < list.length; i++) expect(list[i].from).toBe(list[i - 1].to);
    expect(Math.min(...camera(round, ranks))).toBeGreaterThan(round.track.finish);
  });
  it('names the real winner at the real time', () => {
    const lines = commentary(round, ranks, teams, { win: 'WINS!' });
    const win = lines.find((l) => l.text.endsWith('WINS!'));
    expect(win.team).toBe(round.order[0].team);
    expect(win.t - round.order[0].t).toBeCloseTo(0.15);
  });
});

it('puts the parts of a film one after another', () => {
  const rounds = [{ seconds: 10 }, { seconds: 20 }];
  const { parts, seconds } = timeline({ size: [1920, 1080] }, rounds);
  expect(parts.map((p) => p.kind)).toEqual(['intro', 'race', 'board', 'intro', 'race', 'podium']);
  for (let i = 1; i < parts.length; i++)
    expect(parts[i].start).toBeCloseTo(parts[i - 1].start + parts[i - 1].seconds);
  expect(seconds).toBeCloseTo(parts.at(-1).start + parts.at(-1).seconds);
});

it('serves only scripts of the race folder and Three.js', () => {
  expect(fileFor('/film.js')).toMatch(/race.film\.js$/);
  expect(fileFor('/three/build/three.module.js')).toMatch(/three\.module\.js$/);
  expect(fileFor('/../../channel.json')).toBeUndefined();
  expect(fileFor('/%2e%2e%2f%2e%2e%2fchannel.json')).toBeUndefined();
});

describe('the year', () => {
  const { seed, rounds: months } = SHOWS.year1;
  it('has twelve months and loses somebody in every one', () => {
    expect(months).toHaveLength(12);
    let left = TEAMS.length;
    for (const { keep } of months) {
      expect(keep).toBeLessThan(left);
      left = keep;
    }
    expect(left).toBe(1);
  });
  it('changes the physics: the same track runs differently on ice, in wind and with half gravity', () => {
    const track = buildTrack({ seed, plan: [['pins', 4]], opens: 1 });
    const end = (air) => race(track, 4, { limit: 4, air }).frames.at(-1).join();
    const all = [{}, { grip: 0 }, { wind: 13 }, { gravity: 0.5 }, { bounce: 1.8 }].map(end);
    expect(new Set(all).size).toBe(5);
  });
  it('never needs a kick', () => {
    for (const round of playCup(TEAMS, { seed, rounds: months, tail: 9 }))
      expect([round.name, round.nudges.length]).toEqual([round.name, 0]);
  }, 60_000);
});
