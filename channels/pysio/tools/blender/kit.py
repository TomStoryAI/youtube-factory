"""The one command for Pysio's films. Run with ../../.cache/venv/Scripts/python.exe

kit.py status                                  which scene has what
kit.py preview SCENE [PART ...]                quick rough film          -> scenes/SCENE/preview.mp4
kit.py clip    SCENE [PART ...] [--voice pl]   finished film of a scene  -> scenes/SCENE/clip.mp4 (clip.pl.mp4 with voices)
kit.py stills  SCENE OUT.jpg COLS PART:t,t ... single moments (seconds) on one sheet, in preview quality; --fine for full quality
kit.py film    [--voice pl] [--preview]        joins all scenes          -> film.stumm.mp4 / film.pl.mp4 / film.preview.mp4
kit.py voice   SCENE                           listens to the recordings in scenes/SCENE/voice/<lang>/ and notes when his mouth moves
kit.py texts                                   writes spoken.<lang>.md from the scripts of the scenes

SCENE: folder name or its number (1 = 01-schlafzimmer). --episode 001 is the default.
Everything runs through guard.py, which keeps the computer usable.
Only what has changed is rendered. build/ and sets/*/layers-* may be deleted at any time.
"""
import argparse
import concurrent.futures as cf
import hashlib
import json
import os
import pathlib
import re
import shutil
import subprocess
import sys
import time

from PIL import Image

import guard
import script as sc
import zzz
from parts import RATE

HERE = pathlib.Path(__file__).resolve().parent
CHANNEL = HERE.parents[1]
SETS = CHANNEL / "sets"
WORKERS = guard.HEAVY.places            # how many run at once on this computer is decided in guard.py only
HEAP = 90                               # pictures per Blender at most: it never grows big, and small jobs get their turn in between
DRAWS = ("acting", "drawn_pysio", "glide", "glide_playroom", "inkdraw", "moves", "paintkit", "parts", "poses", "props", "rooms", "speech", "timing")          # what a picture depends on
QUALITY = {"fine": dict(size=[2400, 1350], samples=32, target=[1920, 1080], every=1, crf=15),
           "rough": dict(size=[960, 540], samples=6, target=[960, 540], every=RATE // 10, crf=22)}

# "fast": the usual way of the AAC encoder in ffmpeg 9.1 never ends with some sounds (short effects, 2026-12-29)
AAC = ["-c:a", "aac", "-aac_coder", "fast", "-ac", "2", "-b:a", "192k"]


def mark(*files):
    h = hashlib.sha1()
    for f in files:
        h.update(f.encode() if isinstance(f, str) else f.name.encode() + f.read_bytes())
    return h.hexdigest()[:16]


def blender(job, tmp):
    f = tmp / f"job-{hashlib.sha1(json.dumps(job).encode()).hexdigest()[:12]}.json"
    f.write_text(json.dumps(job), encoding="utf8")
    for last in (False, True):              # finished pictures are kept, so a second try only does the rest
        r = guard.blender("-b", "--factory-startup", "--python-exit-code", "1", "-P", HERE / "studio.py", "--", f, kind=guard.LIGHT if job["do"] in ("plan", "names") else guard.HEAVY)          # planning draws nothing
        if not r.returncode and "JOB DONE" in r.stdout:
            break
        if last or job["do"] not in ("figure", "whole", "room"):
            raise RuntimeError(f"{r.peak:.1f} GB memory at most\n{r.stdout[-3500:]}")
        print(f"   {job['do']}: Blender stopped early ({r.peak:.1f} GB memory at most), trying again", flush=True)
    f.unlink()
    if job["do"] in ("figure", "whole", "room"):
        print(f"   {job['do']}: {len(job['items'])} done, {r.peak:.1f} GB memory at most", flush=True)


def together(fn, jobs, workers=WORKERS):
    with cf.ThreadPoolExecutor(workers) as ex:
        for f in [ex.submit(fn, *j) for j in jobs]:
            f.result()


def pieces(items, at_least, heap=HEAP):
    """Items in a few heaps, neighbours together (they share most of their shapes)."""
    n = max(min(WORKERS, max(1, len(items) // at_least)), -(-len(items) // heap)) if items else 0
    return [items[round(i * len(items) / n):round((i + 1) * len(items) / n)] for i in range(n)]


class Scene:
    def __init__(self, folder, voice=""):
        self.dir, self.voice = folder, voice
        self.build = folder / "build"
        self.code = folder / "scene.py"

    def prepare(self):
        self.build.mkdir(exist_ok=True)
        os.environ["PYSIO_VOICE"] = self.voice

    # ---------------------------------------------------------- which pictures
    def guess(self):
        """The Polish lines: his mouth follows them as long as there is no recording. Other words in script.md change no picture."""
        return json.dumps([(q["name"], q["text"]) for q in sc.lines(self.dir / "script.md") if q["lang"] == "pl"])

    def plan(self, names=()):
        """Fingerprints of all pictures; asked again only if a script or a recording has changed."""
        self.prepare()
        sounds = sorted((self.dir / "voice" / self.voice).glob("*.json")) if self.voice else []
        m = mark(*(HERE / f"{n}.py" for n in DRAWS), *sorted(HERE.glob("props_*.py")), self.code, self.guess(), *sounds)
        needs = re.findall(r"^# needs: (.+)$", self.code.read_text(encoding="utf8"), re.M)          # files, seen from the folder of the scene
        own = mark(*(HERE / f"{n}.py" for n in ("inkdraw", "paintkit", "parts", "timing")), self.code, self.guess(), *(self.dir / n for line in needs for n in line.split()))
        f = self.build / f"plan.{self.voice or 'stumm'}.json"
        if f.exists():
            old = json.loads(f.read_text(encoding="utf8"))
            if old["mark"] == m:
                return old
        parts = json.loads(self.ask("names"))
        out = [self.build / f"plan-{p}.json" for p in parts["parts"]]
        together(blender, [(dict(do="plan", scene=str(self.code), parts=[p], out=str(o)), self.build) for p, o in zip(parts["parts"], out)])
        got = dict(mark=m, parts={}, views={}, cues=parts["cues"])
        for o in out:
            d = json.loads(o.read_text(encoding="utf8"))
            got["parts"].update(d["parts"])
            got["views"].update(d["views"])
            o.unlink()
        for name, p in got["parts"].items():
            if p["whole"]:                              # draws everything itself: the code is its fingerprint
                said = [(a, b, mark(f)[:8]) for a, b, f in self.spoken(got["cues"], name)]          # only while he speaks a picture depends on the recording: all others serve every language
                p["pictures"] = [[None, f"{own}-{name}-{n:04d}" + "".join(f"-{m}" for a, b, m in said if a - .2 <= n / RATE <= b + .2), False] for n in range(len(p["pictures"]))]
        f.write_text(json.dumps(got), encoding="utf8")
        return got

    def spoken(self, cues, part):
        """[(from, to, file)] of the lines he speaks on the clock of this part."""
        who = {q["name"] for q in sc.lines(self.dir / "script.md") if q["who"] == "PYSIO"}
        out = []
        for name, (p, at) in cues.items():
            f = self.dir / "voice" / self.voice / f"{name}.json"
            if self.voice and p == part and name in who and f.exists():
                out.append((at, at + json.loads(f.read_text(encoding="utf8"))["seconds"], f))
        return out

    def ask(self, what):
        o = self.build / "names.json"
        blender(dict(do=what, scene=str(self.code), out=str(o)), self.build)
        t = o.read_text(encoding="utf8")
        o.unlink()
        return t

    # ---------------------------------------------------------- render what is missing
    def render(self, plan, want, q):
        """want: {part: [picture numbers]}. Returns how many pictures had to be drawn."""
        size = q["size"]
        fig, rooms = self.build / f"pysio-{size[0]}", SETS / f"layers-{size[0]}"
        fig.mkdir(exist_ok=True)
        rooms.mkdir(parents=True, exist_ok=True)
        rim = SETS / "rim.png"
        if not rim.exists():
            blender(dict(do="rim", out=str(rim)), self.build)
        views, todo, whole, seen = [], [], [], set()
        for part, ns in want.items():
            p = plan["parts"][part]
            for n in ns:
                view, finger, _ = p["pictures"][n]
                if finger in seen:
                    continue
                seen.add(finger)
                if not (fig / f"{finger}.png").exists():
                    (whole if p["whole"] else todo).append([part, n, finger])
            views += [v for v in dict.fromkeys(p["pictures"][n][0] for n in ns) if v]
        views = [[v, plan["views"][v]["finger"]] for v in dict.fromkeys(views)]
        views = [v for v in views if not (rooms / f"{v[1]}.ok").exists()]
        jobs = [(dict(do="room", size=size, samples=q["samples"], out=str(rooms), items=c), self.build) for c in pieces(views, 6, 20)]          # rooms need the most memory
        jobs += [(dict(do="figure", scene=str(self.code), size=size, samples=q["samples"], out=str(fig), items=c), self.build) for c in pieces(todo, 15)]
        jobs += [(dict(do="whole", scene=str(self.code), size=size, samples=q["samples"], out=str(fig), items=c), self.build) for c in pieces(whole, 40)]
        together(blender, jobs)
        return len(todo) + len(whole), len(views)

    def part_job(self, plan, part, q, **more):
        p = plan["parts"][part]
        before = 0
        for name, d in plan["parts"].items():
            if name == part:
                break
            before += len(d["pictures"]) / RATE
        used = {r[0] for r in p["pictures"]}
        title = self.dir / "title" / (self.voice or "pl")          # from tools/title/title.cjs; only the first scene of a film has one
        if not before and (title / "title.json").exists():
            more.update(title=str(title), title_mark=mark(HERE / "title.py", *sorted(title.glob("*.*"))))
        code, last = self.code.read_text(encoding="utf8"), part == list(plan["parts"])[-1]
        again = re.search(r"^# title: (\S+) comes back for the last ([\d.]+) s", code, re.M)          # the end of the film
        if again and last:
            title = self.dir / again[1] / (self.voice or "pl")
            more.update(title=str(title), title_begin=len(p["pictures"]) / RATE - float(again[2]), title_mark=mark(HERE / "title.py", *sorted(title.glob("*.*"))))
        snore = re.search(r"^# zzz: (\d+) (\d+) at ([\d. ]+)$", code, re.M)          # see zzz.py; seconds of the scene
        if snore:
            starts = [round(float(v) - before, 3) for v in snore[3].split()]
            starts = [a for a in starts if a < len(p["pictures"]) / RATE and a + zzz.END > 0]
            if starts:
                more.update(zzz=[[int(snore[1]), int(snore[2])], starts], zzz_mark=mark(HERE / "zzz.py"))
        return dict(pictures=p["pictures"], camera=p["camera"], camera_from=p["camera_from"], whole=p["whole"], snow_from=before, views={k: v for k, v in plan["views"].items() if k in used}, size=q["size"], target=q["target"],
                    crf=q["crf"], rim=str(SETS / "rim.png"), rooms=str(SETS / f"layers-{q['size'][0]}"), figures=str(self.build / f"pysio-{q['size'][0]}"), **more)

    def compose(self, job, name):
        f = self.build / f"compose-{name}.json"
        f.write_text(json.dumps(job), encoding="utf8")
        guard.run([sys.executable, HERE / "compose.py", f], guard.LIGHT, check=True)

    def shown(self, plan, part, every):
        """Which picture the preview shows, half an `every` at a time: while he talks a new one each time, or else his lips do not fit the words."""
        half, last = every // 2, len(plan["parts"][part]["pictures"]) - 1
        spans = [(a * RATE - every, b * RATE + every) for a, b, _ in self.spoken(plan["cues"], part)]
        return [min(last, n if any(a <= n <= b for a, b in spans) else n // every * every) for n in range(0, -(-(last + 1) // every) * every, half)]

    # ---------------------------------------------------------- clips and sheets
    def clip(self, names, quality):
        q = QUALITY[quality]
        t0 = time.time()
        plan = self.plan()
        names = names or list(plan["parts"])
        t1 = time.time()
        show = {n: self.shown(plan, n, q["every"]) if self.voice and q["every"] > 1 else None for n in names}
        drawn, rooms = self.render(plan, {n: sorted(set(show[n])) if show[n] else list(range(0, len(plan["parts"][n]["pictures"]), q["every"])) for n in names}, q)
        t2 = time.time()
        # a part whose pictures and camera are the same as last time keeps its clip
        jobs, clips = [], []
        code = mark(HERE / "compose.py", HERE / "timing.py")
        for n in names:
            out = self.build / f"{quality}-{n}{'.' + self.voice if self.voice else ''}.mp4"
            job = self.part_job(plan, n, q, clip=str(out), every=q["every"], **(dict(show=show[n]) if show[n] else {}))
            sign = hashlib.sha1((code + json.dumps(job, sort_keys=True)).encode()).hexdigest()
            note = out.with_suffix(".sign")
            clips.append(out)
            if not (out.exists() and note.exists() and note.read_text() == sign):
                jobs.append((job, n, note, sign))

        def one(job, n, note, sign):
            self.compose(job, f"{quality}-{n}")
            note.write_text(sign)
        together(one, jobs)
        short = quality == "rough"
        target = self.dir / f"{'preview' if short else 'clip'}{'.' + self.voice if self.voice else ''}.mp4"
        if len(names) < len(plan["parts"]):
            target = target.with_name(f"{target.stem}-{'-'.join(names)}.mp4")
        new = self.build / "joined.mp4"
        self.join(clips, new, plan if len(names) == len(plan["parts"]) else None, q["every"])
        if target.exists() and not short and target.read_bytes() != new.read_bytes():
            old = self.dir / "old"
            old.mkdir(exist_ok=True)
            stamp = time.strftime("%Y-%m-%d-%H%M", time.localtime(target.stat().st_mtime))
            shutil.move(target, old / f"{target.stem}.{stamp}.mp4")
        new.replace(target)
        print(f"ok {target}\n   {drawn} pictures drawn, {rooms} room views, {len(jobs)} of {len(names)} parts put together | plan {t1 - t0:.0f} s, drawing {t2 - t1:.0f} s, joining {time.time() - t2:.0f} s")
        return target

    def join(self, clips, target, plan, every=1):
        todo = self.build / "join.txt"
        todo.write_text("".join(f"file '{c.as_posix()}'\n" for c in clips), encoding="utf8")
        cmd = ["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(todo)]
        said = self.recordings(plan, every) if plan and self.voice else []
        if not said:
            guard.run(cmd + ["-c", "copy", "-movflags", "+faststart", str(target)], guard.LIGHT, check=True)
            return
        seconds = sum(self.lasts(p, every) for p in plan["parts"].values())
        mix_ = "".join(f"[{i + 1}]aresample=48000,adelay={round(at * 1000)}:all=1[v{i}];" for i, (_, at) in enumerate(said))
        for f, _ in said:
            cmd += ["-i", str(f)]
        # silence as long as the scene is mixed in; "apad" after amix never ends in ffmpeg 9.1 (2026-12-29)
        cmd += ["-filter_complex", f"{mix_}anullsrc=r=48000:cl=stereo:d={seconds:.4f}[still];[still]{''.join(f'[v{i}]' for i in range(len(said)))}amix=inputs={len(said) + 1}:normalize=0,atrim=0:{seconds:.4f}[a]", "-map", "0:v", "-map", "[a]", "-c:v", "copy", *AAC,
                "-movflags", "+faststart", str(target)]
        guard.run(cmd, guard.LIGHT, check=True)

    @staticmethod
    def lasts(part, every):
        """Seconds of a part in the film. The preview shows only ten drawings a second: a part may last a little longer there."""
        return -(-len(part["pictures"]) // every) * every / RATE

    def recordings(self, plan, every=1):
        """[(file, second in the scene)] of all lines and sounds that have a recording."""
        start, t = {}, 0.0
        for name, p in plan["parts"].items():
            start[name], t = t, t + self.lasts(p, every)
        out = []
        for name, (part, at) in plan["cues"].items():
            f = next(iter(sorted((self.dir / "voice" / self.voice).glob(f"{name}.*[!n]"))), None)
            if f:
                files = [f] + sorted(f.parent.glob(f"{name}~*.wav"))          # variations of a sound take turns: no two steps alike
                out += [(files[i % len(files)], start[part] + x) for i, x in enumerate(at if isinstance(at, list) else [at])]
        return out

    def stills(self, out, cols, specs, quality):
        q = QUALITY[quality]
        plan = self.plan()
        want = [(p, round(float(t) * RATE)) for p, ts in (s.split(":") for s in specs) for t in ts.split(",")]
        by = {}
        for p, n in want:
            by.setdefault(p, []).append(n)
        self.render(plan, by, q)
        tmp = self.build / "stills"
        tmp.mkdir(exist_ok=True)
        together(self.compose, [(self.part_job(plan, p, q, stills=[[n, str(tmp / f"{p}-{n}.png")] for n in ns]), f"stills-{p}") for p, ns in by.items()])
        w = 640 if cols > 2 else 960
        h = w * 9 // 16
        sheet = Image.new("RGB", (w * cols, h * -(-len(want) // cols)), "#F3E7C9")
        for i, (p, n) in enumerate(want):
            sheet.paste(Image.open(tmp / f"{p}-{n}.png").resize((w, h), Image.LANCZOS), (i % cols * w, i // cols * h))
        sheet.save(out, quality=92)
        print("ok", out)


# ================================================================== the episode
class Episode:
    def __init__(self, number):
        self.dir = next((CHANNEL / "episodes").glob(f"{number}*"))
        self.info = json.loads((self.dir / "episode.json").read_text(encoding="utf8"))

    def scene(self, name, voice=""):
        for s in self.info["scenes"]:
            if s["folder"] == name or name.isdigit() and int(s["folder"][:2]) == int(name):
                return Scene(self.dir / "scenes" / s["folder"], voice)
        raise SystemExit(f"no scene {name}: {[s['folder'] for s in self.info['scenes']]}")

    def film(self, voice, rough):
        name = f"{'preview' if rough else 'clip'}{'.' + voice if voice else ''}.mp4"
        clips, melt = [], []
        for s in self.info["scenes"]:
            d = self.dir / "scenes" / s["folder"]
            c = d / name
            if not c.exists() and voice:
                c = d / ("preview.mp4" if rough else "clip.mp4")
            if c.exists():
                clips.append(c)
                melt.append(s.get("dissolve", 0))
            else:
                print("   not in the film yet:", s["folder"])
        size = QUALITY["rough" if rough else "fine"]["target"]
        cmd, f, at = ["ffmpeg", "-v", "error", "-y"], "", 0.0
        for c in clips:
            cmd += ["-i", str(c)]
        have = [self.probe(c) for c in clips]
        for i, (sec, sound) in enumerate(have):
            f += f"[{i}:v]settb=1/{RATE},setpts=N,scale={size[0]}:{size[1]}[v{i}];"
            f += (f"anullsrc=r=48000:cl=stereo:d={sec:.4f}[q{i}];[q{i}][{i}:a]amix=inputs=2:normalize=0,atrim=0:{sec:.4f}[a{i}];" if sound else f"anullsrc=r=48000:cl=stereo:d={sec:.4f}[a{i}];") if voice else ""
        v, a, at = "[v0]", "[a0]", have[0][0]
        for i in range(1, len(clips)):
            m = melt[i - 1]
            if m:
                f += f"{v}[v{i}]xfade=transition=fade:duration={m}:offset={at - m:.4f}[x{i}];"
                f += f"{a}[a{i}]acrossfade=d={m}[y{i}];" if voice else ""
            else:
                f += f"{v}[v{i}]concat=n=2:v=1:a=0,settb=1/{RATE},setpts=N[x{i}];"
                f += f"{a}[a{i}]concat=n=2:v=0:a=1[y{i}];" if voice else ""
            v, a, at = f"[x{i}]", f"[y{i}]", at + have[i][0] - m
        out = self.dir / (f"film.preview{'.' + voice if voice else ''}.mp4" if rough else f"film.{voice or 'stumm'}.mp4")
        cmd += ["-filter_complex", f.rstrip(";"), "-map", v] + (["-map", a, *AAC] if voice else [])
        guard.run(cmd + ["-r", str(RATE), "-c:v", "libx264", "-crf", "22" if rough else "15", "-preset", "fast", "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(out)], guard.LIGHT._replace(cpu=50), check=True)
        print(f"ok {out}  {at:.1f} s, {len(clips)} scenes")

    @staticmethod
    def probe(c):
        d = json.loads(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "stream=codec_type,duration", "-of", "json", str(c)], stdout=subprocess.PIPE, check=True).stdout)["streams"]
        return float(next(s for s in d if s["codec_type"] == "video")["duration"]), any(s["codec_type"] == "audio" for s in d)

    def status(self):
        yes = {True: "x", False: "-"}
        print(f"{self.dir.name}\n{'scene':24}{'script':8}{'pictures':10}{'acting':8}{'preview':9}{'clip':6}" + "".join(f"voice {x:4}" for x in self.info["languages"]))
        for s in self.info["scenes"]:
            d = self.dir / "scenes" / s["folder"]
            lines = sc.lines(d / "script.md") if (d / "script.md").exists() else []
            voice = "".join(f"{len(list((d / 'voice' / x).glob('*.json')))}/{sum(1 for q in lines if q['lang'] == x):<8}" for x in self.info["languages"])
            print(f"{s['folder']:24}{yes[(d / 'script.md').exists()]:8}{yes[any((d / 'pictures').glob('*.jpg'))]:10}{yes[(d / 'scene.py').exists()]:8}{yes[(d / 'preview.mp4').exists()]:9}{yes[(d / 'clip.mp4').exists()]:6}{voice}")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("do", choices=["status", "preview", "clip", "stills", "film", "voice", "texts"])
    ap.add_argument("rest", nargs="*")
    ap.add_argument("--voice", default="")
    ap.add_argument("--episode", default="001")
    ap.add_argument("--fine", action="store_true")
    ap.add_argument("--preview", action="store_true")
    a = ap.parse_args()
    sys.stdout.reconfigure(encoding="utf8", errors="replace")
    ep = Episode(a.episode)
    if a.do == "status":
        ep.status()
    elif a.do in ("preview", "clip"):
        ep.scene(a.rest[0], a.voice).clip(a.rest[1:], "rough" if a.do == "preview" else "fine")
    elif a.do == "stills":
        ep.scene(a.rest[0], a.voice).stills(a.rest[1], int(a.rest[2]), a.rest[3:], "fine" if a.fine else "rough")
    elif a.do == "film":
        ep.film(a.voice, a.preview)
    elif a.do == "voice":
        sc.listen_all(ep.scene(a.rest[0]).dir)
    elif a.do == "texts":
        sc.write_texts(ep.dir, ep.info)


if __name__ == "__main__":
    main()
