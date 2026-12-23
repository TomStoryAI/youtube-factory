"""The Blender side of kit.py: does one job and ends.

blender -b --factory-startup -P studio.py -- JOB.json
job: {"do": "plan" | "figure" | "room" | "whole" | "rim", "scene": path of scene.py, "out": folder or file,
      "size": [w, h], "samples": n, "parts": [...], "items": [...]}
"""
import importlib.util
import json
import os
import pathlib
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy

import acting as ac
import poses as ps
from inkdraw import FINGER
from parts import RATE


def load_scene(path):
    spec = importlib.util.spec_from_file_location("scene_" + pathlib.Path(path).parent.name.replace("-", "_"), path)
    m = importlib.util.module_from_spec(spec)
    sys.modules[spec.name] = m
    spec.loader.exec_module(m)
    return m


def paints(scene):
    M = ac.outside_mats(ps.mats())
    return scene.mats(M) if hasattr(scene, "mats") else M


def fresh(size, samples, see_through=True):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    random.seed(3)
    sc = bpy.context.scene
    ps.camera(sc)
    r = sc.render
    r.resolution_x, r.resolution_y = size
    sc.eevee.taa_render_samples = samples
    r.film_transparent = see_through
    r.image_settings.color_mode = "RGBA" if see_through else "RGB"
    r.image_settings.compression = 15
    return sc


def throw_away(things):
    bpy.data.batch_remove({o.data for o in things if o.data and o.data.users <= 1} | set(things))


def shoot(sc, path):
    """Writes to a second name first: a picture that exists is always complete."""
    tmp = str(path)[:-4] + f".{os.getpid()}.png"
    sc.render.filepath = tmp
    bpy.ops.render.render(write_still=True)
    os.replace(tmp, path)


def plan(job):
    """Which pictures there are, what they show (fingerprints) and which rooms they need. Draws nothing."""
    import rooms
    scene = load_scene(job["scene"])
    bpy.ops.wm.read_factory_settings(use_empty=True)
    M = paints(scene)
    out, views = {}, {}
    for name in job["parts"] or list(scene.PARTS):
        p = scene.PARTS[name]
        rows = []
        for n in range(p.pictures):
            t = n / RATE
            if p.view is None:
                rows.append([None, None, False])
                continue
            v = p.view(t)
            if v not in views:
                FINGER.start()
                rooms.build(v, M, drawn_only=True)
                for f in rooms.sources(v):
                    FINGER.h.update(f"{f.name}{f.stat().st_size}{f.stat().st_mtime_ns}".encode())
                views[v] = dict(finger=FINGER.stop(), window=rooms.window(v))
            FINGER.start()
            p.draw(t, M)
            rows.append([v, FINGER.stop(), bool(p.under and p.under(t))])
        out[name] = dict(pictures=rows, camera=p.camera, camera_from=p.camera_from, whole=p.view is None)
    pathlib.Path(job["out"]).write_text(json.dumps(dict(parts=out, views=views)), encoding="utf8")


def names(job):
    """Parts of the scene, and which line of the script starts when."""
    import speech
    scene = load_scene(job["scene"])
    first = next(iter(scene.PARTS))
    pathlib.Path(job["out"]).write_text(json.dumps(dict(parts=list(scene.PARTS), cues={k: [c or first, t] for k, (c, t) in speech.CUES.items()})), encoding="utf8")


def figure(job):
    """Pysio and what he moves, on nothing. items: [[part, number, fingerprint], ...]"""
    scene = load_scene(job["scene"])
    sc = fresh(job["size"], job["samples"])
    M = paints(scene)
    keep = set(bpy.data.objects)
    for part, n, finger in job["items"]:
        path = pathlib.Path(job["out"]) / f"{finger}.png"
        if not path.exists():
            scene.PARTS[part].draw(n / RATE, M)
            shoot(sc, path)
            throw_away([o for o in bpy.data.objects if o not in keep])


def room(job):
    """The layers of rooms. items: [[view, fingerprint], ...]"""
    import rooms
    sc = fresh(job["size"], job["samples"])
    M = ac.outside_mats(ps.mats())
    keep = set(bpy.data.objects)
    for view, finger in job["items"]:
        if (pathlib.Path(job["out"]) / f"{finger}.ok").exists():
            continue
        layers = rooms.build(view, M)
        mine = [o for objs in layers.values() for o in objs]
        for name, objs in layers.items():
            for o in mine:
                o.hide_render = o not in objs
            path = pathlib.Path(job["out"]) / f"{finger}_{name}.png"
            if objs:
                shoot(sc, path)
        (pathlib.Path(job["out"]) / f"{finger}.ok").write_text(" ".join(n for n, o in layers.items() if o))
        throw_away([o for o in bpy.data.objects if o not in keep])
        for im in [im for im in bpy.data.images if not im.users]:
            bpy.data.images.remove(im)


def whole(job):
    """Scenes that draw everything themselves. items: [[part, number, name], ...]"""
    scene = load_scene(job["scene"])
    sc = fresh(job["size"], job["samples"], see_through=False)
    M = paints(scene)
    part = scene.PARTS[job["items"][0][0]]
    part.still(M)
    keep = set(bpy.data.objects)
    for name, n, file in job["items"]:
        path = pathlib.Path(job["out"]) / f"{file}.png"
        if not path.exists():               # after a stop by guard.py it goes on where it was
            scene.PARTS[name].draw(n / RATE, M)
            shoot(sc, path)
            throw_away([o for o in bpy.data.objects if o not in keep])


def rim(job):
    """The paper border as its own see-through picture: it stays put while the camera moves over the drawing."""
    sc = fresh((1920, 1080), 32)
    r, a = ps.page_frame()
    ps.picture_plane("rim", r, 6, a)
    shoot(sc, job["out"])


if __name__ == "__main__":
    job = json.loads(pathlib.Path(sys.argv[sys.argv.index("--") + 1]).read_text(encoding="utf8"))
    dict(plan=plan, names=names, figure=figure, room=room, whole=whole, rim=rim)[job["do"]](job)
    print("JOB DONE")
