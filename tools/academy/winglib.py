# © 2026 AO17 командасы. All Rights Reserved.
"""«Форматтар» кітапханасы (formats.html): барлық академияның барлық форматы бір бетте.

Бет - formats.html ішіндегі <!-- build:wing-library --> блогы (tools/build.py process_page шақырады). Мазмұн көзі - тек дайын материал:
  * tools/academy/wings/** (wingkit.load): фильм, аудио, комикс, жағдаят, ойын, карточка, код зертханасы, үлгі, «қатені тап»;
  * skillacad қозғалтқышындағы 20 академияның сабақтары: интерактив құралдар (сабақтың форматы әлі жазылмаса да құралы бар);
  * tools/film_kit.py: академиялардың қысқа фильмдері; қалған академиялардың материалы - сілтеме болып (others()), саны беттерден саналады.
Авторлар сабақ қосса, кітапхана келесі құрастыруда өзі өседі. Жоқ нәрсе көрсетілмейді: дауысы жоқ сабақ «Тыңдауға», жасалмаған ойын «Ойынға» шықпайды.

Екі қабат, бір үлгі. TPL[формат] - бір элементтің HTML үлгісі, {өріс} орындары бар, ⟦аты⟧ - белгіше. Алғашқы FIRST элемент бетке осы үлгімен жазылады
(JavaScript-сіз де оқылады), қалғаны assets/data/wings/<бет>.js файлына үлгінің өзімен бірге түседі: assets/js/ao-wings-lib.js сол үлгіні толтырады.
Дерек файлы формат бойынша бөлек және қажет болғанда ғана жүктеледі; үлкені бөліктерге бөлінеді (PART элементтен).
Комикстің мұқабасы - бірінші кадрдың суреті (assets/img/wings/covers/*.svg), сөзі HTML-де тұрады.
"""
import html
import json
import math
import re
import sys
from pathlib import Path

import academies as AC
import comic as CM
import figs as FG
import registry as RG
import wingkit as WK

ROOT = AC.ROOT
E = FG.E
DATA = ROOT / "assets/data/wings"
COVERS = ROOT / "assets/img/wings/covers"
GAMES_JS = ROOT / "assets/js/ao-wings-games.js"
CSS, JS = "assets/css/ao-wings-lib.css", "assets/js/ao-wings-lib.js"
NOTE = "/* © 2026 AO17 командасы. All Rights Reserved. tools/academy/winglib.py жасаған файл: қолмен түзетпеңіз. */\n"

# код, мекенжайы (#...), атауы, белгішесі, тақырыбы, кіріспесі
FORMATS = [
    ("f", "koru", "Көру", "video", "Сабақ-фильмдер", "Қызжібек, Төлеген және Бота бір ойды қысқа фильммен ашады. Ортасында фильм тоқтап, болжамыңды сұрайды."),
    ("a", "tyndau", "Тыңдау", "headphones", "Аудио", "Жолда, далада тыңда, көзің де демалады. «Сұрақ-жауапта» әр сұрақтан кейін үнсіздік бар: жауабын өзің айтып үлгер."),
    ("c", "komiks", "Комикс", "messages-square", "Комикстер", "Бір жиі қате және оны түзететін ереже. Бірінші кадры осында, жалғасы сабақта."),
    ("s", "jagdaiat", "Жағдаят", "signpost", "Жағдаяттар", "Рөлге кіріп, шешім қабылдайсың. Әр таңдауыңның салдарын бірден көресің."),
    ("g", "oiyn", "Ойын", "dice-5", "Ойындар", "Ойынды да, сабақты да өзің таңдайсың: сұрақтары сол сабақтан шығады."),
    ("k", "kartochka", "Карточка", "layers", "Карточкалар", "Алдымен есіңе түсір, сосын аудар. Білгенің 1, 3, 7, 14, 30 күннен кейін қайта шығады."),
    ("t", "qural", "Құрал", "wrench", "Құралдар мен код зертханалары", "Дерегіңді өзің енгізесің, есебін құрал шығарады. Python мен SQL белгісі бар сабақта кодты браузерде іске қосасың."),
    ("r", "oqu", "Оқу", "book-open", "Үлгілер мен «қатені тап»", "Жақсы жұмыстың неге жақсы екенін үзіндісімен талда. Сосын басқа жұмыстың қатесін өзің тап."),
]
CODES = [f[0] for f in FORMATS]
FIRST = {"f": 9, "a": 8, "c": 6, "s": 6, "g": 8, "k": 9, "t": 8, "r": 6}     # бетке бірден жазылатын элемент саны
PART = {"f": 60, "a": 100, "c": 60, "s": 30, "g": 200, "k": 100, "t": 70, "r": 60}   # бір дерек файлындағы элемент саны

# Ойындар (assets/js/ao-wings-games.js): (ойынның коды, атауы, белгішесі, нені жаттықтырады). Таңдалса, сабақ сол ойыннан ашылады: ?oyin=<код>#wp-g. Аты ойынның кодында жоқ болса, көрсетілмейді.
GAMES = [
    ("asyq", "Асық ату", "target", "Анықтаманы оқып, төрт асықтың ішінен дұрыс ұғымды атып түсіресің."),
    ("baige", "Бәйге", "flag", "Тұжырым рас па, жалған ба? Әр дұрыс жауап атыңды алға жылжытады, жарысың - өз нәтижең."),
    ("keruen", "Керуен", "route", "Қадамдарды ретімен түйеге артасың: рет бұзылса, керуен жүрмейді."),
    ("bestas", "Бес тас", "puzzle", "Ұғым мен анықтаманың бес жұбын табасың."),
    ("qoi", "Қой қоралау", "tags", "Әр мысалды өз тобының қорасына қамайсың."),
    ("arqan", "Арқан тарту", "users", "Бір құрылғыда екі топ кезекпен жауап береді: сынып тақтасына ыңғайлы."),
]


# ---------------------------------------------------------------- академиялар мен сабақтар
def _need(name):
    """Тек лазым болғанда импорттаймыз: film_kit tools/ ішінде тұр."""
    p = str(ROOT / "tools")
    if p not in sys.path:
        sys.path.insert(0, p)
    return __import__(name)


def short(kk):
    """Тізімдегі ықшам атау: «Мансап академиясы» -> «Мансап», «8D университеті: ақпараттық жүйелер (IS)» -> «Ақпараттық жүйелер (IS)»."""
    if ":" in kk:
        a, b = (x.strip() for x in kk.split(":", 1))
        kk = b[:1].upper() + b[1:] if a.startswith("8D") else a
    return re.sub(r"^AO17 ", "", re.sub(r"\s+академиясы$", "", kk))


class Lib:
    """Бір құрастыруда бір рет жиналатын дерек."""

    def __init__(self):
        self.ents = RG.directed()
        S = {s.ID: s for s in [*AC.skill_academies(), *AC.pro_academies(), *AC.future_academies(), *AC.market_academies(), *AC.d8_academies()]}
        self.S = S
        self.ac = {e["id"]: (short(S[e["id"]].KK if e["id"] in S else e["kk"]), e["g"], e["a"], e["a2"]) for e in self.ents}
        # академиялардың кезегі: көрші элементтер әр бағыттан болсын
        dirs = [[e["id"] for e in self.ents if e["g"] == g and e["id"] in S] for g, _, _ in RG.DIRECTIONS]
        self.order = [d[i] for i in range(max(map(len, dirs))) for d in dirs if i < len(d)]
        self.w = {a: self._load(a) for a in self.order}
        self.lessons = self._mix({a: S[a].CC.LESSONS for a in self.order})                              # барлық сабақ
        self.ready = [(a, L, self.w[a][L["id"]]) for a, L in self._mix({a: [L for L in S[a].CC.LESSONS if L["id"] in self.w[a]] for a in self.order})]
        self.rows = {c: getattr(self, "_" + c)() for c in CODES}

    def _load(self, aid):
        """Сабақтың форматтары. Бітпеген (өрісі түгел емес) сабақ кітапханаға шықпайды; қатесін wingkit тексеруі айтады."""
        try:
            W = WK.load(aid)
        except Exception as ex:  # noqa: BLE001
            print(f"winglib: {aid}: мазмұн толық оқылмады: {type(ex).__name__}: {ex}", file=sys.stderr)
            W = WK._CACHE.get(aid, {})
        return {k: w for k, w in W.items() if all(f in w for f in WK.FIELDS)}

    def _mix(self, by):
        """Әр академиядан бір-бірлеп: 1-сабақтар, сосын 2-сабақтар..."""
        n = max(map(len, by.values()), default=0)
        return [(a, by[a][i]) for i in range(n) for a in self.order if i < len(by[a])]

    # -------- форматтардың жолдары: {aid, lid, d (секунд не 0), k (түрі), өрістер...}
    def _f(self):
        out = []
        for a, L, w in self.ready:
            f = w["film"]
            au = WK.audio_of(a, L["id"], w)["f"]
            d = au["d"] if au else film_seconds(f)
            out.append(dict(aid=a, lid=L["id"], d=round(d), k="l", u=f'academy/{a}/{L["id"]}.html#wp-f', t=E(f["t"]), m=E(L["kk"]), p=poster(f)))
        FK = _need("film_kit")
        for e in self.ents:
            if e["id"] in FK.BY_ID and (ROOT / f"film/{e['id']}/index.html").exists():
                _, _, t, lang = FK.BY_ID[e["id"]]
                still = f"assets/img/posters/films/{e['id']}.jpg"
                img = f'<img class="wlb-pic" src="{still}" alt="" width="640" height="360" loading="lazy" decoding="async">' if (ROOT / still).exists() else ""
                out.append(dict(aid=e["id"], lid="", d=FK.seconds(), k="t", u=f'film/{e["id"]}/', t=f'<span lang="en">{E(t)}</span>' if lang == "en" else E(t), m="Академияның қысқа фильмі", p=img))
        for r in out:
            r["dt"] = WK._mmss(r["d"])
        return out

    def _a(self):
        out = []
        for a, L, w in self.ready:
            au = WK.audio_of(a, L["id"], w)
            b = "".join(f'<a class="wlb-pl" href="academy/{a}/{L["id"]}.html#wp-a" data-k="{k}" data-src="{au[k]["src"]}" data-d="{au[k]["d"]}">⟦play⟧<span>{n}</span><b>{WK._mmss(au[k]["d"])}</b></a>'
                        for k, n in (("f", "Әңгіме"), ("q", "Сұрақ-жауап")) if au[k])
            if b:
                out.append(dict(aid=a, lid=L["id"], d=round(sum(au[k]["d"] for k in "fq" if au[k])), k="", u=f'academy/{a}/{L["id"]}.html#wp-a', t=E(w["film"]["t"]), m=E(L["kk"]), b=b))
        return out

    def _c(self):
        out = []
        for a, L, w in self.ready:
            c = w["comic"]
            pn = c["panels"][0]
            who, tx = pn["say"][0]
            kind = {"~": " is-th", "!": " is-sh", "#": " is-nt"}.get(who[-1], "")
            who = who.rstrip("~!#")
            out.append(dict(aid=a, lid=L["id"], d=read_seconds([x[1] for p in c["panels"] for x in p["say"]] + [p.get("cap") or "" for p in c["panels"]]) + 5 * len(c["panels"]), k="",
                            u=f'academy/{a}/{L["id"]}.html#wp-c', t=E(c["t"]), m=E(L["kk"]), n=len(c["panels"]), who=CM.WHO[who], x=T(tx),
                            s=CM._speak_side(pn.get("cast", ()), who) + kind))
        return out

    def _s(self):
        out = []
        for a, L, w in self.ready:
            c = w["case"]
            st = c["steps"][0]
            best = [x for y in WK.case_steps(c) for x in [y["q"], *(o[0] for o in y["o"]), y["o"][0][2]]]
            out.append(dict(aid=a, lid=L["id"], d=read_seconds([c["role"], *best, c["end"][0][2]]), k="", u=f'academy/{a}/{L["id"]}.html#wp-s', t=E(c["t"]), m=E(L["kk"]),
                            r=T(c["role"]), q=T(st["q"]), n=WK.case_way(c), o="".join(f"<li>{T(o[0])}</li>" for o in st["o"])))
        return out

    def _g(self):
        return [dict(aid=a, lid=L["id"], d=0, k="", u=f'academy/{a}/{L["id"]}.html#wp-g', t=E(L["kk"]), n=len(w["facts"]) + len(w["terms"]) + len(w["sort"]["items"]) + len(w["order"]["s"])) for a, L, w in self.ready]

    def _k(self):
        return [dict(aid=a, lid=L["id"], d=0, k="", u=f'academy/{a}/{L["id"]}.html#wp-k', t=E(L["kk"]), n=len(w["terms"]), x=", ".join(E(WK.shown(t[0])) for t in w["terms"][:4])) for a, L, w in self.ready]

    def _t(self):
        out = []
        for a, L in self.lessons:
            w = self.w[a].get(L["id"])
            lb = w.get("lab") if w else None
            u = f'academy/{a}/{L["id"]}.html'
            lab = ""
            if lb:
                nm, ic = ("SQL", "database") if lb["lang"] == "sql" else ("Python", "terminal")
                lab = f'<a class="wlb-code" href="{u}#lab">⟦{ic}⟧<b>{nm}</b><span>{E(lb["t"])}</span></a>'
            out.append(dict(aid=a, lid=L["id"], d=0, k=lb["lang"] if lb else "", u=u + "#tool", t=E(plain(L["tool_title"])), m=E(L["kk"]), x=T(sentence(plain(L["tool_intro"]), 165)), l=lab))
        return out

    def _r(self):
        out = []
        for a, L, w in self.ready:
            m, g = w["model"], w["bug"]
            u = f'academy/{a}/{L["id"]}.html'
            f, y = m["parts"][0]
            code = m.get("lang") == "code"
            out.append(dict(aid=a, lid=L["id"], d=read_seconds([m.get("lead", "")] + [z for p in m["parts"] for z in p]), k="m", u=u + "#model", t=E(cap(m["t"])), m=E(L["kk"]), i="⟦file-check⟧", kt="Талданған үлгі",
                            x=f'<span class="wlb-q{" is-code" if code else ""}"{" lang=en" if m.get("lang") == "en" else ""}>{(E if code else T)(clip(f, 150))}</span><span class="wlb-why">{T(y)}</span>', n=f'{len(m["parts"])} үзінді'))
            ls = [x for x in WK.bug_lines(L, w) if x.strip()]
            own = "lines" in g
            cd = g.get("code") or not own
            out.append(dict(aid=a, lid=L["id"], d=read_seconds(ls), k="b", u=u + ("#bug" if own else "#debug"), t=E(cap(g["t"]) if own else L["kk"]), m=E(L["kk"]) if own else "", i="⟦bug⟧", kt="Қатені тап" if own else "Кодтың қатесін тап",
                            x="".join(f'<span class="wlb-ln{" is-code" if cd else ""}">{(E if cd else T)(clip(x, 90))}</span>' for x in ls[:3]), n=f'{len(g["bad"])} қате, {len(ls)} жол'))
        return out


_LIB = None


def lib():
    global _LIB
    if _LIB is None:
        _LIB = Lib()
    return _LIB


# ---------------------------------------------------------------- мәтін көмекшілері
def plain(h):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", h))).strip()


def T(t):
    """Беттің өз мәтіні: сызықша жолдың басында қалмайды."""
    return E(t).replace(" - ", "\u00a0- ")


def cap(t):
    return t[:1].upper() + t[1:]


def clip(t, n):
    """Ұзын мәтін сөз шекарасында қысқарады."""
    t = t.rstrip()
    return t if len(t) <= n else t[:n].rsplit(" ", 1)[0].rstrip(",;:.- ") + "..."


def sentence(t, n):
    """Бірінші сөйлем; ол тым ұзын болса, сөз шекарасында қысқарады."""
    s = re.split(r"(?<=[.!?])\s+(?=[А-ЯӘҒҚҢӨҰҮҺІA-Z])", t, maxsplit=1)[0]
    return clip(s, n)


def read_seconds(parts):
    """Оқу уақыты: минутына 160 сөз (сайттың ортақ өлшемі, tools/build.py lecture_meta)."""
    return round(sum(len(plain(p).split()) for p in parts) / 160 * 60)


def film_seconds(f):
    """Дауысы жоқ фильмнің ұзақтығы: ao-wings.js Film() есептейтін формуланың өзі."""
    t = .4
    for s in f["sc"]:
        for u in s["say"]:
            t += max(1.8, len(WK.shown(u[1])) / 13.5) + .45
        t += .5
    return t


# ---------------------------------------------------------------- фильмнің постері: көрініс, екі кейіпкер және фильмнің өз сызбасының бейнесі
def _ic(name, x, y, s, cls="w"):
    return f'<g class="{cls}" transform="translate({x - s / 2:g} {y - s / 2:g}) scale({s / 24:.3g})">⟦{name}⟧</g>'


def _row(items, y=60, s=0, gap=0):
    """Бірнеше белгіше бір қатарда; белгішесі жоғы - нүкте."""
    n = len(items)
    st = gap or min(72, 232 / n)
    s = s or min(48, st * .74)
    x0 = 120 - st * (n - 1) / 2
    return "".join(_ic(FG._pair(it)[1], x0 + i * st, y, s) if FG._pair(it)[1] else f'<circle class="a f" cx="{x0 + i * st:g}" cy="{y}" r="7"/>' for i, it in enumerate(items)), x0, st


def art(spec):
    """Сызбаның жазуысыз, ірі бейнесі (viewBox 0 0 240 120): формасы мен пропорциясы фильмнің өз дерегінен."""
    k, d = spec
    P = lambda p, c="w": f'<path class="{c}" d="{p}"/>'  # noqa: E731
    C = lambda x, y, r, c="w": f'<circle class="{c}" cx="{x:g}" cy="{y:g}" r="{r:g}"/>'  # noqa: E731
    R = lambda x, y, w, h, c="w", rx=4: f'<rect class="{c}" x="{x:g}" y="{y:g}" width="{w:g}" height="{h:g}" rx="{rx}"/>'  # noqa: E731
    pc = lambda v: f"{v:.0f}"  # noqa: E731
    if k == "icon":
        return C(120, 60, 52, "d") + _ic(d["i"], 120, 60, 62)
    if k in ("flow", "tree"):
        its = d["items"] if k == "flow" else d["kids"]
        g, x0, st = _row(its, 60, min(44, 138 / len(its)), min(92, 236 / len(its))) if k == "flow" else _row(its, 86)
        n = len(its)
        if k == "flow":
            sz = min(44, 138 / n)
            return g + "".join(P(f"M{x0 + st * i + sz / 2 + 4:.0f} 60h{st - sz - 8:.0f}m-5-5 5 5-5 5", "a") for i in range(n - 1))
        return C(120, 18, 11, "a f") + g + "".join(P(f"M120 29v14H{x0 + st * i:g}v18", "a") for i in range(n))
    if k == "cards":
        g, _, _ = _row([(c[0], c[2] if len(c) > 2 else None) for c in d["items"]])
        return g
    if k == "cycle":
        n = len(d["items"])
        o = C(120, 60, 42, "a da")
        for i, it in enumerate(d["items"]):
            a = -math.pi / 2 + 2 * math.pi * i / n
            x, y = 120 + 42 * math.cos(a), 60 + 42 * math.sin(a)
            ic = FG._pair(it)[1]
            o += C(x, y, 17, "d") + (_ic(ic, x, y, 22) if ic else C(x, y, 5, "a f"))
        return o
    if k in ("versus", "scale"):
        a, b = d["a"], d["b"]
        ia, ib = (a.get("i"), b.get("i")) if k == "versus" else (FG._pair(a)[1], FG._pair(b)[1])
        w = d.get("win") if k == "versus" else d.get("heavy")
        if k == "scale":
            dy = {"a": 12, "b": -12}.get(w, 0)
            return P(f"M60 {26 + dy / 2:g}L180 {26 - dy / 2:g}M120 26v74M96 104h48", "a") + (_ic(ia, 60, 62 + dy, 40) if ia else C(60, 62 + dy, 16)) + (_ic(ib, 180, 62 - dy, 40) if ib else C(180, 62 - dy, 16))
        s = lambda ic, x, on: (C(x, 60, 36, "d on" if on else "d") + (_ic(ic, x, 60, 38) if ic else C(x, 60, 12, "a f")))  # noqa: E731
        return s(ia, 68, w == "a") + s(ib, 172, w == "b") + P("M120 30v60", "a da")
    if k in ("bars", "funnel"):
        its = d["items"]
        mx = max(v for _, v in its) or 1
        h = 92 / len(its)
        return "".join((R(40, 14 + h * i, max(5, 160 * v / mx), h * .62, "f " + ("a" if d.get("hi") == i else "g")) if k == "bars"
                        else R(120 - max(3, 80 * v / mx), 14 + h * i, max(6, 160 * v / mx), h * .7, "f " + ("a" if i == len(its) - 1 else "g"))) for i, (_, v) in enumerate(its))
    if k == "ring":
        tot, off, c = sum(v for _, v in d["items"]), 0, 2 * math.pi * 40
        o = ""
        for i, (_, v) in enumerate(d["items"]):
            f = v / tot * c
            o += f'<circle class="sg s{i}" cx="120" cy="60" r="40" stroke-dasharray="{max(f - 3, 1):.0f} {c:.0f}" stroke-dashoffset="{-off:.0f}"/>'
            off += f
        return o
    if k == "stack":
        n = len(d["items"])
        h = 96 / n
        return "".join(R(120 - 80 * (1 - i / n * .62 if d.get("pyr") else 1), 108 - h * (i + 1), 160 * (1 - i / n * .62 if d.get("pyr") else 1), h - 6, "a f" if i == 0 else "g f") for i in range(n))
    if k == "chart":
        ys = [v for ln in d["lines"] for v in ln["y"]]
        lo, hi = min(0, min(ys)), max(ys) or 1
        o = P("M34 12v96h174", "g")
        for j, ln in enumerate(d["lines"][:3]):
            st = max(1, len(ln["y"]) // 14)
            y = ln["y"][::st] + ([ln["y"][-1]] if (len(ln["y"]) - 1) % st else [])
            pts = " ".join(f"{42 + 158 * i / (len(y) - 1):.0f} {102 - 84 * (v - lo) / ((hi - lo) or 1):.0f}" for i, v in enumerate(y))
            o += P("M" + pts.replace(" ", "L", 0), ("a" if j == 0 else "w") + " th")
        return o
    if k == "grid":
        return "".join(R(66 + 56 * (i % 2), 10 + 51 * (i // 2), 50, 45, "a f" if d.get("hi") == i else "g") for i in range(4))
    if k == "steps":
        n = len(d["items"])
        st = 176 / (n - 1)
        return P("M32 60h176", "g") + "".join(C(32 + st * i, 60, 11 if i < n - 1 else 15, "a f") for i in range(n))
    if k == "net":
        n = len(d["nodes"])
        p = [(120 + 84 * math.cos(-math.pi / 2 + 2 * math.pi * i / n), 60 + 44 * math.sin(-math.pi / 2 + 2 * math.pi * i / n)) for i in range(n)]
        hi = set(d.get("hi", ()))
        return "".join(P(f"M{p[a][0]:.0f} {p[a][1]:.0f}L{p[b][0]:.0f} {p[b][1]:.0f}", "a" if a in hi and b in hi else "g") for a, b in d["edges"]) + "".join(C(x, y, 11, ("a" if i in hi else "wf") + " f") for i, (x, y) in enumerate(p))
    if k == "check":
        its = d["items"][:4]
        h = 104 / len(its)
        return "".join((P(f"M50 {8 + h * (i + .5):g}l7 7 13-14", "ok") if ok else P(f"M53 {2 + h * (i + .5):g}l13 13m0-13-13 13", "no")) + P(f"M86 {8 + h * (i + .5):g}h{108 - 14 * (i % 3)}", "g th") for i, (_, ok) in enumerate(its))
    if k == "formula":
        t = d["f"]
        fs = min(34, 380 / max(len(t), 1))
        return f'<text x="120" y="{60 + fs / 3:.0f}" text-anchor="middle" font-size="{fs:.0f}" class="tx">{E(t)}</text>' if fs >= 15 else _ic("sigma", 120, 60, 74)
    if k == "code":
        ls = [x for x in d["lines"] if x.strip()][:6]
        hi = set(d.get("hi", ()))
        h = 84 / max(len(ls), 4)
        return R(30, 8, 180, 104, "d", 8) + "".join(P(f"M{44 + 3 * (len(x) - len(x.lstrip()))} {22 + h * (i + .3):.0f}h{min(140, max(12, 4 * len(x.strip()))):.0f}", ("a" if i in hi else "g") + " th") for i, x in enumerate(ls))
    if k == "quote":
        return C(120, 60, 52, "d") + _ic("quote", 120, 60, 54)
    if k == "range":
        z = d.get("zone")
        return R(30, 54, 180, 14, "g f", 7) + (R(30 + 180 * z[0], 48, 180 * (z[1] - z[0]), 26, "a", 6) if z else "") + C(30 + 180 * min(max(d["at"], .04), .96), 61, 15, "a f")
    if k == "table":
        n, m = len(d["head"]), len(d["rows"])
        w, h = 168 / n, 88 / (m + 1)
        return "".join(R(36 + w * j, 16 + h * i, w - 5, h - 5, ("a f" if i == 0 else "a" if d.get("hi") == j else "g"), 3) for i in range(m + 1) for j in range(n))
    if k == "candles":
        c = d["c"][-14:]
        lo, hi = min(x[2] for x in c), max(x[1] for x in c)
        Y = lambda v: 10 + 100 * (1 - (v - lo) / ((hi - lo) or 1))  # noqa: E731
        st = 180 / len(c)
        o = ""
        for i, (op, h, l, cl) in enumerate(c):
            x, u = 30 + st * (i + .5), "ok" if cl >= op else "no"
            o += P(f"M{x:.0f} {Y(h):.0f}V{Y(l):.0f}", u) + R(round(x - st * .3), round(Y(max(op, cl))), round(st * .6), max(3, round(abs(Y(op) - Y(cl)))), u + " f", 1)
        return o
    if k == "swatch":
        n = len(d["items"])
        w = min(64, 200 / n)
        x0 = 120 - w * n / 2
        return "".join(f'<rect x="{x0 + w * i + 3:g}" y="28" width="{w - 6:g}" height="64" rx="9" fill="{bg}"/><text x="{x0 + w * (i + .5):g}" y="69" text-anchor="middle" font-size="24" class="sw" fill="{fg}">Аа</text>' for i, (_, fg, bg) in enumerate(d["items"]))
    if k == "ui":
        o = ""
        for j, s in enumerate(("a", "b")):
            x = 62 + 66 * j
            o += R(x, 6, 50, 108, "a" if d.get("win") == s else "g", 9)
            for i, (b, _) in enumerate(d[s]["b"][:5]):
                o += R(x + 8, 16 + 18 * i, 34 if b in ("btn", "btn2", "input", "bar", "img") else 24, 11 if b != "text" else 5, "a f" if b == "btn" else "no f" if b == "err" else "g f", 3)
        return o
    if k == "sym":
        m = "M0 0C4-14-2-30-16-30C-28-30-30-16-20-13C-13-11-10-20-16-21M0 0C10-10 18-24 12-40"
        n = int(d["n"]) if d["k"] != "mirror" else 2
        if d["k"] == "rotate":
            return "".join(f'<path class="a th" d="{m}" transform="translate(120 60) rotate({360 / n * i:.0f}) translate(0-10)"/>' for i in range(n))
        if d["k"] == "mirror":
            return f'<path class="a th" d="{m}" transform="translate(112 104) scale(2.2)"/><path class="a th" d="{m}" transform="translate(128 104) scale(-2.2 2.2)"/>' + P("M120 6v108", "g da")
        n = min(n, 7)
        return "".join(f'<path class="a th" d="{m}" transform="translate({120 + 28 * (i - (n - 1) / 2) + 6:g} 84)"/>' for i in range(n))
    raise ValueError(f"winglib.art: {k} сызбасының бейнесі жоқ")


def poster(f):
    """Фильмнің бірінші сахнасы: фоны, сөйлейтін екі кейіпкері (ao-wings.js Film() ережесі) және бірінші сызбасы."""
    sc = f["sc"]
    s0 = sc[0]
    spec = next((s["f"] for s in sc if s.get("f")), None)
    cast = {u[0].lower() for s in sc for u in s["say"]}
    left = "n" if "n" in cast else "m"
    other = next((u for u in s0["say"] if u[0].lower() != left), None)
    right = other[0].lower() if other else ("m" if left == "n" and "m" in cast else "b")
    mood = lambda w: next(((u[2] if len(u) > 2 else WK._mood(u[1])) for u in s0["say"] if u[0].lower() == w), "calm")  # noqa: E731
    im = lambda w, c: f'<img class="{c}" src="assets/img/wings/{"ml" if w == "m" and "r" in c else w}-{mood(w)}.svg" alt="" loading="lazy" decoding="async">'  # noqa: E731
    return (f'<img class="wlb-bg" src="assets/img/wings/bg-{s0.get("bg") or f.get("bg") or "steppe"}.svg" alt="" loading="lazy" decoding="async">'
            + (f'<svg class="wlb-art" viewBox="0 0 240 120" aria-hidden="true">{art(spec)}</svg>' if spec else "")
            + im(left, "wlb-ac l") + im(right, "wlb-ac r" + (" fl" if right in "bn" else "")))


# ---------------------------------------------------------------- комикстің мұқабасы: бірінші кадр, кішірейтілген (заты ортада толық көрінеді, кейіпкерлер екі шетте)
def cover(aid, lid, w):
    pn, W, uid = w["comic"]["panels"][0], 400, CM.uid_of(f"{aid}{lid}cv")
    cast, prop = pn.get("cast", ()), pn.get("prop")
    xs, sc, box = CM._layout(len(cast), bool(prop), W, pn.get("prop_side"))
    if prop and len(cast) == 2:   # бота ені үлкен: ол тұрған жақтан зат сәл шегінеді
        xs, sc = [54, 350], .72
        lt, rt = (c[0] for c in (cast[::-1] if pn.get("swap") else cast))
        box = (124 if lt == "B" else 116, 276 if rt == "B" else 290)
    if pn.get("swap"):
        xs = xs[::-1]
    s = (f'<svg viewBox="0 0 {W} {CM.H}">' + CM.bg(pn.get("bg", "yurt"), W, uid, busy=bool(prop)) + (CM.PROPS[prop[0]](prop[1], *box, uid, top=0) if prop else "")
         + "".join(CM._cast_art(pn, cast, xs, sc, W, prop)[0]) + "</svg>")
    s = re.sub(r"\d+\.\d{2,}", lambda m: f"{float(m.group(0)):.1f}".rstrip("0").rstrip("."), s)
    # кадрдың дөңгелек жиегі қиылады: жиегін бет өзі салады
    return s.replace(f'<svg viewBox="0 0 {W} {CM.H}"', f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="5 5 {W - 10} {CM.H - 10}"', 1)


# ---------------------------------------------------------------- элемент үлгілері: {өріс}; академияның {an} аты, {a} мен {a2} түсі кестеден
LI = '<li data-a="{aid}" data-l="{lid}" data-d="{d}" data-k="{k}" style="--a:{a};--a2:{a2}">'
MARK = '<i class="wlb-ok" hidden>⟦check⟧<span>өттің</span></i>'
TPL = {
    "f": LI + '<a class="wlb-film" href="{u}"><span class="wlb-ps">{p}<span class="wlb-d">{dt}</span></span><span class="wlb-tx"><b>{t}</b><span class="wlb-m">{m}</span><span class="wlb-an">{an}</span></span>' + MARK + "</a></li>",
    "a": LI + '<div class="wlb-aud"><a class="wlb-tx" href="{u}"><b>{t}</b><span class="wlb-m">{m}</span><span class="wlb-an">{an}</span></a>' + MARK + '<span class="wlb-pls">{b}</span></div></li>',
    "c": LI + '<a class="wlb-com" href="{u}"><span class="wlb-cv"><span class="wlb-bub is-{s}"><span class="wlb-sr">{who}: </span>{x}</span><img src="assets/img/wings/covers/{aid}-{lid}.svg" alt="" width="390" height="220" loading="lazy" decoding="async"></span>'
         '<span class="wlb-tx"><b>{t}</b><span class="wlb-m">{m}</span><span class="wlb-an">{an} <i>{n}\u00a0кадр</i></span></span>' + MARK + "</a></li>",
    "s": LI + '<details class="wlb-case"><summary><b>{t}</b><span class="wlb-an">{an} <i>{n}\u00a0шешім</i></span><span class="wlb-role">{r}</span><span class="wlb-fq">{q}</span>' + MARK + '</summary><div><p class="wlb-k">Бірінші таңдауың</p><ul>{o}</ul>'
         '<p class="wlb-go"><a class="btn" href="{u}">Осы оқиғаны бастау</a> <span class="wlb-m">{m}</span></p></div></details></li>',
    "g": LI + '<a class="wlb-les" href="{u}"><b>{t}</b><span class="wlb-an">{an}</span><span class="wlb-m">{n} тапсырма</span>' + MARK + "</a></li>",
    "k": LI + '<a class="wlb-deck" href="{u}"><span class="wlb-pile" aria-hidden="true"><b>{n}</b></span><span class="wlb-tx"><b>{t}</b><span class="wlb-m">{x}</span><span class="wlb-an">{an}<span class="wlb-sr">, {n}\u00a0карточка</span> <span class="wlb-due" hidden></span></span></span>' + MARK + "</a></li>",
    "t": LI + '<div class="wlb-tool"><a class="wlb-tx" href="{u}"><b>{t}</b><span class="wlb-m">{x}</span><span class="wlb-an">{an} <i>{m}</i></span></a>' + MARK + "{l}</div></li>",
    "r": LI + '<a class="wlb-read is-{k}" href="{u}"><span class="wlb-kt">{i}{kt}</span><b>{t}</b><span class="wlb-m">{m}</span><span class="wlb-x">{x}</span><span class="wlb-an">{an} <i>{n}</i></span>' + MARK + "</a></li>",
}
SVG = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">'


def icons_of(s):
    return sorted(set(re.findall(r"⟦([a-z0-9-]+)⟧", s)))


def fill(tpl, row, ac):
    """Python жағындағы толтыру; браузерде дәл осыны ao-wings-lib.js fill() істейді."""
    A = ac[row["aid"]]
    v = {**row, "an": E(A[0]), "a": A[2], "a2": A[3]}
    s = re.sub(r"\{([a-z0-9]+)\}", lambda m: str(v[m.group(1)]), tpl)
    s = re.sub(r"(<g [^>]*>)⟦([a-z0-9-]+)⟧", lambda m: m.group(1) + FG.ICONS[m.group(2)], s)
    return re.sub(r"⟦([a-z0-9-]+)⟧", lambda m: SVG + FG.ICONS[m.group(1)] + "</svg>", s)


# ---------------------------------------------------------------- дерек файлдары
def dumps(x):
    return json.dumps(x, ensure_ascii=False, separators=(",", ":"))


def data_files(L):
    """{жолы: мәтіні}: <slug>.js - үлгі, индекс (сүзгіге) және 1-бөлік; <slug>-2.js ... - қалған бөліктер."""
    out = {}
    for code, slug, *_ in FORMATS:
        rows = L.rows[code]
        if len(rows) <= FIRST[code]:
            continue   # бәрі бетте тұр: файлдың керегі жоқ
        cols = [c for c in rows[0] if c not in ("aid", "lid", "d", "k")]
        idx = [[r["aid"], r["lid"], r["d"], r["k"]] for r in rows]
        val = [[r[c] for c in cols] for r in rows]
        ic = {n: FG.ICONS[n] for n in icons_of(TPL[code] + dumps(val))}
        n = PART[code]
        parts = [val[i:i + n] for i in range(0, len(val), n)]
        out[f"{slug}.js"] = NOTE + f'(window.AO17Lib = window.AO17Lib || {{}}).{code} = ' + dumps({"cols": cols, "tpl": TPL[code], "ic": ic, "idx": idx, "n": n, "parts": [parts[0]] + [0] * (len(parts) - 1)}) + ";\n"
        for i, p in enumerate(parts[1:], 2):
            out[f"{slug}-{i}.js"] = NOTE + f"window.AO17Lib.{code}.parts[{i - 1}] = " + dumps(p) + ";\n"
    return out


def _sync(folder, files, glob):
    """Өзгергенін ғана жазады, артық қалған файлды өшіреді."""
    folder.mkdir(parents=True, exist_ok=True)
    n = 0
    for p in folder.glob(glob):
        if p.name not in files:
            p.unlink()
            n += 1
    for name, text in files.items():
        p = folder / name
        if not p.exists() or p.read_text(encoding="utf-8") != text:
            p.write_text(text, encoding="utf-8")
            n += 1
    return n


def write():
    L = lib()
    return _sync(DATA, data_files(L), "*.js") + _sync(COVERS, {f'{a}-{x["id"]}.svg': cover(a, x["id"], w) + "\n" for a, x, w in L.ready}, "*.svg")


# ---------------------------------------------------------------- «Бүгінгі топтама»
def sets(L, limit=31):
    """Күніне бір топтама: фильм, комикс, ойын - үш түрлі сабақтан. Браузер тізімнен күннің ретімен алады (кездейсоқтық жоқ, сервер жоқ)."""
    R = L.ready
    n = len(R)
    if n < 3:   # үш түрлі сабақ жиналмаса, топтама шықпайды
        return []
    out = []
    for i in range(min(n, limit)):
        j, k = (i * 7 + n // 3) % n, (i * 11 + 2 * n // 3) % n
        while j == i:
            j = (j + 1) % n
        while k in (i, j):
            k = (k + 1) % n
        for _ in range(n):   # мүмкін болса, академиялары да әртүрлі
            if len({R[i][0], R[j][0], R[k][0]}) == 3:
                break
            if R[j][0] == R[i][0]:
                j = (j + 1) % n
            else:
                k = (k + 1) % n
        if len({i, j, k}) < 3:
            j, k = (i + 1) % n, (i + 2) % n
        c = []
        for x, code, get, ext in ((i, "f", lambda w, L_: w["film"]["t"], lambda w, a, L_: WK._mmss(next(r["d"] for r in L.rows["f"] if r["aid"] == a and r["lid"] == L_["id"]))),
                                  (j, "c", lambda w, L_: w["comic"]["t"], lambda w, a, L_: f'{len(w["comic"]["panels"])} кадр'),
                                  (k, "g", lambda w, L_: L_["kk"], lambda w, a, L_: "өзің таңдаған ойын")):
            a, L_, w = R[x]
            c.append([f'academy/{a}/{L_["id"]}.html#wp-{code}', FG.nb(get(w, L_)), f"{L.ac[a][0]}, {ext(w, a, L_)}"])
        out.append(c)
    return out


# ---------------------------------------------------------------- қалған академиялардың материалы: сілтеме, саны беттерден саналады
def _count(pattern, needle):
    return sum(needle in p.read_text(encoding="utf-8") for p in ROOT.glob(pattern) if p.is_file())


def others():
    """{формат: [(бет, атауы, мәтіні)]}. {n} - шын беттерден саналған сан; бет не саны жоқ болса, жол шықпайды."""
    film = 'id="s-film"'
    rows = {
        "f": [("academy/3d/index.html", "3D зертханалар", "{n} сабақта кино-түсіндіру", ("academy/3d/*/*.html", film)),
              ("academy/index.html", "CS Universe", "{n} сабақта тақтадағы фильм", ("academy/[mcs][0-9][0-9]/*.html", film)),
              ("academy/ielts/index.html", "IELTS", "{n} сабақта әдістің фильмі", ("academy/ielts/*.html", film)),
              ("academy/sat/index.html", "Digital SAT", "{n} сабақта әдістің фильмі", ("academy/sat/*.html", film)),
              ("world.html#cinema", "AO17 Cinema", "«Шақыру: Алаш 1917» және академия фильмдері", None)],
        "a": [("en/", "Ағылшын тілі", "{n} сабақта айтылымды браузердің дауысымен тыңдап, қайталайсың", ("en/lectures/*.html", "en-say")),
              ("academy/ielts/listening.html", "IELTS Listening", "тыңдап, қолмен жазып үйренетін диктант", None)],
        "c": [("academy/comics.html", "AO17 CS комиксі", "Төлеген, Қызжібек және Бота: барлық хикая бір бетте", None),
              ("academy/index.html", "CS Universe", "{n} сабақта жиі қате туралы төрт кадр", ("academy/[mcs][0-9][0-9]/*.html", "cx-trap")),
              ("academy/3d/index.html", "3D зертханалар", "{n} сабақтың ішінде комикс бар", ("academy/3d/*/*.html", 'id="s-comic"'))],
        "s": [("detective.html", "SQL детектив", "ұрланған домбыраны сұраныс жазып табасың", None),
              ("academy/bank/index.html", "Build a Bank", "банк жүйесін C++ не Java-да нөлден құрасың", None),
              ("academy/trading/game.html", "Нарық ойыны", "ойын ақшасымен мәміле жасап, тәуекелін көресің", None)],
        "g": [("games.html", "Бағдарламалау ойындары", "Code Runner, Bug Hunter, SQL Escape Room және басқасы", None),
              ("academy/bota.html", "Бота әлемі", "Ботаны Python кодымен жүргізесің", None),
              ("robot.html", "Робот полигоны", "виртуал роботты бағдарламалап, миссия орындайсың", None),
              ("academy/ielts/detective.html", "IELTS детективі", "мәтіннен дәлел іздейсің", None)],
        "k": [("flashcards.html", "IT терминдері", "бағдарламалау курстарының сөздігі, Лейтнер жүйесімен", None),
              ("en/vocab.html", "Ағылшын сөздігі", "деңгей мен тақырып бойынша, аралықпен қайталау", None),
              ("academy/cards.html", "Есте сақтау карточкалары", "3D зертханалардың негізгі ұғымдары", None)],
        "t": [("lab.html", "Зертхана", "код редакторы, визуализация, детектив және 3D модельдер бір бетте", None),
              ("academy/3d/index.html", "3D зертханалар", "{n} сабақ, әрқайсысында қолмен басқаратын модель", ("academy/3d/*/*.html", "l3-head")),
              ("playground.html", "Сынақ алаңы", "Python мен SQL кодын орнатусыз іске қосасың", None),
              ("academy/ielts/index.html", "IELTS құралдары", "сөйлеу таймері, эссе құрылымы, дыбыс зертханасы", None)],
        "r": [("lectures.html", "Лекциялар", "бағдарламалау курстарының толық мәтіні", None),
              ("math/", "Математика", "{n} сабақ, шешімі қадамымен талданған", ("math/lectures/week-*.html", 'class="term-en"')),
              ("academy/index.html", "CS Universe", "анықтама, дәлел және жиі қателер", None),
              ("debug.html", "Код тренажері", "типтік қатесі бар код: C, Python, SQL, HTML, JavaScript", None)],
    }
    out = {}
    for c, rs in rows.items():
        for href, name, text, cnt in rs:
            path = href.split("#")[0]
            if not (ROOT / (path + "index.html" if path.endswith("/") else path)).exists():
                continue
            n = _count(*cnt) if cnt else 0
            if cnt and not n:
                continue
            out.setdefault(c, []).append((href, name, text.replace("{n}", str(n))))
    return out


# ---------------------------------------------------------------- мұғалімге
PLANS = [
    ("Жаңа тақырып", "45 минут", [("c", 5, "Экранға шығарыңыз. Кейіпкердің қатесін сынып соңғы кадрға жетпей табады."),
                                  ("f", 10, "Слайд режимінде сахналап көрсетіңіз. Болжау сұрағында тоқтаңыз, сынып қол көтеріп жауап берсін."),
                                  ("s", 15, "Топпен шешеді: әр топ таңдауын дәлелдейді, салдарын бірге ашасыздар."),
                                  ("g", 10, "Топтық ойын не жеке. Қате жауаптың түсіндірмесін дауыстап оқытыңыз."),
                                  ("q", 5, "Сабақтың тесті шығу сұрақтары болады: кім неден қателескені көрінеді.")]),
    ("Үйде көреді, сыныпта істейді", "үйде 10, сыныпта 40 минут", [("f", 10, "Үйге фильм не аудио бересіз, болжау сұрағына жауабын дәптерге жазып келеді."),
                                                                  ("r", 10, "Талданған үлгінің түсіндірмесін жауып қойып, «неге солай?» деп сұраңыз."),
                                                                  ("t", 20, "Жұппен құралға не код зертханасына өз дерегін енгізеді."),
                                                                  ("q", 10, "Тест, сосын «өз сөзіңмен түсіндір» тапсырмасы.")]),
    ("Қайталау", "20 минут", [("k", 5, "Анықтаманы оқисыз, ұғымын сынып айтады."),
                               ("g", 10, "Өткен аптаның сабағын таңдап, топтық ойын өткізесіз."),
                               ("r", 5, "«Қатені тап»: қате жолды жұппен тауып, дұрысын айтады.")]),
]


def teacher_html():
    nm = {c: (n, ic, slug) for c, slug, n, ic, *_ in FORMATS}
    out = []
    for t, dur, steps in PLANS:
        bar = "".join(f'<i class="is-{c}" style="flex-grow:{m}"></i>' for c, m, _ in steps)
        li = "".join(f'<li>{FG.ico(nm[c][1] if c in nm else "tent", "wlb-ic")}<b>{nm[c][0] if c in nm else "Тест"}</b><span class="wlb-min">{m} мин</span><p>{T(x)}</p></li>' for c, m, x in steps)
        out.append(f'<li><h3>{E(t)}</h3><p class="wlb-dur">{E(dur)}</p><div class="wlb-bar" aria-hidden="true">{bar}</div><ol>{li}</ol></li>')
    tail = '<a href="academy/teach/index.html">Сабақ жоспарының үлгілері</a>' if (ROOT / "academy/teach/index.html").exists() else ""
    return f"""
      <section class="wlb-teach" id="mugalim" aria-labelledby="h-teach">
        <h2 id="h-teach">Мұғалімге: форматтарды қалай үйлестіресіз</h2>
        <p class="wlb-l">Бәрін бірден берудің қажеті жоқ. Сабақтың мақсатына қарай үш-төртеуін таңдаңыз. Уақыты\u00a0- шамамен, өз сыныбыңызға сай өзгертіңіз.</p>
        <ul class="wlb-plans">{"".join(out)}</ul>
        <p class="wlb-l">Форматы дайын сабақтың соңында бір беттік конспект бар: басып шығарып, таратып беруге болады. {tail}</p>
      </section>"""


# ---------------------------------------------------------------- бет
UNIT = {"f": "фильм", "a": "аудио", "c": "комикс", "s": "оқиға", "g": "сабақ", "k": "ұғым", "t": "сабақ", "r": "жұмыс"}   # t: бір құрал бірнеше сабақта болуы мүмкін, сондықтан құралы бар сабақ саналады


def totals(L):
    n = {c: len(L.rows[c]) for c in CODES}
    n["a"] = sum(r["b"].count("data-k=") for r in L.rows["a"])
    n["k"] = sum(r["n"] for r in L.rows["k"])
    return n


def games_ready():
    """Ойынның сипаттамасы ойынның өз кодында аты бар болса ғана шығады."""
    js = GAMES_JS.read_text(encoding="utf-8") if GAMES_JS.exists() else ""
    return [g for g in GAMES if g[1] in js]


def _cuts(rows, est=False):
    """Ұзақтық сүзгісінің шегі: дерекке қарай (медиана, 15 секундқа, бағамдалса минутқа дейін дөңгелектенген). Айырма болмаса, сүзгі шықпайды."""
    ds = sorted(r["d"] for r in rows if r["d"])
    if len(ds) < 4:
        return 0
    m = ds[len(ds) // 2]
    q = 60 if est else 15   # бағамдалған уақыт тек толық минутпен айтылады
    c = max(q, round(m / q) * q)
    return c if 0 < sum(d <= c for d in ds) < len(ds) else 0


def library_html(prefix=""):
    L = lib()
    n, oth, gms = totals(L), others(), games_ready()
    have = [f for f in FORMATS if L.rows[f[0]]]
    tabs = "".join(f'<li><a href="#{slug}" data-tab="{c}">{FG.ico(ic, "wlb-ic")}<b>{nm}</b><small>{FG.num(n[c])} {UNIT[c]}</small></a></li>' for c, slug, nm, ic, *_ in have)
    st = sets(L)
    mix = ""
    if st:
        cards = "".join(f'<li><a href="{E(u)}" data-mx="{i}">{FG.ico(ic, "wlb-ic")}<span><small>{k}</small><b>{E(t)}</b><span class="wlb-m">{E(m)}</span></span></a></li>'
                        for i, ((u, t, m), (k, ic)) in enumerate(zip(st[0], (("Фильм", "video"), ("Комикс", "messages-square"), ("Ойын", "dice-5")))))
        mix = f'<section class="wlb-mix" aria-labelledby="h-mix"><h2 id="h-mix"><span data-mix-h>Шағын топтама</span></h2><p>Шамамен 15 минут: үш сабақ, үш формат.</p><ol>{cards}</ol></section>'
    secs = []
    for c, slug, nm, ic, head, lead in have:
        rows = L.rows[c]
        li = "".join(fill(TPL[c], r, L.ac) for r in rows[:FIRST[c]])
        pre = ""
        if c == "g" and gms:
            pre = '<ul class="wlb-games">' + "".join(f'<li><div class="wlb-gm" data-gm="{g}">{FG.ico(i, "wlb-ic")}<b>{E(t)}</b><span>{T(x)}</span></div></li>' for g, t, i, x in gms) + '</ul><h3 data-gmh>Қай сабақпен ойнайсың?</h3>'
        if c == "a":
            pre = '<p class="wlb-res" data-resume hidden></p>'
        post = f'<p class="wlb-cr">{WK.CREDIT}.</p>' if c == "a" else ""
        more = "".join(f'<li><a href="{prefix}{E(h)}"><b>{E(t)}</b><span>{E(x)}</span>{RG.lock_html("acat-lock") if AC.gated(h) else ""}</a></li>' for h, t, x in oth.get(c, ()))
        more = f'<div class="wlb-oth"><h3>Осы форматта тағы</h3><ul>{more}</ul></div>' if more else ""
        secs.append(f"""
      <section class="wlb-p" id="{slug}" data-f="{c}" aria-labelledby="h-{slug}">
        <h2 id="h-{slug}">{head}</h2><p class="wlb-l">{lead}</p>
        {pre}<div class="wlb-in" data-bar></div>
        <ul class="wlb-list is-{c}" data-list>{li}</ul>
        <p class="wlb-more"><button type="button" class="btn secondary" data-more hidden>Тағы көрсету</button></p>{post}{more}
      </section>""")
    cnt = {}
    for c in CODES:
        for r in L.rows[c]:
            cnt.setdefault(c, {}).setdefault(r["aid"], 0)
            cnt[c][r["aid"]] += 1
    kinds = {"f": [["l", "Сабақ-фильмдер"], ["t", "Академия фильмдері"]], "t": [["py", "Python зертханасы бар"], ["sql", "SQL зертханасы бар"]], "r": [["m", "Талданған үлгілер"], ["b", "Қатені тап"]]}
    d = {"ac": {a: list(v) for a, v in L.ac.items()}, "dir": [[k, v] for k, v, _ in RG.DIRECTIONS],
         "f": {c: {"s": slug, "n": len(L.rows[c]), "u": UNIT[c] if c not in "ak" else "сабақ", "c": cnt.get(c, {}), "cut": _cuts(L.rows[c], c not in "fa"), "est": c not in "fa",
                   "k": [k for k in kinds.get(c, []) if 0 < sum(r["k"] == k[0] for r in L.rows[c]) < len(L.rows[c])],
                   "rv": [a for a in L.order if L.w[a] and (ROOT / f"academy/{a}/review.html").exists()] if c == "k" else []} for c, slug, *_ in have},
         "mix": st, "first": FIRST}
    aca = len({a for a, _, _ in L.ready})
    now = (f"Қазір {aca} академияның {len(L.ready)} сабағы осы форматтарда ашық" + (f", интерактив құрал {len(L.lessons)} сабақта бар." if len(L.lessons) > len(L.ready) else ".")) if L.ready else ""
    foot = f'<p class="wlb-l wlb-nojs">Мұнда әр форматтың алғашқы мысалдары тұр. Барлық сабақ <a href="{prefix}academies.html">академия беттерінде</a>.</p>'
    return f"""<!-- build:wing-library -->
      <header class="wlb-top">
        <div><h1>Форматтар</h1>
          <p class="wlb-lede">Бір сабақты сегіз жолмен өтуге болады. Фильмін көр, комиксін оқы не ойынын ойна: қазір өзіңе ыңғайлысынан баста.</p>
          <p class="wlb-now">{now} Аяқтаған әр форматың киіз үйдің бір қанатын көтереді, тест\u00a0- шаңырағын.</p></div>
        {mix}
      </header>
      <nav class="wlb-tabs" aria-label="Сегіз формат"><ul data-tabs style="--n:{len(have)}">{tabs}</ul></nav>
      <div class="wlb-ps-wrap" data-lib>{"".join(secs)}
      </div>{foot}{teacher_html()}
      <script type="application/json" id="wlb-data">{dumps(d).replace("</", "<" + chr(92) + "/")}</script>
      <!-- /build:wing-library -->"""


def validate():
    """Құрастыруда: дерек пен файлдар сәйкес пе, әр сілтеменің беті бар ма."""
    L = lib()
    errs = []
    for c in CODES:
        for r in L.rows[c]:
            p = r["u"].split("#")[0]
            if not (ROOT / (p + "index.html" if p.endswith("/") else p)).exists():
                errs.append(f"winglib: бет жоқ: {r['u']}")
    return errs


def build(prefix=""):
    """tools/build.py process_page осыны шақырады: дерек файлдарын жазады, беттің блогын қайтарады."""
    errs = validate()
    assert not errs, "\n".join(errs[:20])
    write()
    return library_html(prefix)


if __name__ == "__main__":
    sys.path[:0] = [str(ROOT / "tools"), str(ROOT / "tools" / "academy")]
    e = validate()
    print("\n".join(e) or f"winglib: OK, {', '.join(f'{c} {len(r)}' for c, r in lib().rows.items())}; жаңартылған файл: {write()}")
    sys.exit(1 if e else 0)
