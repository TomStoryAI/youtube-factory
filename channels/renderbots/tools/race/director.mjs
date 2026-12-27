/** Turns races into something to watch: live ranking, camera, commentary. All of it is read off the race. */
import { FPS } from './physics.mjs';

/** Rank of every marble in every picture: finished ones first, then by depth. */
export function ranking(round) {
  const n = round.starters.length;
  const time = new Map(round.order.map((o) => [round.starters.indexOf(o.team), o.t]));
  return round.frames.map((frame, f) => {
    const t = f / FPS;
    const key = (i) => {
      const at = time.get(i);
      return at !== undefined && at <= t ? -1e6 + at : frame[i * 3 + 1];
    };
    const sorted = Array.from({ length: n }, (_, i) => i).sort((a, b) => key(a) - key(b));
    const rank = new Uint8Array(n);
    sorted.forEach((i, place) => {
      rank[i] = place;
    });
    return rank;
  });
}

/** Rows of the board glide to their new place instead of jumping. */
export function glide(ranks) {
  const rows = ranks.map((r) => Float32Array.from(r));
  for (let f = 1; f < rows.length; f++)
    for (let i = 0; i < rows[f].length; i++)
      rows[f][i] = rows[f - 1][i] + (ranks[f][i] - rows[f - 1][i]) * 0.13;
  return rows;
}

/** Which part of the race is on air: the front, or the fight for the last safe place. */
export function shots(round) {
  const first = round.order[0].t;
  const n = round.starters.length;
  if (round.keep === 1 || n < 9) return [{ from: 0, to: round.seconds, on: 'lead' }];
  const at = (k) => 3 + (first - 3) * k;
  return [
    { from: 0, to: at(0.34), on: 'lead' },
    { from: at(0.34), to: at(0.5), on: 'danger' },
    { from: at(0.5), to: at(0.74), on: 'lead' },
    { from: at(0.74), to: at(0.86), on: 'danger' },
    { from: at(0.86), to: round.seconds, on: 'lead' },
  ];
}

export function camera(round, ranks) {
  const list = shots(round);
  const y = new Float32Array(round.frames.length);
  const n = round.starters.length;
  let speed = 0;
  let shot = -1;
  for (let f = 0; f < y.length; f++) {
    const t = f / FPS;
    const now = list.findIndex((s) => t < s.to || s === list.at(-1));
    const byRank = [];
    for (let i = 0; i < n; i++) byRank[ranks[f][i]] = round.frames[f][i * 3 + 1];
    const seen = (from, count) => {
      const some = byRank.slice(from, from + count);
      return some.reduce((sum, v) => sum + v, 0) / some.length;
    };
    const finished = round.order.filter((o) => o.t <= t).length;
    let goal =
      list[now].on === 'danger'
        ? seen(Math.max(0, round.keep - 2), 4)
        : seen(0, Math.min(3, n)) - 1.5;
    if (finished > 0) goal = round.track.finish + 3.5;
    goal = Math.max(goal, round.track.finish + 2.5);
    if (now !== shot) {
      // A cut, not a pan: the picture jumps to the other group.
      if (shot !== -1) y[f] = goal;
      else y[f] = -4;
      shot = now;
      speed = 0;
      continue;
    }
    // A damped spring that never runs faster than the eye can follow.
    speed += ((goal - y[f - 1]) * 14 - speed * 7.2) / FPS;
    y[f] = y[f - 1] + speed / FPS;
  }
  return y;
}

const nth = (n) =>
  `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th')}`;

/** Short lines for the screen, each one true at its second. At most one every `gap` seconds. */
export function commentary(
  round,
  ranks,
  teams,
  { gap = 5.5, win = 'WINS THE CUP!', what = 'the round' } = {},
) {
  const name = (i) => teams[round.starters[i]].name;
  const lines = [];
  const free = (t) => lines.every((l) => Math.abs(l.t - t) >= gap);
  const say = (t, text, team, weight) => {
    if (t > 0 && t < round.seconds - 1) lines.push({ t, text, team, weight });
  };
  const picked = [];
  const first = round.order[0];
  const cut = round.order[round.keep - 1];
  const events = [];
  let leader = -1;
  let since = 0;
  for (let f = FPS * 6; f < ranks.length; f += 6) {
    const t = f / FPS;
    if (t > first.t - 1.5) break;
    const now = ranks[f].indexOf(0);
    if (now !== leader) {
      if (leader !== -1 && t - since > 4)
        events.push([t, `${name(now)} takes the lead from ${name(leader)}!`, now, 3]);
      leader = now;
      since = t;
    }
    const back = f - FPS * 8;
    if (back > FPS * 5)
      for (let i = 0; i < ranks[f].length; i++) {
        const [was, is] = [ranks[back][i] + 1, ranks[f][i] + 1];
        if (was - is >= Math.max(3, Math.round(ranks[f].length * 0.4)))
          events.push([
            t,
            `${name(i)} jumps from ${nth(was)} to ${nth(is)}!`,
            i,
            2 + (was - is) / 10,
          ]);
        if (is - was >= Math.max(3, Math.round(ranks[f].length * 0.45)))
          events.push([
            t,
            `${name(i)} drops from ${nth(was)} to ${nth(is)}!`,
            i,
            1 + (is - was) / 10,
          ]);
      }
  }
  say(
    first.t + 0.15,
    round.keep === 1
      ? `${teams[first.team].name} ${win}`
      : `${teams[first.team].name} wins ${what}!`,
    first.team,
    9,
  );
  if (round.keep > 1 && cut)
    say(cut.t + 0.1, `${teams[cut.team].name} takes the last safe place!`, cut.team, 9);
  for (const [t, text, i, weight] of events.sort((a, b) => b[3] - a[3])) {
    if (picked.filter((p) => p === i).length >= 2 || !free(t)) continue;
    if (lines.some((l) => l.text === text)) continue;
    picked.push(i);
    say(t, text, round.starters[i], weight);
  }
  return lines.sort((a, b) => a.t - b.t);
}
