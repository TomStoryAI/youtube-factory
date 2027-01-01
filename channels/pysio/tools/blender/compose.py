"""Puts the layers of a picture together (normal Python, no Blender) and writes the clip of one part.

Order: view out of the window, snow, room, [foreground], Pysio, things nearer to us, [foreground], camera, paper border.
Blended in linear light, exactly as Blender would do it in one picture.
"""
import functools
import json
import math
import pathlib
import random
import subprocess
import sys

import numpy as np
from PIL import Image, ImageDraw

from parts import RATE
from timing import tr
import zzz
from title import Title

_v = np.arange(256) / 255
TO_LIGHT = np.where(_v <= .04045, _v / 12.92, ((_v + .055) / 1.055) ** 2.4).astype(np.float32)
_l = np.arange(8192) / 8191
TO_PIXEL = np.round(255 * np.where(_l <= .0031308, _l * 12.92, 1.055 * _l ** (1 / 2.4) - .055)).astype(np.uint8)


class Layer:
    """A see-through picture; only the box in which there is something is kept."""

    def __init__(self, path):
        im = Image.open(path)
        im = im.convert("RGBA")
        self.box = im.getchannel("A").getbbox()
        if self.box:
            a = np.asarray(im.crop(self.box))
            al = a[..., 3:].astype(np.float32) / 255
            self.color, self.keep = TO_LIGHT[a[..., :3]] * al, 1 - al

    def over(self, pic):
        if self.box:
            x0, y0, x1, y1 = self.box
            q = pic[y0:y1, x0:x1]
            q *= self.keep
            q += self.color


def flakes(window, t, k):
    """Slow flakes: every flake has its own path and falls on an endless loop. Same numbers as acting.snowfall()."""
    cx, cy, size, _ = window
    r = 122 * size
    x0, y0 = int((cx - r) * k), int((cy - r) * k)
    n = int(2 * r * k)
    im = Image.new("L", (n * 3, n * 3), 0)
    d = ImageDraw.Draw(im)
    rng = random.Random()
    rng.seed("flakes")
    for _ in range(34):
        x, y, rad, v, ph = rng.uniform(-104, 104), rng.uniform(0, 230), rng.uniform(1.3, 2.9), rng.uniform(13, 21), rng.uniform(0, 6.28)
        y = (y + v * (.6 + rad / 4) * t) % 230 - 115
        px, py = ((cx + size * (x + 5 * math.sin(t * .8 + ph))) * k - x0) * 3, ((cy + size * y) * k - y0) * 3
        a, b = rad * size * k * 3, rad * .95 * size * k * 3
        d.ellipse((px - a, py - b, px + a, py + b), fill=255)
    return x0, y0, np.asarray(im.resize((n, n), Image.BOX), np.float32)[..., None] / 255


class Room:
    def __init__(self, folder, finger, window, size):
        self.window, self.k = window, size[0] / 1920
        have = (folder / f"{finger}.ok").read_text().split()
        self.layer = {n: Layer(folder / f"{finger}_{n}.png") for n in have}
        w, h = size
        self.back = np.zeros((h, w, 3), np.float32)
        if "back" in self.layer:
            self.layer["back"].over(self.back)
        self.plain = self.back.copy()
        self.layer["room"].over(self.plain)

    def picture(self, t):
        pic = self.plain.copy()
        if self.window:
            x, y, f = flakes(self.window, t, self.k)
            h, w = pic.shape[:2]
            a, b = max(0, -y), max(0, -x)
            x0, y0 = max(0, x), max(0, y)
            f = f[a:a + h - y0, b:b + w - x0]
            y1, x1 = y0 + f.shape[0], x0 + f.shape[1]
            q = self.back[y0:y1, x0:x1] * (1 - f) + f
            r = self.layer["room"]
            bx, by = r.box[:2]
            pic[y0:y1, x0:x1] = q * r.keep[y0 - by:y1 - by, x0 - bx:x1 - bx] + r.color[y0 - by:y1 - by, x0 - bx:x1 - bx]
        return pic


def window_of(camera, t):
    """What the camera sees: left, top, right, bottom of 1920 x 1080. It never leaves the painted picture."""
    x, y, z = tr(t, camera) if camera else (960, 540, 1.0)
    w, h = 960 / z, 540 / z
    x, y = min(1920 - w, max(w, x)), min(1080 - h, max(h, y))
    return max(0.0, x - w), max(0.0, y - h), min(1920.0, x + w), min(1080.0, y + h)


class Part:
    """One part of a scene, ready to deliver any of its pictures. job: see kit.py."""

    def __init__(self, job):
        self.j = job
        self.size, self.out = tuple(job["size"]), tuple(job["target"])
        self.rim = Image.open(job["rim"]).convert("RGBA").resize(self.out, Image.LANCZOS)
        self.rooms, self.figures = pathlib.Path(job["rooms"]), pathlib.Path(job["figures"])
        self.title = Title(job["title"], self.out, job.get("title_begin")) if job.get("title") else None
        self.room = functools.lru_cache(2)(lambda v: Room(self.rooms, self.j["views"][v]["finger"], self.j["views"][v]["window"], self.size))

    def picture(self, n):
        return self.finish(self.inside(n), n / RATE)

    def finish(self, im, t):
        """The title at the beginning and the end of the film, and the paper border."""
        if self.title and self.title.there(t):
            im = self.title.over(im, t)
        else:
            im = im.copy()
        im.paste(self.rim, (0, 0), self.rim)
        return im

    def inside(self, n):
        view, finger, under = self.j["pictures"][n]
        t = n / RATE
        if self.j["whole"]:
            im = Image.open(self.figures / f"{finger}.png").convert("RGB")
        else:
            room = self.room(view)
            pic = room.picture(t + self.j["snow_from"])
            order = ["front", "figure", "near"] if under else ["figure", "near", "front"]
            for name in order:
                if name == "figure":
                    Layer(self.figures / f"{finger}.png").over(pic)
                elif name in room.layer:
                    room.layer[name].over(pic)
            im = Image.fromarray(TO_PIXEL[(np.clip(pic, 0, 1) * 8191 + .5).astype(np.uint16)])
        if self.j.get("zzz"):
            spot, starts = self.j["zzz"]
            im = zzz.over(im, t, spot, starts)
        k = im.width / 1920
        return im.resize(self.out, Image.LANCZOS, box=tuple(v * k for v in window_of(self.j["camera"], t + self.j["camera_from"])))

    def clip(self, path, every, show=None):
        """show: the numbers of the pictures, two for every `every` (kit.py, shown); else every `every`th. A title moves at full RATE, in the preview too."""
        many = every // (2 if show else 1) if self.title else 1          # so many pictures of the clip for one drawn picture
        tmp = pathlib.Path(path).with_suffix(".part.mp4")
        p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{self.out[0]}x{self.out[1]}", "-r", str(RATE // every * (2 if show else 1) * many), "-i", "-", "-r", str(RATE), "-c:v", "libx264",
                              "-crf", str(self.j["crf"]), "-preset", "fast", "-threads", "2", "-pix_fmt", "yuv420p", "-video_track_timescale", "15360", str(tmp)], stdin=subprocess.PIPE)
        old = pic = None
        at = 0
        for n in show or range(0, len(self.j["pictures"]), every):
            if n != old:
                old, im = n, self.inside(n)
                pic = self.finish(im, n / RATE).tobytes()
            for _ in range(many):
                p.stdin.write(self.finish(im, at / RATE).tobytes() if many > 1 and self.title.there(at / RATE) else pic)
                at += 1
        p.stdin.close()
        if p.wait():
            raise SystemExit(f"ffmpeg failed: {path}")
        tmp.replace(path)


if __name__ == "__main__":
    job = json.loads(pathlib.Path(sys.argv[1]).read_text(encoding="utf8"))
    part = Part(job)
    if job.get("stills"):
        for n, path in job["stills"]:
            part.picture(n).save(path)
    else:
        part.clip(job["clip"], job["every"], job.get("show"))
