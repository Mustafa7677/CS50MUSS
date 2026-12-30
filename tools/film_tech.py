# © 2026 AO17 командасы. All Rights Reserved.
"""Технология академияларының фильмдері: жасанды интеллект, бағдарламалық инженерия, киберқауіпсіздік, деректер,
бұлт және DevOps, ойын әзірлеу, инженерия.

Әр сахна академияның 3D зертханасындағы бір сабақтан. Сабақтың сандары сол күйінде алынады, ал зертхананың деректері
(academy/3d/app/app.js) осында қайта есептеліп, сабақтағы сандармен assert арқылы салыстырылады: дерекқордың кестелері
(db-3, db-4, db-6), құпиясөз кестесі мен сөздік (sec-5, SHA-256), туннельдеу (game-15), жол табудың картасы (game-10),
PID реттегіштің лифті (iot-5) және watchdog симуляциясы (iot-15). Нүктелердің орны сияқты шартты бөлік сахнаның
дереккөз жолында айтылады. Маршрут - академияның төрт кезеңі (tools/academy/academies.py), финал - академияның карточкасы.
"""
import hashlib
import math
from decimal import Decimal, ROUND_HALF_UP

from film_kit import T_, TL, R, C, P, L, G, arrow, wrap, esc, FOCUS, route_art

RED = ' style="fill:#3a1714;stroke:#f08a7e"'
OKB = ' style="fill:#12251a;stroke:#9fdcb4"'
RED_T = ' style="fill:#f08a7e"'
OK_T = ' style="fill:#9fdcb4"'
CODE_BG = ' style="fill:#0f0c09"'
GOLD_B = "fill:var(--gold-hi);font-weight:700"
NB = " "


def num(v, d=0):
    """Қазақша сан: ондық бөлшек үтірмен, мыңдықтар арасы бос орынмен; жартысы жоғары дөңгелектенеді."""
    q = Decimal(str(v)).quantize(Decimal(1).scaleb(-d), ROUND_HALF_UP)
    i, _, f = f"{q:f}".partition(".")
    neg = i.startswith("-")
    i = f"{int(i.lstrip('-')):,}".replace(",", NB)
    return ("−" if neg else "") + i + ("," + f if f else "")


def code(x, y, parts, cls="k-ms", a=None, extra=""):
    """Бір жол код: parts = [(мәтін, стиль)], стилі бар бөлік <tspan> ішінде бөлектеледі."""
    da = f' data-a="{a}"' if a else ""
    sp = "".join(f'<tspan style="{st}">{esc(t)}</tspan>' if st else esc(t) for t, st in parts)
    return f'<text class="{cls}" x="{x:g}" y="{y:g}"{da}{extra}>{sp}</text>'


def src(lid, note=""):
    import lab3d_kk
    return f"3D сабақ «{lab3d_kk.TITLE_KK[lid]}»" + (f": {note}" if note else "")


def _acad(aid):
    import academies as A
    a = A.BY_ID[aid]
    return A, a, A.stats(a)


def tech_route(aid, goal, h, lead):
    """Академияның төрт кезеңі: негіз, 3D зертхана, тереңдету және ту - жобаның қысқа атауы."""
    A, a, st = _acad(aid)
    ptitle, steps, _ = a["project"]
    assert all(w in ptitle.lower() for w in goal.lower().split()), f"{aid}: «{goal}» жобаның атауынан алынбаған"
    stops = [("Негіз", f'{len(a["found"])} тақырып'), ("3D зертхана", f'{st["lessons"]} сабақ, {st["quiz"]} сұрақ'),
             ("Тереңдету", f'{len(a["deep"])} материал')]
    return dict(title="Маршрут", src=f"AO17 {a['kk']}: төрт кезең (академияның өз дерегі)", lay="c", cam="1 1.05 0 0 6 -6",
                kicker="Маршрут", h=h, lead=lead.format(**st), art=route_art(stops, "road", (goal, f"жоба, {len(steps)} қадам")))


def tech_fin(aid):
    A, a, _ = _acad(aid)
    lab = a["labs"][0]
    first = A._lab3d().data()[1][lab][0]["id"]
    return dict(lead=a["card"], src=a["en"], second=("Бірінші сабақ", f"../../academy/3d/{lab}/{first}.html"))


# ---------------------------------------------------------------- 3D зертхананың деректері (app.js-тен қайта есептеледі)
def _lcg(seed):
    """app.js-тегі тұқымдық генератор: e = e·1664525 + 1013904223 (mod 2³²), нәтиже (e >>> 16) % n."""
    st = [seed]

    def r(n):
        st[0] = (st[0] * 1664525 + 1013904223) & 0xFFFFFFFF
        return (st[0] >> 16) % n
    return r


COURSES = ["Алгоритмдер", "Дерекқорлар", "Желілер", "Веб"]


def _db():
    """Дерекқор зертханасы: 12 студент, 4 курс, жазылу мен баға, 5000 оқиға (тұқым 2026, app.js-тегі ретпен)."""
    t = _lcg(2026)
    enr = [(s, c, 60 + t(41)) for s in range(1, 13) for c in range(1, 5) if (s + c * 3) % 5 < 3]
    events = [(k + 1, 1 + t(500), t(5), t(50)) for k in range(5000)]
    return enr, events


MAP = ["................", "..S.......#.....", "..........#.....", "...######.#.....", "..........#.....",
       "....~~~~~~#.....", "....~~~~~~#.....", "....~~~~~~......", "..........#..G..", "..........#....."]


def _search(algo, w=1):
    """Ойын зертханасының іздеуі (game-10): ашық тізім f бойынша, тең болса қосылу реті бойынша; батпақ (~) - 5, еден - 1."""
    W, H = len(MAP[0]), len(MAP)
    cell = lambda i: MAP[i // W][i % W]
    start = next(i for i in range(W * H) if cell(i) == "S")
    goal = next(i for i in range(W * H) if cell(i) == "G")
    cost = lambda i: 5 if cell(i) == "~" else 1
    h = lambda i: w * (abs(i % W - goal % W) + abs(i // W - goal // W))
    g, par, closed, exp, op, n = {start: 0}, {}, set(), [], [(0, 0, start)], 1
    while op:
        op.sort()
        _, _, i = op.pop(0)
        if i in closed:
            continue
        closed.add(i)
        exp.append(i)
        if i == goal:
            break
        x, y = i % W, i // W
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            if not (0 <= x + dx < W and 0 <= y + dy < H):
                continue
            m = (y + dy) * W + x + dx
            if cell(m) == "#" or m in closed:
                continue
            gg = g[i] + (1 if algo == "bfs" else cost(m))
            if m in g and g[m] <= gg:
                continue
            g[m], par[m] = gg, i
            op.append((gg + h(m) if algo == "astar" else gg, n, m))
            n += 1
        op = [e for e in op if e[2] not in closed]
    path = [goal]
    while path[0] in par:
        path.insert(0, par[path[0]])
    return path, sum(cost(m) for m in path[1:]), exp


def _shots(method, speed):
    """game-15: оқ 0,2 м-ден ұшады, 60 FPS, қабырға 10,0-10,15 м; substeps - кадрға 4 қадам, ccd - кадр ішіндегі кесінді."""
    step = speed / 60 / (4 if method == "substeps" else 1)
    pos, s = [], 1
    while True:
        p, prev = .2 + s * step, .2 + (s - 1) * step
        pos.append(p)
        hit = (prev <= 10.15 and p >= 10) if method == "ccd" else 10 <= p <= 10.15
        if hit or p > 10.15:
            return pos, hit
        s += 1


def _lift(kp, ki, kd, N=400, dt=.05):
    """iot-5 лифті: m = 1 кг, тұтқырлық 0,5, жүктеме 2 Н, күш ±12 Н, интегралға anti-windup."""
    x = v = integ = 0.0
    prev, xs = 1.0, []
    for _ in range(N):
        e = 1 - x
        d = (e - prev) / dt
        prev = e
        u = kp * e + ki * (integ + e * dt) + kd * d
        b = max(-12, min(12, u))
        if b == u:
            integ += e * dt
        v += (b - .5 * v - 2) * dt
        x += v * dt
        xs.append(x)
    return xs


def _watchdog(mode):
    """iot-15: 120 секунд, цикл 40 және 90-секундта қатады, watchdog 2 с, жүктелу 1 с."""
    tl, st, i, resets = [], "ok", 0, 0
    for s in range(120):
        if st == "ok" and s in (40, 90):
            st, i = "hung", 0
        if st == "hung":
            if mode == "loop" and i >= 2:
                st, i, resets = "boot", 0, resets + 1
        elif st == "boot" and i >= 1:
            st = "ok"
        tl.append(st)
        i += 1
    return tl, resets


DICT = ["123456", "password", "123456789", "12345678", "qwerty", "111111", "123123", "1234567", "qwerty123", "000000", "1q2w3e",
        "abc123", "password1", "iloveyou", "admin", "welcome", "monkey", "dragon", "sunshine", "princess", "football", "letmein",
        "654321", "superman", "qazwsx", "michael", "shadow", "master", "666666", "baseball", "almaty", "astana", "qazaqstan",
        "kazakhstan", "aigerim", "nurlan", "erlan", "dana", "asel", "timur", "zxcvbnm", "121212", "flower", "hello", "freedom",
        "whatever", "trustno1", "batman", "login", "starwars"]
USERS = [("aigerim", "qwerty", "x7Kp"), ("nurlan", "almaty", "Qm2z"), ("dana", "Kökjiek-Tau!91", "a9Lr"), ("erlan", "qwerty", "Vt4e"),
         ("asel", "123456", "pP0w")]
ALPHA = "аәбвгғдеёжзийкқлмнңоөпрстуұүфхһцчшщъыіьэюя"


def sha(s):
    return hashlib.sha256(s.encode()).hexdigest()


def caesar(s, k):
    return "".join(ALPHA[(ALPHA.index(ch) + k) % len(ALPHA)] for ch in s)


# ======================================================================== Жасанды интеллект: «Мысалдан ережеге»
def ai():
    # 0 · Нейрон (ai-2): z = w₁·x₁ + w₂·x₂ + b; шекара z = 0, салмақтар бұрады, bias жылжытады
    X, Y = (lambda u: 720 + 190 * u), (lambda v: 290 - 190 * v)
    s0 = ['<defs><clipPath id="k-ai-clip"><rect x="530" y="100" width="380" height="380" rx="6"/></clipPath></defs>',
          T_(20, 52, "z = w₁·x₁ + w₂·x₂ + b", "k-m", a="type .02 .14"),
          C(90, 180, 36, "k-box", a="in .04 .12"), T_(90, 190, "x₁", "k-tb", "middle", a="in .05 .13"), T_(90, 242, "0,5", "k-ms", "middle", a="in .08 .14"),
          C(90, 390, 36, "k-box", a="in .06 .14"), T_(90, 400, "x₂", "k-tb", "middle", a="in .07 .15"), T_(90, 452, "0,5", "k-ms", "middle", a="in .1 .16"),
          P("M126 186 C190 200 220 250 252 266", "k-ac", a="draw .12 .22", extra=' style="stroke-width:5"'),
          P("M126 384 C190 370 220 312 252 296", "k-ac", a="draw .14 .24", extra=' style="stroke-width:5"'),
          T_(196, 200, "w₁ = 1", "k-ms", a="in .16 .22"), T_(196, 380, "w₂ = 1", "k-ms", a="in .18 .24"),
          C(300, 281, 50, "k-gbox", a="in .2 .28; grow .2 .3 .6"), T_(300, 296, "Σ", "k-tb", "middle", a="in .22 .3", extra=' style="font-size:44px"'),
          T_(300, 360, "b = 0", "k-ms", "middle", a="in .24 .3; out .5 .54"), T_(300, 360, "b = 0,5", "k-ms", "middle", a="in .54 .58"),
          arrow(352, 281, 444, 281, "k-ln", a="draw .28 .34", head=10),
          T_(398, 262, "z = 1", "k-m", "middle", a="in .32 .38; out .5 .54"), T_(398, 262, "z = 1,5", "k-m", "middle", a="in .54 .58"),
          T_(398, 314, "1-класс", "k-ts", "middle", a="in .34 .4"),
          R(530, 100, 380, 380, "k-box", 6, a="in .08 .16"),
          L(530, 290, 910, 290, "k-thin", a="in .1 .18"), L(720, 100, 720, 480, "k-thin", a="in .1 .18"),
          T_(918, 297, "x₁", "k-ts", a="in .12 .18"), T_(728, 92, "x₂", "k-ts", a="in .12 .18")]
    c = -.5   # b = 0,5: шекара x₁ + x₂ = −0,5
    reg = (f'<polygon class="k-fill" points="{X(-3):g},{Y(c + 3):g} {X(3):g},{Y(c - 3):g} {X(3):g},{Y(4):g} {X(-3):g},{Y(4):g}" '
           f'style="fill-opacity:.16" data-a="in .4 .48"/>')
    line = L(X(-1.6), Y(c + 1.6), X(1.6 + c), Y(-1.6), "k-ln", a="in .28 .32; rot .28 .44 -38 0", extra=' style="stroke-width:4"')
    sh = .25 * 190   # b = 0 кезінде шекара x₁ + x₂ = 0: (0,25; 0,25) жоғары-оңда
    s0.append(f'<g clip-path="url(#k-ai-clip)"><g data-a="move .52 .66 {sh:g} {-sh:g}">{reg}{line}</g></g>')
    pts = [(.6, .68), (.3, .78), (.82, .22), (.64, .12), (.22, .42), (.46, .3), (.84, .7), (.12, .84), (.72, .45), (.36, .1)]
    for k, (u, v) in enumerate(pts):
        t0 = .12 + k * .012
        s0.append(C(X(u), Y(v), 7, "k-gold", a=f"in {t0:.3f} {t0 + .04:.3f}"))
        s0.append(C(X(-u), Y(-v), 7, "k-paper", a=f"in {t0 + .006:.3f} {t0 + .046:.3f}", extra=' style="fill-opacity:.6"'))
    s0 += [C(X(.5), Y(.5), 15, "k-ac", a="in .32 .38", extra=FOCUS), C(X(.5), Y(.5), 6, "k-paper", a="in .32 .38"),
           T_(720, 524, "салмақтар шекараны бұрады", "k-ts", "middle", a="in .3 .36; out .48 .52"),
           T_(720, 524, "b = 0,5: шекара жылжиды, 1-класс аймағы өседі", "k-ts", "middle", a="in .56 .62")]
    # 1 · Артық бейімделу (ai-5): сабақтың loss кестесі, ең жақсысы 150-epoch
    E, Lo = (lambda e: 140 + e * 1.3), (lambda v: 470 - v * 360)
    tr = [(50, .40), (150, .25), (300, .10), (600, .02)]
    te = [(50, .42), (150, .31), (300, .48), (600, .95)]
    assert min(te, key=lambda p: p[1])[0] == 150
    poly = lambda ps: "M" + " L".join(f"{E(e):g} {Lo(v):g}" for e, v in ps)
    s1 = [R(E(150), 100, E(600) - E(150), 370, "k-fill", 0, a="in .52 .6", extra=' style="fill:#f08a7e;fill-opacity:.07"'),
          T_(E(390), 134, "жаттап алу", "k-ts", "middle", a="in .56 .62", extra=RED_T),
          L(140, 470, 940, 470, "k-thin", a="in .02 .08"), L(140, 470, 140, 96, "k-thin", a="in .02 .08"),
          T_(940, 530, "epoch", "k-ts", "end", a="in .04 .1"), T_(150, 92, "loss", "k-ts", a="in .04 .1")]
    for e in (50, 150, 300, 600):
        s1 += [L(E(e), 470, E(e), 478, "k-thin", a="in .02 .08"), T_(E(e), 500, str(e), "k-ms", "middle", a="in .04 .1")]
    for v in (0, .5, 1):
        s1.append(T_(128, Lo(v) + 6, num(v, 1) if v else "0", "k-ms", "end", a="in .04 .1"))
    s1 += [P(poly(tr), "k-ac", a="draw .1 .46", extra=' style="stroke-width:4"'), P(poly(te), "k-ln", a="draw .12 .48", extra=' style="stroke-width:4"')]
    for (e1, v1), (e2, v2) in zip(tr, te):
        t0 = .1 + .36 * (e1 / 600)
        s1 += [C(E(e1), Lo(v1), 7, "k-fill", a=f"in {t0:.2f} {t0 + .04:.2f}"), C(E(e2), Lo(v2), 7, "k-gold", a=f"in {t0:.2f} {t0 + .04:.2f}")]
    s1 += [T_(E(150) - 14, Lo(.31) - 8, "0,31", "k-ms", "end", a="in .2 .26"), T_(E(600) - 14, Lo(.95) - 4, "0,95", "k-ms", "end", a="in .46 .5"),
           T_(E(600) - 14, Lo(.02) - 12, "0,02", "k-ms", "end", a="in .46 .5"),
           L(E(150), 470, E(150), 152, "k-dash", a="draw .5 .58"),
           T_(E(150), 140, "ең жақсы: 150-epoch", "k-ta", "middle", a="in .54 .62", extra=' style="font-size:24px"'),
           C(E(150), Lo(.31), 16, "k-ac", a="in .5 .56", extra=FOCUS),
           L(700, 312, 740, 312, "k-ac", a="in .3 .36"), T_(752, 320, "train loss", "k-ts", a="in .3 .36"),
           L(700, 350, 740, 350, "k-ln", a="in .32 .38"), T_(752, 358, "test loss", "k-ts", a="in .32 .38")]
    # 2 · Дәлдік тұзағы (ai-11): 200 адам, 10 науқас; «бәрі сау» мен шегі 0,7 модель - екеуі де 95%
    sick = [3, 27, 49, 66, 92, 108, 131, 155, 170, 194]
    found = [3, 49, 92, 131, 170, 194]
    false_al = [12, 58, 85, 117, 146, 183]
    tp, fp = len(found), len(false_al)
    fn, tn = len(sick) - tp, 200 - len(sick) - fp
    assert set(found) <= set(sick) and not set(false_al) & set(sick)
    assert (200 - len(sick)) / 200 == .95 and (tp + tn) / 200 == .95 and tp / (tp + fp) == .5 and tp / len(sick) == .6 and fn == 4
    pos = lambda k: (52 + (k % 20) * 25, 140 + (k // 20) * 25)
    s2 = [G("".join(C(*pos(k), 8, "k-dim") for k in range(200) if k not in sick), a="in .03 .12"),
          C(52, 96, 8, "k-fill", a="in .06 .12"), T_(68, 103, "науқас: 10", "k-ts", a="in .06 .12"),
          C(212, 96, 8, "k-dim", a="in .06 .12"), T_(228, 103, "сау: 190", "k-ts", a="in .06 .12"),
          C(360, 96, 11, "k-ln", a="in .46 .52"), T_(380, 103, "дабыл", "k-ts", a="in .46 .52")]
    for k in sick:
        s2 += [C(*pos(k), 8, "k-fill", a="in .1 .18"), C(*pos(k), 13, "k-badl", a="in .26 .32; out .44 .48")]
    for j, k in enumerate(found + false_al):
        t0 = .5 + j * .012
        s2.append(C(*pos(k), 12.5, "k-ln", a=f"in {t0:.3f} {t0 + .04:.3f}"))
    s2 += [R(570, 120, 410, 140, "k-box", 12, a="in .16 .24"),
           T_(594, 162, "«Бәрі сау» моделі", "k-tb", a="in .18 .26"), T_(594, 202, "дәлдік: 95%", "k-t", a="in .2 .28"),
           T_(594, 240, "науқас табылды: 0 / 10", "k-t", a="in .26 .32", extra=RED_T),
           R(570, 290, 410, 178, "k-box", 12, a="in .46 .54; lit .6"),
           T_(594, 332, "Шегі 0,7 модель", "k-tb", a="in .48 .56", extra=FOCUS), T_(594, 372, "дәлдік: 95%", "k-t", a="in .5 .58"),
           T_(594, 410, "науқас табылды: 6 / 10", "k-t", a="in .56 .62", extra=OK_T), T_(594, 448, "дабылдың шыны: 6 / 12", "k-t", a="in .6 .66"),
           TL(52, 424, ["Бір сан, 95%, мүлде басқа", "екі модельді жасырды."], "k-ti", 32, a="in .68 .78")]
    return dict(
        id="ai", drone=[58.3, 87.3, 116.5],
        desc="AO17 Жасанды интеллект академиясының фильмі: нейронның шешім шекарасы, артық бейімделу мен ерте тоқтату, 95% дәлдік тұзағы және академияның маршруты.",
        scenes=[
            dict(title="Нейрон", src=src("ai-2-neuron", "формула мен (0,5; 0,5) мысалы сабақтан, нүктелер шартты"), lay="r", cam="1 1.06 -8 8 0 0", art="".join(s0),
                 kicker="Жасанды интеллект академиясы", h="Нейрон түзу сызады",
                 lead="Жасанды нейрон кірістерді салмақпен қосады: z = w₁·x₁ + w₂·x₂ + b. z = 0 болатын түзу - шешім шекарасы. Салмақтар оны бұрады, bias жылжытады, ал оқыту осы сандарды мысалдан табады."),
            dict(title="Артық бейімделу", src=src("ai-5-overfitting", "loss кестесі сабақтан"), lay="l", cam="1.02 1.06 8 -8 0 0", art="".join(s1),
                 kicker="Артық бейімделу", h="Жаттау - түсіну емес",
                 lead="Train loss төмендей береді, ал test loss 150-epoch-тан кейін өседі: модель заңдылықты емес, нүктелердің шуын жаттай бастады. Сол жерде тоқтау - ерте тоқтату."),
            dict(title="Дәлдік тұзағы", src=src("ai-11-metrics", "сандар сабақтан, адамдардың орны шартты"), lay="r", cam="1 1.06 -6 6 0 0", art="".join(s2),
                 kicker="Метрикалар", h="95% тұзағы",
                 lead="200 адамның 10-ы науқас. «Бәрі сау» деген модель 95% дәлдік алады, бірақ бірде-бір науқасты таппайды. Шегі 0,7 модель де 95% алады, бірақ 10 науқастың 6-ын табады. Сондықтан precision мен recall керек."),
            tech_route("ai", "Өз классификаторың", "Деректен адал есепке",
                       "{lessons} 3D сабақ, {quiz} тест сұрағы, шамамен {hours} сағат. Соңғы жоба - өз классификаторың: оқыту, адал бағалау және модельдің картасы."),
        ],
        fin=tech_fin("ai"),
    )


# ======================================================================== Бағдарламалық инженерия: «Сұраныстан шешімге»
def software():
    # 0 · Сұраныстың жолы (web-1): сервер 40 мс қашықта; бірінші сұрау ≈ 330 мс, екіншісі DNS кэшімен ≈ 285 мс
    segs = [("DNS", 48), ("TCP", 120), ("TLS", 80), ("HTTP", 40), ("жауап", 40)]
    assert sum(ms for _, ms in segs) == 328 and round((330 - 285) / 330 * 100) == 14
    k, x0 = 2.4, 150
    s0 = [T_(500, 46, "DNS 2×24 + TCP 3×40 + TLS 2×40 + HTTP 40 + жауап 40 ≈ 330 мс", "k-m", "middle", a="in .02 .1"),
          T_(500, 80, "сервер 40 мс қашықта (бір жаққа)", "k-ts", "middle", a="in .04 .12")]
    ends = []
    for y, label, dns, t0, t1 in ((130, "1-сұрау", 48, .1, .4), (300, "2-сұрау", 1, .46, .72)):
        s0.append(T_(20, y + 46, label, "k-tb", a=f"in {t0 - .04:.2f} {t0 + .02:.2f}"))
        total = 328 - 48 + dns
        x, acc = x0, 0
        for name, ms in segs:
            ms = dns if name == "DNS" else ms
            w = max(4, ms * k)
            a0 = t0 + (t1 - t0) * acc / total
            acc += ms
            a1 = t0 + (t1 - t0) * acc / total
            s0.append(R(x, y, w, 70, "k-gbox k-left" if name == "DNS" else "k-box lit k-left", 3, a=f"grow {a0:.3f} {max(a1, a0 + .02):.3f} 0"))
            if w > 40:
                s0.append(T_(x + w / 2, y + 42, f"{name} {ms}", "k-ms", "middle", a=f"in {a1:.3f} {a1 + .04:.3f}"))
            x += w
        ends.append(x)
    s0 += [T_(x0, 288, "DNS ~1 мс: жауап кэште", "k-ms", a="in .46 .52", extra=' style="fill:var(--gold-hi)"'),
           T_(ends[0], 232, "≈ 330 мс", "k-mb", "end", a="in .38 .44"),
           T_(ends[1], 402, "≈ 285 мс", "k-mb", "end", a="in .7 .76", extra=FOCUS),
           T_(ends[1] + 18, 346, "−14%", "k-ta", a="in .74 .8"),
           T_(500, 490, "Уақытты байт емес, сапар алады: сапар саны × кідіріс", "k-ti", "middle", a="in .8 .88")]
    # 1 · 401 мен 403 (web-11): бір маршрут, үш сұраныс
    s1 = [T_(420, 36, "Сен кімсің?", "k-ts", "middle", a="in .04 .1"), R(404, 60, 32, 440, "k-gbox", 6, a="in .02 .08"),
          T_(650, 36, "Рұқсат бар ма?", "k-ts", "middle", a="in .06 .12"), R(634, 60, 32, 440, "k-gbox", 6, a="in .04 .1"),
          T_(420, 532, "аутентификация", "k-ms", "middle", a="in .04 .1"), T_(650, 532, "авторизация", "k-ms", "middle", a="in .06 .12"),
          R(800, 396, 190, 68, "k-box", 10, a="in .06 .12; lit .64"), T_(895, 422, "/api/admin/stats", "k-ms", "middle", a="in .06 .12")]
    for y, tok, xf, code_, note, t0 in ((130, "token жоқ", 392, "401", "танылмады", .1), (280, "secret-123", 622, "403", "рұқсат жоқ", .26),
                                        (430, "admin-777", 786, "200", "OK", .44)):
        s1 += [R(20, y - 34, 210, 68, "k-box", 10, a=f"in {t0 - .06:.2f} {t0:.2f}"),
               T_(125, y + 8, tok, "k-m" if "-" in tok else "k-ts", "middle", a=f"in {t0 - .06:.2f} {t0:.2f}"),
               L(240, y, xf, y, "k-dash", a=f"draw {t0:.2f} {t0 + .16:.2f}"),
               C(xf, y, 11, "k-gold", a=f"in {t0:.2f} {t0 + .02:.2f}; move {t0:.2f} {t0 + .16:.2f} {240 - xf} 0")]
        if code_ == "200":
            s1.append(T_(895, 454, "200 OK", "k-mb", "middle", a=f"in {t0 + .18:.2f} {t0 + .22:.2f}", extra=OK_T + FOCUS))
            continue
        xb = xf + 60
        s1 += [R(xb, y - 32, 140, 60, "k-box", 10, a=f"in {t0 + .16:.2f} {t0 + .2:.2f}", extra=RED),
               T_(xb + 70, y + 8, code_, "k-mb", "middle", a=f"in {t0 + .16:.2f} {t0 + .2:.2f}", extra=RED_T),
               T_(xb + 70, y + 56, note, "k-ts", "middle", a=f"in {t0 + .18:.2f} {t0 + .22:.2f}")]
    # 2 · POST пен PUT (web-12): екі рет жіберу
    s2 = []
    for x, title, body, t0 in ((20, "POST /api/users", "name=Ернар, city=Тараз", .04), (520, "PUT /api/users/1", "city=Тараз", .08)):
        t1 = t0 + .06
        s2 += [R(x, 24, 460, 92, "k-box", 10, a=f"in {t0:.2f} {t0 + .08:.2f}", extra=CODE_BG),
               T_(x + 20, 62, title, "k-mb", a=f"in {t0:.2f} {t0 + .08:.2f}"), T_(x + 20, 96, body, "k-ms", a=f"in {t0 + .02:.2f} {t0 + .1:.2f}"),
               T_(x + 440, 62, "× 2", "k-ta", "end", a=f"in {t0 + .06:.2f} {t0 + .12:.2f}"),
               R(x + 20, 150, 420, 38, "k-gbox", 6, a=f"in {t1:.2f} {t1 + .06:.2f}"),
               T_(x + 40, 176, "id", "k-ms", a=f"in {t1:.2f} {t1 + .06:.2f}"), T_(x + 120, 176, "name", "k-ms", a=f"in {t1:.2f} {t1 + .06:.2f}"),
               T_(x + 280, 176, "city", "k-ms", a=f"in {t1:.2f} {t1 + .06:.2f}")]
        for r in range(3):
            y = 194 + r * 44
            put1 = x == 520 and r == 0
            s2 += [R(x + 20, y, 420, 40, "k-box", 4, a=f"in {t1 + .02:.2f} {t1 + .08:.2f}"),
                   T_(x + 40, y + 27, "1", "k-ms", a=f"in {t1 + .02:.2f} {t1 + .08:.2f}") if put1 else R(x + 40, y + 14, 34, 12, "k-dim", 3),
                   R(x + 120, y + 14, 110, 12, "k-dim", 3),
                   R(x + 280, y + 14, 96, 12, "k-dim", 3, a="out .28 .32" if put1 else None)]
    for j, t0 in enumerate((.2, .4)):
        y = 326 + j * 44
        s2.append(G(R(40, y, 420, 40, "k-box lit", 4) + C(57, y + 20, 6, "k-gold") + T_(140, y + 27, "Ернар", "k-ms") + T_(300, y + 27, "Тараз", "k-ms"),
                    a=f"in {t0:.2f} {t0 + .06:.2f}; move {t0:.2f} {t0 + .08:.2f} 0 -24"))
    s2 += [T_(40, 448, "201, сосын тағы 201: екі жаңа жазба", "k-ts", a="in .44 .5"), T_(40, 480, "id әртүрлі, мазмұны бірдей", "k-ti", a="in .48 .54"),
           R(790, 194, 170, 40, "k-fill", 4, a="in .28 .31; out .33 .42", extra=' style="fill-opacity:.4"'),
           T_(800, 221, "Тараз", "k-ms", a="in .3 .34"),
           R(540, 194, 420, 40, "k-thin", 4, a="in .5 .53; out .55 .62", extra=' style="stroke:var(--gold-hi);stroke-width:3"'),
           T_(540, 370, "1-рет: 1 жол өзгерді", "k-ts", a="in .3 .36"), T_(540, 410, "2-рет: өзгеріс жоқ", "k-ta", a="in .54 .6", extra=FOCUS),
           T_(540, 448, "жаңа жазба пайда болмады", "k-ts", a="in .58 .64")]
    return dict(
        id="software", drone=[55, 82.4, 110],
        desc="AO17 Бағдарламалық инженерия академиясының фильмі: сұраныстың браузерден серверге жолы, 401 мен 403, POST пен PUT-тың айырмасы және академияның маршруты.",
        scenes=[
            dict(title="Сұраныстың жолы", src=src("web-1-internet", "сабақтың есебі, сервер 40 мс қашықта"), lay="c", cam="1 1.05 0 0 4 -4", art="".join(s0),
                 kicker="Бағдарламалық инженерия академиясы", h="Бір бет, бес кезең",
                 lead="Браузер бетті алу үшін DNS, TCP, TLS және HTTP кезеңдерінен өтеді. Сервер 40 мс қашықта болса, бірінші сұрау шамамен 330 мс алады. Екіншісінде DNS жауабы кэште: 285 мс, 14% жылдам."),
            dict(title="401 мен 403", src=src("web-11-roles", "сабақтың үш сұранысы"), lay="r", cam="1 1.06 -8 8 0 0", art="".join(s1),
                 kicker="API және рөлдер", h="Сен кімсің? Саған бола ма?",
                 lead="Әуежайдағыдай екі тексеріс. Token жоқ болса - 401: сервер сені танымады. Token бар, бірақ рөліңе рұқсат жоқ - 403. Тек әкімшінің token-і /api/admin/stats-қа жеткізеді: 200."),
            dict(title="POST пен PUT", src=src("web-12-idempotency", "кестедегі басқа жазбалар шартты"), lay="l", cam="1.02 1.06 6 -6 0 0", art="".join(s2),
                 kicker="Идемпотенттілік", h="Қайталау қауіпсіз бе?",
                 lead="Мобиль желі үзілсе, клиент сұранысты қайта жібереді. POST «жаңасын жаса» дейді: екі рет жіберілсе, екі Ернар пайда болады. PUT «1-жазбаның қаласы Тараз болсын» дейді: қайталанса да күй өзгермейді."),
            tech_route("software", "Толық веб-қосымша", "Беттен шешім құжатына дейін",
                       "{lessons} 3D сабақ, {quiz} тест сұрағы, шамамен {hours} сағат. Жоба: бет, API мен дерекқор, ақау іздеу мен жария ету және архитектуралық шешімнің құжаты."),
        ],
        fin=tech_fin("software"),
    )


# ======================================================================== Киберқауіпсіздік: «Шифрдан қалқанға»
def security():
    # 0 · Цезарь шифры (sec-1): 42 әріп, c = (m + k) mod 42, k = 3
    plain, key = "алаш", 3
    ciph = caesar(plain, key)
    assert len(ALPHA) == 42 and caesar("вбв", -2) == "әаә" and caesar("с", 3) == "ұ" and ciph == "вңвы"
    cx, cy = 290, 282

    def at(r, i):
        th = math.radians(i * 360 / 42)
        return cx + r * math.sin(th), cy - r * math.cos(th)

    def ring(r, size):
        out = []
        for i, ch in enumerate(ALPHA):
            x, y = at(r, i)
            out.append(f'<text class="k-t" x="{x:.1f}" y="{y + size * .36:.1f}" text-anchor="middle" transform="rotate({i * 360 / 42:.2f} {x:.1f} {y:.1f})" '
                       f'style="font-size:{size}px">{ch}</text>')
        return "".join(out)
    hl = [(ch, .46 + n * .08) for n, ch in enumerate(dict.fromkeys(plain))]   # а, л, ш
    hl_st = ' style="fill-opacity:.34"'
    s0 = [C(cx, cy, 262, "k-thin", a="in .02 .08"), C(cx, cy, 212, "k-thin", a="in .02 .08"),
          P(f"M{cx - 11} 6 L{cx + 11} 6 L{cx} 20 Z", "k-gold", a="in .04 .1"),
          "".join(C(*at(237, ALPHA.index(ch)), 17, "k-fill", a=f"in {t:.2f} {t + .04:.2f}", extra=hl_st) for ch, t in hl),
          G(ring(237, 22), a="in .04 .12"),
          G(C(cx, cy, 206, "k-box") + C(cx, cy, 150, "k-thin")
            + "".join(C(*at(180, ALPHA.index(ch) + key), 15, "k-fill", a=f"in {t:.2f} {t + .04:.2f}", extra=hl_st) for ch, t in hl) + ring(180, 19),
            a=f"in .06 .14; rot .16 .4 0 {-key * 360 / 42:.3f}", extra=f' style="transform-box:view-box;transform-origin:{cx}px {cy}px"'),
          T_(600, 96, "k = 3", "k-big", a="in .12 .2"),
          T_(600, 146, "c = (m + k) mod 42", "k-m", a="in .14 .22"),
          T_(600, 238, plain, "k-t", a="in .44 .5", extra=' style="font-size:46px;letter-spacing:8px"'),
          arrow(642, 258, 642, 304, "k-ln", a="draw .5 .56", head=9),
          T_(600, 352, ciph, "k-ta", a="type .52 .7", extra=' style="font-size:46px;letter-spacing:8px"' + FOCUS),
          TL(600, 420, wrap("Кілт белгісіз болса: 41 кілттің бәрін тексеруге секундтың миллионнан бір бөлігі жетеді.", 32), "k-ts", 27, a="in .7 .8")]
    # 1 · Құпиясөзді сақтау (sec-5): сабақтың 5 пайдаланушысы, 50 сөздік сөзі; хэш осында SHA-256-мен есептелді
    dict_h = {sha(w): w for w in DICT}
    cracked = {n: dict_h[sha(p)] for n, p, _ in USERS if sha(p) in dict_h}
    work_salt = sum(DICT.index(p) + 1 if p in DICT else len(DICT) for _, p, _ in USERS)
    assert len(DICT) == 50 and len(cracked) == 4 and work_salt == 92 and sha(USERS[0][1]) == sha(USERS[3][1])
    s1 = [T_(40, 104, "логин", "k-ts", a="in .02 .08"), T_(230, 104, "тек хэш: H(құпиясөз)", "k-ts", a="in .02 .08"),
          T_(600, 104, "тұзбен: H(тұз + құпиясөз)", "k-ts", a="in .42 .48")]
    for i, (n, p, salt) in enumerate(USERS):
        y, t0 = 150 + i * 66, .06 + i * .03
        s1 += [R(20, y - 34, 960, 54, "k-box", 8, a=f"in {t0:.2f} {t0 + .06:.2f}"), T_(40, y, n, "k-m", a=f"in {t0:.2f} {t0 + .06:.2f}"),
               T_(230, y, sha(p)[:12] + "…", "k-ms", a=f"in {t0 + .02:.2f} {t0 + .08:.2f}"),
               T_(600, y, f"{salt}${sha(salt + p)[:10]}…", "k-ms", a=f"type {.46 + i * .03:.2f} {.54 + i * .03:.2f}")]
        if n in cracked:
            s1.append(T_(392, y, f"→ {cracked[n]}", "k-ms", a=f"in {.28 + i * .015:.3f} {.32 + i * .015:.3f}", extra=RED_T))
    y0, y3 = 142, 142 + 3 * 66
    s1 += [R(222, 122, 150, 36, "k-badl", 6, a="in .18 .24"), R(222, 122 + 3 * 66, 150, 36, "k-badl", 6, a="in .18 .24"),
           P(f"M222 {y0} H206 V{y3} H222", "k-badl", a="draw .2 .28"), T_(200, (y0 + y3) / 2 + 8, "бірдей", "k-ts", "end", a="in .24 .3", extra=RED_T),
           T_(20, 500, "Сөздік шабуылы: 50 хэш, бесеудің төртеуі бұзылды", "k-t", a="in .3 .36", extra=' style="font-size:24px"'),
           f'<text class="k-t" x="20" y="540" style="font-size:24px" data-a="in .6 .66"{FOCUS}>Тұзбен 92 хэш, тұз + 1000 раунд: '
           f'<tspan class="k-ta" data-a="count .62 .74 92 92000">92{NB}000</tspan> хэш</text>']
    # 2 · SQL инъекция (sec-8): жапсырылған сұраныс пен параметрлер
    vuln = '''"SELECT * FROM users WHERE login = '" + login + "' AND password = '" + pass + "'"'''
    inj = "' OR '1'='1"
    q = f"SELECT * FROM users WHERE login = '{inj}' AND password = '{inj}'"
    assert q == "SELECT * FROM users WHERE login = '' OR '1'='1' AND password = '' OR '1'='1'"
    par = 'db.query("SELECT * FROM users WHERE login = ? AND password = ?", [login, pass])'
    i1 = par.index("?")
    i2 = par.index("?", i1 + 1)
    s2 = [R(20, 18, 960, 262, "k-box", 12, a="in .02 .08", extra=CODE_BG),
          T_(40, 58, vuln, "k-ms", a="in .04 .12"),
          code(40, 104, [("login = ", None), (inj, GOLD_B)], "k-m", a="in .1 .16"),
          code(520, 104, [("pass = ", None), (inj, GOLD_B)], "k-m", a="in .12 .18"),
          code(40, 160, [(q[:-7], None), (q[-7:], "fill:#f08a7e;font-weight:700")], "k-ms", a="in .18 .26; move .18 .28 0 12"),
          T_(40, 206, "AND OR-дан бұрын орындалады: соңғы '1'='1' әрдайым ақиқат", "k-ts", a="in .28 .34"),
          R(700, 214, 260, 52, "k-box", 10, a="in .34 .4", extra=RED), T_(830, 248, "кірді: admin", "k-tb", "middle", a="in .34 .4", extra=RED_T),
          R(20, 300, 960, 242, "k-box", 12, a="in .46 .52", extra=CODE_BG),
          code(40, 346, [(par[:i1], None), ("?", GOLD_B), (par[i1 + 1:i2], None), ("?", GOLD_B), (par[i2 + 1:], None)], "k-ms", a="in .48 .56"),
          code(40, 400, [("login = ", None), (inj, GOLD_B)], "k-m", a="in .54 .6"),
          T_(40, 446, "мән тек дерек: «' OR '1'='1» деген логин ізделеді", "k-ts", a="in .58 .64"),
          R(700, 470, 260, 52, "k-box", 10, a="in .64 .7", extra=OKB), T_(830, 504, "кіру сәтсіз", "k-tb", "middle", a="in .64 .7", extra=OK_T + FOCUS)]
    return dict(
        id="security", drone=[46.2, 69.3, 92.5],
        desc="AO17 Киберқауіпсіздік академиясының фильмі: қазақ әліпбиіндегі Цезарь шифры, құпиясөзді тұзбен сақтау, SQL инъекция мен параметрлер және академияның маршруты.",
        scenes=[
            dict(title="Цезарь шифры", src=src("sec-1-caesar", "42 әріпті әліпби, k = 3"), lay="r", cam="1 1.06 -8 8 0 0", art="".join(s0),
                 kicker="Киберқауіпсіздік академиясы", h="Құпия - кілтте",
                 lead="Цезарь шифры әр әріпті әліпбиде k орынға жылжытады: c = (m + k) mod 42. Алгоритм бәріне белгілі, құпия - тек кілт. Бірақ мағыналы кілттің бар болғаны 41 нұсқасы бар."),
            dict(title="Құпиясөз", src=src("sec-5-passwords", "сабақтың кестесі, SHA-256 осында есептелді"), lay="l", cam="1.02 1.06 8 -8 0 0", art="".join(s1),
                 kicker="Құпиясөзді сақтау", h="Тұз бен баяу хэш",
                 lead="Тек хэш сақталса, шабуылшы сөздіктің 50 сөзін бір рет хэштеп, бесеудің төртеуін табады, ал бірдей хэш бірдей құпиясөзді әшкерелейді. Тұз әр адамды бөлек есептетеді, баяу хэш әр тексерісті мың есе қымбаттатады."),
            dict(title="SQL инъекция", src=src("sec-8-injection", "сабақтың мысалы"), lay="r", cam="1 1.06 -6 6 0 0", art="".join(s2),
                 kicker="Веб шабуылдары", h="Мәтін кодқа айналмасын",
                 lead="Логин өрісіне ' OR '1'='1 жазылса, жай жапсырылған сұраныстың шарты әрдайым ақиқат болады да, бірінші жол - admin қайтарылады. Параметрленген сұраныста мән тек дерек болып қалады."),
            tech_route("security", "Қорғалған кіру жүйесі", "Қауіп моделінен аудитке",
                       "Екі 3D зертхана: киберқауіпсіздік пен компьютерлік желілер, {lessons} сабақ, {quiz} тест сұрағы. Соңында өз кіру жүйеңді жасап, оны өзің шабуылмен тексересің."),
        ],
        fin=tech_fin("security"),
    )


# ======================================================================== Деректер: «Кесте сөйлейді»
def data():
    enr, events = _db()
    by = {c: [g for _, cc, g in enr if cc == c] for c in range(1, 5)}
    avg = {c: Decimal(sum(v)) / len(v) for c, v in by.items()}
    order = [1, 2, 4, 3]   # AVG өсу ретімен: Алгоритмдер, Дерекқорлар, Веб, Желілер (ең үлкені оң жақта, жазуына орын бар)
    assert len(enr) == 28 and [num(avg[c], 2) for c in order] == ["81,29", "82,14", "85,33", "90,13"] and [len(by[c]) for c in order] == [7, 7, 6, 8]
    # 0 · GROUP BY (db-3): зертхананың 28 бағасы төрт курсқа
    colx = {c: 230 + k * 190 for k, c in enumerate(order)}
    Yg = lambda g: 470 - (g - 60) * 6.5
    s0 = [T_(60, 40, "SELECT c.title, AVG(e.grade) AS a FROM enrollments e", "k-ms", a="in .02 .08"),
          T_(60, 66, "JOIN courses c ON e.course_id = c.id GROUP BY c.title", "k-ms", a="in .04 .1"),
          T_(60, 92, "HAVING COUNT(*) >= 7", "k-ms", a="in .6 .66", extra=' style="fill:var(--ac);font-weight:700"')]
    for g in (60, 70, 80, 90, 100):
        s0 += [L(130, Yg(g), 900, Yg(g), "k-thin", a="in .08 .14"), T_(120, Yg(g) + 6, str(g), "k-ms", "end", a="in .08 .14")]
    for k, (s, c, g) in enumerate(enr):
        x0, y0 = 150 + k * 27, 128
        xf, yf = colx[c] + ((s * 5) % 7 - 3) * 7, Yg(g)
        t0 = .14 + k * .008
        s0.append(C(xf, yf, 8, "k-gold", a=f"in .06 .12; move {t0:.3f} {t0 + .2:.3f} {x0 - xf:g} {y0 - yf:g}"))
    for k, c in enumerate(order):
        y, t0 = Yg(float(avg[c])), .46 + k * .03
        s0 += [L(colx[c] - 46, y, colx[c] + 46, y, "k-ln", a=f"draw {t0:.2f} {t0 + .06:.2f}", extra=' style="stroke-width:4"'),
               T_(colx[c] + 52, y + 7, num(avg[c], 2), "k-mb" if c == 3 else "k-ms", a=f"in {t0 + .02:.2f} {t0 + .08:.2f}", extra=FOCUS if c == 3 else ""),
               T_(colx[c], 508, COURSES[c - 1], "k-ts", "middle", a="in .4 .46"), T_(colx[c], 534, f"{len(by[c])} баға", "k-ms", "middle", a="in .4 .46")]
    s0 += [R(colx[4] - 70, 196, 140, 290, "k-fill", 8, a="in .62 .68", extra=' style="fill:#0b0806;fill-opacity:.74"'),
           L(colx[4] - 52, 501, colx[4] + 52, 501, "k-badl", a="draw .64 .7")]
    # 1 · Индекс (db-4): events кестесінің 5000 жолы, 42-пайдаланушының 9 оқиғасы
    u42 = [e[0] for e in events if e[1] == 42]
    assert len(events) == 5000 and len(u42) == 9 and round((1 - 9 / 5000) * 100, 1) == 99.8
    gx, gy, cs = 30, 110, 7
    s1 = [f'<defs><pattern id="k-rows" x="{gx}" y="{gy}" width="7" height="7" patternUnits="userSpaceOnUse">'
          '<rect x=".7" y=".7" width="5.6" height="5.6" rx="1" fill="rgb(232 220 194 / .14)"/></pattern></defs>',
          T_(30, 62, "SELECT * FROM events WHERE user_id = 42", "k-m", a="in .02 .08"),
          f'<rect x="{gx}" y="{gy}" width="700" height="350" fill="url(#k-rows)" data-a="in .02 .1"/>',
          R(gx - 4, gy + 343, 708, 7, "k-fill", 2, a="in .1 .12; move .1 .44 0 -343; out .44 .48", extra=' style="fill-opacity:.85"')]
    for eid in u42:
        r, c = divmod(eid - 1, 100)
        tl = .1 + .34 * r / 49
        s1 += [R(gx + c * cs, gy + r * cs, 7, 7, "k-dot", 1, a=f"lit {tl:.3f}"),
               C(gx + c * cs + 3.5, gy + r * cs + 3.5, 10, "k-ac", a=f"in {tl:.3f} {tl + .03:.3f}", extra=' style="stroke-width:2"')]
    s1 += [f'<text class="k-m" x="30" y="506" data-a="in .08 .12">толық сканерлеу: <tspan data-a="count .1 .44 0 5000">5{NB}000</tspan> жол</text>',
           T_(30, 542, "индекспен: 9 жол (+ индекстің 2 деңгейі)", "k-m", a="in .66 .72", extra=' style="fill:var(--ac)"'),
           T_(990, 506, "≈ 500 есе аз жұмыс", "k-ta", "end", a="in .7 .78"),
           G(R(820, 120, 130, 40, "k-gbox", 8) + T_(885, 146, "user_id", "k-ms", "middle"), a="in .5 .56"),
           L(860, 160, 812, 224, "k-ln", a="draw .54 .58"), L(910, 160, 950, 224, "k-ln", a="draw .54 .58"),
           G(R(764, 224, 96, 36, "k-box", 8) + T_(812, 248, "…", "k-ms", "middle"), a="in .56 .6"),
           G(R(910, 224, 80, 36, "k-box", 8) + T_(950, 248, "…", "k-ms", "middle"), a="in .56 .6"),
           L(812, 260, 850, 320, "k-ln", a="draw .58 .62"),
           G(R(800, 320, 160, 40, "k-box lit", 8) + T_(880, 346, "42 → 9 жол", "k-ms", "middle"), a="in .6 .64", extra=FOCUS)]
    for k, eid in enumerate(u42):
        r, c = divmod(eid - 1, 100)
        s1.append(L(800, 340, gx + c * cs + 3.5, gy + r * cs + 3.5, "k-ac", a=f"draw {.62 + k * .008:.3f} {.68 + k * .008:.3f}",
                    extra=' style="stroke-width:1.5;stroke-opacity:.8"'))
    # 2 · Транзакция (db-6): accounts кестесі, бірінші UPDATE-тен кейін сервер құлады
    acc = [(1, "Айгерім", 1000), (2, "Нұрлан", 500), (3, "Дана", 200)]
    assert sum(b for *_, b in acc) == 1700 == 700 + 500 + 500
    dim = ' style="fill:rgb(236 228 210 / .32)"'
    s2 = [R(20, 16, 960, 196, "k-box", 12, a="in .02 .08", extra=CODE_BG),
          T_(40, 52, "BEGIN;", "k-ms", a="in .04 .08"),
          T_(40, 86, "UPDATE accounts SET balance = balance - 300 WHERE id = 1;", "k-ms", a="in .1 .16"),
          T_(40, 124, "сервер құлады", "k-tb", a="in .38 .42", extra=RED_T),
          P("M276 98 l-12 22 h10 l-6 18 l20 -26 h-10 l8 -14 z", "k-bad", a="in .38 .42"),
          T_(40, 158, "UPDATE accounts SET balance = balance + 300 WHERE id = 3;", "k-ms", a="in .4 .46", extra=dim),
          T_(40, 192, "COMMIT;", "k-ms", a="in .4 .46", extra=dim), T_(960, 176, "орындалмады", "k-ts", "end", a="in .44 .5"),
          R(220, 232, 560, 40, "k-gbox", 6, a="in .02 .08"),
          T_(250, 258, "id", "k-ms", a="in .02 .08"), T_(330, 258, "owner", "k-ms", a="in .02 .08"), T_(750, 258, "balance", "k-ms", "end", a="in .02 .08")]
    for r, (i, name, bal) in enumerate(acc):
        y, t0 = 276 + r * 46, .04 + r * .02
        s2 += [R(220, y, 560, 42, "k-box", 4, a=f"in {t0:.2f} {t0 + .06:.2f}"), T_(250, y + 28, str(i), "k-m", a=f"in {t0:.2f} {t0 + .06:.2f}"),
               T_(330, y + 29, name, "k-t", a=f"in {t0:.2f} {t0 + .06:.2f}", extra=' style="font-size:24px"')]
        if i == 1:
            s2 += [R(220, y, 560, 42, "k-fill", 4, a="in .2 .24; out .54 .6", extra=' style="fill-opacity:.2"'),
                   f'<text class="k-m" x="750" y="{y + 28}" text-anchor="end" data-a="in {t0:.2f} {t0 + .06:.2f}; out .54 .58">'
                   f'<tspan data-a="count .2 .3 1000 700">1{NB}000</tspan></text>',
                   f'<text class="k-m" x="750" y="{y + 28}" text-anchor="end" data-a="in .54 .58"><tspan data-a="count .58 .68 700 1000">700</tspan></text>']
        else:
            s2.append(T_(750, y + 28, num(bal), "k-m", "end", a=f"in {t0:.2f} {t0 + .06:.2f}"))
    s2 += [L(220, 420, 780, 420, "k-thin", a="in .08 .14"), T_(330, 456, "SUM(balance)", "k-ms", a="in .08 .14"),
           f'<text class="k-mb" x="750" y="456" text-anchor="end" data-a="in .08 .14; out .54 .58"><tspan data-a="count .2 .3 1700 1400">1{NB}700</tspan></text>',
           f'<text class="k-mb" x="750" y="456" text-anchor="end" data-a="in .54 .58"{FOCUS}><tspan data-a="count .58 .68 1400 1700">1{NB}400</tspan></text>',
           T_(500, 520, "Қайта қосылғанда журналда COMMIT жоқ: өзгеріс тасталды", "k-ts", "middle", a="in .56 .62"),
           R(0, 0, 1000, 560, "k-fill", 0, a="in .38 .4; out .42 .52", extra=' style="fill:#f08a7e;fill-opacity:.2"')]
    return dict(
        id="data", drone=[51.9, 77.8, 103.8],
        desc="AO17 Деректер академиясының фильмі: GROUP BY мен HAVING, 5000 жолдың орнына 9 жол оқитын индекс, сервер құлаған транзакция және академияның маршруты.",
        scenes=[
            dict(title="GROUP BY", src=src("db-3-aggregate", "зертхананың 28 бағасы"), lay="r", cam="1 1.06 -8 8 0 0", art="".join(s0),
                 kicker="Деректер академиясы", h="Мыңдаған жолдан бір жауап",
                 lead="GROUP BY 28 бағаны төрт курсқа бөледі, AVG әр топты бөлек есептейді: Желілер 90,13, Алгоритмдер 81,29. HAVING топтарды сүзеді: бағасы 7-ден аз Веб нәтижеден түседі."),
            dict(title="Индекс", src=src("db-4-index", "events кестесі, 42-пайдаланушының жолдары"), lay="l", cam="1.02 1.06 8 -8 0 0", art="".join(s1),
                 kicker="Индекс", h="5000 емес, 9 жол",
                 lead="events кестесінде 5000 жол, 42-пайдаланушының оқиғасы - 9. Индекссіз дерекқор әр жолды қарайды: жұмыстың 99,8%-ы бекер. B-tree индексі сол 9 жолға екі деңгеймен жетеді."),
            dict(title="Транзакция", src=src("db-6-transactions", "accounts кестесі"), lay="r", cam="1 1.06 -6 6 0 0", art="".join(s2),
                 kicker="Транзакция", h="Не бәрі, не ештеңе",
                 lead="Айгерімнен Данаға 300 аудару - екі UPDATE. Біріншісінен кейін сервер құласа, журналда COMMIT жоқ өзгеріс тасталады: Айгерімде қайтадан 1000, жалпы сома 1700. 300 ауада жоғалмайды."),
            tech_route("data", "Аналитикалық есеп", "Сұрақтан шешімге",
                       "{lessons} 3D сабақ, {quiz} тест сұрағы, шамамен {hours} сағат. Жоба: кестені жобалау, SQL сұрақтары, индекспен жылдамдату және қорытындыға статистикалық сенім."),
        ],
        fin=tech_fin("data"),
    )


# ======================================================================== Бұлт және DevOps: «Керуен жолы»
def cloud():
    # 0 · Қабаттар мен кэш (cloud-1): код өзгергенде қай қабат қайта жиналады
    old = [("FROM node:20", 0), ("WORKDIR /app", .1), ("COPY src ./src", .5), ("COPY package.json .", .2), ("RUN npm install", 45), ("RUN npm run build", 20)]
    new = [old[0], old[1], old[3], old[4], old[2], old[5]]
    rebuild = lambda ls: sum(s for _, s in ls[[n for n, _ in ls].index("COPY src ./src"):])
    assert round(rebuild(old), 1) == 65.7 and round(rebuild(new), 1) == 20.5 and round(65.7 / 20.5, 1) == 3.2
    s0 = []
    for col, (x, title, layers) in enumerate(((20, "Ескі рет", old), (520, "Жаңа рет", new))):
        ch = [n for n, _ in layers].index("COPY src ./src")
        s0.append(T_(x, 50, title, "k-tb", a=f"in {.02 + col * .02:.2f} {.08 + col * .02:.2f}"))
        for i, (name, sec) in enumerate(layers):
            y, t0 = 76 + i * 58, .04 + i * .02 + col * .01
            lit = f"; lit {.3 + (i - ch) * .04:.2f}" if i > ch else ""
            s0 += [R(x, y, 460, 48, "k-gbox" if i == ch else "k-box", 8, a=f"in {t0:.2f} {t0 + .06:.2f}{lit}"),
                   T_(x + 16, y + 31, name, "k-ms", a=f"in {t0:.2f} {t0 + .06:.2f}"),
                   T_(x + 444, y + 31, f"{num(sec, 1) if sec % 1 else num(sec)} с", "k-ms", "end", a=f"in {t0:.2f} {t0 + .06:.2f}")]
            if i < ch:
                s0.append(T_(x + 330, y + 31, "кэш", "k-ms", a="in .26 .32", extra=' style="fill:var(--ac)"'))
            elif i == ch:
                s0.append(T_(x + 250, y + 31, "код өзгерді", "k-ms", a="in .2 .26", extra=' style="fill:var(--gold-hi)"'))
    s0 += [f'<text class="k-m" x="20" y="470" data-a="in .5 .56">қайта жинау: <tspan data-a="count .52 .66 0 65.7 1">65,7</tspan> с</text>',
           f'<text class="k-m" x="520" y="470" data-a="in .5 .56"{FOCUS}>қайта жинау: <tspan class="k-mb" data-a="count .52 .62 0 20.5 1">20,5</tspan> с</text>',
           T_(500, 526, "3,2 есе жылдам", "k-ta", "middle", a="in .66 .74")]
    # 1 · CI/CD (cloud-5): қақпа және жылдам конвейер
    st = [("lint", 1), ("unit", 4), ("integration", 8), ("build", 5), ("deploy", 2)]
    assert sum(m for _, m in st) == 20 and max(1, 4, 8) + 2 + 2 == 12
    x0, k = 150, 40
    s1 = [L(x0, 470, x0 + 20 * k, 470, "k-thin", a="in .02 .08"),
          T_(20, 134, "тізбек", "k-ts", a="in .02 .08"), T_(20, 254, "unit құлады", "k-ts", a="in .3 .34"),
          T_(20, 384, "қатар", "k-ts", a="in .5 .54"), T_(20, 410, "+ кэш", "k-ts", a="in .5 .54")]
    for m in (0, 5, 10, 15, 20):
        s1 += [L(x0 + m * k, 470, x0 + m * k, 478, "k-thin", a="in .02 .08"), T_(x0 + m * k, 500, f"{m}" + (" мин" if m == 20 else ""), "k-ms", "middle", a="in .02 .08")]
    x = x0
    for i, (name, m) in enumerate(st):
        t0 = .05 + i * .045
        s1 += [R(x, 104, m * k, 48, "k-box lit k-left", 3, a=f"grow {t0:.3f} {t0 + .05:.3f} 0"),
               T_(x + m * k / 2, 136, str(m), "k-m", "middle", a=f"in {t0 + .03:.3f} {t0 + .07:.3f}"),
               T_(x + m * k / 2, 92, name, "k-ms", "middle", a=f"in {t0:.3f} {t0 + .05:.3f}")]
        x += m * k
    s1 += [T_(x, 178, "20 мин", "k-ms", "end", a="in .28 .32"),
           R(150, 224, 40, 48, "k-box lit k-left", 3, a="grow .32 .35 0"), T_(170, 256, "1", "k-m", "middle", a="in .34 .37"),
           R(190, 224, 160, 48, "k-box k-left", 3, a="grow .35 .4 0", extra=RED), T_(250, 256, "4", "k-m", "middle", a="in .38 .41"),
           P("M310 236 l24 24 M334 236 l-24 24", "k-badl", a="draw .4 .43", extra=' style="stroke-width:4"'),
           R(350, 224, 600, 48, "k-dash", 3, a="in .43 .48"), T_(650, 255, "integration, build, deploy: орындалмады", "k-ts", "middle", a="in .44 .5"),
           T_(150, 302, "5 минутта тоқтады, қате production-ға жетпеді", "k-ts", a="in .46 .52")]
    for name, m, y in (("lint", 1, 340), ("unit", 4, 374), ("integration", 8, 408)):
        s1.append(R(150, y, m * k, 28, "k-box lit k-left", 3, a="grow .52 .6 0"))
    s1 += [T_(196, 360, "lint 1", "k-ms", a="in .58 .62"), T_(230, 394, "unit 4", "k-ms", "middle", a="in .58 .62"),
           T_(310, 428, "integration 8", "k-ms", "middle", a="in .58 .62"),
           R(470, 340, 80, 96, "k-box lit k-left", 3, a="grow .6 .64 0"), T_(510, 382, "build", "k-ms", "middle", a="in .62 .66"),
           T_(510, 410, "2", "k-m", "middle", a="in .62 .66"), T_(510, 456, "кэш", "k-ms", "middle", a="in .62 .66", extra=' style="fill:var(--ac)"'),
           R(550, 340, 80, 96, "k-box lit k-left", 3, a="grow .64 .68 0"), T_(590, 382, "deploy", "k-ms", "middle", a="in .66 .7"),
           T_(590, 410, "2", "k-m", "middle", a="in .66 .7"),
           T_(648, 398, "12 мин", "k-mb", a="in .68 .74", extra=FOCUS)]
    # 2 · Қолжетімділік (cloud-7): жылына тоқтау уақыты, логарифм шкала
    year = 365 * 24 * 60
    nines = [("99%", 2, "3,65 күн"), ("99,9%", 3, "8,8 сағат"), ("99,99%", 4, "52,6 минут"), ("99,999%", 5, "5,3 минут")]
    assert (round(year / 100 / 1440, 2), round(year / 1e3 / 60, 1), round(year / 1e4, 1), round(year / 1e5, 1)) == (3.65, 8.8, 52.6, 5.3)
    assert round(1 - (1 - .99) ** 2, 6) == .9999
    s2 = [L(190, 432, 830, 432, "k-thin", a="in .04 .1")]
    for i, (lab, n, txt) in enumerate(nines):
        y, w, t0 = 96 + i * 82, 160 * math.log10(year * 10 ** -n), .08 + i * .1
        s2 += [T_(20, y + 36, lab, "k-tb", a=f"in {t0:.2f} {t0 + .06:.2f}"),
               R(190, y, w, 50, "k-box lit k-left", 6, a=f"grow {t0:.2f} {t0 + .1:.2f} 0"),
               T_(190 + w + 14, y + 35, txt, "k-t", a=f"in {t0 + .08:.2f} {t0 + .14:.2f}")]
    for e, lab in enumerate(["1", "10", "100", f"1{NB}000", f"10{NB}000"]):
        s2 += [L(190 + 160 * e, 426, 190 + 160 * e, 438, "k-thin", a="in .04 .1"), T_(190 + 160 * e, 458, lab, "k-ms", "middle", a="in .04 .1")]
    s2 += [T_(990, 490, "минут жылына, логарифм шкала: әр тоғыз - 10 есе аз", "k-ts", "end", a="in .44 .5"),
           T_(20, 540, "Екі тәуелсіз реплика: 1 − 0,01² = 99,99%", "k-m", a="in .56 .64", extra=FOCUS)]
    return dict(
        id="cloud", drone=[49, 73.4, 98],
        desc="AO17 Бұлт және DevOps академиясының фильмі: контейнер қабаттары мен кэш, CI/CD конвейері мен оның қақпасы, қолжетімділіктің тоғыздары және академияның маршруты.",
        scenes=[
            dict(title="Қабаттар", src=src("cloud-1-containers", "сабақтың уақыттары"), lay="r", cam="1 1.06 -8 8 0 0", art="".join(s0),
                 kicker="Бұлт және DevOps академиясы", h="Сирек өзгеретінді жоғары қой",
                 lead="Контейнер образы қабат-қабатымен жиналады: бір қабат өзгерсе, одан кейінгінің бәрі қайта жиналады. Тәуелділіктерді кодтан бұрын көшірсең, код өзгергенде 65,7 секундтың орнына 20,5 секунд кетеді."),
            dict(title="Конвейер", src=src("cloud-5-cicd", "сабақтың конвейері, минутпен"), lay="l", cam="1.02 1.06 8 -8 0 0", art="".join(s1),
                 kicker="CI/CD", h="Тест - қақпа",
                 lead="Әр өзгеріс конвейерден өтеді: lint, unit, integration, build, deploy. Бір кезең құласа, қалғаны орындалмайды да, қате production-ға жетпейді. Тексерістер қатар жүріп, build кэштен алынса, 20 минут 12 минутқа қысқарады."),
            dict(title="Тоғыздар", src=src("cloud-7-availability", "жылына тоқтау уақыты"), lay="r", cam="1 1.06 -6 6 0 0", art="".join(s2),
                 kicker="Сенімділік", h="Әр тоғыз - он есе аз",
                 lead="99% қолжетімділік жылына 3,65 күн тоқтау деген сөз, 99,999% - 5,3 минут. Екі тәуелсіз реплика 99%-ды 99,99%-ға жеткізеді. Бірақ екеуі бір зонада тұрса, бір өрт екеуін де құлатады."),
            tech_route("cloud", "Тірі сервис", "Шығарудан постмортемге",
                       "{lessons} 3D сабақ, {quiz} тест сұрағы, шамамен {hours} сағат. Жоба: контейнер, CI/CD, SLO мен ескерту, жүктеме сынағы және бір инциденттің талдауы (постмортем)."),
        ],
        fin=tech_fin("cloud"),
    )


# ======================================================================== Ойын әзірлеу: «Секундына алпыс рет»
def gamedev():
    # 0 · Ойын циклі (game-3): 3 секунд, кадрға байланған қозғалыс және delta time
    fps = (30, 60, 144)
    dist = [round(f * 3 * (2 / 60), 1) for f in fps]
    assert dist == [3.0, 6.0, 14.4] and all(round(f * 3 * (2 / f), 9) == 6 for f in fps)
    M = lambda m: 150 + m * 50
    s0 = [T_(150, 50, "x += 0.033 әр кадрда", "k-m", a="in .02 .08"), T_(900, 50, "3 секундта", "k-ts", "end", a="in .02 .08"),
          T_(150, 284, "x += speed * dt", "k-m", a="in .44 .5")]
    for blk, (y0, ds, t0) in enumerate(((100, dist, .1), (334, [6.0, 6.0, 6.0], .52))):
        for i, (f, d) in enumerate(zip(fps, ds)):
            y = y0 + i * 52
            ta = f"in {t0 - .06:.2f} {t0:.2f}"
            s0 += [T_(20, y + 6, f"{f} FPS", "k-ms", a=ta), L(M(0), y, M(15), y, "k-thin", a=ta)]
            s0 += [L(M(m), y - 6, M(m), y + 6, "k-thin", a=ta) for m in range(0, 16, 3)]
            mv = f"in {t0:.2f} {t0 + .02:.2f}; move {t0:.2f} {t0 + .3:.2f} {-50 * d:g} 0"
            dec = 1 if d % 1 else 0
            s0 += [R(M(d) - 16, y - 11, 32, 22, "k-gold", 6, a=mv, extra=FOCUS if (blk, i) == (1, 2) else ""),
                   f'<text class="k-ms" x="{M(d) + 24:g}" y="{y + 6}" data-a="{mv}"><tspan data-a="count {t0:.2f} {t0 + .3:.2f} 0 {d:g} {dec}">{num(d, dec)}</tspan> м</text>']
    s0 += [T_(M(m), 486, f"{m} м", "k-ms", "middle", a="in .46 .52") for m in range(0, 16, 3)]
    # 1 · Туннельдеу (game-15): 60 FPS, оқ 20 м/с, қабырға 0,15 м
    disc, hit_d = _shots("discrete", 20)
    sub, hit_s = _shots("substeps", 20)
    ccd, hit_c = _shots("ccd", 20)
    assert (hit_d, hit_s, hit_c, len(disc), len(sub), len(ccd)) == (False, True, True, 30, 118, 30)
    assert num(disc[-2], 2) == "9,87" and num(disc[-1], 1) == "10,2"
    Xm = lambda m: 80 + (m - 8.9) * 470
    s1 = [R(Xm(10), 74, Xm(10.15) - Xm(10), 412, "k-gbox", 2, a="in .02 .08"), T_(Xm(10.075), 62, "қабырға 0,15 м", "k-ts", "middle", a="in .04 .1"),
          L(60, 500, 940, 500, "k-thin", a="in .02 .08")]
    for m in (9, 9.5, 10, 10.5):
        s1 += [L(Xm(m), 494, Xm(m), 506, "k-thin", a="in .02 .08"), T_(Xm(m), 530, f"{num(m, 1)} м", "k-ms", "middle", a="in .02 .08")]
    for y, label, tests, pts, hit, t0 in ((150, "Дискретті тексеріс", len(disc), disc[-4:], hit_d, .08), (290, "Кадрға 4 ішкі қадам", len(sub), sub[-4:], hit_s, .3)):
        s1 += [T_(60, y - 44, label, "k-ts", a=f"in {t0 - .04:.2f} {t0:.2f}"), T_(940, y - 44, f"{tests} тексеріс", "k-ms", "end", a=f"in {t0 - .04:.2f} {t0:.2f}")]
        for j, m in enumerate(pts):
            last, tj = j == len(pts) - 1, t0 + j * .045
            s1.append(C(Xm(m), y, 10, ("k-ok" if hit else "k-bad") if last else "k-paper", a=f"in {tj:.3f} {tj + .03:.3f}",
                        extra="" if last else ' style="fill-opacity:.55"'))
        s1.append(T_(Xm(10.2) + 24, y + 8, "тиді" if hit else "өтіп кетті", "k-ts", a=f"in {t0 + .16:.2f} {t0 + .22:.2f}", extra=OK_T if hit else RED_T))
    s1 += [T_(Xm(disc[-2]), 186, "9,87", "k-ms", "middle", a="in .2 .24"), T_(Xm(disc[-1]), 186, "10,2", "k-ms", "middle", a="in .24 .28"),
           T_(60, 386, "CCD: кадр ішінде сыпырылған кесінді", "k-ts", a="in .5 .54"), T_(940, 386, f"{len(ccd)} тексеріс", "k-ms", "end", a="in .5 .54"),
           C(Xm(ccd[-2]), 430, 10, "k-paper", a="in .54 .58", extra=' style="fill-opacity:.55"'),
           C(Xm(ccd[-1]), 430, 10, "k-paper", a="in .54 .58", extra=' style="fill-opacity:.55"'),
           L(Xm(ccd[-2]), 430, Xm(ccd[-1]), 430, "k-ac", a="draw .58 .66", extra=' style="stroke-width:8;stroke-opacity:.75"'),
           C(Xm(10), 430, 15, "k-okl", a="in .66 .7", extra=FOCUS), T_(Xm(10.2) + 24, 438, "тиді", "k-ts", a="in .66 .72", extra=OK_T)]
    # 2 · Жол табу (game-10): зертхананың картасы, іздеу осында қайталанды
    bfs, cb, _ = _search("bfs")
    dij, cd, ed = _search("dijkstra")
    ast, ca, ea = _search("astar")
    assert (len(bfs), cb, len(dij), cd, len(ed), ca, len(ea)) == (19, 30, 21, 20, 139, 20, 92)
    W, cs, gx, gy = len(MAP[0]), 42, 24, 78
    cxy = lambda i: (gx + (i % W) * cs + cs / 2, gy + (i // W) * cs + cs / 2)
    tiles = "".join(f'<rect x="{gx + (i % W) * cs + 1}" y="{gy + (i // W) * cs + 1}" width="{cs - 2}" height="{cs - 2}" rx="4" '
                    f'style="{ {"#": "fill:#4a3d2e", "~": "fill:#2d3a22"}.get(MAP[i // W][i % W], "fill:rgb(232 220 194 / .05)") }"/>'
                    for i in range(W * len(MAP)))
    s2 = [G(tiles, a="in .02 .1")]
    for n, i in enumerate(ed):
        t = .26 + .16 * n / len(ed)
        s2.append(R(gx + (i % W) * cs + 5, gy + (i // W) * cs + 5, cs - 10, cs - 10, "k-fill", 3, a=f"in {t:.3f} {t + .02:.3f}; out .56 .6", extra=' style="fill-opacity:.28"'))
    for n, i in enumerate(ea):
        t = .6 + .12 * n / len(ea)
        s2.append(R(gx + (i % W) * cs + 5, gy + (i // W) * cs + 5, cs - 10, cs - 10, "k-fill", 3, a=f"in {t:.3f} {t + .02:.3f}", extra=' style="fill-opacity:.4"'))
    line = lambda path: "M" + " L".join(f"{cxy(i)[0]:g} {cxy(i)[1]:g}" for i in path)
    s2 += [P(line(bfs), "k-badl", a="draw .1 .24", extra=' style="stroke-width:5"'), P(line(dij), "k-ln", a="draw .44 .54", extra=' style="stroke-width:5"')]
    if ast != dij:
        s2.append(P(line(ast), "k-ac", a="draw .72 .78", extra=' style="stroke-width:4"'))
    dark = ' style="fill:#0b0806;font-weight:700"'
    s2 += [C(*cxy(bfs[0]), 15, "k-ok", a="in .04 .1"), T_(cxy(bfs[0])[0], cxy(bfs[0])[1] + 6, "S", "k-ms", "middle", a="in .04 .1", extra=dark),
           C(*cxy(bfs[-1]), 15, "k-gold", a="in .04 .1"), T_(cxy(bfs[-1])[0], cxy(bfs[-1])[1] + 6, "G", "k-ms", "middle", a="in .04 .1", extra=dark),
           T_(730, 112, "BFS", "k-tb", a="in .12 .18", extra=RED_T), T_(730, 142, f"бағасы {cb}", "k-ts", a="in .2 .26"),
           T_(730, 168, f"{len(bfs)} ұяшықтық жол", "k-ts", a="in .2 .26"),
           T_(730, 236, "Dijkstra", "k-tb", a="in .28 .34"), T_(730, 266, f"бағасы {cd}", "k-ts", a="in .5 .56"),
           f'<text class="k-ts" x="730" y="292" data-a="in .28 .32"><tspan data-a="count .26 .42 0 {len(ed)}">{len(ed)}</tspan> ұяшық ашты</text>',
           T_(730, 360, "A*", "k-ta", a="in .58 .64"), T_(730, 390, f"бағасы {ca}", "k-ts", a="in .72 .76"),
           f'<text class="k-ts" x="730" y="416" data-a="in .58 .62"{FOCUS}><tspan data-a="count .6 .72 0 {len(ea)}">{len(ea)}</tspan> ұяшық ашты</text>',
           R(730, 464, 24, 24, "k-dim", 4, a="in .06 .12", extra=' style="fill:#2d3a22"'), T_(764, 483, "батпақ: қадамы 5", "k-ts", a="in .06 .12"),
           R(730, 500, 24, 24, "k-dim", 4, a="in .06 .12", extra=' style="fill:#4a3d2e"'), T_(764, 519, "қабырға: өтпейді", "k-ts", a="in .06 .12")]
    return dict(
        id="gamedev", drone=[61.7, 92.5, 123.5],
        desc="AO17 Ойын әзірлеу академиясының фильмі: ойын циклі мен delta time, қабырғадан өтіп кететін оқ пен CCD, батпақты картадағы BFS, Dijkstra мен A* және академияның маршруты.",
        scenes=[
            dict(title="Ойын циклі", src=src("game-3-loop", "3 секунд, 30, 60 және 144 FPS"), lay="r", cam="1 1.06 -8 8 0 0", art="".join(s0),
                 kicker="Ойын әзірлеу академиясы", h="Кадрды емес, секундты сана",
                 lead="Ойын циклі секундына 30, 60 не 144 рет айналады. Әр кадрда тұрақты 0,033 м жүрсе, 3 секундта бір кейіпкер 3 м, екіншісі 14,4 м өтеді. x += speed * dt болса, кадр жиілігі қандай болса да - 6 м."),
            dict(title="Туннельдеу", src=src("game-15-tunneling", "60 FPS, оқ 20 м/с; есеп осында қайталанды"), lay="l", cam="1.02 1.06 8 -8 0 0", art="".join(s1),
                 kicker="Физика", h="Оқ қабырғадан өтіп кетті",
                 lead="60 FPS-те 20 м/с оқ бір кадрда 0,33 м ұшады, ал қабырға 0,15 м. Бір кадрда оқ 9,87 м-де, келесісінде 10,2 м-де: соқтығыс ешбір кадрда көрінбейді. CCD нүктені емес, кадр ішінде сыпырылған кесіндіні тексереді."),
            dict(title="Жол табу", src=src("game-10-pathfinding", "зертхананың картасы, іздеу осында қайталанды"), lay="r", cam="1 1.06 -6 6 0 0", art="".join(s2),
                 kicker="Жау логикасы", h="Ұзын жол арзан болуы мүмкін",
                 lead="Батпақтың әр қадамы 5 тұрады. BFS қадамды санайды да, батпақты кесіп өтеді: бағасы 30. Dijkstra айналып өтеді: бағасы 20, бірақ 139 ұяшық ашады. A* эвристикамен сол бағаны 92 ұяшықпен табады."),
            tech_route("gamedev", "Өз ойының", "Прототиптен деңгейге",
                       "{lessons} 3D сабақ, {quiz} тест сұрағы, шамамен {hours} сағат. Жоба: ойын циклі, физика мен соқтығысу, жаудың миы және ойнатып сыналған деңгей."),
        ],
        fin=tech_fin("gamedev"),
    )


# ======================================================================== Инженерия: «Датчиктен моторға»
def engineering():
    # 0 · Датчик пен АЦП (iot-1): LM35 10 мВ/°C, V_ref = 3,3 В
    LSB8, LSB12 = 3300 / 256, 3300 / 4096
    v = 234.7
    c8, c12 = int(v // LSB8), int(v // LSB12)
    assert (c8, c12) == (18, 291) and num(c8 * LSB8 / 10, 1) == "23,2" and num(c12 * LSB12 / 10, 3) == "23,445"
    assert round(23.47 - c12 * LSB12 / 10, 3) == .025 and [num(3300 / 2 ** n / 10, 2) for n in (8, 10, 11, 12)] == ["1,29", "0,32", "0,16", "0,08"]
    V0, V1, kk = 200, 270, 4.8
    Xv, Yv = (lambda mv: 100 + (mv - V0) * kk), (lambda mv: 480 - (mv - V0) * kk)

    def stairs(lsb):
        n = int(V0 // lsb) + 1
        pts = [(n * lsb, n * lsb)]
        while (n + 1) * lsb < V1:
            pts += [((n + 1) * lsb, n * lsb), ((n + 1) * lsb, (n + 1) * lsb)]
            n += 1
        pts.append((V1, n * lsb))
        return "M" + " L".join(f"{Xv(x):.1f} {Yv(y):.1f}" for x, y in pts)
    s0 = [G(R(20, 28, 170, 56, "k-box", 10) + T_(105, 66, "23,47 °C", "k-tb", "middle"), a="in .02 .08"),
          arrow(196, 56, 324, 56, "k-ln", a="draw .06 .12", head=9), T_(260, 110, "LM35: 10 мВ/°C", "k-ms", "middle", a="in .08 .14"),
          G(R(330, 28, 180, 56, "k-box", 10) + T_(420, 66, "234,7 мВ", "k-tb", "middle"), a="in .1 .16"),
          arrow(516, 56, 644, 56, "k-ln", a="draw .14 .2", head=9), T_(580, 110, "АЦП: 0…3,3 В", "k-ms", "middle", a="in .16 .22"),
          G(R(650, 28, 180, 56, "k-box lit", 10) + T_(740, 66, "код", "k-tb", "middle"), a="in .18 .24"),
          L(100, 480, 446, 480, "k-thin", a="in .14 .2"), L(100, 480, 100, 140, "k-thin", a="in .14 .2"),
          L(Xv(V0), Yv(V0), Xv(V1), Yv(V1), "k-dash", a="in .16 .22"),
          T_(446, 536, "кіріс, мВ", "k-ms", "end", a="in .16 .22"), T_(110, 162, "оқылған, мВ", "k-ms", a="in .16 .22")]
    for mv in (200, 260):
        s0 += [T_(Xv(mv), 504, str(mv), "k-ms", "middle", a="in .16 .22"), T_(90, Yv(mv) + 6, str(mv), "k-ms", "end", a="in .16 .22")]
    s0 += [P(stairs(LSB8), "k-ac", a="draw .22 .42", extra=' style="stroke-width:3"'),
           L(Xv(v), 480, Xv(v), Yv(v) - 26, "k-dash", a="in .4 .44"), T_(Xv(v), 504, "234,7", "k-ms", "middle", a="in .4 .44", extra=' style="fill:var(--gold-hi)"'),
           C(Xv(v), Yv(c8 * LSB8), 7, "k-fill", a="in .44 .48"),
           P(stairs(LSB12), "k-ln", a="draw .52 .66", extra=' style="stroke-width:2"'),
           C(Xv(v), Yv(c12 * LSB12), 6, "k-gold", a="in .66 .7"),
           T_(520, 196, "8 бит", "k-tb", a="in .44 .5"), T_(640, 196, "қадамы 1,29 °C", "k-ts", a="in .44 .5"),
           T_(520, 236, f"код {c8} → {num(c8 * LSB8 / 10, 1)} °C", "k-m", a="in .46 .52"),
           T_(520, 326, "12 бит", "k-ta", a="in .66 .72"), T_(640, 326, "қадамы 0,08 °C", "k-ts", a="in .66 .72"),
           T_(520, 366, f"код {c12} → {num(c12 * LSB12 / 10, 3)} °C", "k-m", a="in .68 .74", extra=FOCUS),
           TL(520, 440, ["0,1 °C дәлдікке", "кемінде 12 бит керек"], "k-ti", 30, a="in .74 .82")]
    # 1 · PID (iot-5): лифт 1 метрге; P мен PID осында қайта есептелді
    p10, pid = _lift(10, 0, 0), _lift(10, 3, 3)
    pk = max(p10)
    settle = next(k for k in range(len(pid) - 1, -1, -1) if abs(pid[k] - 1) > .02) + 1
    assert round((pk - 1) * 100) == 42 and round(1 - p10[-1], 1) == .2 and round((max(pid) - 1) * 100) == 3 and abs(pid[-1] - 1) < .005
    assert round(settle * .05, 2) == 5.25 and round(_lift(5, 0, 0)[-1], 1) == .6
    Tx, Yx = (lambda t: 110 + t * 54), (lambda x: 480 - x * 240)
    curve = lambda xs: "M110 480 " + " ".join(f"L{Tx((i + 1) * .05):.1f} {Yx(x):.1f}" for i, x in enumerate(xs[:300]))
    tpk = (p10.index(pk) + 1) * .05
    s1 = [L(110, 480, 930, 480, "k-thin", a="in .02 .08"), L(110, 480, 110, 104, "k-thin", a="in .02 .08"),
          L(110, Yx(1), 930, Yx(1), "k-dash", a="in .04 .1"), T_(930, Yx(1) - 12, "мақсат: 1 м", "k-ts", "end", a="in .04 .1")]
    s1 += [T_(Tx(t), 504, f"{t} с" if t == 15 else str(t), "k-ms", "middle", a="in .02 .08") for t in (0, 5, 10, 15)]
    s1 += [T_(98, Yx(x) + 6, num(x, 1) if x else "0", "k-ms", "end", a="in .02 .08") for x in (0, .5, 1, 1.5)]
    s1 += [P(curve(p10), "k-badl", a="draw .08 .42"), P(curve(pid), "k-okl", a="draw .48 .76", extra=' style="stroke-width:4"'),
           C(Tx(tpk), Yx(pk), 7, "k-bad", a="in .2 .24"), T_(Tx(tpk) + 14, Yx(pk) - 4, "42% асып кетеді", "k-ts", a="in .22 .28", extra=RED_T),
           T_(926, Yx(p10[299]) + 34, "0,2 м жетпейді", "k-ts", "end", a="in .4 .46", extra=RED_T),
           L(Tx(settle * .05), 480, Tx(settle * .05), Yx(1), "k-dash", a="in .74 .8"),
           T_(Tx(settle * .05) + 10, 466, "5,25 с: орнықты, қате 0", "k-ts", a="in .76 .82", extra=OK_T + FOCUS),
           L(560, 150, 600, 150, "k-badl", a="in .1 .16"), T_(612, 158, "P: Kp = 10", "k-ts", a="in .1 .16"),
           L(560, 190, 600, 190, "k-okl", a="in .5 .56"), T_(612, 198, "PID: Kp = 10, Ki = 3, Kd = 3", "k-ts", a="in .5 .56")]
    # 2 · Watchdog (iot-15): 120 секундтық симуляция
    none, _ = _watchdog("none")
    loop, resets = _watchdog("loop")
    assert none.count("ok") == 40 and loop.count("ok") == 114 and resets == 2 and loop[40:44] == ["hung", "hung", "boot", "ok"]
    col = {"ok": "fill:var(--gold-hi)", "hung": "fill:#f08a7e;fill-opacity:.55", "boot": "fill:var(--ac)"}

    def strip(tl, y, t0):
        return [G("".join(f'<rect x="{30 + s * 7.8:.1f}" y="{y}" width="6" height="36" rx="1.5" style="{col[tl[s]]}"/>' for s in range(c * 10, c * 10 + 10)),
                  a=f"in {t0 + c * .015:.3f} {t0 + c * .015 + .03:.3f}") for c in range(12)]
    s2 = [T_(30, 70, "Watchdog жоқ", "k-ts", a="in .02 .06"), T_(958, 70, "40 өлшем, 80 с үнсіз", "k-ts", "end", a="in .2 .26", extra=RED_T),
          *strip(none, 84, .04),
          T_(30, 168, "Watchdog негізгі циклде тамақтандырылады", "k-ts", a="in .28 .32"),
          T_(958, 168, "114 өлшем, 6 с үнсіз", "k-ts", "end", a="in .46 .52", extra=OK_T),
          *strip(loop, 182, .3),
          T_(30 + 40 * 7.8 + 3, 240, "40", "k-ms", "middle", a="in .44 .5"), T_(30 + 90 * 7.8 + 3, 240, "90", "k-ms", "middle", a="in .44 .5"),
          T_(958, 240, "120 с", "k-ms", "end", a="in .44 .5")]
    z0, zw = 36, 11
    s2.append(P(f"M{30 + z0 * 7.8:.1f} 222 L60 300 M{30 + (z0 + zw) * 7.8 - 1.8:.1f} 222 L940 300", "k-thin", a="in .5 .56"))
    names = {"ok": "өлшем", "hung": "қатты", "boot": "жүктелу"}
    for j in range(zw):
        s, x, t0 = z0 + j, 60 + j * 80, .52 + j * .012
        stt = loop[s]
        s2 += [R(x + 3, 306, 74, 70, {"ok": "k-gbox", "hung": "k-box", "boot": "k-box lit"}[stt], 8, a=f"in {t0:.3f} {t0 + .04:.3f}",
                 extra=RED if stt == "hung" else (FOCUS if stt == "boot" else "")),
               T_(x + 40, 347, names[stt], "k-ms", "middle", a=f"in {t0:.3f} {t0 + .04:.3f}"),
               T_(x + 40, 402, str(s), "k-ms", "middle", a=f"in {t0:.3f} {t0 + .04:.3f}")]
    s2 += [P("M383 428 V440 H537 V428", "k-ac", a="draw .66 .72"),
           T_(460, 470, "2 с тамақсыз: watchdog чипті қайта жүктейді", "k-ts", "middle", a="in .7 .76")]
    return dict(
        id="engineering", drone=[43.7, 65.4, 87.3],
        desc="AO17 Инженерия академиясының фильмі: датчиктен АЦП кодына, P мен PID реттегіштің лифті, қатып қалған циклді құтқаратын watchdog және академияның маршруты.",
        scenes=[
            dict(title="АЦП", src=src("iot-1-adc", "LM35, V_ref = 3,3 В; кодтар осында есептелді"), lay="r", cam="1 1.06 -8 8 0 0", art="".join(s0),
                 kicker="Инженерия академиясы", h="Үздіксіз әлемнен санға",
                 lead="LM35 датчигі 23,47 °C-ты 234,7 мВ-қа айналдырады, АЦП оны баспалдақпен санға айналдырады. 8 бит: код 18, яғни 23,2 °C. 12 бит: код 291, қате 0,025 °C. 0,1 °C дәлдікке кемінде 12 бит керек."),
            dict(title="PID", src=src("iot-5-pid", "лифт моделі осында қайта есептелді"), lay="l", cam="1.02 1.06 8 -8 0 0", art="".join(s1),
                 kicker="Реттегіш", h="Қазір, өткен және болашақ",
                 lead="Лифт жүкті дәл 1 метрге көтеруі керек. Тек P реттегіш 42% асып кетеді де, 0,2 м жетпей тоқтайды. I өткен қатені жинап жояды, D тежейді: PID 3%-бен асып, 5,25 секундта орнығады."),
            dict(title="Watchdog", src=src("iot-15-watchdog", "120 секундтық симуляция осында қайталанды"), lay="r", cam="1 1.06 -6 6 0 0", art="".join(s2),
                 kicker="Сенімділік", h="Қатса да, өзі тұрады",
                 lead="Далада тұрған датчикті ешкім қайта қоспайды. Watchdog-ты негізгі циклдің соңында тамақтандырсаң, цикл қатқанда 2 секундтан кейін чип өзі қайта жүктеледі: 120 секундта 80 емес, 6 секунд қана үнсіздік."),
            tech_route("engineering", "Ақылды жылыжай", "Чиптен жылыжайға",
                       "Екі 3D зертхана: компьютер архитектурасы мен робототехника, {lessons} сабақ, {quiz} тест сұрағы. Жоба: датчик, PID, PWM және watchdog бір жылыжайда."),
        ],
        fin=tech_fin("engineering"),
    )


def FILMS():
    return [ai(), software(), security(), data(), cloud(), gamedev(), engineering()]
