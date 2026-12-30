# © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама (LICENSE-PROPRIETARY.md, COPYRIGHT.md).
"""«Есептің суреті», кеңістік: Pic("space", …). Шектер интегралдағыдай жазылады, алдымен ішкісі. Нұсқаулық: docs/MATH-TALDAU-SURET-3D.md.

    Pic("space", solid((z, 0, 4 - x**2 - y**2), (y, -sqrt(4 - x**2), sqrt(4 - x**2)), (x, -2, 2)), exact=8*pi, cap="Қиманы жылжытып, денені қабаттап жина.")
    Pic("space", solid((z, 0, 4 - r**2), (r, 0, 2), (theta, 0, 2*pi)), …)            цилиндрлік: r, theta (не phi), z
    Pic("space", solid((rho, 0, 2), (phi, 0, pi/3), (theta, 0, 2*pi)), …)            сфералық: phi - Oz осінен
    Pic("space", turn(sqrt(x), (0, 4)), …)     Pic("space", surf(x*y, (y, -1, 1), (x, -1, 1), tangent=(1, 1)), …)

Әр суреттің өлшейтін шамасы бар (көлем, масса, ағын, аудан, ұзындық, қашықтық). Сол шама осы файлда бөлек есептеледі де, автордың exact= мәнімен салыстырылады."""
import math

import sympy as sp

from pic import Item, Kind, PicError, kind, tag, val
from _tex import T, TexError, src

PLANE_ANGLE, NAMES = ("theta", "phi", "varphi", "θ", "φ", "ϕ"), {"varphi": "phi", "φ": "phi", "ϕ": "phi", "θ": "theta", "ρ": "rho", "R": "r"}
sx, sy, sz = (sp.Symbol(c, real=True) for c in "xyz")


# ---------------------------------------------------------------- өрнек пен квадратура
def _canon(e):
    """Айнымалылары аты бойынша бірыңғай (нақты) символға ауысады: x пен Symbol('x') бір нәрсе болып саналады."""
    e = sp.sympify(e)
    return e.subs({s: sp.Symbol(NAMES.get(s.name, s.name), real=True) for s in e.free_symbols}, simultaneous=True)


def _plain(e):
    """Max пен Min модуль арқылы жазылады: браузердің парсері мен сынық табатын код оны түсінеді."""
    def fold(args, s):
        out = args[0]
        for a in args[1:]:
            out = (out + a + s * sp.Abs(out - a)) / 2
        return out
    e = e.replace(lambda q: isinstance(q, sp.Max), lambda q: fold(list(q.args), 1)).replace(lambda q: isinstance(q, sp.Min), lambda q: fold(list(q.args), -1))
    if e.has(sp.Piecewise):
        raise PicError("бөлікті функция (Piecewise) кеңістік суретіне жарамайды: денені бірнеше бөлікке бөл, solid([шектер], [шектер])")
    return e


def _str(e, names, what):
    e = _plain(_canon(e))
    alien = sorted(s.name for s in e.free_symbols if s.name not in names)
    if alien:
        raise PicError(f"{what}: «{T(e)}» өрнегінде артық айнымалы бар: {', '.join(alien)}; рұқсат: {', '.join(names) or 'ешқайсысы, сан болуы керек'}")
    if e.has(sp.oo, -sp.oo, sp.zoo, sp.nan):
        raise PicError(f"{what}: «{T(e)}» шектелмеген, суретке сыймайды")
    try:
        return src(e)
    except TexError as x:
        raise PicError(f"{what}: {x}") from None


def _sq(v):
    return math.sqrt(v) if v > 0 else 0.0 if v > -1e-9 else float("nan")


_SAFE = [{"sqrt": _sq, "Abs": abs, "asin": lambda v: math.asin(max(-1.0, min(1.0, v))) if abs(v) < 1 + 1e-9 else math.nan, "acos": lambda v: math.acos(max(-1.0, min(1.0, v))) if abs(v) < 1 + 1e-9 else math.nan}, "math"]


def _fun(e, names):
    f = sp.lambdify([sp.Symbol(n, real=True) for n in names], _plain(_canon(e)), modules=_SAFE)

    def g(*a):
        try:
            v = f(*a)
            return v.real if isinstance(v, complex) and abs(v.imag) < 1e-12 else math.nan if isinstance(v, complex) else float(v)
        except (ValueError, ZeroDivisionError, OverflowError):
            return math.nan
    return g


def _nodes(m):
    out = []
    for i in range(m):
        c = math.cos(math.pi * (i + .75) / (m + .5))
        for _ in range(60):
            p0, p1 = 1.0, c
            for j in range(2, m + 1):
                p0, p1 = p1, ((2 * j - 1) * c * p1 - (j - 1) * p0) / j
            d = m * (c * p1 - p0) / (c * c - 1)
            c -= p1 / d
        s = (1 - c) / 2
        out.append(((1 - math.cos(math.pi * s)) / 2, math.pi / 2 * math.sin(math.pi * s) / ((1 - c * c) * d * d)))
    return out


_G12, _G20 = _nodes(12), _nodes(20)


def quad(f, a, b, deep=0):
    """Бір еселі интеграл: екі дәлдікті салыстырады, айырмасы бар жерде (сынық, ерекшелік) кесіндіні екіге бөледі."""
    if a == b:
        return 0.0
    h, s, t = b - a, 0.0, 0.0
    for u, w in _G12:
        s += w * f(a + h * u)
    for u, w in _G20:
        t += w * f(a + h * u)
    if math.isnan(t) or abs(s - t) * abs(h) <= 1e-10 * (1 + abs(t * h)) or deep > 13:
        return t * h
    m = (a + b) / 2
    return quad(f, a, m, deep + 1) + quad(f, m, b, deep + 1)


# ---------------------------------------------------------------- шектер
def _lim(q, what):
    if not isinstance(q, (tuple, list, sp.Tuple)) or len(q) != 3 or not isinstance(q[0], sp.Symbol):
        raise PicError(f"{what}: шек (айнымалы, төменгі, жоғарғы) түрінде беріледі, мысалы (x, 0, 2); ал мұнда {q}")
    return [NAMES.get(q[0].name, q[0].name), _canon(q[1]), _canon(q[2])]


CROSS = {"z": (sx, sy), "x": (sy, sz), "y": (sx, sz)}       # цилиндрлік жүйеде r cos, r sin болатын координаталар: осі z, x не y


def _polar(e, ang, ax):
    """x, y -> r cos, r sin: цилиндрлік шекте автор x**2 + y**2 деп жаза береді."""
    r, a, (u, v) = sp.Symbol("r", real=True), sp.Symbol(ang, real=True), CROSS[ax]
    return sp.simplify(e.subs({u: r * sp.cos(a), v: r * sp.sin(a)}, simultaneous=True)) if e.free_symbols & {u, v} else e


def _flat(e):
    """Тығыздық: r, theta, rho арқылы берілсе де, браузерге x, y, z түрінде барады."""
    r, th, ph, ro = (sp.Symbol(n, real=True) for n in ("r", "theta", "phi", "rho"))
    e = _canon(e)
    if ro in e.free_symbols:
        e = e.subs(ph, sp.acos(sz / ro)).subs(ro, sp.sqrt(sx**2 + sy**2 + sz**2))
    return e.subs({r: sp.sqrt(sx**2 + sy**2), th: sp.atan2(sy, sx), ph: sp.atan2(sy, sx)}, simultaneous=True)


class _Body:
    """Дененің шектері: жүйесін өзі таниды, тексереді, көлемі мен массасын есептейді."""

    def __init__(self, parts, about="z", what="solid()"):
        self.what, self.parts, self.strs, self.c, self.ax = what, [], [], None, about
        for lims in parts:
            if len(lims) != 3:
                raise PicError(f"{what}: үш шек керек (ішкі, ортаңғы, сыртқы), ал мұнда {len(lims)}")
            L = [_lim(q, what) for q in lims]
            names = {q[0] for q in L}
            if len(names) != 3:
                raise PicError(f"{what}: үш шектің айнымалылары әртүрлі болуы керек, ал мұнда {', '.join(q[0] for q in L)}")
            c = "xyz" if names == {"x", "y", "z"} else "cyl" if about in names and names & {"r", "rho"} and names & {"theta", "phi"} else "sph" if names == {"rho", "phi", "theta"} or names == {"r", "phi", "theta"} else None
            if c is None:
                raise PicError(f"{what}: айнымалылар {', '.join(sorted(names))}; рұқсат: x, y, z не r, theta (phi), z не rho, phi, theta")
            if c == "cyl":
                L = [["r" if q[0] == "rho" else q[0]] + [e.subs(sp.Symbol("rho", real=True), sp.Symbol("r", real=True)) for e in q[1:]] for q in L]
            if c == "sph":
                L = self._sphere([["rho" if q[0] == "r" else q[0]] + [e.subs(sp.Symbol("r", real=True), sp.Symbol("rho", real=True)) for e in q[1:]] for q in L])
            if self.c not in (None, c):
                raise PicError(f"{what}: бөліктердің бәрі бір координата жүйесінде болуы керек")
            self.c = c
            if c == "cyl":
                ang = next(q[0] for q in L if q[0] in PLANE_ANGLE)
                L = [[q[0]] + [_polar(e, ang, about) for e in q[1:]] for q in L]
            self.parts.append(L)
        self._check()

    def _sphere(self, L):
        """phi - Oz осінен, theta - айналу бұрышы. Автор керісінше белгілесе (phi 2pi-ге дейін), аттары ауысады."""
        top = {q[0]: abs(val(q[2])) if not q[2].free_symbols else 0 for q in L}
        if top.get("phi", 0) > math.pi + 1e-9 and top.get("theta", 0) <= math.pi + 1e-9:
            swap = {"phi": "theta", "theta": "phi"}
            s = {sp.Symbol(a, real=True): sp.Symbol(b, real=True) for a, b in swap.items()}
            L = [[swap.get(q[0], q[0])] + [e.subs(s, simultaneous=True) for e in q[1:]] for q in L]
        return L

    def _check(self):
        for L in self.parts:
            (ci, _, _), (bi, _, _), (ai, _, _) = L
            self.strs.append([[ci, *(_str(e, (ai, bi), f"{self.what}: {ci} шегі") for e in L[0][1:])], [bi, *(_str(e, (ai,), f"{self.what}: {bi} шегі") for e in L[1][1:])],
                              [ai, *(_str(e, (), f"{self.what}: сыртқы {ai} шегі") for e in L[2][1:])]])
            a0, a1 = val(L[2][1]), val(L[2][2])
            if not a0 < a1:
                raise PicError(f"{self.what}: {ai} айнымалысының төменгі шегі жоғарғысынан кіші болуы керек: {L[2][1]} … {L[2][2]}")
            b, c, seen = [_fun(e, (ai,)) for e in L[1][1:]], [_fun(e, (ai, bi)) for e in L[0][1:]], 0.0
            for i in range(9):
                a = a0 + (a1 - a0) * (i + .5) / 9
                p, q = b[0](a), b[1](a)
                self._pair(p, q, bi, f"{ai}={a:.3g}")
                for j in range(9):
                    m = p + (q - p) * (j + .5) / 9
                    u, w = c[0](a, m), c[1](a, m)
                    self._pair(u, w, ci, f"{ai}={a:.3g}, {bi}={m:.3g}")
                    seen = max(seen, w - u)
            if seen < 1e-9:
                raise PicError(f"{self.what}: дененің қалыңдығы нөлге тең, {ci} шектерін тексер")
            L.append((b, c, a0, a1))

    def _pair(self, lo, hi, name, where):
        if math.isnan(lo) or math.isnan(hi):
            raise PicError(f"{self.what}: {where} болғанда {name} шегінің нақты мәні жоқ; түбір астын не аралықты тексер")
        if lo > hi + 1e-9 * (1 + abs(hi)):
            raise PicError(f"{self.what}: {where} болғанда {name} төменгі шегі ({lo:.4g}) жоғарғысынан ({hi:.4g}) үлкен; шектердің орны ауысып кеткен не дене екі бөлікке бөлінуі керек")

    def integral(self, dens=None):
        """∭ dens dV, Якобиан өзі қосылады. dens жоқ болса - көлем (ішкі интеграл формуламен алынады)."""
        total = 0.0
        for L in self.parts:
            (ci, *_), (bi, *_), (ai, *_) = L[:3]
            b, c, a0, a1 = L[3]
            J = {"xyz": sp.Integer(1), "cyl": sp.Symbol("r", real=True), "sph": sp.Symbol("rho", real=True)**2 * sp.sin(sp.Symbol("phi", real=True)), "aff": sp.Integer(1)}[self.c]
            v = sp.Symbol(ci, real=True)
            if dens is None:
                P = _fun(sp.integrate(J, v), (ai, bi, ci))
                total += quad(lambda p: quad(lambda q: P(p, q, c[1](p, q)) - P(p, q, c[0](p, q)), b[0](p), b[1](p)), a0, a1)
                continue
            g = _fun(self.local(dens) * J, (ai, bi, ci))
            total += quad(lambda p: quad(lambda q: quad(lambda s: g(p, q, s), c[0](p, q), c[1](p, q)), b[0](p), b[1](p)), a0, a1)
        return total

    def local(self, e):
        """Кеңістік өрнегі (x, y, z) -> дененің өз айнымалылары."""
        e = _canon(e)
        if self.c == "cyl":
            r, a = sp.Symbol("r", real=True), sp.Symbol(next(q[0] for q in self.parts[0][:3] if q[0] in PLANE_ANGLE), real=True)
            u, v = CROSS[self.ax]
            return e.subs({u: r * sp.cos(a), v: r * sp.sin(a)}, simultaneous=True)
        if self.c == "sph":
            ro, ph, th = (sp.Symbol(n, real=True) for n in ("rho", "phi", "theta"))
            return e.subs({sx: ro * sp.sin(ph) * sp.cos(th), sy: ro * sp.sin(ph) * sp.sin(th), sz: ro * sp.cos(ph)}, simultaneous=True)
        return e

    def data(self):
        return {"c": self.c, **({"ax": self.ax} if self.c == "cyl" and self.ax != "z" else {}), "p": self.strs}


def _field(F, what):
    F = list(F) if isinstance(F, (tuple, list, sp.MatrixBase, sp.Tuple)) else []
    if len(F) != 3:
        raise PicError(f"{what}: векторлық өріс (P, Q, R) түрінде үш өрнекпен беріледі")
    return [_flat(e) for e in F], [_str(_flat(e), ("x", "y", "z"), what) for e in F]


def _vec(p, what):
    p = list(p) if isinstance(p, (tuple, list, sp.MatrixBase, sp.Tuple)) else [p]
    if len(p) != 3:
        raise PicError(f"{what}: үш координата керек, мысалы (1, -2, 3); ал мұнда {p}")
    return [val(v, what) for v in p]


def _cross(a, b):
    return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]


def _dot(a, b):
    return sum(p * q for p, q in zip(a, b))


def _len(a):
    return math.sqrt(_dot(a, a))


# ---------------------------------------------------------------- авторға арналған функциялар: дене
def solid(*lims, dens=None, flux=None, by=None, **o):
    """Интегралдың шектерімен берілген дене: solid((z, 0, 4 - x**2 - y**2), (y, …), (x, …)), ішкі шегі бірінші.
    Бірнеше бөлік: solid([шектер], [шектер]). dens - тығыздық (масса өлшенеді); flux=(P, Q, R) - бетінен шығатын ағын (Гаусс-Остроградский);
    by=x - алғашқы қималау бағыты (сыртқы айнымалы не x, y, z)."""
    parts = lims if lims and isinstance(lims[0], list) else [lims]
    B = _Body(parts)
    d = B.data()
    if by is not None:
        name = NAMES.get(str(by), str(by))
        if name not in {"x", "y", "z", B.parts[0][2][0]}:
            raise PicError(f"solid(by={by}): қималау бағыты {B.parts[0][2][0]}, x, y не z бола алады")
        d["by"] = name
    if dens is not None and flux is not None:
        raise PicError("solid(): dens мен flux бірге берілмейді, екі сурет жаса")
    if dens is not None:
        d["f"] = _str(_flat(dens), ("x", "y", "z"), "solid(dens=…)")
        f = _fun(d_ := _flat(dens), ("x", "y", "z"))
        if any(f(*p) < -1e-9 for p in _inside(B)):
            raise PicError(f"solid(dens=…): тығыздық теріс болып кетеді: {T(d_)}")
    if flux is not None:
        F, d["F"] = _field(flux, "solid(flux=…)")
        div = sp.expand(sum(sp.diff(e, v) for e, v in zip(F, (sx, sy, sz))))
    it = Item("solid", d, **o)
    it.real = (lambda: B.integral(dens)) if dens is not None else (lambda: B.integral(div)) if flux is not None else (lambda: B.integral())
    return it


def _inside(B):
    """Дененің ішіндегі бірнеше нүкте."""
    for L in B.parts:
        (ci, *_), (bi, *_), (ai, *_) = L[:3]
        b, c, a0, a1 = L[3]
        P = [_fun(B.local(v), (ai, bi, ci)) for v in (sx, sy, sz)]
        for i in range(4):
            a = a0 + (a1 - a0) * (i + .5) / 4
            for j in range(4):
                m = b[0](a) + (b[1](a) - b[0](a)) * (j + .5) / 4
                for k in range(3):
                    s = c[0](a, m) + (c[1](a, m) - c[0](a, m)) * (k + .5) / 3
                    yield [f(a, m, s) for f in P]


def turn(f, r, g=0, about=None, area=False, **o):
    """Айналу денесі. turn(sqrt(x), (0, 4)) - y = f(x) астындағы фигура Ox осімен айналады; g - ішкі шекарасы (сақина).
    about=y - Oy осімен: f(x) берілсе, қабықшалармен; f(y) берілсе, дискілермен. area=True - айналу бетінің ауданы."""
    f, g = _canon(f), _canon(g)
    if not isinstance(r, (tuple, list, sp.Tuple)) or len(r) != 2:
        raise PicError(f"turn(): аралық (a, b) түрінде беріледі, ал мұнда {r}")
    vs = sorted({s.name for s in f.free_symbols | g.free_symbols})
    v = vs[0] if vs else "x"
    if len(vs) > 1 or v not in ("x", "y"):
        raise PicError(f"turn(): функция бір ғана x не y айнымалысына тәуелді болуы керек, ал мұнда {', '.join(vs)}")
    ax = str(about) if about is not None else v
    if ax not in ("x", "y"):
        raise PicError(f"turn(about={about}): айналу осі x не y")
    a, b = val(r[0]), val(r[1])
    if not a < b:
        raise PicError(f"turn(): аралықтың сол ұшы оң ұшынан кіші болуы керек: {r[0]} … {r[1]}")
    R, t = sp.Symbol("r", real=True), sp.Symbol("theta", real=True)
    s = sp.Symbol(v, real=True)
    F, G = _fun(f, (v,)), _fun(g, (v,))
    for i in range(41):
        m = a + (b - a) * (i + 1e-6) / (40 + 2e-6)
        p, q = F(m), G(m)
        if math.isnan(p) or math.isnan(q):
            raise PicError(f"turn(): {v}={m:.3g} болғанда функцияның нақты мәні жоқ")
        if ax == v and (q < -1e-9 or p < q - 1e-9):
            raise PicError(f"turn(): {v}={m:.3g} болғанда g ≤ f шарты бұзылды не қисық осьтен төмен түсті: f={p:.4g}, g={q:.4g}")
        if ax != v and (m < -1e-9 or p < q - 1e-9):
            raise PicError(f"turn(about={ax}): фигура {ax} осінің бір жағында жатуы керек және g ≤ f болуы керек ({v}={m:.3g})")
    if area:
        if ax != v:
            raise PicError(f"turn(area=True): қисықты {ax} айнымалысы арқылы жаз, мысалы turn(sqrt(y), (0, 4), area=True)")
        it = Item("band", {"ax": ax, "f": _str(f, (v,), "turn()"), "a": a, "b": b}, **o)
        df = _fun(sp.diff(f, s), (v,))
        it.real = lambda: 2 * math.pi * quad(lambda m: F(m) * math.sqrt(1 + df(m)**2), a, b)
        return it
    lims = [(t, 0, 2 * sp.pi), (R, g, f), (s, r[0], r[1])] if ax == v else [(sp.Symbol(ax, real=True), g.subs(s, R), f.subs(s, R)), (t, 0, 2 * sp.pi), (R, r[0], r[1])]
    B = _Body([lims], ax, "turn()")
    it = Item("solid", {**B.data(), "turn": 1, "pf": [v, _str(g, (v,), "turn()"), _str(f, (v,), "turn()"), a, b]}, **o)
    it.real = lambda: B.integral()
    return it


def cell3(a, b, c, o=(0, 0, 0), tetra=False, **k):
    """Векторларға салынған параллелепипед не тетраэдр (tetra=True): аралас көбейтіндінің көлемі. a, b, c - векторлар, o - төбесі."""
    e = [_vec(o, "cell3(o=…)"), _vec(a, "cell3(): a"), _vec(b, "cell3(): b"), _vec(c, "cell3(): c")]
    D = _dot(e[1], _cross(e[2], e[3]))
    if abs(D) < 1e-9:
        raise PicError("cell3(): үш вектор компланар, көлемі нөл")
    p = [["w", "0", "1-u-v" if tetra else "1"], ["v", "0", "1-u" if tetra else "1"], ["u", "0", "1"]]
    it = Item("solid", {"c": "aff", "e": e, "p": [p], "vec": 1}, **k)
    it.real = lambda: abs(D) / (6 if tetra else 1)
    return it


# ---------------------------------------------------------------- бет, қисық
class _Skin:
    """Бет: z = f(x, y) (не x = f(y, z), y = f(x, z)) не параметрлік r(u, v)."""

    def __init__(self, z, lims, what):
        self.what = what
        if len(lims) != 2:
            raise PicError(f"{what}: екі шек керек (ішкі, сыртқы), ал мұнда {len(lims)}")
        L = [_lim(q, what) for q in lims]
        (vi, b0, b1), (vo, a0, a1) = L
        self.v = [[vi, _str(b0, (vo,), f"{what}: {vi} шегі"), _str(b1, (vo,), f"{what}: {vi} шегі")], [vo, _str(a0, (), f"{what}: сыртқы {vo} шегі"), _str(a1, (), f"{what}: сыртқы {vo} шегі")]]
        self.lim, self.names = L, (vo, vi)
        self.a = val(a0), val(a1)
        if not self.a[0] < self.a[1]:
            raise PicError(f"{what}: {vo} айнымалысының төменгі шегі жоғарғысынан кіші болуы керек")
        self.b = _fun(b0, (vo,)), _fun(b1, (vo,))
        polar = {vi, vo} & {"r", "rho"} and {vi, vo} & {"theta", "phi"} and not isinstance(z, (tuple, list, sp.MatrixBase, sp.Tuple))
        if isinstance(z, (tuple, list, sp.MatrixBase, sp.Tuple)):
            z = list(z)
            if len(z) != 3:
                raise PicError(f"{what}: параметрлік бет (X, Y, Z) түрінде үш өрнекпен беріледі")
            self.r, self.d = [_canon(e) for e in z], {"r": [_str(e, (vo, vi), what) for e in z]}
        else:
            z = _canon(z)
            if polar:
                r, t = sp.Symbol("r", real=True), sp.Symbol(({vi, vo} & {"theta", "phi"}).pop(), real=True)
                self.v = [["r" if q[0] == "rho" else q[0], *q[1:]] for q in self.v]
                self.names = tuple("r" if n == "rho" else n for n in self.names)
                z = z.subs(sp.Symbol("rho", real=True), r)
                self.r, xy = [r * sp.cos(t), r * sp.sin(t), z.subs({sx: r * sp.cos(t), sy: r * sp.sin(t)}, simultaneous=True)], z.subs({r: sp.sqrt(sx**2 + sy**2), t: sp.atan2(sy, sx)}, simultaneous=True)
                self.d = {"z": _str(xy, ("x", "y"), what)}
            else:
                free = {"x", "y", "z"} - {vi, vo}
                if len(free) != 1:
                    raise PicError(f"{what}: шектердің айнымалылары x, y, z-тің екеуі, r мен theta не параметрлік беттің екі параметрі болуы керек; ал мұнда {vi}, {vo}")
                h = free.pop()
                names = tuple(n for n in "xyz" if n != h)
                self.d = {"z": _str(z, names, what), **({"h": h} if h != "z" else {})}
                self.r = [z if n == h else sp.Symbol(n, real=True) for n in "xyz"]
        self.P = [_fun(e, self.names) for e in self.r]
        for i in range(8):
            a = self.a[0] + (self.a[1] - self.a[0]) * (i + .5) / 8
            p, q = self.b[0](a), self.b[1](a)
            if math.isnan(p) or math.isnan(q) or p > q + 1e-9:
                raise PicError(f"{what}: {vo}={a:.3g} болғанда {vi} шектері дұрыс емес ({p:.4g} … {q:.4g})")
            for j in range(8):
                if any(math.isnan(f(a, p + (q - p) * (j + .5) / 8)) for f in self.P):
                    raise PicError(f"{what}: {vo}={a:.3g}, {vi}={p + (q - p) * (j + .5) / 8:.3g} нүктесінде беттің нақты мәні жоқ")

    def normal(self):
        """r_сыртқы × r_ішкі."""
        a, b = (sp.Symbol(n, real=True) for n in self.names)
        return _cross([sp.diff(e, a) for e in self.r], [sp.diff(e, b) for e in self.r])

    def on(self, e):
        return _canon(e).subs(dict(zip((sx, sy, sz), self.r)), simultaneous=True)

    def over(self, e):
        """∬ e d(сыртқы) d(ішкі)."""
        g = _fun(e, self.names)
        return quad(lambda a: quad(lambda b: g(a, b), self.b[0](a), self.b[1](a)), *self.a)

    def sign(self, side, center):
        """Нормальдің таңбасы: up, down, out, in."""
        a = self.a[0] + .57 * (self.a[1] - self.a[0])
        b = self.b[0](a) + .57 * (self.b[1](a) - self.b[0](a))
        n, p = [_fun(e, self.names)(a, b) for e in self.normal()], [f(a, b) for f in self.P]
        k = n[2] if side in ("up", "down") else _dot([q - c for q, c in zip(p, center)], n)
        if abs(k) < 1e-9 * (1 + _len(n)):
            raise PicError(f'{self.what}: side="{side}" бұл бетке сай емес, нормаль ол бағытқа қарамайды; {"out" if side in ("up", "down") else "up"} деп көр')
        return (1 if k > 0 else -1) * (-1 if side in ("down", "in") else 1)

    def data(self):
        return {**self.d, "v": self.v}


def surf(z, *lims, side=None, flux=None, curl=None, dens=None, area=False, level=False, tangent=None, path=None, marks=(), center=(0, 0, 0), top=None, **o):
    """Бет. surf(x**2 - y**2, (y, -1, 1), (x, -1, 1)) - z = f(x, y); облысы қисық та, полярлық та (r, theta) бола алады; surf((X, Y, Z), (u, …), (v, …)) - параметрлік.
    Бір ғана өлшеу таңдалады:
      flux=(P, Q, R), side="up|down|out|in" - ағын;  curl=(P, Q, R), side=… - Стокс (контур бойынша айналым);  dens=f - ∬ f dS;  area=True - ауданы;
      level=True - деңгей сызықтары мен қиюшы жазықтық;  tangent=(x0, y0) - жанама жазықтық, нормаль, дербес туындылар;
      path=((X, Y), (t, a, b)) - шарт қисығы: бет бойындағы биіктігі. marks=[((x, y), "белгі"), …] - экстремум, ер нүктесі."""
    S = _Skin(z, lims, "surf()")
    d, graph = S.data(), "z" in S.d and "h" not in S.d
    used = [n for n, v in (("flux", flux), ("curl", curl), ("dens", dens), ("area", area or None), ("level", level or None), ("tangent", tangent), ("path", path)) if v is not None]
    if len(used) > 1 and set(used) != {"level", "path"}:
        raise PicError(f"surf(): бір суретте бір ғана өлшеу болады, ал мұнда {', '.join(used)}")
    if top is not None:
        d["top"] = val(top, "surf(top=…)")
    real = None
    if (flux is not None or curl is not None) and side not in ("up", "down", "out", "in"):
        raise PicError('surf(): ағын мен айналымға нормальдің жағы керек: side="up", "down", "out" не "in"')
    if flux is not None or curl is not None:
        F, fs = _field(flux if flux is not None else curl, "surf(flux=…)" if flux is not None else "surf(curl=…)")
        d.update({"side": side, ("F" if flux is not None else "rot"): fs})
        if any(center):
            d["o"] = _vec(center, "surf(center=…)")
        if curl is not None:
            P, Q, R = F
            F = [sp.diff(R, sy) - sp.diff(Q, sz), sp.diff(P, sz) - sp.diff(R, sx), sp.diff(Q, sx) - sp.diff(P, sy)]
        k, N = S.sign(side, [val(c) for c in center]), S.normal()
        real = lambda: k * S.over(sum(S.on(f) * n for f, n in zip(F, N)))  # noqa: E731
    if dens is not None or area:
        N = S.normal()
        if dens is not None:
            d["f"] = _str(_flat(dens), ("x", "y", "z"), "surf(dens=…)")
        else:
            d["area"] = 1
        w = sp.sqrt(sum(n**2 for n in N))
        real = lambda: S.over(S.on(_flat(dens) if dens is not None else 1) * w)  # noqa: E731
    if (level or tangent is not None or path is not None or marks) and not graph:
        raise PicError("surf(): level, tangent, path, marks тек z = f(x, y) түріндегі бетке беріледі")
    if level:
        d["lev"] = 1 if level is True else [val(c, "surf(level=…)") for c in (level if isinstance(level, (list, tuple)) else [level])]
    f = _fun(S.r[2], S.names) if graph and set(S.names) == {"x", "y"} else None
    xy = _fun(_canon(z) if graph and f else S.d.get("z", 0), ("x", "y")) if graph and f else None
    if tangent is not None:
        p = [val(v, "surf(tangent=…)") for v in tangent]
        if len(p) != 2:
            raise PicError("surf(tangent=(x0, y0)): жанасу нүктесінің екі координатасы керек")
        d["tan"] = p
    if path is not None:
        try:
            (X, Y), (t, a, b) = path
        except (TypeError, ValueError):
            raise PicError("surf(path=…): ((X(t), Y(t)), (t, a, b)) түрінде бер") from None
        d["way"] = {"r": [_str(X, (t.name,), "surf(path=…)"), _str(Y, (t.name,), "surf(path=…)")], "v": [t.name, _str(a, (), "surf(path=…)"), _str(b, (), "surf(path=…)")]}
    if marks:
        d["m"] = []
        for q in marks:
            p, lab = (q if isinstance(q[0], (tuple, list, sp.Tuple, sp.MatrixBase)) else (q, None))
            p = [val(v, "surf(marks=…)") for v in p]
            h = xy(*p) if xy else math.nan
            if math.isnan(h):
                raise PicError(f"surf(marks=…): {tuple(p)} нүктесінде беттің мәні жоқ")
            d["m"].append([p[0], p[1], tag(lab) or ""])
    it = Item("surf", d, **o)
    if real:
        it.real = real
    return it


def curve3(r, lim, frame=False, work=None, dens=None, **o):
    """Кеңістік қисығы: curve3((cos(t), sin(t), t), (t, 0, 2*pi)) - ұзындығы өлшенеді. frame=True - Френе репері, қисықтық, бұралу;
    work=(P, Q, R) - ∫ F·dr; dens=f - ∫ f ds."""
    t, a, b = _lim(lim, "curve3()")
    r = list(r)
    if len(r) != 3:
        raise PicError("curve3(): (X(t), Y(t), Z(t)) түрінде үш өрнек керек")
    r = [_canon(e) for e in r]
    d = {"r": [_str(e, (t,), "curve3()") for e in r], "v": [[t, _str(a, (), "curve3(): шегі"), _str(b, (), "curve3(): шегі")]]}
    a, b, s = val(a), val(b), sp.Symbol(t, real=True)
    P, D = [_fun(e, (t,)) for e in r], [_fun(sp.diff(e, s), (t,)) for e in r]
    if not a < b:
        raise PicError("curve3(): параметрдің төменгі шегі жоғарғысынан кіші болуы керек")
    if any(math.isnan(f(a + (b - a) * (i + 1e-6) / 40.0001)) for i in range(41) for f in P):
        raise PicError("curve3(): аралықта қисықтың мәні жоқ нүкте бар")
    if frame:
        d["fr"] = 1
    if work is not None:
        F, d["F"] = _field(work, "curve3(work=…)")
        g = _fun(sum(f.subs(dict(zip((sx, sy, sz), r)), simultaneous=True) * sp.diff(e, s) for f, e in zip(F, r)), (t,))
        real = lambda: quad(g, a, b)  # noqa: E731
    elif dens is not None:
        d["f"] = _str(_flat(dens), ("x", "y", "z"), "curve3(dens=…)")
        g = _fun(_flat(dens).subs(dict(zip((sx, sy, sz), r)), simultaneous=True), (t,))
        real = lambda: quad(lambda u: g(u) * _len([f(u) for f in D]), a, b)  # noqa: E731
    else:
        real = lambda: quad(lambda u: _len([f(u) for f in D]), a, b)  # noqa: E731
    it = Item("curve", d, **o)
    it.real = real
    return it


# ---------------------------------------------------------------- нүкте, түзу, жазықтық
def pt3(p, label=None, drop=False, **o):
    """Нүкте: pt3((1, 2, 3), "M"). drop=True - координаталары үзік сызықпен түсіріледі."""
    return Item("pt", {"p": _vec(p, "pt3()"), **({"drop": 1} if drop else {})}, label=label, **o)


def vec3(b, a=(0, 0, 0), **o):
    """Вектор: vec3((1, 2, 3)) бас нүктеден; vec3(v, A) - v векторы A нүктесінен салынады."""
    v, a = _vec(b, "vec3()"), _vec(a, "vec3(): бастапқы нүктесі")
    if _len(v) < 1e-12:
        raise PicError("vec3(): нөлдік вектор")
    return Item("vec", {"a": a, "v": v}, **o)


def seg3(a, b, **o):
    return Item("seg", {"a": _vec(a, "seg3()"), "b": _vec(b, "seg3()")}, **o)


def poly3(*pts, **o):
    """Көпбұрыш: poly3(A, B, C)."""
    if len(pts) < 3:
        raise PicError("poly3(): кемінде үш төбе керек")
    return Item("poly", {"p": [_vec(p, "poly3()") for p in pts]}, **o)


def _plane(e, what):
    """Eq(2x + y - z, 3), 2x + y - z - 3, (n, M) не (A, B, C) -> (n, d): n·x = d."""
    if isinstance(e, (tuple, list, sp.Tuple)):
        if len(e) == 2:
            n, p = _vec(e[0], f"{what}: нормаль"), _vec(e[1], f"{what}: нүкте")
        elif len(e) == 3:
            A, B, C = (_vec(p, f"{what}: нүкте") for p in e)
            n, p = _cross([b - a for a, b in zip(A, B)], [c - a for a, c in zip(A, C)]), A
        else:
            raise PicError(f"{what}: теңдеу, (нормаль, нүкте) не үш нүкте бер")
        if _len(n) < 1e-12:
            raise PicError(f"{what}: нормаль нөлге тең (нүктелер бір түзудің бойында жатыр)")
        return [val(v) for v in n], val(_dot(n, p))
    e = _canon(e.lhs - e.rhs if isinstance(e, sp.Equality) else e)
    p = sp.Poly(e, sx, sy, sz) if e.is_polynomial(sx, sy, sz) else None
    if p is None or p.total_degree() != 1 or e.free_symbols - {sx, sy, sz}:
        raise PicError(f"{what}: жазықтықтың теңдеуі x, y, z бойынша бірінші дәрежелі болуы керек, ал мұнда {T(e)}")
    return [val(p.coeff_monomial(v)) for v in (sx, sy, sz)], val(-p.coeff_monomial(1))


def plane3(e, **o):
    """Жазықтық: plane3(2*x + y - z - 3), plane3(Eq(x + y, z)), plane3((n, M)), plane3((A, B, C))."""
    n, d = _plane(e, "plane3()")
    return Item("plane", {"n": n, "d": d}, **o)


def line3(p, d, **o):
    """Түзу: line3(M, бағыттаушы вектор)."""
    p, d = _vec(p, "line3(): нүкте"), _vec(d, "line3(): бағыты")
    if _len(d) < 1e-12:
        raise PicError("line3(): бағыттаушы вектор нөл")
    return Item("line", {"p": p, "d": d}, **o)


def _what(q):
    if isinstance(q, Item) and q.typ in ("pt", "line", "plane"):
        return q.typ, q.d
    if isinstance(q, (tuple, list, sp.MatrixBase, sp.Tuple)) and len(q) == 3:
        return "pt", {"p": _vec(q, "нүкте")}
    raise PicError(f"нүкте, line3(…) не plane3(…) керек, ал мұнда {q}")


def _near(a, b, what):
    """Екі нысананың ең жақын нүктелері."""
    (s, p), (t, q) = _what(a), _what(b)
    order = {"pt": 0, "line": 1, "plane": 2}
    if order[s] > order[t]:
        w = _near(b, a, what)
        return w[1], w[0]
    mv = lambda u, v, k: [i + k * j for i, j in zip(u, v)]  # noqa: E731
    if t == "pt":
        return p["p"], q["p"]
    if t == "plane":
        n, D = q["n"], q["d"]
        m = p["p"]
        if s == "line" and abs(_dot(p["d"], n)) > 1e-9 * _len(p["d"]) * _len(n):
            raise PicError(f"{what}: түзу жазықтықты қиып өтеді, арақашықтығы нөл")
        if s == "plane":
            if _len(_cross(p["n"], n)) > 1e-9 * _len(p["n"]) * _len(n):
                raise PicError(f"{what}: жазықтықтар қиылысады, арақашықтығы нөл")
            m = [v * p["d"] / _dot(p["n"], p["n"]) for v in p["n"]]
        return m, mv(m, n, (D - _dot(n, m)) / _dot(n, n))
    if s == "pt":
        d = q["d"]
        return p["p"], mv(q["p"], d, _dot([i - j for i, j in zip(p["p"], q["p"])], d) / _dot(d, d))
    u, v, w = p["d"], q["d"], [i - j for i, j in zip(p["p"], q["p"])]
    a_, b_, c_, d_, e_ = _dot(u, u), _dot(u, v), _dot(v, v), _dot(u, w), _dot(v, w)
    D = a_ * c_ - b_ * b_
    if D < 1e-12 * a_ * c_:
        return p["p"], mv(q["p"], v, e_ / c_)
    return mv(p["p"], u, (b_ * e_ - c_ * d_) / D), mv(q["p"], v, (a_ * e_ - b_ * d_) / D)


def dist3(a, b, **o):
    """Арақашықтық: dist3((1, 2, 3), plane3(…)), dist3(line3(…), line3(…)). Ең қысқа кесінді салынып, ұзындығы өлшенеді."""
    p, q = _near(a, b, "dist3()")
    p, q = [val(v) for v in p], [val(v) for v in q]
    L = _len([i - j for i, j in zip(p, q)])
    if L < 1e-9:
        raise PicError("dist3(): арақашықтық нөлге тең")
    it = Item("dist", {"a": p, "b": q}, **o)
    it.real = lambda: L
    return it


def angle3(a, b, **o):
    """Бұрыш (градус): екі жазықтық, түзу мен жазықтық, екі түзу арасында: angle3(plane3(…), line3(…))."""
    (s, p), (t, q) = _what(a), _what(b)
    if "pt" in (s, t):
        raise PicError("angle3(): түзу не жазықтық керек")
    u, v = p["n" if s == "plane" else "d"], q["n" if t == "plane" else "d"]
    c = _dot(u, v) / _len(u) / _len(v)
    if s == t:                                               # екі түзу не екі жазықтық: сүйір бұрыш
        at = _near(a, b, "")[0] if s == "line" else None
        if s == "plane":
            d = _cross(u, v)
            if _len(d) < 1e-9 * _len(u) * _len(v):
                raise PicError("angle3(): жазықтықтар параллель")
            n2 = _dot(d, d)
            at = [(p["d"] * i + q["d"] * j) / n2 for i, j in zip(_cross(v, d), _cross(d, u))]
            u, v = _cross(d, u), _cross(d, v)
        if _dot(u, v) < 0:
            v = [-i for i in v]
        ang = math.degrees(math.acos(min(1.0, abs(c))))
    else:
        if s == "plane":
            u, v, p, q = v, u, q, p
        n, L, c = v, u, _dot(u, v) / _len(u) / _len(v)
        ang = math.degrees(math.asin(min(1.0, abs(c))))
        if ang < 1e-6 or ang > 90 - 1e-6:
            raise PicError("angle3(): түзу жазықтыққа параллель не перпендикуляр")
        if _dot(L, n) < 0:
            L = [-i for i in L]
        at = [i + j * (q["d"] - _dot(n, p["p"])) / _dot(n, L) for i, j in zip(p["p"], L)]
        u, v = L, [i - j * _dot(L, n) / _dot(n, n) for i, j in zip(L, n)]
    it = Item("ang", {"o": [val(i) for i in at], "u": [val(i / _len(u)) for i in u], "v": [val(i / _len(v)) for i in v]}, **o)
    it.real = lambda: ang
    return it


# ---------------------------------------------------------------- екінші ретті бет, комплекс функция
QUADRICS = {(3, 0, 1): "эллипсоид", (2, 1, 1): "бір қуысты гиперболоид", (1, 2, 1): "екі қуысты гиперболоид"}


def quadric(e, box=None, **o):
    """Екінші ретті бет: quadric(x**2/4 + y**2/9 - z**2 - 1). Қиюшы жазықтықты жылжытып, қимасы қандай қисық екені көрінеді. box=(a, b) - z аралығы (шексіз бетке)."""
    e = sp.expand(_canon(e.lhs - e.rhs if isinstance(e, sp.Equality) else e))
    if not e.is_polynomial(sx, sy, sz) or e.free_symbols - {sx, sy, sz} or sp.Poly(e, sx, sy, sz).total_degree() != 2:
        raise PicError(f"quadric(): x, y, z бойынша екінші дәрежелі теңдеу керек, ал мұнда {T(e)}")
    p = sp.Poly(e, sx, sy, sz)
    A = [p.coeff_monomial(v**2) for v in (sx, sy, sz)]
    if any(p.coeff_monomial(u * v) != 0 for u, v in ((sx, sy), (sx, sz), (sy, sz))):
        raise PicError("quadric(): xy, xz, yz мүшелері бар; алдымен осьтерді бұрып, канондық түрге келтір")
    L, g = [p.coeff_monomial(v) for v in (sx, sy, sz)], p.coeff_monomial(1)
    c = [(-b / (2 * a) if a != 0 else sp.Integer(0)) for a, b in zip(A, L)]
    g = sp.simplify(g - sum(a * q**2 for a, q in zip(A, c)))
    lin = [b if a == 0 else sp.Integer(0) for a, b in zip(A, L)]
    d = {"A": [val(a) for a in A], "o": [val(q) for q in c], "L": [val(b) for b in lin], "g": val(g)}
    if sum(1 for a in A if a != 0) < 2 and not any(lin) or sum(1 for b in lin if b != 0) > 1:
        raise PicError("quadric(): бұл теңдеу екі жазықтықты не бұрылған цилиндрді береді; plane3() не surf() қолдан")
    if box is not None:
        d["box"] = [val(v, "quadric(box=…)") for v in box]
    s = [0 if a == 0 else 1 if a > 0 else -1 for a in A]
    if all(s) and (g > 0 and min(s) > 0 or g < 0 and max(s) < 0):
        raise PicError("quadric(): теңдеудің нақты нүктесі жоқ (бос жиын)")
    return Item("quad", d, **o)


def modulus(f, win=(-3, 3, -3, 3), top=4, loop=None, poles=(), **o):
    """|f(z)| беті: полюс - шексіз биік шың, нөл - шұңқыр. loop=(x, y, r) - интеграл алынатын шеңбер (жылжытуға болады); poles=[i, -i] - белгілер."""
    f = sp.sympify(f)
    vs = sorted(s.name for s in f.free_symbols)
    if len(vs) != 1:
        raise PicError(f"modulus(): бір айнымалы керек (z), ал мұнда {', '.join(vs) or 'айнымалы жоқ'}")
    f = f.subs({s: sp.Symbol("z") for s in f.free_symbols})
    f = f.subs(sp.I, sp.Symbol("i"))
    try:
        d = {"f": src(f), "w": [val(v) for v in win], "top": val(top)}
    except TexError as x:
        raise PicError(f"modulus(): {x}") from None
    if len(d["w"]) != 4 or not (d["w"][0] < d["w"][1] and d["w"][2] < d["w"][3]):
        raise PicError("modulus(win=…): (x0, x1, y0, y1), x0 < x1, y0 < y1")
    if loop is not None:
        d["loop"] = _vec(loop, "modulus(loop=…)")
        if d["loop"][2] <= 0:
            raise PicError("modulus(loop=(x, y, r)): радиусы оң сан")
    if poles:
        d["pol"] = [[val(sp.re(sp.sympify(p))), val(sp.im(sp.sympify(p))), T(sp.sympify(p))] for p in poles]
    return Item("mod", d, **o)


# ---------------------------------------------------------------- түрі
@kind("space")
class Space(Kind):
    """Кеңістік: бір дене, бет не қисық өлшенеді, қалғандары (нүкте, вектор, түзу, жазықтық) қосымша салынады."""
    OPTS = {"view": None, "scale": None, "axes": True}
    ITEMS = {"solid", "band", "surf", "curve", "pt", "vec", "seg", "poly", "plane", "line", "dist", "ang", "quad", "mod"}
    MAIN = {"solid", "band", "surf", "curve", "quad", "mod"}

    def build(self):
        if not self.items:
            self.fail("кемінде бір бөлік керек: solid(…), turn(…), surf(…), curve3(…), plane3(…)")
        big = [i.typ for i in self.items if i.typ in self.MAIN]
        if len(big) > 1:
            self.fail("бір суретте бір ғана өлшенетін нысана болады (дене, бет не қисық); қалғанына екінші сурет жаса: pic=[Pic(…), Pic(…)]")
        if len(self.items) > 24:
            self.fail(f"тым көп бөлік: {len(self.items)}, ал 24-тен аспауы керек")
        d = {"it": [i.d for i in self.items]}
        if self.o["view"] is not None:
            try:
                a, e = (float(v) for v in self.o["view"])
            except (TypeError, ValueError):
                self.fail("view=(бұрылу, биіктік) градуспен беріледі, мысалы view=(30, 25)")
            if not -90 < e <= 90:
                self.fail("view: биіктік бұрышы -90 мен 90 арасында")
            d["cam"] = [a, e]
        if self.o["scale"] is not None:
            s = self.o["scale"]
            d["s"] = [val(v) for v in (s if isinstance(s, (tuple, list)) else (1, 1, s))]
            if len(d["s"]) != 3 or min(d["s"]) <= 0:
                self.fail("scale: z осінің масштабы (оң сан) не (sx, sy, sz)")
        if not self.o["axes"]:
            d["noax"] = 1
        return d

    def truth(self):
        return next((i.real() for i in self.items if hasattr(i, "real")), None)


__all__ = ["solid", "turn", "cell3", "surf", "curve3", "pt3", "vec3", "seg3", "poly3", "plane3", "line3", "dist3", "angle3", "quadric", "modulus"]
