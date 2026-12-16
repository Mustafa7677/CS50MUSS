#!/usr/bin/env python3
# © 2026 AO17 командасы. All Rights Reserved.
"""AO17 промо-ролигі: 34 секундтық қысқа бейне (MP4), сайтқа да, әлеуметтік желіге де.

«Шақыру» фильмі (film/) - Алаш 1917 туралы баяу кіріспе. Промо-ролик одан бөлек: платформаның өзін жылдам көрсетеді.
Сахналар (әр шекара - музыканың тактісі, 120 BPM):
  0-4   шаңырақ сызылады, «Бір шаңырақ астында»
  4-10  академиялар саны: карталар бірінен соң бірі шығады, санауыш соларды санайды (тізім - tools/academy/registry.py)
  10-16 код браузерде: Python жазылып, іске қосылады, автотексеру «дұрыс» дейді
  16-22 сандар: курс, дайын сабақ, автотексерілетін тапсырма, тест сұрағы (index.html ішіндегі <!--n:...--> белгілерінен)
  22-26 мектептерге тегін пилот: кластар, мұғалім панелі, тапсырмалар, журнал (README.md-дегі жабық платформа)
  26-29 оқушыға 0 ₸, тіркелусіз
  29-34 AO17 логотипі және сайт мекенжайы
Ойдан шығарылған сан жоқ: бәрі сайттың өз дерегінен алынады.

Кадрлар Pillow-мен 2 есе үлкен салынып, кішірейтіледі (жиектер тегіс). Дыбыс numpy-мен синтезделеді: домбыраға ұқсас
шертпе (Karplus-Strong), төменгі бурдон, соққылар; бөтен музыка не дыбыс файлы жоқ. Бейнені ffmpeg (libx264 + AAC) жинайды.
Қаріп: Inter (SIL OFL) және DejaVu Sans Mono жүйеде болуы керек (басқа жерде болса: PROMO_FONTS=/path).

    python3 tools/make_promo.py                       # assets/video/ao17-promo.mp4 (1920×1080) + постер
    python3 tools/make_promo.py --vertical OUT.mp4    # 1080×1920, Reels/TikTok/Shorts үшін (репоға кірмейді)
    python3 tools/make_promo.py --still 7.5 OUT.png   # бір кадр (тексеру үшін)
"""
import math
import os
import re
import subprocess
import sys
import tempfile
import wave
from functools import lru_cache
from multiprocessing import Pool
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
sys.path.insert(0, str(ROOT / "tools" / "academy"))

OUT = ROOT / "assets/video/ao17-promo.mp4"
POSTER = ROOT / "assets/video/ao17-promo-poster.jpg"
FPS = 30
DUR = 34.0
SS = 2  # суперсэмплинг

GOLD = (255, 192, 0)
GOLD2 = (217, 180, 104)
INK = (245, 245, 245)
MUTED = (179, 179, 179)
OK = (95, 211, 154)
SURF = (24, 24, 24)
BORDER = (73, 73, 73)

FONT_DIRS = [os.environ.get("PROMO_FONTS", ""), "/usr/share/fonts/opentype/inter", "/usr/share/fonts/truetype/dejavu",
             "/usr/share/fonts/truetype/inter", "/usr/local/share/fonts", str(Path.home() / ".fonts")]
FONTS = {"black": "InterDisplay-Black.otf", "bold": "InterDisplay-Bold.otf", "semi": "Inter-SemiBold.otf",
         "med": "Inter-Medium.otf", "reg": "Inter-Regular.otf", "mono": "DejaVuSansMono.ttf",
         "monob": "DejaVuSansMono-Bold.ttf"}


def font_path(name):
    for d in FONT_DIRS:
        if d and (Path(d) / name).exists():
            return str(Path(d) / name)
    raise SystemExit(f"Қаріп табылмады: {name} (Inter мен DejaVu орнатыңыз не PROMO_FONTS=... көрсетіңіз)")


@lru_cache(maxsize=512)
def F(kind, size):
    return ImageFont.truetype(font_path(FONTS[kind]), max(4, int(size)))


# ---------- сайттың дерегі ----------

def site_facts():
    idx = (ROOT / "index.html").read_text(encoding="utf8")

    def n(key):
        m = re.search(r"<!--n:%s-->([^<]+)<!--/n-->" % re.escape(key), idx)
        assert m, f"index.html ішінде <!--n:{key}--> жоқ"
        return m.group(1).strip()

    import registry  # noqa: E402
    acads = []
    for e in registry.entries(idx):
        name = chip_name(e["kk"])
        acads.append((name, e.get("a") or "#ffc000"))
    facts = {"academies": len(acads), "courses": int(n("courses")), "lect": int(n("lect")),
             "tasks": int(n("tasks")), "quiz": int(n("quiz")), "acads": acads}
    assert n("academies_word") == "отыз төрт" or facts["academies"] != 34, "академия саны сөзбен сәйкес емес"
    return facts


def chip_name(kk):
    """Картаға қысқа атау: «X академиясы: ...» -> «X», «8D университеті: ... (SE)» -> «8D университеті · SE»."""
    head, _, tail = kk.partition(":")
    m = re.search(r"\(([^)]+)\)\s*$", tail)
    name = re.sub(r"\s+(академиясы|Academy)$", "", head.strip())
    if len(name) < 4:
        name = head.strip()
    return f"{name} · {m.group(1)}" if m else name


def hexrgb(h):
    h = h.lstrip("#")
    if len(h) == 3:
        h = "".join(c * 2 for c in h)
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


# ---------- уақыт пен қисықтар ----------

def cl(x, a=0.0, b=1.0):
    return a if x < a else b if x > b else x


def pr(t, a, b):
    return cl((t - a) / (b - a)) if b > a else float(t >= a)


def ease(x):
    x = cl(x)
    return 1 - (1 - x) ** 3


def inout(x):
    x = cl(x)
    return 4 * x ** 3 if x < .5 else 1 - (-2 * x + 2) ** 3 / 2


def back(x, s=1.7):
    x = cl(x)
    return 1 + (s + 1) * (x - 1) ** 3 + s * (x - 1) ** 2


def env(t, a, b, fin=.25, fout=.3):
    """Сахнаның көрінуі: a-да кіреді, b-да кетеді."""
    if t < a or t > b:
        return 0.0
    return min(ease(pr(t, a, a + fin)), 1 - inout(pr(t, b - fout, b)))


def rgba(c, a):
    return (c[0], c[1], c[2], int(255 * cl(a)))


def mix(c1, c2, k):
    return tuple(int(c1[i] + (c2[i] - c1[i]) * k) for i in range(3))


# ---------- сызу ----------

class Frame:
    def __init__(self, W, H, t):
        self.W, self.H, self.t = W * SS, H * SS, t
        self.V = H > W
        self.u = min(self.W, self.H) / 1080 * (1.15 if self.V else 1)  # тік кадрда жазу ірірек (телефон)
        self.img = base_bg(W, H).copy()
        self.d = ImageDraw.Draw(self.img, "RGBA")
        self.glow = Image.new("RGBA", (self.W // 4, self.H // 4), (0, 0, 0, 0))
        self.gd = ImageDraw.Draw(self.glow, "RGBA")

    def text(self, x, y, s, kind, size, color, a=1.0, anchor="mm", **kw):
        if a <= 0.003:
            return
        self.d.text((x, y), s, font=F(kind, size * self.u), fill=rgba(color, a), anchor=anchor, **kw)

    def tw(self, s, kind, size):
        return self.d.textlength(s, font=F(kind, size * self.u))

    def line(self, pts, color, a, w, glow=0.0):
        if a <= 0.003 or len(pts) < 2:
            return
        self.d.line(pts, fill=rgba(color, a), width=max(1, int(w * self.u)), joint="curve")
        if glow:
            self.gd.line([(x / 4, y / 4) for x, y in pts], fill=rgba(color, a * glow), width=max(1, int(w * self.u / 2.5)))

    def rrect(self, box, r, fill=None, outline=None, a=1.0, w=2):
        if a <= 0.003:
            return
        self.d.rounded_rectangle(box, radius=int(r * self.u), fill=rgba(fill, a * (fill[3] / 255 if len(fill) > 3 else 1)) if fill else None,
                                 outline=rgba(outline, a) if outline else None, width=max(1, int(w * self.u)))

    def finish(self):
        g = self.glow.filter(ImageFilter.GaussianBlur(10 * self.u / 4 * 2))
        g = g.resize((self.W, self.H), Image.BILINEAR)
        arr = np.asarray(self.img, dtype=np.float32)
        ga = np.asarray(g, dtype=np.float32)
        arr += ga[..., :3] * (ga[..., 3:] / 255.0) * 1.4  # жарқырау: қосу
        img = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), "RGB").reduce(SS)
        a = np.asarray(img, dtype=np.int16)
        a = a + grain(img.size)[0]  # тұрақты дән: бейне файлы жеңіл болады
        return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), "RGB")


@lru_cache(maxsize=2)
def base_bg(W, H):
    W2, H2 = W * SS, H * SS
    y = np.linspace(0, 1, H2, dtype=np.float32)[:, None]
    x = np.linspace(-1, 1, W2, dtype=np.float32)[None, :]
    yy = np.linspace(-1, 1, H2, dtype=np.float32)[:, None]
    top, bot = np.array([10, 9, 8], np.float32), np.array([22, 18, 13], np.float32)
    col = np.broadcast_to(top + (bot - top) * y[..., None], (H2, W2, 3)).copy()
    r = np.sqrt((x * (W2 / max(W2, H2))) ** 2 + (yy * (H2 / max(W2, H2))) ** 2)
    col *= (1 - 0.45 * np.clip(r, 0, 1.2) ** 2)[..., None]
    glow = np.exp(-((x * W2 / max(W2, H2)) ** 2 + ((yy + 0.1) * H2 / max(W2, H2)) ** 2) / 0.35)
    col += glow[..., None] * np.array([26, 18, 6], np.float32)
    img = Image.fromarray(np.clip(col, 0, 255).astype(np.uint8), "RGB")
    # әлсіз ою-өрнек торы (қошқар мүйіз)
    d = ImageDraw.Draw(img, "RGBA")
    u = min(W2, H2) / 1080
    step = 150 * u
    for j in range(int(H2 / step) + 2):
        for i in range(int(W2 / step) + 2):
            ox, oy = i * step + (step / 2 if j % 2 else 0), j * step
            horn(d, ox, oy, 26 * u, (217, 180, 104, 9), max(1, int(2 * u)))
    return img


@lru_cache(maxsize=2)
def grain(size):
    rng = np.random.default_rng(17)
    return [rng.normal(0, 3.2, (size[1], size[0], 1)).astype(np.int16) for _ in range(6)]


def bez(p0, p1, p2, p3, n=24):
    out = []
    for i in range(n + 1):
        t = i / n
        a, b, c, d = (1 - t) ** 3, 3 * (1 - t) ** 2 * t, 3 * (1 - t) * t ** 2, t ** 3
        out.append((a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0], a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1]))
    return out


def horn_paths(cx, cy, s):
    """Логотиптегі қошқар мүйіз (assets/img/brand/ao17-logo-light.svg), 48×48 кеңістіктен."""
    def P(x, y):
        return (cx + (x - 24) * s / 24, cy + (y - 24) * s / 24)
    L = [P(24, 44), P(24, 26)]
    left = bez(P(24, 26), P(24, 14), P(12, 8), P(7, 14)) + bez(P(7, 14), P(3, 19), P(9, 25), P(13, 21))[1:] + \
        bez(P(13, 21), P(15.5, 18.5), P(13, 15.5), P(11, 17))[1:]
    right = bez(P(24, 26), P(24, 14), P(36, 8), P(41, 14)) + bez(P(41, 14), P(45, 19), P(39, 25), P(35, 21))[1:] + \
        bez(P(35, 21), P(32.5, 18.5), P(35, 15.5), P(37, 17))[1:]
    low = bez(P(24, 36), P(20, 32), P(15, 33), P(15, 37))
    low2 = bez(P(24, 36), P(28, 32), P(33, 33), P(33, 37))
    dia = [P(24, 4), P(28, 9), P(24, 14), P(20, 9), P(24, 4)]
    return [L, left, right, low, low2, dia]


def horn(d, cx, cy, s, fill, w):
    for p in horn_paths(cx, cy, s):
        d.line(p, fill=fill, width=w, joint="curve")


def partial(pts, k):
    """Сызықтың басынан k үлесі (сызылу әсері)."""
    if k >= 1:
        return pts
    if k <= 0 or len(pts) < 2:
        return []
    seg = [math.dist(pts[i], pts[i + 1]) for i in range(len(pts) - 1)]
    tot, need, out = sum(seg), sum(seg) * k, [pts[0]]
    for i, s in enumerate(seg):
        if need <= s:
            f = need / s if s else 0
            out.append((pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f))
            return out
        need -= s
        out.append(pts[i + 1])
    return out


def sweep(fr, t0):
    """Сахна ауысқанда көлденең алтын жарық жолағы."""
    k = pr(fr.t, t0 - .18, t0 + .22)
    if k <= 0 or k >= 1:
        return
    x = -0.2 * fr.W + 1.4 * fr.W * inout(k)
    y = fr.H * (0.5 + 0.06 * math.sin(t0))
    a = math.sin(k * math.pi)
    fr.line([(x - 420 * fr.u, y), (x + 420 * fr.u, y)], GOLD, a * .9, 3, glow=1.0)
    fr.gd.ellipse([(x - 60 * fr.u) / 4, (y - 30 * fr.u) / 4, (x + 60 * fr.u) / 4, (y + 30 * fr.u) / 4], fill=rgba(GOLD, a * .8))


# ---------- сахналар ----------

def s_shanyrak(fr, A):
    t, u = fr.t, fr.u
    cx, cy = fr.W / 2, fr.H / 2 - (40 if not fr.V else 120) * u
    zoom = 1 + 2.6 * inout(pr(t, 3.35, 4.15)) ** 2
    R = 150 * u * zoom
    a = A * (1 - pr(t, 3.6, 4.1))
    k = ease(pr(t, .15, 1.3))
    for rr, w in ((R, 6), (R * .92, 3)):
        n = 120
        pts = [(cx + rr * math.cos(-math.pi / 2 + 2 * math.pi * i / n), cy + rr * math.sin(-math.pi / 2 + 2 * math.pi * i / n)) for i in range(n + 1)]
        fr.line(partial(pts, k), GOLD2, a, w, glow=.9)
    Rp = R * .9
    for j, o in enumerate((-.41, -.155, .155, .41)):
        kk = ease(pr(t, .8 + j * .08, 1.5 + j * .08))
        if kk <= 0:
            continue
        h = math.sqrt(max(0, 1 - o * o)) * Rp * kk
        fr.line([(cx - h, cy + o * Rp), (cx + h, cy + o * Rp)], GOLD, a, 4, glow=.6)
        fr.line([(cx + o * Rp, cy - h), (cx + o * Rp, cy + h)], GOLD, a, 4, glow=.6)
    for i in range(36):
        ang = 2 * math.pi * i / 36
        kk = ease(pr(t, 1.25 + (i % 9) * .045 + (i // 9) * .02, 2.2 + (i % 9) * .045))
        if kk <= 0:
            continue
        r0, r1 = R * 1.06, R * (1.06 + 1.25 * kk)
        fr.line([(cx + r0 * math.cos(ang), cy + r0 * math.sin(ang)), (cx + r1 * math.cos(ang), cy + r1 * math.sin(ang))],
                GOLD2, a * (.55 + .45 * kk), 3, glow=.35)
    # орталықтағы жарық
    pulse = ease(pr(t, 1.6, 2.3)) * (0.85 + 0.15 * math.sin(t * 5))
    gr = 70 * u * zoom
    fr.gd.ellipse([(cx - gr) / 4, (cy - gr) / 4, (cx + gr) / 4, (cy + gr) / 4], fill=rgba((255, 214, 120), a * pulse * .35))
    ty = cy + R * 2.55 if not fr.V else cy + R * 2.7
    ta = a * ease(pr(t, 2.0, 2.6)) * (1 - pr(t, 3.2, 3.5))
    fr.text(fr.W / 2, ty + 20 * u * (1 - ease(pr(t, 2.0, 2.7))), "Бір шаңырақ астында", "black", 64 if not fr.V else 76, INK, ta)
    fr.text(fr.W / 2, ty + 78 * u, "AO17 · қазақ тіліндегі тегін оқу платформасы", "med", 26 if not fr.V else 30, GOLD2, ta * .9)


def chip_layout(fr, facts):
    u = fr.u
    size = 25 if not fr.V else 22
    maxw = fr.W * (0.86 if not fr.V else 0.94)
    rows, row, w = [], [], 0
    gap, padx, h = (14 * u, 22 * u, 58 * u) if not fr.V else (11 * u, 16 * u, 48 * u)
    for name, col in facts["acads"]:
        cw = fr.tw(name, "semi", size) + padx * 2 + 22 * u
        if row and w + gap + cw > maxw:
            rows.append((row, w))
            row, w = [], 0
        row.append((name, col, cw))
        w += (gap if row[:-1] else 0) + cw
    rows.append((row, w))
    top = fr.H * (0.40 if not fr.V else 0.29)
    out = []
    for ri, (row, rw) in enumerate(rows):
        x = fr.W / 2 - rw / 2
        y = top + ri * (h + gap)
        for name, col, cw in row:
            out.append((name, col, x, y, cw, h))
            x += cw + gap
    return out, size


def s_academies(fr, facts, A):
    t, u = fr.t, fr.u
    chips, size = chip_layout(fr, facts)
    n = len(chips)
    t0, t1 = 4.45, 7.6
    shown = 0
    for i, (name, col, x, y, cw, h) in enumerate(chips):
        ti = t0 + (t1 - t0) * (i / max(1, n - 1)) ** 0.85
        k = pr(t, ti, ti + .32)
        if k <= 0:
            continue
        shown += 1
        out = ease(pr(t, 9.15 + (i % 7) * .03 + (i // 7) * .03, 9.75 + (i % 7) * .03 + (i // 7) * .03))
        a = A * ease(k) * (1 - out)
        s = .7 + .3 * back(k)
        dy = (1 - ease(k)) * 26 * u + out * 60 * u
        c = hexrgb(col)
        cx, cy = x + cw / 2, y + h / 2 + dy
        bw, bh = cw * s, h * s
        box = [cx - bw / 2, cy - bh / 2, cx + bw / 2, cy + bh / 2]
        flash = 1 - pr(t, ti + .1, ti + .7)
        fr.rrect(box, 14, fill=mix(SURF, c, .10 + .25 * flash) + (235,), outline=mix(BORDER, c, .55), a=a, w=2)
        dx = box[0] + 22 * u * s
        fr.d.ellipse([dx - 6 * u * s, cy - 6 * u * s, dx + 6 * u * s, cy + 6 * u * s], fill=rgba(c, a))
        fr.text(dx + 16 * u * s, cy, name, "semi", size * s, INK, a, anchor="lm")
        if flash > 0:
            fr.gd.rounded_rectangle([v / 4 for v in box], radius=int(4 * u), fill=rgba(c, a * flash * .5))
    # санауыш
    ya = fr.H * (0.21 if not fr.V else 0.15)
    ha = A * ease(pr(t, 4.05, 4.4)) * (1 - ease(pr(t, 9.4, 9.85)))
    num = str(shown)
    big = 190 if not fr.V else 220
    pop = 1 + .08 * (1 - pr(t, 7.6, 8.1)) * float(shown == n)
    nw = fr.tw(num, "black", big * pop)
    lab = "академия"
    lw = fr.tw(lab, "black", 74)
    gx = fr.W / 2 - (nw + 26 * u + lw) / 2
    fr.text(gx, ya, num, "black", big * pop, GOLD, ha, anchor="lm")
    fr.text(gx + nw + 26 * u, ya + 10 * u, lab, "black", 74, INK, ha, anchor="lm")
    if shown == n:
        g = ease(pr(t, 7.6, 8.0)) * (1 - pr(t, 8.0, 9.0))
        fr.gd.ellipse([(gx - 20 * u) / 4, (ya - 90 * u) / 4, (gx + nw + 20 * u) / 4, (ya + 90 * u) / 4], fill=rgba(GOLD, ha * g * .5))
    fr.text(fr.W / 2, ya + 125 * u, "Бағдарламалаудан бастап IELTS, бизнес пен 8D-ға дейін", "med", 30, MUTED,
            ha * ease(pr(t, 7.7, 8.2)))


CODE = [[("аты", "id"), (" = ", "op"), ('"Төлеген"', "str")],
        [("print", "fn"), ("(", "op"), ('f"Сәлем, {аты}!"', "str"), (")", "op")]]
SYN = {"id": (232, 232, 232), "op": (160, 160, 160), "str": (255, 207, 102), "fn": (124, 196, 255)}


def s_code(fr, A):
    t, u = fr.t, fr.u
    W, H = fr.W, fr.H
    if not fr.V:
        hx, hy, cw, ch = W * .08, H * .4, W * .46, H * .44
        cx0, cy0 = W * .46, H * .27
    else:
        hx, hy, cw, ch = W * .08, H * .16, W * .84, H * .34
        cx0, cy0 = W * .08, H * .36
    a = A
    slide = 1 - ease(pr(t, 10.0, 10.6))
    hs = 66 if not fr.V else 76
    fr.text(hx - 40 * u * slide, hy, "Код браузерде", "black", hs, INK, a * ease(pr(t, 10.05, 10.5)), anchor="ls")
    fr.text(hx - 40 * u * slide, hy + 70 * u, "Орнатусыз жазасыз, іске қосасыз,", "med", 30, MUTED, a * ease(pr(t, 10.25, 10.7)), anchor="ls")
    fr.text(hx - 40 * u * slide, hy + 112 * u, "жауапты сайт бірден тексереді.", "med", 30, MUTED, a * ease(pr(t, 10.35, 10.8)), anchor="ls")
    # терезе
    ka = a * ease(pr(t, 10.2, 10.7))
    dy = (1 - ease(pr(t, 10.2, 10.8))) * 50 * u
    box = [cx0, cy0 + dy, cx0 + cw, cy0 + ch + dy]
    fr.rrect(box, 22, fill=(17, 17, 17, 250), outline=(70, 70, 70), a=ka, w=2)
    fr.d.line([(box[0], box[1] + 64 * u), (box[2], box[1] + 64 * u)], fill=rgba((60, 60, 60), ka), width=max(1, int(2 * u)))
    for i, c in enumerate(((255, 95, 86), (255, 189, 46), (39, 201, 63))):
        x = box[0] + (34 + i * 28) * u
        fr.d.ellipse([x - 8 * u, box[1] + 24 * u, x + 8 * u, box[1] + 40 * u], fill=rgba(c, ka))
    fr.text(box[0] + 140 * u, box[1] + 32 * u, "AO17 · Python", "med", 22, MUTED, ka, anchor="lm")
    # іске қосу батырмасы
    press = pr(t, 12.75, 12.95) - pr(t, 12.95, 13.15)
    bw, bh = 200 * u, 46 * u
    bx, by = box[2] - bw - 22 * u, box[1] + 9 * u
    fr.rrect([bx, by + 2 * u * press, bx + bw, by + bh + 2 * u * press], 12, fill=mix(GOLD, (255, 230, 150), press) + (255,), a=ka)
    fr.text(bx + bw / 2, by + bh / 2 + 2 * u * press, "▶ Іске қосу", "semi", 22, (32, 32, 32), ka)
    if press > 0:
        fr.gd.rounded_rectangle([bx / 4, by / 4, (bx + bw) / 4, (by + bh) / 4], radius=3, fill=rgba(GOLD, press * .8))
    # код жазылады
    fs = 32 if not fr.V else 34
    lx, ly = box[0] + 40 * u, box[1] + 120 * u
    lh = 54 * u
    total = sum(len(s) for line in CODE for s, _ in line)
    typed = int(cl((t - 10.75) / 0.05, 0, total))
    cnt = 0
    for li, line in enumerate(CODE):
        fr.text(lx, ly + li * lh, str(li + 1), "mono", fs * .8, (90, 90, 90), ka, anchor="lm")
        x = lx + 46 * u
        for s, kind in line:
            vis = s[:max(0, typed - cnt)]
            cnt += len(s)
            if vis:
                fr.text(x, ly + li * lh, vis, "mono", fs, SYN[kind], ka, anchor="lm")
                x += fr.tw(vis, "mono", fs)
            if typed < cnt:
                break
        if typed <= cnt and typed < total or (li == len(CODE) - 1 and typed == total and t < 12.8):
            if int(t * 3) % 2 == 0 or typed < total:
                fr.d.rectangle([x + 2 * u, ly + li * lh - 18 * u, x + 5 * u, ly + li * lh + 18 * u], fill=rgba(GOLD, ka))
            break
    # нәтиже
    oy = ly + 2.6 * lh
    oa = ka * ease(pr(t, 13.05, 13.35))
    fr.d.line([(box[0] + 30 * u, oy - 26 * u), (box[2] - 30 * u, oy - 26 * u)], fill=rgba((55, 55, 55), oa), width=max(1, int(2 * u)))
    fr.text(lx, oy + 12 * u, "$", "mono", fs, (110, 110, 110), oa, anchor="lm")
    fr.text(lx + 36 * u, oy + 12 * u, "Сәлем, Төлеген!", "monob", fs, INK, oa, anchor="lm")
    # автотексеру белгісі
    k = pr(t, 13.55, 13.95)
    if k > 0:
        s = .6 + .4 * back(k)
        ba = ka * ease(k)
        bw2, bh2 = 330 * u * s, 60 * u * s
        bx2 = lx
        by2 = min(box[3] - 40 * u - bh2, oy + 70 * u)
        fr.rrect([bx2, by2, bx2 + bw2, by2 + bh2], 30, fill=(20, 58, 40, 255), outline=OK, a=ba, w=2)
        fr.text(bx2 + 40 * u * s, by2 + bh2 / 2, "✓", "bold", 30 * s, OK, ba)
        fr.text(bx2 + 70 * u * s, by2 + bh2 / 2, "Автотексеру: дұрыс", "semi", 24 * s, (190, 240, 210), ba, anchor="lm")
        g = 1 - pr(t, 13.9, 14.8)
        fr.gd.rounded_rectangle([bx2 / 4, by2 / 4, (bx2 + bw2) / 4, (by2 + bh2) / 4], radius=6, fill=rgba(OK, ba * g * .7))


def s_stats(fr, facts, A):
    t, u = fr.t, fr.u
    items = [(facts["courses"], "курс"), (facts["lect"], "дайын сабақ"), (facts["tasks"], "автотексерілетін тапсырма"),
             (facts["quiz"], "тест сұрағы")]
    fr.text(fr.W / 2, fr.H * (.15 if not fr.V else .13), "Бәрі бір сайтта, бәрі қазақша", "black", 58 if not fr.V else 62, INK,
            A * ease(pr(t, 16.05, 16.5)))
    for i, (val, lab) in enumerate(items):
        if not fr.V:
            col, row = i % 2, i // 2
            x, y = fr.W * (.29 + .42 * col), fr.H * (.42 + .3 * row)
        else:
            x, y = fr.W / 2, fr.H * (.27 + .17 * i)
        ti = 16.35 + i * .45
        k = pr(t, ti, ti + 1.1)
        a = A * ease(pr(t, ti, ti + .3))
        v = int(round(val * ease(k)))
        s = 1 + .12 * (1 - ease(pr(t, ti + 1.05, ti + 1.4))) * float(k >= 1)
        fr.text(x, y, f"{v:,}".replace(",", " "), "black", 150 * s, GOLD, a)
        fr.text(x, y + 100 * u, lab, "semi", 34, INK, a)
        lw = 120 * u * ease(pr(t, ti + .9, ti + 1.3))
        fr.line([(x - lw, y + 140 * u), (x + lw, y + 140 * u)], GOLD2, a * .8, 3, glow=.5)


SCHOOL = ["Кластар және қосылу коды", "Мұғалім панелі", "Мерзімі бар тапсырмалар", "Нәтижелер мен академия журналы"]


def s_school(fr, A):
    t, u = fr.t, fr.u
    x0 = fr.W * (.2 if not fr.V else .1)
    y0 = fr.H * (.24 if not fr.V else .25)
    sl = 1 - ease(pr(t, 22.0, 22.5))
    fr.text(x0 - 40 * u * sl, y0, "Мектептерге:", "black", 72 if not fr.V else 80, INK, A * ease(pr(t, 22.0, 22.4)), anchor="ls")
    tw = fr.tw("Мектептерге:", "black", 72 if not fr.V else 80)
    if not fr.V:
        fr.text(x0 + tw + 24 * u - 40 * u * sl, y0, "тегін пилот", "black", 72, GOLD, A * ease(pr(t, 22.2, 22.6)), anchor="ls")
    else:
        fr.text(x0 - 40 * u * sl, y0 + 96 * u, "тегін пилот", "black", 80, GOLD, A * ease(pr(t, 22.2, 22.6)), anchor="ls")
    yb = y0 + (90 if not fr.V else 200) * u
    for i, s in enumerate(SCHOOL):
        ti = 22.5 + i * .3
        k = ease(pr(t, ti, ti + .45))
        a = A * k
        y = yb + i * 104 * u
        x = x0 + (1 - k) * 120 * u
        fr.rrect([x, y, x + 64 * u, y + 64 * u], 16, fill=(40, 32, 10, 255), outline=GOLD, a=a, w=2)
        fr.text(x + 32 * u, y + 32 * u, str(i + 1), "black", 30, GOLD, a)
        fr.text(x + 92 * u, y + 32 * u, s, "semi", 40 if not fr.V else 34, INK, a, anchor="lm")


def s_free(fr, A):
    t, u = fr.t, fr.u
    k = pr(t, 26.05, 26.45)
    s = 1.9 - .9 * back(k, 1.2)
    shake = (1 - pr(t, 26.4, 26.8)) * math.sin(t * 90) * 6 * u * float(k >= 1)
    cy = fr.H * (.42 if not fr.V else .4)
    fr.text(fr.W / 2 + shake, cy, "0 ₸", "black", 300 * s, GOLD, A * ease(k))
    if k >= 1:
        g = 1 - pr(t, 26.45, 27.2)
        fr.gd.ellipse([(fr.W / 2 - 300 * u) / 4, (cy - 150 * u) / 4, (fr.W / 2 + 300 * u) / 4, (cy + 150 * u) / 4], fill=rgba(GOLD, A * g * .6))
    fr.text(fr.W / 2, cy + 200 * u, "оқушыға", "black", 64, INK, A * ease(pr(t, 26.5, 26.85)))
    sub = ["Тіркелусіз бастайсыз. Прогресс өзіңізде сақталады."] if not fr.V else ["Тіркелусіз бастайсыз.", "Прогресс өзіңізде сақталады."]
    for i, line in enumerate(sub):
        fr.text(fr.W / 2, cy + (280 + 46 * i) * u, line, "med", 32, MUTED, A * ease(pr(t, 27.0 + .15 * i, 27.4 + .15 * i)))


@lru_cache(maxsize=1)
def logo_img():
    return Image.open(ROOT / "assets/img/brand/ao17-logo-light.png").convert("RGBA")


def s_end(fr, A):
    t, u = fr.t, fr.u
    k = pr(t, 29.05, 29.75)
    lw = (900 if not fr.V else 860) * u * (0.9 + 0.1 * ease(k))
    lg = logo_img()
    lh = lw * lg.height / lg.width
    im = lg.resize((int(lw), int(lh)), Image.LANCZOS)
    if A * ease(k) < 1:
        al = np.asarray(im, dtype=np.float32)
        al[..., 3] *= A * ease(k)
        im = Image.fromarray(al.astype(np.uint8), "RGBA")
    cy = fr.H * (.4 if not fr.V else .38)
    fr.img.paste(im, (int(fr.W / 2 - lw / 2), int(cy - lh / 2)), im)
    sw = pr(t, 29.5, 30.3)
    half = 420 * u * ease(sw)
    ly = cy + lh / 2 + 40 * u
    fr.line([(fr.W / 2 - half, ly), (fr.W / 2 + half, ly)], GOLD, A * ease(sw), 3, glow=.8)
    fr.text(fr.W / 2, ly + 66 * u, "Қазақ тіліндегі тегін оқу платформасы", "semi", 40 if not fr.V else 38, INK, A * ease(pr(t, 30.0, 30.5)))
    pa = A * ease(pr(t, 30.5, 31.0))
    url = "mustafa7677.github.io/CS50MUSS"
    fs = 36 if not fr.V else 34
    w = fr.tw(url, "bold", fs) + 70 * u
    py = ly + 140 * u
    fr.rrect([fr.W / 2 - w / 2, py, fr.W / 2 + w / 2, py + 76 * u], 38, fill=GOLD + (255,), a=pa)
    fr.text(fr.W / 2, py + 38 * u, url, "bold", fs, (32, 32, 32), pa)
    fr.text(fr.W / 2, py + 130 * u, "34 академия · бір шаңырақ", "med", 28, GOLD2, A * ease(pr(t, 31.0, 31.5)))
    if k > 0 and k < 1:
        fr.gd.ellipse([(fr.W / 2 - lw / 2) / 4, (cy - lh) / 4, (fr.W / 2 + lw / 2) / 4, (cy + lh) / 4], fill=rgba(GOLD, A * math.sin(k * math.pi) * .10))


def render(args):
    t, W, H, facts = args
    fr = Frame(W, H, t)
    if t < 4.2:
        s_shanyrak(fr, env(t, 0, 4.2, .2, .01))
    if 4.0 <= t < 10.05:
        s_academies(fr, facts, env(t, 4.0, 10.05, .15, .35))
    if 9.95 <= t < 16.05:
        s_code(fr, env(t, 9.95, 16.05, .15, .35))
    if 15.95 <= t < 22.05:
        s_stats(fr, facts, env(t, 15.95, 22.05, .15, .35))
    if 21.95 <= t < 26.05:
        s_school(fr, env(t, 21.95, 26.05, .15, .3))
    if 25.95 <= t < 29.05:
        s_free(fr, env(t, 25.95, 29.05, .1, .3))
    if t >= 28.95:
        s_end(fr, env(t, 28.95, DUR + 1, .15, .01))
    for b in (10, 16, 22, 26, 29):
        sweep(fr, b)
    img = fr.finish()
    if t > DUR - .5:
        img = Image.eval(img, lambda v, f=1 - .5 * pr(t, DUR - .5, DUR): int(v * f))
    return img


# ---------- дыбыс ----------

def audio(path, sr=44100):
    n = int(sr * (DUR + .2))
    out = np.zeros(n, np.float32)
    rng = np.random.default_rng(1917)
    T = np.arange(n) / sr

    def add(sig, t0, g=1.0):
        i = int(t0 * sr)
        j = min(n, i + len(sig))
        if i < n:
            out[i:j] += sig[:j - i] * g

    def pluck(f, dur=1.2, bright=.5):
        N = int(sr / f)
        buf = np.convolve(rng.uniform(-1, 1, N + 4), np.ones(5) / 5, mode="valid")[:N].astype(np.float32)
        buf /= np.max(np.abs(buf)) + 1e-6  # жұмсақ шерту (ішек жібек сияқты)
        L = int(dur * sr)
        y = np.empty(L, np.float32)
        for i in range(L):  # Karplus-Strong
            y[i] = buf[i % N]
            buf[i % N] = .996 * (bright * buf[i % N] + (1 - bright) * buf[(i + 1) % N])
        return y * np.linspace(1, 0, L) ** 1.5

    def kick(g=1.0):
        L = int(.45 * sr)
        tt = np.arange(L) / sr
        f = 45 + 90 * np.exp(-tt * 28)
        return np.sin(2 * np.pi * np.cumsum(f) / sr) * np.exp(-tt * 7) * g

    def whoosh(L=.6):
        m = int(L * sr)
        w = rng.normal(0, 1, m).astype(np.float32)
        w = np.convolve(w, np.ones(12) / 12, mode="same")
        return w * np.sin(np.linspace(0, np.pi, m)) ** 2

    def boom():
        L = int(2.5 * sr)
        tt = np.arange(L) / sr
        return (np.sin(2 * np.pi * 55 * tt) + .5 * np.sin(2 * np.pi * 82.4 * tt)) * np.exp(-tt * 1.6)

    # бурдон (D + A)
    sw = np.clip(T / 3, 0, 1) * (1 - np.clip((T - (DUR - 1.5)) / 1.5, 0, 1))
    out += (.05 * np.sin(2 * np.pi * 73.42 * T) + .03 * np.sin(2 * np.pi * 110 * T) + .025 * np.sin(2 * np.pi * 146.8 * T)) * sw
    # домбыра: ре минор пентатоникасы, сегізден бір ноталар
    D, F_, G, A_, C, D2 = 146.83, 174.61, 196.0, 220.0, 261.63, 293.66
    riffA = [D, D2, A_, D2, G, D2, F_, A_]
    riffB = [D, D2, C, D2, A_, G, F_, G]
    cache = {}
    for b in range(int((DUR - 1) / .25)):
        t0 = 2.0 + b * .25
        if t0 > 32.8:
            break
        bar = int((t0 - 2) // 2)
        riff = riffA if bar % 2 == 0 else riffB
        f = riff[b % 8]
        if f not in cache:
            cache[f] = pluck(f)
        g = .4 if t0 < 4 else .55
        if 26 <= t0 < 29:
            g = .35
        add(cache[f], t0, g)
        if b % 2 == 0:  # төменгі ішек (кварта)
            k = ("lo", b % 4)
            if k not in cache:
                cache[k] = pluck(D / 2 if b % 4 == 0 else G / 2, 1.0, .6)
            add(cache[k], t0 + .004, g * .7)
    # соққылар
    kk = kick()
    for i in range(int(DUR * 2)):
        t0 = i * .5
        if 4 <= t0 < 29 and not (26 <= t0 < 26.4):
            add(kk, t0, .32 if i % 2 == 0 else .2)
    for b in (4, 10, 16, 22, 26, 29):
        add(whoosh(), b - .45, .12)
        add(kick(1.3), b, .4)
    add(boom(), 26.05, .3)
    add(boom(), 29.05, .38)
    # тоқтатқан соң жеңіл реверб
    rev = np.zeros_like(out)
    for dly, g in ((.083, .25), (.137, .18), (.211, .12), (.29, .08)):
        k = int(dly * sr)
        rev[k:] += out[:-k] * g
    out = out + rev
    out *= np.clip((DUR - T) / 1.2, 0, 1) ** .7
    out /= max(1e-6, np.max(np.abs(out))) / .89
    st = np.stack([out, out], 1)
    with wave.open(str(path), "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(sr)
        w.writeframes((st * 32767).astype(np.int16).tobytes())


def make(out, W, H, crf=23):
    facts = site_facts()
    out = Path(out)
    out.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as td:
        wav = Path(td) / "a.wav"
        audio(wav)
        cmd = ["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS),
               "-i", "-", "-i", str(wav), "-c:v", "libx264", "-preset", "slow", "-crf", str(crf), "-pix_fmt", "yuv420p",
               "-tune", "animation", "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", "-shortest",
               "-metadata", "title=AO17", "-metadata", "copyright=© 2026 AO17 командасы", str(out)]
        p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
        frames = [(i / FPS, W, H, facts) for i in range(int(DUR * FPS))]
        with Pool(int(os.environ.get("PROMO_JOBS", os.cpu_count() or 2))) as pool:
            for i, img in enumerate(pool.imap(render, frames, chunksize=4)):
                p.stdin.write(img.tobytes())
                if i % 60 == 0:
                    print(f"  {i / FPS:5.1f} с", file=sys.stderr)
        p.stdin.close()
        if p.wait():
            raise SystemExit("ffmpeg қатемен аяқталды")
    print(f"{out.relative_to(ROOT) if out.is_relative_to(ROOT) else out}: {out.stat().st_size / 1e6:.1f} MB")


def main(argv):
    if argv[:1] == ["--still"]:
        t, path = float(argv[1]), argv[2]
        W, H = (1080, 1920) if "--vertical" in argv else (1920, 1080)
        render((t, W, H, site_facts())).save(path)
        return
    if argv[:1] == ["--vertical"]:
        make(argv[1], 1080, 1920)
        return
    make(OUT, 1920, 1080)
    render((7.9, 1920, 1080, site_facts())).convert("RGB").resize((1280, 720), Image.LANCZOS).save(POSTER, quality=84, optimize=True, progressive=True)
    print(POSTER.relative_to(ROOT))


if __name__ == "__main__":
    main(sys.argv[1:])
