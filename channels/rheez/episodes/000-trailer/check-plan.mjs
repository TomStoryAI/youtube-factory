// Checks shot-plan.md against script.md: same shots, same seconds, same talk, and enough time to say every line. Usage: node check-plan.mjs
import { readFileSync } from "node:fs";
import path from "node:path";
const read = (f) => readFileSync(path.join(import.meta.dirname, f), "utf8").split(/\r?\n/);
const parse = (f) => {
  const shots = {};
  let id = "", cut = null;
  for (const l of read(f)) {
    const s = /^## Shot (\d+) \((\d+) seconds\)/.exec(l), c = /^### (\d+)([a-z]) · (\d+(?:\.\d)?) seconds · /.exec(l), t = /^([A-Z][A-Z -]*)(?: \(([^)]*)\))?: *(\S.*)$/.exec(l);
    if (s) { id = s[1]; shots[id] = { seconds: Number(s[2]), cuts: [], talk: [] }; cut = null; }
    else if (l.startsWith("### ")) { if (!c || c[1] !== id) throw new Error(`Cannot read this cut: ${l}`); cut = { id: c[1] + c[2], seconds: Number(c[3]), words: 0, parts: 0, speaks: false }; shots[id].cuts.push(cut); }
    else if (id && t) { shots[id].talk.push(`${t[1]}: ${t[3]}`); if (cut) { cut.words += t[3].split(/\s+/).length; cut.speaks ||= /we see him speak/.test(t[2] ?? ""); } }
    else if (cut && /^- \*\*(Starts|Moves|Ends|Camera|Light|Sound):\*\* \S/.test(l)) cut.parts++;
  }
  return shots;
};
const script = parse("script.md"), plan = parse("shot-plan.md"), bad = [];
if (Object.keys(script).join() !== Object.keys(plan).join()) bad.push("different shots");
for (const [id, s] of Object.entries(script)) {
  const p = plan[id];
  if (!p) continue;
  const sum = p.cuts.reduce((a, c) => a + c.seconds, 0);
  if (sum !== s.seconds || p.seconds !== s.seconds) bad.push(`shot ${id}: cuts ${sum} s, script ${s.seconds} s`);
  if (p.talk.join("|") !== s.talk.join("|")) bad.push(`shot ${id}: different talk`);
  // a voice we do not see may run on over the next pictures, so there the whole shot counts
  const words = p.cuts.reduce((a, c) => a + c.words, 0);
  if (words / p.seconds > 2.3) bad.push(`shot ${id}: ${words} words in ${p.seconds} s`);
  for (const c of p.cuts) {
    if (c.parts !== 6) bad.push(`${c.id}: ${c.parts} of 6 details`);
    if (c.speaks && c.words / c.seconds > 2.3) bad.push(`${c.id}: ${c.words} words in ${c.seconds} s`);
  }
}
const cuts = Object.values(plan).flatMap((p) => p.cuts), sum = (l) => l.reduce((a, c) => a + c.seconds, 0);
console.log({ cuts: cuts.length, seconds: sum(cuts), talking: cuts.filter((c) => c.speaks).map((c) => c.id).join(" "), talkingSeconds: sum(cuts.filter((c) => c.speaks)), problems: bad });
process.exitCode = bad.length ? 1 : 0;
