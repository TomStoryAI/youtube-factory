# short.py <number> <de|pl> [fps] [scale] : cuts a Short (1080x1920) from the finished film into build/shorts.
# Preview: 30 0.5 (the default). Final: 60 1. Run with .cache/venv/Scripts/python.exe.
import subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

P = 'E:/Programmieren/youtube/channels/pysio/'
FILM = P + 'episodes/001-gdzie-jest-moja-marchewka/film.%s.musik.mp4'
CREAM, RED, GREEN = (241, 231, 200), (200, 52, 38), (40, 92, 62)
WHOLE = {'de': 'Der ganze Film:\nhier auf dem Kanal', 'pl': 'Cały film:\ntutaj na kanale'}

# window: top and height of the picture on the page
# camera: time in the film, then left, top and width of the cut-out (its height follows from the window)
# text: until when it is shown, size, colour, words
# fade: seconds the sound needs to fade out at the end (1.1 if not given)
SHORTS = {
    1: dict(start=39.15, end=64.4, window=(380, 1230),
            camera=[(39.15, 486, 120, 620), (44.3, 490, 110, 650), (46.4, 568, 38, 846), (51.6, 568, 38, 846), (53.6, 488, 70, 790),
                    (58.0, 486, 90, 760), (60.6, 484, 118, 650), (64.4, 484, 122, 630)],
            text=[(57.9, 112, RED, {'de': 'Wo ist meine\nMöhre?!', 'pl': 'Gdzie jest moja\nmarchewka?!'}),
                  (62.3, 112, RED, {'de': 'Pssst! Seht ihr\nsie schon?', 'pl': 'Ciii! Widzicie\nją już?'}),
                  (64.4, 100, GREEN, WHOLE)]),
    2: dict(start=98.55, end=113.95, window=(430, 1000),
            camera=[(98.55, 385, 60, 1000), (102.5, 385, 30, 1050), (105.6, 455, 30, 1050), (110.3, 470, 30, 1050),
                    (112.2, 390, 30, 1050), (113.95, 385, 50, 1010)],
            text=[(108.2, 118, RED, {'de': 'Wer versteckt\nsich da?', 'pl': 'Kto się tam\nchowa?'}),
                  (111.4, 118, RED, {'de': 'Oh nein, keine\nMöhre!', 'pl': 'Ojej, nie ma\nmarchewki!'}),
                  (113.95, 100, GREEN, WHOLE)]),
    3: dict(start=182.35, end=212.64, fade=0.35, window=(400, 1130),
            camera=[(182.35, 470, 110, 830), (194.3, 470, 110, 830), (196.1, 540, 60, 880), (200.2, 560, 60, 880), (201.2, 665, 50, 900),
                    (202.8, 665, 50, 900), (204.0, 610, 60, 880), (205.6, 540, 90, 860), (207.0, 600, 130, 800), (212.64, 770, 320, 560)],
            text=[(193.9, 118, RED, {'de': 'Wo schläft\ndie Möhre?', 'pl': 'Gdzie śpi\nmarchewka?'}),
                  (196.9, 118, RED, {'de': 'Unter dem\nKissen?!', 'pl': 'Pod\npoduszką?'}),
                  (201.5, 130, RED, {'de': 'Da ist sie!', 'pl': 'Tam jest!'}),
                  (206.6, 112, RED, {'de': 'Juhu! Die Nase\nist wieder da!', 'pl': 'Hurra! Nosek\nwrócił!'}),
                  (212.64, 100, GREEN, WHOLE)]),
}


def smooth(a):
    return a * a * (3 - 2 * a)


def camera_at(path, t):
    for a, b in zip(path, path[1:]):
        if t <= b[0]:
            k = smooth(max(0, (t - a[0]) / (b[0] - a[0])))
            return [p + (q - p) * k for p, q in zip(a[1:], b[1:])]
    return path[-1][1:]


def torn_mask(w, h, sc):
    "a torn paper edge like the one in the film"
    g, step = 16 * sc, max(1, int(14 * sc))
    m = Image.new('L', (w, h), 0)
    ImageDraw.Draw(m).rounded_rectangle((g, g, w - g, h - g), 34 * sc, fill=255)
    noise = (np.random.RandomState(7).rand(h // step + 2, w // step + 2) * 255).astype('uint8')
    noise = np.asarray(Image.fromarray(noise).resize((w, h), Image.BICUBIC), 'f4')
    a = np.asarray(m.filter(ImageFilter.GaussianBlur(12 * sc)), 'f4') + (noise - 128) * 0.55
    return Image.fromarray(np.clip((a - 118) * 14, 0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(0.8 * sc))


def words(text, size, colour, w, h, sc):
    "the lines centred, standing on the picture"
    font = ImageFont.truetype(P + 'assets/fonts/grandstander/Grandstander-wght.ttf', int(size * sc))
    font.set_variation_by_axes([800])
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    lines, step = text.split('\n'), size * 1.02 * sc
    for i, line in enumerate(lines):
        d.text(((w - d.textlength(line, font=font)) / 2, h - 22 * sc - step * (len(lines) - i)), line, font=font, fill=colour + (255,))
    return im


def page(mask, place, size, sc):
    "cream paper with the soft brown shade of the torn edge"
    shade = Image.new('L', size, 0)
    shade.paste(mask.point(lambda v: int(v * 0.45)), place)
    im = Image.new('RGB', size, CREAM)
    im.paste((196, 158, 112), (0, 0), shade.filter(ImageFilter.GaussianBlur(9 * sc)))
    return im


def make(number, lang, fps, sc):
    s = SHORTS[number]
    t0, length, film, fade = s['start'], s['end'] - s['start'], FILM % lang, s.get('fade', 1.1)
    out = P + 'build/shorts/short%d.%s%s.mp4' % (number, lang, '.60' if fps == 60 else '')
    w, h = int(1080 * sc), int(1920 * sc)
    wx, wy, ww, wh = [int(v * sc) for v in (20, s['window'][0], 1040, s['window'][1])]
    mask = torn_mask(ww, wh, sc)
    paper = page(mask, (wx, wy), (w, h), sc)
    show, since = [], t0 - 1
    for until, size, colour, text in s['text']:
        show.append((since, until if until < s['end'] else until + 1, words(text[lang], size, colour, w, wy, sc)))
        since = until
    cut = ['-ss', str(t0), '-t', '%.3f' % length, '-i', film]
    raw = ['-f', 'rawvideo', '-pix_fmt', 'rgb24']
    src = subprocess.Popen(['ffmpeg', '-v', 'error'] + cut + ['-an', '-r', str(fps)] + raw + ['-'], stdout=subprocess.PIPE, bufsize=10 ** 8)
    dst = subprocess.Popen(['ffmpeg', '-v', 'error', '-y'] + raw + ['-s', '%dx%d' % (w, h), '-r', str(fps), '-i', '-'] + cut +
                           ['-map', '0:v', '-map', '1:a', '-af', 'afade=t=in:d=0.12,afade=t=out:st=%.2f:d=%s' % (length - fade, fade),
                            '-c:v', 'libx264', '-crf', '17', '-threads', '4', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '256k',
                            '-movflags', '+faststart', '-shortest', out], stdin=subprocess.PIPE)
    frame, i = 1920 * 1080 * 3, 0
    while True:
        data = src.stdout.read(frame)
        if len(data) < frame:
            break
        t = t0 + i / fps
        x, y, cw = camera_at(s['camera'], t)
        picture = Image.frombuffer('RGB', (1920, 1080), data, 'raw', 'RGB', 0, 1)
        im = paper.copy()
        im.paste(picture.resize((ww, wh), Image.BICUBIC, box=(x, y, x + cw, y + cw * wh / ww)), (wx, wy), mask)
        for a, b, text in show:
            if a <= t < b:
                k = smooth(min(1, (t - a) / 0.25, (b - t) / 0.2))
                im.paste(text, (0, 0), text.getchannel('A').point(lambda v: int(v * k)))
        dst.stdin.write(im.tobytes())
        i += 1
    dst.stdin.close()
    if dst.wait() or not i:
        sys.exit('ffmpeg failed')
    print(out, i, 'pictures')


if __name__ == '__main__':
    a = sys.argv[1:]
    make(int(a[0]), a[1], int(a[2]) if len(a) > 2 else 30, float(a[3]) if len(a) > 3 else 0.5)
