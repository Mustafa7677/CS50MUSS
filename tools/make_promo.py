#!/usr/bin/env python3
# © 2026 AO17 командасы. All Rights Reserved.
"""AO17 промо-ролигі: 30 секундтық қысқа бейне (MP4), сайтқа да, әлеуметтік желіге де.

«Шақыру» фильмі (film/) - Алаш 1917 туралы баяу кіріспе. Промо-ролик одан бөлек: жылдам, ырғақты, әлеуметтік желіге арналған.
Құрылымы «ілмек + 5 себеп + шарықтау» (музыка 120 BPM, әр кесу соқпаға түседі):
  0-2.5   ілмек: «34 АКАДЕМИЯ» / «ҚАЗАҚ ТІЛІНДЕ» / «ТЕГІН» / «Сенбейсің бе?» / «5 себеп. Соңына дейін қара.»
  2.5-7   01 Бір сайтта бәрі: 34 академия атауы үдей ағады (тізім - tools/academy/registry.py)
  7-11.5  02 Код браузерде: Python жазылып, іске қосылады, «✓ ДҰРЫС» мөрі
  11.5-16 03 Бәрі дайын: дайын сабақ, автотексерілетін тапсырма, тест сұрағы (index.html ішіндегі <!--n:...--> белгілері)
  16-20.5 04 Мұғалімге де: сынып, тапсырма, нәтиже, мектептерге тегін пилот (README.md-дегі жабық платформа)
  20.5-25 05 Ең бастысы: оқушыға 0 ₸, тіркелусіз; шарықтау, қараңғы сәт
  25-30   түсу: шаңырақ ашылады, AO17 логотипі, «Бүгін баста», сайт мекенжайы
Ойдан шығарылған сан жоқ: бәрі сайттың өз дерегінен алынады.

Кадрлар Pillow-мен 2 есе үлкен салынып, кішірейтіледі (жиектер тегіс); соққыларда камера секіреді, сілкінеді, түс
ажырайды, ауысуда жылдам бұлыңғырлану. Дыбыс numpy-мен синтезделеді: домбыраға ұқсас шертпе (Karplus-Strong), барабан,
суб-бас, шарықтау мен түсу; бөтен музыка не дыбыс файлы жоқ. Бейнені ffmpeg (libx264 + AAC) жинайды.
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
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
sys.path.insert(0, str(ROOT / "tools" / "academy"))

OUT = ROOT / "assets/video/ao17-promo.mp4"
POSTER = ROOT / "assets/video/ao17-promo-poster.jpg"
FPS = 30
DUR = 30.0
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

    def fit(self, s, kind, size, maxw):
        w = self.tw(s, kind, size)
        return size if w <= maxw else size * maxw / w

    def gtext(self, x, y, s, kind, size, color, a=1.0, anchor="mm"):
        """Жазудың жарқырауы (ширек өлшемді қабатқа)."""
        if a > .003:
            self.gd.text((x / 4, y / 4), s, font=F(kind, size * self.u / 4), fill=rgba(color, a), anchor=anchor)

    def outline(self, x, y, s, kind, size, color, a, w=3):
        """Тек контурымен жазылған үлкен сан."""
        if a <= .003:
            return
        f, sw = F(kind, size * self.u), max(1, int(w * self.u))
        l, tp, r, b = self.d.textbbox((x, y), s, font=f, anchor="mm", stroke_width=sw)
        l, tp, r, b = int(l) - 2, int(tp) - 2, int(r) + 2, int(b) + 2
        m1 = Image.new("L", (r - l, b - tp), 0)
        ImageDraw.Draw(m1).text((x - l, y - tp), s, font=f, fill=255, anchor="mm", stroke_width=sw, stroke_fill=255)
        m2 = Image.new("L", m1.size, 0)
        ImageDraw.Draw(m2).text((x - l, y - tp), s, font=f, fill=255, anchor="mm")
        m = ImageChops.subtract(m1, m2).point(lambda v: int(v * a))
        self.img.paste(Image.new("RGB", m.size, color), (l, tp), m)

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
        arr += ga[..., :3] * (ga[..., 3:] / 255.0) * 1.4 * (1 - arr / 255.0) ** 2  # жарқырау: ашық жерге аз қосылады (түс сақталады)
        return Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), "RGB").reduce(SS)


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
    return [rng.normal(0, 2.4, (size[1], size[0], 1)).astype(np.int16) for _ in range(6)]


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


# ---------- ырғақ: 120 BPM, бір соқпа 0.5 с; әр соққы (HIT) кадрды сілкіп, жарқ еткізеді ----------

HITS = [(0.0, 1.0), (0.5, .65), (1.0, .95), (1.5, .55), (2.0, .7),
        (2.5, .6), (6.0, .9),
        (7.0, .6), (8.9, .45), (9.5, .9),
        (11.5, .6), (12.0, .75), (13.3, .75), (14.6, .75), (15.5, .55),
        (16.0, .6), (16.5, .45), (17.3, .45), (18.1, .45), (19.1, .75),
        (20.5, .6), (21.0, 1.0), (25.0, 1.3)]
WHIPS = [2.5, 7.0, 11.5, 13.3, 14.6, 16.0, 20.5]
REASONS = [(2.5, 7.0, "Бір сайтта бәрі"), (7.0, 11.5, "Код браузерде"), (11.5, 16.0, "Бәрі дайын"),
           (16.0, 20.5, "Мұғалімге де"), (20.5, 25.0, "Ең бастысы")]
DROP = 25.0
BLUE = (124, 196, 255)


def hit(t, decay=9.0, only=0.0):
    return sum(s * math.exp(-(t - h) * decay) for h, s in HITS if 0 <= t - h < 1.5 and s >= only)


def slam(fr, x, y, s, kind, size, color, t0, a=1.0, maxw=None, glow=0.0, anchor="mm", dur=.16, over=.45):
    k = pr(fr.t, t0, t0 + dur)
    if k <= 0:
        return 0
    if maxw:
        size = fr.fit(s, kind, size, maxw)
    sc = 1 + over * (1 - ease(k))
    al = a * ease(pr(fr.t, t0, t0 + .05))
    fr.text(x, y, s, kind, size * sc, color, al, anchor)
    if glow:
        fr.gtext(x, y, s, kind, size * sc, color, al * glow, anchor)
    return size


@lru_cache(maxsize=1)
def dust():
    return np.random.default_rng(34).uniform(0, 1, (70, 5))


def particles(fr, a=1.0, speed=1.0, col=GOLD):
    t = fr.t
    for x, y, sp, sz, ph in dust():
        yy = (y - t * (.015 + .05 * sp) * speed) % 1.1 - .05
        X = (x + .012 * math.sin(t * 1.3 + ph * 6)) * fr.W
        Y = yy * fr.H
        r = (1.2 + 3.2 * sz) * fr.u
        al = a * (.18 + .45 * sz) * (.6 + .4 * math.sin(t * 3 + ph * 9))
        fr.d.ellipse([X - r, Y - r, X + r, Y + r], fill=rgba(col, al))
        fr.gd.ellipse([(X - 3 * r) / 4, (Y - 3 * r) / 4, (X + 3 * r) / 4, (Y + 3 * r) / 4], fill=rgba(col, al * .7))


def burst(fr, cx, cy, t0, n=90, R=1000, seed=1, col=GOLD, life=1.4):
    k = pr(fr.t, t0, t0 + life)
    if k <= 0 or k >= 1:
        return
    rng = np.random.default_rng(seed)
    ang, sp, sz = rng.uniform(0, 2 * math.pi, n), rng.uniform(.2, 1, n), rng.uniform(1, 4.5, n)
    e, e0 = 1 - (1 - k) ** 3, 1 - (1 - max(0, k - .04)) ** 3
    for i in range(n):
        c, s = math.cos(ang[i]), math.sin(ang[i])
        d, d0 = R * fr.u * sp[i] * e, R * fr.u * sp[i] * e0
        X, Y = cx + c * d, cy + s * d + 160 * fr.u * k * k
        X0, Y0 = cx + c * d0, cy + s * d0 + 160 * fr.u * max(0, k - .04) ** 2
        al = (1 - k) ** 1.3
        fr.line([(X0, Y0), (X, Y)], col, al * .9, sz[i] * .8, glow=.8)
        r = sz[i] * fr.u
        fr.d.ellipse([X - r, Y - r, X + r, Y + r], fill=rgba((255, 236, 170), al))


def rot_pts(pts, cx, cy, ang):
    c, s = math.cos(ang), math.sin(ang)
    return [(cx + x * c - y * s, cy + x * s + y * c) for x, y in pts]


def horn_ring(fr, cx, cy, R, n, ang, a, s, col=GOLD2, w=2.0):
    if a <= .003:
        return
    base = horn_paths(0, 0, s)
    for i in range(n):
        th = ang + 2 * math.pi * i / n
        hx, hy = cx + R * math.cos(th), cy + R * math.sin(th)
        for p in base:
            fr.line(rot_pts(p, hx, hy, th + math.pi / 2), col, a, w, glow=.35)


def shanyrak(fr, cx, cy, R, k, a, spin=0.0, rays=0.0, w=5):
    """Шаңырақ: шеңбер, күлдіреуіш, уықтар. k - сызылу үлесі, rays - уықтардың ұзындығы."""
    if a <= .003:
        return
    for rr, ww in ((R, w), (R * .92, w * .5)):
        n = 120
        pts = [(cx + rr * math.cos(spin - math.pi / 2 + 2 * math.pi * i / n), cy + rr * math.sin(spin - math.pi / 2 + 2 * math.pi * i / n))
               for i in range(n + 1)]
        fr.line(partial(pts, k), GOLD2, a, ww, glow=.9)
    Rp = R * .9
    kk = ease(pr(k, .45, 1))
    for o in (-.41, -.155, .155, .41):
        h = math.sqrt(max(0, 1 - o * o)) * Rp * kk
        for p in ([(-h, o * Rp), (h, o * Rp)], [(o * Rp, -h), (o * Rp, h)]):
            fr.line(rot_pts(p, cx, cy, spin), GOLD, a, w * .7, glow=.6)
    if rays > 0:
        for i in range(36):
            ang = spin + 2 * math.pi * i / 36
            r0, r1 = R * 1.06, R * (1.06 + rays * (.8 + .4 * ((i * 7) % 5) / 4))
            fr.line([(cx + r0 * math.cos(ang), cy + r0 * math.sin(ang)), (cx + r1 * math.cos(ang), cy + r1 * math.sin(ang))],
                    GOLD2, a * .8, w * .55, glow=.4)


# ---------- «5 себеп» жолағы мен белгісі ----------

def progress(fr):
    t, u = fr.t, fr.u
    a = ease(pr(t, 2.0, 2.3)) * (1 - pr(t, 26.0, 26.6))
    if a <= 0 or 24.85 <= t < DROP:
        return
    y = fr.H * (.045 if not fr.V else .06)
    x0, x1 = fr.W * .06, fr.W * .94
    gap = 12 * u
    sw = (x1 - x0 - 4 * gap) / 5
    drop = t >= DROP
    for i, (a0, a1, _) in enumerate(REASONS):
        xs = x0 + i * (sw + gap)
        k = 1.0 if drop else pr(t, a0, a1)
        fr.rrect([xs, y, xs + sw, y + 7 * u], 4, fill=(255, 255, 255, 60), a=a)
        if k > 0:
            col = GOLD if not drop else mix(GOLD, (255, 240, 190), .5 + .5 * math.sin(t * 12))
            fr.rrect([xs, y, xs + sw * k, y + 7 * u], 4, fill=col + (255,), a=a)
            if 0 < k < 1:
                fr.gd.ellipse([(xs + sw * k - 10 * u) / 4, (y - 6 * u) / 4, (xs + sw * k + 10 * u) / 4, (y + 13 * u) / 4], fill=rgba(GOLD, a))


def reason_frame(fr, i):
    """Себептің артқы фоны: үлкен контур сан; басында ортада сан мен атау, кейін жоғарғы бұрышта белгі."""
    t, u = fr.t, fr.u
    t0, t1, title = REASONS[i]
    num = f"0{i + 1}"
    bx, by = (fr.W * .83, fr.H * .62) if not fr.V else (fr.W * .5, fr.H * .83)
    fr.outline(bx + 40 * u * math.sin(t * .7), by, num, "black", 640 if not fr.V else 520, GOLD2, .13 * ease(pr(t, t0 + .4, t0 + .9)), 3)
    if t < t0 + .5:
        cy = fr.H * (.42 if not fr.V else .42)
        slam(fr, fr.W / 2, cy, num, "black", 260, GOLD, t0, glow=.6, over=.6)
        slam(fr, fr.W / 2, cy + 190 * u, title, "black", 86, INK, t0 + .1, maxw=fr.W * .88)
        return False
    ty = fr.H * (.045 if not fr.V else .06) + 56 * u
    a = ease(pr(t, t0 + .5, t0 + .7))
    x = fr.W * .06
    fr.text(x, ty, num, "black", 34, GOLD, a, anchor="lm")
    fr.text(x + fr.tw(num, "black", 34) + 16 * u, ty, title, "semi", 30, INK, a * .9, anchor="lm")
    return True


# ---------- сахналар ----------

def s_hook(fr):
    t, u, W, H = fr.t, fr.u, fr.W, fr.H
    V = fr.V
    cy = H * (.42 if not V else .4)
    if t < .5:
        slam(fr, W / 2, cy - 30 * u, "34", "black", 470 if not V else 430, GOLD, 0, glow=.7, over=.7)
        slam(fr, W / 2, cy + 250 * u, "АКАДЕМИЯ", "black", 120, INK, .06, maxw=W * .86)
        return GOLD, .16
    if t < 1.0:
        slam(fr, W / 2, cy - 110 * u, "ҚАЗАҚ", "black", 230, INK, .5, maxw=W * .88)
        slam(fr, W / 2, cy + 120 * u, "ТІЛІНДЕ", "black", 230, GOLD, .56, maxw=W * .88, glow=.5)
        return GOLD, .12
    if t < 1.5:
        fr.d.rectangle([0, 0, W, H], fill=GOLD + (255,))
        for i in range(-3, 4):  # алтын беттегі әлсіз жарық жолақтар
            x = W / 2 + i * 260 * u + (t - 1) * 500 * u
            fr.d.polygon([(x, 0), (x + 90 * u, 0), (x - 300 * u, H), (x - 390 * u, H)], fill=(255, 214, 80, 90))
        slam(fr, W / 2, cy - 20 * u, "ТЕГІН", "black", 330, (22, 17, 6), 1.0, maxw=W * .84, over=.6)
        fr.text(W / 2, cy + 200 * u, "оқушыға · тіркелусіз", "bold", 52, (40, 30, 8), ease(pr(t, 1.12, 1.25)))
        return GOLD, 0.0
    if t < 2.0:
        slam(fr, W / 2, cy, "Сенбейсің бе?", "black", 150, INK, 1.5, maxw=W * .88)
        return GOLD, .1
    slam(fr, W / 2, cy - 40 * u, "5 себеп.", "black", 190, GOLD, 2.0, glow=.6, maxw=W * .88)
    slam(fr, W / 2, cy + 130 * u, "Соңына дейін қара.", "bold", 66, INK, 2.12, maxw=W * .88)
    return GOLD, .12


def acad_times(n):
    return [3.0 + 3.0 * (i / n) ** .62 for i in range(n)]


def s_r1(fr, facts):
    t, u, W, H = fr.t, fr.u, fr.W, fr.H
    acads = facts["acads"]
    n = len(acads)
    cy = H * (.44 if not fr.V else .42)
    if t < 6.0:
        times = acad_times(n)
        i = max(j for j in range(n) if times[j] <= t)
        name, col = acads[i]
        acc = hexrgb(col)
        for back_i in (1, 2, 3):  # алдыңғылары жоғары ағып кетеді
            j = i - back_i
            if j >= 0:
                fr.text(W / 2, cy - (80 + 70 * back_i) * u, acads[j][0], "bold", 46, INK, .22 / back_i)
        size = slam(fr, W / 2, cy, name, "black", 118 if not fr.V else 104, INK, times[i], maxw=W * .86, dur=.07, over=.25)
        fr.gtext(W / 2, cy, name, "black", size, acc, .9)
        lw = fr.tw(name, "black", size) / 2 * ease(pr(t, times[i], times[i] + .12))
        fr.line([(W / 2 - lw, cy + 92 * u), (W / 2 + lw, cy + 92 * u)], acc, 1, 6, glow=1)
        fr.text(W / 2, cy + 170 * u, f"{i + 1:02d} / {n}", "monob", 52, GOLD, 1)
        dots(fr, cy + 290 * u, i, acads)
        return acc, .2
    k = pr(t, 6.0, 6.6)
    shanyrak(fr, W / 2, cy, 330 * u, ease(k), .35, spin=t * .25, rays=.35 * ease(pr(t, 6.2, 6.9)), w=4)
    slam(fr, W / 2, cy - 10 * u, f"{n} академия", "black", 190, GOLD, 6.0, maxw=W * .9, glow=.6, over=.55)
    slam(fr, W / 2, cy + 150 * u, "бір шаңырақ астында", "semi", 60, INK, 6.15, maxw=W * .9)
    dots(fr, cy + 290 * u, n - 1, acads, flash=1 - pr(t, 6.0, 6.8))
    return GOLD, .18


def dots(fr, y, i, acads, flash=0.0):
    n = len(acads)
    span = fr.W * (.7 if not fr.V else .86)
    x0 = fr.W / 2 - span / 2
    for j in range(n):
        x = x0 + span * j / (n - 1)
        r = 6 * fr.u * (1.35 if j == i else 1)
        if j <= i:
            c = mix(hexrgb(acads[j][1]), (255, 255, 255), flash * .6)
            fr.d.ellipse([x - r, y - r, x + r, y + r], fill=rgba(c, 1))
            fr.gd.ellipse([(x - 2 * r) / 4, (y - 2 * r) / 4, (x + 2 * r) / 4, (y + 2 * r) / 4], fill=rgba(c, .5 + flash * .5))
        else:
            fr.d.ellipse([x - r, y - r, x + r, y + r], outline=rgba(BORDER, 1), width=max(1, int(2 * fr.u)))


CODE = [[("аты", "id"), (" = ", "op"), ('"Төлеген"', "str")],
        [("print", "fn"), ("(", "op"), ('f"Сәлем, {аты}!"', "str"), (")", "op")]]
SYN = {"id": (232, 232, 232), "op": (160, 160, 160), "str": (255, 207, 102), "fn": BLUE}


def stamp_img(u, s):
    """Үлкен «✓ ДҰРЫС» мөрі (бұрып қойылады)."""
    f = F("black", 112 * u * s)
    tw_ = ImageDraw.Draw(Image.new("L", (1, 1))).textlength("✓ ДҰРЫС", font=f)
    w, h = int(tw_ + 120 * u * s), int(190 * u * s)
    im = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([6 * u, 6 * u, w - 6 * u, h - 6 * u], radius=int(30 * u * s), fill=(14, 46, 31, 235), outline=OK + (255,),
                        width=max(2, int(9 * u * s)))
    d.text((w / 2, h / 2 + 4 * u * s), "✓ ДҰРЫС", font=f, fill=OK + (255,), anchor="mm")
    return im


def s_r2(fr):
    t, u, W, H = fr.t, fr.u, fr.W, fr.H
    if not fr.V:
        box0 = [W * .2, H * .2, W * .8, H * .72]
    else:
        box0 = [W * .06, H * .25, W * .94, H * .55]
    pop = back(pr(t, 7.5, 7.75), 1.4)
    sc = .85 + .15 * pop
    cx, cy = (box0[0] + box0[2]) / 2, (box0[1] + box0[3]) / 2
    box = [cx + (box0[0] - cx) * sc, cy + (box0[1] - cy) * sc, cx + (box0[2] - cx) * sc, cy + (box0[3] - cy) * sc]
    ka = ease(pr(t, 7.5, 7.62))
    fr.rrect(box, 26, fill=(15, 15, 15, 252), outline=(80, 80, 80), a=ka, w=2)
    hb = box[1] + 76 * u
    fr.d.line([(box[0], hb), (box[2], hb)], fill=rgba((60, 60, 60), ka), width=max(1, int(2 * u)))
    for i, c in enumerate(((255, 95, 86), (255, 189, 46), (39, 201, 63))):
        x = box[0] + (38 + i * 32) * u
        fr.d.ellipse([x - 9 * u, box[1] + 29 * u, x + 9 * u, box[1] + 47 * u], fill=rgba(c, ka))
    fr.text(box[0] + 156 * u, box[1] + 38 * u, "AO17 · Python", "med", 26, MUTED, ka, anchor="lm")
    press = pr(t, 8.75, 8.9) - pr(t, 8.95, 9.1)
    bw, bh = 236 * u, 54 * u
    bx, by = box[2] - bw - 26 * u, box[1] + 11 * u
    fr.rrect([bx, by + 3 * u * press, bx + bw, by + bh + 3 * u * press], 14, fill=mix(GOLD, (255, 236, 160), press) + (255,), a=ka)
    fr.text(bx + bw / 2, by + bh / 2 + 3 * u * press, "▶ Іске қосу", "bold", 26, (28, 24, 12), ka)
    if press > 0:
        fr.gd.rounded_rectangle([bx / 4, by / 4, (bx + bw) / 4, (by + bh) / 4], radius=3, fill=rgba(GOLD, press))
    fs = 44 if not fr.V else 40
    lx, ly, lh = box[0] + 44 * u, hb + 80 * u, 72 * u
    total = sum(len(s) for line in CODE for s, _ in line)
    typed = int(cl((t - 7.62) / .028, 0, total))
    cnt = 0
    for li, line in enumerate(CODE):
        fr.text(lx, ly + li * lh, str(li + 1), "mono", fs * .75, (90, 90, 90), ka, anchor="lm")
        x = lx + 54 * u
        for s, kind in line:
            vis = s[:max(0, typed - cnt)]
            cnt += len(s)
            if vis:
                fr.text(x, ly + li * lh, vis, "mono", fs, SYN[kind], ka, anchor="lm")
                x += fr.tw(vis, "mono", fs)
            if typed < cnt:
                break
        if typed < cnt or (li == len(CODE) - 1 and t < 8.8):
            if typed < total or int(t * 4) % 2 == 0:
                fr.d.rectangle([x + 3 * u, ly + li * lh - 24 * u, x + 7 * u, ly + li * lh + 24 * u], fill=rgba(GOLD, ka))
            break
    oy = ly + 2.5 * lh
    oa = ka * ease(pr(t, 9.05, 9.2))
    fr.d.line([(box[0] + 34 * u, oy - 34 * u), (box[2] - 34 * u, oy - 34 * u)], fill=rgba((55, 55, 55), oa), width=max(1, int(2 * u)))
    fr.text(lx, oy + 10 * u, "$", "mono", fs, (110, 110, 110), oa, anchor="lm")
    fr.text(lx + 44 * u, oy + 10 * u, "Сәлем, Төлеген!", "monob", fs, INK, oa, anchor="lm")
    k = pr(t, 9.5, 9.64)
    if k > 0:
        s = 1.9 - .9 * ease(k)
        im = stamp_img(u, 1.0).rotate(8, resample=Image.BICUBIC, expand=True)
        if s != 1:
            im = im.resize((int(im.width * s), int(im.height * s)), Image.BILINEAR)
        px, py = (box[2] - im.width / 2 - 30 * u, box[3] - im.height / 2 - 10 * u) if not fr.V else (W / 2, box[3] + 40 * u)
        if not fr.V:
            px = min(px, box[2] - im.width / 2 + 60 * u)
        al = np.asarray(im, dtype=np.float32)
        al[..., 3] *= ease(k)
        im = Image.fromarray(al.astype(np.uint8), "RGBA")
        fr.img.paste(im, (int(px - im.width / 2), int(py - im.height / 2)), im)
        g = 1 - pr(t, 9.6, 10.6)
        fr.gd.ellipse([(px - 300 * u) / 4, (py - 120 * u) / 4, (px + 300 * u) / 4, (py + 120 * u) / 4], fill=rgba(OK, g * .55))
    yc = H * (.83 if not fr.V else .7)
    slam(fr, W / 2, yc, "Орнатусыз.", "black", 66, INK, 10.0, maxw=W * .88)
    slam(fr, W / 2, yc + 78 * u, "Жауабын сайт бірден тексереді.", "semi", 42, MUTED, 10.15, maxw=W * .88, over=.2)
    return OK, .06 + .1 * (1 - pr(t, 9.5, 10.5)) * float(t >= 9.5)


def s_r3(fr, facts):
    t, u, W, H = fr.t, fr.u, fr.W, fr.H
    cy = H * (.43 if not fr.V else .42)
    items = [(12.0, facts["lect"], "дайын сабақ"), (13.3, facts["tasks"], "автотексерілетін тапсырма"), (14.6, facts["quiz"], "тест сұрағы")]
    if t >= 15.5:
        slam(fr, W / 2, cy - 30 * u, "Бәрі қазақ тілінде.", "black", 130, INK, 15.5, maxw=W * .9)
        rec = "  ·  ".join(f"{v:,}".replace(",", " ") for _, v, _ in items)
        fr.text(W / 2, cy + 110 * u, rec, "bold", 48, GOLD2, ease(pr(t, 15.62, 15.8)))
        return GOLD, .12
    for t0, val, lab in reversed(items):
        if t >= t0:
            k = pr(t, t0, t0 + .32)
            v = int(round(val * ease(k)))
            num = f"{v:,}".replace(",", " ")
            size = fr.fit(f"{val:,}".replace(",", " "), "black", 320, W * .9)
            punch = 1 + .14 * math.exp(-(t - t0 - .32) * 9) * float(k >= 1)
            fr.text(W / 2, cy, num, "black", size * punch, GOLD, ease(pr(t, t0, t0 + .05)))
            fr.gtext(W / 2, cy, num, "black", size * punch, GOLD, .55)
            slam(fr, W / 2, cy + 210 * u, lab, "bold", 70, INK, t0 + .12, maxw=W * .9, over=.25)
            return GOLD, .14
    return GOLD, .1


SCHOOL3 = ["Сынып аш.", "Тапсырма бер.", "Нәтижені көр."]


def s_r4(fr):
    t, u, W, H = fr.t, fr.u, fr.W, fr.H
    ys = (.3, .44, .58) if not fr.V else (.36, .46, .56)
    for i, s in enumerate(SCHOOL3):
        t0 = 16.5 + .8 * i
        if t < t0:
            continue
        y = H * ys[i]
        size = fr.fit(s, "black", 112, W * .7)
        dim = 1 - .45 * pr(t, t0 + .8, t0 + 1.1) * float(i < 2)
        sl = (1 - ease(pr(t, t0, t0 + .18))) * 260 * u
        tw_ = fr.tw(s, "black", size)
        x = W / 2 - tw_ / 2 + 50 * u + sl
        bx = x - 110 * u
        ka = ease(pr(t, t0, t0 + .06))
        fr.rrect([bx, y - 38 * u, bx + 76 * u, y + 38 * u], 18, fill=(48, 38, 8, 255), outline=BLUE if i < 2 else GOLD, a=ka * dim, w=3)
        fr.text(bx + 38 * u, y, str(i + 1), "black", 40, BLUE if i < 2 else GOLD, ka * dim)
        fr.text(x, y, s, "black", size, INK, ka * dim, anchor="lm")
    if t >= 19.1:
        k = pr(t, 19.1, 19.28)
        s = 1.5 - .5 * back(k, 1.3)
        y = H * (.78 if not fr.V else .7)
        txt = "Мектептерге тегін пилот"
        fs = fr.fit(txt, "black", 64, W * .78) * s
        w = fr.tw(txt, "black", fs) + 90 * u * s
        h = 116 * u * s
        a = ease(pr(t, 19.1, 19.16))
        fr.rrect([W / 2 - w / 2, y - h / 2, W / 2 + w / 2, y + h / 2], 58, fill=GOLD + (255,), a=a)
        fr.text(W / 2, y + 2 * u, txt, "black", fs, (24, 18, 6), a)
        g = .3 + .25 * math.sin(t * 6)
        fr.gd.rounded_rectangle([(W / 2 - w / 2) / 4, (y - h / 2) / 4, (W / 2 + w / 2) / 4, (y + h / 2) / 4], radius=12, fill=rgba(GOLD, a * g))
    return BLUE if t < 19.1 else GOLD, .12


def s_r5(fr):
    t, u, W, H = fr.t, fr.u, fr.W, fr.H
    cy = H * (.4 if not fr.V else .38)
    out = 1 - pr(t, 24.1, 24.5)
    burst(fr, W / 2, cy, 21.0, n=110, R=1100, seed=7)
    if t >= 21.0:
        k = pr(t, 21.0, 21.2)
        s = 2.2 - 1.2 * ease(k)
        fr.text(W / 2, cy, "0 ₸", "black", 400 * s, GOLD, ease(pr(t, 21.0, 21.05)) * out)
        fr.gtext(W / 2, cy, "0 ₸", "black", 400 * s, GOLD, .6 * out)
    slam(fr, W / 2, cy + 260 * u, "оқушыға", "black", 100, INK, 21.7, a=out)
    slam(fr, W / 2, cy + 380 * u, "Тіркелусіз бастайсың.", "bold", 52, INK, 22.3, a=out, maxw=W * .9, over=.25)
    slam(fr, W / 2, cy + 455 * u, "Прогресс өзіңде сақталады.", "med", 38, MUTED, 22.9, a=out, maxw=W * .9, over=.15)
    # шарықтау: уықтар ортаға жиналады
    k = pr(t, 23.3, 24.85)
    if k > 0:
        n = 48
        for i in range(n):
            ang = 2 * math.pi * i / n + t * .4
            R0 = max(W, H) * (1.0 - .85 * ease(k)) + (i % 3) * 40 * u
            R1 = R0 + (160 + 260 * k) * u
            fr.line([(W / 2 + R0 * math.cos(ang), cy + R0 * math.sin(ang)), (W / 2 + R1 * math.cos(ang), cy + R1 * math.sin(ang))],
                    GOLD, .25 + .7 * k, 3 + 3 * k, glow=.9)
        g = 60 * u + 340 * u * k ** 2
        fr.gd.ellipse([(W / 2 - g) / 4, (cy - g) / 4, (W / 2 + g) / 4, (cy + g) / 4], fill=rgba((255, 220, 130), .8 * pr(t, 24.1, 24.8) ** 2))
    return GOLD, .16 + .2 * k


@lru_cache(maxsize=1)
def logo_img():
    return Image.open(ROOT / "assets/img/brand/ao17-logo-light.png").convert("RGBA")


def s_final(fr):
    t, u, W, H = fr.t, fr.u, fr.W, fr.H
    cy = H * (.3 if not fr.V else .33)
    e = ease(pr(t, DROP, DROP + .8))
    horn_ring(fr, W / 2, cy, (430 if not fr.V else 380) * u * (.6 + .4 * e), 14, t * .18, .22 * e, 30 * u, w=2.5)
    shanyrak(fr, W / 2, cy, (300 if not fr.V else 270) * u * (.5 + .5 * e), 1, .32, spin=-t * .12, rays=.15 + .55 * e, w=4)
    burst(fr, W / 2, cy, DROP, n=140, R=1300, seed=17, life=1.8)
    k = pr(t, DROP, DROP + .22)
    s = 1.35 - .35 * ease(k)
    lw = (820 if not fr.V else 860) * u * s
    lg = logo_img()
    lh = lw * lg.height / lg.width
    im = lg.resize((int(lw), int(lh)), Image.LANCZOS)
    fr.img.paste(im, (int(W / 2 - lw / 2), int(cy - lh / 2)), im)
    y = cy + lh / 2 + (80 if not fr.V else 150) * u
    fr.text(W / 2, y, "Қазақ тіліндегі тегін оқу платформасы", "semi", 44 if not fr.V else 40, INK, ease(pr(t, 25.5, 25.75)))
    slam(fr, W / 2, y + 140 * u, "Бүгін баста", "black", 120, GOLD, 26.2, maxw=W * .88, glow=.6)
    pa = ease(pr(t, 26.8, 27.0))
    url = "mustafa7677.github.io/CS50MUSS"
    fs = fr.fit(url, "bold", 42, W * .74)
    pulse = 1 + .03 * math.sin((t - 26.8) * 2 * math.pi) * float(t > 27.2)
    w = (fr.tw(url, "bold", fs) + 80 * u) * pulse
    h = 88 * u * pulse
    py = y + 300 * u
    fr.rrect([W / 2 - w / 2, py - h / 2, W / 2 + w / 2, py + h / 2], 44, fill=(255, 255, 255, 255), a=pa)
    fr.text(W / 2, py, url, "bold", fs * pulse, (22, 18, 10), pa)
    fr.gd.rounded_rectangle([(W / 2 - w / 2) / 4, (py - h / 2) / 4, (W / 2 + w / 2) / 4, (py + h / 2) / 4], radius=12,
                            fill=rgba(GOLD, pa * (.35 + .25 * math.sin(t * 5))))
    fr.text(W / 2, py + 110 * u, "34 академия · бір шаңырақ", "med", 32, GOLD2, ease(pr(t, 27.4, 27.7)))
    return GOLD, .22 * e


# ---------- кадр және соңғы өңдеу ----------

@lru_cache(maxsize=2)
def radial(W, H):
    y = np.linspace(-1, 1, H, dtype=np.float32)[:, None] * (H / max(W, H))
    x = np.linspace(-1, 1, W, dtype=np.float32)[None, :] * (W / max(W, H))
    return np.exp(-(x ** 2 + (y + .08) ** 2) / .42)[..., None]


def hblur(a, L):
    if L < 2:
        return a
    c = np.cumsum(np.pad(a, ((0, 0), (L, 0), (0, 0)), mode="edge"), axis=1, dtype=np.float32)
    return (c[:, L:] - c[:, :-L]) / L


def post(img, t, tint):
    W, H = img.size
    arr = np.asarray(img, dtype=np.float32)
    col, strength = tint
    if strength > 0:
        arr = arr + radial(W, H) * np.array(col, np.float32) * strength * (1 - arr / 255.0) ** 2
    f = sum(s * .6 * math.exp(-(t - h) * 13) for h, s in HITS if 0 <= t - h < .6 and s >= .75)
    if f > 0:
        arr = arr + (np.array([255, 236, 190], np.float32) - arr) * min(.8, f)
    w = max([1 - abs(t - x) / .1 for x in WHIPS] + [0])
    if w > 0:
        arr = hblur(arr, int(w * 110 * W / 1920))
    hh = hit(t, 11)
    ca = int(round(9 * min(1.2, hh) * W / 1920))
    if ca:
        arr[..., 0] = np.roll(arr[..., 0], ca, axis=1)
        arr[..., 2] = np.roll(arr[..., 2], -ca, axis=1)
    img = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), "RGB")
    # камера: баяу жақындау, соққыда секіріп, сілкінеді
    seg = max([a for a in [0, 2.5, 7.0, 11.5, 16.0, 20.5, DROP] if a <= t])
    z = 1 + .025 * pr(t, seg, seg + 4.5) + .05 * hit(t, 10)
    if 23.0 <= t < DROP:
        z += .1 * ease(pr(t, 23.0, 24.85)) ** 2
    amp = 16 * hit(t, 12) * W / 1920
    dx, dy = amp * math.sin(t * 97), amp * math.cos(t * 83)
    z += 2.2 * (abs(dx) + abs(dy)) / min(W, H)
    cx, cy = W / 2, H / 2
    img = img.transform((W, H), Image.AFFINE, (1 / z, 0, cx - cx / z + dx, 0, 1 / z, cy - cy / z + dy), resample=Image.BICUBIC)
    a = np.asarray(img, dtype=np.int16) + grain((W, H))[0]  # дән камерадан кейін, экранда тұрақты: файл жеңіл болады
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), "RGB")


def render(args):
    t, W, H, facts = args
    if 24.85 <= t < DROP:  # түсер алдындағы қараңғы сәт
        return Image.new("RGB", (W, H), (0, 0, 0))
    fr = Frame(W, H, t)
    gold_card = 1.0 <= t < 1.5
    if not gold_card:
        particles(fr, .9, 1 + 4 * pr(t, 23, 24.8))
    if t < 2.5:
        tint = s_hook(fr)
    elif t < DROP:
        i = max(j for j, r in enumerate(REASONS) if r[0] <= t)
        if not reason_frame(fr, i):
            tint = (GOLD, .14)
        else:
            tint = (s_r1(fr, facts) if i == 0 else s_r2(fr) if i == 1 else s_r3(fr, facts) if i == 2 else s_r4(fr) if i == 3 else s_r5(fr))
    else:
        tint = s_final(fr)
    progress(fr)
    img = post(fr.finish(), t, tint)
    if t > DUR - .45:
        img = Image.eval(img, lambda v, f=1 - pr(t, DUR - .45, DUR): int(v * f))
    return img


# ---------- дыбыс ----------

def audio(path, sr=44100):
    n = int(sr * (DUR + .3))
    out = np.zeros(n, np.float32)
    rng = np.random.default_rng(1917)
    T = np.arange(n) / sr

    def add(sig, t0, g=1.0):
        i = int(t0 * sr)
        j = min(n, i + len(sig))
        if 0 <= i < n:
            out[i:j] += sig[:j - i] * g

    def pluck(f, dur=1.0, bright=.5):
        N = int(sr / f)
        buf = np.convolve(rng.uniform(-1, 1, N + 4), np.ones(5) / 5, mode="valid")[:N].astype(np.float32)
        buf /= np.max(np.abs(buf)) + 1e-6
        L = int(dur * sr)
        y = np.empty(L, np.float32)
        for i in range(L):  # Karplus-Strong: домбыраға ұқсас шертпе
            y[i] = buf[i % N]
            buf[i % N] = .996 * (bright * buf[i % N] + (1 - bright) * buf[(i + 1) % N])
        return y * np.linspace(1, 0, L) ** 1.5

    def kick(g=1.0, L=.42):
        m = int(L * sr)
        tt = np.arange(m) / sr
        f = 48 + 130 * np.exp(-tt * 32)
        click = rng.normal(0, 1, m) * np.exp(-tt * 300) * .3
        return (np.sin(2 * np.pi * np.cumsum(f) / sr) * np.exp(-tt * 6.5) + click) * g

    def noise(L, decay, hp=1):
        m = int(L * sr)
        w = rng.normal(0, 1, m).astype(np.float32)
        for _ in range(hp):
            w = np.diff(w, prepend=0)
        return w / (np.max(np.abs(w)) + 1e-6) * np.exp(-np.arange(m) / sr * decay)

    def clap():
        a = noise(.25, 22, 1)
        return np.convolve(a, np.ones(3) / 3, mode="same")

    def whoosh(L=.5):
        m = int(L * sr)
        w = np.convolve(rng.normal(0, 1, m), np.ones(10) / 10, mode="same").astype(np.float32)
        return w * np.linspace(0, 1, m) ** 2

    def boom(L=2.8):
        m = int(L * sr)
        tt = np.arange(m) / sr
        f = 42 + 40 * np.exp(-tt * 6)
        return np.sin(2 * np.pi * np.cumsum(f) / sr) * np.exp(-tt * 1.3)

    K, C, Hh = kick(), clap(), noise(.06, 70, 2)
    gap = (T >= 24.85) & (T < DROP)
    # ырғақ
    for i in range(int(DUR * 2) + 1):
        t0 = i * .5
        if t0 < 23.0 or DROP <= t0 < 29.0:
            add(K, t0, .42)
        if (2.5 <= t0 < 23.0 or DROP <= t0 < 29.0) and i % 2 == 1:
            add(C, t0, .32)
        if 2.5 <= t0 < 23.0 or DROP <= t0 < 29.0:
            add(Hh, t0 + .25, .16)
            add(Hh, t0 + .375, .06)
    # барабан шиыршығы: шарықтау 23-24.85
    tt, step = 23.0, .25
    while tt < 24.8:
        add(C, tt, .14 + .3 * pr(tt, 23, 24.8))
        tt += step
        step = .25 if tt < 23.75 else .125 if tt < 24.3 else .0625
    # суб-бас: D - B♭ - F - C, әр соққыда «тыныс алады» (сайдчейн)
    prog = np.array([73.42, 58.27, 87.31, 65.41], np.float32)
    f = prog[((T // 2).astype(int)) % 4]
    ph = np.cumsum(2 * np.pi * f / sr)
    pump = 1 - .8 * np.exp(-(T % .5) * 11)
    sub = (np.sin(ph) + .25 * np.sin(2 * ph)) * pump
    sub *= np.clip(T / .05, 0, 1) * ((T < 23.0) | (T >= DROP)) * np.clip((DUR - .2 - T) / 1.2, 0, 1)
    out += .13 * sub
    # домбыра: ре минор пентатоникасы, он алтыдан бір ноталар
    D, F_, G, A_, C5, D2 = 146.83, 174.61, 196.0, 220.0, 261.63, 293.66
    riffs = [[D, D2, A_, D2, G, D2, F_, A_], [D, D2, C5, D2, A_, G, F_, G]]
    cache = {}
    for b in range(int(DUR / .25)):
        t0 = b * .25
        if not (2.0 <= t0 < 23.0 or DROP <= t0 < 29.0):
            continue
        fq = riffs[int(t0 // 2) % 2][b % 8]
        if fq not in cache:
            cache[fq] = pluck(fq)
        g = .5 if t0 < 2.5 else .7 if t0 < DROP else .8
        add(cache[fq], t0, g)
        if b % 2 == 0:
            key = ("lo", b % 4)
            if key not in cache:
                cache[key] = pluck(D / 2 if b % 4 == 0 else G / 2, .9, .6)
            add(cache[key], t0 + .004, g * .6)
    # пад: финалда кең аккорд
    padf = [146.83, 174.61, 220.0, 293.66]
    pad = sum(np.sin(2 * np.pi * fq * T * (1 + d)) for fq in padf for d in (-.003, .003)) / 8
    out += .16 * pad * np.clip((T - DROP) / .05, 0, 1) * (T >= DROP) * np.clip((DUR - T) / 2.5, 0, 1)
    # соққылар, ысқырықтар
    for h, s in HITS:
        add(kick(1.0, .5), h, .32 * s)
        add(noise(.4, 9, 1), h, .2 * s)
    for x in WHIPS:
        add(whoosh(.45), x - .45, .1)
    # шарықтау: шу мен жоғарылайтын үн
    m = int(1.85 * sr)
    r = rng.normal(0, 1, m).astype(np.float32)
    lo = np.convolve(r, np.ones(30) / 30, mode="same")
    kk = np.linspace(0, 1, m)
    riser = (lo * (1 - kk) + r * kk * .5) * kk ** 2
    fsw = 180 + 1300 * kk ** 2
    riser += .35 * np.sin(2 * np.pi * np.cumsum(fsw) / sr) * kk ** 1.5
    add(riser, 23.0, .5)
    # түсу: бум мен шиыл
    add(boom(), DROP, .45)
    add(noise(3.0, 1.6, 1), DROP, .22)
    add(kick(1.2, .6), DROP, .55)
    rev = np.zeros_like(out)
    for dly, g in ((.083, .22), (.137, .16), (.211, .1), (.29, .07)):
        k = int(dly * sr)
        rev[k:] += out[:-k] * g
    out = out + rev
    out[gap] *= 0
    out *= np.clip((DUR - T) / .6, 0, 1)
    out /= max(1e-6, np.max(np.abs(out)))
    out = np.tanh(out * 1.8) / np.tanh(1.8) * .89
    st = np.stack([out, out], 1)
    with wave.open(str(path), "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(sr)
        w.writeframes((st * 32767).astype(np.int16).tobytes())


def make(out, W, H, crf=25):
    facts = site_facts()
    out = Path(out)
    out.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as td:
        wav = Path(td) / "a.wav"
        audio(wav)
        cmd = ["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS),
               "-i", "-", "-i", str(wav), "-c:v", "libx264", "-preset", "slow", "-crf", str(crf), "-pix_fmt", "yuv420p",
               "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", "-shortest",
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


POSTER_T = 6.45


def main(argv):
    if argv[:1] == ["--still"]:
        t, path = float(argv[1]), argv[2]
        W, H = (1080, 1920) if "--vertical" in argv else (1920, 1080)
        render((t, W, H, site_facts())).save(path)
        return
    if argv[:1] == ["--audio"]:
        audio(argv[1])
        return
    if argv[:1] == ["--vertical"]:
        make(argv[1], 1080, 1920)
        return
    make(OUT, 1920, 1080)
    render((POSTER_T, 1920, 1080, site_facts())).convert("RGB").resize((1280, 720), Image.LANCZOS).save(
        POSTER, quality=84, optimize=True, progressive=True)
    print(POSTER.relative_to(ROOT))


if __name__ == "__main__":
    main(sys.argv[1:])
