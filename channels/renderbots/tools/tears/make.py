"""Makes the four silent films, always through the overload guard, two Blenders at most.

python make.py stills <film> [shots]      three pictures of every shot on one sheet: build/tears/<film>/stills.jpg
python make.py render <film> [shots]      all pictures
python make.py sound <film>                music and sounds: build/tears/<film>/sound.wav
python make.py join <film>                cuts, melts, grade, numbers and, if it is there, the sound: build/tears/<film>.mp4
python make.py times <film>               when every shot begins
PREVIEW=1 before render and join: 12 rough pictures a second, build/tears/<film>-preview.mp4. The owner sees this before the long render.

Pictures that exist are kept; after a change delete the pictures of that shot.
"""
import ast
import concurrent.futures
import json
import math
import os
import pathlib
import re
import subprocess
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = pathlib.Path(__file__).resolve().parent
BUILD = HERE.parents[1] / "build/tears"
PREVIEW = os.environ.get("PREVIEW") == "1"
PICTURES = "preview" if PREVIEW else "pictures"
FPS = 12 if PREVIEW else 60 if "two" in sys.argv[2:3] else 24          # the four first tests stay at 24


def shots(film):
    """Id, seconds, fade and number of every shot, read from films.py without Blender."""
    text = (HERE / ("two_shadows.py" if film == "two" else "films.py")).read_text(encoding="utf8")
    name = dict(flower="FILM1", shadow="FILM2", ball="FILM3", nine="FILM4", two="FILM5")[film]
    block = text[text.index(f"\n{name} = ["):]
    block = block[:block.index("\n]\n")]
    out, at = [], 0.0
    for m in re.finditer(r'\n    S\("(\w+)", ([\d.]+)(.*)', block):
        rest = m.group(3)
        pick = lambda k, d: type(d)((re.match(rf".*?[ ,]{k}=([\d.]+)", rest) or [0, d])[1])          # noqa: E731, B023
        out.append(dict(id=m.group(1), seconds=float(m.group(2)), fade=pick("fade", 0.0), number=pick("number", 0), start=round(at, 3)))
        at += float(m.group(2))
    return out, at


def layers(film):
    """Shots that are rendered in several layers: {shot: [[layer, from, to], ...]}"""
    return ast.literal_eval(re.search(r"^LAYERS = (.*)$", (HERE / "two_shadows.py").read_text(encoding="utf8"), re.M).group(1)) if film == "two" else {}


def blender(*arguments):
    done = subprocess.run([sys.executable, str(HERE / "run.py"), "film.py", *map(str, arguments)], stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
    text = done.stdout.decode("utf8", "replace")
    print("\n".join(x for x in text.splitlines() if "TIMING" in x) if not done.returncode else text[-3000:], flush=True)
    return done.returncode


def two(jobs):
    with concurrent.futures.ThreadPoolExecutor(2) as pool:
        return max(pool.map(lambda j: blender(*j), jobs), default=0)


def stills(film, only):
    folder = BUILD / film / "stills"
    names = only or [s["id"] for s in shots(film)[0]]
    lay = layers(film)
    names = [q for n in names for q in ([f"{n}.{x[0]}" for x in lay[n]] if n in lay else [n])]
    for n in names:
        for p in folder.glob(n.replace(".", "") + "_*.jpg"):
            p.unlink()
    code = two([(film, ",".join(names[i::2]), "--out", folder, "--times", ".08,.5,.92", "--width", 360, "--samples", 12) for i in (0, 1) if names[i::2]])
    rows = [sorted(folder.glob(n.replace(".", "") + "_*.jpg")) for n in names]
    w, h = 270, 480
    across = 4 if len(names) > 3 else len(names)
    im = Image.new("RGB", (across * (w * 3 + 12), -(-len(rows) // across) * (h + 6)))
    d = ImageDraw.Draw(im)
    for r, row in enumerate(rows):
        for c, p in enumerate(row):
            x, y = r % across * (w * 3 + 12) + c * w, r // across * (h + 6)
            im.paste(Image.open(p).resize((w, h)), (x, y))
            d.text((x + 6, y + 6), names[r], fill="white", stroke_width=2, stroke_fill="black")
    im.save(BUILD / film / "stills.jpg", quality=88)
    return code


def render(film, only):
    jobs = []
    for s in shots(film)[0]:
        if not only or s["id"] in only:
            n = max(1, round(s["seconds"] / 2.6))          # short parts: a stopped Blender loses little
            for name in [f"{s['id']}.{x[0]}" for x in layers(film).get(s["id"], [])] or [s["id"]]:
                jobs += [(film, name, "--out", BUILD / film / PICTURES, "--part", f"{i}/{n}", "--fps", FPS, "--width", 540 if PREVIEW else 1080 if film == "two" else 720, "--samples", 8 if PREVIEW else 16) for i in range(n)]
    return two(jobs)


def smooth(x):
    x = min(1, max(0, x))
    return x * x * (3 - 2 * x)


# ------------------------------------------------------------------ light, dust and colour laid over the finished pictures of "two"
AIR = dict(play=(1, 1), hello=(1, 1), turn=(1.5, 1.2), alone=(1.2, .8), answer=(1.5, 1.2), brings=(1.3, .9), snow=(.35, 0), spring=(1.0, 1.1), rests=(1.3, 1.0), becomes=(1.5, 1.3), hope=(1, 1))          # sunbeams, dust
# when somebody becomes a shadow (or comes back), sparks of light carry him there: shot, begin, end, from, to; boxes as parts of the picture (x0, y0, x1, y1)
SPARKS = [("turn", 2.9, 5.4, (.06, .50, .34, .86), (.52, .50, .70, .74), 150), ("becomes", .7, 3.4, (.36, .64, .56, .74), (.66, .60, .92, .74), 90),
          ("hope", 5.5, 7.8, (.52, .48, .74, .74), (.06, .50, .34, .80), 130)]


class Air:
    """Everything here runs in circles that fit into the length of the film, so the last picture leads into the first."""

    def __init__(self, w, h, total):
        self.w, self.h, self.total = w, h, total
        yy, xx = np.mgrid[0:h, 0:w].astype("f4")
        x, y = xx / w, yy / w
        d = x * .80 - y * .60          # across the beams; they come from the upper left
        fall = np.clip(1.25 - (x * .6 + y * .8) * .72, 0, 1)
        self.beams = [np.exp(-((d - c) / s) ** 2) * fall * k for c, s, k in ((-.02, .050, .9), (.17, .085, 1.0), (-.26, .065, .8))]
        self.warm = np.clip(1.15 - np.hypot(x + .10, y + .10) * .95, 0, 1)[:, :, None] * np.array([1, .72, .40], "f4")
        rs = np.random.RandomState(4)
        self.dust = rs.rand(64, 8)
        self.fly = rs.rand(200, 7)

    def spot(self, img, x, y, r, k, colour):
        """A soft round light, only where it is."""
        r = max(1.2, r)
        a, b, c, d = int(max(0, x - 3 * r)), int(min(self.w, x + 3 * r + 1)), int(max(0, y - 3 * r)), int(min(self.h, y + 3 * r + 1))
        if a < b and c < d and k > .004:
            g = np.exp(-(((np.arange(a, b) - x) / r) ** 2)[None, :] - ((np.arange(c, d) - y) / r)[:, None] ** 2)[:, :, None] * k * colour
            img[c:d, a:b] = 1 - (1 - img[c:d, a:b]) * (1 - np.clip(g, 0, 1))

    def over(self, img, ident, t, inside):
        """t: time in the film, inside: time in the shot."""
        beam, dust = AIR[ident]
        turn = 2 * math.pi * t / self.total
        light = sum(b * (.75 + .25 * math.sin(turn * n + p)) for b, n, p in zip(self.beams, (5, 4, 7), (0, 2, 4)))[:, :, None] * np.array([1, .86, .62], "f4") * .17 * beam
        img = np.clip(img, 0, 1)
        img = 1 - (1 - img) * (1 - light) * (1 - self.warm * .13 * beam)
        img = img.astype("f4")
        for x, y, r, vx, vy, p, n, k in self.dust if dust else ():
            px = (x + .07 * math.sin(turn * (2 + int(vx * 4)) + p * 6.3)) * self.w
            py = ((y - (1 + int(vy * 2)) * t / self.total) % 1.1 - .05) * self.h
            shine = .5 + .5 * math.sin(turn * (9 + int(n * 14)) + p * 6.3)
            self.spot(img, px, py, (1.3 + 5.5 * r ** 3) * self.w / 540, dust * shine ** 2 * (.16 + .34 * k) * (1 - .6 * r), np.array([1, .93, .74], "f4"))
        for who, a, b, here, there, many in SPARKS:
            if who != ident or not a < inside < b + .6:
                continue
            for x, y, x2, y2, begin, size, p in self.fly[:many]:
                u = (inside - a - begin * (b - a) * .55) / ((b - a) * .62)
                if 0 < u < 1:
                    k = smooth(u)
                    px = (here[0] + (here[2] - here[0]) * x) * (1 - k) + (there[0] + (there[2] - there[0]) * x2) * k + .018 * math.sin(u * 7 + p * 6.3)
                    py = (here[1] + (here[3] - here[1]) * y) * (1 - k) + (there[1] + (there[3] - there[1]) * y2) * k - .09 * math.sin(math.pi * u) * (.4 + p)
                    self.spot(img, px * self.w, py * self.h, (1.1 + 1.9 * size ** 2) * self.w / 540, .95 * math.sin(math.pi * u) ** .7, np.array([1, .84, .50], "f4"))
        grey = img @ np.array([.30, .59, .11], "f4")
        img = grey[:, :, None] + (img - grey[:, :, None]) * 1.14          # richer colours and a little more depth
        return img + .10 * (img - .5) * (1 - np.abs(2 * img - 1)) * 2


def join(film):
    row, total = shots(film)
    folder = BUILD / film / PICTURES
    first = Image.open(next(folder.glob(row[0]["id"] + "*_0000.jpg")))
    w, h = first.size
    yy, xx = np.mgrid[0:h, 0:w].astype("f4")
    r = np.hypot((xx - w / 2) / (w * .78), (yy - h * .54) / (h * .66))
    shade = (1 - .26 * np.clip(r - .45, 0, 1) ** 1.6)[:, :, None]
    font = ImageFont.truetype("C:/Windows/Fonts/palab.ttf", round(200 * w / 1080))
    seen = {}

    def number(n):
        if n not in seen:
            im = Image.new("L", (w, h))
            ImageDraw.Draw(im).text((w / 2, h * .150), str(n), font=font, fill=255, anchor="mm")
            soft = im.filter(ImageFilter.GaussianBlur(26 * w / 1080))
            seen[n] = [np.asarray(q, "f4")[:, :, None] / 255 for q in (im, soft)]
        return seen[n]

    lay = layers(film)
    air = Air(w, h, total) if film == "two" else None

    def load(name, f):
        return np.asarray(Image.open(folder / f"{name}_{f:04d}.jpg").convert("RGB"), "f4") / 255

    def picture(s, f):
        """One picture of a shot; where it has layers, each melts into the next."""
        if s["id"] not in lay:
            return load(s["id"], f)
        t, out, until = f / FPS, None, 0
        for name, a, b in lay[s["id"]]:
            k = 1 if out is None else smooth((t - a) / (until - a))
            if k >= 1:
                out = load(s["id"] + name, f) if t <= b else 0
            elif k > 0:
                out = out * (1 - k) + load(s["id"] + name, f) * k
            until = b
        return out

    sound = BUILD / film / "sound.wav"
    goal = BUILD / film / "look.mp4" if os.environ.get("ONLY") else BUILD / f"{film}{'-preview' if PREVIEW else ''}.mp4"
    more = ["-i", str(sound), "-c:a", "aac", "-b:a", "224k", "-shortest"] if sound.exists() else []
    pipe = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{w}x{h}", "-r", str(FPS), "-i", "-", *more,
                             "-c:v", "libx264", "-crf", "17", "-preset", "medium", "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(goal)], stdin=subprocess.PIPE)
    frames = round(total * FPS)
    some = os.environ.get("ONLY")          # "0,30,61": just these pictures, as files

    def one(n):
        t = n / FPS
        i = max(k for k, s in enumerate(row) if round(s["start"] * FPS) <= n)
        s, f = row[i], n - round(row[i]["start"] * FPS)
        img = picture(s, min(f, round((s["seconds"] + s["fade"]) * FPS) - 1))
        last = row[i - 1] if i else None
        if last and last["fade"] and f < last["fade"] * FPS:
            k = smooth((f + 1) / (last["fade"] * FPS + 1))
            img = img * k + picture(last, min(round(last["seconds"] * FPS) + f, round((last["seconds"] + last["fade"]) * FPS) - 1)) * (1 - k)
        if air:
            img = air.over(img, s["id"], t, f / FPS)
        img = img * shade
        if s["number"]:
            nxt = row[i + 1] if i + 1 < len(row) else None
            same_before, same_after = last and last["number"] == s["number"], nxt and nxt["number"] == s["number"]
            k = 1 if same_before or i == 0 else smooth((t - s["start"]) / .12)
            if not same_after and nxt and not nxt["number"]:          # a life ends: the number goes out
                k *= smooth((s["start"] + s["seconds"] - t) / .9)
            if s["id"] == "alone":          # the last one goes out together with her eyes
                k *= smooth((s["start"] + 4.4 - t) / 1.2)
            sharp, soft = number(s["number"])
            img = img * (1 - .80 * soft * k)
            img = img * (1 - sharp * k * .96) + sharp * k * .96 * np.array([1, .975, .93], "f4")
        return (np.clip(img, 0, 1) * 255 + .5).astype("u1").tobytes()

    with concurrent.futures.ThreadPoolExecutor(6) as pool:
        for n in map(int, some.split(",") if some else []):
            Image.frombytes("RGB", (w, h), one(n)).save(BUILD / film / f"look_{n:04d}.jpg", quality=92)
        for a in range(0, 0 if some else frames, 48):
            for raw in pool.map(one, range(a, min(frames, a + 48))):
                pipe.stdin.write(raw)
    pipe.stdin.close()
    print(goal, pipe.wait(), round(total, 2), "s")
    return 0


def sound(film, _):
    """Computes the sound and brings it to the same loudness in every film. Only numbers, no picture: the Python that comes with the kit is enough."""
    own = pathlib.Path("E:/Programmieren/tools/blender-4.5.9-windows-x64/4.5/python/bin/python.exe")
    raw, goal = BUILD / film / "raw.wav", BUILD / film / "sound.wav"
    raw.parent.mkdir(parents=True, exist_ok=True)
    done = subprocess.run([str(own), str(HERE / "sound.py"), film, json.dumps(shots(film)), str(raw)])
    if done.returncode:
        return done.returncode
    text = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(raw), "-af", "ebur128=peak=true", "-f", "null", "-"], stderr=subprocess.PIPE).stderr.decode("utf8", "replace")
    loud = float(re.findall(r"I:\s+(-?[\d.]+) LUFS", text)[-1])
    level, before, ring = f"volume={-16 - loud:.2f}dB,alimiter=limit=0.84:level=false,aresample=48000", [], ""
    if film == "two":          # a circle: filter three rounds and keep the middle one, or the filter leaves a click at the seam
        n = round(shots(film)[1] * 48000)
        before, ring = ["-stream_loop", "2"], f",atrim=start_sample={n}:end_sample={2 * n},asetpts=PTS-STARTPTS"
    subprocess.run(["ffmpeg", "-v", "error", "-y", *before, "-i", str(raw), "-af", level + ring, "-ar", "48000", str(goal)], check=True)
    print(goal, f"{loud:.1f} LUFS before, -16 after")
    return 0


if __name__ == "__main__":
    what, film, only = sys.argv[1], sys.argv[2], [x for x in (sys.argv[3] if len(sys.argv) > 3 else "").split(",") if x]
    if what == "times":
        print(json.dumps(shots(film)))
    else:
        raise SystemExit({"stills": stills, "render": render, "sound": sound}[what](film, only) if what != "join" else join(film))
