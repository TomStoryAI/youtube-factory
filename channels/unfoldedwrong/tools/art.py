"""Channel picture and banner of the three film channels, put together from their own finished pictures.

python art.py unfoldedwrong|papermishap|claythieves
Needs: build/public/clips/001; for papermishap a large still (render.py papermishap 001 stills 3.0 --width 3000),
for claythieves the pictures of claythieves/tools/blender/art.py in build/art.
"""
import pathlib
import sys

from PIL import Image, ImageDraw, ImageFilter, ImageFont

CHANNELS = pathlib.Path(__file__).resolve().parents[2]
slug = sys.argv[1]
root = CHANNELS / slug
clips = root / "build/public/clips/001"
frame = lambda n: Image.open(clips / f"f_{n:04d}.jpg").convert("RGB")          # noqa: E731
LOOK = dict(
    unfoldedwrong=("Unfolded Wrong", "It's not what it looks like.", "#3f8580", "#fff6e2", "#f8cf6b"),
    papermishap=("Paper Mishap", "Pick A, B or C. He picks wrong first.", "#8a6bb0", "#fff6e2", "#ffd45c"),
    claythieves=("Clay Thieves", "Tiny crimes. Instant payback.", "#f2b84b", "#3b2a22", "#a33a2c"),
)
name, line, back, ink, second = LOOK[slug]


def card(banner, picture, x, y, height, turn):
    """A picture like a paper card with a white edge and a soft shadow; x, y is its middle."""
    p = picture.resize((round(height * picture.width / picture.height), height), Image.LANCZOS)
    c = Image.new("RGBA", (p.width + 24, p.height + 24), "#fffaf0")
    c.paste(p, (12, 12))
    c = c.rotate(turn, Image.BICUBIC, expand=True)
    shade = Image.new("RGBA", banner.size, (0, 0, 0, 0))
    at = (round(x - c.width / 2), round(y - c.height / 2))
    shade.paste((20, 20, 40, 120), (at[0] + 10, at[1] + 16), c.split()[3])
    banner.alpha_composite(shade.filter(ImageFilter.GaussianBlur(12)))
    banner.alpha_composite(c, (max(0, at[0]), max(0, at[1])), (max(0, -at[0]), max(0, -at[1])))


if slug == "claythieves":
    avatar = Image.open(root / "build/art/avatar.png").convert("RGB").crop((160, 250, 920, 1010))
    banner = Image.open(root / "build/art/banner-back.png").convert("RGBA")
else:
    banner = Image.new("RGBA", (2048, 1152), back)
    if slug == "unfoldedwrong":
        avatar = frame(0).crop((60, 330, 1080, 1350))
        for n, x, y, turn in ((0, 215, 560, 7), (165, 1840, 590, -6)):
            card(banner, frame(n).crop((0, 0, 1080, 1900)), x, y, 760, turn)
    else:
        big = Image.open(next((root / "build/film/001/stills").glob("s_*.jpg"))).convert("RGB")
        k = big.width / 1080
        avatar = big.crop(tuple(round(v * k) for v in (270, 1150, 810, 1690)))
        for n, x, y, turn in ((60, 215, 560, 7), (300, 1840, 590, -6)):
            card(banner, frame(n), x, y, 760, turn)
avatar.resize((1080, 1080), Image.LANCZOS).save(root / "assets/avatar.png")

# The words stay inside the 1235 x 338 area that every device shows.
d = ImageDraw.Draw(banner)
room, middle = (860, 1024) if slug != "claythieves" else (680, 988)
for text, size, y, colour in ((name, 150, 545, ink), (line, 60, 665, second)):
    font = ImageFont.truetype("C:/Windows/Fonts/seguibl.ttf", size)
    while font.getsize(text)[0] > room:
        size -= 2
        font = ImageFont.truetype("C:/Windows/Fonts/seguibl.ttf", size)
    w, h = font.getsize(text)
    d.text((middle - w / 2, y - h / 2), text, font=font, fill=colour)
banner.convert("RGB").save(root / "assets/banner.png")
sheet = Image.new("RGB", (1500, 540))
sheet.paste(avatar.resize((540, 540)), (0, 0))
sheet.paste(banner.convert("RGB").resize((960, 540)), (540, 0))
(root / "build/art").mkdir(parents=True, exist_ok=True)
sheet.save(root / "build/art/check.jpg")
