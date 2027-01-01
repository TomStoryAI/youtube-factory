"""Look test: Pysio as a flat ink-and-watercolour drawing on a painted still of the room.

blender -b --factory-startup -P drawn_pysio.py -- PLATE.png OUT.png [x y scale] [zoom cx cy]
Coordinates follow the approved portrait (01-portrait-b), measured on an 820 x 1080 crop.
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import numpy as np

import inkdraw as d
from inkdraw import BLUEINK, INK, Page, blob, ellipse, patch, smooth, wash
from paintkit import lin


def H(*pts):
    """Head details were measured on a three times larger crop."""
    return [(100 + x / 3, y / 3) for x, y in pts]


def mats():
    M = {}
    snow = [(74, "#DCE6EE", .85), (40, "#BCD0E3", .80), (15, "#9CB8D3", .75)]
    M["snow"] = wash("snow", "#FBF7EC", snow, .025, "#FFFDF7")
    M["limb"] = wash("limb", "#FBF7EC", [(34, "#D5E1EC", .85), (15, "#AFC7DD", .8)], .025)
    M["hat"] = wash("hat", "#5B9450", [(150, "#437F45", .75), (85, "#2F6839", .8), (30, "#1F4D2E", .75)], .10, "#7DB163")
    M["brim"] = wash("brim", "#639C54", [(62, "#468548", .75), (30, "#316B3A", .8), (11, "#1F4D2E", .7)], .10, "#86B868")
    M["pom"] = wash("pom", "#6BA35A", [(120, "#437F45", .8), (60, "#2A5F37", .8)], .14, "#93C077")
    M["red"] = wash("red", "#D2402C", [(46, "#B52F25", .8), (20, "#8F221E", .8)], .07, "#E25A40")
    M["cuff"] = wash("cuff", "#D2402C", [(17, "#B52F25", .8), (8, "#8F221E", .8)], .07, "#E25A40")
    M["scarf"] = wash("scarf", "#CF3D2B", [(26, "#AE2C23", .8), (10, "#84201C", .75)], .07, "#DD5038")
    M["coal"] = wash("coal", "#2B2520", [(9, "#120E0C", .8)], .1, "#4A413A")
    M["black"] = wash("black", "#16110E", [], .02)
    M["white"] = wash("white", "#FFFEFA", [], .0)
    M["eyeblue"] = wash("eyeblue", "#C2D6E8", [], .03)
    M["cheek"] = blob("cheek", "#EE8379", .80, .62)
    M["ground"] = blob("ground", "#4A2E1E", .62, .5)
    M["halo"] = blob("halo", "#9CB8D3", .8, .3)
    return M


def knit(P, a, b, n, size, w=2.0):
    """A cable: small slanted strokes in pairs down a line."""
    c = smooth([a, ((a[0] + b[0]) / 2 + P.rng.uniform(-3, 3), (a[1] + b[1]) / 2), b], step=1)
    for i in range(n):
        p = c[int((i + .5) / n * (len(c) - 1))]
        q = c[min(len(c) - 1, int((i + 1.4) / n * (len(c) - 1)))]
        t = (q - p) / (np.linalg.norm(q - p) + 1e-6)
        s = np.array([-t[1], t[0]])
        k = size * P.rng.uniform(.8, 1.15)
        P.stroke([p - s * k - t * k * .7, p - s * k * .35, p + t * k * .5], w, ends=(.5, .1), rough=.2)
        P.stroke([p + s * k - t * k * .7, p + s * k * .35, p + t * k * .5], w * .85, ends=(.5, .1), rough=.2)


def fringe(P, M, a, b, n, length, lean):
    for i in range(n):
        t = (i + .5) / n
        x, y = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t
        ln, ex = length * P.rng.uniform(.82, 1.12), lean + P.rng.uniform(-5, 5) + (t - .5) * 10
        w = math.dist(a, b) / n * .52
        P.fill(smooth([(x - w, y - 3), (x + w, y - 3), (x + ex + w * .5, y + ln), (x + ex - w * .1, y + ln + 4), (x + ex - w * .7, y + ln - 2)], True, 2), M["scarf"], grid=5)
        P.stroke([(x - w, y - 1), (x + ex * .4 - w, y + ln * .5), (x + ex - w * .4, y + ln + 3)], 2.8, ends=(.7, .2))
        P.stroke([(x + w, y), (x + ex * .4 + w, y + ln * .5), (x + ex + w * .2, y + ln + 2)], 2.2, ends=(.6, .2))


def plaid(P, a0, a1, b0, b1, rows, cols):
    """Woven stripes between two long edges a and b (start and end point each)."""
    A0, A1, B0, B1 = [np.array(p, float) for p in (a0, a1, b0, b1)]
    for r in rows:
        p, q = A0 + (A1 - A0) * r, B0 + (B1 - B0) * r
        for s0, s1 in ((.06, .40), (.46, .93)):
            m = (p + q) / 2 + np.array([0, 3])
            pt = [p + (q - p) * s0, p + (q - p) * ((s0 + s1) / 2) + (m - (p + q) / 2) * .8, p + (q - p) * s1]
            P.stroke(pt, 7.5, "#EE9A6A", (.7, .5), rough=.22, alpha=.80)
            P.stroke([x + np.array([1, 11]) for x in pt], 2.6, "#EE9A6A", (.4, .3), rough=.3, alpha=.7)
    for c in cols:
        p, q = A0 + (B0 - A0) * c, A1 + (B1 - A1) * c
        P.stroke([p, (p + q) / 2 + np.array([1.5, 0]), q], 2.0, "#6A1815", (.3, .2), rough=.3, alpha=.8)


def mitten(P, M, body, cuff, folds, ribs):
    b = smooth(body, True)
    P.fill(b, M["red"])
    P.stroke(body, 7.0, closed=True, heavy=.25)
    for f in folds:
        P.stroke(f, 2.4, ends=(.5, .05), rough=.2)
    c = smooth(cuff, True)
    P.fill(c, M["cuff"])
    P.stroke(cuff, 6.0, closed=True, heavy=.2)
    for a, e in ribs:
        P.stroke([a, ((a[0] + e[0]) / 2 + 1.5, (a[1] + e[1]) / 2), e], 2.4, ends=(.6, .15), rough=.2)


def pysio(P, M):
    ln = dict(color=BLUEINK, heavy=.30)
    patch(P, 455, 1000, 385, 50, M["ground"])
    patch(P, 430, 1004, 300, 26, M["ground"])
    # --- feet and lower ball
    for foot in ([(163, 985), (165, 960), (180, 938), (218, 929), (272, 936), (311, 956), (327, 981), (318, 1001), (280, 1010), (222, 1012), (181, 1005)],
                 [(486, 968), (530, 938), (578, 909), (613, 908), (636, 930), (639, 958), (616, 980), (562, 986), (512, 980)]):
        P.fill(smooth(foot, True), M["limb"])
        P.stroke(foot, 7.0, closed=True, **ln)
    low = [(190, 688), (160, 728), (142, 778), (138, 832), (149, 884), (178, 931), (232, 962), (300, 981), (370, 988), (440, 984), (508, 966), (560, 934),
           (596, 890), (616, 832), (613, 780), (594, 733), (556, 690), (460, 660), (300, 655)]
    P.fill(smooth(low, True), M["snow"], (-.75, .66))
    P.stroke(low[:17], 7.6, ends=(.3, .35), **ln)
    for s in ([(196, 872), (206, 905), (226, 930)], [(207, 866), (216, 892), (231, 913)], [(585, 800), (590, 832), (582, 862)]):
        P.stroke(s, 2.4, BLUEINK, (.2, .1), rough=.25)
    # left foot overlaps the ball
    f = [(176, 1000), (164, 985), (165, 960), (180, 938), (218, 929), (272, 936), (311, 956), (327, 981), (318, 1000), (270, 1010), (215, 1011)]
    P.fill(smooth(f, True), M["limb"])
    P.stroke(f, 7.0, closed=True, **ln)
    # --- raised arm (behind the chest)
    arm = [(520, 515), (578, 497), (612, 468), (645, 484), (676, 500), (664, 533), (638, 566), (604, 590), (566, 604), (530, 580)]
    P.fill(smooth(arm, True), M["limb"], (.1, 1))
    P.stroke([(545, 503), (580, 496), (614, 470)], 6.5, ends=(.3, .5), **ln)
    P.stroke([(674, 500), (663, 534), (638, 566), (604, 590), (572, 601)], 7.0, ends=(.5, .3), **ln)
    # --- chest
    mid = [(205, 515), (192, 575), (185, 640), (196, 692), (240, 722), (310, 736), (390, 739), (460, 731), (522, 712), (557, 684), (573, 640), (576, 590),
           (566, 550), (540, 518), (450, 490), (300, 490)]
    P.fill(smooth(mid, True), M["snow"], (-.70, .71))
    P.stroke([(186, 652), (197, 692), (242, 724), (282, 732)], 6.4, ends=(.4, .05), **ln)
    P.stroke([(538, 545), (566, 552), (576, 592), (573, 640), (556, 685), (523, 711), (500, 718)], 6.8, ends=(.1, .05), **ln)
    P.stroke([(330, 737), (390, 741), (452, 733)], 3.0, "#8FAECB", (.1, .1), rough=.2)
    # --- hanging arm
    arm = [(252, 535), (214, 525), (170, 545), (127, 584), (96, 630), (80, 676), (112, 690), (158, 694), (184, 662), (212, 642), (250, 620)]
    P.fill(smooth(arm, True), M["limb"], (.2, 1))
    P.stroke([(222, 526), (172, 544), (127, 584), (96, 630), (79, 676)], 7.2, ends=(.25, .5), **ln)
    P.stroke([(157, 694), (184, 662), (208, 643), (232, 633)], 6.2, ends=(.5, .08), **ln)
    for s in ([(188, 655), (204, 672), (212, 690)], [(197, 648), (212, 664), (220, 680)], [(206, 644), (222, 656), (229, 668)]):
        P.stroke(s, 2.3, BLUEINK, (.3, .1), rough=.25)
    mitten(P, M, [(60, 702), (45, 740), (39, 780), (54, 814), (84, 828), (113, 819), (126, 795), (121, 768), (130, 764), (146, 787), (162, 786), (165, 768), (155, 742), (154, 716), (110, 703)],
           [(64, 676), (108, 668), (156, 680), (163, 694), (154, 722), (108, 706), (59, 706), (57, 690)],
           [[(121, 770), (117, 752), (122, 740)], [(62, 790), (72, 806), (88, 814)], [(56, 775), (62, 790), (70, 798)]],
           [((78 + 15 * i, 680 + i * 1.6), (72 + 15.4 * i, 700 + i * 2.4)) for i in range(6)])
    mitten(P, M, [(618, 440), (640, 421), (632, 405), (611, 391), (608, 372), (620, 364), (638, 374), (651, 392), (662, 360), (690, 336), (719, 339), (738, 368), (739, 410), (721, 450), (692, 474), (650, 462)],
           [(612, 440), (605, 460), (609, 476), (648, 494), (686, 503), (695, 486), (692, 471), (652, 461)],
           [[(651, 392), (653, 412), (647, 424)], [(664, 402), (676, 392), (690, 396)], [(716, 430), (724, 412), (725, 392)]],
           [((620 + 12.5 * i, 450 + i * 5), (616 + 12.8 * i, 472 + i * 5)) for i in range(6)])
    # --- buttons
    for x, y in ((446, 600), (456, 675), (463, 777), (466, 860)):
        patch(P, x - 5, y + 7, 27, 25, M["halo"])
        e = ellipse(x, y, 20, 19.5, .2, 18)
        e += np.array([[P.rng.uniform(-1.1, 1.1), P.rng.uniform(-1.1, 1.1)] for _ in e])
        P.fill(smooth(e, True), M["coal"], (-.4, .9), 4)
        P.stroke(e, 3.4, closed=True)
        P.stroke([(x + 3, y - 10), (x + 9, y - 8), (x + 12, y - 2)], 4.0, "#8F857A", (.2, .1), rough=.25)
        P.stroke([(x - 9, y + 3), (x - 4, y + 9), (x + 3, y + 10)], 2.0, "#6A6058", (.2, .1), rough=.3)
    # --- head
    head = [(530, 255), (548, 298), (554, 335), (550, 368), (537, 406), (514, 438), (478, 466), (430, 486), (380, 493), (328, 492), (280, 482), (240, 462), (209, 430),
            (191, 394), (186, 354), (190, 316), (214, 276), (262, 238), (320, 212), (400, 198), (475, 212)]
    P.fill(smooth(head, True), M["snow"], (-.88, .47))
    P.stroke(head[:16], 7.4, ends=(.35, .4), **ln)
    for i in range(6):
        x = 190 + i * 6
        P.stroke([(x + 3, 362 - i * 13), (x + 16, 336 - i * 11), (x + 32, 306 - i * 5)], 1.9, BLUEINK, (.3, .05), rough=.25)
    hat(P, M)
    face(P, M)
    scarf(P, M)


def face(P, M):
    # cheeks under the ink
    patch(P, *H((585, 1140))[0], 47, 36, M["cheek"], .1)
    patch(P, *H((1245, 1090))[0], 27, 28, M["cheek"])
    for x, y, r in ((572, 1102, -.25), (1256, 1070, -.3)):
        P.fill(ellipse(*H((x, y))[0], 7.0, 3.6, r, 20), M["white"], grid=3)
    eyes = (dict(blue=(700, 935, 96, 120), white=(700, 942, 82, 106), arc=((655, 1038), (622, 985), (616, 915), (645, 858), (698, 838), (750, 868), (784, 940), (778, 1000), (760, 1040)),
                 pupil=(697, 981, 43, 60), shine=(694, 950, 12, 17)),
            dict(blue=(1066, 880, 86, 112), white=(1066, 886, 72, 98), arc=((1010, 958), (993, 905), (1000, 840), (1030, 798), (1066, 788), (1106, 808), (1136, 868), (1140, 915), (1132, 956)),
                 pupil=(1048, 920, 39, 55), shine=(1046, 892, 11, 16)))
    for e in eyes:
        for k, m in (("blue", "eyeblue"), ("white", "white")):
            x, y, a, b = e[k]
            P.fill(ellipse(*H((x, y))[0], a / 3, b / 3, -.04), M[m], grid=5)
        P.stroke(H(*e["arc"]), 4.4, ends=(.15, .1), rough=.12)
        for k, m in (("pupil", "black"), ("shine", "white")):
            x, y, a, b = e[k]
            P.fill(ellipse(*H((x, y))[0], a / 3, b / 3, -.06), M[m], grid=3)
    P.stroke(H((606, 1046), (680, 1038), (756, 1060)), 2.8, ends=(.2, .15))
    P.stroke(H((566, 822), (590, 770), (640, 727), (708, 716)), 8.6, ends=(.25, .55), rough=.16)
    P.stroke(H((988, 678), (1032, 655), (1082, 675), (1126, 724)), 8.0, ends=(.5, .25), rough=.16)
    # coal mouth: six dots, dimples at both ends
    for x, y, a, b, r in ((718, 1246, 27, 19, .75), (792, 1292, 27, 21, .3), (880, 1314, 28, 22, .1), (968, 1309, 27, 21, -.1), (1052, 1277, 24, 20, -.4), (1122, 1226, 21, 18, -.7)):
        e = ellipse(*H((x, y))[0], a / 3, b / 3, r, 14)
        e += np.array([[P.rng.uniform(-.5, .5), P.rng.uniform(-.5, .5)] for _ in e])
        P.fill(smooth(e, True, 1.5), M["black"], grid=3)
        cx, cy = H((x, y))[0]
        P.stroke([(cx - 3, cy - 2), (cx + 1, cy - 3.4), (cx + 4, cy - 1.5)], 1.4, "#7A7068", (.2, .1))
    P.stroke(H((624, 1220), (655, 1190), (702, 1172)), 4.8, ends=(.35, .15))
    P.stroke(H((660, 1190), (676, 1206), (690, 1222)), 4.4, ends=(.6, .3))
    P.stroke(H((1158, 1144), (1180, 1152), (1202, 1164)), 4.4, ends=(.3, .3))
    P.stroke(H((1181, 1152), (1174, 1172), (1163, 1188)), 4.0, ends=(.6, .2))
    P.stroke(H((890, 1384), (940, 1402), (1000, 1380)), 5.0, "#AFC7DD", (.1, .1), alpha=.9)
    for s in (((820, 1090), (836, 1098), (850, 1096)),):       # the empty nose spot stays plain snow
        _ = s


def hat(P, M, pom=0.0):
    """pom: how far the bobble is moved to the right."""
    rng = P.rng
    rng.seed("hat")
    # bobble: a ring of tufts
    cx, cy = H((425, 262))[0]
    cx += pom
    pts = []
    n = 25
    for i in range(n):
        a = 2 * math.pi * i / n + .1
        r0, r1 = rng.uniform(.84, .89), rng.uniform(1.0, 1.10)
        for da, r in ((0, r0), (.10, r1 * .97), (.17, r1)):
            pts.append((cx + 65 * r * math.cos(a + da), cy + 57 * r * math.sin(a + da)))
    p = np.vstack([np.linspace(pts[i], pts[(i + 1) % len(pts)], 4, endpoint=False) for i in range(len(pts))])
    P.fill(p, M["pom"], (-.8, .6))
    P.stroke(np.vstack([p, p[:1]]), 5.4, raw=True, heavy=.25, rough=.14, ends=(1, 1))
    for i in range(34):
        a, r = rng.uniform(0, 6.283), rng.uniform(.15, .72)
        x, y = cx + 65 * r * math.cos(a), cy + 57 * r * math.sin(a)
        k = rng.uniform(7, 14)
        dark = x < cx + 6
        P.stroke([(x, y), (x + k * .5 * math.cos(a + .3), y + k * .5 * math.sin(a + .3)), (x + k * math.cos(a), y + k * math.sin(a))], 2.2 if dark else 1.8,
                 INK if dark else "#3D7742", (.6, .05), rough=.2)
    dome = H((180, 785), (195, 680), (240, 552), (310, 442), (400, 352), (500, 297), (620, 270), (760, 272), (900, 310), (985, 352), (1045, 408), (1000, 520), (700, 560), (400, 700))
    P.fill(smooth(dome, True), M["hat"], (-.8, .6))
    P.stroke(dome[:11], 7.4, ends=(.4, .4), heavy=.25)
    for a, b, n, s in (((350, 470), (262, 650), 7, 26), ((435, 385), (420, 520), 6, 27), ((505, 330), (610, 450), 6, 27), ((605, 305), (720, 395), 6, 25), ((715, 300), (840, 385), 5, 22), ((820, 320), (985, 390), 6, 17)):
        knit(P, H(a)[0], H(b)[0], n, s / 3, 2.1)
    for i in range(9):
        x, y = 215 + rng.uniform(0, 70), 640 - rng.uniform(0, 130)
        P.stroke(H((x, y), (x + 12, y - 30), (x + 32, y - 58)), 1.7, ends=(.4, .05), rough=.25)
    brim = H((178, 785), (300, 632), (450, 522), (600, 460), (750, 412), (900, 394), (1050, 406), (1150, 440), (1203, 492), (1232, 562), (1288, 648), (1310, 706), (1292, 772), (1250, 712), (1170, 645),
             (1050, 604), (930, 594), (800, 612), (650, 662), (500, 742), (380, 850), (300, 962), (262, 1062), (246, 1178), (196, 1150), (160, 1082), (155, 1002), (130, 922), (142, 848))
    P.fill(smooth(brim, True), M["brim"], (-.35, .94))
    P.stroke(brim, 7.6, closed=True, heavy=.22)
    # shadow of the hat on the forehead
    P.stroke(H((300, 1010), (396, 872), (512, 768), (655, 690), (800, 641), (930, 624), (1050, 634), (1160, 672), (1240, 742)), 13, "#A9C0DA", (.2, .15), rough=.12, alpha=.75)
    P.stroke(brim[12:24], 7.2, ends=(.6, .6), heavy=.1)
    ribs = (((205, 830), (330, 985)), ((262, 740), (385, 880)), ((345, 640), (452, 790)), ((470, 548), (545, 712)), ((590, 485), (665, 645)), ((700, 445), (765, 612)),
            ((850, 412), (905, 592)), ((965, 415), (1030, 590)), ((1075, 440), (1140, 612)), ((1165, 500), (1240, 672)))
    for i, (a, b) in enumerate(ribs):
        a, b = [np.array(H(p)[0]) for p in (a, b)]
        a, b = a + (b - a) * .10, a + (b - a) * .90
        side = np.array([-(b - a)[1], (b - a)[0]]) / np.linalg.norm(b - a) * 5.2
        mid = (a + b) / 2 + np.array([4.5, -1])
        P.stroke([a + side, mid + side, b + side], 2.5, ends=(.4, .15), rough=.2)
        P.stroke([a - side, mid - side, b - side], 2.0, ends=(.15, .4), rough=.2)
        for j in range(4):
            q = a + (b - a) * (j + .8) / 5 + np.array([3.2, 0])
            t = (b - a) / np.linalg.norm(b - a) * 4
            P.stroke([q + side * .85, q + t, q - side * .85], 1.9, ends=(.3, .3), rough=.2)


def scarf(P, M, swing=0.0, turn=0.0):
    """turn: how far he has turned to the right (radians); the hanging ends go round the neck with him."""
    def end(x):
        a0 = math.asin((x - 372) / 168)
        far = 1.0 + (math.pi / 2 - 1.0) * min(1.0, max(0.0, (abs(turn) - 1.5) / .36))          # seen from the side it hangs before his chest and keeps its width; only then it goes round
        a = max(-far, min(far, a0 + turn))
        return math.cos(a), P.move((x, 500), (372 + 168 * math.sin(a), 500), scale=(max(.02, min(1.0, math.cos(a) / math.cos(a0))), 1))
    P.rng.seed("scarf")
    seen, place = end(356)
    if seen > .06:
        with place:
            _back_end(P, M)
    _ring(P, M)
    tail = [(268, 503), (288, 481), (326, 477), (356, 490), (351, 522), (341, 562), (338, 622), (336, 690), (334, 737), (284, 729), (237, 713), (246, 640), (257, 580), (263, 540)]
    seen, place = end(300)
    if seen > .06:
        with place, P.move((310, 495), rot=swing):
            _tail(P, M, tail)


def _back_end(P, M):
    back = [(338, 555), (362, 568), (366, 620), (379, 682), (358, 690), (338, 684)]
    fringe(P, M, (342, 682), (379, 680), 4, 32, 2)
    P.fill(smooth(back, True), M["scarf"])
    plaid(P, (340, 570), (342, 684), (362, 570), (378, 682), (.35, .75), ())
    P.stroke(back, 5.6, closed=True)


def _ring(P, M):
    ring = [(206, 443), (193, 468), (199, 480), (190, 500), (204, 520), (250, 535), (302, 542), (360, 565), (412, 572), (472, 560), (522, 535), (542, 505), (540, 486), (533, 474), (539, 450), (528, 434),
            (490, 464), (430, 487), (370, 494), (300, 489), (242, 468)]
    P.fill(smooth(ring, True), M["scarf"], (-.2, 1))
    for x, y0, y1, k in ((222, 462, 478, 4), (240, 492, 528, 3), (396, 500, 512, -2), (392, 522, 562, 1), (450, 494, 502, -3), (452, 512, 556, -3), (505, 468, 484, -6), (508, 494, 532, -7)):
        for dx in (0, 10):
            P.stroke([(x + dx, y0), (x + dx + k * .6, (y0 + y1) / 2), (x + dx + k, y1)], 6.0 if dx == 0 else 2.6, "#EE9A6A", (.6, .5), rough=.2, alpha=.8)
    P.stroke([(360, 536), (420, 541), (480, 527), (532, 500)], 5, "#EE9A6A", (.3, .2), rough=.25, alpha=.55)
    P.stroke(ring, 7.0, closed=True, heavy=.2)
    P.stroke([(197, 480), (230, 496), (272, 505)], 4.4, ends=(.6, .1))
    P.stroke([(350, 500), (420, 510), (485, 494), (534, 472)], 4.8, ends=(.1, .6))
    for s in ([(212, 462), (228, 474), (240, 478)], [(500, 470), (515, 462), (525, 452)], [(420, 530), (450, 530), (474, 522)], [(214, 505), (232, 516), (250, 520)]):
        P.stroke(s, 2.2, "#5A1512", (.3, .1), rough=.25)


def _tail(P, M, tail):
    fringe(P, M, (238, 712), (333, 736), 9, 38, -7)
    P.fill(smooth(tail, True), M["scarf"], (-.9, .4))
    plaid(P, (263, 520), (240, 705), (346, 535), (334, 728), (.10, .36, .62, .87), (.30, .62, .82))
    P.stroke(tail, 7.0, closed=True, heavy=.22)
    P.stroke([(300, 484), (312, 505), (306, 535)], 3.4, ends=(.5, .05))
    P.stroke([(330, 482), (336, 502), (330, 520)], 2.8, ends=(.5, .05))
    P.stroke([(268, 505), (276, 522), (272, 548)], 2.6, "#5A1512", ends=(.5, .05))


def main():
    a = sys.argv[sys.argv.index("--") + 1:]
    plate, out = os.path.abspath(a[0]), os.path.abspath(a[1])
    x, y, s = [float(v) for v in a[2:5]] or (420, 200, .78)
    zoom = [float(v) for v in a[5:8]] or (1, 960, 540)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    random.seed(3)
    # the painted room lies underneath as one still picture (rendered by Blender from set_bedroom.py)
    bpy.ops.mesh.primitive_plane_add(size=1, location=(9.6, -5.4, -1))
    pl = bpy.context.object
    pl.scale = (19.2, 10.8, 1)
    m = bpy.data.materials.new("plate")
    m.use_nodes = True
    k = d.Nodes(m.node_tree)
    im = k.n("ShaderNodeTexImage", image=bpy.data.images.load(plate))
    em = k.n("ShaderNodeEmission")
    k.t.links.new(im.outputs[0], em.inputs[0])
    k.t.links.new(em.outputs[0], k.n("ShaderNodeOutputMaterial").inputs[0])
    pl.data.materials.append(m)
    pysio(Page("Pysio", s, (x, y), 5), mats())
    c = bpy.data.cameras.new("C")
    c.type, c.ortho_scale = "ORTHO", 19.2 / zoom[0]
    o = bpy.data.objects.new("C", c)
    o.location = (zoom[1] / 100, -zoom[2] / 100, 10)
    sc.collection.objects.link(o)
    sc.camera = o
    r = sc.render
    r.engine = "BLENDER_EEVEE_NEXT"
    r.resolution_x, r.resolution_y, r.filter_size = 1920, 1080, 1.0
    sc.eevee.taa_render_samples = 32
    sc.view_settings.view_transform = "Standard"
    r.image_settings.color_mode = "RGB"
    r.filepath = out
    bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    main()
