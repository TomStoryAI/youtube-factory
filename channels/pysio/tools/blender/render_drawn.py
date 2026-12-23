"""Renders the drawn Pysio in several Blenders at once. Run with ../../.cache/venv/Scripts/python.exe

python render_drawn.py poses [name,name]     key pictures -> keyposes/, plus uebersicht.jpg
python render_drawn.py motion                motion_test.py -> look-test/bewegungstest.mp4
"""
import concurrent.futures as cf
import pathlib
import subprocess
import sys

from PIL import Image

import guard

HERE = pathlib.Path(__file__).resolve().parent
ART = HERE.parents[1] / "episodes/001-gdzie-jest-moja-marchewka/work/art/schlafzimmer-aufstehen"
POSES = ["01_zimmer", "02_schlafen", "03_strecken", "04_backen", "05_nase_weg", "06_wo_ist_sie", "07_hmm_spielzimmer", "08_idee", "09_loslaufen", "10_treppe"]
DRAWINGS = 78           # motion test: 6.5 s at 12 drawings per second
WORKERS = guard.HEAVY.places


def blenders(script, jobs):
    with cf.ThreadPoolExecutor(WORKERS) as ex:
        for r in ex.map(lambda j: guard.blender("-b", "--factory-startup", "--python-exit-code", "1", "-P", HERE / script, "--", ART / "plates", *j), jobs):
            if r.returncode or "Traceback" in r.stdout:
                raise SystemExit(r.stdout[-2500:])


def poses(names):
    out = ART / "keyposes"
    out.mkdir(exist_ok=True)
    blenders("poses.py", [(out, ",".join(names[i::WORKERS])) for i in range(WORKERS) if names[i::WORKERS]])
    sheet = Image.new("RGB", (1920, 540 * 5))
    for i, n in enumerate(POSES):
        sheet.paste(Image.open(out / f"{n}.png").resize((960, 540), Image.LANCZOS), (i % 2 * 960, i // 2 * 540))
    sheet.save(out / "uebersicht.jpg", quality=92)
    print("ok", out / "uebersicht.jpg")


def motion():
    out = ART / "motion-frames"
    out.mkdir(exist_ok=True)
    for f in out.glob("d_*.png"):
        f.unlink()
    cut = [round(i * DRAWINGS / WORKERS) for i in range(WORKERS + 1)]
    blenders("motion_test.py", [(out, a, b - 1) for a, b in zip(cut, cut[1:])])
    clip = ART / "look-test/bewegungstest.mp4"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-framerate", "12", "-i", str(out / "d_%04d.png"), "-r", "24", "-c:v", "libx264", "-crf", "15",
                    "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(clip)], check=True)
    print("ok", clip)


if __name__ == "__main__":
    if sys.argv[1] == "poses":
        poses(sys.argv[2].split(",") if len(sys.argv) > 2 else POSES)
    else:
        motion()
