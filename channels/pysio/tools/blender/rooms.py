"""The rooms of the house as layers, shared by every scene that plays in them. Runs inside Blender.

A view has a name, e.g. "schlafzimmer/075" (picture of the gliding camera, 0 wide .. glide.LAST at the bed), "treppe", "treppe_zu",
"schlafzimmer/leer" (at the bed, without pillow and carrot: the scene draws them itself),
"spielzimmer/072" (picture of glide_playroom.py), "badezimmer".
build(name, M) sets up the pieces and says which layer they belong to:
    back    what one sees out of the window (the snow falls in front of it)
    room    the room itself, see-through at the window, with everything that never covers him
    near    small things on the floor that are nearer to us than he is
    front   what can stand in front of him: foot of the bed, stair post, door arch
"""
import math
import pathlib

import bpy
import numpy as np

import acting as ac
import glide
import glide_playroom as gp
import paintkit as pk
import poses as ps
import props
import props_bathroom as bath
import props_playroom as pp
from glide import Point
from timing import ease, mix

SETS = pathlib.Path(__file__).resolve().parents[2] / "sets"
LAYERS = ("back", "room", "near", "front")

G_WINDOW, G_CARROT = Point(ac.WINDOW["room"][:2], ac.WINDOW["bed"][:2]), Point((516, 560), (552, 683))


def load(path, data=False):
    im = bpy.data.images.load(str(path))
    if data:
        im.colorspace_settings.name = "Non-Color"
    return im


def plane(name, picture, z, mask=None):
    ps.picture_plane(name, picture, z, mask)
    return [bpy.data.objects[name]]


class Collect:
    """Which objects were made inside the with block."""

    def __enter__(self):
        self.before = set(bpy.data.objects)
        self.new = []
        return self.new

    def __exit__(self, *_):
        self.new += [o for o in bpy.data.objects if o not in self.before]


def number(name):
    """Picture of the gliding camera in the bedroom."""
    n = name.split("/")[1]
    return glide.LAST if n == "leer" else int(n)


def window(name):
    """Middle of the window, its size and the height of the horizon; None if this view has no window."""
    if name.startswith("spielzimmer/"):
        pp.CAMS["now"] = gp.CAMS[int(name.split("/")[1])]
        cx, cy, k = pp.place("now", 0, 3.97, 1.50)
        return cx, cy, .80 * k / 100 * 1.04, -4
    if name == "badezimmer":
        pp.CAMS["now"] = pp.CAMS["bath"]
        a = math.radians(-19)
        cx, cy, k = pp.place("now", 3.28 * math.sin(a), 3.28 * math.cos(a), 1.62)
        return cx, cy, .60 * k / 100 * 1.06, -4
    if not name.startswith("schlafzimmer/"):
        return None
    i = number(name)
    k = ease(i / glide.LAST)
    (_, _, k0, h0), (_, _, k1, h1) = ac.WINDOW["room"], ac.WINDOW["bed"]
    return (*G_WINDOW.at(i), G_WINDOW.size(i, k0, k1), mix(h0, h1, k))


def sources(name):
    """Files a view is made from (their dates belong to its fingerprint)."""
    if name.startswith("schlafzimmer/"):
        i = number(name)
        files = [SETS / f"schlafzimmer/glide/{i:03d}_{n}.png" for n in ("room", "hole", "pillow", "front")]
        return [SETS / "schlafzimmer/glide/leer_room.png"] + files[1:] if name.endswith("leer") else files
    if name.startswith("spielzimmer/"):
        i = int(name.split("/")[1])
        return [SETS / f"spielzimmer/glide/{i:03d}_{n}.png" for n in ("room", "window")]
    if name == "badezimmer":
        return [SETS / "badezimmer/room.png", SETS / "badezimmer/window.png"]
    return [SETS / "schlafzimmer/stairs.png", SETS / "schlafzimmer/stairs_front.png"]


def bedroom(name, M, drawn_only=False):
    i, bare = number(name), name.endswith("leer")
    room, hole, pillow, front = sources(name)
    out = {n: [] for n in LAYERS}
    props.VIEWS["now"], ac.WINDOW["now"] = glide.CAMS[i], window(name)

    def close(x, y):                        # these two bricks lie nearer to us than his way
        return x > .5 and y < 0
    with Collect() as out["back"]:
        ac.outside(M, "now")
    with Collect() as out["room"]:
        if not bare:
            ac.hidden_carrot(M, G_CARROT.at(i), G_CARROT.size(i, .56, .71))
        props.toys(ac.page("toys", -.95, 30), M, "now", lambda x, y: not close(x, y))
    with Collect() as out["near"]:
        props.toys(ac.page("toysfront", 3.6, 30), M, "now", close)
    if not drawn_only:
        im = load(room)
        out["room"] += plane("room", im, -1, load(hole, True)) + ([] if bare else plane("pillow", im, -.5, load(pillow, True)))
        out["front"] += plane("front", im, 5, load(front, True))
    return out


def seen(path, px=3):
    """Raw window mask -> where the room is solid; grown a little so that the ink line of the frame stays."""
    im = load(path, True)
    w, h = im.size
    a = np.empty(w * h * 4, np.float32)
    im.pixels.foreach_get(a)
    a = (a.reshape(h, w, 4)[..., 0] < .5).astype(np.float32)
    for _ in range(px):
        q = np.pad(a, 1, mode="edge")
        a = np.maximum.reduce([a, q[:-2, 1:-1], q[2:, 1:-1], q[1:-1, :-2], q[1:-1, 2:]])
    return pk.np_image("solid", np.stack([a, a, a, a * 0 + 1], -1)[::-1])


GREEN_CUBE = (1.52, 1.30)                       # and the fire engine: he walks behind them, so the scene draws them itself


def playroom(name, M, drawn_only=False):
    room, hole = sources(name)
    out = {n: [] for n in LAYERS}
    if "engine" not in M:
        pp.mats(M)
    ac.WINDOW["now"] = window(name)             # sets the camera "now" too

    def close(x, y):
        return y < -.3
    with Collect() as out["back"]:
        ac.outside(M, "now")
    with Collect() as out["room"]:
        pp.rug(ac.page("rug", -.99), M, "now")
        pp.shelf_toys(ac.page("shelf", -.98), M, "now")
        pp.floor_toys(ac.page("toys", -.95), M, "now", lambda x, y: not close(x, y) and (x, y) != GREEN_CUBE)
    with Collect() as out["near"]:
        pp.floor_toys(ac.page("toysfront", 3.6), M, "now", close)
    if not drawn_only:
        out["room"] += plane("room", load(room), -1, seen(hole))
    return out


def bathroom(name, M, drawn_only=False):
    room, hole = sources(name)
    out = {n: [] for n in LAYERS}
    if "enamel" not in M:
        bath.mats(M)
    ac.WINDOW["now"] = window(name)
    with Collect() as out["back"]:
        ac.outside(M, "now")
    with Collect() as out["room"]:
        bath.furnish(M, "now")
    if not drawn_only:
        out["room"] += plane("room", load(room), -1, seen(hole))
    return out


def stairs(name, M, drawn_only=False):
    out = {n: [] for n in LAYERS}
    if not drawn_only:
        im = load(sources(name)[0])
        out["room"] += plane("room", im, -1)
        out["front"] += plane("front", im, 5, ps.grown(str(sources(name)[1]), 2))
        if name == "treppe_zu":             # past the post he is out of sight for good
            c = np.zeros((1080, 1920, 4), np.float32)
            c[..., 3] = 1
            c[:, 1200:1460, :3] = 1
            out["front"] += plane("cover", im, 4.9, pk.np_image("cover", c))
    return out


def build(name, M, drawn_only=False):
    kind = dict(schlafzimmer=bedroom, spielzimmer=playroom, badezimmer=bathroom).get(name.split("/")[0], stairs)
    return kind(name, M, drawn_only)
