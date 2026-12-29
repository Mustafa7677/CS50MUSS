# © 2026 AO17 командасы. All Rights Reserved.
"""Он екі академияның фильмі: ЖИ сауаттылығы, Сессия, World Simulator, AI Research, Robotics, Quantum, Future Systems,
Трейдинг, Акциялар және 8D академиялары (толқын, SE, IS). Жинау: python3 tools/make_film.py --kit <академия>.

Әр фильм - бір адамның не бір сәттің хикаясы: таң, түнгі терезе, банк, тұман, қойма, көл, концерт алдындағы домбыра,
дүйсенбі таңғы кезек. Сандар осында ойдан шығарылмайды: олар академияның өз сабағынан алынады. fact() мәтінде сондай сан
бар ма деп тексереді, ал есептелетіні сабақтың өз функциясымен қайта есептеледі (градиенттік түсу, attention, одометрия,
көлдің моделі, фрод ережесі). Сабақ өзгеріп, сан сәйкес келмесе, фильм жиналмайды.

Телефонда сызбаның ені 1000 бірліктен экранның 96%-ына кішірейеді, сондықтан әріп 35 бірліктен кіші болмайды (CSS).
"""
import html
import importlib
import math
import re

from film_kit import T_, TL, R, C, P, L, G, arrow, wrap, FOCUS

CSS = (".k-t{font-size:37px}.k-ti,.k-ts{font-size:35px}.k-tb{font-size:40px}.k-ta{font-size:38px}.k-big{font-size:80px}"
       ".k-m,.k-ms{font-size:35px}.k-mb{font-size:40px}.k-red{fill:#f08a7e}.k-green{fill:#9fdcb4}"
       ".k-man{fill:rgb(232 220 194 / .5);transition:fill .5s}.k-man.lit{fill:var(--gold-hi)}.k-bad.k-man,.k-man.bad{fill:#f08a7e}"
       ".art{width:min(56vw,102vh)}.lay-c .art{width:min(60vw,88vh)}")
RED = ' style="fill:#3a1714;stroke:#f08a7e"'
NONE = ' style="fill:none"'
NB = " "


# ---------------------------------------------------------------- көмекшілер
def num(v, d=0):
    s = f"{abs(v):,.{d}f}".replace(",", NB).replace(".", ",")
    return ("−" if v < 0 else "") + s


def _spec(mod):
    import skillacad as SA
    S = importlib.import_module(mod)
    return S, SA.stats(S)


def _flat(x):
    if isinstance(x, dict):
        return " ".join(_flat(v) for v in x.values())
    if isinstance(x, (list, tuple)):
        return " ".join(_flat(v) for v in x)
    return str(x)


def _norm(s):
    s = html.unescape(re.sub(r"<[^>]+>", " ", s))
    return re.sub(r"\s+", " ", s.replace("\u00a0", " ").replace("\u202f", " ").replace("\u2009", " ").replace("−", "-").replace("–", "-"))


def fact(mod, lid, *needles):
    """Фильмдегі сан мен атау сабақтың мәтінінде бар ма. Жоқ болса, фильм жиналмайды."""
    CCL = importlib.import_module(mod).CC.LESSONS
    t = _norm(_flat(next(x for x in CCL if x["id"] == lid)))
    for n in needles:
        assert _norm(n) in t, f"{mod}/{lid}: сабақта «{n}» жоқ (фильмнің мәтінін жаңарту керек)"


def count(S, *sids):
    n = sum(1 for x in S.CC.LESSONS if x["stage"] in sids)
    assert n, f"{S.ID}: {sids} кезеңінде сабақ жоқ"
    return f"{n} сабақ"


def fin(mod, lead, src=None):
    S, _ = _spec(mod)
    return dict(lead=lead, src=S.EN, second=("Бірінші сабақ", f"../../academy/{S.ID}/{S.CC.LESSONS[0]['id']}.html"))


def man(x, y, h=90, cls="k-man", a=None, extra=""):
    """Адамның сұлбасы: (x, y) - табанының ортасы, h - бойы."""
    r, w = h * .17, h * .28
    d = (f"M{x - r:.1f} {y - h + r:.1f}a{r:.1f} {r:.1f} 0 1 0 {2 * r:.1f} 0a{r:.1f} {r:.1f} 0 1 0 {-2 * r:.1f} 0Z"
         f"M{x - w:.1f} {y:.1f}V{y - h * .3:.1f}Q{x - w:.1f} {y - h * .6:.1f} {x:.1f} {y - h * .6:.1f}T{x + w:.1f} {y - h * .3:.1f}V{y:.1f}Z")
    return P(d, cls, a, extra)


def robot(x, y, a=None, extra="", ghost=False):
    """Қойма роботы бүйірінен: (x, y) - еденге тиген жерінің ортасы."""
    st = ' style="fill-opacity:.0;stroke-dasharray:8 8"' if ghost else ""
    return G(R(x - 60, y - 84, 120, 60, "k-gbox", 14, extra=st) + R(x + 18, y - 112, 34, 28, "k-gbox", 8, extra=st)
             + C(x - 34, y - 18, 18, "k-box") + C(x + 34, y - 18, 18, "k-box") + ("" if ghost else C(x + 40, y - 98, 6, "k-gold")), a=a, extra=extra)


def dots(pts, r, color, a=None, extra=""):
    """Көп нүкте - бір path (дөңгелек ұшты нөлдік сызықтар): файл жеңіл қалады."""
    d = "".join(f"M{x:g} {y:g}h.01" for x, y in pts)
    return P(d, "k-ln", a, f' style="stroke:{color};stroke-width:{2 * r:g}"{extra}')


GOLD, RD, DIM, AC, OK = "var(--gold-hi)", "#f08a7e", "rgb(232 220 194 / .3)", "var(--ac)", "#9fdcb4"


def smooth(pts, k=.5):
    """Нүктелер арқылы өтетін тегіс жол (жанамасы көлденең)."""
    d = f"M{pts[0][0]:g} {pts[0][1]:g}"
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        d += f"C{x0 + (x1 - x0) * k:g} {y0:g} {x1 - (x1 - x0) * k:g} {y1:g} {x1:g} {y1:g}"
    return d


def travel(d, nodes, under="", box=False):
    """Маршрут: d - жолдың пішіні (әр фильмде өзінікі), nodes: [(x, y, "u"|"d"|"l"|"r", anchor, аты, түсініктеме)], соңғысы - нәтиже."""
    out = [under, P(d, "k-thin", extra=' style="stroke-width:22;stroke:rgb(232 220 194 / .07);stroke-linejoin:round"'),
           P(d, "k-ac", a="draw .03 .7", extra=' id="k-road" style="stroke-width:4"')]
    n = len(nodes)
    for i, (x, y, pos, anchor, name, sub) in enumerate(nodes):
        t0, last = .06 + i * (.6 / max(1, n - 1)), i == n - 1
        out.append(C(x, y, 32, "k-halo", a=f"in {t0:.2f} {t0 + .1:.2f}"))
        if box or last:
            out.append(R(x - 22, y - 22, 44, 44, "k-gbox" if last else "k-box", 8, a=f"in {t0:.2f} {t0 + .08:.2f}; grow {t0:.2f} {t0 + .1:.2f} .4; lit {t0 + .04:.2f}", extra=FOCUS if last else ""))
            if last:
                out.append(P(f"M{x - 9} {y}l7 8l13 -15", "k-ln", a=f"draw {t0 + .06:.2f} {t0 + .14:.2f}"))
        else:
            out.append(C(x, y, 14, "k-dot", a=f"lit {t0:.2f}"))
        ls = name if isinstance(name, list) else [name]
        if pos == "u":
            ax, y0 = x, y - 52 - 42 * (len(ls) - 1) - (40 if sub else 0)
        elif pos == "d":
            ax, y0 = x, y + 74
        else:
            ax, y0 = (x + 44 if pos == "r" else x - 44), y + 12 - 21 * (len(ls) - 1) - (18 if sub else 0)
            anchor = "start" if pos == "r" else "end"
        if pos in "ud" and anchor != "middle":
            ax = x - 26 if anchor == "start" else x + 26
        out.append(TL(ax, y0, ls, "k-ta" if last else "k-tb", 42, anchor, a=f"in {t0:.2f} {t0 + .1:.2f}"))
        if sub:
            out.append(T_(ax, y0 + 42 * (len(ls) - 1) + 40, sub, "k-ts", anchor, a=f"in {t0 + .04:.2f} {t0 + .14:.2f}"))
    out.append(C(0, 0, 10, "k-gold", a="along .03 .72 k-road; out .74 .8", extra=' style="filter:drop-shadow(0 0 8px #f6e2b0)"'))
    return "".join(out)


def route(mod, h, lead, art, kicker="Маршрут"):
    S, st = _spec(mod)
    return dict(title="Маршрут", src=f"AO17 {S.KK}: кезеңдер мен сабақтар (академияның өз дерегі)", lay="c", cam="1 1.05 0 0 6 -6",
                kicker=kicker, h=h, lead=lead.format(**st), art=art)


def goal(mod, *words):
    """Маршруттың соңғы белгісі - академияның қорытынды парағы (PACK_TITLE); сөздер сол атаудан алынады."""
    S = importlib.import_module(mod)
    assert all(w.lower() in S.PACK_TITLE.lower() for ln in words for w in ln.split()), f"{mod}: {words} «{S.PACK_TITLE}» атауында жоқ"
    return list(words), f"{len(S.PACK)} тармақ"


def pace(art, k=.88):
    """Барлық қозғалысты сәл ертерек бітіреді: соңғы жазу шыққаннан кейін көрермен сызбаны оқып үлгереді."""
    f = lambda v: f"{float(v) * k:.3f}".rstrip("0").rstrip(".") or "0"
    def one(m):
        ops = []
        for op in m.group(1).split(";"):
            w = op.split()
            w[1:1 + (1 if w[0] == "lit" else 2)] = [f(v) for v in w[1:1 + (1 if w[0] == "lit" else 2)]]
            ops.append(" ".join(w))
        return f'data-a="{"; ".join(ops)}"'
    return re.sub(r'data-a="([^"]+)"', one, art)


def film(mod, drone, desc, scenes, fin_):
    S, _ = _spec(mod)
    return dict(id=S.ID, css=CSS, drone=drone, desc=desc, scenes=scenes, fin=fin_, colors=(S.A1, S.A2), kk=S.KK, en=S.EN)


# ======================================================================== ЖИ сауаттылығы: «Сенбе, тексер»
def _veg(k, x, y):
    """Көкөніс пен жеміс: (x, y) - сөреге тиген жері."""
    st = lambda c: f' style="fill:{c}"'
    leaf = lambda x_, y_: P(f"M{x_} {y_}q4 -24 28 -26q-2 24 -28 26Z", "k-fill", extra=st("#7fb889"))
    if k == "алма":
        return C(x, y - 34, 34, "k-fill", extra=st("#d9685c")) + leaf(x, y - 66)
    if k == "шие":
        return P(f"M{x - 20} {y - 34}Q{x - 6} {y - 70} {x + 14} {y - 86}Q{x + 20} {y - 60} {x + 24} {y - 34}", "k-ln", extra=' style="stroke:#7fb889"') \
            + C(x - 22, y - 20, 20, "k-fill", extra=st("#c0424b")) + C(x + 24, y - 20, 20, "k-fill", extra=st("#c0424b"))
    if k == "сәбіз":
        return P(f"M{x - 24} {y - 74}h48l-20 70q-4 8 -8 0Z", "k-fill", extra=st("#e79a4d")) + leaf(x - 4, y - 74) + P(f"M{x} {y - 74}q-22 -8 -24 -26", "k-ln", extra=' style="stroke:#7fb889"')
    if k == "қияр":
        return R(x - 50, y - 38, 100, 38, "k-fill", 19, extra=st("#6fa66d")) + P(f"M{x - 30} {y - 22}h.1M{x - 6} {y - 14}h.1M{x + 20} {y - 24}h.1", "k-ln", extra=' style="stroke:#a9d3a1;stroke-width:6"')
    if k == "картоп":
        return P(f"M{x - 42} {y - 24}q0 -32 38 -34q46 0 46 32q0 26 -40 26q-44 0 -44 -24Z", "k-fill", extra=st("#b98d5b"))
    return C(x, y - 38, 38, "k-fill", extra=st("#8fbf86")) + P(f"M{x} {y - 2}q-24 -34 -4 -70M{x} {y - 6}q28 -28 10 -62", "k-ln", extra=' style="stroke:#5f8f5c"')   # қырыққабат


def ailit():
    fact("ailit", "a01", "Айгерімнің таңы", "радиоқабылдағыш")
    fact("ailit", "a03", "алма мен шиені", "8 заттың 7-еуін", "сәбізден жаңылды")
    fact("ailit", "a05", "300 метр", "26 метр", "5 деректің 4-еуі")
    # 0 · Таң: төрт зат, екеуі мысалдан үйренген
    things = [("телефон", 130, 180, 1), ("оятқыш", 377, 100, 0), ("карта", 623, 100, 1), ("радио", 870, 180, 0)]
    s0 = [P("M395 500A105 105 0 0 1 605 500Z", "k-gold", a="grow .02 .4 .1; in .02 .1", extra=' style="transform-origin:50% 100%;fill-opacity:.85"')]
    for i in range(1, 6):
        an = math.radians(180 - i * 30)
        s0.append(L(500 + 130 * math.cos(an), 500 - 130 * math.sin(an), 500 + (158 + 12 * (i % 2)) * math.cos(an), 500 - (158 + 12 * (i % 2)) * math.sin(an), "k-ln", a=f"in {.26 + i * .02:.2f} {.36 + i * .02:.2f}"))
    s0.append(L(20, 500, 980, 500, "k-ln", extra=' style="stroke-width:2;opacity:.5"'))
    for i, (nm, x, y, ai) in enumerate(things):
        t0, t1 = .1 + i * .07, .44 + i * .06
        s0.append(R(x - 68, y - 68, 136, 136, "k-box", 26, a=f"in {t0:.2f} {t0 + .08:.2f}" + (f"; lit {t1:.2f}" if ai else ""), extra=FOCUS if nm == "карта" else ""))
        ic = {"телефон": R(x - 25, y - 46, 50, 92, "k-ln", 10, extra=NONE) + C(x - 9, y - 12, 3.5, "k-gold") + C(x + 9, y - 12, 3.5, "k-gold") + P(f"M{x - 11} {y + 6}q11 12 22 0"),
              "оятқыш": C(x, y + 4, 36, "k-ln") + P(f"M{x} {y - 18}V{y + 4}L{x + 16} {y + 14}M{x - 34} {y - 34}l14 -12M{x + 34} {y - 34}l-14 -12M{x - 22} {y + 34}l-8 12M{x + 22} {y + 34}l8 12"),
              "карта": P(f"M{x - 46} {y - 26}l30 -12l32 12l30 -12v64l-30 12l-32 -12l-30 12ZM{x - 16} {y - 38}v64M{x + 16} {y - 26}v64") + C(x + 24, y - 10, 7, "k-gold"),
              "радио": R(x - 46, y - 18, 92, 58, "k-ln", 8, extra=NONE) + C(x + 20, y + 11, 15, "k-ln") + P(f"M{x - 34} {y}h28M{x - 34} {y + 14}h28M{x - 30} {y - 18}l46 -30")}[nm]
        s0.append(G(ic, a=f"in {t0 + .02:.2f} {t0 + .1:.2f}"))
        s0.append(T_(x, y + 112, nm, "k-t", "middle", a=f"in {t0 + .02:.2f} {t0 + .1:.2f}"))
        s0.append(T_(x, y + 156, "ЖИ" if ai else "ЖИ емес", "k-ta" if ai else "k-ts", "middle", a=f"in {t1:.2f} {t1 + .06:.2f}"))
    # 1 · Нұрдың тәжірибесі: екі сөре
    s1 = [L(30, 190, 390, 190, "k-ln"), L(520, 190, 970, 190, "k-ln"), T_(210, 238, "көргені: екі жеміс", "k-ts", "middle")]
    for i, k in enumerate(("алма", "шие")):
        s1.append(G(_veg(k, 130 + i * 150, 186), a=f"in {.04 + i * .05:.2f} {.12 + i * .05:.2f}; move {.04 + i * .05:.2f} {.14 + i * .05:.2f} 0 -40"))
    s1.append(arrow(415, 140, 490, 140, a="draw .18 .24"))
    for i, k in enumerate(("сәбіз", "қияр")):
        x = 630 + i * 220
        s1.append(G(_veg(k, x, 186), a=f"in {.2 + i * .05:.2f} {.28 + i * .05:.2f}"))
        s1.append(T_(x, 70, "«жеміс»", "k-t k-red", "middle", a=f"in {.28 + i * .05:.2f} {.36 + i * .05:.2f}"))
    s1.append(T_(745, 238, "екеуін де жаңылды", "k-ts", "middle", a="in .34 .42"))
    s1 += [L(30, 440, 470, 440, "k-ln", a="in .4 .46"), T_(250, 488, "көкөніс қосылды", "k-ts", "middle", a="in .46 .54"), arrow(485, 390, 545, 390, a="draw .54 .6")]
    for i, k in enumerate(("алма", "шие", "картоп", "қырыққабат")):
        s1.append(G(_veg(k, 85 + i * 112, 436), a=f"in {.4 + i * .04:.2f} {.47 + i * .04:.2f}"))
    for i in range(8):
        x, y, bad = 610 + (i % 4) * 96, 340 + (i // 4) * 90, i == 5
        s1.append(C(x, y, 30, "k-box", a=f"in {.56 + i * .02:.2f} {.6 + i * .02:.2f}", extra=(RED if bad else ' style="fill:#12251a;stroke:#9fdcb4"') + (FOCUS if i == 3 else "")))
        s1.append(P(f"M{x - 11} {y - 11}l22 22M{x + 11} {y - 11}l-22 22" if bad else f"M{x - 13} {y}l9 10l17 -20", "k-badl" if bad else "k-okl", a=f"draw {.58 + i * .02:.2f} {.64 + i * .02:.2f}"))
    s1.append(T_(754, 520, "8 заттың 7-еуі дұрыс", "k-t", "middle", a="in .7 .76"))
    # 2 · Балқаш: терең жері 26 м, ЖИ айтқаны 300 м (екеуі бір масштабта)
    k, y0 = 1.32, 110
    s2 = [P(f"M130 {y0}C260 {y0} 300 {y0 + 26 * k:.1f} 500 {y0 + 26 * k:.1f}S740 {y0} 870 {y0}Z", "k-fill", a="in .02 .12", extra=' style="fill-opacity:.75"'),
          L(20, y0, 130, y0, "k-ln"), L(870, y0, 980, y0, "k-ln"), P(f"M130 {y0}C260 {y0} 300 {y0 + 26 * k:.1f} 500 {y0 + 26 * k:.1f}S740 {y0} 870 {y0}", "k-ln"),
          man(80, y0, 88, "k-man lit"), P(f"M630 {y0 - 6}h84l-16 20h-52ZM668 {y0 - 6}v-52l30 40h-30", "k-gbox"),
          P(f"M500 {y0 + 26 * k:.1f}V{y0 + 300 * k:.1f}M470 {y0 + 300 * k:.1f}h60", "k-badl", a="draw .16 .5", extra=' style="stroke-width:4"'),
          T_(540, y0 + 300 * k + 2, "ЖИ: 300 метр", "k-tb k-red", a="in .42 .5"),
          T_(540, 210, "оқулық: ≈ 26 метр", "k-tb", a="in .56 .66", extra=FOCUS)]
    for i in range(5):
        x, bad = 90 + i * 74, i == 4
        s2.append(C(x, 400, 28, "k-box", a=f"in {.22 + i * .05:.2f} {.27 + i * .05:.2f}", extra=RED if bad else ' style="fill:#12251a;stroke:#9fdcb4"'))
        s2.append(P(f"M{x - 10} 390l20 20M{x + 10} 390l-20 20" if bad else f"M{x - 12} 400l8 9l16 -18", "k-badl" if bad else "k-okl", a=f"draw {.26 + i * .05:.2f} {.32 + i * .05:.2f}"))
    s2.append(T_(60, 476, "5 деректің біреуі қате", "k-ts", a="in .5 .58"))
    # 3 · Маршрут: бойы өсетін үш оқушы және паспорт
    S, _ = _spec("ailit")
    names = {s[0]: s[1] for s in S.CC.STAGES}
    g, gs = goal("ailit", "ЖИ сауаттылығының", "паспорты")
    s3 = [L(30, 400, 970, 400, "k-ln", extra=' style="stroke-width:2;opacity:.5"')]
    for i, (sid, hh) in enumerate((("g14", 130), ("g59", 190), ("g1011", 250))):
        x, t0 = 110 + i * 232, .06 + i * .16
        s3.append(man(x, 400, hh, a=f"in {t0:.2f} {t0 + .1:.2f}; grow {t0:.2f} {t0 + .16:.2f} .6; lit {t0 + .12:.2f}", extra=' style="transform-origin:50% 100%"'))
        s3.append(T_(x, 450, names[sid], "k-tb", "middle", a=f"in {t0 + .04:.2f} {t0 + .12:.2f}"))
        s3.append(T_(x, 494, count(S, sid), "k-ts", "middle", a=f"in {t0 + .06:.2f} {t0 + .14:.2f}"))
    s3 += [R(775, 150, 190, 250, "k-gbox", 14, a="in .56 .64; move .56 .68 40 0", extra=FOCUS), C(870, 230, 40, "k-ln", a="draw .62 .7"), P("M852 230l12 14l24 -28", "k-ln", a="draw .68 .76"),
           L(810, 310, 930, 310, "k-thin", a="in .66 .72"), L(810, 345, 900, 345, "k-thin", a="in .66 .72"), TL(975, 60, g, "k-ta", 42, "end", a="in .6 .68"), T_(870, 450, gs, "k-ts", "middle", a="in .66 .74")]
    return film("ailit", [58.3, 87.3, 116.5],
                "AO17 ЖИ сауаттылығы академиясының фильмі: Айгерімнің таңы, Нұрдың көкөніспен тәжірибесі және Балқаштың тереңдігі туралы қате дерек. ЖИ-ді тануды, үйренуін түсінуді және жауабын тексеруді үйрететін маршрут.",
                [dict(title="Таң", src="1-сабақ: «Айгерімнің таңы»", lay="r", cam="1 1.05 -8 6 0 0", art="".join(s0),
                      kicker="ЖИ сауаттылығы академиясы", h="Айгерімнің таңы", lead="Телефон бетін таниды, карта кептелісті болжайды. Оятқыш пен радио да пайдалы, бірақ олар ештеңе үйренбейді. Айырманы бір сұрақ ашады: бұл зат мысалдан үйренді ме?"),
                 dict(title="Мысал", src="3-сабақ: «Нұрдың тәжірибесі»", lay="l", cam="1.02 1.05 6 -6 0 0", art="".join(s1),
                      kicker="Машина қалай үйренеді", h="Көрсетпегеніңді білмейді", lead="Нұр машинаға тек алма мен шиені көрсетті: сәбіз де, қияр да «жеміс» болып шықты. Картоп пен қырыққабат қосылғанда ол жаңа 8 заттың 7-еуін дұрыс тапты."),
                 dict(title="Тексеру", src="5-сабақ: «Жанельдің жобасы»; тереңдік бір масштабта салынған", lay="r", cam="1 1.05 0 0 -8 6", art="".join(s2),
                      kicker="Жауапты тексеру", h="Балқаш 300 метр ме?", lead="Жанель ЖИ-ден Балқаш туралы сұрады. Бес деректің біреуі қате болып шықты, ал сөйлемі дәл қалғандарындай сенімді еді. Жобаға ол тек оқулықпен тексергенін қосты."),
                 route("ailit", "Бірінші сыныптан он біріншіге", "{lessons} сабақ, {tools} құрал, {quiz} тест сұрағы. Әр жасқа өз кезеңі бар, соңында оқушы да, мұғалім де оқи алатын бір парақ қалады.", "".join(s3))],
                fin("ailit", "ЖИ-ді қай жерде тұрғанын тану, оған нақты сұрақ қою, жауабын тексеру және көмегін жасырмау."))


# ======================================================================== Сессия: «Соңғы түнге қалдырма»
def session():
    import session as S
    page = _norm(S.index_html())
    js = (S.ROOT / "assets/js/session.js").read_text(encoding="utf-8")
    assert "рейтинг × 60% + емтихан × 40%" in page and "(1-рубежка + 2-рубежка) / 2" in page, "session: баға формуласы өзгерді"
    assert '[80, "B"' in js and '[50, "D"' in js, "session: баға шкаласы өзгерді"
    subj = len(S.math_subjects())
    # 0 · Жатақхана: бір терезе жанып тұр
    s0 = ['<defs><radialGradient id="win"><stop offset="0" stop-color="#f6e2b0" stop-opacity=".5"/><stop offset="1" stop-color="#f6e2b0" stop-opacity="0"/></radialGradient></defs>',
          P("M130 520V60h740V520", "k-box", extra=' style="fill:#0f0c09"'), P("M110 60h780", "k-ln", extra=' style="opacity:.5"'), L(20, 520, 980, 520, "k-ln", extra=' style="opacity:.5"'),
          P("M945 40a46 46 0 1 0 30 78a38 38 0 1 1 -30 -78Z", "k-paper", a="in .02 .14", extra=' style="fill-opacity:.8"')]
    lit = (5, 2)
    for r in range(4):
        for c in range(9):
            x, y = 168 + c * 76, 95 + r * 104
            if (c, r) == lit:
                s0.append(C(x + 26, y + 36, 190, "k-gold", a="in .3 .6", extra=' style="fill:url(#win)"'))
                s0.append(R(x, y, 52, 72, "k-gold", 4, a="in .05 .12"))
                s0.append(P(f"M{x + 8} {y + 72}v-14q0 -16 18 -16t18 16v14ZM{x + 15} {y + 29}a11 11 0 1 0 22 0a11 11 0 1 0 -22 0Z", "k-fill", a="in .1 .16", extra=' style="fill:#1b130d"' + FOCUS))
            else:
                k = (c * 5 + r * 7) % 11
                s0.append(R(x, y, 52, 72, "k-box", 4, extra=' style="fill:#1a140e"'))
                if k < 5:   # түн ортасына қарай сөнетін терезелер
                    s0.append(R(x, y, 52, 72, "k-gold", 4, a=f"in 0 .02; out {.1 + k * .06:.2f} {.16 + k * .06:.2f}", extra=' style="fill-opacity:.55"'))
    # 1 · Он екі тақырып: бір түннен алты күнге
    s1 = [L(20, 400, 980, 400, "k-ln", extra=' style="stroke-width:2;opacity:.6"')]
    X = lambda d: 30 + d * 136
    for i in range(12):
        d, r = i // 2, i % 2
        x, y, weak = X(d), 336 - r * 62, i < 4
        sx, sy = X(6) + 6, 366 - i * 30
        t0 = .22 + (11 - i) * .025
        s1.append(R(x, y, 112, 54, "k-gbox" if weak else "k-box", 10, a=f"move {t0:.2f} {t0 + .22:.2f} {sx - x} {sy - y}", extra=(FOCUS if i == 0 else "") + ("" if weak else ' style="fill:color-mix(in srgb, var(--ac2) 34%, #0b0806);stroke:var(--ac)"')))
    for d in range(6):
        s1.append(T_(X(d) + 56, 446, str(d + 1), "k-t", "middle", a=f"in {.3 + d * .04:.2f} {.38 + d * .04:.2f}"))
    s1 += [T_(X(3) - 12, 500, "күн сайын екі тақырып", "k-ts", "middle", a="in .5 .58"), P(f"M{X(6) + 40} 400V250h70l-16 24l16 24h-70", "k-ln", a="draw .62 .72"), T_(980, 446, "бақылау", "k-ta", "end", a="in .62 .7"),
           G(R(30, 170, 40, 28, "k-gbox", 6) + T_(84, 196, "әлсіз тақырып бірінші", "k-t"), a="in .66 .74")]
    # 2 · Қорытынды баға: рейтинг 60%, емтихан 40%
    r1, r2, want = 62, 78, 80
    rate = (r1 + r2) / 2
    have = rate * .6
    need = (want - have) / .4
    assert (rate, have, need) == (70, 42, 95)
    X = lambda v: 60 + v * 8.8
    s2 = [R(X(0), 230, 880, 90, "k-box", 12), R(X(0), 230, have * 8.8, 90, "k-fill", 12, a="grow .08 .34", extra=' style="transform-origin:0 50%"'),
          R(X(have), 230, (want - have) * 8.8, 90, "k-gold", 4, a="grow .46 .7", extra=' style="transform-origin:0 50%"' + FOCUS),
          TL(X(0), 130, ["рейтинг 70 × 60%"], "k-t", a="in .1 .2"), T_(X(0), 184, f"{have:g} балл", "k-ta", a="in .2 .3"),
          TL(X(have) + 6, 130, [f"емтихан {need:g} × 40%"], "k-t", a="in .5 .6"), T_(X(have) + 6, 184, f"{want - have:g} балл", "k-tb", a="in .6 .7"),
          L(X(want), 206, X(want), 352, "k-ln", a="draw .36 .44"), T_(X(want), 398, "B · 80", "k-tb", "middle", a="in .38 .46"),
          L(X(50), 320, X(50), 352, "k-thin"), T_(X(50), 398, "өту · 50", "k-ts", "middle"), T_(X(0), 398, "0", "k-ts", "middle"), T_(X(100), 398, "100", "k-ts", "end"),
          T_(500, 488, f"Рубежкалар {r1} және {r2}: емтиханнан {need:g} керек", "k-t", "middle", a="in .7 .78")]
    # 3 · Маршрут: түннен таңға
    for w in ("Диагностика", "Жоспар", "Белсенді қайталау", "Жаңа нұсқа", "Соңғы күн"):
        assert w + "." in page, f"session: «{w}» қадамы өзгерді"
    pts = [(120, 400), (315, 290), (505, 290), (690, 190), (905, 120)]
    d = smooth([(50, 430)] + pts)
    under = P("M96 290a34 34 0 1 0 22 58a28 28 0 1 1 -22 -58Z", "k-paper", extra=' style="fill-opacity:.6"') + "".join(
        L(905 + 58 * math.cos(math.radians(a)), 120 + 58 * math.sin(math.radians(a)), 905 + 76 * math.cos(math.radians(a)), 120 + 76 * math.sin(math.radians(a)), "k-ln", a="in .66 .74") for a in range(180, 361, 30))
    s3 = travel(d, [(*pts[0], "d", "start", "Диагностика", None), (*pts[1], "u", "middle", "Жоспар", None), (*pts[2], "d", "middle", ["Белсенді", "қайталау"], None),
                    (*pts[3], "u", "middle", "Жаңа нұсқа", None), (*pts[4], "d", "end", ["Соңғы күн:", "ұйқыңды", "қандыр"], None)], under)
    src = "Сессия академиясы: калькулятор мен дайындалу әдісі"
    return dict(id="session", css=CSS, drone=[49, 73.4, 98], colors=(S.A1, S.A2), kk=S.NAME, en=S.EN,
                desc="AO17 Сессия академиясының фильмі: рубежка алдындағы түн, он екі тақырыпты алты күнге бөлу, қорытынды бағаның есебі және дайындалудың бес қадамы.",
                scenes=[dict(title="Түнгі терезе", src="Көркем кадр: рубежка алдындағы түн", lay="r", cam="1 1.1 0 0 0 0", art="".join(s0),
                             kicker="Сессия академиясы", h="Ертең рубежка", lead="Жатақханада бір ғана терезе жанып тұр. Мадина жарты семестрдің он екі тақырыбын бір түнге сыйғызбақ. Үлгермейтінін өзі де біледі."),
                        dict(title="Жоспар", src="Мысал: 12 тақырып, 6 күн (сандар шартты)", lay="l", cam="1.02 1.05 6 -6 0 0", art="".join(s1),
                             kicker="Сессия жоспарлаушысы", h="Бір түн емес, алты күн", lead="Бақылаудың күнін қосасың, қалған күндерге тақырыптар бөлінеді: күніне екеу. Сынақта қате көп кеткен тақырып тізімнің басына шығады."),
                        dict(title="Қорытынды баға", src=src + "; рубежка балдары мысал үшін", lay="r", cam="1 1.05 -6 6 0 0", art="".join(s2),
                             kicker="Баға калькуляторы", h="Қанша керегін алдын ала біл", lead="Рейтинг 60%, емтихан 40%. Екі рубежкадан кейін «B» үшін емтиханнан қанша балл керегі бірден көрінеді. Университетіңде үлес басқаша болса, өзгерте аласың."),
                        dict(title="Маршрут", src=src, lay="c", cam="1 1.05 0 0 6 -6", art=s3,
                             kicker="Дайындалу әдісі", h="Түннен таңға дейін бес қадам", lead=f"Математикадан {subj} пән, бағдарламалаудан C++ пен Java. Сынақтың нұсқасы әр жолы өзгереді, уақыт бақылаудағыдай өлшенеді.")],
                fin=dict(lead="1-рубежка, 2-рубежка және сессия: диагностика, күндік жоспар, уақытпен өтетін сынақ және қатенің түсіндірмесі.", src=S.EN,
                         second=("Математикадан сынақ", "../../academy/session/math.html")))


# ======================================================================== World Simulator: «Шешім сенікі»
def world():
    import world_content as W
    fact("world", "w01", "500 EUR", "252 500", "476", "505,00", "530,46")
    left = 500 * 505 / 476 - 530.46
    assert 0 < left < .01
    # 0 · Валюта: үш тиын, бір қиқым
    s0 = []
    for i, (x, t, sub) in enumerate(((140, "500 €", "клиент берді"), (500, "252" + NB + "500 ₸", "банк есептеді"), (860, "530,46 $", "клиент алды"))):
        t0 = .04 + i * .18
        s0.append(C(x, 210, 124, "k-gbox" if i == 2 else "k-box", a=f"in {t0:.2f} {t0 + .08:.2f}; grow {t0:.2f} {t0 + .14:.2f} .6", extra=FOCUS if i == 2 else ""))
        s0.append(C(x, 210, 106, "k-thin", a=f"in {t0:.2f} {t0 + .1:.2f}"))
        s0.append(T_(x, 224, t, "k-tb", "middle", a=f"in {t0 + .03:.2f} {t0 + .1:.2f}"))
        s0.append(T_(x, 384, sub, "k-ts", "middle", a=f"in {t0 + .05:.2f} {t0 + .13:.2f}"))
        if i < 2:
            s0.append(arrow(x + 136, 210, x + 222, 210, a=f"draw {t0 + .12:.2f} {t0 + .19:.2f}"))
            s0.append(T_(x + 180, 168, ("× 505", "÷ 476")[i], "k-ts", "middle", a=f"in {t0 + .12:.2f} {t0 + .19:.2f}"))
    s0.append(C(860, 440, 8, "k-gold", a="in .5 .52; move .5 .66 0 -130"))
    s0.append(T_(836, 454, f"қалдық: {num(left, 4)} $", "k-t", "end", a="in .62 .7"))
    s0.append(T_(500, 526, "Ол кімде қалады? Шешімді сен жазасың.", "k-ti", "middle", a="in .7 .78"))
    # 1 · 24 операция, бір ереже
    tp, fp, fn = W.fraud_eval(True, 500000, False, False, False, 0)[:3]
    assert (tp, fp, fn) == (1, 2, 9) and len(W.FRAUD_TX) == 24
    s1 = []
    for i, (_id, amt, _cc, _h, _n, _v, bad) in enumerate(W.FRAUD_TX):
        x, y = 30 + (i % 8) * 120, 20 + (i // 8) * 118
        s1.append(R(x, y, 100, 92, "k-box", 12, a=f"in {.02 + i * .006:.3f} {.08 + i * .006:.3f}", extra=FOCUS if _id == "T13" else ""))
        s1.append(L(x + 18, y + 66, x + 60, y + 66, "k-thin"))
        s1.append(C(x + 50, y + 36, 15, "k-dim"))
        if bad:
            s1.append(C(x + 50, y + 36, 15, "k-bad", a=f"in {.44 + (i % 8) * .02:.2f} {.52 + (i % 8) * .02:.2f}"))
        if amt > 500000:
            s1.append(R(x - 6, y - 6, 112, 104, "k-ln", 16, a="draw .22 .36", extra=' style="fill:none;stroke-width:5"'))
    s1 += [R(30, 408, 44, 40, "k-ln", 8, a="in .3 .38", extra=NONE), T_(92, 442, f"ереже ұстағаны: {tp + fp}", "k-t", a="in .3 .38"),
           C(52, 500, 15, "k-bad", a="in .56 .62"), T_(92, 513, f"шын алаяқтық: {tp + fn}", "k-t", a="in .56 .62"), T_(970, 478, f"сәйкесі: {tp}", "k-tb", "end", a="in .66 .74")]
    # 2 · Скрининг: 198 оң нәтиже
    n = 10000
    sick = n // 100
    tpos, fpos = round(sick * .99), round((n - sick) * .01)
    assert (tpos, fpos) == (99, 99)
    fact("world", "w07", "Таралу 1%", "99 / 198 = 50%")
    grid = lambda x0: [(x0 + (i % 11) * 37, 100 + (i // 11) * 37) for i in range(99)]
    s2 = [dots(grid(50), 12, GOLD, a="in .1 .24", extra=FOCUS), dots(grid(580), 12, RD, a="in .3 .44"),
          T_(235, 56, f"{tpos} адам: ауру", "k-tb", "middle", a="in .14 .24"), T_(765, 56, f"{fpos} адам: сау", "k-tb k-red", "middle", a="in .34 .44"),
          T_(500, 462, f"Тест {tpos + fpos} адамға «оң» деді,", "k-t", "middle", a="in .52 .6"), T_(500, 510, "жартысы ғана шын ауру", "k-ta", "middle", a="in .58 .66")]
    # 3 · Үш есік
    S, _ = _spec("world")
    g, gs = goal("world", "Миссия 001-003")
    s3 = [L(20, 400, 980, 400, "k-ln", extra=' style="stroke-width:2;opacity:.5"')]
    doors = [("Банк", count(S, "core", "project"), "M{x} 196l-44 26h88ZM{l} 232v44M{x} 232v44M{r} 232v44M{ll} 288h96"), ("IT компания", count(S, "core2", "project2"), "M{l} 210l-22 26l22 26M{r} 210l22 26l-22 26M{x} 206l-6 62"),
             ("Аурухана", count(S, "core3", "project3"), "M{x} 200v72M{ll2} 236h72")]
    for i, (nm, sub, ic) in enumerate(doors):
        x, t0 = 120 + i * 262, .06 + i * .16
        s3.append(P(f"M{x - 84} 400V180q0 -52 84 -52t84 52V400Z", "k-box", a=f"in {t0:.2f} {t0 + .08:.2f}; lit {t0 + .08:.2f}"))
        s3.append(P(ic.format(x=x, l=x - 30, r=x + 30, ll=x - 48, ll2=x - 36), "k-ln", a=f"in {t0 + .06:.2f} {t0 + .16:.2f}"))
        s3.append(C(x + 56, 340, 7, "k-gold"))
        s3.append(T_(x, 452, nm, "k-tb", "middle", a=f"in {t0 + .04:.2f} {t0 + .12:.2f}"))
        s3.append(T_(x, 496, sub, "k-ts", "middle", a=f"in {t0 + .06:.2f} {t0 + .14:.2f}"))
    s3 += [P("M875 400V150", "k-ln", a="draw .54 .62"), P("M875 150h100l-24 34l24 34h-100Z", "k-gbox", a="in .6 .68", extra=FOCUS), T_(890, 452, "Жоба", "k-ta", "middle", a="in .6 .68"), T_(890, 496, gs, "k-ts", "middle", a="in .64 .72")]
    f = film("world", [55, 73.4, 110],
             "AO17 World Simulator фильмі: 500 еуроның доллардағы қалдығы, 24 операциядағы алаяқтық және 99% дәл тесттің 198 оң нәтижесі. Банк, IT компания және аурухана миссияларында шешімді өзің қабылдайсың.",
             [dict(title="Банк", src="1-сабақ: кросс-айырбас қадаммен", lay="r", cam="1 1.05 -6 6 0 0", art="".join(s0),
                   kicker="Миссия 001: банктегі бірінші күн", h="Бір қиқым қайда кетті?", lead="Клиент 500 еуроны долларға ауыстырады. Банк теңгемен есептеп, 530,46 доллар береді. Қалған қиқым ұсақ көрінеді, бірақ банк мұндай шешімді күнде қабылдайды."),
              dict(title="Фрод", src="3-сабақтың 24 операциясы (ойдан алынған)", lay="l", cam="1.02 1.05 6 -6 0 0", art="".join(s1),
                   kicker="Алаяқтықты іздеу", h="Ереже он алаяқтың біреуін ұстады", lead="«500 000 теңгеден көп болса, тоқтат» деген ереже сенімді көрінеді. Бірақ ол екі адал клиентті ұстап, тоғыз алаяқты өткізіп жіберді. Ережені өзің түзетесің."),
              dict(title="Аурухана", src="7-сабақ: таралу 1%, сезімталдық 99%, ерекшелік 99%", lay="r", cam="1 1.05 0 0 -6 6", art="".join(s2),
                   kicker="Миссия 003: скрининг", h="Дәл тест те жаңылады", lead="10 000 адамның 100-і ауру, тест 99% дәл. Сонда да «оң» деген жауаптың жартысы жалған. Адамға не айтарыңды алдымен есептеп аласың."),
              route("world", "Үш есік, үш жұмыс күні", "{lessons} сабақ, {tools} құрал, {quiz} тест сұрағы, шамамен {hours} сағат. Компаниялар мен деректер ойдан алынған, ал есептер кәдімгі жұмыстағыдай.", "".join(s3))],
             fin("world", "Банк, IT компания және аурухана: деректі оқып, есептеп, шешім қабылдап, салдарын көресің."))
    f["name"] = S.EN   # толық атауы экранға ұзын
    return f


# ======================================================================== AI Research және AGI: «Тұмандағы еңіс»
def agi():
    import agi_content as A
    mse0 = sum(y * y for y in A.GD_Y) / len(A.GD_Y)
    run = [mse0] + A.gd_run(.5, 6)
    fact("agi", "a01", num(run[0], 3), num(run[1], 3), "тау беткейі")
    # 0 · Еңіс: биіктік - шын есептелген MSE
    cx, D, base = 590, 480, 500
    H = lambda u: base - 400 * u * u
    pts = " L".join(f"{cx + D * k / 40:.0f} {H(k / 40):.1f}" for k in range(-41, 33))
    pos = [(cx - D * math.sqrt(m / mse0), H(math.sqrt(m / mse0))) for m in run]
    walk = "M" + " L".join(f"{cx - D * u:.0f} {H(u):.1f}" for u in [1 - i / 30 for i in range(31)] if u >= math.sqrt(run[-1] / mse0) - .02)
    land = f"M-700 70C-300 40 {cx + D * -41 / 40 - 90:.0f} {H(41 / 40) - 60:.0f} " + pts + f"C{cx + D * .8 + 90:.0f} {H(.8) - 130:.0f} 1250 90 1700 60"
    s0 = [P(land + "V900H-700Z", "k-fill2", extra=' style="fill:url(#land)"'), P(land, "k-ln", extra=' style="stroke-opacity:.8"'), P(walk, "k-thin", extra=' id="k-hill" style="stroke:none"')]
    for i, (x, y) in enumerate(pos[:4]):
        s0.append(C(x, y, 9 if i else 11, "k-gold", a=f"in {.1 + i * .16:.2f} {.14 + i * .16:.2f}", extra=FOCUS if i == 3 else ""))
    s0.append(G(man(0, 0, 96, "k-man lit") + C(30, -46, 9, "k-gold") + C(30, -46, 120, "k-gold", extra=' style="fill:url(#lamp)"'), a="along .1 .62 k-hill"))
    s0 += [T_(pos[0][0] + 74, pos[0][1] + 6, f"қате {num(run[0], 3)}", "k-tb", a="in .06 .14"),
           T_(pos[1][0] - 40, pos[1][1] - 160, f"бір қадамнан кейін {num(run[1], 3)}", "k-tb", a="in .42 .5"),
           L(pos[1][0] - 6, pos[1][1] - 16, pos[1][0] + 14, pos[1][1] - 142, "k-thin", a="in .42 .5")]
    for x, y, rx, ry, t in ((640, 330, 330, 70, .3), (520, 410, 330, 56, .42), (330, 250, 260, 50, .2)):
        s0.append(f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="url(#fog)" data-a="out {t:.2f} {t + .26:.2f}"/>')
    s0 += [f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="url(#fog)" fill-opacity="{o}"/>' for x, y, rx, ry, o in ((900, 390, 330, 70, .8), (700, 490, 460, 60, .7), (120, 470, 420, 70, .6))]
    s0.insert(0, '<defs><radialGradient id="fog"><stop offset="0" stop-color="#e8dcc2" stop-opacity=".42"/><stop offset="1" stop-color="#e8dcc2" stop-opacity="0"/></radialGradient>'
              '<radialGradient id="lamp"><stop offset="0" stop-color="#f6e2b0" stop-opacity=".6"/><stop offset="1" stop-color="#f6e2b0" stop-opacity="0"/></radialGradient>'
              '<linearGradient id="land" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5b21b6" stop-opacity=".5"/><stop offset=".65" stop-color="#5b21b6" stop-opacity=".1"/><stop offset="1" stop-color="#5b21b6" stop-opacity="0"/></linearGradient></defs>')
    # 1 · Attention: «ол» қай сөзге қарайды
    w = A.attn_row(A.ATT_QUERY)[1]
    assert A.ATT_TOKENS == ["Айгерім", "кітапты", "оқыды", "ол"] and max(w) == w[0]
    xs = [120, 380, 620, 850]
    s1 = []
    for i, (t, x) in enumerate(zip(A.ATT_TOKENS, xs)):
        t0 = .04 + i * .05
        if i < 3:
            hh = 330 - (850 - x) * .4
            s1.append(P(f"M850 350C850 {hh:.0f} {x} {hh:.0f} {x} 350", "k-ac", a=f"draw {.3 + (2 - i) * .1:.2f} {.46 + (2 - i) * .1:.2f}", extra=f' style="stroke-width:{max(3, w[i] * 36):.0f};stroke-opacity:{.35 + w[i]:.2f};stroke-linecap:butt"'))
        s1.append(T_(x, 408, t + ("," if i == 2 else ""), "k-tb" if i in (0, 3) else "k-t", "middle", a=f"in {t0:.2f} {t0 + .08:.2f}", extra=(FOCUS if i == 0 else "")))
        s1.append(T_(x, 466, f"{round(w[i] * 100)}%", "k-ta" if i == 0 else "k-ts", "middle", a=f"in {.42 + (3 - i) * .08:.2f} {.5 + (3 - i) * .08:.2f}"))
    s1 += [L(808, 424, 892, 424, "k-ln", a="draw .22 .28"), T_(500, 534, "«ол» сөзінің назары қалай бөлінеді", "k-ts", "middle", a="in .7 .78")]
    # 2 · Үш seed
    M = {m[0]: m[2] for m in A.CLAIM_MODELS}
    fact("agi", "a04", "86,0; 84,1; 87,9", "4,8 пайыздық")
    X = lambda v: 60 + (v - 80) * 98
    mean = lambda v: sum(v) / len(v)
    s2 = [L(40, 420, 970, 420, "k-ln", extra=' style="stroke-width:2;opacity:.5"')]
    for v in (80, 82, 84, 86, 88):
        s2 += [L(X(v), 412, X(v), 428, "k-thin"), T_(X(v), 470, f"{v}%", "k-ts", "middle")]
    for k, y, cls in (("A", 330, DIM), ("B", 200, AC)):
        s2.append(dots([(X(v), y) for v in M[k]], 12 if k == "A" else 17, cls, a=f"in {.08 if k == 'A' else .2:.2f} {.18 if k == 'A' else .3:.2f}"))
        s2.append(L(X(min(M[k])), y, X(max(M[k])), y, "k-thin", a="in .2 .3"))
    s2 += [T_(X(mean(M["A"])) + 90, 342, f"A моделі: {num(mean(M['A']), 1)}%", "k-ts", a="in .12 .2"),
           T_(970, 116, "«87,9% дәлдік!»", "k-t k-red", "end", a="in .32 .4"), L(706, 104, 974, 104, "k-badl", a="draw .52 .6"),
           L(X(mean(M["B"])), 160, X(mean(M["B"])), 240, "k-ln", a="draw .6 .66"), C(X(87.9), 200, 28, "k-badl", a="draw .32 .4"),
           T_(40, 60, "орташа 86,0% (84,1-87,9)", "k-tb", a="in .62 .7", extra=FOCUS), T_(40, 112, "үш қайталау, бір дерек жиыны", "k-ts", a="in .68 .76")]
    assert f'{mean(M["B"]):.1f}' == "86.0"
    # 3 · Маршрут: ойпаңға түсетін жол
    S, _ = _spec("agi")
    g, gs = goal("agi", "Зерттеушінің", "портфолиосы")
    pts = [(70, 130), (300, 240), (560, 340), (880, 440)]
    s3 = travel(smooth(pts), [(*pts[0], "u", "start", "Модель қалай үйренеді", count(S, "core", "project")), (*pts[1], "u", "start", "Тілдік модель", count(S, "core2", "project2")),
                              (*pts[2], "u", "start", "Күшейтпелі оқыту", count(S, "core3", "project3")), (*pts[3], "d", "end", g, None)])
    return film("agi", [46.2, 69.3, 92.5],
                "AO17 AI Research және AGI академиясының фильмі: тұмандағы еңіспен түскен жолаушы сияқты градиенттік түсу, «ол» сөзінің назары және үш қайталаудың адал нәтижесі.",
                [dict(title="Еңіс", src="1-сабақтың дерегі: биіктік - шын есептелген MSE, η = 0,5", lay="r", cam="1 1.06 -10 8 0 0", art="".join(s0),
                      kicker="AI Research және AGI академиясы", h="Тұманда төмен қарай", lead="Ойпаң көрінбейді, бірақ аяқ астындағы еңіс сезіледі. Модель де солай үйренеді: қате қай жаққа кемісе, сол жаққа қадам басады."),
                 dict(title="Назар", src="3-сабақ: «ол» сұранысының attention салмақтары", lay="l", cam="1.02 1.05 6 -6 0 0", art="".join(s1),
                      kicker="Attention", h="«Ол» деген кім?", lead="Сен бірден түсіндің: Айгерім. Модель мұны көбейту мен қосу арқылы табады: әр сөзге салмақ береді, ең үлкені Айгерімге тиеді. Осы төрт санды қолмен есептейсің."),
                 dict(title="Адал нәтиже", src="4-сабақ: ойдан алынған тәжірибе, үш seed", lay="r", cam="1 1.05 0 0 -6 6", art="".join(s2),
                      kicker="Зерттеушінің тәртібі", h="Үздігін емес, бәрін айт", lead="Модель үш рет үйретілді, нәтиже үш түрлі шықты. Біреу ең жақсысын жарнамалайды, зерттеуші орташасы мен шашырауын жазады. AGI туралы сөзге де осылай қарайсың."),
                 route("agi", "Қатеден ойпаңға дейін", "{lessons} сабақ, {tools} зертхана, {quiz} тест сұрағы, шамамен {hours} сағат. Бәрі браузерде: нейрон желісін де, агентті де өз көзіңмен үйретесің.", s3)],
                fin("agi", "Модельдің ішін есептеп көру, тәжірибені қайталау және нәтижесін асыра айтпау."))


# ======================================================================== Robotics: «Өз орнын іздеген робот»
def robotics():
    import robotics_content as RC
    import robotics_m2 as M2
    three = RC.SENS_MEAS[4:7]
    true = RC.SENS_TRUE[6]
    med, avg = sorted(three)[1], sum(three) / 3
    fact("robotics", "r01", num(med, 1), num(avg, 1), num(three[2], 1), f"{true} см")
    # 0 · Жаңғырық: шын сөре және елес сөре (бір масштабта, 1 см = 3 бірлік)
    k, x0 = 3, 130
    s0 = [L(20, 400, 980, 400, "k-ln", extra=' style="stroke-width:2;opacity:.5"'), robot(80, 400, a="in .02 .1")]
    for i in range(6):
        r = 90 + i * 84
        dx, dy = r * math.cos(.38), r * math.sin(.38)
        s0.append(P(f"M{x0 + dx:.0f} {302 - dy:.0f}A{r} {r} 0 0 1 {x0 + dx:.0f} {302 + dy * .5:.0f}", "k-ac", a=f"in {.1 + i * .04:.2f} {.14 + i * .04:.2f}", extra=f' style="stroke-opacity:{.9 - i * .11:.2f}"'))
    wx, gx = x0 + true * k, x0 + three[2] * k
    s0 += [R(wx, 130, 60, 270, "k-gbox", 6, a="in .06 .14"), L(wx, 210, wx + 60, 210, "k-thin"), L(wx, 300, wx + 60, 300, "k-thin"),
           R(gx, 130, 60, 270, "k-badl", 6, a="in .38 .46", extra=' style="fill:none;stroke-dasharray:10 10"'),
           T_(wx + 30, 104, f"шын: {true} см", "k-tb", "middle", a="in .14 .22"), T_(990, 50, f"жаңғырық: {num(three[2], 1)} см", "k-t k-red", "end", a="in .4 .48"),
           T_(30, 470, f"үш өлшемнің орташасы {num(avg, 1)}", "k-t k-red", a="in .52 .6"), T_(30, 524, f"үш өлшемнің медианасы {num(med, 1)}", "k-ta", a="in .6 .68", extra=FOCUS)]
    # 1 · Одометрия: оң дөңгелегі 1% үлкен робот, 20 секунд
    n = M2.odo_numbers()
    fact("robotics", "r05", num(n["deg"], 1) + "°", num(n["err"], 2) + " м")
    sc, ox, oy = 70, 80, 400
    path = [M2.odo(0, 0, 0, .5, .5 * (1 + M2.ODO_ERR), t) for t in range(0, 21)]
    PT = [(ox + p[0] * sc, oy - p[1] * sc) for p in path]
    d = "M" + " L".join(f"{x:.1f} {y:.1f}" for x, y in PT)
    ex, ey = PT[-1]
    top = lambda x, y, g=False: G(R(x - 34, y - 26, 68, 52, "k-gbox", 10, extra=' style="fill:none;stroke-dasharray:8 8"' if g else "") + P(f"M{x + 6} {y - 12}l14 12l-14 12", "k-ln"))
    s1 = [P("".join(f"M{x} 40V500" for x in range(ox, 1000, sc)) + "".join(f"M60 {y}H980" for y in range(oy - sc * 4, oy + sc + 1, sc)), "k-thin", extra=' style="stroke-opacity:.1"'),
          L(ox, oy, ox + 10 * sc, oy, "k-dash", a="in .06 .16"), P(d, "k-ac", a="draw .12 .56", extra=' id="k-odo" style="stroke-width:5"'),
          G(top(0, 0), a="along .12 .56 k-odo"), G(top(ox + 10 * sc, oy, True), a="in .5 .56"),
          L(ex, ey + 30, ox + 10 * sc, oy - 30, "k-badl", a="draw .58 .64"), T_(ox + 10 * sc + 18, (ey + oy) / 2 + 14, f"{num(n['err'], 2)} м", "k-tb k-red", "start", a="in .62 .7", extra=FOCUS),
          T_(930, ey - 48, "шын орны", "k-ta", "end", a="in .56 .62"), T_(930, oy + 76, "робот ойлаған орын", "k-t", "end", a="in .52 .6"),
          T_(60, 100, "оң дөңгелек 1% үлкен", "k-t", a="in .16 .24"), T_(60, 150, "20 секунд", "k-ts", a="in .2 .28")]
    # 2 · Манипулятор
    t1, t2 = 30, 60
    x, y = RC.arm_fk(t1, t2)[:2]
    fact("robotics", "r03", "θ₁ = 30°, θ₂ = 60°", "(0,87; 1,2)")
    assert (round(x, 2), round(y, 2)) == (.87, 1.2)
    sc, bx, by = 246, 160, 500
    exx, eyy = bx + sc * math.cos(math.radians(t1)), by - sc * math.sin(math.radians(t1))
    tx, ty = bx + x * sc, by - y * sc
    rmin, rmax = .3 * sc, 1.7 * sc
    pivot = lambda px, py: f' style="transform-box:view-box;transform-origin:{px:.1f}px {py:.1f}px"'
    s2 = [L(20, by, 980, by, "k-ln", extra=' style="stroke-width:2;opacity:.5"'),
          P(f"M{bx + rmax:.0f} {by}A{rmax:.0f} {rmax:.0f} 0 0 0 {bx} {by - rmax:.0f}", "k-dash", a="in .06 .14"), P(f"M{bx + rmin:.0f} {by}A{rmin:.0f} {rmin:.0f} 0 0 0 {bx} {by - rmin:.0f}", "k-dash", a="in .06 .14"),
          R(tx - 34, ty - 74, 68, 62, "k-gbox", 8, a="in .1 .18"), P(f"M{tx - 34} {ty - 50}h68M{tx} {ty - 74}v24", "k-thin"),
          G(L(bx, by, exx, eyy, "k-ac", extra=' style="stroke-width:26"')
            + G(L(exx, eyy, tx, ty, "k-ac", extra=' style="stroke-width:20;stroke-opacity:.75"') + P(f"M{tx - 20:.1f} {ty - 14:.1f}v14h40v-14", "k-ln", extra=' style="stroke-width:6"') + C(exx, eyy, 17, "k-gold"),
                a="rot .3 .62 70 0", extra=pivot(exx, eyy)), a="rot .14 .5 -56 0", extra=pivot(bx, by)),
          C(bx, by, 24, "k-gold"), C(tx, ty, 6, "k-gold", a="in .62 .66", extra=FOCUS),
          T_(640, 170, "буындар", "k-ts", a="in .2 .28"), T_(640, 222, "30° және 60°", "k-tb", a="in .24 .32"),
          T_(640, 310, "ұшы", "k-ts", a="in .56 .64"), T_(640, 362, f"x = {num(x, 2)} м", "k-ta", a="in .58 .66"), T_(640, 412, f"y = {num(y, 2)} м", "k-ta", a="in .62 .7")]
    # 3 · Маршрут: қойманың дәліздері
    S, _ = _spec("robotics")
    g, gs = goal("robotics", "Робот инженерінің", "портфолиосы")
    shelves = "".join(R(xx, yy, ww, 44, "k-box", 6, extra=' style="stroke-opacity:.5;fill-opacity:.5"') for xx, yy, ww in ((250, 256, 130), (250, 320, 130), (560, 256, 130), (560, 320, 130)))
    s3 = travel("M50 440H200V160H470V400H760V160H930",
                [(200, 440, "d", "middle", "Сезу, басқару, жол", count(S, "core", "project")), (335, 160, "u", "middle", "Локализация", count(S, "core2", "project2")),
                 (640, 400, "d", "middle", "Компьютерлік көру", count(S, "core3", "project3")), (930, 160, "u", "end", g, None)], shelves)
    return film("robotics", [51.9, 77.8, 103.8],
                "AO17 Robotics академиясының фильмі: жалған жаңғырық, 20 секундта 1,67 метрге адасқан робот және қорапқа жеткен екі буынды қол. Сезу, басқару, локализация және көру маршруты.",
                [dict(title="Жаңғырық", src="1-сабақтың 5-7-өлшемдері; қашықтық бір масштабта", lay="r", cam="1 1.05 -8 8 0 0", art="".join(s0),
                      kicker="Robotics академиясы", h="Датчик жоқ сөрені көрді", lead="Түнгі қойма. Робот алдындағы сөрені өлшейді, ал үшінші сигнал басқа жерден шағылып келді. Орташа мән оған сенеді, медиана елемейді."),
                 dict(title="Дрейф", src="5-сабақ: 0,5 м/с, 20 секунд, дөңгелек арасы 0,30 м", lay="l", cam="1.02 1.05 6 -6 0 0", art="".join(s1),
                      kicker="Одометрия", h="«Түзу жүрдім» деп ойлайды", lead="Бір дөңгелек титтей үлкен. 20 секундта бағыт 19,1°-қа, орын 1,67 метрге ауытқиды, ал робот мұны сезбейді. Сондықтан ол өз есебін маякпен салыстыруды үйренеді."),
                 dict(title="Қол", src="3-сабақ: буындары 1,0 және 0,7 метр", lay="r", cam="1 1.05 0 0 -6 6", art="".join(s2),
                      kicker="Кинематика", h="Екі буын, бір нүкте", lead="Қораптың орны белгілі. Ал иық пен шынтақты неше градусқа бұру керек? Алдымен қағазда есептейсің, сосын симуляторда қолды өзің жеткізесің."),
                 route("robotics", "Сезуден көруге дейін", "{lessons} сабақ, {tools} симулятор, {quiz} тест сұрағы, шамамен {hours} сағат. Темір керек емес: робот браузерде жүреді, есебі шын.", s3)],
                fin("robotics", "Сенсордың шуын сүзу, моторды басқару, робот өзінің қайда тұрғанын білуі және айналасын көруі."))


# ======================================================================== Quantum: «Тыңдаған із қалдырады»
def quantum():
    pw = [pow(2, i, 21) for i in range(1, 7)]
    fact("quantum", "q06", "2, 4, 8, 16, 11, 1", "ЕҮОБ(7, 21) = 7", "ЕҮОБ(9, 21) = 3")
    assert pw == [2, 4, 8, 16, 11, 1] and (math.gcd(7, 21), math.gcd(9, 21)) == (7, 3)
    # 0 · Шор: дәрежелердің шеңбері
    cx, cy, r = 270, 280, 205
    pt = lambda i: (cx + r * math.cos(math.radians(-90 + i * 60)), cy + r * math.sin(math.radians(-90 + i * 60)))
    ring = f"M{cx} {cy - r}A{r} {r} 0 1 1 {cx - .1} {cy - r}"
    s0 = [P(ring, "k-ac", a="draw .06 .5", extra=' id="k-ring"')]
    for i, v in enumerate(pw):
        x, y = pt(i)
        t0 = .06 + i * .07
        s0 += [C(x, y, 42, "k-box", a=f"in {t0:.2f} {t0 + .05:.2f}; lit {t0 + .03:.2f}"), T_(x, y + 13, v, "k-tb", "middle", a=f"in {t0:.2f} {t0 + .06:.2f}")]
    s0 += [C(0, 0, 12, "k-gold", a="along .06 .5 k-ring; out .5 .54"), T_(cx, cy + 4, "6 қадам", "k-t", "middle", a="in .48 .56"), T_(cx, cy + 48, "сосын қайтадан", "k-ts", "middle", a="in .5 .58"),
           T_(560, 210, "ырғақ табылса,", "k-t", a="in .54 .62"), T_(560, 256, "құлып ашылады", "k-t", a="in .56 .64"), T_(556, 366, "21 = 7 × 3", "k-big", a="in .62 .7; move .62 .72 30 0", extra=FOCUS)]
    # 1 · Кубит: H, Z, H және әр қадамдағы ықтималдық
    h = 1 / math.sqrt(2)
    st, probs = (1, 0), []
    probs.append(st)
    for g_ in ("H", "Z", "H"):
        a, b = st
        st = (h * (a + b), h * (a - b)) if g_ == "H" else (a, -b)
        probs.append(st)
    P1 = [round(b * b, 3) for a, b in probs]
    assert P1 == [0, .5, .5, 1]
    fact("quantum", "q01", "HZH = X", "50/50")
    xs = [110, 370, 630, 890]
    s1 = [L(30, 110, 970, 110, "k-ln", a="draw .04 .3")]
    for i, g_ in enumerate("HZH"):
        x = (xs[i] + xs[i + 1]) / 2
        s1 += [R(x - 46, 64, 92, 92, "k-gbox", 12, a=f"in {.1 + i * .16:.2f} {.18 + i * .16:.2f}"), T_(x, 126, g_, "k-tb", "middle", a=f"in {.1 + i * .16:.2f} {.18 + i * .16:.2f}")]
    for i, (x, p) in enumerate(zip(xs, P1)):
        t0 = .06 + i * .16
        s1.append(C(0, 0, 0, "k-dim"))
        for j, q in enumerate((1 - p, p)):
            bx = x - 66 + j * 72
            s1.append(R(bx, 200, 60, 240, "k-box", 8, a=f"in {t0:.2f} {t0 + .06:.2f}", extra=FOCUS if (i, j) == (3, 1) else ""))
            if q:
                s1.append(R(bx, 200 + 240 * (1 - q), 60, 240 * q, "k-gold" if j else "k-fill", 8, a=f"grow {t0 + .02:.2f} {t0 + .14:.2f}", extra=' style="transform-origin:50% 100%"'))
            s1.append(T_(bx + 30, 484, str(j), "k-t", "middle"))
    s1 += [T_(500, 540, "өлшесең, қай жауап шығады", "k-ts", "middle", a="in .12 .2")]
    # 2 · BB84: Алиса, Ева, Боб
    fact("quantum", "q04", "1/2 · 1/2 =", "25%", "Алиса", "Ева", "Боб")
    al, wrong = [1, 0, 1, 1, 0, 0, 1, 0], (2, 5)
    s2 = [L(120, 200, 880, 200, "k-ln", extra=' style="opacity:.5"'), man(70, 240, 130, "k-man lit"), man(930, 240, 130, "k-man lit"), man(500, 178, 130, a="in .3 .4; move .3 .42 0 -40", extra=' style="fill:#f08a7e"'),
          T_(70, 290, "Алиса", "k-t", "middle"), T_(930, 290, "Боб", "k-t", "middle"), T_(566, 90, "Ева тыңдап тұр", "k-t k-red", a="in .34 .42")]
    for i, b in enumerate(al):
        x, t0 = 240 + i * 92, .06 + i * .03
        ang = (0, 45, 90, 135)[(i * 3 + b) % 4]
        dx, dy = 20 * math.cos(math.radians(ang)), 20 * math.sin(math.radians(ang))
        s2.append(G(C(0, 0, 9, "k-gold") + L(-dx, -dy, dx, dy, "k-ln"), a=f"in {t0:.2f} {t0 + .02:.2f}; along {t0:.2f} {t0 + .5:.2f} k-fib; out {t0 + .46:.2f} {t0 + .5:.2f}"))
        s2.append(T_(x, 392, b, "k-mb", "middle", a=f"in {t0:.2f} {t0 + .06:.2f}"))
        bad = i in wrong
        s2.append(T_(x, 478, 1 - b if bad else b, "k-mb k-red" if bad else "k-mb", "middle", a=f"in {t0 + .46:.2f} {t0 + .52:.2f}"))
        if bad:
            s2.append(R(x - 34, 344, 68, 154, "k-badl", 10, a=f"draw {.72 + (i == 5) * .03:.2f} {.8 + (i == 5) * .03:.2f}", extra=' style="fill:none"' + (FOCUS if i == 5 else "")))
    s2.insert(0, P("M130 200H870", "k-thin", extra=' id="k-fib"'))
    s2 += [T_(20, 392, "жіберді", "k-ts"), T_(20, 478, "алды", "k-ts"), T_(500, 548, "Ева тыңдаса, шамамен 25% қате", "k-t", "middle", a="in .74 .8")]
    # 3 · Маршрут: кванттық тізбек
    S, _ = _spec("quantum")
    g, gs = goal("quantum", "Кванттық", "портфолио")
    wires = "".join(L(20, y, 980, y, "k-thin") for y in (150, 290, 430))
    s3 = travel("M20 150H250V290H560V430H930",
                [(110, 150, "u", "start", "Кубит, тізбек, алгоритм", count(S, "core", "project")), (405, 290, "u", "start", "Телепортация, Шор", count(S, "core2", "project2")),
                 (690, 430, "d", "middle", "Постквант шифр, желі", count(S, "core3", "project3")), (930, 430, "u", "end", g, None)], wires, box=True)
    return film("quantum", [55, 82.4, 123.5],
                "AO17 Quantum Computing академиясының фильмі: 21 санының ырғағы, H-Z-H гейттерінен өткен кубит және Ева тыңдаған BB84 кілті. Кубиттен кванттық желіге дейінгі маршрут.",
                [dict(title="Ескі құлып", src="6-сабақ: 2-нің дәрежелері, модуль 21", lay="r", cam="1 1.05 -8 8 0 0", art="".join(s0),
                      kicker="Quantum Computing академиясы", h="Ескі құлыптың ырғағы", lead="RSA шифры үлкен санды жіктеу қиын екеніне сенеді. 2-нің дәрежелерін 21-ге бөлсең, қалдықтар алты қадам сайын қайталанады. Шор алгоритмі дәл осы ырғақты іздейді."),
                 dict(title="Кубит", src="1-сабақ: HZH = X; ықтималдық жинау кезінде есептелген", lay="l", cam="1.02 1.05 6 -6 0 0", art="".join(s1),
                      kicker="Суперпозиция", h="Әрі нөл, әрі бір", lead="Ортасында өлшесең, 0 мен 1 тең түседі: 50/50. Өлшемей, гейттен өткізе берсең, соңында жауап дәл 1 болып шығады. Мұны браузердегі симуляторда өзің жинайсың."),
                 dict(title="Жаңа кілт", src="4-сабақ: BB84 (биттер мысал үшін)", lay="r", cam="1 1.05 0 0 -6 6", art="".join(s2),
                      kicker="Кванттық кілт", h="Тыңдаған із қалдырады", lead="Алиса кілтті фотонмен жібереді. Ева оны өлшесе, фотон өзгеріп кетеді де, Бобтың биттерінде қате пайда болады. Екеуі біраз битті салыстырып, қатені көреді де, ол кілтті қолданбайды."),
                 route("quantum", "Кубиттен желіге дейін", "{lessons} сабақ, {tools} құрал, {quiz} тест сұрағы, шамамен {hours} сағат. Кванттық компьютер керек емес: тізбекті симуляторда құрасың.", s3)],
                fin("quantum", "Кубитті есептеу, тізбек құру, Гровер мен Шорды қолмен өту және кілт қауіпсіз бе деген шешім қабылдау."))


# ======================================================================== Future Systems: «Айдынның жиырма жылы»
def future():
    import future_content as F
    import future_m3 as F3
    # 0 · Орбита шын масштабта
    v = math.sqrt(F.ORB_MU / (F.ORB_R + 400))
    T = 2 * math.pi * (F.ORB_R + 400) / v / 60
    fact("futuresys", "f03", num(T, 1) + " минут", "15,6 айналым")
    re_, cy = 620, 960
    ro = re_ * (F.ORB_R + 400) / F.ORB_R
    arc = lambda r, a0, a1: f"M{500 + r * math.cos(math.radians(a0)):.1f} {cy + r * math.sin(math.radians(a0)):.1f}A{r:.1f} {r:.1f} 0 0 1 {500 + r * math.cos(math.radians(a1)):.1f} {cy + r * math.sin(math.radians(a1)):.1f}"
    grad = lambda gid, c0, o: f'<linearGradient id="{gid}" gradientUnits="userSpaceOnUse" x1="0" y1="330" x2="0" y2="590"><stop offset="0" stop-color="{c0}" stop-opacity="{o}"/><stop offset="1" stop-color="{c0}" stop-opacity="0"/></linearGradient>'
    s0 = ["<defs>" + grad("earth", "#15803d", .75) + grad("rim", "#86efac", 1) + "</defs>", C(500, cy, re_, "k-fill2", extra=' style="fill:url(#earth)"'),
          P(arc(re_, -142, -38), "k-ac", extra=' style="stroke:url(#rim)"'), P(arc(ro, -138, -42), "k-dash", extra=' style="stroke:url(#rim);stroke-opacity:.6"'), P(arc(ro, -138, -68), "k-thin", extra=' id="k-orb" style="stroke:none"'),
          P("M470 372q40 -14 78 -2q26 16 -14 26q-60 8 -78 -8q-4 -10 14 -16Z", "k-fill", a="in .3 .4", extra=' style="fill:#9ad4ef"' + FOCUS), T_(506, 452, "Айдын көлі", "k-t", "middle", a="in .36 .44"),
          G(R(-13, -9, 26, 18, "k-gold", 3) + R(-52, -7, 34, 14, "k-ac", 2, extra=' style="fill:color-mix(in srgb, var(--ac2) 60%, #0b0806)"') + R(18, -7, 34, 14, "k-ac", 2, extra=' style="fill:color-mix(in srgb, var(--ac2) 60%, #0b0806)"'), a="along .02 .74 k-orb"),
          T_(500, 110, f"{num(T, 1)} минутта бір айналым", "k-tb", "middle", a="in .1 .2"), T_(500, 164, "биіктігі 400 км", "k-ts", "middle", a="in .16 .26")]
    for x, y, r in ((90, 60, 3), (230, 150, 2), (820, 60, 3), (930, 200, 2), (700, 40, 2), (350, 30, 2), (60, 250, 2)):
        s0.append(C(x, y, r, "k-paper", extra=' style="fill-opacity:.6"'))
    # 1 · Көлдің моделі: ештеңе өзгермесе және саясат қабылданса
    bad = [F.LK_V0] + F.lake(0, 0, .02)
    sol = max(F.lake_solutions(), key=lambda s: F.lake(*s)[-1])
    good = F.lake(*sol)[-1]
    fact("futuresys", "f04", "жартысынан астамы жоғалады", "50 км³")
    assert bad[20] < 25 and good >= 45
    shape = "M-280 -20C-250 -120 -120 -96 -40 -130S150 -150 220 -80S300 40 210 90S60 100 -20 130S-180 130 -230 80S-300 40 -280 -20Z"
    s1 = []
    for i, y in enumerate((0, 5, 10, 15, 20)):
        k = math.sqrt(bad[y] / F.LK_V0)
        t0 = .06 + i * .11
        fill = "#5d4630" if False else ("#9ad4ef" if i == 4 else "none")
        s1.append(G(P(shape, "k-ln", extra=f' style="fill:{fill};fill-opacity:.55;stroke:{"#9ad4ef" if i in (0, 4) else "rgb(232 220 194 / .45)"};stroke-width:{3 / k:.1f};{"" if i in (0, 4) else "stroke-dasharray:10 10"}"'), a=f"in {t0:.2f} {t0 + .08:.2f}", tr=None).replace("<path", f'<path transform="translate(310 215) scale({k:.3f})"', 1))
    s1 += [T_(640, 92, "бастапқыда", "k-ts", a="in .08 .16"), T_(640, 142, f"{F.LK_V0:g} км³", "k-tb", a="in .08 .16"),
           T_(640, 226, "20 жылдан кейін", "k-ts", a="in .5 .58"), T_(640, 276, f"{num(bad[20], 1)} км³", "k-tb k-red", a="in .52 .6", extra=FOCUS),
           T_(640, 360, "шешім қабылданса", "k-ts", a="in .64 .72"), T_(640, 410, f"{num(good, 1)} км³", "k-tb k-green", a="in .66 .74"),
           T_(310, 440, "судың ауданы жыл сайын тарылады", "k-ts", "middle", a="in .3 .38")]
    # 2 · Кешкі алты: 120 МВт қайдан келеді
    G0 = F3.GRID
    sun, wind, bat = G0["pv"] * F3.SUN[18], G0["wind"] * F3.WIND[18], G0["pw"]
    load = F3.LOAD[18]
    net = load - sun - wind - bat
    fact("futuresys", "f07", "Сағат 18:00", "41,5 МВт", "7,5 МВт", "21 МВт")
    assert (sun, wind, net, load) == (7.5, 21, 41.5, 120)
    s2 = [L(20, 500, 620, 500, "k-ln", extra=' style="opacity:.5"')]
    for i, (x, w_, hh) in enumerate(((40, 90, 210), (140, 70, 330), (220, 100, 260), (330, 76, 390), (416, 96, 240), (522, 80, 310))):
        s2.append(R(x, 500 - hh, w_, hh, "k-box", 4, extra=' style="fill:#120e0a"'))
        for r_ in range(int(hh // 44)):
            for c_ in range(int(w_ // 28)):
                if (r_ * 3 + c_ * 5 + i) % 4:
                    t0 = .06 + ((r_ * 7 + c_ * 3 + i * 5) % 17) * .02
                    s2.append(R(x + 10 + c_ * 27, 500 - hh + 14 + r_ * 44, 15, 22, "k-gold", 2, a=f"in {t0:.2f} {t0 + .04:.2f}", extra=' style="fill-opacity:.85"'))
    y, kk = 500, 3.6
    for i, (nm, val, col) in enumerate((("желі", net, "rgb(232 220 194 / .45)"), ("батарея", bat, "var(--ac)"), ("жел", wind, "#9ad4ef"), ("күн", sun, "var(--gold-hi)"))):
        hh, t0 = val * kk, .3 + i * .1
        y -= hh
        s2.append(R(680, y, 80, hh - 3, "k-fill", 3, a=f"grow {t0:.2f} {t0 + .1:.2f}", extra=f' style="fill:{col};transform-origin:50% 100%"' + (FOCUS if i == 1 else "")))
        ty = {"жел": y + hh / 2 + 18, "күн": y + 2}.get(nm, y + hh / 2 + 12)
        s2.append(T_(780, ty, f"{nm} {num(val, 1 if val % 1 else 0)}", "k-t", a=f"in {t0 + .04:.2f} {t0 + .12:.2f}"))
    s2.append(T_(680, 546, "барлығы 120 МВт", "k-ts", a="in .68 .76"))
    # 3 · Маршрут: орбиталар
    S, _ = _spec("futuresys")
    g, gs = goal("futuresys", "Инженер", "портфолиосы")
    under = "".join(P(f"M{160 - rx} 430A{rx} {ry} 0 0 1 {160 + rx} 430", "k-thin") for rx, ry in ((260, 130), (480, 230), (700, 330))) + C(160, 430, 56, "k-fill2") + C(160, 430, 56, "k-ac")
    s3 = travel("M160 360C260 300 330 300 400 340S560 380 610 300S720 170 890 150",
                [(262, 312, "u", "middle", "Қала, энергия, ғарыш", count(S, "core", "project")), (470, 359, "d", "middle", "Эпидемия мен жол", count(S, "core2", "project2")),
                 (640, 252, "r", "start", "Электр желісі", count(S, "core3", "project3")), (890, 150, "u", "end", g, None)], under)
    f = film("futuresys", [49, 65.4, 98],
             "AO17 Future Systems академиясының фильмі: 400 км орбита, жиырма жылда тартылған Айдын көлі және кешкі алтыдағы қаланың 120 мегаваты. Қала, энергия, ғарыш және экология модельдерінің маршруты.",
             [dict(title="Орбита", src="3-сабақ: биіктік пен Жердің радиусы шын масштабта", lay="r", cam="1 1.12 0 0 0 10", art="".join(s0),
                   kicker="Future Systems академиясы", h="Жоғарыдан қарасаң", lead="400 километр биіктен қала да, көл де кішкентай көрінеді. Ойдан алынған Айдын көлін жиырма жыл бақылайық: ол тепе-теңдікте тұр, бірақ су сұранысы өсіп жатыр."),
              dict(title="Көл", src="4-сабақтың моделі: аудан көлемге сай салынған (дерек шартты)", lay="l", cam="1.02 1.05 6 -6 0 0", art="".join(s1),
                   kicker="Жүйелік ойлау", h="Айдынның жиырма жылы", lead="Сұраныс жылына 2% қана өседі. Алғашқы жылдары ештеңе байқалмайды, ал жиырма жылда көлдің жартысынан көбі жоғалады. Модель мұны алдын ала көрсетеді."),
              dict(title="Кешкі алты", src="7-сабақ: сағат 18:00-дегі баланс (модель)", lay="r", cam="1 1.05 -6 6 0 0", art="".join(s2),
                   kicker="Энергия желісі", h="Күн батты, қала жанды", lead="Кешкі алтыда қалаға 120 мегаватт керек, ал күн станциясы 7,5 ғана береді. Жел мен батарея қалғанын көтере ме? Станцияның қуатын өзің таңдап, есебін көресің."),
              route("futuresys", "Қаладан ғарышқа дейін", "{lessons} сабақ, {tools} модель, {quiz} тест сұрағы, шамамен {hours} сағат. Әр модельдің шегі ашық жазылады: ол шешімге көмектеседі, болашақты айтпайды.", s3)],
             fin("futuresys", "Қаланы, энергияны, ғарышты және көлді бір жүйе ретінде есептеп, шешімнің салдарын алдын ала көру."))
    f["name"] = "Future Systems академиясы"   # толық атауы экранға ұзын
    return f


# ======================================================================== Трейдинг: «Алдымен тәуекел»
def trading():
    fact("trading", "t01", "97%-ы шығынға шыққан", "кемінде 300 күн", "қаржылық кеңес емес")
    # 0 · Жүз адамның тоқсан жетісі
    win = (13, 46, 71)
    xy = lambda i: (45 + (i % 20) * 48, 120 + (i // 20) * 68)
    s0 = [G("".join(man(*xy(i), 54, "k-man") for i in range(100) if i not in win), a="in .02 .1"),
          G("".join(man(*xy(i), 54, "k-man bad") for i in range(100) if i not in win), a="in .44 .6")]
    for i in win:
        x, y = xy(i)
        s0.append(C(x, y - 26, 40, "k-gold", a="in .1 .2", extra=' style="fill-opacity:.2"'))
        s0.append(man(x, y, 54, "k-man lit", extra=FOCUS if i == 46 else ""))
    s0 += [T_(30, 40, "пайдада: 3", "k-tb", a="in .16 .26"), T_(970, 40, "шығында: 97", "k-tb k-red", "end", a="in .54 .64"), T_(500, 480, "видеоны ұтқандар түсіреді, қалғаны үнсіз", "k-t", "middle", a="in .26 .36")]
    # 1 · Бір тізбек, екі тәуекел
    seq = (-1, -1, 1, -1, -1, -1, 1, -1)
    fact("trading", "t12", "2 ұтыс, 6 шығын", "1% тәуекел", "15% тәуекел")
    eq = {}
    for r in (.01, .15):
        e = [1.0]
        for s in seq:
            e.append(e[-1] * (1 + r * s))
        eq[r] = e
    X, Y = (lambda i: 60 + i * 86), (lambda e: 100 + (1 - e) * 620)
    assert round((1 - eq[.01][-1]) * 100) == 4 and round((1 - eq[.15][-1]) * 100) == 50
    ln = lambda e: "M" + " L".join(f"{X(i)} {Y(v):.1f}" for i, v in enumerate(e))
    s1 = [L(40, 100, 960, 100, "k-thin"), L(40, Y(.5), 960, Y(.5), "k-thin"), P(ln(eq[.01]), "k-okl", a="draw .08 .5", extra=' style="stroke-width:6"'), P(ln(eq[.15]), "k-badl", a="draw .08 .6", extra=' style="stroke-width:6;stroke-linejoin:round"')]
    for i, s in enumerate(seq):
        s1.append(T_(X(i) + 43, 484, "+" if s > 0 else "−", "k-tb k-green" if s > 0 else "k-tb k-red", "middle", a=f"in {.08 + i * .05:.2f} {.12 + i * .05:.2f}"))
    s1 += [T_(970, 78, "тәуекел 1%", "k-t", "end", a="in .4 .48"), T_(970, 180, "−4%", "k-tb k-green", "end", a="in .48 .56"), T_(970, Y(.5) - 72, "тәуекел 15%", "k-t", "end", a="in .52 .6"),
           T_(970, Y(.5) - 18, "−50%", "k-tb k-red", "end", a="in .58 .66", extra=FOCUS), T_(404, 540, "сегіз мәміле: екеуі ұтыс, алтауы шығын", "k-ts", "middle", a="in .3 .4")]
    # 2 · Стоп: ойын шоты
    fact("trading", "t15", "579 дана", "стоп 985", "1 000 000", "шығын шамамен 1%")
    cnd = [(1004, 1012, 996, 1009), (1009, 1016, 1003, 1006), (1006, 1010, 992, 996), (996, 1008, 990, 1005), (1005, 1012, 999, 1001), (1001, 1006, 995, 1000),
           (1000, 1011, 997, 1008), (1008, 1013, 1001, 1003), (1003, 1006, 991, 994), (994, 999, 987, 996), (996, 998, 978, 981), (981, 984, 966, 969)]
    Y = lambda p: 60 + (1018 - p) * 8.2
    s2 = []
    for i, (o, h_, l_, c_) in enumerate(cnd):
        x, t0, up = 60 + i * 62, .04 + i * .045 + (.06 if i > 5 else 0), c_ >= o
        col = "#9fdcb4" if up else "#f08a7e"
        s2.append(G(L(x, Y(h_), x, Y(l_), "k-ln", extra=f' style="stroke:{col}"') + R(x - 17, Y(max(o, c_)), 34, max(4, abs(o - c_) * 8.2), "k-fill", 3, extra=f' style="fill:{col}"'), a=f"in {t0:.2f} {t0 + .04:.2f}"))
    s2 += [L(370, Y(1000), 800, Y(1000), "k-ln", a="draw .28 .36"), T_(816, Y(1000) + 12, "кіру 1000", "k-t", a="in .3 .38"),
           L(370, Y(985), 800, Y(985), "k-badl", a="draw .34 .42", extra=' style="stroke-width:5"'), T_(816, Y(985) + 12, "стоп 985", "k-tb k-red", a="in .36 .44", extra=FOCUS + ' style="font-size:37px"'),
           C(680, Y(985), 26, "k-ln", a="draw .6 .68"), T_(40, 510, "579 дана · шығын шоттың шамамен 1%-ы", "k-t", a="in .68 .76")]
    # 3 · Маршрут: саты сызық
    S, _ = _spec("trading")
    g, gs = goal("trading", "Дайындық", "паспорты")
    s3 = travel("M40 440H190V360H400V290H610V210H790V130H900",
                [(110, 440, "d", "start", "Нарық негіздері", count(S, "base")), (350, 360, "u", "end", "График оқу", count(S, "chart")),
                 (560, 290, "u", "end", ["Тәуекелді", "басқару"], count(S, "risk")), (700, 210, "d", "start", ["Психология", "және практика"], count(S, "practice")), (900, 130, "u", "end", g[0] + " " + g[1], None)])
    return film("trading", [46.2, 61.7, 92.5],
                "AO17 Трейдинг академиясының фильмі: күндік саудадағы жүз адамның тоқсан жетісі, бірдей сегіз мәміледегі екі тәуекел және ойын шотындағы стоп. Ойын ақшасы, нақты сауда жоқ.",
                [dict(title="Жүз адам", src="1-сабақ: Chague, De-Losso, Giovannetti (2020), Бразилия", lay="r", cam="1 1.05 -6 6 0 0", art="".join(s0),
                      kicker="Трейдинг академиясы", h="Видеода ұтқандар ғана көрінеді", lead="Бразилиялық зерттеуде күндік сауданы кемінде 300 күн жалғастырған адамдардың 97%-ы шығынға шыққан. Академия осы саннан басталады."),
                 dict(title="Тәуекел", src="12-сабақ: екі ойыншы, бір тізбек (есеп)", lay="l", cam="1.02 1.05 6 -6 0 0", art="".join(s1),
                      kicker="Тәуекелді басқару", h="Бір тізбек, екі шот", lead="Екі ойыншы бірдей сегіз мәміле жасады. Біріншісі әр мәміледе шоттың 1%-ын, екіншісі 15%-ын тәуекелге тікті. Екіншісіне қалпына келу үшін енді шотты екі есе өсіру керек."),
                 dict(title="Стоп", src="15-сабақ: Әлияның 3-миссиясы (баға жасанды)", lay="r", cam="1 1.05 0 0 -6 6", art="".join(s2),
                      kicker="Нарық ойыны", h="Стоп алдымен қойылады", lead="Әлияның шотында 1 000 000 ойын теңгесі бар. Кірмей тұрып, қай жерде шығатынын жазды. Баға құлады, стоп жұмыс істеді, шот аман. Ақша ойыннан, тәртіп шын."),
                 route("trading", "Алдымен тәуекел, сосын мәміле", "{lessons} сабақ, {tools} құрал, {quiz} тест сұрағы. Нақты ақша мен нақты сауда жоқ. Бұл қаржылық кеңес емес: нарықта ақша жоғалтуға болады.", s3)],
                fin("trading", "Нарықтың қалай жұмыс істейтінін ойын ақшасымен түсіну, тәуекелді санау және нәтижеңді адал бағалау. Қаржылық кеңес емес."))


# ======================================================================== Акциялар: «Наубайхананың бір үзімі»
def stocks():
    fact("stocks", "s01", "2 000 000 акция", "20 акция", "0,001%", "100 000 теңге")
    assert abs(20 / 2_000_000 * 100 - .001) < 1e-9 and 20 * 5000 == 100_000
    # 0 · Нан: екі миллион үлес, бір жұқа үзім
    loaf = "M40 400V250Q20 130 150 120H620Q750 130 730 250V400Q730 420 710 420H60Q40 420 40 400Z"
    s0 = [P(loaf, "k-fill", a="in .02 .12", extra=' style="fill:#a8703a"'), P("M40 262Q20 130 150 120H620Q750 130 730 262Q680 180 385 180T40 262Z", "k-fill", a="in .02 .12", extra=' style="fill:#c98d4e"')]
    for i in range(1, 17):
        x = 40 + i * 41
        s0.append(L(x, 190 if 1 < i < 16 else 230, x, 412, "k-ln", a=f"in {.1 + i * .015:.2f} {.14 + i * .015:.2f}", extra=' style="stroke:#6d431d;stroke-width:2.5;opacity:.7"'))
    s0 += [P("M790 400V262Q786 214 812 210Q838 214 834 262V400Q834 414 820 414H804Q790 414 790 400Z", "k-gold", a="in .4 .46; move .4 .56 -90 0", extra=FOCUS), man(920, 418, 170, "k-man lit", a="in .3 .4"),
           T_(385, 76, "2" + NB + "000" + NB + "000 акция", "k-tb", "middle", a="in .16 .26"), T_(990, 170, "20 акция", "k-tb", "end", a="in .52 .6"),
           T_(40, 480, "шартты «Дала Нан»", "k-ts", a="in .1 .2"), P("M170 166l60 -26M300 156l60 -26M430 156l60 -26M560 164l56 -24", "k-ln", a="in .06 .14", extra=' style="stroke:#ecc48a;stroke-width:9"'), T_(990, 480, "Дәуреннің үлесі 0,001%", "k-t", "end", a="in .58 .66")]
    # 1 · Екі себет
    fact("stocks", "s08", "20 акциялы портфельде", "бестен бірі", "жартысынан көбі шығынға", "бүкіл нарықтың құлауын жоймайды")
    egg = lambda x, y, k=1.0: f"M{x} {y - 34 * k:.0f}c{20 * k:.0f} 0 {28 * k:.0f} {28 * k:.0f} {28 * k:.0f} {42 * k:.0f}s{-12 * k:.0f} {28 * k:.0f} {-28 * k:.0f} {28 * k:.0f}s{-28 * k:.0f} {-14 * k:.0f} {-28 * k:.0f} {-28 * k:.0f}s{8 * k:.0f} {-42 * k:.0f} {28 * k:.0f} {-42 * k:.0f}Z"
    basket = lambda x: P(f"M{x - 190} 300h380l-44 130h-292Z", "k-box", extra=' style="fill:#4a3018;stroke:#c98d4e"') + P(f"M{x - 176} 344h352M{x - 162} 386h324", "k-thin") + P(f"M{x - 150} 300C{x - 130} 60 {x + 130} 60 {x + 150} 300", "k-ln", extra=' style="stroke:#c98d4e"')
    s1 = [G(P(egg(240, 260, 1.5), "k-paper"), a="in .1 .18; move .1 .2 0 -60"), P("M206 236l24 18l-14 20l30 14l-10 22", "k-badl", a="draw .3 .4", extra=' style="stroke:#8f2f23;stroke-width:5"'), basket(240)]
    n = 0
    for r, c in ((0, 6), (1, 7), (2, 7)):
        for i in range(c):
            x, y = 760 + (i - (c - 1) / 2) * 46, 176 + r * 46
            crack = n == 9
            s1.append(P(egg(x, y, .72), "k-paper", a=f"in {.16 + n * .012:.3f} {.2 + n * .012:.3f}", extra=(' style="fill:#f08a7e"' if crack else "") + (FOCUS if crack else "")))
            n += 1
    assert n == 20
    s1 += [basket(760), T_(240, 478, "1 акция", "k-tb", "middle", a="in .12 .2"), T_(760, 478, "20 акция", "k-tb", "middle", a="in .3 .38"), T_(240, 526, "сәттілік бәрін шешеді", "k-ts", "middle", a="in .4 .48"), T_(760, 526, "біреуі сынса, 19-ы қалады", "k-ts", "middle", a="in .5 .58")]
    # 2 · Мерзім: 100 адамнан қаншасы шығында (үлестер сабақтың мысалынан оқылады)
    fact("stocks", "s09", "орта табыс жылына 7%, тербеліс 18%")
    m = re.search(r"1 жылға салған.*?(\d+)%.*?10 жыл.*?(\d+)%.*?20 жыл.*?(\d+)%", _norm(_flat(next(x for x in importlib.import_module("stocks").CC.LESSONS if x["id"] == "s09")["example"])))
    shares = [int(x) for x in m.groups()]
    assert shares == sorted(shares, reverse=True) and shares[0] < 50, shares
    s2 = []
    for i, (yr, sh) in enumerate(zip(("1 жыл", "10 жыл", "20 жыл"), shares)):
        x0, t0 = 20 + i * 340, .06 + i * .14
        pts = [(x0 + 26 + (j % 10) * 28, 104 + (j // 10) * 33) for j in range(100)]
        s2 += [G("".join(man(x, y, 28, "k-man") for x, y in pts[sh:]), a=f"in {t0:.2f} {t0 + .08:.2f}"), G("".join(man(x, y, 28, "k-man bad") for x, y in pts[:sh]), a=f"in {t0 + .08:.2f} {t0 + .18:.2f}"),
               T_(x0 + 152, 48, yr, "k-tb", "middle", a=f"in {t0:.2f} {t0 + .08:.2f}"), T_(x0 + 152, 456, f"шамамен {sh}%", "k-t k-red", "middle", a=f"in {t0 + .12:.2f} {t0 + .2:.2f}", extra=FOCUS if i == 2 else "")]
    s2.append(T_(500, 520, "жүз адамнан шығынға шыққаны (шартты модель)", "k-ts", "middle", a="in .56 .64"))
    # 3 · Маршрут: ағаш
    S, _ = _spec("stocks")
    g, gs = goal("stocks", "Инвестордың", "бір беттік жоспары")
    under = P("M500 480L410 530M500 480L590 530M500 480V545M500 480L330 512M500 480L670 512", "k-ln", extra=' style="stroke:#8a5a2b;stroke-width:5"') + L(200, 482, 800, 482, "k-thin") \
        + C(500, 95, 118, "k-fill", extra=' style="fill:#7fb889;fill-opacity:.1"') + C(500, 95, 86, "k-fill", extra=' style="fill:#7fb889;fill-opacity:.1"')
    s3 = travel("M500 480V70", [(500, 415, "l", "end", "Акция деген не", count(S, "what")), (500, 325, "r", "start", "Сатып алу жолы", count(S, "buy")), (500, 235, "l", "end", "Акцияны бағалау", count(S, "value")),
                                (500, 150, "r", "start", "Ұзақ мерзім", count(S, "long")), (500, 60, "l", "end", g, None)], under)
    return film("stocks", [61.7, 82.4, 123.5],
                "AO17 Акциялар академиясының фильмі: шартты наубайхананың бір үзімі, бір жұмыртқа мен жиырма жұмыртқаның себеті және мерзім туралы модель. Тәуекел ашық айтылады, бұл қаржылық кеңес емес.",
                [dict(title="Бір үзім", src="1-сабақ: «Дала Нан» - шартты компания", lay="r", cam="1 1.05 -8 8 0 0", art="".join(s0),
                      kicker="Акциялар академиясы", h="Наубайхананың бір үзімі", lead="Дәурен 100 000 теңгеге жиырма акция алды. Енді ол екі миллион үлестің жиырмасына ие. Үлес кішкентай, бірақ нағыз сұрақтар осыдан басталады: бұл қымбат па, арзан ба?"),
                 dict(title="Екі себет", src="8-сабақтың моделі (шартты)", lay="l", cam="1.02 1.05 6 -6 0 0", art="".join(s1),
                      kicker="Әртараптандыру", h="Бәрін бір себетке салма", lead="Академияның моделінде бір акциялы портфельдің жартысынан көбі, жиырма акциялының шамамен бестен бірі шығынға шықты. Бүкіл нарық құласа, екінші себет те сақтамайды."),
                 dict(title="Мерзім", src="9-сабақтың шартты моделі: орта табыс 7%, тербеліс 18%", lay="r", cam="1 1.05 0 0 -6 6", art="".join(s2),
                      kicker="Уақыт көкжиегі", h="Уақыт тәуекелді азайтады, жоймайды", lead="Модельде мерзім ұзарған сайын шығынға шыққандар азаяды, бірақ жиырма жылда да біразы қалады. Сондықтан жоспар табыстан емес, тәуекелден басталады."),
                 route("stocks", "Үлестен жоспарға дейін", "{lessons} сабақ, {tools} құрал, {quiz} тест сұрағы. Компаниялар шартты, нақты ақша керек емес. Бұл қаржылық кеңес емес: акцияның бағасы түсуі мүмкін.", s3)],
                fin("stocks", "Акцияның не екенін, қалай бағаланатынын және неден қорғану керегін түсініп, бір беттік жоспар жазу. Қаржылық кеңес емес."))


# ======================================================================== 8D толқын мен дыбыс: «Соғу тынғанша»
def waves():
    f1 = math.sqrt(60 / .0006) / (2 * .7)
    fact("waves", "w03", "0,7 м", "226 Гц", "220 Гц")
    assert round(f1) == 226
    # 0 · Домбыраның ішегі
    s0 = [P("M600 280C640 190 740 140 840 150Q960 165 965 280Q960 395 840 410C740 420 640 370 600 280Z", "k-fill", extra=' style="fill:#8a5a2b"'), P("M600 280C640 190 740 140 840 150Q960 165 965 280Q960 395 840 410C740 420 640 370 600 280Z", "k-ln", extra=' style="stroke:#c98d4e"'),
          C(800, 280, 26, "k-fill", extra=' style="fill:#2a190b"'), P("M50 266H620V294H50Z", "k-fill", extra=' style="fill:#5b3a1a"'), P("M50 250H12V310H50M20 250v-22M40 310v22", "k-ln", extra=' style="stroke:#c98d4e"'), R(884, 232, 12, 96, "k-gold", 3)]
    for i in range(1, 9):
        x = 50 + 834 * (1 - 2 ** (-i / 12)) * 1.02
        s0.append(L(x, 266, x, 294, "k-thin", extra=' style="stroke:#c98d4e"'))
    for j, a_ in enumerate((120, 84, 44, -44, -84, -120)):
        d = "M" + " L".join(f"{50 + 834 * k / 24:.1f} {280 - a_ * math.sin(math.pi * k / 24):.1f}" for k in range(25))
        s0.append(P(d, "k-ln", a=f"in {.08 + abs(j - 2.5) * .03:.2f} {.2 + abs(j - 2.5) * .03:.2f}", extra=f' style="stroke-width:{4 if abs(a_) == 120 else 2};stroke-opacity:{(.3, .5, .95)[(abs(a_) > 50) + (abs(a_) > 100)]}"' + (FOCUS if a_ == 120 else "")))
    s0 += [T_(330, 96, "226", "k-big", "end", a="in .2 .28; count .44 .68 226 220"), T_(350, 96, "Гц", "k-tb", a="in .2 .28"), T_(180, 500, "керілуін босатқан сайын дыбыс төмендейді", "k-ts", a="in .44 .54")]
    # 1 · Соғу: 220 және 222,5 Гц
    fact("waves", "w04", "222,5 Гц", "2,5 соғу")
    wave = lambda y0, A, env, n=520: "M" + " L".join(f"{30 + 940 * k / n:.1f} {y0 - A * env(k / n) * math.sin(2 * math.pi * 44 * k / n):.1f}" for k in range(n + 1))
    beat = lambda t: math.cos(math.pi * 2.5 * t)
    env_line = "M" + " L".join(f"{30 + 940 * k / 100:.1f} {190 - 100 * abs(beat(k / 100)):.1f}" for k in range(101))
    s1 = [T_(30, 58, "220 Гц және 222,5 Гц", "k-t", a="in .02 .1"), P(wave(190, 96, beat), "k-ac", a="draw .06 .42", extra=' style="stroke-width:2.5"'), P(env_line, "k-ln", a="draw .24 .48", extra=' style="stroke-width:4"'),
          T_(970, 58, "секундына 2,5 соғу", "k-tb", "end", a="in .4 .48"), T_(30, 366, "220 Гц және 220 Гц", "k-t", a="in .5 .58"), P(wave(450, 60, lambda t: 1), "k-ac", a="draw .52 .74", extra=' style="stroke-width:2.5"'),
          L(30, 390, 970, 390, "k-ln", a="draw .6 .76", extra=FOCUS + ' style="stroke-width:4"'), T_(970, 366, "соғу тынды", "k-tb", "end", a="in .68 .76")]
    # 2 · Доплер
    up, dn = 700 * 343 / (343 - 25), 700 * 343 / (343 + 25)
    fact("waves", "w07", f"{up:.0f} Гц", f"{dn:.0f} Гц", "90 км/сағ")
    s2 = [L(20, 390, 980, 390, "k-ln", extra=' style="stroke-width:2;opacity:.5"'), '<clipPath id="road"><path d="M0 -80H1000V388H0Z"/></clipPath><g clip-path="url(#road)">']
    for i in range(6):
        r = 44 + i * 40
        s2.append(C(540 - i * 20, 250, r, "k-ac", a=f"in {.08 + (5 - i) * .05:.2f} {.14 + (5 - i) * .05:.2f}; grow {.08 + (5 - i) * .05:.2f} {.2 + (5 - i) * .05:.2f} .3", extra=f' style="stroke-opacity:{1 - i * .13:.2f}"'))
    s2 += ["</g>", R(480, 330, 130, 44, "k-gbox", 10), P("M502 330l16 -30h54l22 30", "k-gbox"), C(512, 378, 16, "k-box"), C(582, 378, 16, "k-box"), R(534, 286, 24, 14, "k-bad", 4), man(925, 390, 120, "k-man lit"),
           T_(970, 190, f"{up:.0f} Гц", "k-tb", "end", a="in .36 .44", extra=FOCUS), T_(970, 148, "жақындағанда", "k-ts", "end", a="in .36 .44"), T_(30, 190, f"{dn:.0f} Гц", "k-tb", a="in .48 .56"), T_(30, 148, "алыстағанда", "k-ts", a="in .48 .56"),
           T_(500, 460, "сиренаның өзі: 700 Гц", "k-t", "middle", a="in .2 .28"), T_(500, 510, "көлік сағатына 90 км жүреді", "k-ts", "middle", a="in .24 .32")]
    # 3 · Маршрут: толқын бойымен
    S, _ = _spec("waves")
    d = "M" + " L".join(f"{100 + 800 * k / 90:.1f} {270 - 95 * math.sin(2 * math.pi * 1.75 * k / 90):.1f}" for k in range(91))
    at = lambda q: (100 + 800 * q / 1.75, 270 - 95 * math.sin(2 * math.pi * q))
    g, gs = goal("waves", "8D куәлігі")
    s3 = travel(d, [(*at(.25), "u", "middle", "Дыбыстың әліппесі", count(S, "sound")), (*at(.75), "d", "middle", "Музыканың физикасы", count(S, "music")), (*at(1.25), "u", "middle", "Әлем мен цифр", count(S, "world")), (*at(1.75), "d", "end", g[0], gs)],
                L(20, 270, 980, 270, "k-thin"))
    f = film("waves", [55, 110, 137.5],
             "AO17 8D академиясының фильмі: концерт алдында домбырасын құлақпен келтірген Аружан, 2,5 соғу және өтіп бара жатқан сиренаның дыбысы. Толқын мен дыбыстың сегіз сабақтық маршруты.",
             [dict(title="Ішек", src="3-сабақ: Аружанның ішегі (0,7 м, 60 Н); тербелісі үлкейтіп салынған", lay="r", cam="1 1.05 -8 8 0 0", art="".join(s0),
                   kicker="8D академиясы: толқын мен дыбыс", h="Концертке он минут қалды", lead="Аружанның домбырасы 226 герц береді, ал оған 220 керек. Құлақ күйін қаншаға босату керек? Мұны формуламен де, құлақпен де табуға болады."),
              dict(title="Соғу", src="4-сабақ: 220 Гц пен 222,5 Гц; толқын сиретіп салынған", lay="l", cam="1.02 1.05 6 -6 0 0", art="".join(s1),
                   kicker="Құлақпен келтіру", h="Соғу тынғанша бұра", lead="Екі ішек сәл алшақ болса, дыбыс бірде күшейіп, бірде басылады. Аружан соғу баяулаған жаққа бұрайды. Ол тынған сәтте екі ішек бір үнге келеді."),
              dict(title="Сирена", src="7-сабақ: f = 700 Гц, v = 25 м/с; толқындар үлкейтіп салынған", lay="r", cam="1 1.05 6 -6 0 0", art="".join(s2),
                   kicker="Доплер эффектісі", h="Сирена неге әнін ауыстырды?", lead="Сиренаның өзі өзгерген жоқ. Көлік жақындағанда толқындар тығыздалып, алыстағанда созылады. Айырмасы жүз герцтен асады, оны құлақпен анық естисің."),
              route("waves", "Толқынның бойымен", "{lessons} сабақ, {tools} студия, {quiz} тест сұрағы. Дыбысты 3D-де көресің, құлақпен тыңдайсың, формуласын өзің есептейсің.", s3)],
             fin("waves", "Тербелістен цифрлық жазбаға дейін: домбыра, сирена және телефон бір толқынның тілінде сөйлейді."))
    return f


# ======================================================================== 8D SE: «Жиырма қадам»
def se():
    fact("uni_se", "s01", "1 000 000 тапсырыс", "500 000 салыстыру", "ең көп дегенде 20")
    assert math.ceil(math.log2(1_000_000)) == 20
    # 0 · Бинар іздеу: әр қадамда жартысы қалады
    s0, n, x0, w = [], 1_000_000, 40, 920
    for i, side in enumerate((1, 0, 1, 1)):
        y, t0 = 30 + i * 108, .04 + i * .13
        half = n // 2
        s0.append(R(x0, y, w, 58, "k-box", 8, a=f"in {t0:.2f} {t0 + .06:.2f}"))
        hx = x0 + side * w / 2
        s0.append(R(hx, y, w / 2, 58, "k-fill", 8, a=f"in {t0 + .06:.2f} {t0 + .12:.2f}", extra=' style="fill-opacity:.55"'))
        s0.append(T_(hx + w / 4, y + 42, num(half), "k-tb", "middle", a=f"in {t0 + .07:.2f} {t0 + .13:.2f}"))
        if i < 3:
            s0.append(P(f"M{hx} {y + 58}L{x0} {y + 108}M{hx + w / 2} {y + 58}L{x0 + w} {y + 108}", "k-thin", a=f"draw {t0 + .08:.2f} {t0 + .14:.2f}"))
        n = half
    s0 += [P("M500 420v.1M500 444v.1M500 468v.1", "k-ln", a="in .58 .64", extra=' style="stroke-width:9"'), T_(40, 528, "20-қадам", "k-t", a="in .62 .7"), T_(960, 528, "бір тапсырыс табылды", "k-tb", "end", a="in .64 .72", extra=FOCUS)]
    # 1 · Тоғыз жол, сегізінші тест
    fact("uni_se", "s03", "M = 9", "Сегізінші тест", "and орнына or")
    s1 = [C(60, 250, 26, "k-gbox"), C(940, 250, 26, "k-gbox")]
    for i in range(9):
        y, bad, t0 = 40 + i * 52, i == 7, .06 + i * .055
        s1.append(P(f"M86 250C240 250 240 {y} 380 {y}H620C760 {y} 760 250 914 250", "k-badl" if bad else "k-ac", a=f"draw {t0:.2f} {t0 + .14:.2f}", extra=f' style="stroke-width:{6 if bad else 3};stroke-opacity:{1 if bad else .7}"'))
        s1.append(C(500, y, 21, "k-box", a=f"in {t0 + .08:.2f} {t0 + .12:.2f}", extra=(RED + FOCUS) if bad else ' style="fill:#12251a;stroke:#9fdcb4"'))
        s1.append(P(f"M492 {y - 8}l16 16M508 {y - 8}l-16 16" if bad else f"M490 {y}l7 8l13 -15", "k-badl" if bad else "k-okl", a=f"draw {t0 + .1:.2f} {t0 + .15:.2f}"))
    s1 += [T_(30, 60, "9 жол", "k-tb", a="in .04 .12"), T_(970, 60, "9 тест", "k-tb", "end", a="in .5 .58"), T_(500, 526, "8-тест: and орнына or жазылған", "k-t k-red", "middle", a="in .62 .7")]
    # 2 · Байланыс арналары
    ch = lambda k: k * (k - 1) // 2
    fact("uni_se", "s06", "28-ден 91-ге", "12 арна")
    assert (ch(8), ch(14), 2 * ch(4)) == (28, 91, 12)

    def net(cx, cy, r, k, cls, t0, rot=0):
        pt = [(cx + r * math.cos(2 * math.pi * i / k + rot), cy + r * math.sin(2 * math.pi * i / k + rot)) for i in range(k)]
        d = "".join(f"M{a[0]:.0f} {a[1]:.0f}L{b[0]:.0f} {b[1]:.0f}" for i, a in enumerate(pt) for b in pt[i + 1:])
        return P(d, cls, a=f"draw {t0:.2f} {t0 + .16:.2f}", extra=' style="stroke-width:1.8;stroke-opacity:.8"') + "".join(C(x, y, 13, "k-gold", a=f"in {t0:.2f} {t0 + .06:.2f}") for x, y in pt)

    s2 = [net(165, 200, 130, 8, "k-ac", .06), net(500, 200, 150, 14, "k-badl", .26), net(770, 200, 68, 4, "k-okl", .5, .785), net(925, 200, 68, 4, "k-okl", .54, .785)]
    for x, a_, b_, c_, t0 in ((165, "8 адам", ch(8), "k-ta", .14), (500, "14 адам", ch(14), "k-tb k-red", .36), (848, "4 + 4 адам", 2 * ch(4), "k-tb k-green", .6)):
        s2 += [T_(x, 424, a_, "k-t", "middle", a=f"in {t0:.2f} {t0 + .08:.2f}"), T_(x, 476, f"{b_} арна", c_, "middle", a=f"in {t0 + .04:.2f} {t0 + .12:.2f}", extra=FOCUS if a_ == "14 адам" else "")]
    # 3 · Маршрут: git тармақтары
    S, _ = _spec("uni_se")
    g, gs = goal("uni_se", "SE 8D куәлігі")
    under = L(40, 270, 960, 270, "k-thin", extra=' style="stroke-width:3"') + "".join(C(x, 270, 7, "k-dim") for x in (90, 340, 390, 610, 660, 800))
    s3 = travel("M40 270H90C130 270 130 180 170 180H270C310 180 310 270 340 270H390C430 270 430 360 460 360H550C590 360 590 270 610 270H660C690 270 690 180 710 180H760C790 180 790 270 810 270H910",
                [(220, 180, "u", "middle", "Алгоритм және дерек", count(S, "algo")), (505, 360, "d", "middle", "Сапа және процесс", count(S, "quality")),
                 (735, 180, "u", "middle", "Жоба және команда", count(S, "project")), (910, 270, "d", "end", g[0], gs)], under)
    f = film("uni_se", [55, 77.8, 110],
             "AO17 8D университетінің SE фильмі: «Жолда» стартабы миллион тапсырысты жиырма қадамда іздейді, тоғыз тесттің сегізіншісі қатені табады, ал кешіккен командаға адам қосу көмектеспейді.",
             [dict(title="Іздеу", src="1-сабақ: бинар іздеу, 1 000 000 тапсырыс", lay="r", cam="1 1.05 0 0 -8 8", art="".join(s0),
                   kicker="8D университеті: бағдарламалық инженерия", h="Миллионнан жиырма қадам", lead="«Жолда» стартабының базасында миллион тапсырыс бар. Біртіндеп іздесең, орташа 500 000 салыстыру керек. Тізімді әр жолы қақ бөлсең, жиырма қадам жетеді."),
              dict(title="Тест", src="3-сабақ: жеткізу бағасының функциясы, M = 9", lay="l", cam="1.02 1.05 6 -6 0 0", art="".join(s1),
                   kicker="Сапа", h="Сегізінші тест қатені тапты", lead="Алыс жолға экспресс жеткізу екі есе қымбаттап кеткен. Дәулет функцияның тоғыз жолын санап, әрқайсысына тест жазды. Қате бір ғана сөзде екен."),
              dict(title="Команда", src="6-сабақ: байланыс арналары n(n − 1) / 2", lay="r", cam="1 1.05 -6 6 0 0", art="".join(s2),
                   kicker="Брукс заңы", h="Адам қосса, тез бітпейді", lead="Релизге екі ай қалды, инвестор тағы алты адам қосуды ұсынды. Сәуле арналарды санады да, керісінше командаларды кішірейтті: әркім аз сөйлесіп, көп жазады."),
              route("uni_se", "Бір лекция, сегіз өлшем", "{lessons} терең лекция, {tools} студия, {quiz} тест сұрағы. Алгоритмнен командаға дейін: кодты да, жобаны да есептеп үйренесің.", s3)],
             fin("uni_se", "Бағдарламалық инженерияны санмен түсіну: алгоритмнің бағасы, тесттің саны, жобаның мерзімі және команданың өлшемі."))
    f["name"] = "8D университеті: бағдарламалық инженерия"
    return f


# ======================================================================== 8D IS: «Дүйсенбі таңғы кезек»
def is_():
    lam, mins, c = 60, 6, 5
    cap = c * 60 // mins
    fact("uni_is", "i06", "сағатына 60 адам", "5 терезе ашық", "ρ = 1,2", "сағат сайын 10 адамға")
    assert lam - cap == 10 and lam * mins / 60 / c == 1.2
    # 0 · Кезек: сағат сайын он адамға ұзарады
    s0 = []
    for i in range(5):
        x = 60 + i * 176
        s0 += [R(x, 20, 140, 96, "k-box", 10, a=f"lit {.04 + i * .02:.2f}"), man(x + 70, 116, 74, "k-man lit"), L(x - 6, 116, x + 146, 116, "k-ln")]
    for r, t0 in enumerate((.14, .32, .5)):
        y = 236 + r * 112
        for i in range(10):
            s0.append(man(90 + i * 74, y, 84, a=f"in {t0 + i * .008:.3f} {t0 + .05 + i * .008:.3f}; move {t0 + i * .008:.3f} {t0 + .08 + i * .008:.3f} 30 0", extra=' style="fill:#f08a7e"' if r == 2 else ""))
        s0 += [T_(970, y - 40, "+10", "k-tb", "end", a=f"in {t0 + .08:.2f} {t0 + .14:.2f}", extra=FOCUS if r == 2 else ""), T_(970, y - 2, f"{r + 1}-сағат", "k-ts", "end", a=f"in {t0 + .08:.2f} {t0 + .14:.2f}")]
    s0.append(T_(480, 536, f"сағатына {lam} адам келеді, {cap} адам кетеді", "k-t", "middle", a="in .64 .72"))
    # 1 · JOIN: бәрі бәрімен және дұрыс сәйкестік
    fact("uni_is", "i01", "12 000 азамат", "85 000 өтінім", "1,02 млрд жол", "2 секундта")
    assert 12_000 * 85_000 == 1_020_000_000
    LX, RX = [110 + i * 92 for i in range(4)], [74 + i * 62 for i in range(7)]
    own = (0, 0, 1, 2, 2, 2, 3)
    s1 = [P("".join(f"M300 {a}L700 {b}" for a in LX for b in RX), "k-badl", a="draw .08 .34; out .46 .56", extra=' style="stroke-width:2;stroke-opacity:.75"')]
    for i, b in enumerate(RX):
        s1.append(L(300, LX[own[i]], 700, b, "k-ac", a=f"draw {.54 + i * .02:.2f} {.62 + i * .02:.2f}", extra=' style="stroke-width:5"'))
    s1 += [R(120, y - 28, 180, 56, "k-gbox", 10) for y in LX] + [P(f"M150 {y}h90M150 {y + 12}h50", "k-thin") for y in LX]
    s1 += [R(700, y - 24, 180, 48, "k-box", 8, a="lit .6") for y in RX] + [P(f"M730 {y}h110", "k-thin") for y in RX]
    s1 += [T_(210, 44, "азаматтар", "k-t", "middle"), T_(790, 32, "өтінімдер", "k-t", "middle"), T_(500, 524, "шартсыз: 1,02 млрд жол", "k-tb k-red", "middle", a="in .24 .32; out .48 .55"),
           T_(500, 524, "ON шартымен: 85" + NB + "000 жол", "k-tb", "middle", a="in .6 .68", extra=FOCUS)]
    # 2 · Ішкі желілер: 256 адрес, бір түйме - бір адрес
    fact("uni_is", "i04", "/26 (62)", "/27 (30)", "/28 (14)", "10.20.0.0/24")
    blocks = [("операторлар", 26, "var(--gold-hi)"), ("камералар", 27, "var(--ac)"), ("терминалдар", 28, "#f0b27e")]
    s2, k = [T_(30, 44, "10.20.0.0/24", "k-mb")], 0
    cell = lambda j: (44 + (j % 16) * 27, 88 + (j // 16) * 27)
    for i, (nm, pre, col) in enumerate(blocks):
        size, t0 = 2 ** (32 - pre), .1 + i * .15
        row = k // 16
        s2.append(dots([cell(j) for j in range(k, k + size)], 10, col, a=f"in {t0:.2f} {t0 + .1:.2f}", extra=FOCUS if i == 0 else ""))
        y = (104, 236, 368)[i]
        yc = 88 + (row + size / 32) * 27 - 13
        s2 += [P(f"M470 {yc:.0f}H500L524 {y - 12}", "k-thin", a=f"in {t0 + .06:.2f} {t0 + .12:.2f}"), T_(536, y, nm, "k-t", a=f"in {t0 + .06:.2f} {t0 + .14:.2f}"), T_(536, y + 46, f"/{pre}: {size - 2} құрылғы", "k-ts", a=f"in {t0 + .08:.2f} {t0 + .16:.2f}")]
        k += size
    s2.append(dots([cell(j) for j in range(k, 256)], 10, "rgb(232 220 194 / .14)"))
    s2 += [R(500, 450, 470, 86, "k-badl", 14, a="draw .58 .7", extra=' style="fill:none;stroke-dasharray:12 8"'), T_(735, 506, "қонақтар: бөлек желі", "k-t", "middle", a="in .62 .7"),
           T_(30, 548, "бір нүкте - бір адрес", "k-ts", a="in .2 .3")]
    # 3 · Маршрут: ағаш
    S, _ = _spec("uni_is")
    g, gs = goal("uni_is", "IS 8D куәлігі")
    s3 = [P("M500 100V150M500 150H160V210M500 150V210M500 150H840V210", "k-ac", a="draw .1 .3"), R(320, 24, 360, 78, "k-box", 14, a="in .02 .1; lit .06"), T_(500, 76, "Ақпараттық жүйе", "k-tb", "middle", a="in .04 .12"),
          P("M160 340V390H500M840 340V390H500M500 340V420", "k-thin", a="in .46 .56", extra=' style="stroke-width:3"')]
    for i, (x, nm, sid) in enumerate(((160, ["Деректер"], "data"), (500, ["Желі және", "қауіпсіздік"], "net"), (840, ["Жүйенің", "жұмысы"], "ops"))):
        t0 = .24 + i * .1
        s3 += [R(x - 150, 210, 300, 130, "k-box", 14, a=f"in {t0:.2f} {t0 + .08:.2f}; lit {t0 + .06:.2f}"), TL(x, 258 if len(nm) > 1 else 268, nm, "k-t", 38, "middle", a=f"in {t0 + .02:.2f} {t0 + .1:.2f}"),
               T_(x, 328 if len(nm) > 1 else 312, count(S, sid), "k-ts", "middle", a=f"in {t0 + .04:.2f} {t0 + .12:.2f}")]
    s3 += [R(310, 420, 380, 110, "k-gbox", 14, a="in .56 .64; grow .56 .68 .8", extra=FOCUS), T_(500, 470, g[0], "k-ta", "middle", a="in .58 .66"), T_(500, 514, gs, "k-ts", "middle", a="in .62 .7")]
    s3.insert(0, C(0, 0, 0, "k-dim"))
    f = film("uni_is", [51.9, 69.3, 103.8],
             "AO17 8D университетінің IS фильмі: ХҚКО-дағы дүйсенбі таңғы кезек, бір сағаттық есепті екі секундқа түсірген JOIN және ғимараттың ішкі желілері.",
             [dict(title="Кезек", src="6-сабақ: сағатына 60 адам, бір өтінімге 6 минут, 5 терезе (мысал)", lay="r", cam="1 1.05 0 0 -6 6", art="".join(s0),
                   kicker="8D университеті: ақпараттық жүйелер", h="Дүйсенбі, таңғы тоғыз", lead="Халыққа қызмет көрсету орталығында бес терезе ашық, бірақ кезек сағат сайын он адамға ұзарады. Әлияның жұмысы осы жерден басталады: ол кінәліні емес, санды іздейді."),
              dict(title="JOIN", src="1-сабақ: 12 000 азамат, 85 000 өтінім (мысал)", lay="l", cam="1.02 1.05 6 -6 0 0", art="".join(s1),
                   kicker="Деректер", h="Бір сағаттан екі секундқа", lead="Есеп баяу еді: сұраныс әр азаматты әр өтініммен қосып шыққан. Әлия бір шарт жазды, әр өтінім өз иесін тапты. Есеп екі секундта дайын."),
              dict(title="Желі", src="4-сабақ: ХҚКО-ның жаңа ғимараты (мысал)", lay="r", cam="1 1.05 -6 6 0 0", art="".join(s2),
                   kicker="Желі және қауіпсіздік", h="Қонақ пен оператор бөлек жүрсін", lead="Жаңа ғимаратта 256 адрес бар. Әлия әр аймаққа керегінше бөледі, ал қонақтардың Wi-Fi-ын мүлде бөлек желіге шығарады. Кестесін өзің құрып көресің."),
              route("uni_is", "Деректен кезекке дейін", "{lessons} терең лекция, {tools} студия, {quiz} тест сұрағы. Кесте, желі және сервер бір жүйенің бөлшектері екенін есеппен көресің.", "".join(s3))],
             fin("uni_is", "Жүйенің қай жері баяу екенін санмен табу: деректер, желі, құпиясөз және кезек."))
    f["name"] = "8D университеті: ақпараттық жүйелер"
    return f


def FILMS():
    out = [ailit(), session(), world(), agi(), robotics(), quantum(), future(), trading(), stocks(), waves(), se(), is_()]
    for f in out:
        for s in f["scenes"]:
            s["art"] = pace(s["art"])
    return out
