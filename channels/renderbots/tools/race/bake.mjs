#!/usr/bin/env node
/** Plays a show once and stores it: build/race/<show>/show.json and show.bin. Usage: bake.mjs <show> */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { playCup } from './cup.mjs';
import { camera, commentary, glide, ranking } from './director.mjs';
import { SHOWS, timeline } from './shows.mjs';
import { TEAMS } from './teams.mjs';

export function bake(id) {
  const show = SHOWS[id];
  if (!show) throw new Error(`unknown show ${id}; there are: ${Object.keys(SHOWS).join(', ')}`);
  const teams = show.teams ? show.teams.map((c) => TEAMS.find((t) => t.code === c)) : TEAMS;
  const played = playCup(teams, { seed: show.seed, rounds: show.rounds, tail: show.tail });
  const floats = [];
  let offset = 0;
  const keep = (list) => {
    const at = offset;
    for (const part of list) {
      floats.push(part);
      offset += part.length;
    }
    return at;
  };
  const rounds = played.map((round) => {
    const ranks = ranking(round);
    return {
      name: round.name,
      rule: round.rule,
      look: round.look,
      weather: round.weather,
      wind: round.air?.wind,
      keep: round.keep,
      seconds: round.seconds,
      count: round.frames.length,
      starters: round.starters,
      order: round.order,
      through: round.through,
      out: round.out,
      nudges: round.nudges.length,
      track: round.track,
      hits: round.hits.map((h) =>
        h.map((v) => (typeof v === 'number' ? Math.round(v * 1e3) / 1e3 : v)),
      ),
      lines: commentary(round, ranks, teams, {
        win: show.win,
        gap: show.gap,
        what: show.year ? round.name : 'the round',
      }),
      at: {
        frames: keep(round.frames),
        rows: keep(glide(ranks)),
        camera: keep([camera(round, ranks)]),
      },
    };
  });
  const all = new Float32Array(offset);
  let at = 0;
  for (const part of floats) {
    all.set(part, at);
    at += part.length;
  }
  const line = timeline(show, played);
  return {
    json: {
      id,
      size: show.size,
      seed: show.seed,
      hook: show.hook,
      year: show.year,
      title: show.title,
      preview: show.preview,
      champion: show.champion,
      ask: show.ask,
      music: show.music,
      end: show.end,
      teams,
      rounds,
      ...line,
    },
    bin: Buffer.from(all.buffer),
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const id = process.argv[2];
  const { json, bin } = bake(id);
  const out = join('build', 'race', id);
  mkdirSync(out, { recursive: true });
  writeFileSync(join(out, 'show.json'), JSON.stringify(json));
  writeFileSync(join(out, 'show.bin'), bin);
  for (const r of json.rounds) {
    const names = (list) => list.map((i) => json.teams[i].name).join(', ');
    console.log(`${r.name}: ${r.seconds.toFixed(0)} s, ${r.nudges} kicks, out: ${names(r.out)}`);
    for (const l of r.lines) console.log(`   ${l.t.toFixed(1)} ${l.text}`);
  }
  const final = json.rounds.at(-1).order.map((o) => json.teams[o.team].name);
  console.log(`film ${json.seconds.toFixed(1)} s | result: ${final.join(', ')}`);
}
