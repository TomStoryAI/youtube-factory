"""Clay kit: soft 3D figures with fingerprints, moved by functions of time at 12 pictures a second.

z is up, the camera looks along +y, figures look at the camera (-y) when their heading is 0 and to the right at 90.
Rendering, stills and copies of unchanged pictures come from the paper kit.
"""
import math
import pathlib
import random
import sys

import bpy
import numpy as np
from mathutils import Euler, Matrix, Vector

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[2] / "unfoldedwrong/tools/blender"))
import paper  # noqa: E402
from paper import INK, Film, blink, clamp, ease, go, keys, pop, rgb, shiver, wave  # noqa: E402,F401

PROPS = HERE.parents[1] / "assets/props/props.glb"
RIGHT, LEFT = 90, -90


def val(v, t):
    return v(t) if callable(v) else v


def three(v):
    return tuple(v) if isinstance(v, (tuple, list, np.ndarray)) else (v, v, v)


def hop(t, start, length, high):
    x = (t - start) / length
    return 4 * high * x * (1 - x) if 0 < x < 1 else 0.0


def squash(t, at, size=0.25, length=0.5):
    """Flat on landing at the moment `at`, then a little wobble. Gives the scale (x, y, z)."""
    x = (t - at) / length
    if not 0 <= x < 1:
        return (1, 1, 1)
    s = 1 - size * math.cos(x * math.tau * 1.25) * (1 - x) ** 1.5
    w = 1 / math.sqrt(max(0.2, s))
    return (w, w, s)


def times(*sizes):
    out = np.ones(3)
    for s in sizes:
        out = out * np.array(three(s), float)
    return tuple(out)


def clay_material():
    m = bpy.data.materials.new("clay")
    m.use_nodes = True
    n, link = m.node_tree.nodes, m.node_tree.links.new
    bsdf = n["Principled BSDF"]
    info, where = n.new("ShaderNodeObjectInfo"), n.new("ShaderNodeTexCoord")
    move = n.new("ShaderNodeVectorMath")          # another place in the pattern now and then: the clay "breathes"
    move.operation = "ADD"
    link(where.outputs["Object"], move.inputs[0])
    lumps, smudge, spots = (n.new("ShaderNodeTexNoise") for _ in range(3))
    lumps.inputs["Scale"].default_value, lumps.inputs["Detail"].default_value = 3.2, 1.5
    smudge.inputs["Scale"].default_value, smudge.inputs["Detail"].default_value = 11, 2
    spots.inputs["Scale"].default_value, spots.inputs["Detail"].default_value = 1.9, 0
    for x in (lumps, smudge, spots):
        link(move.outputs[0], x.inputs["Vector"])
    prints = n.new("ShaderNodeTexWave")
    prints.wave_type, prints.rings_direction = "RINGS", "SPHERICAL"
    prints.inputs["Scale"].default_value, prints.inputs["Distortion"].default_value = 5.5, 5.0
    prints.inputs["Detail"].default_value, prints.inputs["Detail Scale"].default_value = 1.0, 0.8
    link(move.outputs[0], prints.inputs["Vector"])
    mask = n.new("ShaderNodeMapRange")
    mask.inputs["From Min"].default_value, mask.inputs["From Max"].default_value = 0.52, 0.64
    link(spots.outputs["Fac"], mask.inputs["Value"])
    ridges = n.new("ShaderNodeMath")
    ridges.operation = "MULTIPLY"
    link(prints.outputs["Fac"], ridges.inputs[0])
    link(mask.outputs["Result"], ridges.inputs[1])
    last = None
    for source, strength, far in ((lumps.outputs["Fac"], 0.42, 0.16), (smudge.outputs["Fac"], 0.3, 0.035), (ridges.outputs[0], 0.3, 0.02)):
        b = n.new("ShaderNodeBump")
        b.inputs["Strength"].default_value, b.inputs["Distance"].default_value = strength, far
        link(source, b.inputs["Height"])
        if last:
            link(last.outputs["Normal"], b.inputs["Normal"])
        last = b
    link(last.outputs["Normal"], bsdf.inputs["Normal"])
    shade = n.new("ShaderNodeMapRange")
    shade.inputs["To Min"].default_value, shade.inputs["To Max"].default_value = 0.86, 1.1
    link(lumps.outputs["Fac"], shade.inputs["Value"])
    mix = n.new("ShaderNodeVectorMath")
    mix.operation = "SCALE"
    link(info.outputs["Color"], mix.inputs[0])
    link(shade.outputs["Result"], mix.inputs["Scale"])
    link(mix.outputs[0], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = 0.52
    bsdf.inputs["Specular IOR Level"].default_value = 0.35
    return m, move


def shiny_material():
    m = bpy.data.materials.new("shiny")
    m.use_nodes = True
    n = m.node_tree.nodes
    m.node_tree.links.new(n.new("ShaderNodeObjectInfo").outputs["Color"], n["Principled BSDF"].inputs["Base Color"])
    n["Principled BSDF"].inputs["Roughness"].default_value = 0.16
    return m


class Node:
    """One joint. at, rot (degrees), size and show may be functions of time."""

    def __init__(self, film, parent=None, at=(0, 0, 0), rot=(0, 0, 0), size=1, show=True):
        self.film, self.parent, self.at, self.rot, self.size, self.show = film, parent, at, rot, size, show
        self.o = bpy.data.objects.new("j", None)
        film.scene.collection.objects.link(self.o)
        if parent:
            self.o.parent = parent.o
        film.nodes.append(self)

    def node(self, at=(0, 0, 0), rot=(0, 0, 0), size=1, show=True):
        return Node(self.film, self, at, rot, size, show)

    def visible(self, t):
        return bool(val(self.show, t)) and (self.parent is None or self.parent.visible(t))

    def pose(self, t):
        self.o.location = val(self.at, t)
        self.o.rotation_euler = [math.radians(a) for a in val(self.rot, t)]
        self.o.scale = [s if abs(s) > 1e-3 else 1e-3 for s in three(val(self.size, t))]

    # ---------------- shapes
    def mesh(self, mesh, colour, shiny=False, smooth=True):
        mesh.materials.clear()
        mesh.materials.append(self.film.shiny if shiny else self.film.clay)
        mesh.polygons.foreach_set("use_smooth", [smooth] * len(mesh.polygons))
        o = bpy.data.objects.new("m", mesh)
        o.color = (*rgb(colour), 1)
        o.parent = self.o
        self.film.scene.collection.objects.link(o)
        self.film.parts.append((o, self))
        self.film.count += 1
        return self

    def ball(self, at, r, colour, rot=(0, 0, 0), shiny=False, fine=4):
        return self.mesh(ball(at, r, rot, fine), colour, shiny)

    def blob(self, balls, colour, fine=0.05):
        """Balls (x, y, z, rx, ry, rz) pressed together to one lump."""
        return self.mesh(melt([ball(b[:3], b[3:], (0, 0, 0), 3) for b in balls], fine), colour)

    def box(self, at, size, colour, round=0.08, rot=(0, 0, 0)):
        import bmesh
        b = bmesh.new()
        bmesh.ops.create_cube(b, size=1)
        bmesh.ops.scale(b, vec=size, verts=b.verts)
        r = min(round, min(size) * 0.49)
        bmesh.ops.bevel(b, geom=b.edges[:] + b.verts[:], offset=r, segments=4, profile=0.5, affect="EDGES")
        bmesh.ops.transform(b, matrix=Matrix.Translation(at) @ turn(rot).to_4x4(), verts=b.verts)
        me = bpy.data.meshes.new("box")
        b.to_mesh(me)
        b.free()
        return self.mesh(me, colour)

    def tube(self, points, r, colour, r2=None, sides=14, shiny=False):
        return self.mesh(tube(points, r, r if r2 is None else r2, sides), colour, shiny)

    def lathe(self, outline, colour, sides=48, shiny=False):
        """Turned shape: outline of (radius, height) from bottom to top."""
        v, f, n = [], [], len(outline)
        for i in range(sides):
            a = math.tau * i / sides
            v += [(r * math.cos(a), r * math.sin(a), z) for r, z in outline]
        for i in range(sides):
            j = (i + 1) % sides
            f += [(i * n + k, j * n + k, j * n + k + 1, i * n + k + 1) for k in range(n - 1)]
        me = bpy.data.meshes.new("lathe")
        me.from_pydata(v, [], f)
        return self.mesh(me, colour, shiny)

    def prop(self, prefix, colours=None):
        """Parts of the prop file whose name starts with the prefix; they stand on the joint."""
        for name, mesh, colour in self.film.props():
            if name.startswith(prefix):
                self.mesh(mesh.copy(), (colours or {}).get(name, colour))
        return self


def turn(rot):
    return Euler([math.radians(a) for a in rot]).to_matrix()


def ball(at, r, rot=(0, 0, 0), fine=4):
    import bmesh
    b = bmesh.new()
    bmesh.ops.create_icosphere(b, subdivisions=fine, radius=1)
    m = Matrix.Translation(at) @ turn(rot).to_4x4() @ Matrix.Diagonal((*three(r), 1))
    bmesh.ops.transform(b, matrix=m, verts=b.verts)
    me = bpy.data.meshes.new("ball")
    b.to_mesh(me)
    b.free()
    return me


def smooth_line(points, n=6):
    p = [np.array(q, float) for q in points]
    p = [2 * p[0] - p[1], *p, 2 * p[-1] - p[-2]]
    out = []
    for i in range(1, len(p) - 2):
        for k in range(n):
            u = k / n
            out.append(0.5 * (2 * p[i] + (p[i + 1] - p[i - 1]) * u + (2 * p[i - 1] - 5 * p[i] + 4 * p[i + 1] - p[i + 2]) * u * u
                              + (3 * p[i] - p[i - 1] - 3 * p[i + 1] + p[i + 2]) * u ** 3))
    return out + [p[-2]]


def tube(points, r, r2, sides=14):
    line = smooth_line(points)
    n = len(line)
    # round ends: extra rings
    rings = []
    for i, c in enumerate(line):
        d = Vector(line[min(n - 1, i + 1)] - line[max(0, i - 1)]).normalized()
        rad = r + (r2 - r) * i / max(1, n - 1)
        if i == 0:
            rings += [(Vector(c) - d * rad * math.sin(a), d, rad * math.cos(a)) for a in (1.45, 1.0, 0.5)]
        rings.append((Vector(c), d, rad))
        if i == n - 1:
            rings += [(Vector(c) + d * rad * math.sin(a), d, rad * math.cos(a)) for a in (0.5, 1.0, 1.45)]
    side = rings[0][1].orthogonal().normalized()
    v, f = [], []
    for c, d, rad in rings:
        side = (side - d * side.dot(d)).normalized()
        up = d.cross(side)
        v += [c + (side * math.cos(math.tau * k / sides) + up * math.sin(math.tau * k / sides)) * rad for k in range(sides)]
    for i in range(len(rings) - 1):
        f += [(i * sides + k, i * sides + (k + 1) % sides, (i + 1) * sides + (k + 1) % sides, (i + 1) * sides + k) for k in range(sides)]
    f += [tuple(reversed(range(sides))), tuple(range((len(rings) - 1) * sides, len(rings) * sides))]
    me = bpy.data.meshes.new("tube")
    me.from_pydata([tuple(p) for p in v], [], f)
    return me


def melt(meshes, fine):
    """One closed skin around several shapes, with soft seams."""
    import bmesh
    b = bmesh.new()
    for me in meshes:
        b.from_mesh(me)
    me = bpy.data.meshes.new("melt")
    b.to_mesh(me)
    b.free()
    o = bpy.data.objects.new("melt", me)
    bpy.context.scene.collection.objects.link(o)
    r = o.modifiers.new("r", "REMESH")
    r.mode, r.voxel_size = "VOXEL", fine
    s = o.modifiers.new("s", "SMOOTH")
    s.factor, s.iterations = 0.5, 10
    out = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(o)
    return out


class Clay(Film):
    def __init__(self, length, camera, sun=(-0.6, -0.9, 1.3), sky=(0.86, 0.9, 1.0), light=3.0, fill=0.75, warmth=(1.0, 0.94, 0.85), fov=30):
        """camera: function of time -> (x, y, z of the camera, x, y, z of the point it looks at)."""
        bpy.ops.wm.read_factory_settings(use_empty=True)
        self.length, self.camera = length, camera
        self.nodes, self.parts, self.count, self._props = [], [], 0, None
        s = self.scene = bpy.context.scene
        self.clay, self.breath = clay_material()
        self.shiny = shiny_material()
        lamp = bpy.data.lights.new("sun", "SUN")
        lamp.energy, lamp.angle, lamp.color = light, math.radians(9), warmth
        o = bpy.data.objects.new("sun", lamp)
        o.rotation_euler = Vector(sun).to_track_quat("Z", "Y").to_euler()
        s.collection.objects.link(o)
        w = bpy.data.worlds.new("w")
        s.world = w
        w.use_nodes = True
        w.node_tree.nodes["Background"].inputs[0].default_value = (*sky, 1)
        w.node_tree.nodes["Background"].inputs[1].default_value = fill
        cam = bpy.data.cameras.new("cam")
        cam.sensor_fit, cam.angle, cam.clip_start, cam.clip_end = "HORIZONTAL", math.radians(fov), 0.5, 400
        self.cam = bpy.data.objects.new("cam", cam)
        s.collection.objects.link(self.cam)
        s.camera = self.cam

    def props(self):
        if self._props is None:
            old = set(bpy.data.objects)
            bpy.ops.import_scene.gltf(filepath=str(PROPS))
            new = [o for o in bpy.data.objects if o not in old]
            bpy.context.view_layer.update()
            place = dict(dentist=0, drill=2, chair=4, door=6, pie=8, stand=10)
            self._props = []
            for o in new:
                if o.type != "MESH":
                    continue
                name = next((m.name for m in o.data.materials if m), o.name) if o.name.split("_")[0] not in place else o.name
                me = o.data.copy()
                me.transform(Matrix.Translation((-place.get(name.split("_")[0], 0), 0, 0)) @ o.matrix_world)
                c = o.data.materials[0].node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value[:3]
                self._props.append((name, me, "#" + "".join(f"{round(255 * (1.055 * x ** (1 / 2.4) - 0.055 if x > 0.0031 else 12.92 * x)):02x}" for x in c)))
            for o in new:
                bpy.data.objects.remove(o)
        return self._props

    def node(self, **how):
        return Node(self, None, **how)

    def pose(self, t):
        for n in self.nodes:
            n.pose(t)
        for o, node in self.parts:
            o.hide_render = not node.visible(t)
        # A new touch of the fingers four times a second, very small. Smooth films keep their fingerprints, otherwise the clay flickers.
        r = random.Random(int(t * 4) if paper.STEP <= paper.NERVOUS else 0)
        self.breath.inputs[1].default_value = [0.035 * r.uniform(-1, 1) for _ in range(3)]

    def aim(self, t):
        c = self.camera(t)
        self.cam.location = c[:3]
        self.cam.rotation_euler = (Vector(c[3:6]) - Vector(c[:3])).to_track_quat("-Z", "Y").to_euler()


# ------------------------------------------------------------------ the four animals
class Animal:
    """kind: raccoon, cat, mouse or gull. Everything that moves is a function of time:

    at (x, y, z), heading, pitch (90: lies on the belly, head first), squash (scale), belly (1 normal), walk (steps a second, 0 stands),
    arms ((forward, sideways), (forward, sideways)) in degrees, 0 hangs down, 90 forward, 180 up;
    look (x, z) from -1 to 1, head (nod, tilt, turn), mouth 0 to 1, lids 0 open to 1 closed, brows: 1 angry, -1 worried
    """

    def __init__(self, film, kind, at=(0, 0, 0), heading=0, pitch=0, squash=1, belly=1, walk=0, arms=((0, 8), (0, 8)), look=(0, 0),
                 head=(0, 0, 0), mouth=0, lids=None, brows=None, size=1.0, show=True, seed=0, tail=0):
        self.kind = kind
        gull = kind == "gull"
        fur, light, dark = {"raccoon": ("#8d93a5", "#e4e4ea", "#3c3f4e"), "cat": ("#f29a45", "#fff0d9", "#c96f25"),
                            "mouse": ("#c9b2c6", "#fbe3e6", "#a98fa9"), "gull": ("#fbfaf5", "#ffffff", "#8f9fb3")}[kind]
        self.colours = fur, light, dark
        step = lambda t: math.sin(math.tau * t * abs(val(walk, t))) if val(walk, t) else 0.0          # noqa: E731
        self.root = r = film.node(at=lambda t: tuple(np.array(val(at, t), float) + (0, 0, 0.09 * abs(step(t)))),
                                  rot=lambda t: (val(pitch, t), 5 * step(t), val(heading, t)),
                                  size=lambda t: times(size, val(squash, t)), show=show)
        # body
        self.body = b = r.node(at=(0, 0, 0.78), size=lambda t: (val(belly, t), val(belly, t), 1 + 0.45 * (val(belly, t) - 1)))
        if gull:
            b.blob([(0, 0, 0, 0.5, 0.48, 0.52), (0, 0.3, -0.12, 0.36, 0.5, 0.33), (0, 0, 0.4, 0.33, 0.32, 0.4)], fur)
            b.ball((0, 0.82, -0.1), (0.24, 0.32, 0.09), dark, rot=(-12, 0, 0))
        else:
            b.blob([(0, 0, -0.1, 0.53, 0.46, 0.5), (0, 0, 0.3, 0.37, 0.34, 0.42)], fur)
            b.ball((0, -0.2, -0.05), (0.38, 0.31, 0.43), light)
        # legs
        for s in (-1, 1):
            leg = r.node(at=(0.25 * s, 0, 0.36), rot=lambda t, s=s: (42 * s * step(t), 0, 0))
            if gull:
                leg.tube([(0, 0, 0), (0, 0, -0.3)], 0.055, "#f3a13b")
                leg.blob([(0, -0.1, -0.33, 0.1, 0.2, 0.045), (0.09, -0.16, -0.33, 0.07, 0.14, 0.04), (-0.09, -0.16, -0.33, 0.07, 0.14, 0.04)], "#f3a13b", 0.03)
            else:
                leg.tube([(0, 0, 0.02), (0, 0, -0.2)], 0.17, fur)
                leg.ball((0, -0.1, -0.27), (0.18, 0.27, 0.11), dark if kind == "raccoon" else light)
        # arms or wings; the joint turns forward first, then to the side
        self.hands = []
        for k, s in enumerate((-1, 1)):
            arm = b.node(at=(0.36 * s, -0.04, 0.38), rot=lambda t, k=k, s=s: (-val(arms, t)[k][0], -s * val(arms, t)[k][1], 0))
            if gull:
                arm.blob([(0.05 * s, 0.05, -0.22, 0.1, 0.25, 0.34), (0.08 * s, 0.12, -0.62, 0.075, 0.2, 0.34)], dark, 0.04)
                arm.blob([(0.09 * s, 0.17, -0.95, 0.06, 0.13, 0.22)], "#454c5c", 0.03)
            else:
                arm.tube([(0, 0, 0), (0.05 * s, 0, -0.27), (0.03 * s, -0.02, -0.52)], 0.13, fur, 0.115)
                arm.ball((0.03 * s, -0.02, -0.62), 0.16, dark if kind == "raccoon" else light)
            self.hands.append(arm.node(at=(0.03 * s, -0.02, -0.7)))
        # tail
        swing = lambda t: (val(tail, t), 0, wave(t, 1.6, 14, 0.2 * seed))          # noqa: E731
        if kind == "raccoon":
            end = r.node(at=(0, 0.42, 0.55), rot=swing)
            line = smooth_line([(0, 0, 0), (0.12, 0.45, 0.05), (0.2, 0.8, 0.35), (0.18, 0.95, 0.8)], 4)
            for i, p in enumerate(line):
                end.ball(tuple(p), 0.2 + 0.09 * math.sin(math.pi * min(1, i / 9)) - 0.1 * max(0, i - 9) / 3, dark if i % 4 in (2, 3) else fur, fine=3)
        elif not gull:
            end = r.node(at=(0, 0.4, 0.45), rot=swing)
            if kind == "cat":
                end.tube([(0, 0, 0), (0.25, 0.4, 0), (0.55, 0.5, 0.45), (0.4, 0.45, 1.0)], 0.12, fur, 0.1)
                end.ball((0.4, 0.45, 1.03), 0.13, light)
            else:
                end.tube([(0, 0, -0.1), (0.2, 0.45, -0.2), (0.6, 0.6, 0.05), (0.75, 0.6, 0.6)], 0.06, "#ef9fae", 0.035)
        # head
        self.head = h = r.node(at=lambda t: (0, -0.04, 1.62 + 0.12 * (val(belly, t) - 1)), rot=lambda t: val(head, t))
        ink, eye_y, eye_z, eye_x, eye_r = INK, -0.5, 0.12, 0.23, 0.17
        if kind == "raccoon":
            h.blob([(0, 0, 0, 0.66, 0.56, 0.52), (-0.38, -0.05, -0.12, 0.3, 0.32, 0.28), (0.38, -0.05, -0.12, 0.3, 0.32, 0.28)], fur)
            for s in (-1, 1):
                h.ball((0.31 * s, -0.4, 0.06), (0.3, 0.2, 0.2), dark, rot=(0, 22 * s, 0))
                h.ball((0.4 * s, 0.02, 0.5), (0.2, 0.12, 0.22), fur, rot=(0, 18 * s, 0))
                h.ball((0.4 * s, -0.07, 0.5), (0.12, 0.08, 0.14), light, rot=(0, 18 * s, 0))
                h.ball((0.22 * s, -0.42, 0.35), (0.19, 0.12, 0.07), light, rot=(0, 14 * s, 0))
            h.blob([(0, -0.5, -0.16, 0.27, 0.26, 0.19), (0, -0.45, 0.12, 0.09, 0.14, 0.3)], light, 0.03)
            h.ball((0, -0.76, -0.08), (0.1, 0.08, 0.075), ink, shiny=True)
            mouth_at = (0, -0.68, -0.27)
        elif kind == "cat":
            h.blob([(0, 0, 0, 0.66, 0.56, 0.54), (-0.3, -0.12, -0.18, 0.32, 0.34, 0.27), (0.3, -0.12, -0.18, 0.32, 0.34, 0.27)], fur)
            for s in (-1, 1):
                h.blob([(0.42 * s, 0, 0.4, 0.2, 0.12, 0.2), (0.47 * s, 0, 0.6, 0.11, 0.08, 0.17), (0.5 * s, 0, 0.75, 0.05, 0.05, 0.1)], fur, 0.035)
                h.ball((0.45 * s, -0.09, 0.5), (0.1, 0.06, 0.16), "#f6b7a5", rot=(0, 12 * s, 0))
                h.ball((0.13 * s, -0.55, -0.17), (0.18, 0.15, 0.14), light)
                for j in (-1, 0, 1):
                    h.tube([(0.3 * s, -0.55, -0.17 + 0.03 * j), (0.62 * s, -0.56, -0.16 + 0.1 * j)], 0.013, "#fff7ea", 0.008, sides=6)
            for x in (-0.14, 0, 0.14):
                h.tube([(x, -0.42 + abs(x) * 0.2, 0.42), (x * 0.9, -0.27, 0.52)], 0.035, dark)
            h.ball((0, -0.7, -0.08), (0.08, 0.06, 0.055), "#ee7f86", shiny=True)
            mouth_at = (0, -0.66, -0.29)
        elif kind == "mouse":
            h.blob([(0, 0, 0, 0.56, 0.52, 0.48), (0, -0.35, -0.12, 0.3, 0.32, 0.24)], fur)
            for s in (-1, 1):
                h.ball((0.52 * s, 0.05, 0.42), (0.38, 0.11, 0.38), fur)
                h.ball((0.52 * s, -0.04, 0.42), (0.27, 0.07, 0.27), "#f3a9b6")
                h.ball((0.34 * s, -0.4, -0.12), (0.11, 0.06, 0.08), "#f3a9b6")
                h.tube([(0.2 * s, -0.58, -0.13), (0.5 * s, -0.6, -0.08)], 0.012, "#ffffff", 0.008, sides=6)
            h.ball((0, -0.7, -0.08), (0.1, 0.09, 0.085), "#ee6f86", shiny=True)
            eye_y, eye_z, eye_x, mouth_at = -0.44, 0.13, 0.21, (0, -0.6, -0.27)
        else:
            h.blob([(0, 0, 0, 0.45, 0.44, 0.43), (0, 0, -0.35, 0.34, 0.33, 0.3)], fur)
            up = h.node(at=(0, -0.36, -0.04), rot=lambda t: (-16 * val(mouth, t), 0, 0))
            low = h.node(at=(0, -0.36, -0.09), rot=lambda t: (26 * val(mouth, t), 0, 0))
            up.blob([(0, -0.14, 0.02, 0.15, 0.3, 0.1), (0, -0.42, -0.01, 0.1, 0.2, 0.085), (0, -0.57, -0.07, 0.06, 0.07, 0.09)], "#f6a83c", 0.03)
            low.blob([(0, -0.12, -0.03, 0.12, 0.28, 0.06), (0, -0.36, -0.02, 0.07, 0.14, 0.05)], "#e08a2c", 0.03)
            low.ball((0, -0.42, -0.06), 0.045, "#df4b3f")
            self.beak = up.node(at=(0, -0.6, -0.12))
            eye_y, eye_z, eye_x, mouth_at = -0.36, 0.14, 0.2, None
        # eyes with lids in the colour of the fur
        calm = lambda t: 1 - blink(t, seed) if 0.3 < t < film.length - 0.4 else 0          # noqa: E731  nobody blinks where the film starts again
        shut = lambda t: clamp(max(calm(t), val(lids, t) or 0))          # noqa: E731
        for s in (-1, 1):
            e = h.node(at=(eye_x * s, eye_y, eye_z), show=lambda t: shut(t) < 0.92)
            e.ball((0, 0, 0), (eye_r, 0.1, eye_r * 1.12), "#ffffff", shiny=True)
            p = e.node(at=lambda t: (0.068 * val(look, t)[0], -0.072, 0.068 * val(look, t)[1]))
            p.ball((0, 0, 0), (0.085, 0.045, 0.095), ink, shiny=True)
            p.ball((-0.03, -0.045, 0.035), 0.022, "#ffffff", shiny=True)
            lid = h.node(at=(eye_x * s, eye_y - 0.012, eye_z), size=lambda t: (1, 1, 1), show=lambda t: shut(t) >= 0.92)
            lid.ball((0, 0, 0), (eye_r * 1.02, 0.1, eye_r * 1.1), dark if kind == "raccoon" else fur)
            lid.tube([(-0.13, -0.085, -0.01), (0, -0.108, -0.07), (0.13, -0.085, -0.01)], 0.022, "#e4e4ea" if kind == "raccoon" else ink, sides=8)
            half = h.node(at=(eye_x * s, eye_y - 0.03, eye_z + eye_r * 1.05), size=lambda t: (1, 1, max(0.02, shut(t))), show=lambda t: 0.08 < shut(t) < 0.92)
            half.ball((0, 0, -0.12), (eye_r * 1.05, 0.105, 0.14), dark if kind == "raccoon" else fur)
            if brows is not None:
                w = h.node(at=(eye_x * s, eye_y - 0.07, eye_z + 0.25), rot=lambda t, s=s: (0, 24 * s * -val(brows, t), 0), show=lambda t: abs(val(brows, t)) > 0.1)
                w.tube([(-0.13, 0, 0), (0.13, 0, 0)], 0.035, light if kind == "raccoon" else INK if gull else dark)
        if mouth_at:
            smile = h.node(at=mouth_at, show=lambda t: val(mouth, t) < 0.12)
            smile.tube([(-0.12, 0.05, 0.03), (0, 0, -0.03), (0.12, 0.05, 0.03)], 0.02, ink, sides=8)
            o = h.node(at=(mouth_at[0], mouth_at[1] + 0.03, mouth_at[2] - 0.02), size=lambda t: (0.75 + 0.35 * val(mouth, t), 1, max(0.05, val(mouth, t))), show=lambda t: val(mouth, t) >= 0.12)
            o.ball((0, 0, -0.03), (0.16, 0.08, 0.17), "#7a2233")
            o.ball((0, -0.045, -0.1), (0.1, 0.05, 0.08), "#ef7f86")


def crumbs(film, at, start, colour, n=9, seed=1, power=1.0, size=0.06, ground=0.05):
    """Little pieces that jump off and lie on the floor for a moment."""
    r = random.Random(seed)
    for _ in range(n):
        a, v, up, s = r.uniform(0, math.tau), r.uniform(0.5, 1.5) * power, r.uniform(1.5, 3.4) * power, size * r.uniform(0.6, 1.3)

        def place(t, a=a, v=v, up=up):
            u = max(0, t - start)
            z = at[2] + up * u - 6 * u * u
            land = (up + math.sqrt(up * up + 24 * max(0.0, at[2] - ground))) / 12
            u = min(u, land)
            return (at[0] + v * math.cos(a) * u, at[1] + v * math.sin(a) * u, max(ground, z) if u < land else ground)
        q = film.node(at=place, size=lambda t: 1 - go(t, start + 1.6, start + 2.0), show=lambda t: start < t < start + 2.0)
        q.ball((0, 0, 0), (s, s, s * 0.8), colour if isinstance(colour, str) else r.choice(colour), fine=2)


def puff(film, at, start, colour="#ffffff", size=1.0, n=7, seed=3):
    r = random.Random(seed)
    for i in range(n):
        a, s = math.tau * i / n + r.uniform(-0.2, 0.2), size * r.uniform(0.7, 1.2)
        q = film.node(at=lambda t, a=a, s=s: tuple(np.array(at) + (0.8 * s * math.cos(a) * go(t, start, start + 0.35), -0.1, 0.8 * s * math.sin(a) * go(t, start, start + 0.35))),
                      size=lambda t, s=s: max(0.01, s * (pop(t, start, 0.2) - go(t, start + 0.2, start + 0.6))), show=lambda t: start < t < start + 0.6)
        q.ball((0, 0, 0), 0.26, colour, fine=2)


__all__ = [n for n in dir() if not n.startswith("_")]
