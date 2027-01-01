// Draws the moving preview with the installed Chrome.
//   node preview/render.mjs stills preview 3,10,20   one sheet of moments: out/stills.jpg
//   node preview/render.mjs film preview             out/rheez-preview.mp4 (needs out/sound.wav from sound.mjs)
// Instead of preview: reveal (the reveal of Rheez) opening (shots 01 to 03 as a scene) or trailer. Their sound comes from <name>-sound.mjs.
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync } from "node:fs";
import { createServer } from "node:http";
import path from "node:path";
import { chromium } from "playwright-core";
import sharp from "sharp";
import { lines, mouth, voice } from "./voices.mjs";
const [, , job, which = "preview", list = ""] = process.argv;
const { FPS, seconds } = await import(which === "preview" ? "./film.mjs" : `./${which}-film.mjs`);
const here = import.meta.dirname, out = path.join(here, "out"), PAGES = 2;
mkdirSync(out, { recursive: true });
const talk = JSON.stringify({ lines, mouths: Object.fromEntries(lines.map((l) => [l.id, mouth(l.id, FPS)])), lengths: Object.fromEntries(lines.map((l) => [l.id, voice(l.id).seconds])) });
const types = { ".html": "text/html", ".mjs": "text/javascript", ".jpg": "image/jpeg", ".png": "image/png" };
// clips from a video model lie outside the repo; CLIPS=folder uses them. clips.json: [{ name, cut, from, fps }]
const clipDir = process.env.CLIPS, clips = clipDir ? JSON.parse(readFileSync(path.join(clipDir, "clips.json"), "utf8")).flatMap((c) => { const dir = path.join(clipDir, c.name), all = existsSync(dir) ? readdirSync(dir).filter((f) => /^\d+\.(png|jpg)$/.test(f)) : []; return all.length ? [{ ...c, count: all.length, type: all[0].slice(-3) }] : []; }) : [];
const server = createServer((q, r) => {
  const name = q.url === "/" ? which === "preview" ? "/page.html" : `/${which}.html` : q.url;
  if (name === "/clips.json") return r.setHeader("content-type", "application/json").end(JSON.stringify(clips));
  if (clipDir && /^\/clips\/[\w-]+\/\d+\.(png|jpg)$/.test(name)) return r.setHeader("content-type", types[path.extname(name)]).end(readFileSync(path.join(clipDir, name.slice(7))));
  if (name === "/talk.json") return r.setHeader("content-type", "application/json").end(talk);
  if (!/^\/(page\.html|film\.mjs|(reveal|opening|trailer)\.html|(reveal|opening|trailer)-film\.mjs|assets\/[\w-]+\.jpg)$/.test(name)) return r.writeHead(404).end();
  r.setHeader("content-type", types[path.extname(name)]).end(readFileSync(path.join(here, name)));
});
await new Promise((d) => server.listen(0, "127.0.0.1", d));
const browser = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--ignore-gpu-blocklist"] });
const open = async () => {
  const page = await browser.newPage(), errors = [];
  const broken = new Promise((_, no) => page.on("pageerror", (e) => { errors.push(e.message); no(e); })); broken.catch(() => {});
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await Promise.race([broken, page.waitForFunction(() => window.ready, null, { timeout: 40000 })]).catch(() => { throw new Error(errors.join("\n") || "page not ready"); });
  return { clean: () => page.evaluate(() => { window.clean = true; }), close: () => page.close(), at: async (t) => { try { return Buffer.from(await page.evaluate((x) => window.picture(x), t), "base64"); } catch (e) { throw new Error(`second ${t}: ${e.message}`); } } };
};
try {
  if (job === "starts") { // name=second,…: clean first pictures for a video model, only what is between the bars. OUT=folder
    const page = await open(); await page.clean();
    for (const [name, t] of list.split(",").map((s) => s.split("="))) await sharp(await page.at(Number(t))).extract({ left: 0, top: 83, width: 1280, height: 554 }).resize(...(process.env.LARGE ? [1280, 554] : [960, 416]), { fit: "fill", kernel: "lanczos3" }).png().toFile(path.join(process.env.OUT, `${name}.png`));
  } else if (job === "stills") {
    const page = await open(), times = list.split(",").map(Number), cols = times.length > 4 ? 3 : 2, w = 640, h = 360, parts = [];
    for (const [i, t] of times.entries()) parts.push({ input: await sharp(await page.at(t)).resize(w, h).toBuffer(), left: (i % cols) * w, top: Math.floor(i / cols) * h });
    await sharp({ create: { width: cols * w, height: Math.ceil(times.length / cols) * h, channels: 3, background: "#222" } }).composite(parts).jpeg({ quality: 90 }).toFile(path.join(out, "stills.jpg"));
  } else {
    const began = Date.now(); let pages = await Promise.all(Array.from({ length: PAGES }, open)); const rate = Number(process.env.RATE) || FPS, total = Math.round((Number(process.env.UNTIL) || seconds) * rate), file = process.env.FILE ?? path.join(out, `rheez-${which}.mp4`); // RATE: pictures a second, UNTIL: stop there
    const ffmpeg = path.join(here, "../../../../../node_modules/@remotion/compositor-win32-x64-msvc/ffmpeg.exe");
    const f = spawn(ffmpeg, ["-y", "-loglevel", "error", "-f", "image2pipe", "-c:v", "mjpeg", "-framerate", String(rate), "-i", "-", "-i", path.join(out, which === "preview" ? "sound.wav" : `${which}.wav`), "-c:v", "libx264", "-preset", "veryfast", "-crf", process.env.CRF ?? "21", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "320k", "-shortest", "-movflags", "+faststart", file], { stdio: ["pipe", "inherit", "inherit"] });
    const done = new Promise((ok, no) => f.on("close", (c) => (c ? no(new Error(`ffmpeg stopped with ${c}`)) : ok())));
    for (let i = Math.round((Number(process.env.SINCE) || 0) * rate); i < total; i += PAGES) { // SINCE: start there, to draw one scene again
      if (i && i % 500 === 0) { await Promise.all(pages.map((p) => p.close())); pages = await Promise.all(Array.from({ length: PAGES }, open)); console.log(`${i} of ${total} pictures`); } // Chrome keeps every loaded picture until the page closes and then refuses new ones
      for (const b of await Promise.all(pages.map((p, k) => (i + k < total ? p.at((i + k) / rate) : null)))) if (b && !f.stdin.write(b)) await new Promise((d) => f.stdin.once("drain", d));
    }
    f.stdin.end(); await done;
    console.log({ pictures: total, seconds: total / rate, took: Math.round((Date.now() - began) / 1000) });
  }
} finally { await browser.close(); server.close(); }
