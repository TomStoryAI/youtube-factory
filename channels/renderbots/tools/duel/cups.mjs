/** A shell game: three rounds, more cups and faster hands each time. The hands are drawn by lot, the cat stays honest. */
import { random } from '../race/physics.mjs';

export const ROUNDS = [
  { cups: 3, moves: 6, step: 0.5, show: 1.3 },
  { cups: 4, moves: 9, step: 0.34, show: 1 },
  { cups: 5, moves: 14, step: 0.235, show: 1 },
];
export const [DOWN, ASK, REVEAL] = [0.3, 2.1, 1.35];

export function shell(seed) {
  const rand = random(seed);
  const events = [];
  let t = 0;
  const rounds = ROUNDS.map(({ cups, moves, step, show }, n) => {
    const start = t;
    const first = Math.floor(rand() * cups);
    let cat = first;
    let before = '';
    const from = start + show + DOWN;
    events.push({ t: start + show, kind: 'down', x: 0, y: 0, who: n });
    const swaps = Array.from({ length: moves }, (_, i) => {
      let a;
      let b;
      do {
        // Two of three moves touch the cat, otherwise nobody has to look.
        a = rand() < 0.66 ? cat : Math.floor(rand() * cups);
        b = Math.floor(rand() * cups);
      } while (a === b || `${Math.min(a, b)}${Math.max(a, b)}` === before);
      before = `${Math.min(a, b)}${Math.max(a, b)}`;
      if (cat === a) cat = b;
      else if (cat === b) cat = a;
      const at = from + i * step;
      events.push({ t: at, kind: 'swap', x: ((a + b) / (cups - 1) - 1) * 350, y: 0, who: n });
      return { t: at, a, b, over: rand() < 0.5 };
    });
    const ask = from + moves * step + 0.1;
    const reveal = ask + ASK;
    for (let i = 0; i < 3; i++)
      events.push({ t: ask + i * (ASK / 3), kind: 'tick', x: 0, y: 0, who: n });
    events.push({ t: reveal, kind: 'reveal', x: 0, y: 0, who: n });
    t = reveal + REVEAL;
    return { cups, step, start, show, from, first, cat, swaps, ask, reveal, end: t };
  });
  events.push({ t, kind: 'win', x: 0, y: 0 });
  return { seconds: Math.round((t + 2) * 60) / 60, rounds, events, winner: rounds.at(-1).cat };
}
