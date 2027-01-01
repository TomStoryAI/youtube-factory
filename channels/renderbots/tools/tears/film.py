"""Renders shots, inside Blender. Started by make.py.

film.py <film> <shot,shot,...> --out DIR (--times 0.1,0.5,0.9 as parts of the shot | --part 0/2) [--width 720] [--samples 16] [--fps 24]
"""
import argparse
import pathlib
import sys
import time

HERE = pathlib.Path(__file__).resolve().parent
sys.path[:0] = [str(HERE), str(HERE.parents[2] / "onebenchonelife/tools/blender")]
import bpy  # noqa: E402
import cast  # noqa: E402
import films  # noqa: E402
import stage  # noqa: E402
import two_shadows  # noqa: E402
from figure import Figure, ease  # noqa: E402

films.FILMS["two"] = two_shadows.FILM5
ap = argparse.ArgumentParser()
ap.add_argument("film")
ap.add_argument("shots")
ap.add_argument("--out", required=True)
ap.add_argument("--times", default="")
ap.add_argument("--part", default="0/1")
ap.add_argument("--width", type=int, default=720)
ap.add_argument("--near", default="", help="width,low,x: a close look instead of the view of the shot")
ap.add_argument("--samples", type=int, default=16)
ap.add_argument("--fps", type=int, default=24)
a = ap.parse_args(sys.argv[sys.argv.index("--") + 1:])
out = pathlib.Path(a.out).resolve()
out.mkdir(parents=True, exist_ok=True)
for name in a.shots.split(","):          # "turn.B" is the layer B of the shot "turn"
    ident, _, layer = name.partition(".")
    shot = ident + layer
    s = next(x for x in films.FILMS[a.film] if x["id"] == ident)
    s = {**s, **s.get("as", {}).get(layer, {})}          # a layer may have its own people, things and light
    many = round((s["seconds"] + s.get("fade", 0)) * a.fps)          # what melts into the next shot is played on
    if a.times:
        jobs = [(float(q) * s["seconds"], out / f"{shot}_{int(float(q) * 100):03d}.jpg") for q in a.times.split(",")]
    else:
        i, n = map(int, a.part.split("/"))
        jobs = [(f / a.fps, out / f"{shot}_{f:04d}.jpg") for f in range(many * i // n, many * (i + 1) // n)]
        jobs = [j for j in jobs if not j[1].exists()]
        if layer:          # only the part that is seen
            _, t0, t1 = next(x for x in two_shadows.LAYERS[ident] if x[0] == layer)
            jobs = [j for j in jobs if t0 - .05 <= j[0] <= t1 + .05]
    if not jobs:
        continue
    begin = time.time()
    cast.fresh()
    st = stage.build(s["mood"])
    who = [Figure(n) for n in s.get("who", [])]
    things = s["build"](st)
    if layer:
        things["layer"] = layer
    stage.picture(a.width, a.samples, s.get("paint", .55), s["mood"])
    ready = time.time()
    for t, path in jobs:
        s["act"](st, who, things, t)
        w0, l0, w1, l1, *x = s["view"]
        k = ease(min(1, t / s["seconds"])) if s["seconds"] > 3 else t / s["seconds"]
        x0, x1 = x or (0, 0)
        stage.view(st, w0 + (w1 - w0) * k, l0 + (l1 - l0) * k, x0 + (x1 - x0) * k)
        if a.near:
            stage.view(st, *map(float, a.near.split(",")))
        wind = t + s.get("wind", 0)          # the last shot of a circle blows towards the first picture
        stage.move(st, wind + 3)
        if "vine" in things:
            things["vine"].sway(wind)
        half = path.with_name(path.stem + ".part.jpg")          # a stopped render never leaves half a picture behind
        bpy.context.scene.render.filepath = str(half)
        bpy.ops.render.render(write_still=True)
        half.replace(path)
    print(f"TIMING {shot}: ready after {ready - begin:.1f} s, {len(jobs)} pictures, {(time.time() - ready) / len(jobs):.2f} s each", flush=True)
