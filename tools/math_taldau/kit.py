# © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама (LICENSE-PROPRIETARY.md, COPYRIGHT.md).
"""«Есеп талдау» бөлімінің авторға арналған құралдары. Нұсқаулық: docs/MATH-TALDAU.md, үлгі: kompleks.py.

    from kit import *
    CH = Chapter(slug="kompleks", title="Комплекс сандар", lead="…", weeks=[67])

    @CH.type(id="kobeitu", title="…", level=1, weeks=[67], when="…", plan=[…], formulas=[…], methods=[…], trap=Trap([…], why="…"))
    def kobeitu(r):              # r.v - нұсқа (1..30); кездейсоқ сандар тек r арқылы алынады
        a, b = r.nz(-5, 5), r.nz(-5, 5)
        …
        return Task(q=tx("…"), tex=tx(r"…"), steps=[Step("…", […], "Неге…"), …, Check([…], "…")], keys=[Key("num", a=…)], verify=[(…, …)])
"""
import hashlib
import re
import sys

import sympy as sp
from sympy import (Abs, E, Eq, FiniteSet, Float, I, Integer, Integral, Interval, Matrix, Poly, Rational, S, Symbol, Union, acos, apart, asin, atan, binomial, cancel, conjugate, cos,  # noqa: F401
                   cosh, cot, diff, exp, expand, factor, factorial, factorint, gcd, ilcm, im, integrate, isprime, lcm, limit, log, oo, pi, re as Re, sec, simplify, sin, sinh, solve, sqrt, symbols,
                   tan, tanh, together, trigsimp)

import _lint
from _lint import kz                                         # noqa: F401
from _read import Raw                                        # noqa: F401
from _tex import T, TexError, base_, coef, factor_, ftex, num, signed, slash, src   # noqa: F401

Q = Rational                                                 # қысқа бөлшек: Q(3, 2)
x, y, z, t, u, v = symbols("x y z t u v", real=True)
n, k = symbols("n k", integer=True)
C, C1, C2, C3 = symbols("C C1 C2 C3", real=True)
dy, d2y, d3y, dx, dz = symbols("y1 y2 y3 x1 z1", real=True)  # Key("ode", eq=…) ішіндегі y', y'', y'''; жүйеде x', z'
VARIANTS = 30
LEVELS = {1: "Негізгі", 2: "Орта", 3: "Күрделі"}


class KitError(Exception):
    """Автор қатесі: хабары тікелей автордың өзіне арналған."""


class Redo(Exception):
    """r.need(шарт) орындалмады: басқа сандар алынады."""


# ---------------------------------------------------------------- нұсқаның сандары
class R:
    """Нұсқаның кездейсоқ сандары. Тізбек (slug, түр, нұсқа) бойынша тұрақты: Python нұсқасына да, іске қосу ретіне де тәуелді емес."""

    def __init__(self, key, variant):
        self.v = variant
        self._s = int.from_bytes(hashlib.sha256(key.encode()).digest()[:8], "big")

    def _next(self, m):                                      # splitmix64
        self._s = (self._s + 0x9E3779B97F4A7C15) & (2 ** 64 - 1)
        w = self._s
        w = ((w ^ (w >> 30)) * 0xBF58476D1CE4E5B9) & (2 ** 64 - 1)
        w = ((w ^ (w >> 27)) * 0x94D049BB133111EB) & (2 ** 64 - 1)
        return (w ^ (w >> 31)) % m

    def int(self, a, b, no=()):
        """a..b аралығындағы бүтін сан (екі шеті де кіреді), no - болмайтын мәндер."""
        bad = {no} if isinstance(no, int) else set(no)
        ok = [i for i in range(a, b + 1) if i not in bad]
        if not ok:
            raise KitError(f"r.int({a}, {b}, no={sorted(bad)}): таңдайтын сан қалмады")
        return ok[self._next(len(ok))]

    def nz(self, a, b, no=()):
        """Нөл емес бүтін сан."""
        return self.int(a, b, {0} | ({no} if isinstance(no, int) else set(no)))

    def sign(self):
        """1 не -1."""
        return 1 if self._next(2) else -1

    def frac(self, p, q):
        """Бүтін емес бөлшек: алымы 1..p, бөлімі 2..q (таңбасы оң)."""
        return self.pick(sorted({Rational(a, b) for a in range(1, p + 1) for b in range(2, q + 1) if a % b}))

    def pick(self, seq):
        seq = list(seq)
        if not seq:
            raise KitError("r.pick(): тізім бос")
        return seq[self._next(len(seq))]

    def cycle(self, seq):
        """Нұсқа нөмірі бойынша кезекпен: 30 нұсқаға seq мүшелері тең бөлінеді."""
        seq = list(seq)
        return seq[(self.v - 1) % len(seq)]

    def shuffle(self, seq):
        s = list(seq)
        for i in range(len(s) - 1, 0, -1):
            j = self._next(i + 1)
            s[i], s[j] = s[j], s[i]
        return s

    def sample(self, seq, m):
        s = self.shuffle(seq)
        if m > len(s):
            raise KitError(f"r.sample(): {len(s)} мүшеден {m} мүше алынбайды")
        return s[:m]

    def need(self, ok):
        """Шарт орындалмаса, осы нұсқаға басқа сандар алынады (сұрыптау): r.need(D < 0)."""
        if not ok:
            raise Redo


# ---------------------------------------------------------------- шаблон: tx(r"\frac{<a>}{<b>}")
_PH = re.compile(r"<([^<>\n]+?)(?::([+*()^/]+|[а-яңі]{2,3}))?>")
_CMD = re.compile(r"\\[a-zA-Z]+$")
_FN = {"__builtins__": {f.__name__: f for f in (abs, min, max, sum, len, int, str, range, round, sorted)}}
_FMT = {None: T, "+": signed, "()": factor_, "^": base_, "*": coef, "/": slash, "+*": lambda e: (lambda s: s if s[:1] == "-" else "+" + s)(coef(e)), "*+": lambda e: _FMT["+*"](e)}


class Tx(str):
    """tx() нәтижесі: кәдімгі мәтін, бірақ үлгісі мен толтырғыштары есте қалады (дерек файлы содан ықшамдалады)."""
    tpl, fills = "", ()


def tx(template, **kw):
    """TeX не мәтін үлгісі. <a> - T(a); <a:+> - таңбасымен (+3, -3); <a:()> - көбейткіш (теріс сан мен қосынды жақшада);
    <a:^> - дәреженің негізі; <a:*> - әріп алдындағы коэффициент (1 жазылмайды); <a:+*> - таңбалы коэффициент.
    <a:/> - сөйлем ішіндегі бөлшек: 5\\pi/6, (x+1)/2.
    <a:ге> - септік жалғауымен, мәтін ішінде: $3$-ке, $6$-ға (ге, ді, ден, де, нің, мен).
    Ішінде Python өрнегі де бола алады: <a*c - b*d>. Айнымалылар шақырған функциядан алынады. Кіші, үлкен белгілері: \\lt, \\gt."""
    if _lint.CTRL.search(template):
        raise KitError(f'tx(): жолды r"…" деп баста, әйтпесе \\t, \\f, \\n, \\b, \\r таңбаға айналады: {template!r}')
    fr, env = sys._getframe(1), {}
    here = fr.f_code.co_filename
    frames = []
    while fr is not None and fr.f_code.co_filename == here:  # тізім ішіндегі өрнектің (comprehension) өз кадры болады
        frames.append(fr)
        fr = fr.f_back
    for f in reversed(frames):
        env.update(f.f_globals)
        env.update(f.f_locals)
    env.update(kw)

    def one(m):
        ex, fmt = m.group(1).strip(), m.group(2)
        case = bool(fmt) and fmt.isalpha()
        if not case and fmt not in _FMT:
            raise KitError(f"tx(): <{ex}:{fmt}> пішімі жоқ; бары: :+  :()  :^  :*  :+*  :/  және септік (:ге, :ді, :ден, :де, :нің, :мен)")
        try:
            val = eval(ex, dict(_FN), env)                   # автордың өз айнымалылары және abs, min, max, sum, len …
        except SyntaxError:
            raise KitError(f"tx(): <{ex}> оқылмады: <…> ішінде > белгісі мен шартты өрнек болмайды, оны алдымен айнымалыға сал; кіші-үлкен белгісі \\lt, \\gt деп жазылады [{template[:70]}]") from None
        except Exception as e:
            raise KitError(f"tx(): <{ex}> есептелмеді ({e}); кіші-үлкен белгісі болса, \\lt, \\gt деп жаз [{template[:70]}]") from None
        try:
            out = kz(val, fmt) if case else _FMT[fmt](val)
        except (TexError, ValueError) as e:
            raise KitError(f"tx(): <{ex}>: {e}") from None
        return " " + out if out[:1].isalpha() and _CMD.search(template, 0, m.start()) else out   # \\le мен x қосылып \\lex болмасын
    fills = [one(m) for m in _PH.finditer(template)]
    lit = _PH.split(template)[::3]                           # үлгінің тұрақты бөліктері (split топтарды да қайтарады)
    out = Tx("".join(a + b for a, b in zip(lit, fills + [""])))
    out.tpl, out.fills = "\x01".join(lit), tuple(fills)
    return out


# ---------------------------------------------------------------- дайын TeX бөліктері
def dec(v, nd=2):
    """Дөңгелектелген ондық бөлшектің TeX-і: dec(sqrt(2), 2) -> 1{,}41. Алдына \\approx жаз."""
    w = Rational(str(sp.N(sp.sympify(v), 40))) * 10 ** nd       # жартысы жоғары дөңгелектеледі
    q = int(sp.floor(abs(w) + Rational(1, 2)))
    a, b = divmod(q, 10 ** nd)
    return ("-" if w < 0 and q else "") + str(a) + (f"{{,}}{b:0{nd}d}" if nd else "")


def cases(*rows):
    """Теңдеулер жүйесі: cases(Eq(x+y, 2), r"x-y=0")."""
    return r"\begin{cases} " + r" \\ ".join(T(r) for r in rows) + r" \end{cases}"


def vmat(m):
    """Анықтауыш: |…| ішіндегі матрица."""
    return T(sp.Matrix(m)).replace("pmatrix", "vmatrix")


def aug(m, b):
    """Кеңейтілген матрица: aug(A, b) - соңғы баған сызықпен бөлінеді."""
    m, b = sp.Matrix(m), sp.Matrix(b)
    rows = r" \\ ".join(" & ".join(T(c) for c in list(m.row(i)) + list(b.row(i))) for i in range(m.rows))
    return rf"\left(\begin{{array}}{{{'c' * m.cols}|{'c' * b.cols}}} {rows} \end{{array}}\right)"


# ---------------------------------------------------------------- теңдікті тексеру
def _points(names, dom, count=40):
    r = R("points:" + ",".join(s.name for s in names) + str(dom), 1)
    d = dom if isinstance(dom, dict) else {s: dom for s in names}
    pts = []
    for i in range(count):
        p = {}
        for s in names:
            a, b = (d.get(s) or d.get(s.name) or (-3, 3)) if d.get(s) or d.get(s.name) else (-3, 3)
            if s.is_integer:
                p[s] = 1 + (i + r._next(4)) % 12 if dom is None else r.int(int(a), int(b))
            else:
                p[s] = float(a) + (float(b) - float(a)) * (r._next(10 ** 6) + 0.5) / 10 ** 6
        pts.append(p)
    return pts


def _real(w):
    return abs(w.imag) <= 1e-10 * max(1.0, abs(w))


def same(a, b, dom=None, tol=1e-9):
    """a мен b тең бе. Қайтарады: None - тең, әйтпесе себебі. Айнымалы болса, бірнеше нүктеде салыстырылады; dom=(0, 3) не {x: (0, 3)}."""
    if isinstance(a, About) or isinstance(b, About):
        tol = max(tol, 1e-6)
    if isinstance(a, (tuple, list, sp.Tuple)) or isinstance(b, (tuple, list, sp.Tuple)):
        a, b = list(a), list(b)
        if len(a) != len(b):
            return f"ұзындығы әртүрлі: {len(a)} және {len(b)}"
        return next((f"{i + 1}-мүше: {w}" for i, (p, q) in enumerate(zip(a, b)) for w in [same(p, q, dom, tol)] if w), None)
    if isinstance(a, (bool, str, type(None))) or isinstance(b, (bool, str, type(None))) or a in (True, False) and not hasattr(a, "free_symbols"):
        return None if bool(a == b) else f"{a} ≠ {b}"
    if isinstance(a, sp.MatrixBase) or isinstance(b, sp.MatrixBase):
        a, b = sp.Matrix(a), sp.Matrix(b)
        return f"өлшемі әртүрлі: {a.shape} және {b.shape}" if a.shape != b.shape else same(list(a), list(b), dom, tol)
    if isinstance(a, sp.Set) or isinstance(b, sp.Set):
        return None if a == b else f"{a} ≠ {b}"
    a, b = sp.sympify(a), sp.sympify(b)
    if isinstance(a, (sp.logic.boolalg.BooleanAtom,)) or isinstance(b, (sp.logic.boolalg.BooleanAtom,)):
        return None if bool(a) == bool(b) else f"{a} ≠ {b}"
    names = sorted(a.free_symbols | b.free_symbols, key=lambda s: s.name)
    cx = a.has(I) or b.has(I) or not names
    good = 0
    for p in _points(names, dom) if names else [{}]:
        try:
            p1 = num(a, p)
        except ValueError:
            p1 = None
        try:
            p2 = num(b, p)
        except ValueError:
            p2 = None
        if p1 is None or p2 is None:
            if not names:
                return f"мәні жоқ: {a if p1 is None else b}"
            continue
        if not cx and not (_real(p1) and _real(p2)):
            if _real(p1) != _real(p2):
                return f"{_at(p)} нүктесінде бірі нақты, бірі нақты емес: {p1:.6g} және {p2:.6g}; анықталу облысы болса, үшінші мүше ретінде бер: (сол, оң, (0, 3))"
            continue
        if abs(p1 - p2) > tol * max(1.0, abs(p1), abs(p2)):
            h1, h2 = (complex(sp.sympify(w).subs({s: sp.Float(repr(q), 40) for s, q in p.items()}).evalf(30)) for w in (a, b))   # екі еселік дәлдік жетпеуі мүмкін
            if abs(h1 - h2) > tol * max(1.0, abs(h1), abs(h2)):
                return f"{_at(p)}{_show(p1)} ≠ {_show(p2)}"
        good += 1
    if names and good < 4:
        return "салыстыруға жарамды нүкте аз: үшінші мүше ретінде аралық бер, мысалы (сол, оң, (1, 3))"
    return None


def _show(w):
    return f"{w.real:.9g}" if _real(w) else f"{w:.9g}"


def _at(p):
    return ", ".join(f"{s}={q:.4g}" for s, q in p.items()) + ": " if p else ""


# ---------------------------------------------------------------- сандық бақылау: интеграл, шек, қосынды
class About(float):
    """Жуық мән: same() оны 1e-6 дәлдікпен салыстырады."""


def nint(f, *lims):
    """Анықталған (еселі) интегралдың жуық мәні, verify жұбына: nint(x**2, (x, 0, 1)); nint(x*y, (y, 0, x), (x, 0, 1)) - ішкісі бірінші.
    Шексіз шек пен шеттегі ерекшелік те бола алады (tanh-sinh)."""
    f = sp.sympify(f)
    if len(lims) == 1 and f.free_symbols <= {lims[0][0]}:
        import mpmath as mp
        s, a, b = lims[0]
        g = sp.lambdify(s, f, "mpmath")
        a, b = (mp.mpf("inf") * (1 if e == oo else -1) if e in (oo, -oo) else mp.mpf(sp.N(e, 20)) for e in map(sp.sympify, (a, b)))
        with mp.workdps(20):
            return About(mp.quad(g, [a, (a + b) / 2, b] if mp.isfinite(a) and mp.isfinite(b) else [a, b]))
    xs, ws = _gauss(24)

    def go(i, env):
        if i < 0:
            return num(f, env)
        s, a, b = lims[i]
        lo, hi = num(a, env).real, num(b, env).real
        return sum(w * go(i - 1, {**env, s: lo + (hi - lo) * p}) for p, w in zip(xs, ws)) * (hi - lo)
    return About(go(len(lims) - 1, {}).real)


_GL = {}


def _gauss(m):
    if m not in _GL:
        import math
        xs, ws = [], []
        for i in range(m):
            c = math.cos(math.pi * (i + 0.75) / (m + 0.5))
            for _ in range(60):
                p0, p1 = 1.0, c
                for j in range(2, m + 1):
                    p0, p1 = p1, ((2 * j - 1) * c * p1 - (j - 1) * p0) / j
                d = m * (c * p1 - p0) / (c * c - 1)
                c -= p1 / d
            xs.append((1 - c) / 2)
            ws.append(1 / ((1 - c * c) * d * d))
        _GL[m] = xs, ws
    return _GL[m]


def near(f, var, a, side=0):
    """Шектің сандық мәні (Ричардсон): verify=[(L, near(f, x, 0))] - салыстыру дәлдігі 1e-6. a = oo, -oo бола алады; side = 1 оң жақ, -1 сол жақ."""
    f, a = sp.sympify(f), sp.sympify(a)
    import mpmath as mp
    g = sp.lambdify(var, f, "mpmath")
    with mp.workdps(60):
        def at(h):
            if a in (oo, -oo):
                return g((1 if a == oo else -1) / h)
            c = mp.mpf(sp.N(a, 60))
            return g(c + (side or 1) * h) if side else (g(c + h) + g(c - h)) / 2
        h = mp.mpf(1) / 64
        row = [at(h / 2 ** i) for i in range(12)]
        p = 1
        while len(row) > 1:
            row = [(2 ** p * row[i + 1] - row[i]) / (2 ** p - 1) for i in range(len(row) - 1)]
            p += 1
        return About(mp.re(row[0]))


# ---------------------------------------------------------------- тапсырманың бөліктері
class Bad(str):
    """«Қатесін тап»: қате жол. Trap([r"…", Bad(r"…"), r"…"], why="…")."""


class Trap:
    """«Қатесін тап»: шындыққа ұқсайтын қате шешім. Дәл бір жол Bad(…) болады, одан кейінгі жолдар сол қатені жалғастырады.
    q - есептің шарты (мәтін), why - қатенің түсіндірмесі, claim=(қате мән, дұрыс мән) - қате жол шынымен қате екенін тексеретін жұп."""

    def __init__(self, steps, why, q="", claim=None):
        self.steps, self.why, self.q, self.claim = list(steps), why, q, claim


class Ask:
    """Қадам алдындағы шағын сұрақ. Ask("Сұрақ?", ["дұрысы", "қате", "қате"], "түсіндірме") не Ask("Сұрақ?", Key("num", a=…), "түсіндірме")."""

    def __init__(self, q, opts, why=""):
        self.q, self.why = q, why
        self.key = opts if isinstance(opts, Key) else None
        self.opts = None if self.key else list(opts)


class Step:
    """Бір қадам. h - тақырыбы (не істейміз), lines - TeX жолдары мен сөйлемдер (сөйлем: ішінде кирилл не $…$ бар жол),
    why - неге бұлай, ask - алдындағы сұрақ."""
    check = False

    def __init__(self, h, lines, why="", ask=None):
        self.h, self.why, self.ask = h, why, ask
        self.lines = [lines] if isinstance(lines, str) else list(lines)


class Check(Step):
    """Соңғы қадам - тексеру: осы нұсқаның сандарымен шын бақылау. Check([…], "…", h="Тексереміз: түбірді қоямыз")."""
    check = True

    def __init__(self, lines, why="", h="Тексереміз", ask=None):
        super().__init__(h, lines, why, ask)


KEY_OPTS = {
    "num": {"round", "tol", "form"}, "cnum": set(), "expr": {"vars", "dom", "form"}, "anti": {"f", "vars", "dom"}, "eq": {"vars", "dom"}, "ode": {"eq", "fn", "var", "dom", "order"},
    "set": {"param"}, "cset": set(), "vec": {"vars", "dom", "prop"}, "matrix": {"vars", "dom"}, "interval": set(), "choice": {"opts"}}


class Key:
    """Жауап өрісі: Key(түрі, a=дұрыс жауап, label="$x_1$", …). Түрлері мен параметрлері KEY_OPTS ішінде, толығы docs/MATH-TALDAU.md.
    miss=[(қате жауап, "кеңес"), …] - жиі қатеге дәл сөз; wrong=[…] - тексеруші қайтаруы тиіс қосымша жауаптар."""

    def __init__(self, kind, a, label="", miss=(), wrong=(), **o):
        if kind not in KEY_OPTS:
            raise KitError(f'Key("{kind}"): мұндай түр жоқ; бары: {", ".join(KEY_OPTS)}')
        bad = set(o) - KEY_OPTS[kind]
        if bad:
            raise KitError(f'Key("{kind}"): артық параметр {", ".join(sorted(bad))}; рұқсат: {", ".join(sorted(KEY_OPTS[kind])) or "жоқ"}, label, miss, wrong')
        for need in {"anti": ["f"], "ode": ["eq"], "choice": ["opts"]}.get(kind, []):
            if need not in o:
                raise KitError(f'Key("{kind}"): {need}=… міндетті')
        if o.get("form") not in (None, "simple", "factor", "expand"):
            raise KitError(f'Key("{kind}"): form="{o["form"]}" белгісіз; бары: simple, factor, expand')
        if kind == "choice" and (a not in o["opts"] or len(set(o["opts"])) != len(o["opts"]) or len(o["opts"]) < 2):
            raise KitError(f'Key("choice"): a=«{a}» opts тізімінде болуы керек, нұсқалары әртүрлі болсын: {o["opts"]}')
        self.kind, self.a, self.label, self.miss, self.wrong, self.o = kind, a, label, list(miss), list(wrong), o


class Task:
    """Бір нұсқа. q - шарты (мәтін, $…$ бола алады), tex - шарттың жеке тұрған формуласы, steps - 4-9 қадам (соңғысы Check),
    keys - 1-4 жауап өрісі, ans - көрсетілетін жауап (TeX не sympy; берілмесе, кілттерден құралады), verify - [(сол, оң)] не [(сол, оң, аралық)],
    big=True - үлкен сандар әдейі (әйтпесе 6 таңбалы сан қате саналады)."""

    def __init__(self, q, steps, keys, tex="", ans=None, verify=(), big=False):
        self.q, self.steps, self.ans, self.verify, self.big = q, list(steps), ans, list(verify), big
        self.tex = tex if isinstance(tex, str) else T(tex)
        self.keys = [keys] if isinstance(keys, Key) else list(keys)


class Type:
    def __init__(self, fn, **o):
        self.fn = fn
        self.__dict__.update(o)


class Chapter:
    """Тарау. weeks - байланысты сабақтар (math/lectures/week-N.html); lead - 1-2 сөйлем; order - хабтағы орны (әдепкіде сабақ нөмірі)."""

    def __init__(self, slug, title, lead, weeks, order=None):
        if not re.fullmatch(r"[a-z][a-z0-9]{2,19}", slug):
            raise KitError(f"slug «{slug}»: тек латын кіші әріптер мен цифр, 3-20 таңба")
        self.slug, self.title, self.lead, self.weeks = slug, title, lead, list(weeks)
        self.order = min(self.weeks) if order is None else order
        self.types = []

    def type(self, id, title, when, plan, formulas, methods, trap, level=1, weeks=None):
        """Есеп түрі. when - «Қалай танимыз», plan - 3-6 қысқа нұсқау, formulas - 1-4 TeX, methods - 3-4 тәсіл аты (біріншісі дұрыс)."""
        if not re.fullmatch(r"[a-z][a-z0-9]{2,19}", id):
            raise KitError(f"{self.slug}: түрдің id-і «{id}»: тек латын кіші әріптер мен цифр, 3-20 таңба")
        if id in {t_.id for t_ in self.types} | {"tasil", "bakylau", "paraq", "main"}:
            raise KitError(f"{self.slug}: «{id}» id-і бос емес")

        def deco(fn):
            self.types.append(Type(fn, id=id, title=title, when=when, plan=list(plan), formulas=[formulas] if isinstance(formulas, str) else list(formulas),
                                   methods=list(methods), trap=trap, level=level, weeks=list(weeks or self.weeks[:3])))
            return fn
        return deco


__all__ = [s for s in dir() if not s.startswith("_") and s not in ("hashlib", "re", "sys", "sp", "KEY_OPTS", "Type", "VARIANTS", "LEVELS", "TexError", "base_", "factor_", "coef", "signed", "Redo", "R", "num", "KitError", "split_math", "Tx", "About")]
