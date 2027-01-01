"""The title at the beginning of a film (normal Python): all of it fades in at once, stays, and fades out. Nothing hops (user, 2026-12-31).
The same picture comes back for the last two seconds of the film.

The pieces come from tools/title/title.cjs. compose.py lays the title over the picture, under the paper border.
"""
import json
import pathlib

from timing import ease

IN, OUT = (.35, 1.45), (3.70, 4.70)         # it comes, it goes
END = OUT[1]


AGAIN = .6                                  # at the end of a film it comes back within so many seconds and stays


def seen(t, begin=None):
    """How much of the title one sees at second t, 0 to 1. begin: it comes back there and stays (the end of the film)."""
    if begin is not None:
        return ease((t - begin) / AGAIN)
    return ease((t - IN[0]) / (IN[1] - IN[0])) * (1 - ease((t - OUT[0]) / (OUT[1] - OUT[0])))


class Title:
    def __init__(self, folder, size, begin=None):
        from PIL import Image

        self.begin = begin
        folder = pathlib.Path(folder)
        n = len(json.loads((folder / "title.json").read_text(encoding="utf8"))["pieces"])
        whole = Image.new("RGBA", Image.open(folder / "00-paper.png").size)
        for layer in ("paper", "thing"):        # first all the paper edges, then what lies on them
            for i in range(n):
                whole.alpha_composite(Image.open(folder / f"{i:02d}-{layer}.png").convert("RGBA"))
        self.pic = whole.resize(size, Image.LANCZOS)

    def there(self, t):
        return t < END if self.begin is None else t > self.begin

    def over(self, im, t):
        """Lays the title of second t over the picture."""
        k = seen(t, self.begin)
        if k <= 0:
            return im
        im = im.convert("RGBA")
        pic = self.pic.copy()
        pic.putalpha(pic.getchannel("A").point([round(v * k) for v in range(256)]))
        im.alpha_composite(pic)
        return im.convert("RGB")
