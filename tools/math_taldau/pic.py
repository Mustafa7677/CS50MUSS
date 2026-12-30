# © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама (LICENSE-PROPRIETARY.md, COPYRIGHT.md).
"""«Есептің суреті»: тарау авторы есептің өз sympy объектілерінен 1-3 жолмен сурет құрайды. Нұсқаулық: docs/MATH-TALDAU-SURET.md.

    Pic("plane", area(x, f, g, (a, b)), exact=S, cap="Боялған фигураны жіңішке жолақтарға бөл: жолақ көбейген сайын қосындысы ауданға жақындайды.")

Ортақ параметрлер (әр бөлікте): label="…" (TeX не «мәтін $…$»), c="main|two|three|four|ink|soft" (рөлдік түс), dash=True,
name="a" - қабаттың аты: Step(see="a") оны белгілейді; late="a" - қабат тек Step(see="a") ашылғанда көрінеді (жауапты алдын ала айтып қоятын бөлік).
Браузер жағы: assets/js/math-taldau-pic.js. Басқа түрлер: pic_b.py, pic3d.py.
"""
import importlib
import math
import re

import sympy as sp

import _lint
from _tex import T, TexError, num, src

ROLES = ("main", "two", "three", "four", "ink", "soft", "ok", "bad", "gold")
KINDS = {}


class PicError(Exception):
    """Суретті құруға болмайды: хабары тікелей авторға арналған."""


# ---------------------------------------------------------------- түрлендіру: sympy -> браузер дерегі
def val(e, what="сан"):
    """Нақты тұрақты -> сан (float не int). Комплекс не айнымалысы бар болса - қате."""
    if isinstance(e, (int, float)) and not isinstance(e, bool):
        w = complex(e)
    else:
        try:
            w = num(e)
        except (ValueError, TypeError, sp.SympifyError) as x:
            raise PicError(f"{what}: «{e}» нақты санға айналмады ({x})") from None
    if abs(w.imag) > 1e-9 * max(1, abs(w)):
        raise PicError(f"{what}: нақты сан керек, ал мұнда {e}")
    if not math.isfinite(w.real):
        raise PicError(f"{what}: шексіз мән ({e})")
    v = float(f"{w.real:.10g}")
    return int(v) if v == int(v) and abs(v) < 1e15 else v


def real(e):
    """Тақ дәрежелі түбір теріс санда да нақты: браузердегі root(3, x) сияқты."""
    e = sp.sympify(e)
    odd = lambda q: q.is_Pow and q.exp.is_Rational and q.exp.q % 2 == 1 and q.exp.q > 1 and abs(q.exp.p) == 1 and not q.base.is_nonnegative
    return e.replace(odd, lambda q: sp.sign(q.base) * sp.Abs(q.base) ** q.exp) if e.has(sp.Pow) else e


def js(e):
    """src() + min, max: браузер парсерінің жолы."""
    got = {}

    def put(q):
        s = sp.Symbol(f"zz{len(got)}")
        got[s.name] = f"{'min' if isinstance(q, sp.Min) else 'max'}({','.join(js(a) for a in q.args)})"
        return s
    s = src(e.replace(lambda q: isinstance(q, (sp.Min, sp.Max)), put) if e.has(sp.Min, sp.Max) else e)
    for name, t in got.items():
        s = s.replace(name, t)
    return s


def expr(e, vs, what="өрнек"):
    """sympy өрнегі -> браузер парсерінің жолы. vs - рұқсат етілген айнымалылар (None - тексерілмейді). Piecewise тізім болып шығады."""
    e = sp.sympify(e)
    if vs is not None:
        vs = vs if isinstance(vs, (list, tuple, set)) else [vs]
        alien = sorted(str(s) for s in e.free_symbols - set(vs))
        if alien:
            raise PicError(f"{what}: «{T(e)}» өрнегінде артық айнымалы бар: {', '.join(alien)}; рұқсат: {', '.join(map(str, vs)) or 'ешқайсысы'}")
    if e.has(sp.zoo, sp.nan) or e.has(sp.I):
        raise PicError(f"{what}: «{e}» нақты функция емес")
    try:
        if isinstance(e, sp.Piecewise):
            return [[js(f), "" if c in (True, sp.true) else cond(c, vs, what)] for f, c in e.args]
        s = js(e)
        return val(e, what) if not e.free_symbols and len(s) > 12 else s
    except TexError as x:
        raise PicError(f"{what}: {x}") from None


def cond(c, vs=None, what="шарт"):
    """Теңсіздік не олардың қиылысуы -> «x<1 && y>=0»."""
    if isinstance(c, (list, tuple)):
        return " && ".join(cond(q, vs, what) for q in c)
    if isinstance(c, sp.And):
        return " && ".join(cond(q, vs, what) for q in sorted(c.args, key=str))
    if isinstance(c, sp.Or):
        return "(" + " || ".join(cond(q, vs, what) for q in sorted(c.args, key=str)) + ")"
    if not isinstance(c, sp.core.relational.Relational) or c.rel_op not in ("<", "<=", ">", ">="):
        raise PicError(f"{what}: теңсіздік керек (мысалы, x + y <= 2), ал мұнда {c}")
    return f"{expr(c.lhs, vs, what)}{c.rel_op}{expr(c.rhs, vs, what)}"


def pair(p, what="нүкте"):
    """Нүкте не вектор: (x, y), Matrix([x, y]) не комплекс сан a + bi."""
    if isinstance(p, sp.MatrixBase):
        p = list(p)
    if isinstance(p, (tuple, list, sp.Tuple)):
        if len(p) != 2:
            raise PicError(f"{what}: екі координата керек, ал мұнда {len(p)}: {tuple(p)}")
        return [val(p[0], what), val(p[1], what)]
    try:
        w = num(p)
    except (ValueError, TypeError) as x:
        raise PicError(f"{what}: (x, y) не комплекс сан керек, ал мұнда {p} ({x})") from None
    return [val(round(w.real, 12), what), val(round(w.imag, 12), what)]


def span(r, what="аралық"):
    """(a, b) -> [a, b], a < b."""
    if not isinstance(r, (tuple, list, sp.Tuple)) or len(r) != 2:
        raise PicError(f"{what}: (a, b) түрінде бер, ал мұнда {r}")
    a, b = val(r[0], what), val(r[1], what)
    if not a < b:
        raise PicError(f"{what}: сол ұшы оң ұшынан кіші болуы керек: ({r[0]}, {r[1]})")
    return [a, b]


def tag(s, what="label"):
    """Белгінің жазуы: sympy объектісі -> TeX; мәтін болса, ережемен тексеріледі."""
    if s is None or s == "":
        return None
    s = s if isinstance(s, str) else T(s)
    bad = _lint.text(s) if _lint.is_text(s) else _lint.tex(s)
    if bad:
        raise PicError(f"{what} «{s}»: {bad[0]}")
    return s


def at(e, var, v=None):
    """Өрнектің нақты мәні; жоқ болса None. at(f, x, 2) не at(f, {x: 2, y: 3})."""
    env = dict(var) if isinstance(var, dict) else {var: v}
    if e.has(sp.Piecewise):
        e = e.subs({k: sp.Float(q, 20) for k, q in env.items()})
        if e.has(sp.nan):
            return None
        env = {}
    try:
        w = num(e, env)
    except (ValueError, TypeError, OverflowError):
        return None
    return w.real if abs(w.imag) < 1e-9 * max(1, abs(w)) else None


def role(c):
    if c is not None and c not in ROLES:
        raise PicError(f'c="{c}": мұндай рөл жоқ; бары: {", ".join(ROLES)}')
    return c


def layer(s, what="name"):
    if s is not None and not re.fullmatch(r"[a-z][a-z0-9]{0,15}", str(s)):
        raise PicError(f"{what}=«{s}»: қабат атауы латынша кіші әріппен басталып, 16 таңбадан аспауы керек")
    return s


class Box:
    """Терезе есептегіш: суретке кіретін нүктелердің шегі."""

    def __init__(self):
        self.x, self.y = [], []

    def add(self, x=None, y=None):
        if x is not None and math.isfinite(x):
            self.x.append(float(x))
        if y is not None and math.isfinite(y):
            self.y.append(float(y))
        return self

    def __ior__(self, o):
        self.x += o.x
        self.y += o.y
        return self

    def win(self, pad=0.1, zero=True, equal=False):
        """[x0, x1, y0, y1]: шегі + жиек; zero - координаталар осі жақын болса, ол да көрінеді."""
        def one(v, d):
            a, b = (min(v), max(v)) if v else (-d, d)
            if b - a < 1e-9:
                a, b = a - 1, b + 1
            w = b - a
            if zero and 0 < a <= 1.2 * w:
                a = 0.0
            if zero and 0 > b >= -1.2 * w:
                b = 0.0
            w = b - a
            return a - pad * w, b + pad * w
        (a, b), (c, d) = one(self.x, 4), one(self.y, 3)
        if equal:                                            # екі өлшемі тым өзгеше болмасын
            w, q = b - a, d - c
            if q < 0.35 * w:
                c, d = c - (0.35 * w - q) / 2, d + (0.35 * w - q) / 2
            elif w < 0.6 * q:
                a, b = a - (0.6 * q - w) / 2, b + (0.6 * q - w) / 2
        return [float(f"{v:.4g}") for v in (a, b, c, d)]


class Item:
    """Суреттің бір бөлігі: айнымалы түр + дерегі. Авторға арналған функциялар (area, curve, point …) осыны қайтарады."""

    def __init__(self, typ, d=None, box=None, label=None, name=None, late=None, c=None, dash=None, **more):
        if more:
            raise PicError(f"{typ}(…): артық параметр {', '.join(sorted(more))}; ортақ параметрлер: label, c, dash, name, late")
        if name and late:
            raise PicError(f"{typ}(…): name мен late бірге берілмейді: late қабаты өз атымен белгіленеді")
        self.typ, self.box = typ, box or Box()
        self.name, self.late = layer(name), layer(late, "late")
        self.d = {"t": typ, **(d or {})}
        for key, v in (("l", tag(label, f"{typ}(label=…)")), ("n", name or late), ("c", role(c)), ("dash", dash and (dash if isinstance(dash, str) else 1))):
            if v:
                self.d[key] = v


# ---------------------------------------------------------------- түрлердің негізі
class Kind:
    """Сурет түрінің Python жағы: build() браузерге кететін сөздікті қайтарады, truth() - суреттің өлшемі жинақталуы тиіс сан (болмаса None).
    self.items - позициялық аргументтер, self.o - параметрлер (OPTS әдепкі мәндерімен толтырылған), self.box - терезе есептегіш, self.fail("себебі")."""
    OPTS = {}                                                # рұқсат етілген параметрлер мен әдепкі мәндері
    ITEMS = None                                             # рұқсат етілген Item түрлері; None - Item қабылданбайды
    EQUAL = False                                            # екі осьтің масштабы бірдей

    def __init__(self, pic, items, opts):
        extra = set(opts) - set(self.OPTS)
        if extra:
            self.fail(f"артық параметр {', '.join(sorted(extra))}; рұқсат: {', '.join(sorted(self.OPTS)) or 'жоқ'}, cap, win, exact")
        self.pic, self.o, self.box = pic, {**self.OPTS, **opts}, Box()
        flat = []
        for it in items:                                     # тізім берілсе де болады
            flat += list(it) if isinstance(it, (list, tuple)) and it and all(isinstance(q, Item) for q in it) else [it]
        self.items = flat
        if self.ITEMS is not None:
            for i, it in enumerate(flat, 1):
                if not isinstance(it, Item):
                    self.fail(f"{i}-бөлігі түсініксіз: {type(it).__name__} ({it}); {', '.join(sorted(self.ITEMS))} функцияларының бірін қолдан")
                if it.typ not in self.ITEMS:
                    self.fail(f"{it.typ}(…) бұл түрге жарамайды; рұқсат: {', '.join(sorted(self.ITEMS))}")
                self.box |= it.box

    @classmethod
    def fail(cls, msg):
        raise PicError(f'Pic("{cls.kind}"): {msg}')

    def build(self):
        raise NotImplementedError

    def truth(self):
        return None

    def window(self, **kw):
        return self.box.win(equal=self.EQUAL, **kw)


def kind(name):
    """@kind("plane") class Plane(Kind): … - түрді тіркеу."""
    def deco(cls):
        cls.kind = name
        KINDS[name] = cls
        return cls
    return deco


MORE = ("pic_b", "pic3d")                                    # басқа топтардың модульдері


def load():
    """Барлық түрді тіркеу; қайтарады: авторға арналған функциялар {аты: объект}."""
    out = {s: globals()[s] for s in __all__}
    for m in MORE:
        try:
            mod = importlib.import_module(m)
        except ModuleNotFoundError as e:
            if e.name != m:
                raise
            continue
        dup = sorted(set(getattr(mod, "__all__", ())) & set(out))
        if dup:
            raise RuntimeError(f"{m}.py: {', '.join(dup)} атауы басқа модульде бар, басқаша ата")
        out.update({s: getattr(mod, s) for s in getattr(mod, "__all__", ())})
    return out


class Pic:
    """Есептің суреті: Pic(түрі, бөліктері…, cap="не көру керек", win=(x0, x1, y0, y1), exact=дәл жауап, …түрдің өз параметрлері).
    exact берілсе, суреттен өлшенген сан соған жинақталатыны тексеріледі, ал өзі экранда есеп шығарылғаннан кейін ғана шығады."""

    def __init__(self, kind, *items, cap="", win=None, exact=None, **opts):
        if kind not in KINDS:
            load()
        if kind not in KINDS:
            raise PicError(f'Pic("{kind}"): мұндай түр жоқ; бары: {", ".join(sorted(KINDS))}')
        self.kind, self.cap = kind, cap
        cls = KINDS[kind]
        bad = _lint.text(cap) if cap else ["cap=… керек: суреттен не көру керегін бір-екі сөйлеммен айт"]
        if not bad and not 20 <= len(cap) <= 260:
            bad = [f"cap ұзындығы {len(cap)} таңба, ал 20-260 болуы керек"]
        if not bad and cap[-1] not in ".!?":
            bad = ["cap нүктемен аяқталуы керек"]
        if bad:
            cls.fail(f"cap: {bad[0]}")
        self.want = None if exact is None or exact in (sp.oo, -sp.oo) else val(exact, "exact")
        self.body = cls(self, items, opts)
        d = {"k": kind, "cap": cap}
        d.update(self.body.build())
        if win is not None:
            if len(win) != 4 or not (val(win[0]) < val(win[1]) and val(win[2]) < val(win[3])):
                cls.fail(f"win=(x0, x1, y0, y1) болуы керек, x0 < x1, y0 < y1; ал мұнда {win}")
            d["win"] = [val(v) for v in win]
        if self.body.EQUAL and "win" in d:
            d["eq"] = 1
        late = sorted({i.late for i in self.body.items if isinstance(i, Item) and i.late} | set(d.pop("late", [])))
        if late:
            d["late"] = late
        self.late = set(late)
        self.layers = self.late | {i.name for i in self.body.items if isinstance(i, Item) and i.name} | set(d.pop("layers", []))
        real = self.body.truth()
        if exact is None:
            if real is not None and math.isfinite(real):
                d["ex"] = {"v": val(real, "өлшем")}
        elif real is None:
            cls.fail("бұл суретте өлшенетін шама жоқ, exact керек емес")
        elif not math.isfinite(real) or exact in (sp.oo, -sp.oo):
            if math.isfinite(real) or exact not in (sp.oo, -sp.oo) or (real > 0) != (exact == sp.oo):
                cls.fail(f"суреттегі шама {'шексіз өседі (жинақталмайды)' if not math.isfinite(real) else f'{real:.6g}'}, ал exact={exact}")
            d["ex"] = {"v": None, "t": T(exact)}
        else:
            if abs(real - self.want) > 1e-5 * max(1, abs(self.want)):
                cls.fail(f"суреттегі шама {real:.6g}, ал exact={self.want:.6g}: функцияны, шектерін не жауапты тексер")
            d["ex"] = {"v": self.want, "t": T(sp.sympify(exact))}
        self._d = d

    def data(self):
        """Браузерге кететін дерек (JSON)."""
        return self._d


__all__ = ["Pic", "PicError"]


# ================================================================ plane: жазықтық
def _pt(p, what):
    """Нүкте: (x, y), Matrix, комплекс сан; параметрі (knob) болса да жарайды. -> (JSON, sympy жұбы, комплекс пе)."""
    if isinstance(p, sp.MatrixBase):
        p = tuple(p)
    if isinstance(p, (tuple, list, sp.Tuple)):
        if len(p) != 2:
            raise PicError(f"{what}: екі координата керек, ал мұнда {len(p)}: {tuple(p)}")
        z, cx = tuple(sp.sympify(q) for q in p), False
        if any(q.has(sp.I) for q in z):
            raise PicError(f"{what}: координата нақты сан болуы керек, ал мұнда {p}")
    else:
        e = sp.sympify(p)
        if isinstance(e, sp.logic.boolalg.Boolean) or not isinstance(e, sp.Expr):
            raise PicError(f"{what}: (x, y) не комплекс сан керек, ал мұнда {p}")
        z, cx = e.expand(complex=True).as_real_imag() if e.free_symbols else tuple(sp.Float(v, 15) for v in pair(e, what)), True
    return [expr(q, None, what) if q.free_symbols else val(q, what) for q in z], z, cx


def _syms(*es):
    out = set()
    for e in es:
        out |= set().union(*(_syms(q) for q in e)) if isinstance(e, (tuple, list)) else getattr(e, "free_symbols", set())
    return out


def _it(typ, d, o, see=(), free=(), cx=False, **box):
    """Item + терезе есептегіштері. see: [(x, y)] нүктелер; free: параметр болуы мүмкін айнымалылар."""
    it = Item(typ, d, None, **o)
    it.see, it.free, it.cx, it.runs, it.real, it.eq = list(see), set(free), cx, [], None, False
    return it


class polar:
    """Полярлық қисық: curve(polar(2*cos(t)), (t, 0, pi)), length(polar(…), (t, a, b))."""

    def __init__(self, r):
        self.r = sp.sympify(r)


def _track(f, r, what, need=True):
    """Қисықтың сипаттамасы: f(x) | (X(t), Y(t)) | polar(r(φ)) және аралығы. -> (JSON, айнымалы, (fx, fy), a, b)."""
    kind_ = "polar" if isinstance(f, polar) else "xy" if isinstance(f, (tuple, list, sp.MatrixBase, sp.Tuple)) else "f"
    es = [f.r] if kind_ == "polar" else [sp.sympify(q) for q in f] if kind_ == "xy" else [sp.sympify(f)]
    if kind_ == "xy" and len(es) != 2:
        raise PicError(f"{what}: (X(t), Y(t)) екі функция керек, ал мұнда {len(es)}")
    free = _syms(*es)
    v = None
    if r is not None and len(r) == 3:
        v, r = r[0], (r[1], r[2])
        if not isinstance(v, sp.Symbol):
            raise PicError(f"{what}: аралық (t, a, b) түрінде: бірінші орында айнымалы тұрады, ал мұнда {v}")
    if v is None:
        by = {str(s): s for s in free}
        v = by.get("x") or by.get("y") or (next(iter(free)) if len(free) == 1 else None) if kind_ == "f" or len(free) == 1 else None
        if v is None:
            if free:
                raise PicError(f"{what}: айнымалысы қайсы: {', '.join(sorted(by))}? Аралықты (t, a, b) түрінде бер")
            v = sp.Symbol("x", real=True)
    if r is None and need:
        raise PicError(f"{what}: аралығы керек: ({v}, a, b)")
    a, b = span(r, f"{what}: аралығы") if r is not None else (None, None)
    d = {"v": str(v), **({"a": a, "b": b} if r is not None else {})}
    if kind_ == "polar":
        d["r"], xy = expr(es[0], None, what), (es[0] * sp.cos(v), es[0] * sp.sin(v))
    elif kind_ == "xy":
        d["x"], d["y"], xy = expr(es[0], None, what), expr(es[1], None, what), tuple(es)
    else:
        d["f"], xy = expr(es[0], None, what), (es[0], v) if str(v) == "y" else (v, es[0])
    return d, v, xy, a, b, free - {v}


def _poles(f, v, a, b, m=600):
    """Функция шексіздікке кететін не мәні жоқ ішкі нүкте; жоқ болса None."""
    g = lambda s: at(f, v, s)
    vs = [(a + (b - a) * (i + 0.5) / m, g(a + (b - a) * (i + 0.5) / m)) for i in range(m)]
    for s, w in vs:
        if w is None:
            return s
    mid = sorted(abs(w) for _, w in vs)[m // 2]
    for (p, u), (q, w), (r, z) in zip(vs, vs[1:], vs[2:]):
        if abs(w) >= abs(u) and abs(w) >= abs(z) and abs(w) > 20 * mid + 1e-9:
            lo, hi = p, r
            for _ in range(70):
                x1, x2 = lo + (hi - lo) / 3, hi - (hi - lo) / 3
                y1, y2 = g(x1), g(x2)
                if y1 is None or y2 is None:
                    return (lo + hi) / 2
                lo, hi = (lo, x2) if abs(y1) > abs(y2) else (x1, hi)
            top = g((lo + hi) / 2)
            if top is None or abs(top) > 1e6 * (1 + mid):
                return (lo + hi) / 2
    return None


def _wild(f, v, a, to):
    """a шетінде (to жағынан) функция шексіздікке ұмтыла ма."""
    w = [at(f, v, a + (to - a) * q) for q in (1e-4, 1e-7, 1e-10)]
    if None in w:
        return True
    p, q = abs(w[1] - w[0]), abs(w[2] - w[1])
    return q > 1e-6 * (1 + abs(w[0])) and q > 0.5 * p


def _dots(f, v, a, b):
    """Бөлікті функцияның үзілген жерлері мен жойылатын үзілістер: [[x, y, бос па]]."""
    out = []
    pts = set()
    if isinstance(f, sp.Piecewise):
        for _, c in f.args:
            for rel in getattr(c, "atoms", lambda *_: set())(sp.core.relational.Relational):
                pts |= {q for q in sp.solve(rel.lhs - rel.rhs, v) if q.is_real}
    else:
        den = sp.denom(sp.together(f))
        if den.has(v):
            try:
                pts |= {q for q in sp.solve(den, v) if q.is_real}
            except NotImplementedError:
                pass
    for q in pts:
        x = val(q)
        if a is not None and not a - 1e-9 <= x <= b + 1e-9:
            continue
        d = 1e-7 * (1 + abs(x))
        w, l, r = at(f, v, x), at(f, v, x - d), at(f, v, x + d)
        if isinstance(f, sp.Piecewise) or w is None or w != w:
            exact = at(f, v, q) if w is None else w
            for z in {None if l is None else round(l, 5), None if r is None else round(r, 5)} - {None}:
                if abs(z) < 1e5 and (exact is None or abs(z - exact) > 1e-4) and (exact is None and l is not None and r is not None and abs(l - r) < 1e-4 or isinstance(f, sp.Piecewise)):
                    out.append([val(q), val(float(f"{z:.6g}")), 1])
            if exact is not None and isinstance(f, sp.Piecewise) and (l is None or r is None or abs(l - r) > 1e-4 or abs(l - exact) > 1e-4):
                out.append([val(q), val(float(f"{exact:.6g}")), 0])
    return out


# ---- қисықтар мен фигуралар
def curve(f, r=None, run=False, dir=False, **o):
    """Қисық: curve(x**2); curve(y**2) - x=g(y); curve(Eq(x**2 + y**2, 4)); curve((cos(t), sin(t)), (t, 0, 2*pi)); curve(polar(1 + cos(t)), (t, 0, 2*pi)).
    r=(a, b) - тек осы аралықта; run=True - бойымен нүкте жүреді (параметрлік пен полярлыққа); dir=True - бағытын жебе көрсетеді."""
    if isinstance(f, sp.Equality):
        x_, y_ = _xy(f)
        if f.lhs == y_ and not f.rhs.has(y_):
            f = f.rhs
        elif f.lhs == x_ and not f.rhs.has(x_) and f.rhs.has(y_):
            f = f.rhs
        else:
            F = f.lhs - f.rhs
            if not F.has(x_) and not F.has(y_):
                raise PicError(f"curve(): «{T(f)}» теңдеуінде x пен y жоқ")
            P = sp.Poly(F, x_, y_) if F.is_polynomial(x_, y_) else None
            if P is not None and P.total_degree() <= 1:
                return line(f, **o)
            it = _it("imp", {"f": expr(F, None, "curve()")}, o, free=_syms(F) - {x_, y_})
            it.F = (F, x_, y_)
            return it
    if isinstance(f, bool) or f in (sp.true, sp.false):
        raise PicError("curve(): теңдеу бірден ақиқат не жалған болып шықты; Eq(…) екі жағын тексер")
    par = isinstance(f, (polar, tuple, list, sp.MatrixBase, sp.Tuple))
    d, v, xy, a, b, free = _track(f, r, "curve()", need=par)
    if par:
        it = _it("par", {**d, **({"run": 1} if run else {}), **({"dir": 1} if dir else {})}, o, free=free)
        it.eq = True
    else:
        if run or dir:
            raise PicError("curve(): run мен dir параметрлік не полярлық қисыққа арналған; мұнда нүктені қолмен жылжытуға болады")
        f = sp.sympify(f)
        q = [] if free else _dots(f, v, a, b)
        it = _it("curve", {**d, **({"dots": q} if q else {})}, o, free=free)
        it.f, it.v = f, v
        it.see = [(p[0], p[1]) for p in q]
    if a is not None:
        it.runs = [(xy, v, a, b)]
    return it


def _xy(*es):
    """Өрнектегі x пен y таңбалары (автордың өз символдары)."""
    by = {str(s): s for s in _syms(*es)}
    return by.get("x", sp.Symbol("x", real=True)), by.get("y", sp.Symbol("y", real=True))


def line(p, q=None, **o):
    """Түзу: line(A, B) екі нүктеден; line(Eq(2*x + 3*y, 6)); line(2*x + 1)."""
    if q is not None:
        (_, (a, b), _), (_, (c, d), _) = _pt(p, "line()"), _pt(q, "line()")
        if a == c and b == d:
            raise PicError("line(): екі нүкте бірдей")
        e, see = (d - b, a - c, b * c - a * d), [(a, b), (c, d)]
    else:
        x_, y_ = _xy(p)
        F = sp.expand(p.lhs - p.rhs if isinstance(p, sp.Equality) else y_ - sp.sympify(p))
        try:
            P = sp.Poly(F, x_, y_)
        except sp.PolynomialError:
            P = None
        if P is None or P.total_degree() != 1:
            raise PicError(f"line(): «{T(p)}» түзу емес; қисық болса, curve(…) қолдан")
        e = (P.coeff_monomial(x_), P.coeff_monomial(y_), P.coeff_monomial(1))
        see = [(-e[2] / e[0], 0)] if e[0] != 0 and not e[0].free_symbols else []
        see += [(0, -e[2] / e[1])] if e[1] != 0 and not e[1].free_symbols else []
    return _it("line", {"e": [expr(v, None, "line()") if _syms(v) else val(v, "line()") for v in e]}, o, see=see, free=_syms(*e))


def asym(x=None, y=None, **o):
    """Асимптота: asym(x=2), asym(y=x/2 + 1). Суреттегі қисық шынымен соған ұмтылатыны тексеріледі."""
    if (x is None) == (y is None):
        raise PicError("asym(): x=2 не y=2*x+1 түрінде біреуін ғана бер")
    X, Y = sp.Symbol("x", real=True), sp.Symbol("y", real=True)
    if y is not None:
        X, Y = _xy(sp.sympify(y))
    o.setdefault("label", "x=" + T(sp.sympify(x)) if x is not None else "y=" + T(sp.sympify(y)))
    it = line(sp.Eq(X, x) if x is not None else sp.Eq(Y, y), **o)
    it.d["as"] = 1
    it.limit = (x, None if y is None else (sp.sympify(y), X))
    return it


def point(p, label=None, hole=False, **o):
    """Нүкте: point((1, 2), "A") не комплекс сан point(3 + 4*I, "z"). hole=True - іші бос (кірмейтін) нүкте."""
    q, z, cx = _pt(p, "point()")
    return _it("pt", {"p": q, **({"hole": 1} if hole else {})}, {"label": label, **o}, see=[z], free=_syms(*z), cx=cx)


def points(ps, labels=None, **o):
    """Бірнеше нүкте: points([z0, z1, z2], ["z_0", "z_1", "z_2"], late="t"). labels="z" болса, z_0, z_1, … деп өзі нөмірлейді."""
    ps = list(ps)
    if isinstance(labels, str):
        labels = [f"{labels}_{{{i}}}" for i in range(len(ps))]
    if labels is not None and len(labels) != len(ps):
        raise PicError(f"points(): {len(ps)} нүктеге {len(labels)} белгі берілген")
    return [point(p, labels[i] if labels else None, **o) for i, p in enumerate(ps)]


def vec(b, a=(0, 0), label=None, **o):
    """Вектор: vec((3, 4)) бас нүктеден; vec(B, A) - A нүктесінен B нүктесіне; комплекс сан да болады."""
    (p, z, c1), (q, w, _) = _pt(b, "vec()"), _pt(a, "vec()")
    if z == w:
        raise PicError("vec(): нөлдік вектордың бағыты жоқ")
    return _it("vec", {"a": q, "b": p}, {"label": label, **o}, see=[z, w], free=_syms(*z, *w), cx=c1)


def segment(a, b, label=None, **o):
    """Кесінді."""
    (p, z, c1), (q, w, _) = _pt(a, "segment()"), _pt(b, "segment()")
    return _it("seg", {"a": p, "b": q}, {"label": label, **o}, see=[z, w], free=_syms(*z, *w), cx=c1)


def polygon(*ps, fill=False, open=False, **o):
    """Көпбұрыш: polygon(A, B, C, fill=True); open=True - тұйықталмаған сынық."""
    ps = list(ps[0]) if len(ps) == 1 else ps
    if len(ps) < (2 if open else 3):
        raise PicError(f"polygon(): кемінде {2 if open else 3} төбе керек")
    q = [_pt(p, "polygon()") for p in ps]
    it = _it("poly", {"p": [p[0] for p in q], **({"fill": 1} if fill else {}), **({"open": 1} if open else {})}, o, see=[p[1] for p in q], free=_syms(*(p[1] for p in q)), cx=q[0][2])
    it.eq = True
    return it


def circle(p, r, fill=False, **o):
    """Шеңбер: circle((1, 2), 3); fill=True - дөңгелек."""
    (q, z, cx), r = _pt(p, "circle()"), sp.sympify(r)
    if not r.free_symbols and val(r, "circle(): радиусы") <= 0:
        raise PicError(f"circle(): радиусы оң сан болуы керек, ал мұнда {r}")
    it = _it("circ", {"p": q, "r": expr(r, None, "circle()") if r.free_symbols else val(r), **({"fill": 1} if fill else {})}, o, see=[(z[0] - r, z[1] - r), (z[0] + r, z[1] + r)], free=_syms(*z, r), cx=cx)
    it.eq = True
    return it


def angle(a, o_, b, label=None, full=False, r=30, **o):
    """AOB бұрышының доғасы: angle(A, O, B, r"\\alpha"); тік бұрыш шаршымен белгіленеді; full=True - сағат тіліне қарсы толық доға."""
    q = [_pt(p, "angle()") for p in (a, o_, b)]
    if q[0][1] == q[1][1] or q[2][1] == q[1][1]:
        raise PicError("angle(): бұрыштың төбесі қабырғасындағы нүктемен бірдей")
    it = _it("ang", {"a": q[0][0], "o": q[1][0], "b": q[2][0], "rad": val(r), **({"full": 1} if full else {})}, {"label": label, **o}, see=[p[1] for p in q], free=_syms(*(p[1] for p in q)), cx=q[1][2])
    it.eq = True
    return it


def fill(v, f, g=0, r=None, **o):
    """Екі қисықтың арасын жай бояу (өлшемсіз): fill(x, f, g, (a, b)); шектерінде параметр (knob) бола алады."""
    if r is None:
        g, r = 0, g
    f, g, a, b = (sp.sympify(q) for q in (f, g, *r))
    it = _it("fill", {"v": str(v), "f": expr(f, None, "fill()"), "g": expr(g, None, "fill()"), "a": expr(a, None, "fill()") if a.free_symbols else val(a), "b": expr(b, None, "fill()") if b.free_symbols else val(b)}, o, free=_syms(f, g, a, b) - {v})
    if not a.free_symbols and not b.free_symbols:
        it.runs = [((v, f) if str(v) != "y" else (f, v), v, val(a), val(b)), ((v, g) if str(v) != "y" else (g, v), v, val(a), val(b))]
    return it


def region(*conds, text=None, **o):
    """Теңсіздіктер бәрі орындалатын облыс: region(x**2 + y**2 <= 4, y > x). Қатаң теңсіздіктің шекарасы үзік сызықпен салынады."""
    conds = [q for c in conds for q in (c.args if isinstance(c, sp.And) else [c])]
    if not conds:
        raise PicError("region(): кемінде бір теңсіздік керек")
    g, strict = [], []
    x_, y_ = _xy(*conds)
    for c in conds:
        if not isinstance(c, sp.core.relational.Relational) or c.rel_op not in ("<", "<=", ">", ">="):
            raise PicError(f"region(): теңсіздік керек (x + y <= 2 сияқты), ал мұнда {c}")
        e = c.rhs - c.lhs if c.rel_op in ("<", "<=") else c.lhs - c.rhs
        g.append(e)
        strict.append(0 if "=" in c.rel_op else 1)
    it = _it("reg", {"g": [expr(e, None, "region()") for e in g], **({"strict": strict} if any(strict) else {}), "s": text or ", ".join(f"{_say(c.lhs)} {c.rel_op.replace('<=', '≤').replace('>=', '≥')} {_say(c.rhs)}" for c in conds)}, o, free=_syms(*g) - {x_, y_})
    it.g, it.xy = g, (x_, y_)
    return it


def _say(e):
    return re.sub(r"\*\*2\b", "²", re.sub(r"\*\*3\b", "³", str(e))).replace("sqrt", "√").replace("**", "^").replace("*", "·").replace("-", "−").replace("pi", "π")


# ---- өлшейтін бөліктер
def area(v, f, g=0, r=None, labels=None, **o):
    """Екі қисықтың арасындағы аудан: area(x, жоғарғысы, төменгісі, (a, b)); area(x, f, (a, b)) - Ox осіне дейін; area(y, оңы, солы, (c, d)) - көлденең жолақтар."""
    _var(v, "area()")
    if r is None:
        g, r = 0, g
    if r is None or r == 0:
        raise PicError("area(): шектері керек: area(x, f, g, (a, b))")
    a, b = span(r, "area(): шектері")
    f, g = sp.sympify(f), sp.sympify(g)
    fs, gs = _scan(f, v, a, b, "area(): f"), _scan(g, v, a, b, "area(): g")
    if max(abs(p[1] - q[1]) for p, q in zip(fs, gs)) < 1e-9:
        raise PicError("area(): екі қисық бірдей, аудан нөлге тең")
    bad = _poles(f - g, v, a, b)
    if bad is not None:
        raise PicError(f"area(): {v}≈{bad:.4g} нүктесінде функция шексіздікке кетеді не анықталмаған; меншіксіз интегралға integral(…) қолдан")
    d = {"v": str(v), "f": expr(f, v, "area(): f"), "a": a, "b": b}
    if g != 0:
        d["g"] = expr(g, v, "area(): g")
    if labels:
        d["lg"] = tag(labels[1], "area(labels=…)")
        o["label"] = labels[0]
    it = _it("area", d, o)
    up = str(v) == "y"
    it.runs = [((h, v) if up else (v, h), v, a, b) for h in (f, g)]
    it.real = lambda: _quad(lambda s: abs((at(f, v, s) or 0) - (at(g, v, s) or 0)), a, b, _roots(lambda s: (at(f, v, s) or 0) - (at(g, v, s) or 0), a, b))
    return it


HOW = {"left": "left", "right": "right", "mid": "mid", "trap": "trap", "simpson": "simp", "darboux": "darb"}


def integral(v, f, r, how=None, n=None, **o):
    """Таңбалы аудан: integral(x, f, (a, b)). Шегі oo болса не шетінде функция шексіздікке кетсе, сурет өзі меншіксіз интегралға ауысады.
    how="left|right|mid|trap|simpson|darboux" - қосындының түрі, тізім берілсе - таңдау батырмалары; n - бастапқы бөлік саны."""
    _var(v, "integral()")
    f, a, b = sp.sympify(f), sp.sympify(r[0]), sp.sympify(r[1])
    if a == b:
        raise PicError("integral(): шектері бірдей, интеграл нөлге тең")
    neg = bool(a > b)
    if neg:
        a, b = b, a
    ways = [HOW.get(h) for h in ([how] if isinstance(how, str) else how or [])]
    if None in ways:
        raise PicError(f"integral(how={how!r}): мұндай түр жоқ; бары: {', '.join(HOW)}")
    A, B = (None if q in (oo_, -oo_) else val(q, "integral(): шегі") for q in (a, b))
    lo, hi = A if A is not None else (min(B, 0) if B is not None else 0) - 8, B if B is not None else (max(A, 0) if A is not None else 0) + 8
    d = {"v": str(v), "f": expr(f, v, "integral()"), "a": A if A is not None else lo, "b": B if B is not None else hi, **({"neg": 1} if neg else {})}
    ca = "inf" if A is None else "sing" if _wild(f, v, A, hi) else 0
    cb = "inf" if B is None else "sing" if _wild(f, v, B, lo) else 0
    e = 1e-6 * (hi - lo)
    bad = _poles(f, v, lo + (e if ca == "sing" else 0), hi - (e if cb == "sing" else 0))
    if bad is not None and lo + 0.02 * (hi - lo) < bad < hi - 0.02 * (hi - lo):
        raise PicError(f"integral(): {v}≈{bad:.4g} нүктесінде функция шексіздікке кетеді не анықталмаған; интегралды сол жерде екі бөлікке бөл")
    if ca or cb:
        if ways:
            raise PicError("integral(): меншіксіз интегралда how қолданылмайды: оның қосындысы жинақталуы міндетті емес")
        d.update({k: q for k, q in (("ca", ca), ("cb", cb)) if q}, sc=1)
    elif ways:
        d["how"] = ways[0]
        if len(ways) > 1:
            d["ways"] = ways
    if n:
        d["n0"] = int(n)
    if isinstance(f, sp.Piecewise):
        d["br"] = [q[0] for q in sorted(_dots(f, v, A, B)) if A < q[0] < B]
    it = _it("int", d, o)
    up = str(v) == "y"
    it.runs = [((f, v) if up else (v, f), v, lo, hi), ((0, v) if up else (v, 0), v, lo, hi)]

    def real_():
        g = lambda s: at(f, v, s) or 0.0
        if not (ca or cb):
            return (-1 if neg else 1) * _quad(g, A, B, [*d.get("br", []), *_roots(g, A, B)])
        return (-1 if neg else 1) * _improper(g, A, B)
    it.real = real_
    return it


def riemann(v, f, r, how="mid", n=8, **o):
    """Риман қосындысы: riemann(x, f, (a, b), how="right", n=4). Дарбу қосындылары: how="darboux"."""
    return integral(v, f, r, how=how, n=n, **o)


def _improper(g, a, b):
    """Меншіксіз интегралдың мәні; жинақталмаса - шексіздік. Қосарлы экспоненталық алмастыру."""
    if a is None and b is None:
        return _improper(g, None, 0.0) + _improper(g, 0.0, None)
    def part(t):                                             # x пен dx
        s = math.pi / 2 * math.sinh(t)
        if a is not None and b is not None:
            c, q = (b - a) / 2, 2 / (1 + math.exp(min(2 * abs(s), 700)))
            return (a + c * q if t < 0 else b - c * q), c * math.pi / 2 * math.cosh(t) / math.cosh(min(abs(s), 350)) ** 2
        z = math.exp(max(-700, min(700, s)))
        return (a + z if b is None else b - z), z * math.pi / 2 * math.cosh(t)
    old = None
    for h in (0.25, 0.125, 0.0625, 0.03125):
        tot, k, top = 0.0, 0, 3.6 if a is not None and b is not None else 4.4
        while k * h <= top:
            for t in {k * h, -k * h}:
                x, w = part(t)
                try:
                    tot += g(x) * w if w > 1e-300 else 0
                except (OverflowError, ZeroDivisionError):
                    pass
            k += 1
        tot *= h
        edge = max(abs(g(part(t)[0]) * part(t)[1]) for t in (top, -top))
        if old is not None and abs(tot - old) < 1e-8 * (1 + abs(tot)):
            return tot if edge < 1e-4 * (1 + abs(tot)) else math.copysign(math.inf, tot)
        old = tot
    return old if edge < 1e-4 * (1 + abs(old)) else math.copysign(math.inf, old)


def double(f, inner, outer, swap=None, polar=False, map=None, **o):
    """Қос интеграл: double(x*y, (y, 0, x**2), (x, 0, 2)) - ішкі интеграл y бойынша. swap=[((x, sqrt(y), 2), (y, 0, 4))] - екінші рет (бірнеше бөлік бола алады).
    polar=True: double(f, (r, r1, r2), (t, a, b), polar=True); map=(X(u, v), Y(u, v)) - кез келген алмастыру. Әр ұяшықтың ауданы суреттің өзінен өлшенеді."""
    f = sp.sympify(f)
    x_, y_ = _xy(f)

    def part(inn, out):
        (v, lo, hi), (u, a, b) = inn, out
        lo, hi, (a, b) = sp.sympify(lo), sp.sympify(hi), span((a, b), "double(): сыртқы шектері")
        extra = (_syms(lo, hi) - {u})
        if extra:
            raise PicError(f"double(): ішкі шектер тек {u} айнымалысына тәуелді болуы керек, ал мұнда {', '.join(sorted(map_str(extra)))}")
        for i in range(21):
            s = a + (b - a) * (i + 0.5) / 21
            p, q = at(lo, u, s), at(hi, u, s)
            if p is None or q is None:
                raise PicError(f"double(): {u}={s:.3g} болғанда ішкі шектің мәні жоқ")
            if p > q + 1e-9:
                raise PicError(f"double(): {u}={s:.3g} болғанда төменгі шек жоғарғысынан үлкен ({p:.3g} > {q:.3g})")
        d = {"u": str(u), "v": str(v), "lo": expr(lo, u, "double()"), "hi": expr(hi, u, "double()"), "a": a, "b": b}
        if polar or map:
            X, Y = (v * sp.cos(u), v * sp.sin(u)) if polar else (sp.sympify(q) for q in map)
            d["X"], d["Y"] = expr(X, (u, v), "double(map=…)"), expr(Y, (u, v), "double(map=…)")
        elif {str(u), str(v)} != {"x", "y"}:
            raise PicError(f"double(): айнымалылары x пен y болуы керек, ал мұнда {u}, {v}; алмастыру болса, polar=True не map=(X, Y) бер")
        else:
            X, Y = (u, v) if str(u) == "x" else (v, u)
        J = sp.Abs(sp.diff(X, u) * sp.diff(Y, v) - sp.diff(X, v) * sp.diff(Y, u))
        F = f.subs({x_: X, y_: Y}, simultaneous=True) * J
        return d, [((X.subs(v, q), Y.subs(v, q)) if hasattr(X, "subs") else (X, Y), u, a, b) for q in (lo, hi)], lambda: _quad(lambda s: _quad(lambda w: at(F, {u: s, v: w}) or 0.0, at(lo, u, s), at(hi, u, s), m=6) if at(hi, u, s) - at(lo, u, s) > 1e-12 else 0.0, a, b, m=24)
    d, runs, real_ = part(inner, outer)
    d["f"] = 1 if f == 1 else expr(f, (x_, y_), "double(): f")
    if swap is not None:
        swap = [swap] if isinstance(swap[0][0], sp.Symbol) else list(swap)
        ps = [part(*q) for q in swap]
        one, two = real_(), sum(p[2]() for p in ps)
        if abs(one - two) > 1e-5 * (1 + abs(one)):
            raise PicError(f"double(): екінші ретпен мәні {two:.6g} шықты, ал біріншісі {one:.6g}: swap шектерін тексер")
        d["sw"] = {"parts": [p[0] for p in ps]} if len(ps) > 1 else ps[0][0]
    it = _it("dbl", d, o)
    it.runs, it.real, it.eq = runs, real_, bool(polar or map)
    return it


def map_str(q):
    return [str(s) for s in q]


def sector(r, rng, inner=0, **o):
    """Полярлық аудан: sector(2*cos(t), (t, 0, pi/2)); inner=1 - ішкі қисығы."""
    d, v, xy, a, b, _ = _track(polar(r), rng, "sector()")
    r, q = sp.sympify(r), sp.sympify(inner)
    if b - a > 2 * math.pi + 1e-9:
        raise PicError("sector(): бұрыш аралығы 2π-ден аспауы керек")
    R = [(a + (b - a) * (i + 0.5) / 120, at(r, v, a + (b - a) * (i + 0.5) / 120)) for i in range(120)]
    if any(w is None for _, w in R):
        raise PicError("sector(): аралықтың ішінде радиустың нақты мәні жоқ")
    seen = {}
    for s, w in R:                                           # бір бағытты екі рет басып өтсе, аудан екі есе шығады
        if abs(w) > 1e-6:
            key = round(((s + (math.pi if w < 0 else 0)) % (2 * math.pi)) / (b - a) * 119)
            if key in seen and abs(seen[key] - s) > (b - a) / 8:
                raise PicError(f"sector(): бұл аралықта қисық бір жерді екі рет басып өтеді ({v}≈{seen[key]:.3g} және {s:.3g}): аралықты қысқарт")
            seen.setdefault(key, s)
    if q != 0:
        d["q"] = expr(q, v, "sector(inner=…)")
        if any((at(q, v, s) or 0) > w + 1e-9 for s, w in R):
            raise PicError("sector(): ішкі радиус сыртқысынан үлкен болатын жер бар; шектерін қиылысу нүктелерінен ал")
    it = _it("sect", d, o)
    it.runs, it.see, it.eq = [(xy, v, a, b)], [(0, 0)], True
    it.real = lambda: _quad(lambda s: ((at(r, v, s) or 0) ** 2 - (at(q, v, s) or 0) ** 2) / 2, a, b)
    return it


def length(f, r, **o):
    """Доға ұзындығы: length(x**2, (0, 1)); length((X(t), Y(t)), (t, a, b)); length(polar(r), (t, a, b)). Қисыққа іштей сынық сызылады."""
    d, v, xy, a, b, free = _track(f, r, "length()")
    it = _it("len", d, o, free=free)
    it.runs, it.eq = [(xy, v, a, b)], True
    dx, dy = (sp.diff(q, v) for q in xy)
    it.real = lambda: _quad(lambda s: math.hypot(at(dx, v, s) or 0.0, at(dy, v, s) or 0.0), a, b)
    return it


def tangent(f, p, r=None, h=None, normal=False, name_=None, **o):
    """Жанама: tangent(x**2, 1) - екінші нүкте берілген нүктеге жақындаған сайын қиюшының көлбеуі туындыға ұмтылады.
    Параметрлік: tangent((X, Y), t0, (t, a, b)); айқын емес: tangent(Eq(…), (x0, y0)). normal=True - нормаль да салынады; h - бастапқы арақашықтық."""
    pl = o.pop("point", None)
    if isinstance(f, sp.Equality):
        (q, z, _), F = _pt(p, "tangent()"), f.lhs - f.rhs
        x_, y_ = _xy(f)
        if abs(at(F, {x_: float(z[0]), y_: float(z[1])}) or 0) > 1e-6:
            raise PicError(f"tangent(): ({z[0]}, {z[1]}) нүктесі қисықта жатқан жоқ")
        g = [at(sp.diff(F, s), {x_: float(z[0]), y_: float(z[1])}) for s in (x_, y_)]
        if None in g or abs(g[1]) < 1e-9:
            raise PicError("tangent(): бұл нүктеде жанама тік не анықталмаған, бұрыштық коэффициенті жоқ")
        H = val(h) if h is not None else 1.5
        it = _it("tan", {"F": expr(F, (x_, y_), "tangent()"), "p": q, "h": H}, o)
        it.F, it.see, it.eq, slope = (F, x_, y_), [(z[0] - 1.4 * H, z[1] - 1.4 * H), (z[0] + 1.4 * H, z[1] + 1.4 * H)], True, -g[0] / g[1]
    else:
        d, v, xy, a, b, free = _track(f, r, "tangent()", need=isinstance(f, (tuple, list, polar)))
        t0 = val(p, "tangent(): нүктесі")
        H = val(h) if h is not None else (0.35 * (b - a) if a is not None else 1.6)
        ok_ = lambda s: all(at(q, v, s) is not None for q in xy)
        if not ok_(t0):
            raise PicError(f"tangent(): {v}={t0} нүктесінде функцияның мәні жоқ")
        for s in (H, -H, H / 3, -H / 3):
            if ok_(t0 + s) and ok_(t0 + s / 2) and (a is None or a - 1e-9 <= t0 + s <= b + 1e-9):
                H = s
                break
        else:
            raise PicError(f"tangent(): {v}={t0} нүктесінің айналасында функция анықталмаған")
        q = lambda e: (at(xy[1], v, t0 + e) - at(xy[1], v, t0 - e)) / (at(xy[0], v, t0 + e) - at(xy[0], v, t0 - e))
        side = lambda e: (at(xy[1], v, t0 + e) - at(xy[1], v, t0)) / ((at(xy[0], v, t0 + e) - at(xy[0], v, t0)) or math.nan)
        try:
            slope, l, r_ = (4 * q(5e-4) - q(1e-3)) / 3, side(-1e-6), side(1e-6)
        except (TypeError, ZeroDivisionError):
            raise PicError(f"tangent(): {v}={t0} нүктесінде екі жақтан да мәні бар функция керек") from None
        if not abs(l - r_) < 1e-3 * (1 + abs(l)) or abs(slope) > 1e4:
            raise PicError(f"tangent(): {v}={t0} нүктесінде туынды жоқ (сол жақтан {l:.4g}, оң жақтан {r_:.4g})")
        lo, hi = (a, b) if a is not None else (None, None)
        it = _it("tan", {**{k: w for k, w in d.items() if k not in "ab"}, "p": t0, "h": H, **({"A": lo, "B": hi} if lo is not None else {})}, o, free=free)
        p1, p2 = t0 - (1.0 if H > 0 else 1.2) * abs(H), t0 + (1.2 if H > 0 else 1.0) * abs(H)
        it.runs = [(xy, v, p1 if lo is None else max(p1, lo), p2 if hi is None else min(p2, hi))]
        it.eq = bool(normal) or isinstance(f, (tuple, list, polar))
    if normal:
        it.d["nrm"] = 1
        it.eq = True
    if pl:
        it.d["pl"] = tag(pl, "tangent(point=…)")
    it.real = lambda: slope
    return it


def curvature(f, p, r=None, h=None, **o):
    """Қисықтық радиусы: curvature((X, Y), t0, (t, a, b)) не curvature(x**2, 0, (-2, 2)). Үш нүкте жақындағанда шеңбердің радиусы соған ұмтылады."""
    d, v, xy, a, b, free = _track(f, r, "curvature()")
    t0 = val(p, "curvature(): нүктесі")
    H = val(h) if h is not None else min(0.3 * (b - a), max(t0 - a, 1e-9), max(b - t0, 1e-9))
    if not a < t0 < b:
        raise PicError("curvature(): нүкте аралықтың ішінде жатуы керек")
    x1, y1 = (sp.diff(q, v) for q in xy)
    x2, y2 = sp.diff(x1, v), sp.diff(y1, v)
    k = at((x1 * y2 - x2 * y1), v, t0) / math.hypot(at(x1, v, t0), at(y1, v, t0)) ** 3
    if abs(k) < 1e-9:
        raise PicError("curvature(): бұл нүктеде қисықтық нөлге тең, жанасатын шеңбер жоқ")
    it = _it("osc", {**d, "p": t0, "h": H}, o, free=free)
    P, R, n = (at(xy[0], v, t0), at(xy[1], v, t0)), 1 / k, math.hypot(at(x1, v, t0), at(y1, v, t0))
    c = (P[0] - at(y1, v, t0) / n * R, P[1] + at(x1, v, t0) / n * R)
    it.runs, it.eq = [(xy, v, a, b)], True
    it.see = [(c[0] - abs(R), c[1] - abs(R)), (c[0] + abs(R), c[1] + abs(R))] if abs(R) < 4 * (abs(P[0]) + abs(P[1]) + 3) else [c]
    it.real = lambda: abs(R)
    return it


def nearest(p, f, r=None, label="P", **o):
    """Ең жақын нүкте: nearest((3, 1), x**2, (-2, 2)); түзуге дейін: nearest(P, Eq(2*x + y, 4)). Қисықтағы нүктені сүйреп, ең қысқа қашықтықты іздейді."""
    q, z, _ = _pt(p, "nearest()")
    P = tuple(float(w) for w in z)
    if isinstance(f, sp.Equality) or r is None:
        e = line(f)
        a, b, c = (float(w) for w in e.d["e"])
        n = math.hypot(a, b)
        k = (a * P[0] + b * P[1] + c) / n / n
        F, t_ = (P[0] - a * k, P[1] - b * k), sp.Symbol("t", real=True)
        w = max(abs(k) * n * 1.4, 2)
        f, r = (sp.Float(F[0], 12) - sp.Float(b / n, 12) * t_, sp.Float(F[1], 12) + sp.Float(a / n, 12) * t_), (t_, -w, w * 0.9)
    d, v, xy, a, b, free = _track(f, r, "nearest()")
    it = _it("near", {**d, "p": q, "draw": 1}, {"label": label, **o}, see=[z], free=free)
    it.runs, it.eq = [(xy, v, a, b)], True
    dist = lambda s: math.hypot(at(xy[0], v, s) - P[0], at(xy[1], v, s) - P[1])
    it.real = lambda: _least(dist, a, b)[1]
    return it


def _least(g, a, b, m=240):
    vs = [(g(a + (b - a) * i / m), a + (b - a) * i / m) for i in range(m + 1)]
    _, s = min(vs)
    lo, hi = max(a, s - (b - a) / m), min(b, s + (b - a) / m)
    for _ in range(50):
        p, q = lo + (hi - lo) / 3, hi - (hi - lo) / 3
        lo, hi = (lo, q) if g(p) < g(q) else (p, hi)
    s = (lo + hi) / 2
    return s, g(s)


def mean(f, r, **o):
    """Лагранж теоремасы: mean(x**3, (0, 2)) - хордаға параллель жанаманың нүктесін іздейді. exact - сол c."""
    f = sp.sympify(f)
    d, v, xy, a, b, _ = _track(f, r, "mean()")
    k, g = (at(f, v, b) - at(f, v, a)) / (b - a), sp.diff(f, v)
    z = _roots(lambda s: (at(g, v, s) or 0) - k, a, b)
    if not z:
        raise PicError("mean(): (a, b) ішінде мұндай нүкте табылмады; функция үзіліссіз әрі дифференциалданатын болуы керек")
    it = _it("mean", d, o)
    it.runs, it.real, it.all = [(xy, v, a, b)], lambda: z[0], z
    return it


def eps(f, a, L, delta=None, e=None, side=None, r=None, **o):
    """Шектің анықтамасы: eps((x**2 - 1)/(x - 1), 1, 2, delta=lambda e: e). a=oo болса, N ізделеді. side="+"|"-" - бір жақты шек.
    delta берілсе, сол формула бірнеше ε үшін тексеріліп, суретте қолданылады; e - бастапқы ε; r=(x0, x1) - суреттің ені."""
    f = sp.sympify(f)
    v = next(iter(f.free_symbols)) if len(f.free_symbols) == 1 else None
    if v is None:
        raise PicError("eps(): бір айнымалылы функция керек")
    L_ = val(L, "eps(): шегі")
    if a in (oo_, float("inf")):
        for s in (1e4, 1e6, 1e8):
            w = at(f, v, s)
            if w is None or abs(w - L_) > 30 / s ** 0.5 + 1e-6:
                raise PicError(f"eps(): {v}→∞ болғанда функция {L} санына ұмтылмайды: f({s:.0e})={w}")
        x0, x1 = span(r, "eps(r=…)") if r else (1, 12)
        E = val(e) if e else round(max(0.05, 0.5 * abs((at(f, v, x0) or L_ + 1) - L_)), 2)
        it = _it("eps", {"v": str(v), "f": expr(f, v, "eps()"), "p": "oo", "L": L_, "e": E, "x0": x0, "x1": x1}, o)
        it.runs, it.see = [((v, f), v, x0, x1)], [(x0, L_ + 1.4 * E), (x0, L_ - 1.4 * E)]
        return it
    p, s = val(a, "eps(): нүктесі"), {None: 0, "+": 1, "-": -1}.get(side)
    if s is None:
        raise PicError('eps(side=…): "+" не "-" болады')
    for d in (1e-5, 1e-7):
        for g in ((1, -1) if not s else (s,)):
            w = at(f, v, p + g * d)
            if w is None or abs(w - L_) > 1e-2 * (1 + abs(L_)):
                raise PicError(f"eps(): {v}→{a} болғанда функция {L} санына ұмтылмайды: f({p + g * d:.8g})={w}")
    w = (val(r[1]) - val(r[0])) / 2 if r else 2.0
    vs = [abs(q - L_) for q in (at(f, v, p + w * g * u) for u in (0.4, 0.7) for g in ((1, -1) if not s else (s,))) if q is not None]
    E = val(e) if e else float(f"{max(0.05, 0.6 * (sum(vs) / len(vs) if vs else 1)):.2g}")
    d = {"v": str(v), "f": expr(f, v, "eps()"), "p": p, "L": L_, "e": E, "w": w * 2, **({"side": s} if s else {})}
    if delta is not None:
        e_ = sp.Symbol("e", positive=True)
        D = sp.sympify(delta(e_)) if callable(delta) else sp.sympify(delta)
        D = D.subs({q: e_ for q in D.free_symbols if str(q) in ("e", "epsilon")})
        for q in (E, E / 3, E / 20, E / 300):
            t_ = at(D, e_, q)
            if t_ is None or t_ <= 0:
                raise PicError(f"eps(): ε={q:.3g} үшін δ={t_}, ал оң сан болуы керек")
            for i in range(1, 200):
                for g in ((1, -1) if not s else (s,)):
                    w_ = at(f, v, p + g * t_ * i / 200)
                    if w_ is None or abs(w_ - L_) >= q * (1 + 1e-9) + 1e-12:
                        raise PicError(f"eps(): δ={T(D)} жарамайды: ε={q:.3g} болғанда {v}={p + g * t_ * i / 200:.5g} нүктесінде |f−L|={'мәні жоқ' if w_ is None else round(abs(w_ - L_), 6)}")
        d["d"] = expr(D, e_, "eps(delta=…)")
    it = _it("eps", d, o)
    it.runs, it.see = [((v, f), v, p - (w if s <= 0 else 0.25 * w), p + (w if s >= 0 else 0.25 * w))], [(p, L_ - 1.4 * E), (p, L_ + 1.4 * E)]
    return it


# ---- конус қималары
def conic(eq, focus=None, **o):
    """Эллипс, гипербола, парабола: conic(Eq(x**2/25 + y**2/9, 1)). Жылжымалы M нүктесінің фокустарға дейінгі қашықтықтары өлшенеді.
    focus="f" - фокустары тек Step(see="f") ашылғанда көрінеді. Нүкте, екі түзу беретін теңдеу қабылданбайды."""
    x_, y_ = _xy(eq)
    F = sp.expand(eq.lhs - eq.rhs) if isinstance(eq, sp.Equality) else sp.expand(sp.sympify(eq))
    P = sp.Poly(F, x_, y_) if F.is_polynomial(x_, y_) else None
    if P is None or P.total_degree() != 2:
        raise PicError("conic(): екінші дәрежелі теңдеу керек, x пен y бойынша")
    A, B, C, D, E, G = (float(P.coeff_monomial(m)) for m in (x_ ** 2, x_ * y_, y_ ** 2, x_, y_, 1))
    det = A * C - B * B / 4
    big = A * (C * G - E * E / 4) - B / 2 * (B / 2 * G - E * D / 4) + D / 2 * (B * E / 4 - C * D / 2)
    if abs(big) < 1e-9 * (1 + abs(A) + abs(B) + abs(C)) ** 3:
        raise PicError("conic(): теңдеу азғындалған: екі түзу не бір нүкте береді; line(…) не point(…) қолдан")
    q = 0.5 * math.atan2(B, A - C)
    c, s = math.cos(q), math.sin(q)
    a, b = A * c * c + B * c * s + C * s * s, A * s * s - B * c * s + C * c * c
    if abs(det) < 1e-10 * (A * A + B * B + C * C):          # парабола
        if abs(a) > abs(b):                                  # квадрат мүшесі жергілікті y осінде тұрсын
            q, a, b = q + math.pi / 2, b, a
            c, s = math.cos(q), math.sin(q)
        d1, e1 = D * c + E * s, -D * s + E * c
        v = -e1 / 2 / b
        u, p = -(b * v * v + e1 * v + G) / d1, -d1 / 2 / b
        if p < 0:
            q, u, v, p = q + math.pi, -u, -v, -p
        c, s = math.cos(q), math.sin(q)
        o_, w = (u * c - v * s, u * s + v * c), max(3.2 * p, 2.5)
        it = _it("con", {"k": "pa", "o": [val(z) for z in o_], "q": val(q), "A": val(p), "B": 0, "w": val(min(w, 6 * p))}, o)
        it.runs = [((sp.Float(o_[0]) + T_ ** 2 / 2 / p * c - T_ * s, sp.Float(o_[1]) + T_ ** 2 / 2 / p * s + T_ * c), T_, -w * 0.8, w * 0.8)]
        it.see, it.real = [(o_[0] - p * 0.7 * c, o_[1] - p * 0.7 * s)], None
    else:
        x0, y0 = (B * E / 2 - C * D) / (2 * det), (B * D / 2 - A * E) / (2 * det)
        k = -(F.subs({x_: x0, y_: y0}))
        k = float(k)
        a, b = k / a, k / b
        if a < 0 and b < 0:
            raise PicError("conic(): теңдеуді бірде-бір нүкте қанағаттандырмайды (жорамал эллипс)")
        if a > 0 and b > 0:
            if b > a:
                a, b, q = b, a, q + math.pi / 2
            if abs(a - b) < 1e-9 * a:
                raise PicError("conic(): бұл шеңбер; circle(центр, радиус) қолдан")
            it = _it("con", {"k": "el", "o": [val(x0), val(y0)], "q": val(q), "A": val(math.sqrt(a)), "B": val(math.sqrt(b)), "w": 1}, o)
            R = math.sqrt(a)
            it.see = [(x0 + g * math.sqrt(a * math.cos(q) ** 2 + b * math.sin(q) ** 2), y0 + g * math.sqrt(a * math.sin(q) ** 2 + b * math.cos(q) ** 2)) for g in (1, -1)]
        else:
            if a < 0:
                a, b, q = b, a, q + math.pi / 2
            it = _it("con", {"k": "hy", "o": [val(x0), val(y0)], "q": val(q), "A": val(math.sqrt(a)), "B": val(math.sqrt(-b)), "w": 1.75}, o)
            R, f_ = math.sqrt(a), math.hypot(math.sqrt(a), math.sqrt(-b))
            it.see = [(x0 + g * 1.5 * f_ * math.cos(q) - h * 1.1 * f_ * math.sin(q), y0 + g * 1.5 * f_ * math.sin(q) + h * 1.1 * f_ * math.cos(q)) for g in (1, -1) for h in (1, -1)]
        it.real = lambda: 2 * R
        q = (q + math.pi / 2) % math.pi - math.pi / 2        # F₁ сол жақта (не төменде) тұрсын
        it.d["q"] = val(q if q > -math.pi / 2 + 1e-9 else math.pi / 2)
    it.eq = True
    if focus:
        it.d["fl"] = layer(focus, "focus")
        it.extra = [focus]
    return it


T_ = sp.Symbol("t", real=True)
oo_ = sp.oo


# ---- комплекс сандар
def cplx(z, label="z", arg=None, mod=None, **o):
    """Комплекс сан: cplx(1 + sqrt(3)*I, "z", arg=r"\\varphi", mod="r") - векторы, проекциялары, модулі мен аргументі."""
    q, w, _ = _pt(z, "cplx()")
    if not _syms(*w) and abs(q[0]) + abs(q[1]) < 1e-12:
        raise PicError("cplx(): нөлдің аргументі жоқ; point(0) қолдан")
    d = {"p": q, **({"al": tag(arg, "cplx(arg=…)")} if arg else {"arg": 0}), **({"rl": tag(mod, "cplx(mod=…)")} if mod else {})}
    R = 0 if _syms(*w) else math.hypot(*q)
    it = _it("cx", d, {"label": label, **o}, see=[(0, 0), w, (0.8 * R, 0)], free=_syms(*w), cx=True)
    if R:
        it.real = lambda: R
    it.eq = True
    return it


def roots(w, n, label="z", target="w", **o):
    """n-дәрежелі түбірлер: roots(8*I, 3, late="t") - дұрыс көпбұрыштың төбелері; дәрежеге шығарғанда бәрі w нүктесіне түседі."""
    q, z, _ = _pt(w, "roots()")
    n = int(n)
    if not 2 <= n <= 12:
        raise PicError(f"roots(): түбір дәрежесі 2-12 болуы керек, ал мұнда {n}")
    R = math.hypot(*q)
    if R < 1e-12:
        raise PicError("roots(): нөлдің түбірі біреу-ақ")
    r = R ** (1 / n)
    it = _it("roots", {"w": q, "m": n, "z": tag(label), "wl": tag(target)}, o, see=[(-r, -r), (r, r)], cx=True)
    it.eq = True
    return it


def zmul(a, b, labels=("z_1", "z_2", "z_1z_2"), **o):
    """Көбейту: zmul(z1, z2) - бірінші сан екіншісінің аргументіне бұрылып, модуліндей созылады. Бөлу: zmul(z1, 1/z2, ("z_1", "1/z_2", "z_1/z_2"))."""
    p, q = pair(a, "zmul()"), pair(b, "zmul()")
    if math.hypot(*p) < 1e-12 or math.hypot(*q) < 1e-12:
        raise PicError("zmul(): көбейткіштің бірі нөл")
    z = complex(*p) * complex(*q)
    it = _it("turn", {"a": p, "b": q, "la": tag(labels[0]), "lb": tag(labels[1]), "lc": tag(labels[2])}, o, see=[(0, 0), (1, 0), p, q, (z.real, z.imag)], cx=True)
    it.eq, it.real = True, lambda: abs(z)
    return it


def powers(z, n, label="z", **o):
    """Дәрежелер спиралі: powers(1 + I, 8) - z, z², …, zⁿ нүктелері; терезе өзі кеңейіп отырады."""
    p, n = pair(z, "powers()"), int(n)
    if math.hypot(*p) < 1e-12 or not 2 <= n <= 24:
        raise PicError("powers(): нөлден өзге сан және 2-24 арасындағы дәреже керек")
    it = _it("pow", {"a": p, "m": n}, {"label": label, **o}, see=[(-1.4, -1.4), (1.4, 1.4)], cx=True)
    it.eq, it.real = True, lambda: math.hypot(*p) ** n
    return it


# ---- параметр: кез келген бөлікті қозғау
def knob(p, r, start=None, label=None, at=None, step=None, play=False, dur=None):
    """Параметр сырғытпасы: басқа бөліктердің өрнектерінде p тұра береді. knob(p, (0, 2), 1, "p", at=(p, 4 - p**2)) - at нүктесін тікелей сүйреуге болады."""
    _var(p, "knob()")
    a, b = span(r, "knob(): аралығы")
    s = val(start, "knob(): бастапқы мәні") if start is not None else val(a + (b - a) * 0.4)
    if not a <= s <= b:
        raise PicError(f"knob(): бастапқы мәні {s} аралықтан тыс ({a}, {b})")
    d = {"v": str(p), "a": a, "b": b, "s": s}
    if label or str(p) not in "pstabc":
        d["l"] = tag(label or T(p))
    if step:
        d["st"] = val(step)
    if play:
        d["play"] = 1
    if dur:
        d["dur"] = int(dur * 1000)
    it = _it("knob", d, {})
    it.sym, it.vals = p, (a, b, s, (a + b) / 2)
    if at is not None:
        q, z, _ = _pt(at, "knob(at=…)")
        d_, it.see, it.free = q, [z], _syms(*z)
        it.d["at"] = d_
    return it


def gauge(label, e, best=None, **o):
    """Параметрге тәуелді шама: gauge("Ауданы", 2*p*(4 - p**2), best="max") - сүйреген сайын S(p) графигі ашылады; exact - ең үлкен мәні."""
    if best not in (None, "max", "min"):
        raise PicError('gauge(best=…): "max" не "min" болады')
    e = sp.sympify(e)
    it = _it("gauge", {"f": expr(e, None, "gauge()"), **({"best": best} if best else {})}, {"label": label, **o}, free=_syms(e))
    it.e, it.best = e, best
    return it


def push(e, goal="max", **o):
    """Сызықтық бағдарлама: region(…) бар суретке push(3*x + 2*y, "max") қос: мақсат функциясының түзуі облысқа тиіп тұрғанша жылжиды."""
    e = sp.expand(sp.sympify(e))
    x_, y_ = _xy(e)
    P = sp.Poly(e, x_, y_)
    if P.total_degree() != 1 or goal not in ("max", "min"):
        raise PicError('push(): 3*x + 2*y сияқты сызықтық өрнек пен "max" не "min" керек')
    it = _it("push", {"g": [val(P.coeff_monomial(x_)), val(P.coeff_monomial(y_))]}, o)
    it.goal, it.k0 = goal, val(P.coeff_monomial(1))
    return it


def moved(f, right=0, up=0, times=1, inner=1, to=None, marks=None, r=None, **o):
    """Графикті көшіру: moved(x**2, right=2, up=1, times=3) - y = 3(x − 2)² + 1. inner=2: f(2x). to=… берілсе, нәтиже формуласымен тексеріледі."""
    f = sp.sympify(f)
    v = next(iter(f.free_symbols), None)
    R, U, K, M = (sp.sympify(q) for q in (right, up, times, inner))
    if v is None or len(f.free_symbols) != 1 or 0 in (K, M):
        raise PicError("moved(): бір айнымалылы функция және нөлден өзге еселіктер керек")
    g = K * f.subs(v, M * (v - R)) + U
    if to is not None and sp.simplify(g - to) != 0:
        raise PicError(f"moved(): қадамдардан {T(g)} шығады, ал to={T(sp.sympify(to))}")
    s = [[k, val(q)] for k, q, idle in (("kx", M, 1), ("x", R, 0), ("ky", K, 1), ("y", U, 0)) if q != idle]
    if not s:
        raise PicError("moved(): ешбір көшіру берілмеген: right, up, times не inner керек")
    a, b = span(r, "moved(r=…)") if r else (-3, 3)
    ms = [val(m) for m in (marks or (-1, 0, 1))]
    ms = [m for m in ms if at(f, v, m) is not None and a <= m <= b]
    a, b = (max(a, a + (b - a) * next((i for i in range(61) if at(f, v, a + (b - a) * i / 60) is not None), 0) / 60)), b
    if not ms:
        raise PicError("moved(): marks нүктелерінде функцияның мәні жоқ; marks=(…) бер")
    it = _it("move", {"v": str(v), "f": expr(f, v, "moved()"), "s": s, "r": [a, b], "m": ms, "lc": "y=" + T(sp.sympify(to) if to is not None else g)}, o)
    it.runs = [((v, f), v, a, b), ((v / M + R, K * f + U), v, a, b)]
    return it


def _var(v, what):
    if not isinstance(v, sp.Symbol):
        raise PicError(f"{what}: бірінші аргумент айнымалы болуы керек (x, y, t), ал мұнда {v}")
    return v


def _scan(f, v, a, b, what, m=48):
    """[a, b] бойымен аралау; ішінде мәні жоқ нүкте болса - қате."""
    got = []
    for i in range(m + 1):
        s = a + (b - a) * (i / m if 0 < i < m else 1e-9 if i == 0 else 1 - 1e-9)
        w = at(f, v, s)
        if w is None:
            raise PicError(f"{what}: {v}={s:.4g} нүктесінде «{T(f)}» функциясының нақты мәні жоқ; аралықты не функцияны тексер")
        got.append((s, w))
    return got


def _roots(g, a, b, m=240):
    """g таңбасы ауысатын жерлер."""
    out, h = [], (b - a) / m
    p, u = a + 1e-7 * h, g(a + 1e-7 * h)
    for i in range(1, m + 1):
        q = a + i * h if i < m else b - 1e-7 * h
        w = g(q)
        if u is not None and w is not None and u * w < 0:
            lo, hi = p, q
            for _ in range(50):
                c = (lo + hi) / 2
                lo, hi = (c, hi) if (g(c) or 0) * u > 0 else (lo, c)
            out.append((lo + hi) / 2)
        if w:
            p, u = q, w
    return out


def _quad(f, a, b, cuts=(), m=120):
    """Гаусс (5 нүкте) ұсақ бөліктермен: сурет шамасының Python жағындағы бақылауы."""
    xs = (0.0, 0.5384693101056831, -0.5384693101056831, 0.9061798459386640, -0.9061798459386640)
    ws = (0.5688888888888889, 0.4786286704993665, 0.4786286704993665, 0.2369268850561891, 0.2369268850561891)
    total, pts = 0.0, [a, *sorted(cuts), b]
    for lo, hi in zip(pts, pts[1:]):
        if hi - lo <= 0:
            continue
        k = max(4, round(m * (hi - lo) / (b - a)))
        h = (hi - lo) / k / 2
        # шеттерге қарай қоюланатын тор: түбір сияқты тік шеттерде де дәл болады
        for i in range(k):
            p, q = (hi - lo) * _ease(i / k) + lo, (hi - lo) * _ease((i + 1) / k) + lo
            c, r = (p + q) / 2, (q - p) / 2
            total += r * sum(w * f(c + r * x) for x, w in zip(xs, ws))
    return total


def _ease(u):
    return u * u * u * (10 - 15 * u + 6 * u * u)


MEASURE = ("area", "int", "dbl", "sect", "len", "tan", "osc", "near", "mean", "eps", "con", "roots", "turn", "pow", "push", "move")


@kind("plane")
class Plane(Kind):
    """Координаталық жазықтық: қисықтар, фигуралар, аудан, жанама, комплекс сандар."""
    OPTS = {"equal": None, "axes": None}
    ITEMS = {"curve", "par", "imp", "line", "pt", "vec", "seg", "poly", "circ", "ang", "fill", "reg", "area", "int", "dbl", "sect", "len", "tan", "osc", "near", "mean", "eps", "con", "cx", "roots", "turn", "pow", "knob", "gauge", "push", "move"}

    def build(self):
        its = self.items
        if not its:
            self.fail("кемінде бір бөлік керек: area(…), curve(…), point(…)")
        busy = [i.typ for i in its if i.typ in MEASURE or i.typ == "par" and "run" in i.d]
        knobs = [i for i in its if i.typ == "knob"]
        if len(busy) > 1:
            self.fail(f"бір суретте бір ғана өлшейтін бөлік болады, ал мұнда {len(busy)}: {', '.join(busy)}; екінші суретке бөл")
        if len(knobs) > 2:
            self.fail("knob екеуден аспауы керек")
        names = {k.sym for k in knobs}
        for it in its:
            if it.free - names:
                self.fail(f"{it.typ}: «{', '.join(sorted(map(str, it.free - names)))}» айнымалысы артық; параметр болса, knob({next(iter(it.free - names))}, (a, b)) қос")
        gs = [i for i in its if i.typ == "gauge"]
        if gs and not knobs:
            self.fail("gauge(…) үшін knob(…) керек")
        for i, g in enumerate(gs):
            g.d["kn"] = [knobs[0].d["a"], knobs[0].d["b"]]
            if i == 0:
                g.d["main"] = 1
        self._asym()
        self._push()
        self.EQUAL = bool(self.o["equal"]) if self.o["equal"] is not None else any(i.eq or i.typ in ("vec", "circ", "ang", "cx") for i in its)
        self.layers = [n for i in its for n in getattr(i, "extra", [])]
        d = {"it": [i.d for i in its], "win": self._win(), "late": self.layers}
        ax = self.o["axes"] or (("\\mathrm{Re}", "\\mathrm{Im}") if any(i.cx for i in its) else None)
        if ax:
            d["ax"] = [tag(a) if a else None for a in ax]
        if self._pi():
            d["xt"] = "pi"
        return d

    def _pi(self):
        """Ось π бөліктерімен белгілене ме: шекте π бар не тригонометриялық қисық."""
        w = [i.d for i in self.items if "a" in i.d and i.d.get("v") == "x" and i.typ in ("area", "int", "curve", "len", "mean")]
        whole = [q for q in w if all(isinstance(q[k], (int, float)) and abs(q[k] / math.pi * 12 - round(q[k] / math.pi * 12)) < 1e-6 for k in "ab") and (q["a"] or q["b"])]
        return bool(whole) and len(whole) == len(w) and not self.EQUAL

    def _asym(self):
        for it in self.items:
            if not hasattr(it, "limit"):
                continue
            fs = [(i.f, i.v) for i in self.items if i.typ == "curve" and not i.free and str(i.v) == "x"]
            if not fs:
                continue
            (x, y), good = it.limit, False
            for f, v in fs:
                if x is not None:
                    p = val(x)
                    good |= any((w := at(f, v, p + s * 1e-7)) is not None and abs(w) > max(1e3, 0) or (w is not None and (u := at(f, v, p + s * 1e-3)) is not None and abs(w) > abs(u) + 1 and abs(w) > 8) for s in (1, -1))
                else:
                    for s in (1e4, -1e4, 1e6, -1e6):
                        w, u = at(f, v, s), at(y[0], y[1], s) if y[0].free_symbols else val(y[0])
                        good |= w is not None and u is not None and abs(w - u) < 1e-2
            if not good:
                self.fail(f"asym({'x=' + str(x) if x is not None else 'y=' + str(y[0])}): суреттегі бірде-бір қисық бұл түзуге жақындамайды")

    def _push(self):
        it = next((i for i in self.items if i.typ == "push"), None)
        if not it:
            return
        reg = [i for i in self.items if i.typ == "reg"]
        if len(reg) != 1:
            self.fail("push(…) үшін бір region(…) керек")
        x_, y_ = reg[0].xy
        rows = []
        for g in reg[0].g:
            P = sp.Poly(sp.expand(g), x_, y_)
            if P.total_degree() > 1:
                self.fail(f"push(): облыстың шарттары сызықтық болуы керек, ал мұнда {g} ≥ 0")
            rows.append([float(P.coeff_monomial(m)) for m in (x_, y_, 1)])
        big, real_ = 1e4, []
        box = [[1, 0, big], [-1, 0, big], [0, 1, big], [0, -1, big]]
        def corners(rs):
            out = []
            for i, (a, b, c) in enumerate(rs):
                for p, q, r in rs[i + 1:]:
                    D = a * q - p * b
                    if abs(D) > 1e-12:
                        x, y = (b * r - q * c) / D, (p * c - a * r) / D
                        if all(u * x + v * y + w >= -1e-7 * (1 + abs(x) + abs(y)) for u, v, w in rs) and not any(abs(x - s) + abs(y - t) < 1e-7 for s, t in out):
                            out.append((x, y))
            return out
        real_, all_ = corners(rows), corners(rows + box)
        if not all_:
            self.fail("push(): шарттарды қанағаттандыратын нүкте жоқ")
        g, s = it.d["g"], 1 if it.goal == "max" else -1
        f = lambda p: g[0] * p[0] + g[1] * p[1]
        best = max(all_, key=lambda p: s * f(p))
        if max(abs(best[0]), abs(best[1])) > big / 2:
            self.fail(f"push(): облыс шектелмеген, {'ең үлкен' if s > 0 else 'ең кіші'} мән жоқ")
        cx, cy = sum(p[0] for p in all_) / len(all_), sum(p[1] for p in all_) / len(all_)
        V = sorted(all_, key=lambda p: math.atan2(p[1] - cy, p[0] - cx))
        w = [f(p) for p in real_]
        far, hi = (min(w), max(w)) if s > 0 else (max(w), min(w))
        gap = (hi - far) or s * (abs(hi) + 1)
        c0 = (sum(p[0] for p in real_) / len(real_), sum(p[1] for p in real_) / len(real_))
        it.d.update(V=[[val(round(q, 9)) for q in p] for p in V], best=val(round(f(best), 9)), lo=val(far), hi=val(hi + 0.3 * gap), s=val(far + 0.35 * gap), c0=[val(q) for q in c0])
        it.see, it.real = [p for p in real_], lambda: f(best) + it.k0
        if it.k0:
            self.fail("push(): мақсат функциясын бос мүшесіз бер")

    def _win(self):
        its, box = self.items, Box()
        knobs = [i for i in its if i.typ == "knob"]
        envs = [{}]
        if knobs:
            envs = [{k.sym: v for k, v in zip(knobs, vs)} for vs in zip(*[k.vals for k in knobs])]
        only = [i for i in its if i.typ not in ("knob", "gauge")]
        for env in envs:
            for it in only + knobs:
                for x, y in it.see:
                    box.add(*(at(sp.sympify(q), env) if env else at(sp.sympify(q), {}) for q in (x, y)))
                for (fx, fy), v, a, b in it.runs:
                    self._run(box, fx, fy, v, a, b, env, it)
        curves = [i for i in its if i.typ == "curve" and not i.runs]
        free = [c for c in curves if str(c.v) == "x"]
        if free or any(i.typ in ("imp", "reg") for i in its):
            tight = any(i.runs for i in only)                # шектелген бөлік болса, терезені сол анықтайды
            a, b = (min(box.x), max(box.x)) if tight and len(box.x) > 1 and max(box.x) - min(box.x) > 1e-6 else (None, None)
            for it in its:
                if it.typ in ("imp", "reg"):
                    self._field(box, it, envs[-1])
            for c in free:
                if a is None:
                    for x in self._interest(c, envs[-1]):
                        box.add(x)
            lo, hi = (min(box.x), max(box.x)) if box.x else (-4, 4)
            if hi - lo < 1e-6:
                lo, hi = lo - 3, hi + 3
            m = 0.3 * (hi - lo) if a is None else 0
            box.add(lo - m).add(hi + m)
            top = Box()                                      # мазмұнды нүктелердің биіктігі
            for c in free:
                for env in envs:
                    for x in self._interest(c, env):
                        for d_ in (-1e-3, 1e-3):
                            top.add(None, at(c.f, {**env, c.v: x + d_}))
            ys = [q for q in top.y + box.y if abs(q) < 60]
            span_ = max(ys) - min(ys) if ys else 0
            for c in free:
                for env in envs:
                    one = Box()
                    self._run(one, c.v, c.f, c.v, lo - m, hi + m, env, c, soft=True)
                    if span_ > 0.15 * (max(one.y, default=0) - min(one.y, default=0)):
                        one.y = [max(min(ys) - 0.4 * span_, min(max(ys) + 0.4 * span_, q)) for q in one.y]
                    box |= one
        for c in curves:
            if str(c.v) == "y":
                lo, hi = (min(box.y), max(box.y)) if len(box.y) > 1 and max(box.y) > min(box.y) else (-3, 3)
                box.add(None, lo).add(None, hi)
                self._run(box, c.f, c.v, c.v, lo, hi, envs[-1], c, soft=True)
        return box.win(equal=self.EQUAL)

    @staticmethod
    def _run(box, fx, fy, v, a, b, env, it, soft=False):
        """Қисық бойындағы нүктелер; шексіздікке кететін тармақ терезені созып жібермейді."""
        got, m = [], 90
        for i in range(m + 1):
            s = a + (b - a) * (i / m if 0 < i < m else 1e-7 if i == 0 else 1 - 1e-7)
            p = [at(sp.sympify(q), {**env, v: s}) for q in (fx, fy)]
            if None not in p and all(abs(q) < 1e12 for q in p):
                got.append(p)
        if not got:
            if not env:
                raise PicError(f"{it.typ}(): ({a:.4g}, {b:.4g}) аралығында функцияның бірде-бір нақты мәні жоқ")
            return
        for k in (0, 1):
            q = sorted(p[k] for p in got)
            lo, hi = q[0], q[-1]
            n = len(q)
            if n > 12:
                q1, q3 = q[n // 5], q[-1 - n // 5]
                w = (q3 - q1) * (1.1 if soft else 2.2) + 1e-9 + (0.3 if soft else 0.8)
                if hi - lo > 3.2 * (q3 - q1 + 0.4):
                    lo, hi = max(lo, q1 - w), min(hi, q3 + w)
            for p in (lo, hi):
                box.add(p, None) if k == 0 else box.add(None, p)

    def _interest(self, c, env):
        """Қисықтың мазмұнды нүктелері: нөлдері, экстремумдары, шексіздікке кететін жерлері."""
        g = lambda s: at(c.f, {**env, c.v: s})
        xs = [-12 + 24 * i / 480 + 1e-4 for i in range(481)]
        ys = [g(s) for s in xs]
        out = []
        for i in range(1, 480):
            p, q, r = ys[i - 1], ys[i], ys[i + 1]
            if q is None:
                if p is not None or r is not None:
                    out.append(xs[i])
                continue
            if p is not None and p * q < 0:
                out.append(xs[i])
            if p is not None and r is not None and (q - p) * (r - q) < 0:
                out.append(xs[i])
        out.sort(key=abs)
        return sorted(out[:5] + ([0.0] if g(0.0) is not None or not out else [])) or [-3.0, 3.0]

    def _field(self, box, it, env):
        """Айқын емес қисық пен облыстың шегі: торды аралап табылады."""
        F = [(it.F[0], it.F[1], it.F[2])] if it.typ == "imp" else [(g, *it.xy) for g in it.g]
        for R in (3.0, 7.0, 16.0, 40.0):
            n, hit = 36, []
            vs = [[[at(f, {**env, a: -R + 2 * R * i / n + 1e-4, b: -R + 2 * R * j / n + 1e-4}) for f, a, b in F] for j in range(n + 1)] for i in range(n + 1)]
            for i in range(n + 1):
                for j in range(n + 1):
                    v = vs[i][j]
                    if it.typ == "reg":
                        ok_ = all(q is not None and q >= 0 for q in v)
                    else:
                        ok_ = v[0] is not None and any(0 <= p <= n and 0 <= q <= n and vs[p][q][0] is not None and vs[p][q][0] * v[0] <= 0 for p, q in ((i + 1, j), (i, j + 1)))
                    if ok_:
                        hit.append((-R + 2 * R * i / n, -R + 2 * R * j / n))
            if not hit:
                continue
            x, y = [p[0] for p in hit], [p[1] for p in hit]
            inner = max(map(abs, x + y)) < R * 0.98
            if inner:
                for p, q in ((min(x), min(y)), (max(x), max(y))):
                    box.add(p, q)
                return
            if min(max(abs(p), abs(q)) for p, q in hit) < 0.6 * R:   # шексіз қисық: басына жақын бөлігі
                for g in (-0.92 * R, 0.92 * R):
                    box.add(max(min(x), min(max(x), g)), max(min(y), min(max(y), g)))
                return
        if it.typ == "imp" or it.typ == "reg":
            self.fail(f"{'region' if it.typ == 'reg' else 'curve'}(): бұл шарттарды қанағаттандыратын нүкте табылмады")

    def truth(self):
        for it in self.items:
            if it.typ == "gauge" and it.best and it.d.get("main"):
                k = next(i for i in self.items if i.typ == "knob")
                s = -1 if it.best == "max" else 1
                return s * _least(lambda q: s * at(it.e, k.sym, q) if at(it.e, k.sym, q) is not None else math.inf, k.d["a"], k.d["b"])[1]
            if it.real:
                if hasattr(it, "all") and getattr(self.pic, "want", None) is not None:
                    return min(it.all, key=lambda c: abs(c - self.pic.want))
                return it.real()
        return None


from sympy import Max, Min, Piecewise  # noqa: E402  бөлікті функция мен шектеу авторға да керек

__all__ += ["Max", "Min", "Piecewise", "polar", "curve", "line", "asym", "point", "points", "vec", "segment", "polygon", "circle", "angle", "fill", "region", "area", "integral", "riemann", "double", "sector", "length", "tangent", "curvature", "nearest", "mean", "eps", "conic", "cplx", "roots", "zmul", "powers", "knob", "gauge", "push", "moved"]
