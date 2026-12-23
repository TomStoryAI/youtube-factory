"""Calm camera moves over the drawn picture, per part: (time, (middle x, middle y, zoom)). 24 pictures per second.

The paper border stays where it is; the camera never leaves the painted picture.
"""
from timing import tr

FULL = (960, 540, 1.0)
CAMERA = {
    "nase": [(0, FULL), (2.6, FULL), (5.0, (900, 420, 1.16)), (8.75, (900, 420, 1.16))],
    "frage": [(0, (900, 420, 1.16)), (.4, (900, 420, 1.16)), (2.0, FULL), (9.3, FULL), (11.0, (900, 440, 1.10)), (15.2, (900, 440, 1.10)), (17.6, FULL)],
    "treppe": [(0, FULL), (.6, FULL), (4.8, (1010, 470, 1.10))],
    "aufwachen": [(-2.4, FULL), (3.8, (800, 590, 1.22)), (6.2, (800, 590, 1.22)), (9.2, FULL)],
}


def window(part, t):
    """Visible part of the picture: left, top, right, bottom."""
    if part == "zimmer":                    # one move with the next part
        part, t = "aufwachen", t - 8.0
    x, y, z = tr(t, CAMERA.get(part, [(0, FULL)]))
    w, h = 960 / z, 540 / z
    x, y = min(1920 - w, max(w, x)), min(1080 - h, max(h, y))
    return max(0.0, x - w), max(0.0, y - h), min(1920.0, x + w), min(1080.0, y + h)
