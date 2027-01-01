"""Starts Blender for these films, always through the overload guard: python run.py <script.py> [arguments ...]"""
import os
import pathlib
import subprocess
import sys

HERE = pathlib.Path(__file__).resolve().parent
GUARD = HERE.parents[2] / "pysio/tools/blender/guard.py"
RESOURCES = "E:/Programmieren/tools/onebench/bres"          # the people of One Bench One Life need their add-on folder


def start(script, *arguments):
    done = subprocess.run([sys.executable, str(GUARD), "blender", "-b", "--factory-startup", "--python-exit-code", "3", "--python", str(HERE / script), "--", *map(str, arguments)],
                          env=dict(os.environ, BLENDER_USER_RESOURCES=RESOURCES), stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
    text = done.stdout.decode("utf8", "replace")
    lines = [x for x in text.splitlines() if x.strip() and not x.startswith(("Fra:", "Blender 4", "Saved:", " Time:", "INFO"))]
    return done.returncode, "\n".join(lines[-45:])


if __name__ == "__main__":
    code, text = start(sys.argv[1], *sys.argv[2:])
    print(text)
    raise SystemExit(code)
