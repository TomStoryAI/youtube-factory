"""Checks the movement of a film without rendering it: every picture at 60 a second is posed, and paws, hands, heads and toy are followed.

E:/Python/python.exe run.py motion.py <film> <shot,shot,...>
Reports for every shot and point: the fastest moment, the hardest jerk, paws that slide or sink into the bench, and a hand that misses the head.
A living arm or paw changes its speed by up to about 60 m/s2; more than that looks like a jump in the film.
"""
import pathlib
import sys

HERE = pathlib.Path(__file__).resolve().parent
sys.path[:0] = [str(HERE), str(HERE.parents[2] / "onebenchonelife/tools/blender")]
import cast  # noqa: E402
import cat as C  # noqa: E402
import films  # noqa: E402
import numpy as np  # noqa: E402
import stage  # noqa: E402
import two_shadows  # noqa: E402
from figure import Figure  # noqa: E402

films.FILMS["two"] = two_shadows.FILM5
film, which = sys.argv[sys.argv.index("--") + 1:][:2]
FPS, HARD, FAST = 60, 60, 4.0
SOLE = .050          # the middle of a paw above the ground, in units of the cat
bad = 0
for ident in which.split(","):
    s = next(x for x in films.FILMS[film] if x["id"] == ident)
    cast.fresh()
    st = stage.build(s["mood"])
    who = [Figure(n) for n in s.get("who", [])]
    w = s["build"](st)
    n = round(s["seconds"] * FPS)
    track, lids, gaps, worst, fist, cap = {}, {}, {}, {}, [], []
    cats = {k: w[k] for k in ("cat", "kitten") if w.get(k)}
    for i in range(n):
        s["act"](st, who, w, i / FPS)
        here = {}
        for k, c in cats.items():
            here[k + " head"] = c.head.matrix_world.translation.copy()
            here[k + " nose"] = c.mouth(0, 0).copy()
            here[k + " body"] = c.middle.matrix_world.translation.copy()
            here[k + " tail"] = c.tail[-1].matrix_world.translation.copy()
            for q, o in c.paw.items():
                here[f"{k} paw {q}"] = o.matrix_world.translation.copy()
            lids.setdefault(k, []).append(c.lids[0].rotation_euler.x)
        for k, c in cats.items():          # a foreleg that goes through her own face
            back = c.head.matrix_world.inverted()
            for leg in "lr":
                for q in (-.5, -.35, -.2, -.05, .1):
                    x = np.array(back @ (c.front[leg].matrix_world @ stage.V((0, 0, q)))) / (.3096, .2592, .2592)
                    r = float(np.linalg.norm(x))
                    skin = float(np.linalg.norm(C.skull((x / r)[None])[0] / (.3096, .2592, .2592)))
                    deep = ((skin - r) * .27 + .045) * c.size * 1000
                    if c.paw["f" + leg].matrix_world.translation.z > stage.SEAT + .12 * c.size and deep > worst.get((k, leg), (0, 0))[0]:
                        worst[(k, leg)] = (deep, i / FPS)
        for j, b in enumerate(who):
            here[f"man{j} head"] = b.J["head"].copy()
            for side in "LR":
                here[f"man{j} hand {side}"] = b.palm_at(side)[0].copy()
            gaps.setdefault(j, []).append(min((b.palm_at(side)[0] - c.crown()).length for side in "LR" for c in cats.values()))
        if "toy" in w:
            here["feather"] = w["toy"].feather.matrix_world.translation.copy()
            if ident == "play" and i % 3 == 0:          # the rod must not go through the peak of his cap
                m = np.array(w["toy"].stick.matrix_world)
                a, b = m[:3, 3] - m[:3, 2] / 2, m[:3, 3] + m[:3, 2] / 2
                for o in w["cap"].parts:
                    q = np.array(o.matrix_world)
                    x = np.array([tuple(v.co) for v in o.data.vertices]) @ q[:3, :3].T + q[:3, 3]
                    k = np.clip((x - a) @ (b - a) / ((b - a) @ (b - a)), 0, 1)[:, None]
                    cap.append((float(np.linalg.norm(x - a - k * (b - a), axis=1).min()), i / FPS))
            for side in "LR" if ident == "play" else "":          # the feather must not swing through his fist
                m = w["toy"].feather.matrix_world
                fist.append((min((m @ stage.V((0, 0, -z)) - who[0].palm_at(side)[0]).length for z in (0, .03, .06, .09)), i / FPS))
        for k, v in here.items():
            track.setdefault(k, []).append(tuple(v))
    out = []
    for k, v in track.items():
        x = np.array(v)
        speed = np.linalg.norm(np.diff(x, axis=0), axis=1) * FPS
        jerk = np.linalg.norm(x[2:] - 2 * x[1:-1] + x[:-2], axis=1) * FPS ** 2
        a, b = int(speed.argmax()), int(jerk.argmax()) + 1
        wrong = speed[a] > FAST or jerk[b - 1] > HARD
        if wrong:
            out.append(f"  {'BAD ' if wrong else 'ok  '}{k:14s} fastest {speed[a]:5.2f} m/s at {a / FPS:4.2f} s   hardest {jerk[b - 1]:6.1f} m/s2 at {b / FPS:4.2f} s")
            bad += wrong
        if " paw " in k:          # a paw that stands must stand still and on the wood
            c = cats[k.split()[0]]
            ground = stage.SEAT + SOLE * c.size
            low = x[:, 2].min() - ground
            stands = np.abs(x[:, 2] - ground) < .004
            still = stands[1:] & stands[:-1]
            slide = np.linalg.norm(np.diff(x[:, :2], axis=0), axis=1)[still]
            if low < -.006:
                out.append(f"  BAD {k}: {-low * 1000:.0f} mm inside the bench at {int(x[:, 2].argmin()) / FPS:.2f} s")
                bad += 1
            if slide.size and slide.max() * FPS > .12 and not s.get("turns"):
                out.append(f"  BAD {k}: slides {slide.sum() * 1000:.0f} mm while it stands, at most {slide.max() * FPS:.2f} m/s")
                bad += 1
    if cap:
        near, when = min(cap)
        out.append(f"  {'BAD' if near < .012 else 'ok '} rod and his cap: {near * 1000:.0f} mm apart at {when:.2f} s")
        bad += near < .012
    if fist:
        near, when = min(fist)
        out.append(f"  {'BAD' if near < .065 else 'ok '} feather and his fist: {near * 1000:.0f} mm apart at {when:.2f} s")
        bad += near < .065
    for (k, leg), (deep, when) in worst.items():
        out.append(f"  BAD {k}: foreleg {leg} {deep:.0f} mm inside her own head at {when:.2f} s")
        bad += 1
    for j, g in gaps.items():
        if min(g) < .09:
            out.append(f"  --  man{j}: palm nearest to the head of a cat {min(g) * 1000:.0f} mm, at the end {g[-1] * 1000:.0f} mm")
    print(f"TIMING {ident}: {n} pictures, {len(track)} points")
    print("\n".join("TIMING" + q for q in out), flush=True)
print(f"TIMING total: {bad} things look wrong")
