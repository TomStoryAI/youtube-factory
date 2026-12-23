"""The attic playroom: the bedroom's method and materials, one floor higher under the roof.

blender -b --factory-startup -P set_playroom.py -- OUTDIR [view,view]
Writes per view NAME.png (empty room) and the raw masks NAME_window.png and NAME_door.png (white on black), plus cams.json.
Metres, z up, window at +y (north), stair door north-east at the same place as one floor below. Loose toys are drawn (props_playroom.py).
"""
import json
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from mathutils import Matrix, Vector, noise

import paintkit as pk
import set_bedroom as sb
from paintkit import MeshB, flat, wood
from set_bedroom import DOOR_A, DOOR_HALF, DOOR_SPRING, OUT, SHAFT, SHAFT_R, SIDE, R

SPRING, RISE = 2.35, 1.35                   # the wall is lower than in the bedroom, then the roof bends in
WIN = dict(x=0.0, z=1.50, r=.80)
LAMP = Vector((-1.42, 1.25, 2.30))
SHAFT_LAMP = SHAFT + Vector((.55, .75, 2.2))
RIBS = (-88, -57, -23, 22.5, 57, 88)         # rafters, degrees from the back wall to the right
SHELVES = {"west": [(-84, -61, z) for z in (.62, 1.20, 1.78)] + [(-53, -28, z) for z in (.86, 1.52)],
           "east": [(61.5, 85, z) for z in (.62, 1.20, 1.78)]}
DEEP = .36

VIEWS = {  # position, look at, lens
    "wide": ((.25, -5.55, 1.75), (.25, 1.0, 1.24), 30),
    "medium": ((-.10, -4.20, 1.50), (-.05, .6, .84), 32),
    "low": ((-.30, -3.45, .85), (-.22, .5, .66), 32),
    "under": ((-.42, -2.45, .60), (-.36, .5, .54), 32),
    "think": ((-.10, -4.05, 1.30), (.02, .6, .92), 32),
}


def on_wall(a, z, inset=0.0):
    if z <= SPRING:
        r = R - inset
        return Vector((r * math.sin(a), r * math.cos(a), z))
    q = min((z - SPRING) / 1.55, math.radians(87))
    r = (R - inset) * math.cos(q)
    return Vector((r * math.sin(a), r * math.cos(a), SPRING + (RISE - inset * .6) * math.sin(q)))


def materials():
    sb.LAMP, sb.SHAFT_LAMP = LAMP, SHAFT_LAMP            # where the warm halos are
    M = sb.materials()
    M["roof"] = wood("roof", "#A8733F", "#744A29", "#C08C4F", plank=.34, fine=.95, grain=.9, lo=.05)
    M["shelf"] = wood("shelf", "#A9713C", "#6E4526", "#C48C50", grain=.8)
    M["back"] = flat("back", "#5C3B22", "#4A2E1A", "#6B4529")
    return M


def shell(M):
    A0, A1 = math.radians(-122), math.radians(122)
    span = A1 - A0

    def hole(p):
        if p.y > 0 and math.hypot(p.x - WIN["x"], p.z - WIN["z"]) < WIN["r"] + .06:
            return False
        d = p.x * SIDE.x + p.y * SIDE.y
        if p.x * OUT.x + p.y * OUT.y > 0 and abs(d) < DOOR_HALF + .06:
            if p.z < DOOR_SPRING or math.hypot(d, p.z - DOOR_SPRING) < DOOR_HALF + .06:
                return False
        return True
    b = MeshB()
    b.sheet(lambda u, v: on_wall(A0 + span * u, v * SPRING), 420, 64, lambda u, v: (u * span * R, v * SPRING), hole)
    b.build("Wall", M["wall"])
    b = MeshB()
    b.sheet(lambda u, v: on_wall(A0 + span * u, SPRING + v * 2.35), 90, 26, lambda u, v: (u * span * R * .9, v * 2.6))
    b.build("Ceiling", M["roof"]).visible_shadow = False

    # floor boards; behind the door the stairs go down
    c, s = math.cos(math.radians(74)), math.sin(math.radians(74))

    def xy(u, v):
        return -7 + 14 * u, -9 + 16 * v

    def solid(p):
        q = p - SHAFT
        return not (math.hypot(q.x, q.y) < SHAFT_R - .05 and q.x * OUT.x + q.y * OUT.y > -.62)
    b = MeshB()
    b.sheet(lambda u, v: Vector((*xy(u, v), 0)), 120, 130, lambda u, v: (xy(u, v)[0] * c - xy(u, v)[1] * s * .55 + 30, xy(u, v)[0] * s + xy(u, v)[1] * c + 30), solid)
    b.build("Floor", M["floor"])

    # rafters: they stand at the wall and lean into the room, so that one feels the roof
    b = MeshB()
    for n, deg in enumerate(RIBS):
        a = math.radians(deg)
        pts, rad = [], []
        for i in range(34):
            z = i / 33 * (SPRING + 2.2)
            lean = .05 + .42 * min(1, z / SPRING) ** 2.1
            pts.append(on_wall(a + .03 * math.sin(z * 2.1 + deg), z, lean))
            rad.append((.165 if abs(deg) > 30 else .135) * (1 + .5 * math.exp(-z * 5) - .10 * z / 4) * (1 + .06 * math.sin(z * 5 + deg)))
        b.tube(pts, rad, 14)
    b.build("Trunks", M["beam"], wobble=.03).visible_shadow = False
    b = MeshB()
    b.tube([on_wall(math.radians(-120 + 4 * i), SPRING + .03 * math.sin(i * 1.3), .06) for i in range(61)], .085, 10)
    b.tube([on_wall(math.radians(-112 + 4 * i), SPRING + 1.05, .12) for i in range(57)], .07, 8)
    # tie beam that carries the lantern
    b.tube([Vector((-4.4 + 8.8 * i / 24, 1.25 + .05 * math.sin(i * .7), 2.92 + .16 * math.sin(math.pi * i / 24))) for i in range(25)], [.115 + .012 * math.sin(i * 1.9) for i in range(25)], 12)
    b.build("RingBeams", M["beam"], wobble=.02).visible_shadow = False
    b = MeshB()
    for i in range(61):
        a = math.radians(-120 + 4 * i)
        if abs(a - DOOR_A) < math.radians(12):
            continue
        b.box((.29, .05, .17), Matrix.Translation(on_wall(a, .085, .03)) @ Matrix.Rotation(-a, 4, "Z"), 0, new=False)
    b.build("Skirting", M["frame"])


def window(M):
    b = MeshB()
    c = Vector((WIN["x"], R - .03, WIN["z"]))
    n, x = Vector((0, 1, 0)), Vector((1, 0, 0))
    sb.ring_frame(b, c, WIN["r"] + .10, .20, .17, n, x)
    sb.ring_frame(b, c + n * .06, WIN["r"] + .005, .16, .07, n, x)
    b.box((.075, .07, WIN["r"] * 2), Matrix.Translation(c + n * .06))
    b.box((WIN["r"] * 2, .07, .075), Matrix.Translation(c + n * .055))
    b.build("Window", M["frame"], wobble=.012)
    b = MeshB()
    for x0, x1 in ((-.76, -.05), (.05, .76)):
        b.tube([c + Vector((x0 + (x1 - x0) * i / 12, .04, .055 + .02 * math.sin(i * 1.4))) for i in range(13)], [.012 + .045 * math.sin(math.pi * (i + .3) / 12.6) for i in range(13)], 8)
    b.tube([c + Vector((math.cos(a) * (WIN["r"] - .05), .06, math.sin(a) * (WIN["r"] - .05))) for a in [math.radians(205 + 130 * i / 20) for i in range(21)]],
           [.02 + .07 * math.sin(math.pi * (i + .3) / 20.6) for i in range(21)], 8)
    b.build("WindowSnow", M["white"])
    b = MeshB()
    b.sheet(lambda u, v: Vector((-9 + 18 * u, 13, -4 + 13 * v)), 2, 2)
    b.build("Sky", M["sky"]).visible_shadow = False


def stairwell(M):
    """Behind the door: the shaft, the post with its ball, and the stairs that lead down to the bedroom."""
    b = MeshB()
    b.sheet(lambda u, v: sb.stair_point(sb.PHI0 + 2 * math.pi * u, SHAFT_R) + Vector((0, 0, -2 + 5.6 * v)), 150, 50, lambda u, v: (2 * math.pi * SHAFT_R * u, 5.6 * v),
            lambda p: math.hypot(p.x, p.y) > R + .01)
    b.build("ShaftWall", M["wall"])
    b = MeshB()
    b.lathe([(.01, 3.5), (SHAFT_R + .1, 3.5)], 24, Matrix.Translation(SHAFT))
    b.build("ShaftTop", M["beam"])
    b = MeshB()
    first = sb.PHI0 + math.radians(52)
    for i in range(9):
        a0, a1, z = first + i * sb.STEP_A, first + (i + 1) * sb.STEP_A, -(i + 1) * sb.STEP_H
        b.next()
        b.sheet(lambda u, v: sb.stair_point(a0 + (a1 - a0) * v, .1 + 1.5 * u) + Vector((0, 0, z)), 6, 4, lambda u, v, i=i: (v * .6 + i * 3.1, u * 1.5), new=False)
        b.sheet(lambda u, v: sb.stair_point(a0, .1 + 1.5 * u) + Vector((0, 0, z + sb.STEP_H * v)), 6, 1, lambda u, v, i=i: (v * .1 + i, u * 1.5), new=False)
    b.box((2.9, .16, .07), Matrix.Translation(SHAFT - OUT * .66 + Vector((0, 0, -.022))) @ Matrix.Rotation(-DOOR_A, 4, "Z"), 6)       # edge of the landing
    b.build("Steps", M["step"])
    b = MeshB()
    b.tube([SHAFT - OUT * .30 + Vector((0, 0, z * .12 - 1.2)) for z in range(20)], .10, 14)
    b.ball(SHAFT - OUT * .30 + Vector((0, 0, 1.19)), .13, 18, 12)
    b.build("Newel", M["beam"], wobble=.01)
    b = MeshB()
    top = SHAFT - OUT * .30
    for sg, drop in ((1, 0.0), (-1, .62)):
        end = SHAFT - OUT * .62 + SIDE * sg * 1.42
        b.tube([top.lerp(end, t / 8) + Vector((0, 0, .92 - drop * (t / 8) + .03 * math.sin(t))) for t in range(9)], .042, 10)
        for t in (.28, .52, .76):
            q = top.lerp(end, t)
            b.tube([q + Vector((0, 0, -1.0 if drop else 0)), q + Vector((0, 0, .92 - drop * t))], .024, 8)
    b.build("Rail", M["rail"])


def shelves(M):
    b, back = MeshB(), MeshB()
    for boards in SHELVES.values():
        for d0, d1, z in boards:
            a0, a1 = math.radians(d0), math.radians(d1)
            b.next()

            def at(u, r, zz):
                a = a0 + (a1 - a0) * u
                return Vector((r * math.sin(a), r * math.cos(a), zz))
            ln = (a1 - a0) * R
            for zz in (z, z - .055):
                b.sheet(lambda u, v, zz=zz: at(u, R - .02 - DEEP * v, zz), 16, 2, lambda u, v: (v * DEEP + 5, u * ln), new=False)
            b.sheet(lambda u, v: at(u, R - .02 - DEEP, z - .055 + .055 * v), 16, 1, lambda u, v: (v * .055 + 9, u * ln), new=False)
            for u in (0, 1):
                b.sheet(lambda p, v, u=u: at(u, R - .02 - DEEP * p, z - .055 + .055 * v), 2, 1, new=False)
            for u in (.12, .88):                      # carved brackets
                b.next()
                p0, p1 = at(u, R - .03, z - .06), at(u, R - DEEP + .06, z - .06)
                low = at(u, R - .03, z - .30)
                b.tube([low, low.lerp(p1, .35) + Vector((0, 0, -.02)), low.lerp(p1, .75) + Vector((0, 0, .0)), p1], [.026, .030, .028, .024], 8)
    b.build("Shelves", M["shelf"], wobble=.006)


def garland(M):
    rng = random.Random(21)
    b, c = MeshB(), MeshB()
    marks = [(-104, 2.55, .24), (-70, 2.52, .30), (-40, 2.50, .24), (-16, 2.66, .10), (14, 2.66, .20), (40, 2.55, .24), (70, 2.55, .28), (104, 2.55, 0)]
    pts = []
    for (a, z, sag), (a2, z2, _) in zip(marks, marks[1:]):
        for i in range(12):
            t = i / 12
            zz = z + (z2 - z) * t - sag * 4 * t * (1 - t)
            pts.append(on_wall(math.radians(a + (a2 - a) * t), min(zz, SPRING), .50 + max(0, zz - SPRING) * .5) + Vector((0, 0, max(0, zz - SPRING))))
    sb.garland_piece(b, c, pts, .150, rng, 560)
    b.build("Garland", M["fir"]).visible_shadow = False
    c.build("PineCones", M["cone"])


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    random.seed(11)
    noise.seed_set(11)
    M = materials()
    shell(M)
    window(M)
    sb.doorway(M)
    stairwell(M)
    shelves(M)
    garland(M)
    sb.lantern(M, LAMP, 1.15, 2.95)
    sb.lights()
    pk.setup_render(sc)
    pk.setup_compositor(sc, 1920, 1080)
    return sc


def aim(sc, view):
    p, at, lens = VIEWS[view]
    o = sc.camera
    if o is None:
        o = bpy.data.objects.new("Cam", bpy.data.cameras.new("Cam"))
        sc.collection.objects.link(o)
        sc.camera = o
    o.data.clip_start, o.data.lens = .05, lens
    o.location = p
    o.rotation_euler = (Vector(at) - Vector(p)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.view_layer.update()
    return dict(p=list(p), R=[list(r) for r in o.matrix_world.to_3x3().transposed()], lens=lens)


def mask(sc, white, gone=()):
    W, B = [flat_emission(v) for v in (1, 0)]
    for o in sc.objects:
        if o.type == "MESH":
            o.hide_render = o.name.startswith(gone) if gone else False
            o.data.materials.clear()
            o.data.materials.append(W if o.name.startswith(white) else B)
            o.data.polygons.foreach_set("material_index", [0] * len(o.data.polygons))


def flat_emission(v):
    name = f"mask{v}"
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    t = m.node_tree
    t.nodes.clear()
    e, o = t.nodes.new("ShaderNodeEmission"), t.nodes.new("ShaderNodeOutputMaterial")
    e.inputs[0].default_value = (v, v, v, 1)
    t.links.new(e.outputs[0], o.inputs[0])
    return m


def main():
    a = sys.argv[sys.argv.index("--") + 1:]
    out = os.path.abspath(a[0])
    views = a[1].split(",") if len(a) > 1 else list(VIEWS)
    os.makedirs(out, exist_ok=True)
    sc = build()
    with open(os.path.join(out, "cams.json"), "w") as f:
        json.dump({v: aim(sc, v) for v in VIEWS}, f, indent=1)

    def shoot(name, view):
        aim(sc, view)
        sc.render.filepath = os.path.join(out, name + ".png")
        bpy.ops.render.render(write_still=True)
    sc.eevee.taa_render_samples = 48
    for v in views:
        shoot(v, v)
    if "nomask" in a:
        return
    sc.use_nodes = False
    sc.eevee.taa_render_samples = 8
    mask(sc, ("Sky",))
    for v in views:
        shoot(v + "_window", v)
    # what hides him once he has stepped through the door
    mask(sc, ("Wall", "DoorArch", "Trunks", "Shelves", "Window", "Garland", "Skirting", "RingBeams", "Ceiling"), ("Shaft", "Steps", "Newel", "Rail", "Floor", "Sky"))
    for v in views:
        shoot(v + "_door", v)


if __name__ == "__main__":
    main()
