"""Soft "z z z" that rises while he snores (normal Python). compose.py lays it over the room, under the camera: it stays beside his head.

A scene asks for it with a comment, in room points and seconds of the scene:      # zzz: 870 455 at 1.8 4.6 7.4
Every snore lets three of them go, one after the other, small beside his head and bigger on the way up; they sway, rise and melt away.
"""
import functools
import math

from timing import ease

LETTERS = 3
GAP, LIFE = .64, 2.4                        # seconds between two of them; how long one is there
WAY = (190, -145)                           # how far one drifts, in room points
SMALL, BIG = 34, 78                         # height in room points, at first and at last
STRONG = .86                                # they never cover the picture completely
CREAM, INK = (255, 249, 232), (74, 52, 40)
END = GAP * (LETTERS - 1) + LIFE


@functools.lru_cache(8)
def letter(i, px):
    """One hand-drawn z, cream with an ink line around it like everything in the film."""
    from PIL import Image, ImageDraw
    big = 8
    n = px * big
    im = Image.new("RGBA", (2 * n, 2 * n), (*INK, 0))
    bow = (.03, -.02, .04)[i % 3]
    pts = [(-.36, -.40), (0, -.43 + bow), (.36, -.40), (.02, .02 + bow), (-.38, .40), (0, .42 - bow), (.40, .37)]
    # corners stay corners, the strokes between them are a little bent
    line = []
    for a, b, c in ((0, 1, 2), (2, 3, 4), (4, 5, 6)):
        for k in range(25):
            u = k / 24
            line.append(tuple(n + n * ((1 - u) ** 2 * pts[a][q] + 2 * u * (1 - u) * (2 * pts[b][q] - .5 * (pts[a][q] + pts[c][q])) + u * u * pts[c][q]) for q in (0, 1)))
    for color, r in ((INK, .145), (CREAM, .095)):
        layer = Image.new("L", im.size, 0)
        d = ImageDraw.Draw(layer)
        d.line(line, fill=255, width=round(2 * r * n), joint="curve")
        for x, y in line:
            d.ellipse((x - r * n, y - r * n, x + r * n, y + r * n), fill=255)
        im.paste((*color, 255), (0, 0), layer)
    return im.resize((2 * px, 2 * px), Image.LANCZOS)


def alive(t, starts):
    return any(a <= t < a + END for a in starts)


def over(im, t, spot, starts):
    """Lays all letters of second t over the picture of the room (1920 points wide, whatever its size)."""
    from PIL import Image
    k = im.width / 1920
    out = None
    for a in starts:
        for i in range(LETTERS):
            u = (t - a - i * GAP) / LIFE
            if not 0 < u < 1:
                continue
            seen = STRONG * ease(u / .22) * (1 - ease((u - .55) / .45))
            grow = (SMALL + (BIG - SMALL) * u) * k
            go = u + .10 * math.sin(math.pi * u)
            x = (spot[0] + WAY[0] * go + 11 * math.sin(4.6 * u + 1.3 * i)) * k
            y = (spot[1] + WAY[1] * go) * k
            turn = -.16 + .13 * math.sin(4.2 * u + i)
            px = round(BIG * k)
            pic = letter(i, px)
            # turned, scaled and moved by parts of a pixel, otherwise it would tremble
            s, c, w = math.sin(turn) * px / grow, math.cos(turn) * px / grow, round(1.5 * px)
            x0, y0 = math.floor(x) - w, math.floor(y) - w
            dx, dy = x - x0, y - y0
            q = pic.transform((2 * w + 1, 2 * w + 1), Image.AFFINE, (c, s, px - c * dx - s * dy, -s, c, px + s * dx - c * dy), Image.BICUBIC)
            q.putalpha(q.getchannel("A").point([round(v * seen) for v in range(256)]))
            if out is None:
                out = im.convert("RGBA")
            out.alpha_composite(q, (x0, y0))
    return out.convert("RGB") if out else im
