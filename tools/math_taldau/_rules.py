# © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама (LICENSE-PROPRIETARY.md, COPYRIGHT.md).
"""«Есеп талдау»: бір тарауды жасау және ережелермен тексеру (sympy керек). Браузер тексерушісі - _node.js, файл жазу - math_taldau_build.py.

make(path) тараудың .py файлын іске қосып, Report қайтарады: errors - тоқтататын қателер, warns - ескертулер, data - браузер дерегі.
Әр қатенің мекенжайы бар: «kompleks.kobeitu, 7-нұсқа, 3-қадам: ереже».
"""
import collections
import importlib.util
import re
import sys
import traceback
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import sympy as sp  # noqa: E402

import _lint  # noqa: E402
import _read  # noqa: E402
import kit  # noqa: E402
from _tex import T, TexError, num, src  # noqa: E402

TRIES = 400
WIDE, TOO_WIDE = 74, 104                                     # формуланың ені (шартты таңба): ескерту, қате


class Report:
    def __init__(self, slug):
        self.slug, self.errors, self.warns, self.data, self.meta = slug, [], [], None, None
        self.keys, self.tex, self.stats = [], {}, collections.Counter()

    def err(self, where, msg):
        self.errors.append((where, msg))

    def warn(self, where, msg):
        self.warns.append((where, msg))


# ---------------------------------------------------------------- кілт: браузер пішімі, дұрыс және қате үлгілер
def _src(e):
    return e if isinstance(e, str) else src(e)


def _dom(d):
    if d is None:
        return None
    p = lambda r: [float(sp.N(q)) for q in r]
    return {str(getattr(k, "name", k)): p(v) for k, v in d.items()} if isinstance(d, dict) else p(d)


def _names(vs, default):
    vs = default if vs is None else vs
    return [src(v) for v in (vs if isinstance(vs, (list, tuple)) else [vs])]


def _tuple(e):
    """Нүкте, вектор: кортеж, тізім, баған матрица."""
    if isinstance(e, sp.MatrixBase):
        return list(e)
    return list(e) if isinstance(e, (list, tuple, sp.Tuple)) else [e]


def _items(a):
    return sorted(a.args, key=lambda s: complex(sp.N(s)).real) if isinstance(a, sp.FiniteSet) else list(a) if isinstance(a, (list, tuple, set)) else [a]


def _isrc(iv):
    """Аралық: браузер жазуы (-oo;2]U(3;oo)."""
    if isinstance(iv, str):
        return iv
    if iv is sp.S.EmptySet:
        return "∅"
    if isinstance(iv, sp.Union):
        return "U".join(_isrc(p) for p in sorted(iv.args, key=lambda s: float(s.inf)))
    if isinstance(iv, sp.FiniteSet):
        return "U".join(f"[{src(p)};{src(p)}]" for p in _items(iv))
    if iv is sp.S.Reals:
        return "(-oo;oo)"
    if not isinstance(iv, sp.Interval):
        raise TexError(f"аралық Interval, Union, FiniteSet, S.Reals не S.EmptySet болуы керек, ал мұнда {type(iv).__name__}")
    return ("(" if iv.left_open else "[") + src(iv.start) + ";" + src(iv.end) + (")" if iv.right_open else "]")


def _eq(e):
    if isinstance(e, sp.Equality):
        return e.lhs, e.rhs
    if isinstance(e, tuple) and len(e) == 2:
        return sp.sympify(e[0]), sp.sympify(e[1])
    raise TexError("теңдеу Eq(сол, оң) түрінде берілуі керек")


def value(kind, a):
    """Дұрыс жауаптың (не miss мәнінің) браузер пішімі."""
    if kind == "choice":
        return a
    if kind in ("num", "cnum", "expr", "anti"):
        return _src(a)
    if kind == "eq":
        return a if isinstance(a, str) else "=".join(src(p) for p in _eq(a))
    if kind == "ode":                                       # Eq(F(x, y), C) - жалпы интеграл
        return ["=".join(src(q) for q in (a.lhs, a.rhs))] if isinstance(a, sp.Equality) else [_src(e) for e in _tuple(a)]
    if kind in ("set", "cset"):
        return [[_src(q) for q in _tuple(e)] if isinstance(e, (tuple, list, sp.Tuple, sp.MatrixBase)) else _src(e) for e in _items(a)]
    if kind == "vec":
        return [_src(e) for e in _tuple(a)]
    if kind == "matrix":
        m = sp.Matrix(a)
        return [[src(m[i, j]) for j in range(m.cols)] for i in range(m.rows)]
    return _isrc(a)


def _same_as(kind, a):
    """Жауаптардың бірдейлігін салыстыруға арналған із."""
    if isinstance(a, str) or kind in ("choice", "matrix", "ode", "eq", "interval"):
        return str(a)
    if kind in ("set", "cset"):
        return sorted(repr([_same_as("num", q) for q in _tuple(e)]) for e in _items(a))
    try:
        return [f"{complex(round(w.real, 7) + 0.0, round(w.imag, 7) + 0.0)}" for w in (num(q) for q in _tuple(a))]
    except (ValueError, TypeError):                          # әрпі бар өрнек
        return [str(sp.expand(q)) for q in _tuple(a)]


def pack(key):
    """Key -> (браузер кілті, қабылдануы тиіс енгізулер, қайтарылуы тиіс енгізулер)."""
    k, a, o = key.kind, key.a, key.o
    d = {"k": k, "a": value(k, a)}
    x = kit.x
    if k in ("num", "cnum", "expr", "anti") and not isinstance(a, str):
        a = sp.sympify(a)
        if a.has(sp.nan, sp.zoo, sp.oo):
            raise TexError(f"жауаптың мәні жоқ: {a}")
    if o.get("round") is not None:
        d["r"] = int(o["round"])
    if o.get("tol") is not None:
        d["t"] = float(o["tol"])
    if o.get("form"):
        d["o"] = o["form"]
    if k in ("expr", "anti"):
        d["v"] = _names(o.get("vars"), [x])
    if k == "eq":
        d["v"] = _names(o.get("vars"), [x, kit.y])
    if k in ("vec", "matrix") and o.get("vars"):
        d["v"] = _names(o["vars"], [])
    if o.get("dom") is not None:
        d["d"] = _dom(o["dom"])
    good, bad = [], []
    join = lambda l: "; ".join(l)
    if k == "num":
        good = [d["a"]]
        if "r" in d:
            good.append(kit.dec(a, d["r"]).replace("{,}", ","))
        bad = [_src(w) for w in (a + 1, -a, 2 * a, a / 2, a - 2) if num(w) != num(a)][:3]
    elif k == "cnum":
        good = [d["a"], src(sp.expand_complex(a))]
        w = sp.expand_complex(a)
        bad = [src(w + 1), src(w + sp.I)] + ([src(sp.conjugate(w))] if sp.im(w) != 0 else []) + ([src(-w)] if w != 0 else [])
    elif k == "expr":
        good = [d["a"]] + ([src(sp.expand(a))] if not o.get("form") else [])
        v = o.get("vars") or [x]
        v = v[0] if isinstance(v, (list, tuple)) else v
        bad = [f"({d['a']})+1", f"2*({d['a']})" if a != 0 else "3", f"({d['a']})+{src(v)}"]
    elif k == "anti":
        if a.has(kit.C):
            raise TexError("a - бір алғашқы функция: C тұрақтысын қоспа, оны UI өзі қосады")
        good = [d["a"], d["a"] + "+C"]
        bad = [f"2*({d['a']})+C", f"({d['a']})+{d['v'][0]}", f"-({d['a']})"]
    elif k == "eq":
        l, r = d["a"].split("=")
        good = [d["a"], f"{r}={l}", f"2*({l})-2*({r})=0"]
        bad = [f"{l}={r}+1", f"{l}+{d['v'][0]}={r}"]
    elif k == "ode":
        fn, var = o.get("fn") or kit.y, o.get("var") or x
        fns = _names(fn, [])
        eqs = [(e.lhs - e.rhs) if isinstance(e, sp.Equality) else sp.sympify(e) for e in _tuple(o["eq"])]
        d["e"] = [src(e) for e in eqs]
        if fns != ["y"]:
            d["f"] = fns
        if src(var) != "x":
            d["x"] = src(var)
        order = max([int(s.name[1:]) for e in eqs for s in e.free_symbols if re.fullmatch(r"[a-z][123]", s.name)] or [1])
        whole = isinstance(a, sp.Equality)
        cons = sorted({s for e in ([a] if whole else _tuple(a)) for s in sp.sympify(e).free_symbols if re.fullmatch(r"C\d?", s.name)}, key=lambda s: s.name)
        if whole and a.rhs != cons[0]:
            raise TexError("жалпы интеграл Eq(F(x, y), C) түрінде беріледі: оң жағында тек C")
        if not cons:
            raise TexError("жалпы шешімде C не C1, C2 болуы керек; Коши есебіне Key(\"expr\") қолдан")
        d["n"], d["o"] = len(cons), int(o.get("order") or order)
        multi = len(d["a"]) > 1
        good = [d["a"] if multi else d["a"][0] if whole else f"{fns[0]}={d['a'][0]}"]
        if whole:
            good.append(f"3*({src(a.lhs)})=C")
        elif not multi:
            c0 = src(cons[0])
            good.append(d["a"][0].replace(c0, f"(2*{c0}+3)") if len(cons) == 1 else d["a"][0].replace(c0, "C_9").replace("C_9", f"({c0}-{src(cons[1])})"))
        part = [re.sub(r"C(?:_\d)?(?!\w)", "1", s) for s in d["a"]]
        broke = [f"{d['a'][0]}+{d.get('x', 'x')}^7"] + d["a"][1:]
        bad = [part, broke] if multi else [part[0], f"{src(a.lhs)}+{d.get('x', 'x')}^7=C" if whole else broke[0]]
    elif k in ("set", "cset"):
        if o.get("param") is not None:
            d["p"] = 1
        show = [f"({join(e)})" if isinstance(e, list) else e for e in d["a"]]
        good = [join(show), join(reversed(show))]
        first = _items(a)[0]
        moved = [sp.sympify(q) + 1 for q in _tuple(first)]
        more = f"({join([src(q) for q in moved])})" if isinstance(d["a"][0], list) else src(moved[0])
        bad = [join(show[1:] + [more])] if more not in show else [join(show[1:] + ["777"])]
        bad.append(join(show[:-1]) if len(show) > 1 else join(show + ["777"] if not isinstance(d["a"][0], list) else show + [f"({join(['777'] * len(d['a'][0]))})"]))
    elif k == "vec":
        if o.get("prop"):
            d["q"] = 1
        good = [f"({join(d['a'])})"] + ([f"({join(src(sp.sympify(e) * -3) for e in _tuple(a))})"] if o.get("prop") and not any(isinstance(e, str) for e in _tuple(a)) else [])
        bad = [f"({join(d['a'][:-1] + ['(' + d['a'][-1] + ')+1'])})", f"({join(['(' + d['a'][0] + ')+2'] + d['a'][1:])})"]
    elif k == "matrix":
        flat = [c for row in d["a"] for c in row]
        good = [flat]
        bad = [[f"({flat[0]})+1"] + flat[1:], flat[:-1] + [f"({flat[-1]})-2"]]
    elif k == "interval":
        s = d["a"]
        good, bad = [s], ["(-777;777)", "(777;oo)"]
        if s[0] in "([" and not s.startswith("(-oo"):         # шеткі нүктенің кіруі: жақша түрі шешеді
            bad.append({"(": "[", "[": "("}[s[0]] + s[1:])
        if s[-1] in ")]" and not s.endswith("oo)"):
            bad.append(s[:-1] + {")": "]", "]": ")"}[s[-1]])
        if re.fullmatch(r"\[(.+);\1\]", s):                  # бір нүкте: ашық жақшамен аралық болмайды
            bad = bad[:2]
    elif k == "choice":
        d["u"], d["a"] = list(o["opts"]), o["opts"].index(a)
        good, bad = [d["a"]], [i for i in range(len(o["opts"])) if i != d["a"]]
    if key.miss:                                            # дұрыс жауаппен не алдыңғысымен бірдей шыққан miss (сандары сәйкес келіп қалған нұсқа) өзі түседі
        d["m"], had = [], [_same_as(k, key.a)]
        for w, msg in key.miss:
            if _same_as(k, w) not in had:
                had.append(_same_as(k, w))
                d["m"].append([value(k, w) if k != "choice" else o["opts"].index(w), msg])
        key.miss = [(w, msg) for w, msg in key.miss if any(msg == q for _, q in d["m"])]
    bad += [w if isinstance(w, (str, int)) else (join(value(k, w)) if k in ("set", "cset") else value(k, w)) for w in key.wrong]
    return d, good, bad


def answer(task):
    """Көрсетілетін жауап: жолдар тізімі (TeX не мәтін) және әр кілттің мәні жеке."""
    vals = []
    for key in task.keys:
        k, a = key.kind, key.a
        if k == "choice":
            vals.append((a, True))
        elif k == "anti":
            vals.append((T(a) + "+C", False))
        elif k == "ode":
            fns = key.o.get("fn") or [kit.y]
            fns = fns if isinstance(fns, (list, tuple)) else [fns]
            vals.append((r",\quad ".join(f"{T(f)}={T(e)}" for f, e in zip(fns, _tuple(a))), False))
        elif k in ("set", "cset"):
            vals.append((r";\ ".join(T(tuple(e) if isinstance(e, list) else e) for e in _items(a)), False))
        elif k == "vec":
            vals.append((T(tuple(_tuple(a))), False))
        elif k == "matrix":
            vals.append((T(sp.Matrix(a)), False))
        elif k == "num" and key.o.get("round") is not None:
            vals.append((kit.dec(a, key.o["round"]), False))
        else:
            vals.append((T(a), False))
    if task.ans is not None:
        return [task.ans if isinstance(task.ans, str) else T(task.ans)], vals
    out, line = [], []
    for key, (v, is_text) in zip(task.keys, vals):
        m = re.fullmatch(r"\$([^$]+)\$", key.label or "")
        op = r"\approx " if key.o.get("round") is not None else r"\in" if key.kind == "interval" and m else "="
        if is_text:
            out.append((key.label + ": " if key.label else "") + v)
        elif m and not (key.kind in ("ode", "eq")):
            body = rf"\{{{v}\}}".replace(r";\ ", ";") if key.kind in ("set", "cset") else v
            line.append(m.group(1) + (r"\in" if key.kind in ("set", "cset") else op) + body)
        elif key.label and not m:
            big = r"\displaystyle " if r"\frac" in v else ""      # мәтін ішіндегі бөлшек ұсақ шықпасын
            out.append(f"{key.label}: ${big}{v}$")
        else:
            line.append((r"\approx " if op == r"\approx " else "") + v)
    if line:
        out.insert(0, r",\quad ".join(line)) if sum(map(_lint.width, line)) < 60 else out.__setitem__(slice(0, 0), line)
    return out, vals


# ---------------------------------------------------------------- тексеру
def _lines(rep, where, s, wide=True):
    """Бір жол: сөйлем не TeX."""
    if not isinstance(s, str):
        rep.err(where, f"жол мәтін не TeX болуы керек, ал мұнда {type(s).__name__}: T(…) не tx(…) қолдан")
        return
    if not s.strip():
        rep.err(where, "бос жол")
        return
    if _lint.is_text(s):
        for e in _lint.text(s):
            rep.err(where, e)
        parts = [(p, False) for m, p in _lint.split_math(s) or [] if m]
        _small(rep, where, s)
    else:
        for e in _lint.tex(s):
            rep.err(where, e)
        parts = [(s, True)]
        w = _lint.width(s)
        if wide and w > TOO_WIDE:
            rep.err(where, f"формула тым ұзын (шамамен {w} таңба, шегі {TOO_WIDE}): екі жолға бөл [{s[:60]}…]")
        elif wide and w > WIDE:
            rep.warn(where, f"формула ұзын ({w} таңба): телефонда көлденең айналады [{s[:50]}…]")
    for p, disp in parts:
        rep.tex.setdefault((str(p), disp), where)
        if isinstance(s, _read.Raw):
            continue
        bad, good, skipped = _read.inspect(p)
        rep.stats["eq"] += good
        rep.stats["skip"] += len(skipped)
        for b in bad:
            rep.err(where, f"теңдік дұрыс емес: {b}")


def _small(rep, where, s):
    """Сөйлем ішіндегі \\frac индекстей ұсақ шығады: ескерту."""
    m = re.search(r"\$[^$]*?\\frac[^$]*\$", s)
    if m and r"\displaystyle" not in m.group(0):
        rep.warn(where, f"сөйлем ішіндегі \\frac ұсақ көрінеді: $a/b$ деп жаз не формуланы бөлек жолға шығар [{m.group(0)[:50]}]")


def _text(rep, where, s, lo=2, hi=400, end=None):
    if not isinstance(s, str) or not s.strip():
        rep.err(where, "мәтін жоқ")
        return
    plain = re.sub(r"\$[^$]*\$", "xx", s)
    if not lo <= len(plain) <= hi:
        rep.err(where, f"ұзындығы {len(plain)} таңба, ал {lo}-{hi} болуы керек: «{plain[:50]}…»")
    if end and s.rstrip()[-1] not in end:
        rep.err(where, f"сөйлем «{end[0]}» белгісімен аяқталсын: «…{s[-30:]}»")
    if end == "" and s.rstrip()[-1] in ".:;,":
        rep.err(where, f"тақырыптың соңында тыныс белгісі болмайды: «{s}»")
    for e in _lint.text(s):
        rep.err(where, e)
    _small(rep, where, s)
    for m, p in _lint.split_math(s) or []:
        if m:
            rep.tex.setdefault((str(p), False), where)
            for b in _read.problems(p):
                rep.err(where, f"теңдік дұрыс емес: {b}")


def _ask(rep, where, a):
    _text(rep, where + ", сұрақ", a.q, 6, 200, "?")
    if a.why:
        _text(rep, where + ", сұрақтың түсіндірмесі", a.why, 3, 300, ".!")
    if a.key:
        return
    if not 2 <= len(a.opts) <= 4 or len({str(o) for o in a.opts}) != len(a.opts):
        rep.err(where, f"Ask: 2-4 әртүрлі нұсқа керек (біріншісі дұрыс), ал мұнда {len(a.opts)}")
    for i, o in enumerate(a.opts, 1):                        # қате нұсқадағы теңдік әдейі қате: оның тек жазылуы қаралады
        o = o if isinstance(o, str) else T(o)
        _lines(rep, f"{where}, сұрақтың {i}-нұсқасы", o if i == 1 else _read.Raw(o), wide=False)


def check_type_head(rep, ch, t):
    w = f"{ch.slug}.{t.id}"
    _text(rep, w + ", title", t.title, 3, 70, "")
    _text(rep, w + ", when", t.when, 30, 420, ".")
    if t.level not in kit.LEVELS:
        rep.err(w, "level 1, 2 не 3 болуы керек")
    if not 3 <= len(t.plan) <= 6:
        rep.err(w, f"plan: 3-6 нұсқау керек, ал мұнда {len(t.plan)}")
    for i, p in enumerate(t.plan, 1):
        _text(rep, f"{w}, plan {i}", p, 6, 170, ".")
    if not 1 <= len(t.formulas) <= 4:
        rep.err(w, f"formulas: 1-4 формула керек, ал мұнда {len(t.formulas)}")
    for i, f in enumerate(t.formulas, 1):
        f = f if isinstance(f, str) else T(f)
        for e in _lint.tex(f):
            rep.err(f"{w}, formulas {i}", e)
        rep.tex.setdefault((f, True), f"{w}, formulas {i}")
    if not 3 <= len(t.methods) <= 4 or len(set(t.methods)) != len(t.methods):
        rep.err(w, "methods: 3-4 әртүрлі тәсіл керек, біріншісі дұрыс")
    for i, m in enumerate(t.methods, 1):
        _text(rep, f"{w}, methods {i}", m, 3, 110, "")
    bad_weeks = [n for n in t.weeks if n not in ch.weeks]
    if not t.weeks or bad_weeks:
        rep.err(w, f"weeks: түрдің сабағы тараудың weeks тізімінде болуы керек: {bad_weeks or 'бос'}")
    tr = t.trap
    if not isinstance(tr, kit.Trap):
        rep.err(w, "trap=Trap([...], why=…) керек («Қатесін тап»)")
        return
    n_bad = sum(isinstance(s, kit.Bad) for s in tr.steps)
    if n_bad != 1 or not 3 <= len(tr.steps) <= 6:
        rep.err(w + ", trap", f"3-6 жол және дәл бір Bad(…) керек, ал мұнда {len(tr.steps)} жол, {n_bad} Bad")
    if tr.q:
        _text(rep, w + ", trap q", tr.q, 6, 240)
    _text(rep, w + ", trap why", tr.why, 30, 420, ".")
    for i, s in enumerate(tr.steps, 1):
        where = f"{w}, trap {i}-жол"
        if isinstance(s, kit.Bad):                           # қате жолдың теңдігі тексерілмейді, жазылуы ғана
            _lines(rep, where, _read.Raw(s))
        else:
            _lines(rep, where, s if isinstance(s, str) else T(s))
    if tr.claim is not None and kit.same(*tr.claim) is None:
        rep.err(w + ", trap", "claim: қате мән мен дұрыс мән тең шықты, яғни «қате» жол шын мәнінде дұрыс")


BIG = re.compile(r"(?<![\d,{}])\d{6,}")


def check_task(rep, w, t):
    if not isinstance(t, kit.Task):
        rep.err(w, f"функция Task(…) қайтаруы керек, ал {type(t).__name__} қайтарды")
        return
    _text(rep, w + ", шарты (q)", t.q, 6, 520, ".?!:")
    if t.tex:
        _lines(rep, w + ", шарты (tex)", t.tex)
    if not 4 <= len(t.steps) <= 9:
        rep.err(w, f"4-9 қадам керек (соңғысы Check), ал мұнда {len(t.steps)}")
    if not t.steps or not getattr(t.steps[-1], "check", False):
        rep.err(w, "соңғы қадам Check([…], \"…\") болуы керек («Тексереміз»)")
    if sum(getattr(s, "check", False) for s in t.steps) > 1:
        rep.err(w, "Check біреу ғана, ол ең соңғы қадам")
    why = sum(bool(s.why) for s in t.steps)
    if why < 0.6 * len(t.steps):
        rep.err(w, f"«Неге?» түсіндірмесі {len(t.steps)} қадамның {why}-інде ғана бар, кемінде 60% керек")
    for i, s in enumerate(t.steps, 1):
        ws = f"{w}, {i}-қадам"
        if not isinstance(s, kit.Step):
            rep.err(ws, "Step(…) не Check(…) болуы керек")
            continue
        _text(rep, ws + " тақырыбы", s.h, 2, 60, "")
        if not s.lines:
            rep.err(ws, "кемінде бір формула не сөйлем керек")
        for ln in s.lines:
            _lines(rep, ws, ln if isinstance(ln, str) else T(ln))
        if s.why:
            _text(rep, ws + " «Неге?»", s.why, 8, 420, ".!")
        if s.ask:
            _ask(rep, ws, s.ask)
    if not 1 <= len(t.keys) <= 4:
        rep.err(w, f"1-4 кілт керек, ал мұнда {len(t.keys)}")
    if len(t.keys) > 1 and any(not k.label for k in t.keys):
        rep.err(w, "кілт біреуден көп болса, әрқайсысына label керек")
    for k in t.keys:
        if k.label:
            _text(rep, w + ", кілт label", k.label, 1, 60, "")
        for _, msg in k.miss:
            _text(rep, w + ", кілт miss", msg, 6, 200, ".")
    if not t.verify:
        rep.err(w, "verify=[(сол, оң), …] керек: жауапты басқа жолмен есептеп, шешіммен салыстыр")
    for i, pair in enumerate(t.verify, 1):
        try:
            why = kit.same(*pair) if isinstance(pair, tuple) and len(pair) in (2, 3) else "(сол, оң) не (сол, оң, аралық) болуы керек"
        except Exception as e:
            why = f"есептелмеді: {type(e).__name__}: {e}"
        if why:
            rep.err(w, f"verify {i}-жұп орындалмайды: {why}")


def check_key(rep, w, key):
    """Кілттің математикасы: алғашқы функцияның туындысы, дифференциалдық теңдеудің шешімі."""
    a, o, dom = key.a, key.o, key.o.get("dom")
    if key.kind == "anti":
        vs = o.get("vars") or [kit.x]
        vs = vs if isinstance(vs, (list, tuple)) else [vs]
        fs = o["f"] if isinstance(o["f"], (list, tuple)) else [o["f"]]
        if len(vs) != len(fs):
            rep.err(w, f'Key("anti"): vars саны ({len(vs)}) мен f саны ({len(fs)}) бірдей болуы керек')
        for v, f in zip(vs, fs):
            why = kit.same(sp.diff(a, v), f, dom)
            if why:
                rep.err(w, f'Key("anti"): a-ның {v} бойынша туындысы f-ке тең емес: {why}')
    if key.kind == "ode":
        var, fns = o.get("var") or kit.x, o.get("fn") or [kit.y]
        fns = fns if isinstance(fns, (list, tuple)) else [fns]
        sub = {}
        if isinstance(a, sp.Equality):                       # F(x, y) = C: y' = -F_x / F_y, y бос айнымалы болып қалады
            sub[kit.dy] = -sp.diff(a.lhs, var) / sp.diff(a.lhs, fns[0])
        for f, e in [] if sub else zip(fns, _tuple(a)):
            sub[f] = sp.sympify(e)
            for d in (1, 2, 3):
                sub[sp.Symbol(f"{f.name}{d}", real=True)] = sp.diff(e, var, d)
        for e in _tuple(o["eq"]):
            e = e.lhs - e.rhs if isinstance(e, sp.Equality) else sp.sympify(e)
            box = dict(dom) if isinstance(dom, dict) else {var: dom} if dom else {}
            for c in ("C", "C1", "C2", "C3"):
                box.setdefault(sp.Symbol(c, real=True), (0.4, 2.3))
            why = kit.same(e.xreplace(sub), 0, box, 1e-8)
            if why:
                rep.err(w, f'Key("ode"): a функциясы eq теңдеуін қанағаттандырмайды: {why}')


def check_ans(rep, w, task, vals):
    """Көрсетілетін жауап кілтпен бірдей бе (ans қолмен жазылғанда)."""
    if task.ans is None or not isinstance(task.ans, str):
        return
    nums = []
    for p in ([p for m, p in _lint.split_math(task.ans) if m] if _lint.is_text(task.ans) else [task.ans]):
        for parts, _ in _read.chains(p):
            for toks in parts:
                try:
                    f, c, _m = _read._compile(toks)
                    if not c.free and not c.anti:
                        nums.append(f({}))
                except Exception:
                    pass
        for bad in _read.problems(p):
            rep.err(w + ", ans", f"теңдік дұрыс емес: {bad}")
    if not nums:
        return
    flat = [c for n in nums for c in ([q for r in n for q in r] if isinstance(n, _read.Mat) else [n])]
    for key in task.keys:
        if key.kind in ("num", "cnum") and not isinstance(key.a, str):
            a, tol = num(key.a), 0.6 * 10 ** -key.o["round"] if key.o.get("round") is not None else 1e-7
            if not any(abs(complex(n) - a) <= tol * max(1, abs(a)) for n in flat):
                rep.err(w + ", ans", f"көрсетілетін жауапта кілттің мәні жоқ: {T(key.a)}. ans-ты жазбай-ақ қой: ол кілттен өзі құралады")


# ---------------------------------------------------------------- тарауды жасау
def load(path):
    path = Path(path)
    spec = importlib.util.spec_from_file_location("taldau_" + path.stem, path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    ch = getattr(mod, "CH", None)
    if not isinstance(ch, kit.Chapter):
        raise kit.KitError("файлда CH = Chapter(…) жоқ")
    if ch.slug != path.stem:
        raise kit.KitError(f"slug «{ch.slug}» файл атымен бірдей болуы керек: {path.name}")
    return ch


def _frame(e, path):
    """Автор файлындағы жол нөмірі."""
    fr = [f for f in traceback.extract_tb(e.__traceback__) if Path(f.filename).name == Path(path).name]
    return f"{Path(path).name}:{fr[-1].lineno}: " if fr else ""


def build_task(rep, ch, t, v, seen, path):
    """v-нұсқа: шарты қайталанса не r.need() орындалмаса, келесі сандар алынады."""
    w = f"{ch.slug}.{t.id}, {v}-нұсқа"
    why = "r.need(…) шарты"
    for k in range(TRIES):
        try:
            task = t.fn(kit.R(f"{ch.slug}.{t.id}.{v}.{k}", v))
        except kit.Redo:
            continue
        except kit.KitError as e:
            rep.err(w, _frame(e, path) + str(e))
            return None
        except Exception as e:
            rep.err(w, f"{_frame(e, path)}{type(e).__name__}: {e}")
            return None
        if isinstance(task, kit.Task):
            sig = (str(task.q), str(task.tex))
            if sig in seen:
                why = "бұрынғы нұсқадан өзге шарт"
                continue
            seen.add(sig)
        return task
    rep.err(w, f"{TRIES} талпыныста {why} табылмады: аралықтарды кеңейт не шартты босат")
    return None


def encode(rows):
    """Жолдарды ықшамдау: екі рет не одан көп кездескен мәтін ортақ тізімге, tx() үлгісінен шыққаны - үлгі + толтырғыштар."""
    count, tpl = collections.Counter(), collections.Counter()

    def walk(o, f):
        if isinstance(o, str):
            return f(o)
        if isinstance(o, dict):
            return {k: ([[w, f(msg)] for w, msg in v] if k == "m" else v if k in KEEP else walk(v, f)) for k, v in o.items()}
        return [walk(c, f) for c in o] if isinstance(o, (list, tuple)) else o

    def tally(s):
        count[str(s)] += 1
        if isinstance(s, kit.Tx):
            tpl[s.tpl] += 1
    walk(rows, tally)
    share, table = {}, []

    def idx(s):
        if s not in share:
            share[s] = len(table)
            table.append(s)
        return share[s]

    def enc(s):
        p = str(s)
        if count[p] > 1 and len(p) > 3:
            return idx(p)
        if isinstance(s, kit.Tx) and tpl[s.tpl] > 1 and s.fills and len(s.tpl) > 3 * len(s.fills) + 3:
            return [idx(s.tpl)] + list(s.fills)
        return p
    return walk(rows, enc), table


KEEP = {"k", "a", "v", "d", "e", "f", "x", "o"}               # кілттің есептелетін өрістері ықшамдалмайды; m ішінде тек кеңестің мәтіні ықшамдалады


def make(path, variants=range(1, kit.VARIANTS + 1)):
    path = Path(path)
    rep = Report(path.stem)
    try:
        ch = load(path)
    except Exception as e:
        rep.err(path.stem, f"{_frame(e, path)}{type(e).__name__ + ': ' if not isinstance(e, kit.KitError) else ''}{e}")
        return rep
    w = ch.slug
    _text(rep, w + ", title", ch.title, 3, 60, "")
    _text(rep, w + ", lead", ch.lead, 20, 260, ".")
    if not ch.types:
        rep.err(w, "бірде-бір @CH.type жоқ")
    types = []
    full = len(variants) == kit.VARIANTS
    for t in ch.types:
        wt = f"{w}.{t.id}"
        try:
            check_type_head(rep, ch, t)
        except Exception as e:
            rep.err(wt, f"{type(e).__name__}: {e}")
        seen, rows, checks, answers, asks = set(), [], set(), collections.Counter(), 0
        for v in variants:
            wv = f"{wt}, {v}-нұсқа"
            task = build_task(rep, ch, t, v, seen, path)
            if task is None:
                continue
            try:
                check_task(rep, wv, task)
                if not isinstance(task, kit.Task) or not task.steps:
                    continue
                keys = []
                for i, key in enumerate(task.keys, 1):
                    wk = f"{wv}, {i}-кілт" if len(task.keys) > 1 else f"{wv}, кілт"
                    check_key(rep, wk, key)
                    d, good, bad = pack(key)
                    rep.keys.append([wk, d, good, bad, [msg for _, msg in key.miss]])
                    keys.append(d if not key.label else {**d, "l": key.label})
                ans, vals = answer(task)
                for ln in ans:
                    _lines(rep, wv + ", жауабы", ln, wide=False)
                    if not task.big and BIG.search(ln):
                        rep.err(wv, f"жауаптағы сан тым үлкен: {ln}; сандарды кішірейт не Task(…, big=True) бер")
                check_ans(rep, wv, task, vals)
                steps = []
                for i, s in enumerate(task.steps, 1):
                    row = [s.h, [ln if isinstance(ln, str) else T(ln) for ln in s.lines], s.why or None]
                    if s.ask:
                        asks += 1
                        if s.ask.key:
                            wa = f"{wv}, {i}-қадам, сұрақ"
                            check_key(rep, wa, s.ask.key)
                            d, good, bad = pack(s.ask.key)
                            rep.keys.append([wa, d, good, bad, []])
                            row.append([s.ask.q, d, s.ask.why or None])
                        else:
                            row.append([s.ask.q, [o if isinstance(o, str) else T(o) for o in s.ask.opts], s.ask.why or None])
                    steps.append(row)
                rows.append([task.q, task.tex or None, steps, ans, keys])
                checks.add(repr(steps[-1][1]))
                answers[repr(ans)] += 1
                rep.stats["task"] += 1
            except TexError as e:
                rep.err(wv, str(e))
            except kit.KitError as e:
                rep.err(wv, str(e))
            except Exception as e:
                rep.err(wv, f"{type(e).__name__}: {e} ({traceback.extract_tb(e.__traceback__)[-1].name})")
        if full and rows:
            if len(checks) < 15:
                rep.err(wt, f"«Тексереміз» қадамы 30 нұсқада {len(checks)} түрлі ғана: тексеру нұсқаның өз сандарымен жүруі керек")
            if not asks:
                rep.err(wt, "бірде-бір қадамда Ask(…) жоқ: кемінде бір қадамның алдында сұрақ қой")
            top, n = answers.most_common(1)[0]
            if n > 12 and not any(k["k"] == "choice" for k in rows[0][4]):
                rep.warn(wt, f"30 нұсқаның {n}-інде жауап бірдей: {top[:60]}")
        types.append({"id": t.id, "title": t.title, "lv": t.level, "w": t.weeks, "when": t.when, "plan": t.plan, "fm": [f if isinstance(f, str) else T(f) for f in t.formulas],
                      "me": t.methods, "trap": [t.trap.q or None, [str(s) if isinstance(s, str) else T(s) for s in t.trap.steps],
                                                next((i for i, s in enumerate(t.trap.steps) if isinstance(s, kit.Bad)), 0), t.trap.why] if isinstance(t.trap, kit.Trap) else None, "v": rows})
    rep.meta = {"slug": ch.slug, "title": ch.title, "lead": ch.lead, "weeks": ch.weeks, "order": ch.order,
                "types": [{k: t[k] for k in ("id", "title", "lv", "w", "when", "plan", "fm", "me", "trap")} | {"v1": t["v"][0] if t["v"] else None} for t in types]}
    coded, table = encode([t["v"] for t in types])
    rep.data = {"title": ch.title, "lead": ch.lead, "weeks": ch.weeks, "s": table, "t": [{**t, "v": rows} for t, rows in zip(types, coded)]}
    return rep
