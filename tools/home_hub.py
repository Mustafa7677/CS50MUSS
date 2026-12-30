# © 2026 AO17 командасы. All Rights Reserved.
"""Басты бет пен оның көршілері (build.py маркерлері).

  * index.html, <!-- build:home-hub -->: оқу платформасының кіре берісі. Кіріспе («Бір сабақ - сегіз қанат», іздеу, бірінші сабақ) мен
    киіз үй (yurt_svg: сегіз қанаты - сегіз формат, шаңырағы - тест), алты бағыт, «Бір сабақты сегіз жолмен өтіп көр» (business/b01
    сабағының нақты бөліктері: tools/academy/wings, wingkit, figs, comic), 35 академия (registry), кімге арналған, жаттығу.
    Прогресі бар оқушыға «Жалғастыру» жолағын assets/js/home-hub.js салады. Стилі: assets/css/ao-wings-home.css.
  * platform.html, «Платформа туралы»: <!-- build:platform-hub --> - алты бағыт (каталогқа апарады), <!-- build:platform-news --> -
    жаңалықтар, афиша және сілтемелер. Тарихы, қағидалары, мұғалімге арналған бөлігі беттің өзінде, командасы - team_build.landing().
  * world.html, <!-- build:world-hub -->: «AO17 әлемі» - AO17 CS комиксі мен AO17 Cinema фильмдері.
Ойдан қосылған сан, жаңалық не батырма жоқ: әр сан мазмұннан есептеледі, әр сілтеменің беті, әр суреттің файлы бар болуы
тексеріледі (validate); мазмұны әлі жоқ бөлік көрсетілмейді.
"""
import html
import math
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools" / "academy"))
import comic as CM  # noqa: E402
import figs as FG  # noqa: E402
import registry as RG  # noqa: E402
import wingkit as WK  # noqa: E402

E = html.escape

# Жаңалықтар: (күні, атауы, бір сөйлем, бет). Тек сайтқа шынымен қосылған нәрсе; жаңасы жоғарыда.
NEWS = [
    ("2026-12-30", "Форматтар", "Сабақтардың фильмі, аудиосы, комиксі, жағдаяты мен ойыны бір бетте: сүзіп, керегін бірден ашасың.", "formats.html"),
    ("2026-12-30", "Академия емтиханы", "Академияны бітіргенде емтихан тапсыр: әр қатең түсіндіріледі, әлсіз тақырыбыңа сілтеме беріледі.", "academies.html"),
    ("2026-12-30", "Сабақты сыныпта өткізу", "Мұғалімге: тақтаға шығатын слайдтар, 45 минуттық жоспар және үй тапсырмасының QR-коды.", "schools.html#wings"),
    ("2026-12-30", "Интернетсіз академия", "Бір академияны алдын ала сақтап қой: сабағы, емтиханы мен карточкасы желісіз ашылады.", "auyl.html"),
    ("2026-12-29", "Бір сабақ - сегіз қанат", "Сабақты оқып, көріп, тыңдап, ойнап өтуге болады. Басты бетте сегіз форматты бірден байқап көр.", "index.html#demo"),
    ("2026-12-17", "Промо-ролик: Шақыру жалғасады", "Алаштың 1917 жылғы оқуға шақыруынан бүгінгі AO17-ге дейін, 39 секунд.", "film/promo/"),
    ("2026-12-16", "Алты бағыт", "Барлық академия алты бағытқа топталды: Білім, Технология, Кәсіп, Университет, Болашақ, Қаржы.", "academies.html"),
    ("2026-12-16", "Зертхана", "3D, 8D, код редакторы, визуализация, SQL детектив және ойындар бір бетте.", "lab.html"),
    ("2026-12-16", "Мектеп кабинеті", "Мұғалім берген тапсырмалар, мерзімдер күнтізбесі және хабарламалар.", "student.html"),
    ("2026-12-15", "Академиялар каталогы", "Барлық академия бір бетте: іздеу, бағыттар және өз прогресің.", "academies.html"),
    ("2026-12-14", "8D академиясы: толқын мен дыбыс", "Толқынды 8 өлшемде көріп, дыбысты өзің құрастырасың.", "academy/waves/index.html"),
    ("2026-12-14", "8D университеті: SE және IS", "Бағдарламалық инженерия мен ақпараттық жүйелердің терең сабақтары.", "academy/se/index.html"),
    ("2026-12-13", "Комикстің жаңа кейіпкерлері", "AO17 CS курсында аптаның сұрағын Төлеген мен Қызжібек ашады.", "academy/course.html"),
]

NEWS_OPEN = 5   # ашық тұратыны; қалғаны «Бұрынғы жаңалықтар» ішінде

# Афиша: фильм мен постерлер (бет, атауы, бір сөйлем, сурет, ені, биіктігі)
SHOWS = [
    ("film/promo/", "Шақыру жалғасады", "AO17 туралы 39 секундтық бейне.", "assets/video/ao17-promo-poster.jpg", 1280, 720),
    ("posters.html", "Афиша", "Курс постерлері мен академия фильмдері бір галереяда.", "assets/img/posters/films/math.jpg", 640, 360),
]

MONTHS = ["қаңтар", "ақпан", "наурыз", "сәуір", "мамыр", "маусым", "шілде", "тамыз", "қыркүйек", "қазан", "қараша", "желтоқсан"]
# Басты бет: кімге арналған (атауы, бір сөйлем, сілтеменің мәтіні, бет, белгіше). {n} - сол оқырманға белгіленген академия саны (registry.FOR)
AUDIENCE = [
    ("Оқушыға", "Мектеп пәндері, ағылшын тілі және алғашқы бағдарламаң.", "{n} академияны көру", "academies.html?for=s", "book-open"),
    ("Студентке", "Сессия, код емтиханы және мамандыққа керек дағдылар.", "{n} академияны көру", "academies.html?for=u", "graduation-cap"),
    ("Мұғалімге", "Сыныпқа тапсырма беріп, кімнің қай жерде қиналғанын көресіз.", "Мұғалім бөлімі", "platform.html#teachers", "presentation"),
    ("Мектепке", "Информатика сабағына курс, тәжірибе және жабық платформа.", "Мектептерге арналған бет", "schools.html", "school"),
]

# Жаттығу қатары: (бет, атауы, бір сөйлем, белгіше). Беті әлі жоқ жол көрсетілмейді. Ойын мен карточка қонаққа да ашық бетке апарады (жалпы games.html мен flashcards.html жабық).
PRACTICE = [
    ("lab.html", "Зертхана", "3D, код, SQL және визуализация", "flask-conical"),
    ("formats.html#oiyn", "Ойындар", "Әр сабақтың ұғымдарын ойнап бекіт", "dice-5"),
    ("formats.html#kartochka", "Карточкалар", "Терминді аралықпен қайталау", "layers"),
    ("exam.html", "Қорытынды емтихан", "24 сұрақ, 30 минут, талдауымен", "clipboard-check"),
    ("formats.html", "Форматтар", "Сегіз форматтың әрқайсысы бөлек", "layout-grid"),
]

# Жаңа келген адамға: мақсаты -> нақты бірінші сабақ не бөлім (атауы, қайда апаратыны, бет). Қонаққа ашық беттер алдымен тұрады;
# сабағы жабық бөлімге «кіру керек» белгісін gate.py ережесі қояды (_shut), қолмен жазылмайды.
GOALS = [
    ("Бірінші код", "«Бота әлемі» ойыны", "academy/bota.html"),
    ("Ақшамды басқару", "Қаржы, 1-сабақ", "academy/finance/f01.html"),
    ("ЖИ-ді түсіну", "ЖИ сауаттылығы", "academy/ailit/a01.html"),
    ("Сессия мен емтихан", "Сессия академиясы", "academy/session/index.html"),
    ("Мектеп математикасы", "Математика академиясы", "math/"),
    ("Ағылшын тілі", "English Academy", "en/"),
]

DEMO = ("business", "b01")   # «Бір сабақты сегіз жолмен өтіп көр»: осы сабақтың нақты бөліктері



def _target(href):
    path = href.split("#")[0].split("?")[0]
    if not path:
        return None
    return ROOT / (path + "index.html" if path.endswith("/") else path)


def _shut(href):
    """Қонаққа жабық па: беттің өзі (gate.page_rule) не ол ашатын академияның сабақтары (registry.closed)."""
    return RG.AC.gated(_target(href).relative_to(ROOT).as_posix()) or RG._id(href) in RG.closed()


def _kk_date(d):
    y, m, day = (int(x) for x in d.split("-"))
    return f"{day} {MONTHS[m - 1]}"


def validate():
    errs = []
    ents = {e["id"]: e for e in RG.entries()}
    if not WK.load(DEMO[0]).get(DEMO[1]):
        errs.append(f"home_hub: үлгі сабақтың форматтары жоқ: {'/'.join(DEMO)}")
    for e in ents.values():
        if RG.DIRECTION_OF_ID.get(e["id"]) not in {k for k, _, _ in RG.DIRECTIONS}:
            errs.append(f"home_hub: академияның бағыты жоқ: {e['id']}")
    dates = [d for d, *_ in NEWS]
    if dates != sorted(dates, reverse=True):
        errs.append("home_hub: жаңалықтар күні бойынша (жаңасы жоғарыда) тұруы керек")
    for d, title, text, href in NEWS:
        if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", d):
            errs.append(f"home_hub: жаңалықтың күні жарамсыз: {d}")
        t = _target(href)
        if t is None or not t.exists():
            errs.append(f"home_hub: жаңалықтың беті жоқ: {href}")
        if not title or not text:
            errs.append(f"home_hub: жаңалықтың атауы не мәтіні жоқ: {href}")
    for href, title, text, img, _, _ in SHOWS:
        t = _target(href)
        if t is None or not t.exists():
            errs.append(f"home_hub: афишаның беті жоқ: {href}")
        if not (ROOT / img).exists():
            errs.append(f"home_hub: сурет жоқ: {img}")
    for href in [a[3] for a in AUDIENCE] + [p[0] for p in PRACTICE if not p[0].startswith("formats.html")] + [g[2] for g in GOALS] + [a[0] for a in ABOUT_LINKS]:
        t = _target(href)
        if t is not None and not t.exists():
            errs.append(f"home_hub: бет жоқ: {href}")
    return errs


SHAN = ('<svg class="hh-shan" viewBox="-60 -60 120 120" aria-hidden="true" focusable="false">'
        + "".join(f'<line x1="{30 * c:.1f}" y1="{30 * s:.1f}" x2="{54 * c:.1f}" y2="{54 * s:.1f}"/>'
                  for c, s in ((math.cos(i * math.pi / 12), math.sin(i * math.pi / 12)) for i in range(24)))
        + '<circle r="28"/><path d="M-20-9H20M-20 9H20M-9-20V20M9-20V20"/></svg>')


# «Платформа туралы» бетінің соңындағы сілтемелер: (бет, атауы, бір сөйлем)
ABOUT_LINKS = [
    ("schools.html", "Мектепке", "Пилот, баға, жиі сұрақтар"),
    ("partners.html", "Серіктеске және инвесторға", "Мәселе, шешім, зияткерлік меншік"),
    ("metrics.html", "Ашық метрикалар", "Сайттың қолданылуы мен мазмұны санмен"),
    ("about.html", "Жоба туралы толық", "Форматтар, курстар, авторлар, лицензия"),
    ("programs.html", "Бағдарламалар", "Әр академияның жолы мен нәтижесі"),
    ("world.html", "AO17 әлемі", "Комикс пен академия фильмдері"),
    ("academy/pro/index.html", "Global IT Academy", "IT мамандығына апаратын 10 бағдарлама"),
    ("map.html", "Курс картасы", "Scratch-тан веб-қосымшаға дейін"),
    ("academy/study.html", "Менің оқуым", "Қателер дәптері мен қайталау жоспары"),
]

# Беттің бұрынғы бөлімдеріне берілген сілтемелер (platform.html#tech-academies т.б.) енді сол бағытқа түседі
OLD_ANCHOR = {"edu": "courses", "tech": "tech-academies", "prof": "skill-academies", "uni": "pro-academies", "future": "future-academies", "money": "market-academies"}
OLD_UNI = ("intl-academies", "session-academies", "d8-academies")   # «Университет» бағытына қосылған үш топтың сілтемелері


# ======================================================================== киіз үй (басты беттің белгісі)
# Сызба қолмен емес, геометриядан шығады: кереге - цилиндрдің, төбе - айналу бетінің бойында, сондықтан тор, уық, ою бір көзқарасқа бағынады.
CX = 360
def _f(p): return f"{p[0]:.1f} {p[1]:.1f}"
def _arc(u): return math.sqrt(max(0, 1 - u * u))
def _wall(u, t):
    """Кереге бетінің нүктесі: u - дөңгелек бойымен (-1..1), t - жоғарыдан төмен (0..1)."""
    return CX + (318 - 5 * t) * u, (1 - t) * (242 + 20 * _arc(u)) + t * (368 + 26 * _arc(u))
def _roof(u, v):
    """Төбе (уық) бетінің нүктесі: v - белдеуден шаңыраққа (0..1)."""
    a, b, c, d = (1 - v) ** 3, 3 * v * (1 - v) ** 2, 3 * v * v * (1 - v), v ** 3
    r = a * 328 + b * 306 + c * 168 + d * 62
    z = a * 244 + b * 176 + c * 128 + d * 88
    return CX + r * u, z + (20 * (1 - v) + 11 * v) * _arc(u)
def _line(fn, pts): return "M" + "L".join(_f(fn(*p)) for p in pts)
def _seg(a, b, n): return [a + (b - a) * i / n for i in range(n + 1)]
def _band(fn, v0, v1, n=40):
    us, side = _seg(-1, 1, n), _seg(v0, v1, 8)
    return _line(fn, [(u, v0) for u in us] + [(1, v) for v in side] + [(u, v1) for u in reversed(us)] + [(-1, v) for v in reversed(side)]) + "Z"

DOOR = .092
STEP = (.205, .226, .236, .241)
EDGES = [-DOOR - sum(STEP[i:]) for i in range(4)] + [-DOOR]
EDGES = [(EDGES[i], EDGES[i + 1]) for i in range(4)]
EDGES += [(-b, -a) for a, b in reversed(EDGES)]
HORN = "M0 1V.3C0-.12-.78-.16-.78.3C-.78.66-.34.64-.36.36M0 .3C0-.12.78-.16.78.3C.78.66.34.64.36.36"

def _lattice(u0, u1):
    """Кереге торы: қабырғаның ішіндегі екі бағытты қиғаш желілер (орталық ромбтың қырлары сол желілермен дәл түседі)."""
    P = lambda s, t: _f(_wall(u0 + (u1 - u0) * s, t))
    out = []
    for j in range(-2, 8):
        for k in (.8, -.8):
            c = .2 * j - k * .5   # t = c + k * s
            lo, hi = sorted((-c / k, (1 - c) / k))
            lo, hi = max(0, lo), min(1, hi)
            if hi - lo > .01:
                out.append(f"M{P(lo, c + k * lo)}L{P(hi, c + k * hi)}")
    return "".join(out)


def yurt_svg(lesson):
    """Сегіз қанаты - басты беттегі үлгінің форматтары (#dm-<код>), шаңырағы - сол сабақтың тесті."""
    gaps = .008
    spill, walls = [], []
    for (k, name, icon, what), (u0, u1) in zip(WK.WINGS, EDGES):
        a, b = u0 + gaps, u1 - gaps
        us = _seg(a, b, 6)
        face = _line(_wall, [(u, 0) for u in us]) + "L" + "L".join(_f(_wall(u, 1)) for u in reversed(us)) + "Z"
        m = (a + b) / 2
        x, y = _wall(m, .5)
        hw = (_wall(b, .5)[0] - _wall(a, .5)[0]) / 2
        P = lambda s, t: _f(_wall(a + (b - a) * s, t))
        rhomb = f"M{P(.5, .2)}L{P(.875, .5)}L{P(.5, .8)}L{P(.125, .5)}Z"
        g0, g1 = _wall(a, 1), _wall(b, 1)
        d = f"M{_f(g0)}L{_f(g1)}L{CX + (g1[0] - CX) * 1.14:.1f} {g1[1] + 34:.1f}L{CX + (g0[0] - CX) * 1.14:.1f} {g0[1] + 34:.1f}Z"
        spill.append(f'<path data-spill="{k}" d="{d}"/>')
        s = 31
        ic = FG.ico(icon, "yw-ic").replace("<svg ", f'<svg x="{x - s / 2:.1f}" y="{y - s / 2:.1f}" width="{s}" height="{s}" ')
        walls.append(f'<a class="yw" href="#dm-{k}" data-w="{k}" aria-label="{name}: {what}"><path class="yw-f" d="{face}"/><path class="yw-l" d="{_lattice(a, b)}"/>'
                     f'<path class="yw-r" d="{rhomb}"/>{ic}<path class="yw-e" d="{face}"/></a>')
    uyk = "".join(_line(_roof, [(u, v) for v in _seg(.0, 1, 7)]) for u in [math.sin(math.radians(x)) for x in range(-84, 85, 7)])
    felt = _band(_roof, 0, 1)
    trim = _band(_roof, .0, .155)
    horn = []
    for i in range(-10, 11):
        an = math.radians(i * 7.8)
        u = math.sin(an)
        p, q = _roof(u, .13), _roof(u, .03)
        w = 14.5 * max(.22, math.cos(an))
        horn.append(f'<path transform="matrix({w:.2f} 0 {q[0] - p[0]:.2f} {q[1] - p[1]:.2f} {p[0]:.1f} {p[1]:.1f})" d="{HORN}"/>')
    rope = "".join(_line(_roof, [(u, v) for u in _seg(-1, 1, 40)]) for v in (.0, .155))
    # есік
    W = lambda u, t: _f(_wall(u, t))
    D = DOOR - .006
    door = f'<path class="yd-f" d="M{W(-D, .03)}L{W(D, .03)}L{W(D, 1)}L{W(-D, 1)}Z"/>'
    x0, y0 = _wall(0, .1)
    y1 = _wall(0, 1)[1]
    leaf = "".join(f'<rect x="{x0 + dx:.1f}" y="{y0:.1f}" width="20.5" height="{y1 - y0 - 1:.1f}" rx="1.5"/><path class="yd-c" d="M{x0 + dx + 10.2:.1f} {y0 + 14:.1f}l6 11-6 11-6-11zM{x0 + dx + 10.2:.1f} {y0 + 74:.1f}l6 11-6 11-6-11z"/><path class="yd-c" transform="translate({x0 + dx + 10.2:.1f} {y0 + 45:.1f}) scale(7.5 18)" d="{HORN}"/>' for dx in (-22, 1.5))
    # шаңырақ
    top = (f'<a class="ys" href="{lesson}#quiz" data-w="top" aria-label="Шаңырақ: сабақтың тесті"><rect class="ys-hit" x="{CX - 84}" y="22" width="168" height="84"/>'
           f'<g transform="translate({CX} 84)"><path class="ys-d" d="M-62 0C-54-46 54-46 62 0"/><path class="ys-d" d="M-56 6C-48-34 48-34 56 6M-52-7C-42-46 42-46 52-7"/>'
           f'<path class="ys-d" d="M-20 11C-24-20-20-34-14-37M0 12V-35M20 11C24-20 20-34 14-37"/><ellipse class="ys-b" rx="65" ry="12.5" cy="3"/><ellipse class="ys-r" rx="65" ry="12.5"/></g></a>')
    return f'''<svg class="yurt" viewBox="20 34 680 400" role="group" aria-label="Киіз үй: сегіз қанаты - сабақтың сегіз форматы, шаңырағы - тест">
<defs><radialGradient id="y-lit" cx=".5" cy=".55" r=".75"><stop offset="0" stop-color="#ffdf8f"/><stop offset=".55" stop-color="#f0a83c"/><stop offset="1" stop-color="#b4601c"/></radialGradient>
<linearGradient id="y-felt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a5b2c"/><stop offset="1" stop-color="#3d2917"/></linearGradient></defs>
<linearGradient id="y-grd" gradientUnits="userSpaceOnUse" x1="-40" y1="0" x2="760" y2="0"><stop offset="0" stop-color="#2a1b0e" stop-opacity="0"/><stop offset=".22" stop-color="#2a1b0e"/><stop offset=".78" stop-color="#2a1b0e"/><stop offset="1" stop-color="#2a1b0e" stop-opacity="0"/></linearGradient>
<path class="y-gr" d="M-1200 402C-700 380-200 392 360 384S1400 372 1900 398V700H-1200Z"/>
<ellipse class="y-sh" cx="{CX}" cy="392" rx="350" ry="26"/>
<g class="y-sp" aria-hidden="true">{"".join(spill)}</g>
<path class="y-in" d="{_band(_wall, 0, 1)}"/>
{"".join(walls)}
<g class="yd" aria-hidden="true">{door}{leaf}</g>
<g class="yr" aria-hidden="true"><path class="yr-f" d="{felt}"/><path class="yr-u" d="{uyk}"/><path class="yr-t" d="{trim}"/><g class="yr-h">{"".join(horn)}</g><path class="yr-o" d="{rope}"/></g>
{top}</svg>'''


# ======================================================================== «Бір сабақты сегіз жолмен өтіп көр»
def _full(aid):
    """Сегіз форматы түгел (аудиосы да жазылған) сабақтардың саны."""
    return sum(1 for lid, w in WK.load(aid).items() if WK.audio_of(aid, lid, w)["f"])


def _voiced():
    """Аудиосы бар сабақтар: «business finance:f07,f08» (академияның бәрі дайын болса, аты ғана). home-hub.js: дауысы жоқ сабақта жеті қанат саналады."""
    out = []
    for aid in WK.ids():
        W = WK.load(aid)
        have = [lid for lid, w in W.items() if any(WK.audio_of(aid, lid, w).values())]
        if have:
            out.append(aid if len(have) == len(W) else f"{aid}:{','.join(have)}")
    return " ".join(out)


# Дауыстың дереккөзі мен лицензиясы сілтемесімен (CC BY 4.0 талабы)
CREDIT = (WK.CREDIT if "<a" in WK.CREDIT else E(WK.CREDIT).replace("ISSAI KazakhTTS", '<a href="https://github.com/IS2AI/Kazakh_TTS">ISSAI KazakhTTS</a>')
          .replace("CC BY 4.0", '<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>'))


def _demo(prefix):
    """Үлгі сабақтың сегіз форматынан бір-бір нақты бөлік. Мәтіні, сызбасы, кадры, комиксі, сұрағы - бәрі сабақтың өзінен."""
    import business as S
    lid = DEMO[1]
    L = next(x for x in S.CC.LESSONS if x["id"] == lid)
    w, page = WK.of(S, L), f"{prefix}academy/{S.ID}/{lid}.html"
    au = WK.audio_of(S.ID, lid, w)
    SH, H = WK.shown, FG.E
    out = {}

    # Оқу: мәтіннің бір абзацы мен сызбасы
    para = re.search(r"<p>.*?</p>", L["body"][0][1], re.S).group(0)
    fig = w["fig"][0]
    out["r"] = ("#s1", "Мәтінді толық оқу", f"<h3>{H(L['body'][0][0])}</h3>{FG.nb(para)}<figure class=\"hw-fig\"><div class=\"wg-box\">{FG.html_of(fig[1])}</div><figcaption>{H(fig[2])}</figcaption></figure>")

    # Көру: фильмнің бір кадры (ойнатқыш сабақта ашылады)
    f = w["film"]
    sc = f["sc"][1]
    who, line = sc["say"][0][0], SH(sc["say"][0][1])
    mood = sc["say"][0][2] if len(sc["say"][0]) > 2 else WK._mood(line)
    img = lambda n: f"{prefix}assets/img/wings/{n}.svg"  # noqa: E731
    dur = f' <small>{WK._mmss(au["f"]["d"])}</small>' if au["f"] else ""
    out["f"] = ("#wp-f", "Фильмді сабақта көру", f"<h3>Сабақ-фильм: «{H(f['t'])}»</h3>"
                f'<a class="wv hw-still" href="{page}#wp-f"><span class="wv-stage"><img class="hw-sbg" src="{img("bg-" + (sc.get("bg") or f["bg"]))}" alt="" width="1600" height="900" loading="lazy" decoding="async"><span class="wv-sh"></span>'
                f'<span class="wv-in"><b class="wv-h">{H(sc["h"])}</b><span class="hw-cast"><i style="background-image:url({img("n-" + mood)})"></i><span class="wv-cap at-l"><b>{WK.WHO[who]}</b>{H(line)}</span></span></span>'
                f'<span class="hw-play">{FG.ico("play", "hw-ic")}<span>Фильмді көру{dur}</span></span></span></a>'
                f'<p class="hw-note">{len(f["sc"])} сахнаның бірі. Фильм ортасында тоқтап, өз болжамыңды сұрайды.</p>')

    # Тыңдау: нағыз ойнатқыш, мәтіні дауыспен бірге жүреді
    if au["f"]:
        says = [(u[0], SH(u[1])) for s in f["sc"] for u in s["say"]]
        lis = "".join(f'<li data-a="{a}" data-b="{b}"><b>{WK.WHO[k]}:</b> {H(t)}</li>' for (k, t), (a, b) in zip(says, au["f"]["u"]))
        out["a"] = ("#wp-a", "Екі аудионы сабақта тыңдау", f'<h3>Әңгіме: {WK._mmss(au["f"]["d"])}</h3><div class="hw-au" data-au><audio controls preload="none" src="{prefix}{au["f"]["src"]}"></audio></div>'
                    f'<ol class="hw-say" data-say tabindex="0" aria-label="Әңгіменің мәтіні">{lis}</ol><p class="hw-note">{CREDIT}.</p>')

    # Комикс: бірінші кадр
    c = w["comic"]
    out["c"] = ("#wp-c", f'Қалған {len(c["panels"]) - 1} кадрын оқу', f'<h3>Комикс: «{H(c["t"])}»</h3><div class="cx wg-cx hw-cx">{CM.panel(c["panels"][0], CM.uid_of("home" + lid), 0)}</div>')

    # Құрал: мәселенің сөйлемін ережемен тексеру (сабақтағы құралдың бір бөлігі)
    good = next(o[0] for o in w["case"]["steps"][2]["o"] if o[1] == 2)
    weak = next(o[0] for o in w["case"]["steps"][2]["o"] if o[1] == 0)
    out["t"] = ("#tool", "Құралды толық ашу", f'<h3>{H(L["tool_title"])}</h3><p>Төңірегіңдегі бір қиындықты бір сөйлеммен жаз. Шешімін айтпа.</p>'
                f'<div class="hw-tool" data-tool><label for="hw-prob">Мәселенің сөйлемі</label><textarea id="hw-prob" rows="2" maxlength="220" placeholder="Кім, қашан, неден қиналады?"></textarea>'
                f'<p class="hw-try" hidden>Мысалды тексер: <button type="button" data-put="{H(weak)}">«{H(weak)}»</button><button type="button" data-put="{H(good)}">«{H(good)}»</button></p>'
                f'<ul class="hw-chk" data-chk aria-live="polite"><li>Бір сөйлем, 5-20 сөз</li><li>Қашан не қанша екені бар</li><li>Шешім аталмаған</li></ul></div>'
                f'<p class="hw-note">Тексеру қарапайым ережемен жүреді. Жазғаның осы беттен шықпайды.</p>')

    # Жағдаят: бірінші қадам, әр таңдаудың салдары (details - JavaScript-сіз де ашылады)
    cs = w["case"]
    st = cs["steps"][0]
    opts = "".join(f'<details name="hw-case" class="hw-o p{o[1]}"><summary>{H(o[0])}</summary><p>{H(o[2])}</p></details>' for o in st["o"])
    out["s"] = ("#wp-s", f'Қалған {len(cs["steps"]) - 1} шешімді қабылдау', f'<h3>Жағдаят: «{H(cs["t"])}»</h3><p>{H(cs["role"])}</p><p class="hw-ask">{H(st["q"])}</p><div class="hw-os">{opts}</div>')

    # Ойын: рас-жалған
    F = [w["facts"][i] for i in (0, 2, 3, 9, 8)]
    lis = "".join(f'<li data-ok="{int(x[1])}"><p>{H(x[0])}</p><details><summary>Жауабы</summary><p><b>{"Рас." if x[1] else "Жалған."}</b> {H(x[2])}</p></details></li>' for x in F)
    out["g"] = ("#wp-g", "Ұлттық ойындармен ойнау", f'<h3>Рас-жалған</h3><ol class="hw-tf" data-tf>{lis}</ol>')

    # Карточка
    dl = "".join(f'<div><dt>{H(SH(t[0]))}<span lang="en">{H(t[1])}</span></dt><dd>{H(SH(t[2]))}</dd></div>' for t in w["terms"])
    out["k"] = ("#wp-k", "Карточкаларды сабақта қайталау", f'<h3>{len(w["terms"])} ұғым</h3><div data-cards><dl class="hw-dl">{dl}</dl></div><p class="hw-note">Сабақта әр карточка өз уақытында қайтады: 1, 3, 7, 14, 30 күн.</p>')

    wings = [x for x in WK.WINGS if x[0] in out]
    first = wings[0][0]
    nav = "".join(f'<li><a href="#dm-{k}" data-w="{k}"{" aria-current=true" if k == first else ""}>{FG.ico(ic, "hw-ic")}<b>{n}</b><small>{d}</small></a></li>' for k, n, ic, d in wings)
    ps = "\n".join(f'          <section class="hw-p{" on" if k == first else ""}" id="dm-{k}" data-p="{k}" aria-label="{n}">{out[k][2]}<p class="hw-open"><a class="btn secondary" href="{page}{out[k][0]}" data-open>Сабақта ашу<span class="sr-only">: {out[k][1].lower()}</span></a><span aria-hidden="true">{out[k][1]}</span></p></section>' for k, n, _, _ in wings)
    n8, n = sum(_full(a) for a in WK.ids()), sum(len(WK.load(a)) for a in WK.ids())
    many = f" Осылай құрылған {n} сабақ бар" + (f", қазір {n8} сабақтың аудиосы да дайын." if 0 < n8 < n else ".")
    return f"""      <link rel="stylesheet" href="{prefix}assets/css/comic.css">
      <link rel="stylesheet" href="{prefix}assets/css/ao-wings.css">
      <section class="hw-demo" id="demo" aria-labelledby="hw-demo-t" style="--a:{S.A1};--a2:{S.A2}">
        <header class="hw-sh"><h2 id="hw-demo-t">Бір сабақты сегіз жолмен өтіп көр</h2>
          <p>{H(S.KK)}, 1-сабақ: <a href="{page}">«{H(L["kk"])}»</a>.{many}</p></header>
        <div class="hw-stage">
          <nav class="hw-tabs" aria-label="Сабақтың сегіз форматы"><ul>{nav}</ul></nav>
          <div class="hw-ps">
{ps}
          </div>
        </div>
      </section>"""


def _facts(e):
    """Академияның нақты сандары (registry): «12 сабақ · 12 интерактив құрал». Барлық сабағы сегіз форматта дайын болса, сол айтылады."""
    f = [x.strip() for x in re.split(r"(?=<b>)", e["facts"]) if x.strip()]
    if e["id"] == "programming":   # каталогтағыдай «7 CS курс»: сайттың жалпы курс санымен шатаспайды
        f[0] = re.sub(r"\s*курс$", " CS курс", f[0])
    m = re.match(r"<b>(\d+)</b>\s*сабақ$", f[0])
    if m and e["id"] in WK.ids() and _full(e["id"]) >= int(m.group(1)):
        f = [f[0], "<b>8</b> формат"]
    return " ".join(f"<span>{x}</span>" for x in f)


def hub_html(prefix=""):
    """Басты бет (index.html): кіріспе мен киіз үй, бағыттар, сегіз форматтың үлгісі, 35 академия, кімге арналған, жаттығу."""
    errs = validate()
    if errs:
        raise SystemExit("\n".join(errs))
    ents = RG.directed()
    total = len(ents)
    chips, dirs, shut, lock = [], [], RG.closed(), RG.lock_html("hw-lock")
    for k, name, ex in RG.DIRECTIONS:
        items = [e for e in ents if e["g"] == k]
        if not items:
            continue
        chips.append(f'<li><a href="#dir-{k}"><b>{E(name)}</b><span>{len(items)}</span></a></li>')
        cards = "\n".join(f"""            <li><a class="hw-ac" href="{prefix}{E(e["href"])}" data-id="{E(e["id"])}" style="--a:{e["a"]};--a2:{e["a2"]}"><svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">{e["icon"]}</svg><span class="hw-an">{E(RG.short(e["kk"]))}</span><span class="hw-af">{_facts(e)}</span>{lock if e["id"] in shut else ""}</a></li>""" for e in items)
        dirs.append(f"""        <section class="hw-dir" id="dir-{k}" aria-labelledby="hw-d-{k}">
          <header><h3 id="hw-d-{k}">{E(name)}</h3><p>{E(ex[0].upper() + ex[1:])}</p></header>
          <ul class="hw-acs">
{cards}
          </ul>
        </section>""")
    aud = "\n".join(f"""          <li>{FG.ico(ic, "hw-ic")}<h3>{E(t)}</h3><p>{E(d)}</p><a href="{prefix}{h}">{E(go.format(n=sum(1 for e in ents if h[-1] in RG.FOR.get(e["id"], ""))))}</a></li>""" for t, d, go, h, ic in AUDIENCE)
    prac = "\n".join(f"""          <li><a href="{prefix}{h}">{FG.ico(ic, "hw-ic")}<b>{E(t)}</b><span>{E(d)}</span>{lock if _shut(h) else ""}</a></li>""" for h, t, d, ic in PRACTICE if _target(h).exists())
    goals = "".join(f'<li><a href="{prefix}{h}"><b>{E(t)}</b>{lock if _shut(h) else f"<span>{E(d)}</span>"}</a></li>' for t, d, h in GOALS)
    first = f"{prefix}academy/{DEMO[0]}/{DEMO[1]}.html"
    return f"""<!-- build:home-hub -->
  <main class="hh hw" id="main" data-state="new" data-voiced="{_voiced()}">
    <div class="hw-in" id="today">
      <section class="hw-hero" aria-labelledby="hw-t">
        <div class="hw-lead">
          <p class="hw-k">AO17 · Алаш бастаған білім жолы</p>
          <h1 id="hw-t">Бір сабақ - сегіз қанат</h1>
          <p class="hw-s"><!--n:academies-->{total}<!--/n--> академия қазақ тілінде. Бір тақырыпты оқып та, көріп те, ойнап та меңгересің: өзіңе жақын жолын таңда. Бәрі тегін, көбі тіркелусіз ашылады.</p>
        </div>
        <div class="hw-yurt">
          {yurt_svg(first)}
          <p class="hw-cap" data-cap><span data-cap-t>Қанатты таңда: әрқайсысы - бір формат.</span></p>
        </div>
        <div class="hw-go">
          <form class="hw-q" role="search" action="{prefix}academies.html"><label class="sr-only" for="hw-q">Академия не сабақ іздеу</label><input id="hw-q" name="q" type="search" placeholder="Не үйренгің келеді?" autocomplete="off" maxlength="60"><button type="submit" aria-label="Іздеу">{FG.ico("search", "hw-ic")}<span>Іздеу</span></button></form>
          <p class="hw-acts"><a class="btn gold" href="{first}" data-main>Бірінші сабақты бастау</a> <a class="btn hw-ghost" href="{prefix}academies.html">Барлық академиялар</a></p>
        </div>
        <nav class="hw-goals" aria-labelledby="hw-goals-t"><h2 id="hw-goals-t">Мақсатың қандай?</h2><ul>{goals}</ul></nav>
      </section>
      <div class="hh-learn">
        <section class="hw-back" aria-label="Менің оқуым" data-back hidden></section>
        <section class="my-courses" aria-label="Менің курстарым" hidden></section>
      </div>
      <nav class="hw-chips" aria-label="Академия бағыттары"><p><b>{total}</b> академия, {len(dirs)} бағыт</p><ul>{"".join(chips)}</ul></nav>
{_demo(prefix)}
      <section class="hw-all" id="academies-all" aria-labelledby="hw-all-t">
        <header class="hw-sh"><h2 id="hw-all-t">{total} академия</h2><p>Мектеп пәнінен бастап кванттық есептеуге дейін. <a href="{prefix}academies.html">Каталогтан іздеу</a>. «Кіру керек» белгісі бар академияның сабақтары мұғалімнің сыныбына қосылған аккаунтпен ашылады.</p></header>
{chr(10).join(dirs)}
      </section>
      <section class="hw-who" aria-labelledby="hw-who-t">
        <h2 id="hw-who-t">Кімге арналған</h2>
        <ul>
{aud}
        </ul>
      </section>
      <section class="hw-prac" aria-labelledby="hw-prac-t">
        <h2 id="hw-prac-t">Сабақтан тыс жаттығу</h2>
        <ul>
{prac}
        </ul>
      </section>
    </div>
  </main>
  <script src="{prefix}assets/js/ao17-motion.js" defer></script>
  <script src="{prefix}assets/js/home-hub.js" defer></script>
  <!-- /build:home-hub -->"""


def platform_html(prefix=""):
    """«Платформа туралы» (platform.html): алты бағыт бір қатарда, әрқайсысы сүзілген каталогқа апарады. Академиялардың тізімі мұнда қайталанбайды."""
    errs = validate()
    if errs:
        raise SystemExit("\n".join(errs))
    ents = RG.directed()
    more = lambda k: "".join(f'<i id="{x}"></i>' for x in OLD_UNI) if k == "uni" else ""   # noqa: E731
    dirs = "\n".join(f'''          <li id="{OLD_ANCHOR[k]}">{more(k)}<a href="{prefix}academies.html?g={k}">{FG.ico(RG.DIRECTION_ICON[k], "pl-ic")}<b>{E(name)}</b><span>{sum(1 for e in ents if e["g"] == k)} академия</span><small>{E(ex[0].upper() + ex[1:])}</small></a></li>''' for k, name, ex in RG.DIRECTIONS)
    return f'''<!-- build:platform-hub -->
      <section class="pl-dirs" id="academies" aria-labelledby="pl-dirs-t">
        <header class="pl-sh"><h2 id="pl-dirs-t"><!--n:academies-->{len(ents)}<!--/n--> академия, {RG.AC.kk_num(len(RG.DIRECTIONS))} бағыт</h2><a href="{prefix}academies.html">Каталогта іздеу</a></header>
        <ul>
{dirs}
        </ul>
      </section>
      <!-- /build:platform-hub -->'''


def platform_news_html(prefix=""):
    """«Платформа туралы»: соңғы жаңалықтар (ескісі жиналып тұрады), афиша және тереңірек оқитын беттер."""
    def item(d, title, text, href):
        return f'''            <li><time datetime="{d}">{_kk_date(d)}</time><div><a href="{prefix}{E(href)}">{E(title)}</a><p>{E(text)}</p></div></li>'''
    new, old = ("\n".join(item(*n) for n in part) for part in (NEWS[:NEWS_OPEN], NEWS[NEWS_OPEN:]))
    shows = "\n".join(f'''          <li><a href="{prefix}{E(h)}"><img src="{prefix}{img}" alt="" width="{w}" height="{ht}" loading="lazy" decoding="async"><b>{E(t)}</b><span>{E(d)}</span></a></li>''' for h, t, d, img, w, ht in SHOWS)
    links = "\n".join(f'''          <li><a href="{prefix}{h}"><b>{E(t)}</b><span>{E(d)}</span></a></li>''' for h, t, d in ABOUT_LINKS)
    return f'''<!-- build:platform-news -->
      <section class="pl-news" id="news" aria-labelledby="pl-news-t">
        <div>
          <h2 id="pl-news-t">Жаңалықтар</h2>
          <ol>
{new}
          </ol>
          <details><summary>Бұрынғы жаңалықтар</summary><ol>
{old}
          </ol></details>
        </div>
        <ul class="pl-shows" aria-label="Афиша">
{shows}
        </ul>
      </section>
      <section class="pl-links" aria-labelledby="pl-links-t">
        <h2 id="pl-links-t">Толығырақ</h2>
        <ul>
{links}
        </ul>
      </section>
      <!-- /build:platform-news -->'''


def _films():
    """AO17 Cinema: «Шақыру» және academy фильмдері (film/<id>/index.html, постер assets/img/posters/films/<id>.jpg), команданың 3D фильмі."""
    out = [("film/", "Шақыру: Алаш 1917", "assets/img/posters/films/alash.jpg"),
           ("film/promo/", "Шақыру жалғасады: промо-ролик", "assets/video/ao17-promo-poster.jpg")]
    for d in sorted((ROOT / "film").iterdir()):
        page, img = d / "index.html", f"assets/img/posters/films/{d.name}.jpg"
        if d.name != "promo" and d.is_dir() and page.exists() and (ROOT / img).exists():
            t = re.search(r"<title>(.*?)</title>", page.read_text(encoding="utf-8"), re.S).group(1)
            out.append((f"film/{d.name}/", re.sub(r"\s+-\s+AO17$", "", html.unescape(t).strip()), img))
    return out


def world_html(prefix=""):
    """«AO17 әлемі» (world.html): комикс курсы (бет файлындағы build:ao17cs-home) және AO17 Cinema - фильмдер тізімі."""
    films = _films()
    cards = "\n".join(f'''        <li><a class="hh-wcard" href="{prefix}{E(h)}">
          <img src="{prefix}{img}" alt="" width="640" height="360" loading="lazy" decoding="async">
          <span class="hh-wname">{E(t)}</span>
        </a></li>''' for h, t, img in films)
    team3d = ROOT / "team" / "3d.html"
    extra = (f'\n      <p class="wld-more"><a href="{prefix}team/3d.html">The Unmade: команда туралы 3D фильм</a> · '
             f'<a href="{prefix}posters.html">Афиша: постерлер мен фильмдер</a></p>') if team3d.exists() else ""
    return f'''<!-- build:world-hub -->
  <section class="hh hh-world-page" aria-labelledby="wld-title">
    <div class="hh-in">
      <header class="hh-hero">
        {SHAN}
        <p class="hh-bk">AO17</p>
        <h1 class="hh-h1" id="wld-title">AO17 әлемі</h1>
        <p class="hh-bs">Комикс арқылы білім және фильмдер әлемі. Сабақтар мен академиялар осы кейіпкерлер мен оқиғалармен жалғасады.</p>
      </header>
      <section class="hh-sec" id="cinema" aria-labelledby="wld-cin">
        <div class="hh-sh"><h2 id="wld-cin">AO17 Cinema: {len(films)} фильм</h2><a href="{prefix}posters.html">Афиша</a></div>
        <ul class="hh-wgrid">
{cards}
        </ul>{extra}
      </section>
    </div>
  </section>
  <!-- /build:world-hub -->'''


if __name__ == "__main__":
    problems = validate()
    print("\n".join(problems) or f"home_hub: OK, {len(NEWS)} жаңалық, {len(SHOWS)} афиша")
    sys.exit(1 if problems else 0)
