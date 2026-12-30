#!/usr/bin/env python3
# © 2026 AO17 командасы. All Rights Reserved.
"""AO17 промо-ролигі «Шақыру жалғасады»: 39 секундтық қысқа бейне (MP4), сайтқа да, әлеуметтік желіге де.

«Шақыру» фильмі (film/) - Алаш туралы баяу кіріспе. Промо-ролик - соның қысқа, қарқынды хикаясы: Алаш зиялыларының халықты
оқуға шақыруынан бүгінгі AO17-ге дейін. Құрылымы (әр кесу соқпаға түседі):
  0-4      ілмек: архив суреті, «1917» / «Олар халықты оқуға шақырды.» / «Бұл шақыру саған да арналған.»
  4-16.5   тарих: 1905 Қарқаралы, 1909 Уфа, 1913 Орынбор, 1917 Алаш, 1925 оқулықтар (архив суреттері, сепия, Ken Burns)
  16.5-21.5 көпір: фильмдегі сөз, жыл санағышы 1917 -> 2026, «Бүгін біз сол шақыруды жалғастырамыз.»
  21.5-33.85 бүгін: 34 академия, браузердегі код, дайын сабақтар, мұғалімге сынып, оқушыға 0 ₸; шарықтау, қараңғы сәт
  34-39    түсу: шаңырақ, AO17 логотипі, «Шақыруға жауап бер», сайт мекенжайы
Тарихи деректердің бәрі «Шақыру» фильміндегі мәтіннен (film/src/film.html), суреттер - assets/img/film/ (дерегі
assets/data/film-media.json). Сайт туралы сан ойдан шығарылмайды: бәрі сайттың өз дерегінен алынады.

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
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont, ImageOps

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
sys.path.insert(0, str(ROOT / "tools" / "academy"))

OUT = ROOT / "assets/video/ao17-promo.mp4"
POSTER = ROOT / "assets/video/ao17-promo-poster.jpg"
FPS = 30
DUR = 39.0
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
    idx = (ROOT / "platform.html").read_text(encoding="utf8")   # сандардың бәрі «Платформа туралы» бетінде

    def n(key):
        m = re.search(r"<!--n:%s-->([^<]+)<!--/n-->" % re.escape(key), idx)
        assert m, f"platform.html ішінде <!--n:{key}--> жоқ"
        return m.group(1).strip()

    import registry  # noqa: E402
    acads = []
    for e in registry.entries():
        name = chip_name(e["kk"])
        acads.append((name, e.get("a") or "#ffc000"))
    facts = {"academies": len(acads), "courses": int(n("courses")), "lect": int(n("lect")),
             "tasks": int(n("tasks")), "quiz": int(n("quiz")), "acads": acads}
    assert facts["academies"] == int(n("academies")), "platform.html-дегі академия саны тізілімге сәйкес емес: алдымен build.py"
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
        if size >= 56:
            self.shadow(x, y, s, kind, size, a, anchor)
        if color == GOLD and size >= 70:
            return self.goldtext(x, y, s, kind, size, a, anchor)
        self.d.text((x, y), s, font=F(kind, size * self.u), fill=rgba(color, a), anchor=anchor, **kw)

    def shadow(self, x, y, s, kind, size, a, anchor):
        """Жазудың астындағы жұмсақ көлеңке: жазу фоннан көтеріліп тұрады."""
        f4 = F(kind, size * self.u / 4)
        x4, y4 = (x + 6 * self.u) / 4, (y + 16 * self.u) / 4
        l, tp, r, b = self.d.textbbox((x4, y4), s, font=f4, anchor=anchor)
        l, tp = int(l) - 10, int(tp) - 10
        m = Image.new("L", (int(r) - l + 20, int(b) - tp + 20), 0)
        ImageDraw.Draw(m).text((x4 - l, y4 - tp), s, font=f4, fill=int(170 * a), anchor=anchor)
        m = m.filter(ImageFilter.GaussianBlur(3.5)).resize((m.width * 4, m.height * 4), Image.BILINEAR)
        self.img.paste((0, 0, 0), (l * 4, tp * 4), m)

    def goldtext(self, x, y, s, kind, size, a, anchor="mm"):
        """Алтын жазу: жоғарыдан төмен градиент, ірі болса көлемді (экструзия), үстінен жылтыр жарық өтеді."""
        f, u = F(kind, size * self.u), self.u
        n = 9 if size >= 150 else 0
        ex, ey = 1.3 * u, 2.0 * u
        l, tp, r, b = self.d.textbbox((x, y), s, font=f, anchor=anchor)
        l, tp = int(l) - 4, int(tp) - 4
        w, h = int(r) - l + 8 + int(n * ex) + 2, int(b) - tp + 8 + int(n * ey) + 2
        if w <= 2 or h <= 2:
            return
        m = Image.new("L", (w, h), 0)
        ImageDraw.Draw(m).text((x - l, y - tp), s, font=f, fill=255, anchor=anchor)
        al = (lambda v: int(v * a)) if a < 1 else None
        for k in range(n, 0, -1):
            c = mix((70, 38, 0), (160, 98, 4), 1 - k / n)
            mk = ImageChops.offset(m, int(k * ex), int(k * ey))
            self.img.paste(Image.new("RGB", (w, h), c), (l, tp), mk.point(al) if al else mk)
        th = int(b) - int(tp)
        yy = (np.arange(h, dtype=np.float32)[:, None] - 4) / max(1, th)
        xx = np.arange(w, dtype=np.float32)[None, :] / max(1, w)
        top, mid, bot = np.array([255, 238, 168], np.float32), np.array([255, 196, 24], np.float32), np.array([212, 128, 0], np.float32)
        k1 = np.clip(yy / .45, 0, 1)[..., None]
        k2 = np.clip((yy - .45) / .55, 0, 1)[..., None]
        g = top + (mid - top) * k1 + (bot - mid) * k2
        ph = (self.t * .5 + x / self.W * .25) % 1.7 - .35
        band = np.exp(-(((xx + .35 * yy) - ph) / .07) ** 2)[..., None]
        g = g + (np.array([255, 252, 232], np.float32) - g) * band * .85
        gi = Image.fromarray(np.clip(np.broadcast_to(g, (h, w, 3)), 0, 255).astype(np.uint8), "RGB")
        self.img.paste(gi, (l, tp), m.point(al) if al else m)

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


# ---------- уақыт сызығы (нақты уақыт, секунд); музыка 120 BPM, әр кесу соқпаға түседі ----------
# Әңгіме: 1917 жылғы шақыру (архив, сепия) -> «Бүгін біз сол шақыруды жалғастырамыз» -> бүгінгі AO17 -> түсу, логотип.
# Тарихи деректердің бәрі «Шақыру» фильміндегі мәтіннен (film/src/film.html), суреттер - assets/img/film/ (film-media.json).

HIST_END = 21.5                 # тарих бөлімі осы жерде бітеді
RISER = (32.5, 33.85)           # шарықтау
NDROP = 34.0                    # түсу: финал
DROP = 25.0                     # бүгінгі сахналардың ішкі уақытындағы финал басы (old_time() аударады)
BLUE = (124, 196, 255)

SHOTS = [(0.0, "trio-1913", "full"), (4.0, "map-semipalatinsk", "side"), (6.5, "oyan-qazaq", "side"), (9.0, "qazaq-1913", "side"),
         (11.5, "bokeikhan", "side"), (14.0, "til-qural", "side"), (16.5, "alash-1918", "full")]
CARDS = [(4.0, "1905", "Қарқаралы", None, ["14 500-ден астам адам петицияға қол қойды.", "Талап: ана тілінде оқыту."]),
         (6.5, "1909", "Уфа", "«Оян, қазақ!»", ["Міржақып Дулатұлы"]),
         (9.0, "1913", "Орынбор", "«Қазақ» газеті", ["Редакторы: Ахмет Байтұрсынұлы"]),
         (11.5, "1917", "Орынбор", "Алаш", ["Жер, ана тілі, оқу: бір бағдарлама.", "Желтоқсанда: Алашорда үкіметі."]),
         (14.0, "1925", "Ана тілінде оқулық", None, ["Байтұрсынұлы, «Тіл-құрал»", "Дулатұлы, «Есеп құралы»"])]
PRESENT = [(21.5, "acad"), (24.0, "code"), (26.5, "stats"), (29.0, "teach"), (31.0, "free"), (NDROP, "final")]

HITS = [(0.0, 1.0), (1.0, .5), (2.5, .6), (4.0, .9), (6.5, .8), (9.0, .8), (11.5, 1.0), (14.0, .8), (16.5, .6), (18.5, .5),
        (19.5, .7), (21.5, 1.1), (23.4, .9), (25.08, .45), (25.54, .9), (26.5, .75), (27.31, .75), (28.13, .75), (28.69, .5),
        (29.0, .45), (29.5, .45), (30.0, .45), (30.625, .75), (31.0, 1.0), (NDROP, 1.3)]
WHIPS = [27.31, 28.13]
WIPES = [21.5, 24.0, 26.5, 29.0, 31.0]
CUTS = [0, 4.0, 6.5, 9.0, 11.5, 14.0, 16.5, 18.5, 19.5, 21.5, 24.0, 26.5, 29.0, 31.0, NDROP]


def old_time(kind, t):
    """Бүгінгі бөлімнің нақты уақытын сахна функцияларының ішкі уақытына аударады (сахналар қысқарып, жылдамдайды)."""
    if kind == "acad":
        return 3.0 + (t - 21.5) * 3.0 / 1.9 if t < 23.4 else 6.0 + (t - 23.4)
    if kind == "code":
        return 7.5 + (t - 24.0) * 1.3
    if kind == "stats":
        return 12.0 + (t - 26.5) * 1.6
    if kind == "teach":
        return 16.5 + (t - 29.0) * 1.6
    if kind == "free":
        return 21.0 + (t - 31.0) * 1.6 if t < 32.5 else 23.3 + (t - 32.5) * 1.55 / 1.35
    return DROP + (t - NDROP)


def hit(t, decay=9.0, only=0.0):
    return sum(s * math.exp(-(t - h) * decay) for h, s in HITS if 0 <= t - h < 1.5 and s >= only)


def slam(fr, x, y, s, kind, size, color, t0, a=1.0, maxw=None, glow=0.0, anchor="mm", dur=.16, over=.45):
    k = pr(fr.t, t0, t0 + dur)
    if k <= 0:
        return 0
    if maxw:
        size = fr.fit(s, kind, size, maxw)
    sc = 1 + over * (1 - ease(k))
    al = a * (.55 + .45 * ease(pr(fr.t, t0, t0 + .04)))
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


def beams(fr, a=1.0, col=GOLD):
    """Жоғарыдан түскен жұмсақ жарық сәулелері (баяу тербеледі)."""
    t, W, H = fr.t, fr.W, fr.H
    ox, oy = W * (.5 + .12 * math.sin(t * .35)), -H * .35
    for i in range(7):
        ang = math.pi / 2 + (i - 3) * .19 + .05 * math.sin(t * .6 + i * 1.7)
        L = H * 1.9
        al = a * (.05 + .035 * math.sin(t * 1.1 + i * 2.3))
        for wd, k in ((.055, .45), (.03, .75), (.012, 1.0)):
            p1 = (ox + L * math.cos(ang - wd), oy + L * math.sin(ang - wd))
            p2 = (ox + L * math.cos(ang + wd), oy + L * math.sin(ang + wd))
            fr.gd.polygon([(ox / 4, oy / 4), (p1[0] / 4, p1[1] / 4), (p2[0] / 4, p2[1] / 4)], fill=rgba(col, al * k))


@lru_cache(maxsize=1)
def bokeh_set():
    return np.random.default_rng(91).uniform(0, 1, (14, 5))


def bokeh(fr, a=1.0, speed=1.0):
    """Алдыңғы қатардағы бұлыңғыр жарық дөңгелектері: тереңдік береді (параллакс, тозаңнан жылдам)."""
    t = fr.t
    for x, y, sp, sz, ph in bokeh_set():
        X = ((x + t * (.02 + .03 * sp) * speed) % 1.3 - .15) * fr.W
        Y = (y * 1.1 - .05 + .02 * math.sin(t * .8 + ph * 6)) * fr.H
        r = (40 + 90 * sz) * fr.u
        al = a * (.05 + .07 * sp) * (.7 + .3 * math.sin(t * 2 + ph * 5))
        c = mix(GOLD, (255, 236, 190), ph)
        for k, rr in ((1.0, r), (.6, r * .8)):
            fr.gd.ellipse([(X - rr) / 4, (Y - rr) / 4, (X + rr) / 4, (Y + rr) / 4], fill=rgba(c, al * k))


def ornament_layer(fr, a=1.0):
    """Ою-өрнектің екінші қабаты: камерадан баяу жылжиды (параллакс)."""
    t, u = fr.t, fr.u
    step = 300 * u
    ox, oy = (t * 26 * u) % step, (-t * 14 * u) % step
    for j in range(-1, int(fr.H / step) + 2):
        for i in range(-1, int(fr.W / step) + 2):
            cx = i * step + ox + (step / 2 if j % 2 else 0)
            cy = j * step + oy
            horn(fr.d, cx, cy, 46 * u, rgba(GOLD2, a * .05), max(1, int(2.4 * u)))


def wipe(fr, t0):
    """Себептер арасындағы ауысу: ою-өрнекті алтын жолақ экранды қиғаш кесіп өтеді."""
    k = pr(fr.t, t0 - .24, t0 + .2)
    if k <= 0 or k >= 1:
        return
    W, H, u = fr.W, fr.H, fr.u
    bw, sk = W * .62, H * .3
    cx = -bw / 2 - sk + (W + bw + 2 * sk) * inout(k)
    poly = [(cx - bw / 2 + sk, 0), (cx + bw / 2 + sk, 0), (cx + bw / 2 - sk, H), (cx - bw / 2 - sk, H)]
    fr.d.polygon(poly, fill=GOLD + (255,))
    step = 150 * u
    for j in range(int(H / step) + 2):
        yy = j * step + (fr.t * 300 * u) % step
        x0 = cx + sk * (1 - 2 * yy / H)
        for o in (-1, 0, 1):
            horn(fr.d, x0 + o * 190 * u + (95 * u if j % 2 else 0), yy, 40 * u, (90, 60, 0, 150), max(1, int(3 * u)))
    for e, al in ((bw / 2 + 18 * u, 1), (-(bw / 2 + 18 * u), 1)):
        fr.line([(cx + e + sk, 0), (cx + e - sk, H)], (255, 236, 170), al, 5, glow=1)


def shine_logo(fr, im, px, py, ph):
    """Логотиптің үстінен жылтыр өтеді (логотиптің мөлдірлігі - маска)."""
    w, h = im.size
    if not (-.3 < ph < 1.3):
        return
    xx = np.arange(w, dtype=np.float32)[None, :] / w
    yy = np.arange(h, dtype=np.float32)[:, None] / h
    band = np.exp(-(((xx + .3 * yy) - ph) / .06) ** 2)
    m = np.asarray(im.getchannel("A"), dtype=np.float32) * band * .8
    fr.img.paste((255, 250, 225), (px, py), Image.fromarray(m.astype(np.uint8), "L"))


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


# ---------- тарих: архив суреттері ----------

@lru_cache(maxsize=12)
def archive(key, W, H, layout):
    """Архив суреті сепия-алтын тонға боялады: алдыңғы сурет (Ken Burns үшін 14% үлкен) және бұлыңғыр қараңғы фон."""
    src = ImageOps.autocontrast(Image.open(ROOT / f"assets/img/film/{key}.jpg").convert("L"), cutoff=1)
    col = ImageOps.colorize(src, black=(12, 9, 6), white=(248, 224, 176), mid=(150, 104, 48))
    W2, H2 = W * SS, H * SS
    V = H > W
    r = col.width / col.height
    if layout == "full":
        bw, bh = (W2 * .9, H2 * .8) if not V else (W2 * .94, H2 * .4)
    else:
        bw, bh = (W2 * .46, H2 * .76) if not V else (W2 * .84, H2 * .44)
    if bw / bh > r:
        bw = bh * r
    else:
        bh = bw / r
    big = col.resize((int(bw * 1.14), int(bh * 1.14)), Image.LANCZOS)
    sw, sh = W2 // 8, H2 // 8
    k = max(sw / col.width, sh / col.height)
    bg = col.resize((int(col.width * k) + 1, int(col.height * k) + 1), Image.BILINEAR)
    bg = bg.crop(((bg.width - sw) // 2, (bg.height - sh) // 2, (bg.width - sw) // 2 + sw, (bg.height - sh) // 2 + sh))
    bg = bg.filter(ImageFilter.GaussianBlur(5))
    y = np.linspace(-1, 1, sh, dtype=np.float32)[:, None]
    x = np.linspace(-1, 1, sw, dtype=np.float32)[None, :]
    vig = np.clip(1 - .75 * (x ** 2 * .8 + y ** 2), .1, 1)[..., None]
    bg = Image.fromarray((np.asarray(bg, dtype=np.float32) * .32 * vig).astype(np.uint8), "RGB")
    return big, (int(bw), int(bh)), bg


def shot_at(t):
    return max((s for s in SHOTS if s[0] <= t), key=lambda s: s[0])


def photo(fr, t0, key, layout, dim=1.0):
    t, u, W, H = fr.t, fr.u, fr.W, fr.H
    big, (bw, bh), bg = archive(key, W // SS, H // SS, layout)
    fr.img.paste(bg.resize((W, H), Image.BILINEAR), (0, 0))
    nxt = min([s[0] for s in SHOTS if s[0] > t0] + [HIST_END if t0 >= 16.5 else 18.5])
    k = pr(t, t0, nxt)
    zf = 1 + .14 * k
    cw, ch = big.width / zf, big.height / zf
    i = [s[0] for s in SHOTS].index(t0)
    dx = (1 if i % 2 else -1) * (big.width - cw) / 2 * (k - .5) * 1.6
    cx, cy = big.width / 2 + dx, big.height / 2
    win = big.crop((int(cx - cw / 2), int(cy - ch / 2), int(cx + cw / 2), int(cy + ch / 2)))
    e = ease(pr(t, t0, t0 + .35))
    s = 1.06 - .06 * e
    pw, ph = int(bw * s), int(bh * s)
    win = win.resize((pw, ph), Image.BILINEAR)
    if layout == "full":
        px, py = W / 2, H * (.5 if not fr.V else .36)
    else:
        px, py = (W * .71, H * .5) if not fr.V else (W / 2, H * .3)
    x0, y0 = int(px - pw / 2), int(py - ph / 2)
    a = e * dim
    fr.rrect([x0 + 14 * u, y0 + 22 * u, x0 + pw + 14 * u, y0 + ph + 22 * u], 6, fill=(0, 0, 0, 150), a=a)
    fr.img.paste(win, (x0, y0), Image.new("L", win.size, int(255 * a)))
    fr.rrect([x0 - 10 * u, y0 - 10 * u, x0 + pw + 10 * u, y0 + ph + 10 * u], 8, outline=GOLD2, a=a * .75, w=2)
    for cxx, cyy in ((x0 - 10 * u, y0 - 10 * u), (x0 + pw + 10 * u, y0 - 10 * u), (x0 - 10 * u, y0 + ph + 10 * u), (x0 + pw + 10 * u, y0 + ph + 10 * u)):
        horn(fr.d, cxx, cyy, 22 * u, rgba(GOLD, a), max(1, int(2.5 * u)))
    if layout == "full":
        fr.d.rectangle([x0, y0, x0 + pw, y0 + ph], fill=(0, 0, 0, int(255 * .45 * a)))
    rng = np.random.default_rng(int(t * FPS))  # кинопленка сызаттары
    for _ in range(2):
        sx = x0 + rng.uniform(0, pw)
        fr.d.line([(sx, y0), (sx + rng.uniform(-8, 8) * u, y0 + ph)], fill=(255, 240, 210, int(rng.uniform(10, 40) * a)), width=max(1, int(1.5 * u)))
    lk = pr(t, t0, t0 + .7)  # жарық ағыны (light leak), ілмекте жоқ: жазуды жасырмасын
    if 0 < lk < 1 and t0 > 0:
        lx = -.2 * W + 1.4 * W * lk
        fr.gd.ellipse([(lx - 500 * u) / 4, (H * .5 - 700 * u) / 4, (lx + 500 * u) / 4, (H * .5 + 700 * u) / 4],
                      fill=(255, 150, 50, int(110 * math.sin(lk * math.pi))))


def s_hist_hook(fr):
    t, u, W, H = fr.t, fr.u, fr.W, fr.H
    cy = H * (.46 if not fr.V else .4)
    if t < 1.0:
        slam(fr, W / 2, cy, "1917", "black", 380 if not fr.V else 330, GOLD, 0, maxw=W * .86, glow=.5, over=.5)
    elif t < 2.5:
        fr.text(W / 2, cy - 150 * u, "1917", "black", 120, GOLD, 1)
        slam(fr, W / 2, cy + 30 * u, "Олар халықты", "black", 110, INK, 1.0, maxw=W * .86)
        slam(fr, W / 2, cy + 160 * u, "оқуға шақырды.", "black", 110, INK, 1.25, maxw=W * .86)
    else:
        slam(fr, W / 2, cy - 40 * u, "Бұл шақыру", "black", 120, INK, 2.5, maxw=W * .86)
        slam(fr, W / 2, cy + 100 * u, "саған да арналған.", "black", 120, GOLD, 2.75, maxw=W * .86, glow=.4)
    return (210, 140, 60), .1


def s_card(fr, card):
    t0, year, place, big, lines = card
    t, u, W, H = fr.t, fr.u, fr.W, fr.H
    if not fr.V:
        x, y, anc = W * .07, H * .52, "ls"
        maxw = W * .4
    else:
        x, y, anc = W / 2, H * .66, "ms"
        maxw = W * .88
    slam(fr, x, y, year, "black", 210, GOLD, t0, maxw=maxw, anchor=anc, glow=.4, over=.4)
    fr.text(x, y + 66 * u, place, "semi", 46, GOLD2, ease(pr(t, t0 + .15, t0 + .35)), anchor=anc)
    yy = y + 66 * u
    if big:
        yy += 112 * u
        slam(fr, x, yy, big, "black", 96, INK, t0 + .3, maxw=maxw, anchor=anc, over=.25)
    for i, line in enumerate(lines):
        yy += 64 * u
        fs = fr.fit(line, "med", 48, maxw)
        fr.text(x, yy, line, "med", fs, INK, ease(pr(t, t0 + .45 + .25 * i, t0 + .7 + .25 * i)), anchor=anc)
    return (210, 140, 60), .1


def s_bridge(fr):
    t, u, W, H = fr.t, fr.u, fr.W, fr.H
    cy = H * (.46 if not fr.V else .4)
    if t < 18.5:
        for i, (ln, ti) in enumerate((("Олар халықты оқуға, ғылымға,", 16.5), ("ана тілінде білім алуға", 16.8), ("шақырды.", 17.1))):
            slam(fr, W / 2, cy - 110 * u + i * 110 * u, ln, "black", 86, INK if i < 2 else GOLD, ti, maxw=W * .9, over=.25)
        return (210, 140, 60), .1
    if t < 19.5:
        y = int(round(1917 + (2026 - 1917) * inout(pr(t, 18.5, 19.25))))
        warm = pr(t, 18.5, 19.5)
        fr.text(W / 2, cy - 20 * u, str(y), "black", 300 if not fr.V else 260, GOLD, 1)
        fr.gtext(W / 2, cy - 20 * u, str(y), "black", 300, GOLD, .4 + .4 * warm)
        fr.text(W / 2, cy + 170 * u, "Бір ғасырдан астам уақыт өтті.", "semi", 52, INK, ease(pr(t, 18.6, 18.85)))
        return GOLD, .1 + .1 * warm
    k = pr(t, 19.9, 21.4)
    shanyrak(fr, W / 2, cy, 360 * u, ease(k), .4 * ease(k), spin=t * .2, rays=.4 * ease(pr(t, 20.6, 21.4)), w=4)
    slam(fr, W / 2, cy - 70 * u, "Бүгін біз", "black", 120, INK, 19.5, maxw=W * .88)
    slam(fr, W / 2, cy + 80 * u, "сол шақыруды", "black", 120, GOLD, 19.8, maxw=W * .88, glow=.4)
    slam(fr, W / 2, cy + 210 * u, "жалғастырамыз.", "black", 120, GOLD, 20.1, maxw=W * .88, glow=.4)
    return GOLD, .14 + .1 * k


# ---------- бүгін: AO17 (сахналардың ішкі уақыты, old_time() арқылы) ----------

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
    shine_logo(fr, im, int(W / 2 - lw / 2), int(cy - lh / 2), pr(t, 25.35, 26.1) * 1.6 - .3 if t < 27.5 else pr(t, 27.8, 28.5) * 1.6 - .3)
    y = cy + lh / 2 + (80 if not fr.V else 150) * u
    fr.text(W / 2, y, "Қазақ тіліндегі тегін оқу платформасы", "semi", 44 if not fr.V else 40, INK, ease(pr(t, 25.5, 25.75)))
    slam(fr, W / 2, y + 140 * u, "Шақыруға жауап бер", "black", 120, GOLD, 26.2, maxw=W * .88, glow=.6)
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
    f = sum(s * .6 * math.exp(-(t - h) * 13) for h, s in HITS if 0 <= t - h < .6 and s >= .75 and h > 0)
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
    seg = max([a for a in CUTS if a <= t])
    z = 1 + .03 * pr(t, seg, seg + 4.5) + .05 * hit(t, 10)
    if RISER[0] <= t < NDROP:
        z += .1 * ease(pr(t, RISER[0], RISER[1])) ** 2
    amp = 16 * hit(t, 12) * W / 1920
    dx, dy = amp * math.sin(t * 97), amp * math.cos(t * 83)
    z += 2.2 * (abs(dx) + abs(dy)) / min(W, H)
    cx, cy = W / 2, H / 2
    img = img.transform((W, H), Image.AFFINE, (1 / z, 0, cx - cx / z + dx, 0, 1 / z, cy - cy / z + dy), resample=Image.BICUBIC)
    a = np.asarray(img, dtype=np.int16) + grain((W, H))[0]  # дән камерадан кейін, экранда тұрақты: файл жеңіл болады
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), "RGB")


def present(fr, facts):
    """Бүгінгі сахналар: нақты уақыт сахнаның ішкі уақытына аударылады."""
    t = fr.t
    kind = max((p for p in PRESENT if p[0] <= t), key=lambda p: p[0])[1]
    fr.t = old_time(kind, t)
    try:
        if kind == "acad":
            return s_r1(fr, facts)
        if kind == "code":
            return s_r2(fr)
        if kind == "stats":
            return s_r3(fr, facts)
        if kind == "teach":
            return s_r4(fr)
        if kind == "free":
            return s_r5(fr)
        return s_final(fr)
    finally:
        fr.t = t


def render(args):
    t, W, H, facts = args
    if RISER[1] <= t < NDROP:  # түсер алдындағы қараңғы сәт
        return Image.new("RGB", (W, H), (0, 0, 0))
    fr = Frame(W, H, t)
    if t < HIST_END:
        if t < 19.5:
            t0, key, layout = shot_at(t)
            photo(fr, t0, key, layout, 1 - pr(t, 18.5, 19.4))
        else:
            ornament_layer(fr, .7 * ease(pr(t, 19.5, 20.5)))
            beams(fr, ease(pr(t, 19.5, 20.8)))
        particles(fr, .6, .6, (255, 200, 120))
        if t < 4.0:
            tint = s_hist_hook(fr)
        elif t < 16.5:
            tint = s_card(fr, max((c for c in CARDS if c[0] <= t), key=lambda c: c[0]))
        else:
            tint = s_bridge(fr)
        bokeh(fr, .5, .5)
    else:
        fin = t >= NDROP
        ornament_layer(fr, 1 - .6 * float(fin))
        beams(fr, 1.6 if fin else 1.0)
        particles(fr, .9, 1 + 4 * pr(t, RISER[0], RISER[1]))
        tint = present(fr, facts)
        bokeh(fr, 1.0, 1 + 3 * pr(t, RISER[0], RISER[1]))
    for w in WIPES:
        wipe(fr, w)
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

    def taiko(g=1.0):
        m = int(1.6 * sr)
        tt = np.arange(m) / sr
        f = 62 + 70 * np.exp(-tt * 18)
        body = np.sin(2 * np.pi * np.cumsum(f) / sr) * np.exp(-tt * 3.2)
        skin = np.convolve(rng.normal(0, 1, m), np.ones(12) / 12, mode="same") * np.exp(-tt * 28) * .6
        return (body + skin) * g

    K, C, Hh, TK = kick(), clap(), noise(.06, 70, 2), taiko()
    beat = (T >= HIST_END) & (T < RISER[0]) | (T >= NDROP) & (T < NDROP + 4.0)
    # I-II бөлім (0-16.5): тарих - ауыр барабан әр карточкада, баяу пульс, жел
    for h, s in HITS:
        if h < 16.5:
            add(TK, h, .8 * s)
    for i in range(int(16.5)):
        if i >= 4:
            add(K, float(i), .3 + .1 * pr(i, 4, 16))
        if i >= 9:
            add(Hh, i + .5, .08)
    wind = np.convolve(rng.normal(0, 1, n), np.ones(60) / 60, mode="same").astype(np.float32)
    out += .5 * wind * (.5 + .5 * np.sin(T * .9)) * np.clip(T / 1.5, 0, 1) * (T < HIST_END) * np.clip((HIST_END - T) / 1.5, 0, 1)
    # тұрақты үн (ре) мен пад: Dm - B♭ - F - C, тарихта күңгірт, бүгін жарқын
    chords = [[146.83, 174.61, 220.0], [116.54, 146.83, 174.61], [174.61, 220.0, 261.63], [130.81, 164.81, 196.0]]
    padg = .55 * np.clip(T / 2, 0, 1) * (T < HIST_END) + .25 * ((T >= HIST_END) & (T < RISER[1])) + .7 * (T >= NDROP)
    padg *= np.clip((DUR - T) / 2.5, 0, 1)
    ci = ((T // 2).astype(int)) % 4
    pad = np.zeros(n, np.float32)
    for v in range(3):
        fq = np.array([c[v] for c in chords], np.float32)[ci]
        for dt in (-.003, .003):
            pad += np.sin(np.cumsum(2 * np.pi * fq * (1 + dt) / sr)).astype(np.float32)
    out += .045 * pad * padg
    drone = (np.sin(2 * np.pi * 73.42 * T) + .5 * np.sin(2 * np.pi * 110.0 * T)) * np.clip(T / 3, 0, 1) * (T < HIST_END) * (1 - .6 * np.clip((T - 16.5) / 5, 0, 1))
    out += .07 * drone
    # бүгін (21.5-32.5) және финал: толық ырғақ
    for i in range(int(DUR * 2) + 1):
        t0 = i * .5
        if not ((HIST_END <= t0 < RISER[0]) or (NDROP <= t0 < NDROP + 4.0)):
            continue
        add(K, t0, .42)
        if i % 2 == 1:
            add(C, t0, .32)
        add(Hh, t0 + .25, .16)
        add(Hh, t0 + .375, .06)
    # барабан шиыршығы: шарықтау
    tt, step = RISER[0], .25
    while tt < RISER[1] - .05:
        add(C, tt, .14 + .3 * pr(tt, RISER[0], RISER[1]))
        tt += step
        step = .25 if tt < RISER[0] + .5 else .125 if tt < RISER[0] + 1.0 else .0625
    # суб-бас: D - B♭ - F - C, әр соққыда «тыныс алады» (сайдчейн)
    prog = np.array([73.42, 58.27, 87.31, 65.41], np.float32)
    f = prog[((T // 2).astype(int)) % 4]
    ph = np.cumsum(2 * np.pi * f / sr)
    pump = 1 - .8 * np.exp(-(T % .5) * 11)
    sub = (np.sin(ph) + .25 * np.sin(2 * ph)) * pump
    sub *= np.clip((T - HIST_END) / .05, 0, 1) * beat * np.clip((DUR - .2 - T) / 1.2, 0, 1)
    out += .13 * sub
    # домбыра: ре минор пентатоникасы; тарихта сирек әуен, бүгін он алтыдан бір ноталар
    D, F_, G, A_, C5, D2 = 146.83, 174.61, 196.0, 220.0, 261.63, 293.66
    riffs = [[D, D2, A_, D2, G, D2, F_, A_], [D, D2, C5, D2, A_, G, F_, G]]
    slow = [D, A_, G, F_, D, C5, A_, G]
    cache = {}

    def pl(fq, dur=1.0, br=.5):
        if (fq, dur, br) not in cache:
            cache[(fq, dur, br)] = pluck(fq, dur, br)
        return cache[(fq, dur, br)]
    for b in range(int(DUR / .25)):
        t0 = b * .25
        if 2.5 <= t0 < 19.5 and b % 4 == 0:
            add(pl(slow[(b // 4) % 8], 1.6, .55), t0, .55)
        elif (HIST_END <= t0 < RISER[0]) or (NDROP <= t0 < NDROP + 4.0):
            add(pl(riffs[int(t0 // 2) % 2][b % 8]), t0, .7 if t0 < NDROP else .8)
            if b % 2 == 0:
                add(pl(D / 2 if b % 4 == 0 else G / 2, .9, .6), t0 + .004, .42)
    # жыл санағышы (18.5-19.25): шертпелер
    for i in range(24):
        add(Hh, 18.5 + .75 * (i / 24) ** 1.6, .12)
    # соққылар, ысқырықтар
    for h, s in HITS:
        if h >= 16.5:
            add(kick(1.0, .5), h, .32 * s)
        add(noise(.4, 9, 1), h, .2 * s)
    for x in WHIPS + WIPES:
        add(whoosh(.45), x - .45, .1)

    def riser(L):
        m = int(L * sr)
        r = rng.normal(0, 1, m).astype(np.float32)
        lo = np.convolve(r, np.ones(30) / 30, mode="same")
        kk = np.linspace(0, 1, m)
        y = (lo * (1 - kk) + r * kk * .5) * kk ** 2
        return y + .35 * np.sin(2 * np.pi * np.cumsum(180 + 1300 * kk ** 2) / sr) * kk ** 1.5
    add(riser(2.0), 19.5, .32)
    add(riser(RISER[1] - RISER[0]), RISER[0], .5)
    # «бүгін» басталғанда және финалда: бум мен шиыл
    add(boom(2.0), HIST_END, .3)
    add(noise(2.0, 2.2, 1), HIST_END, .14)
    add(boom(), NDROP, .45)
    add(noise(3.0, 1.6, 1), NDROP, .22)
    add(kick(1.2, .6), NDROP, .55)
    gap = (T >= RISER[1]) & (T < NDROP)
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


POSTER_T = 12.4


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
