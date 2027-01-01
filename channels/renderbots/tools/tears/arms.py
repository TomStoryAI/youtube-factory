"""Checks that nobody's arm or hand goes into his own body or legs: the finished skin and clothes are measured, not the bones.

E:/Python/python.exe run.py arms.py <film> <shot,shot,...> [pictures a second, 10]
For every shot: how deep forearm, hand and the lower half of the upper arm are inside trunk or thighs, and when.
A resting hand presses 1 or 2 cm into a trouser leg; more than DEEP is a hand in the body.
"""
import pathlib
import sys

HERE = pathlib.Path(__file__).resolve().parent
sys.path[:0] = [str(HERE), str(HERE.parents[2] / "onebenchonelife/tools/blender")]
import bpy  # noqa: E402
import cast  # noqa: E402
import films  # noqa: E402
import numpy as np  # noqa: E402
import stage  # noqa: E402
import two_shadows  # noqa: E402
from figure import Figure  # noqa: E402
from mathutils.bvhtree import BVHTree  # noqa: E402

films.FILMS["two"] = two_shadows.FILM5
film, which, *more = sys.argv[sys.argv.index("--") + 1:]
FPS = float(more[0]) if more else 10
DEEP = .020


def kind(bone):
    """Which part of him a bone moves."""
    side = bone[-1]
    if bone.startswith(("lowerarm", "wrist", "metacarpal", "finger")):
        return ("hand " if not bone.startswith("lowerarm") else "forearm ") + side
    if bone.startswith(("upperarm01", "shoulder", "clavicle")):
        return "shoulder"
    if bone.startswith("upperarm02"):
        return "upper arm " + side
    if bone.startswith(("spine", "root", "pelvis", "breast")):
        return "trunk"
    if bone.startswith("upperleg"):
        return "leg"
    return ""


class Skin:
    """The whole body under the clothes: a closed surface, so inside and outside are certain."""

    def __init__(self, fig):
        ob = self.ob = fig.body
        bones = {g.index: kind(g.name) for g in ob.vertex_groups if g.name in fig.rig.data.bones}
        self.part = [max(((g.weight, bones[g.group]) for g in v.groups if g.group in bones), default=(0, ""))[1] for v in ob.data.vertices]
        arm = [" " in q or q == "shoulder" for q in self.part]
        self.limbs = [i for i in range(0, len(arm), 2) if " " in self.part[i]]
        ob.data.calc_loop_triangles()
        self.tri = np.array([tuple(x.vertices) for x in ob.data.loop_triangles if not any(arm[q] for q in x.vertices)])
        for m in ob.modifiers:          # only the armature counts here: same points as in the data, and fast
            m.show_viewport = m.type == "ARMATURE"

    def deep(self, deps):
        """Every point of the arms that is inside: part, centimetres, next to what."""
        e = self.ob.evaluated_get(deps)
        me = e.to_mesh()
        co = np.empty(len(me.vertices) * 3, "f4")
        me.vertices.foreach_get("co", co)
        e.to_mesh_clear()
        m = np.array(e.matrix_world)
        co = co.reshape(-1, 3) @ m[:3, :3].T + m[:3, 3]
        if len(co) != len(self.part):
            raise SystemExit(f"{len(co)} points instead of {len(self.part)}")
        tree = BVHTree.FromPolygons(co.tolist(), self.tri.tolist())
        for i in self.limbs:
            at, normal, face, far = tree.find_nearest(co[i].tolist(), .3)
            if at is None or far < .004 or (stage.V(co[i].tolist()) - at).dot(normal) > 0:
                continue
            x, y, z = (co[self.tri[:, k]] - co[i] for k in range(3))          # how often the surface goes round the point
            lx, ly, lz = (np.linalg.norm(q, axis=1) for q in (x, y, z))
            up = np.einsum("ij,ij->i", x, np.cross(y, z))
            down = lx * ly * lz + np.einsum("ij,ij->i", x, y) * lz + np.einsum("ij,ij->i", y, z) * lx + np.einsum("ij,ij->i", z, x) * ly
            if abs(np.arctan2(up, down).sum() / (2 * np.pi)) > .5:
                yield self.part[i], far, self.part[self.tri[face][0]] or "body"


bad = 0
for ident in which.split(","):
    s = next(x for x in films.FILMS[film] if x["id"] == ident)
    cast.fresh()
    st = stage.build(s["mood"])
    who = [Figure(n) for n in s.get("who", [])]
    w = s["build"](st)
    skins = [Skin(b) for b in who]
    worst = {}
    n = round(s["seconds"] * FPS)
    for i in range(n + 1):
        t = min(i / FPS, s["seconds"])
        s["act"](st, who, w, t)
        bpy.context.view_layer.update()
        deps = bpy.context.evaluated_depsgraph_get()
        for j, skin in enumerate(skins):
            for name, far, goal in skin.deep(deps):
                if far > worst.get((j, name, goal), (0, 0))[0]:
                    worst[(j, name, goal)] = (far, t)
    out = [f"  {'BAD' if far > DEEP else 'ok '} man{j} {name}: {far * 100:4.1f} cm inside his {goal} at {t:.2f} s" for (j, name, goal), (far, t) in sorted(worst.items())]
    bad += sum(far > DEEP for far, _ in worst.values())
    print(f"TIMING {ident}: {n + 1} pictures")
    print("\n".join("TIMING" + q for q in out), flush=True)
print(f"TIMING total: {bad} times an arm is in a body")
