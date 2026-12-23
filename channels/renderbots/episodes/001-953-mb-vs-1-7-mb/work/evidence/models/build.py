import bpy, bmesh, json, math, os, struct
from math import pi, sin, cos, asin
from mathutils import Vector
from mathutils.geometry import delaunay_2d_cdt

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "machine.glb")

NAVY, RED, YELLOW = (.10, .13, .22), (1, .36, .30), (1, .72, .20)
GREEN, BLUE, CREAM = (.20, .78, .62), (.30, .55, 1), (.96, .94, .88)

bpy.ops.wm.read_factory_settings(use_empty=True)
mats = {}


def add(name, bm, colour, smooth=True):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if bm.calc_volume(signed=True) < 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    # Smooth = one normal per vertex = no vertex splitting on export. Hard-edged
    # parts get their NORMALs stripped below, so viewers shade them flat.
    me.shade_smooth()
    if colour not in mats:
        m = bpy.data.materials.new("mat_%d" % len(mats))
        m.use_nodes = True
        m.use_backface_culling = True
        b = m.node_tree.nodes["Principled BSDF"]
        b.inputs["Base Color"].default_value = (*colour, 1)
        b.inputs["Roughness"].default_value = 0.5
        mats[colour] = m
    me.materials.append(mats[colour])
    bpy.context.scene.collection.objects.link(bpy.data.objects.new(name, me))


def prism(name, loops, end0, end1, colour):
    """Extrude 2D outline (loops[0]) with holes (loops[1:]) between two mappings."""
    pts, rings = [], []
    for lp in loops:
        rings.append(list(range(len(pts), len(pts) + len(lp))))
        pts += [Vector(p) for p in lp]
    vs, _, tris, orig, _, _ = delaunay_2d_cdt(pts, [], rings, 2, 1e-7)
    assert len(vs) == len(pts), name
    tris = [[orig[i][0] for i in t] for t in tris]
    bm = bmesh.new()
    a = [bm.verts.new(end0(*p)) for p in pts]
    b = [bm.verts.new(end1(*p)) for p in pts]
    for t in tris:
        bm.faces.new([a[i] for i in t])
        bm.faces.new([b[i] for i in reversed(t)])
    for r in rings:
        for i, j in zip(r, r[1:] + r[:1]):
            bm.faces.new((a[i], a[j], b[j], b[i]))
    add(name, bm, colour)


def along_y(name, loops, y0, y1, colour):
    prism(name, loops, lambda x, z: (x, y0, z), lambda x, z: (x, y1, z), colour)


def box(name, x0, x1, y0, y1, z0, z1, colour):
    along_y(name, [[(x0, z0), (x1, z0), (x1, z1), (x0, z1)]], y0, y1, colour)


def arc(cx, cz, r, a0, a1, n, closed=False):
    return [(cx + r * cos(a0 + (a1 - a0) * i / n), cz + r * sin(a0 + (a1 - a0) * i / n))
            for i in range(n if closed else n + 1)]


def circle(cx, cz, r, n):
    return arc(cx, cz, r, 0, 2 * pi, n, True)


box("base", -4.2, 6.3, -1, 1, 0, .4, NAVY)
box("post_left", -1.65, -1.35, .5, .8, .4, 5.6, NAVY)
box("post_right", 2.85, 3.15, .5, .8, .4, 7.05, NAVY)

RAMPS = [("ramp_1", .7, 5.5, -2.9, 5.05, RED), ("ramp_2", -3.8, 4.15, -.6, 3.7, YELLOW),
         ("ramp_3", .2, 2.78, -2.9, 2.35, GREEN), ("ramp_4", -3.8, 1.47, 3, 1.2, BLUE)]
U = [(-.5, -.25), (.5, -.25), (.5, .2), (.32, .2), (.32, 0), (-.32, 0), (-.32, .2), (-.5, .2)]
for n, xa, za, xb, zb, c in RAMPS:
    prism(n, [U], lambda y, d: (xa, y, za + d), lambda y, d: (xb, y, zb + d), c)

# Wheel outline: concave notch arcs joined by rim arcs
CX, CZ, R, NR = 3, 4, 2.5, .34
half = 2 * asin(NR / (2 * R))      # rim angle from notch centre to notch corner
outline = []
for k in range(12):
    t = k * pi / 6
    nx, nz = CX + R * cos(t), CZ + R * sin(t)
    d = pi / 2 + half / 2          # corner direction seen from the notch centre
    outline += arc(nx, nz, NR, t - d, t - d - (2 * pi - 2 * d), 48)
    outline += arc(CX, CZ, R, t + half, t + pi / 6 - half, 12)[1:-1]
holes = [circle(CX + 1.4 * cos(k * pi / 3), CZ + 1.4 * sin(k * pi / 3), .45, 128) for k in range(6)]
along_y("wheel", [outline] + holes + [circle(CX, CZ, .2, 96)], -.35, .35, CREAM)

along_y("axle", [circle(CX, CZ, .18, 96)], -.6, .6, YELLOW)
along_y("guard", [arc(CX, CZ, 3.05, -pi / 2, pi / 2, 144) + arc(CX, CZ, 2.85, pi / 2, -pi / 2, 144)],
        -.5, .5, BLUE)
bm = bmesh.new()
bmesh.ops.create_uvsphere(bm, u_segments=96, v_segments=48, radius=.3)
bmesh.ops.translate(bm, verts=bm.verts, vec=(3, 0, 6.5))
add("marble", bm, RED)

bpy.ops.export_scene.gltf(filepath=OUT, export_format="GLB", export_yup=True,
                          export_texcoords=False, export_animations=False)

# Strip normals from everything but the marble (flat shading, vertices stay shared)
data = open(OUT, "rb").read()
n = struct.unpack_from("<I", data, 12)[0]
g, rest = json.loads(data[20:20 + n]), data[20 + n:]
for m in g["meshes"]:
    if m["name"] != "marble":
        for p in m["primitives"]:
            p["attributes"].pop("NORMAL", None)
j = json.dumps(g, separators=(",", ":")).encode()
j += b" " * (-len(j) % 4)
with open(OUT, "wb") as f:
    f.write(struct.pack("<4sIII4s", b"glTF", 2, 20 + len(j) + len(rest), len(j), b"JSON") + j + rest)

# ---- verify by re-importing ----
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=OUT)
disc = pi * 2.5 ** 2
lens = 2 * (.34 ** 2 * math.acos(.34 / 5)) / 2 + 2.5 ** 2 * math.acos(1 - .34 ** 2 / 12.5) \
    - .5 * math.sqrt(.34 * .34 * (5 - .34) * (5 + .34))
expect = {"base": 8.4, "post_left": .09 * 5.2, "post_right": .09 * 6.65,
          "wheel": .7 * (disc - 12 * lens - 6 * pi * .45 ** 2 - pi * .04),
          "axle": pi * .18 ** 2 * 1.2, "guard": pi / 2 * (3.05 ** 2 - 2.85 ** 2), "marble": 4 / 3 * pi * .027}
for r in RAMPS:
    expect[r[0]] = abs(r[1] - r[3]) * (.45 - .64 * .2)
print("CHECK names", sorted(o.name for o in bpy.data.objects) == sorted(expect), len(bpy.data.objects))
for o in bpy.data.objects:
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bm.transform(o.matrix_world)
    co = [v.co for v in bm.verts]
    bad = sum(not e.is_manifold or not e.is_contiguous for e in bm.edges)
    tiny = sum(f.calc_area() < 1e-9 for f in bm.faces)
    vol = bm.calc_volume(signed=True)
    print("CHECK", o.name, "bad_edges", bad, "tiny", tiny, "vol/expected %.5f" % (vol / expect[o.name]),
          [(round(min(c[i] for c in co), 4), round(max(c[i] for c in co), 4)) for i in range(3)],
          [round(x, 3) for x in o.data.materials[0].node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value])
    bm.free()

sc = bpy.context.scene
sc.render.engine = "BLENDER_WORKBENCH"
sc.display.shading.color_type = "MATERIAL"
sc.display.shading.show_cavity = True
sc.render.resolution_x, sc.render.resolution_y = 1300, 900
cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
sc.collection.objects.link(cam)
sc.camera = cam
cam.data.type = "ORTHO"
cam.data.ortho_scale = 12
for nm, d in (("front", (0, -1, 0)), ("persp", (-.5, -1, .6))):
    d = Vector(d).normalized()
    cam.location = Vector((1, 0, 3.6)) + d * 30
    cam.rotation_euler = d.to_track_quat("Z", "Y").to_euler()
    sc.render.filepath = os.path.join(HERE, "check_%s.png" % nm)
    bpy.ops.render.render(write_still=True)
