// Builds storyboard.html from script.md (all shots and talk), story.json (looks) and pictures/. Usage: node build-board.mjs
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
const here = import.meta.dirname;
const s = JSON.parse(readFileSync(path.join(here, "story.json"), "utf8"));
// script.md: "# act", "## Shot 01 (14 seconds)", "> what we see" (the first one is the picture), "NAME: talk", "+ note"
s.shots = [];
let part = "";
for (const l of readFileSync(path.join(here, "script.md"), "utf8").split(/\r?\n/)) {
  const shot = /^## Shot (\d+) \((\d+) seconds\)/.exec(l), now = s.shots.at(-1);
  if (shot) s.shots.push({ id: shot[1], act: part, seconds: Number(shot[2]), picture: "", says: [] });
  else if (l.startsWith("## ")) throw new Error(`Cannot read this heading: ${l}`);
  else if (l.startsWith("# ")) part = l.slice(2).trim();
  else if (now && l.startsWith(">")) { if (now.picture) now.says.push(["", l.slice(1).trim()]); else now.picture = l.slice(1).trim(); }
  else if (now && /^[A-Z][A-Z -]*: *\S/.test(l)) now.says.push([l.slice(0, l.indexOf(":")), l.slice(l.indexOf(":") + 1).trim()]);
}
const esc = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const img = (f, alt) => `<img alt="${esc(alt).replace(/"/g, "&quot;")}" src="data:image/jpeg;base64,${readFileSync(path.join(here, "pictures", f)).toString("base64")}">`;
const mmss = (t) => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
let t = 0, act = "", body = "", pics = 0;
for (const x of s.shots) {
  if (x.act !== act) { if (act) body += "</div>"; act = x.act; body += `<h2>${esc(act)}</h2><div class="grid">`; }
  const f = `shot-${x.id}.jpg`, has = existsSync(path.join(here, "pictures", f));
  if (has) pics++;
  const says = x.says.map(([who, line]) => (who ? `<p class="say"><b>${esc(who)}</b>${esc(line)}</p>` : `<p class="see">${esc(line)}</p>`)).join("");
  const mood = /FLASHBACK/.test(x.picture) ? (/blue/.test(x.picture) ? " blue" : " red") : "";
  const head = `<div class="n"><b>${x.id}</b> ${mmss(t)} – ${mmss(t + x.seconds)}</div><p>${esc(x.picture)}</p>`;
  body += `<article class="${has ? "pic" : "txt"}${mood}">${has ? img(f, x.picture) : `<div class="in">${head}</div>`}<div class="in">${has ? head : ""}${says}</div></article>`;
  t += x.seconds;
}
body += "</div>";
const look = (k, name, line) => `<figure>${img(`look-${k}.jpg`, name)}<figcaption><b>${name}</b> ${line}</figcaption></figure>`;
writeFileSync(path.join(here, "storyboard.html"), `<!DOCTYPE html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Rheez: storyboard</title><style>
*{box-sizing:border-box}body{margin:0;background:#12100f;color:#e9e1d8;font:16px/1.5 "Segoe UI",system-ui,sans-serif}main{max-width:1240px;margin:auto;padding:40px 24px 80px}
h1{font-size:44px;line-height:1.1;margin:0 0 8px}h2{font-size:26px;margin:52px 0 16px;color:#e08a4e}.lead{max-width:62ch;color:#c4b8ac;margin:0 0 28px;font-size:18px}
.looks{display:grid;grid-template-columns:repeat(auto-fit,minmax(440px,1fr));gap:16px}figure{margin:0}img{display:block;width:100%;height:auto;border-radius:4px}figcaption{padding:8px 0;color:#c4b8ac;font-size:15px}figcaption b{color:#e9e1d8}
.grid{display:grid;gap:12px}article{display:grid;grid-template-columns:3fr 2fr;background:#1d1917;border-radius:4px;overflow:hidden}.pic .in{align-self:center}article img{border-radius:0}
.blue{background:#13242c}.red{background:#33150f}.in{padding:14px 24px}.n{color:#a89a8d;font-size:14px;font-variant-numeric:tabular-nums}.n b{color:#e08a4e;margin-right:8px}
p{margin:6px 0}.say{padding-left:0;font-size:17px;color:#fff}.say b{display:inline-block;margin-right:8px;font-size:13px;font-weight:600;color:#a89a8d}
.see{color:#c4b8ac;font-style:italic}
@media(max-width:760px){article{grid-template-columns:1fr}.txt .in+.in{padding-top:0}h1{font-size:34px}}
</style><main><h1>${esc(s.title)}</h1><p class="lead">${esc(s.message)}<br>${s.shots.length} shots, ${mmss(t)} long, wide format. The title is only a working title.</p><div class="looks">${look("rheez", "Rheez", "Rough on the outside. He softens only when he is alone.")}${look("implants", "Implants and virtual controls", "Threads of light plug in by themselves. No handles, no buttons.")}${look("veeman", "Veeman", "Lives in a sphere of water and speaks in blue light.")}${look("ship", "Vespula-1", "Flat and bronze. The blue lines make it different from every other ship of his race.")}</div>${body}</main></html>`);
console.log({ lines: s.shots.flatMap((x) => x.says).filter(([who]) => who).length, shots: s.shots.length, pictures: pics, length: mmss(t) });
