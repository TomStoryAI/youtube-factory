"""The camera that glides through the playroom: one path of numbered pictures, no cuts between similar views.

Stops on the path: wide - medium - low - under; a side path leads from medium to think, another one from under straight back to medium.
CAMS[i] = (place, rotation rows, lens), as in props_playroom.CAMS. Pictures: sets/spielzimmer/glide/NNN_room.png (plate_playroom.py).
"""
import numpy as np

from parts import RATE
from timing import ease, mix

LOOKS = {  # position, look at, lens (the same numbers as set_playroom.VIEWS)
    "wide": ((.25, -5.55, 1.75), (.25, 1.0, 1.24), 30),
    "medium": ((-.10, -4.20, 1.50), (-.05, .6, .84), 32),
    "low": ((-.30, -3.45, .85), (-.22, .5, .66), 32),
    "under": ((-.42, -2.45, .60), (-.36, .5, .54), 32),
    "think": ((-.10, -4.05, 1.30), (.02, .6, .92), 32),
}
WAYS = [("wide", "medium", 3.0), ("medium", "low", 2.0), ("low", "under", 1.5), ("medium", "think", 1.0), ("under", "medium", 1.75)]          # seconds


def cam(p, at, lens):
    p, at = np.array(p, float), np.array(at, float)
    z = (p - at) / np.linalg.norm(p - at)
    x = np.cross((0, 0, 1), z)
    x /= np.linalg.norm(x)
    return p, np.array([x, np.cross(z, x), z]), lens


VIEWS, STOP, RUN = [LOOKS["wide"]], {"wide": 0}, {}          # picture number of every stop; the pictures of every way
for a, b, seconds in WAYS:
    n = round(seconds * RATE)
    first = len(VIEWS)
    last = n if b not in STOP else n - 1        # a way back to a stop we have ends with the picture of that stop
    VIEWS += [mix(LOOKS[a], LOOKS[b], ease(i / n)) for i in range(1, last + 1)]
    STOP.setdefault(b, len(VIEWS) - 1)
    RUN[a, b] = [STOP[a]] + list(range(first, first + last)) + ([STOP[b]] if last < n else [])
RUN.update({(b, a): r[::-1] for (a, b), r in list(RUN.items()) if (b, a) not in RUN})
CAMS = [cam(*v) for v in VIEWS]


def along(a, b, k):
    """Picture number on the way from stop a to stop b, k from 0 to 1 (soft start and end are in the pictures already)."""
    r = RUN[a, b]
    return r[round(min(1.0, max(0.0, k)) * (len(r) - 1))]
