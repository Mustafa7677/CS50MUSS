# © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама (LICENSE-PROPRIETARY.md, COPYRIGHT.md).
"""«Қисық сызықты, беттік интегралдар және өріс» тарауы. Қалай жазылатыны: docs/MATH-TALDAU.md."""
import re as _re

import sympy as sp

import _tex
import kit
from kit import *

CH = Chapter(slug="oris", title="Қисық сызықты, беттік интегралдар және өріс", weeks=[43, 44, 45, 46, 47, 48],
             lead="Өрістің градиентінен бастап Грин, Гаусс-Остроградский және Стокс формулаларына дейін. Қай интегралды тікелей, қайсысын формуламен есептеген тиімді екенін осы есептерден көресің.")

r_, th, ph, ro = symbols("r theta phi rho", real=True)      # полярлық r, theta; сфералық rho, phi (Oz осінен), theta
XYZ = (x, y, z)


# ---------------------------------------------------------------- жазылу көмекшілері
def par(s):
    """Жақша: ішінде бөлшек не интеграл болса, үлкен жақша."""
    return rf"\left({s}\right)" if _re.search(r"\\(?:frac|int|sqrt)", s) else f"({s})"


def put(e, env):
    """Әріптердің орнына мәндері қойылған, бірақ әлі есептелмеген өрнек: 2xy-3z -> 2\\cdot1\\cdot2-3\\cdot(-1)."""
    glue = lambda fs: _re.sub(r"\\cdot(?=[a-zA-Z])", r"\\cdot ", r"\cdot".join(fs))

    def go(e, lvl=0):                                       # 0 - бөлек өрнек, 1 - көбейткіш, 2 - дәреженің негізі
        if e in env or not e.free_symbols & set(env):
            return (T, _tex.factor_, _tex.base_)[lvl](env.get(e, e))
        if isinstance(e, sp.Add):
            out = ""
            for a in _tex.ordered(e):
                s = go(a, 1 if a in env and out else 0)
                out += s if not out or s[0] == "-" else "+" + s
            return par(out) if lvl else out
        if isinstance(e, exp):
            return "e^{" + go(e.args[0]) + "}"
        if isinstance(e, sp.Pow) and e.exp == Q(1, 2):
            return rf"\sqrt{{{go(e.base)}}}"
        if isinstance(e, sp.Pow) and e.exp > 0:
            s = go(e.base, 2) + "^" + (T(e.exp) if e.exp < 10 and e.exp.is_Integer else "{" + T(e.exp) + "}")
            return par(s) if lvl == 2 else s
        if isinstance(e, sp.Function):
            return ftex(type(e).__name__, env[e.args[0]]) if e.args[0] in env else _tex.FN_TEX[type(e).__name__] + par(go(e.args[0]))
        c, rest = e.as_coeff_Mul()
        fs = sorted((f for f in sp.Mul.make_args(rest) if f != 1), key=_tex._factor_key)
        top = [f for f in fs if not (isinstance(f, sp.Pow) and f.exp.is_Rational and f.exp < 0)]
        bot = [1 / f for f in fs if f not in top]
        b = ([T(c.q)] if c.q != 1 else []) + [go(f, 0 if len(bot) == 1 and c.q == 1 else 1) for f in bot]
        alone = b and b != ["1"] and len(top) == 1 and abs(c.p) == 1            # бөлшектің алымында бір ғана көбейткіш: жақша керек емес
        a = ([T(abs(c.p))] if abs(c.p) != 1 or not top else []) + [go(f, 0 if alone else 1) for f in top]
        s = ("-" if c < 0 else "") + (rf"\frac{{{glue(a)}}}{{{glue(b)}}}" if b and b != ["1"] else glue(a))
        return par(s) if lvl == 2 or lvl and c < 0 else s
    return go(sp.sympify(e))


def eqs(*parts):
    """Тізбектің қайталанған буындарын тастау: eqs("6/2", 3, 3) -> \\frac{6}{2}=3."""
    out = []
    for p in parts:
        p = T(p)
        if p and (not out or out[-1] != p):
            out.append(p)
    return "=".join(out)


def fr(p, q):
    """Әлі қысқартылмаған бөлшек; бөлімі 1 болса, алымының өзі."""
    return T(p) if q == 1 else rf"\frac{{{T(p)}}}{{{T(q)}}}"


def at(e, M):
    """Нүктедегі мәнін есептеу жолы: 2\\cdot1-3=-1; өрнекте айнымалы болмаса, мәнінің өзі."""
    return eqs(put(e, dict(zip(XYZ, M))), sub(e, M))


def less(g, f, M):
    """g-f айырмасының M нүктесіндегі жазылуы: алдымен g, содан кейін f таңбасын ауыстырып."""
    env = dict(zip(XYZ, M))
    a, b = put(g, env), put(-f, env)
    return a + (b if b[0] == "-" else "+" + b)


def dots(a, b):
    """Скаляр көбейтіндінің жазылуы: 1\\cdot2+0\\cdot(-1)."""
    return "+".join(rf"{_tex.factor_(p) if i else T(p)}\cdot{_tex.factor_(q)}" for i, (p, q) in enumerate(zip(a, b)))


def plus(*a):
    """Қосылғыштардың жазылуы: plus(2, -3, 1) -> 2-3+1 (нөл де жазылады)."""
    out = ""
    for c in a:
        s = T(c)
        out += s if not out or s[0] == "-" else "+" + s
    return out


def pdx(F, names=("dx", "dy", "dz")):
    """P dx+Q dy+R dz жазылуы: 2xy\\,dx-(x+1)\\,dy; нөл компоненті түсіп қалады."""
    out = ""
    for c, d in zip(map(sp.sympify, F), names):
        if c != 0:
            s = d if c == 1 else "-" + d if c == -1 else (par(T(c)) if c.is_Add else T(c)) + r"\," + d
            out += s if not out or s[0] == "-" else "+" + s
    return out


def squares(a):
    """Квадраттардың қосындысы: 4+1+4."""
    return "+".join(T(sp.sympify(c) ** 2) for c in a)


class RawTx(Raw, kit.Tx):
    """Raw(tx(…)): теңдігі verify арқылы тексерілген жол, үлгісі сақталады."""


def raw(s):
    out = RawTx(str(s))
    out.tpl, out.fills = s.tpl, s.fills
    return out


# ---------------------------------------------------------------- есептеу көмекшілері
def sub_(e, M):
    """x, y, z орнына нүктенің координаталары (өрнек те болады)."""
    return sp.sympify(e).subs(dict(zip(XYZ, M)), simultaneous=True)


def sub(e, M):
    return simplify(sub_(e, M))


def grad(u, vs=XYZ):
    return tuple(diff(u, s) for s in vs)


def rot(F):
    P, Q_, R = F
    return tuple(expand(c) for c in (diff(R, y) - diff(Q_, z), diff(P, z) - diff(R, x), diff(Q_, x) - diff(P, y)))


def div(F):
    return expand(sum(diff(c, s) for c, s in zip(F, XYZ)))


def dot(a, b):
    return sum(p * q for p, q in zip(a, b))


def cross(a, b):
    return a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]


def norm(a):
    return sqrt(sum(c ** 2 for c in a))


def nth(r, order):
    """Осы құрылым бұған дейінгі нұсқаларда неше рет кездесті: қолмен таңдалған тізімнен келесісін алуға керек."""
    return sum(order[j % len(order)] == order[(r.v - 1) % len(order)] for j in range(r.v - 1))


def small(v, lim=12, den=1):
    """Сан қолмен есептеуге ыңғайлы ма: модулі lim-нен, бөлімі den-нен аспайды."""
    v = sp.sympify(v)
    return bool(v.is_Rational and abs(v) <= lim and v.q <= den)


def quad(f, *lims, m=12):
    """Еселі интегралдың жуық мәні (Гаусс, ішкісі бірінші): verify жұптары мен тексеру қадамына."""
    vs = [s for s, _, _ in lims]
    g = sp.lambdify(vs, f, "math")
    ends = [[sp.lambdify(vs[i + 1:], e, "math") for e in ab] for i, (_, *ab) in enumerate(lims)]
    xs, ws = kit._gauss(m)

    def go(i, env):
        if i < 0:
            return g(*env)
        lo, hi = (e(*env) for e in ends[i])
        return (hi - lo) * sum(w * go(i - 1, [lo + (hi - lo) * p] + env) for p, w in zip(xs, ws))
    return kit.About(go(len(lims) - 1, []))


def along(F, X, a, b, s=t):
    """Екінші текті интегралдың жуық мәні: X(s) қисығы бойымен a-дан b-ға дейін."""
    return quad(dot([sub_(c, X) for c in F], [diff(c, s) for c in X]), (s, a, b))


def through(F, X, *lims):
    """Ағынның жуық мәні: X(u, v) беті, нормалі X_u x X_v; lims - (u, …), (v, …), ішкісі бірінші."""
    U, V = lims[0][0], lims[1][0]
    return quad(dot([sub_(c, X) for c in F], cross([diff(c, U) for c in X], [diff(c, V) for c in X])), *lims)


def chords(f, X, a, b, m):
    """Қисық бойындағы m хорда: (хордалардың векторлары, хорда ортасына сәйкес параметрдегі f мәндері), f - өрнек не өріс."""
    h = (sp.sympify(b) - a) / m
    P = [[float(sp.N(sp.sympify(c).subs(t, a + h * i))) for c in X] for i in range(m + 1)]
    mid = [[sp.N(sp.sympify(c).subs(t, a + h * (i + Q(1, 2)))) for c in X] for i in range(m)]
    val = lambda e, q: float(sp.N(sub_(e, q)))
    return [[q - p for p, q in zip(*pq)] for pq in zip(P, P[1:])], [tuple(val(c, q) for c in f) if isinstance(f, (tuple, list)) else val(f, q) for q in mid]


def num2(s):
    """dec() жолы -> сан."""
    return Q(str(s).replace("{,}", "."))


def seq(vs, nd=2):
    return r";\ ".join(dec(c, nd) for c in vs)


def plain(g):
    """Интеграл астындағы өрнек: қосынды не теріс болса, жақшада; 1 болса, жазылмайды."""
    s = T(g)
    return "" if g == 1 else par(s) if sp.sympify(g).is_Add or s[0] == "-" else s


def by(g, d="dt"):
    """Интеграл астындағы өрнек пен дифференциал: (t+1)\\,dt; g=1 болса, тек dt."""
    s = plain(g)
    return s + r"\," + d if s else d


def newton(G, a, b, c=1):
    """c[G]_a^b=c(G(b)-G(a))=мәні: Ньютон-Лейбниц формуласының жазылуы."""
    s = next(iter(sp.sympify(G).free_symbols))
    A, B = (simplify(sp.sympify(G).subs(s, q)) for q in (a, b))
    v, lead = simplify(c * (B - A)), "" if c == 1 else "-" if c == -1 else T(c)
    mid = "" if A == 0 and c in (1, -1) else lead + r"\cdot " + _tex.factor_(B) if A == 0 else (lambda d: d if c == 1 else lead + par(d))(plus(B, -A))
    return eqs(rf"{lead}\left[{T(G)}\right]_{{{T(a)}}}^{{{T(b)}}}", mid, v), v


TRIG = {(2, 0): (Q(1, 2) + cos(2 * t) / 2, t / 2 + sin(2 * t) / 4), (0, 2): (Q(1, 2) - cos(2 * t) / 2, t / 2 - sin(2 * t) / 4), (2, 2): (Q(1, 8) - cos(4 * t) / 8, t / 8 - sin(4 * t) / 32),
        (3, 0): (None, sin(t) - sin(t) ** 3 / 3), (0, 3): (None, cos(t) ** 3 / 3 - cos(t))}


def by_t(g):
    """t бойынша көпмүше не cos^p t sin^q t қосындысының алғашқы функциясы: (дәрежесі төмендетілген түрі не None, G)."""
    g, red, G, low = expand(g), 0, 0, False
    for w in sp.Add.make_args(g):
        c, rest = w.as_independent(t)
        d = rest.as_powers_dict()
        p, q, m = d.get(cos(t), 0), d.get(sin(t), 0), d.get(t, 0)
        if simplify(rest / (cos(t) ** p * sin(t) ** q * t ** m)) != 1 or m and p + q > 1:
            raise ValueError(g)
        if p + q == 0:
            red, G = red + w, G + c * (log(t) if m == -1 else t ** (m + 1) / (m + 1))
        elif m:
            red, G = red + w, G + c * (t * sin(t) + cos(t) if p else sin(t) - t * cos(t))
            if m != 1:
                raise ValueError(g)
        else:
            a, b = (None, sin(t) ** (q + 1) / (q + 1)) if p == 1 else (None, -cos(t) ** (p + 1) / (p + 1)) if q == 1 else TRIG[int(p), int(q)]
            low |= a is not None
            red, G = red + (w if a is None else c * a), G + c * b
    return (sp.sympify(red) if low else None), sp.sympify(G)


UNIT3 = [(1, 2, 2), (2, 1, 2), (2, 2, 1), (2, 3, 6), (3, 6, 2), (6, 2, 3), (1, 4, 8), (4, 4, 7), (8, 1, 4), (4, 7, 4), (3, 4, 0), (0, 3, 4), (4, 0, 3)]     # ұзындығы бүтін векторлар


# ---------------------------------------------------------------- 1
CHAIN = {
    "poly": "$x$ бойынша туынды алғанда $y$ пен $z$ тұрақты сан сияқты қаралады, басқа айнымалыларда да солай. Градиенттің үш координатасы - осы үш туынды.",
    "ln": r"Логарифмнің іші күрделі: $(\ln w)'=w'/w$. Сондықтан үш туындының да бөлімінде логарифмнің іші тұрады, алымында оның өз туындысы.",
    "root": r"Түбірдің іші күрделі: $(\sqrt{w})'=w'/(2\sqrt{w})$. Ішкі өрнектің туындысы алымда қалады, оны ұмытып кетпе.",
    "exp": r"Дәреже көрсеткіші де айнымалыларға тәуелді: $(e^w)'=e^w\cdot w'$. Көрсеткіште жоқ айнымалы бойынша туындыда тек алдындағы көбейткіш өзгереді.",
    "frac": r"$z$ бөлімде тұр, сондықтан $z$ бойынша туындыда $(1/z)'=-1/z^2$ шығады, ал $x$ пен $y$ бойынша бөлім тұрақты көбейткіш болып қала береді."}


def field1(r, kind, M=None):
    """Градиенті M нүктесінде бүтін шығатын скаляр өріс: (u, M, градиенті)."""
    for _ in range(300):
        a, b, c = r.nz(-3, 3), r.nz(-3, 3), r.nz(-3, 3)
        A, m = abs(a), M or tuple(r.int(-2, 3) for _ in range(3))
        if kind == "poly":
            u = r.pick([a * x ** 2 * y + b * y * z ** 2 + c * x * z, a * x * y + b * y * z + c * x ** 2, a * x ** 2 * z + b * x * y ** 2 + c * z, a * x * y * z + b * x ** 2 + c * y ** 2,
                        a * x * y ** 2 + b * z ** 3 + c * x * y, a * x ** 3 + b * y ** 2 * z + c * x * y, a * x ** 2 * y ** 2 + b * x * z + c * y * z])
            ok = 0 not in m[:2]
        elif kind == "ln":
            w = r.pick([x ** 2 + A * y ** 2 + b * z, A * x + y ** 2 + b * z ** 2, x * y + A * z ** 2 + b * x])
            u, ok = r.pick([1, 2, 3]) * log(w), sub(w, m) in (1, 2)
        elif kind == "root":
            w = r.pick([x ** 2 + 2 * A * y + 2 * z ** 2, x * y + 4 * A * z + 1, 2 * x ** 2 + y ** 2 + 2 * A * z])
            u, ok = r.pick([1, 2]) * sqrt(w), sub(w, m) in (1, 4, 9)
        elif kind == "exp":
            f, w, more = r.pick([(a * x ** 2, y * z, b * x), (a * y, x - z, b * x * z), (a * z, x * y, b * y ** 2), (a * x, y - x, b * z ** 2)])
            u, ok = f * exp(w) + more, sub(w, m) == 0
        else:
            u = r.pick([a * x * y / z + b * x, a * x ** 2 / z + b * y * z, (a * x + b * y) / z + c * y])
            ok = m[2] not in (0, 1)
        if ok:
            g = [sub(q, m) for q in grad(u)]
            if all(small(q) for q in g) and g.count(0) < 2:
                return u, m, tuple(g)
    r.need(False)


CURVES = [(2 * t ** 3, 3 * t, t ** 2), (t ** 2, 2 * t, t), (t ** 3, 3 * t ** 2, 2 * t), (2 * t, t ** 2, -t), (t ** 4, 4 * t, 7 * t), (3 * t ** 2, 2 * t, t ** 3), (t, 2 * t ** 2, -4 * t ** 2 + 5), (t ** 2, -t, t ** 2 + 1)]


@CH.type(
    id="gradient", title="Градиент және бағыт бойынша туынды", level=1, weeks=[43],
    when="Бір ғана $u(x;y;z)$ функциясы (скаляр өріс), нүкте және бағыт берілген, ал өрістің сол нүктеде қалай өзгеретіні сұралған. Мұнда интеграл жоқ: үш дербес туынды мен бір скаляр көбейтінді жеткілікті.",
    plan=["$u$ функциясының $x$, $y$, $z$ бойынша дербес туындыларын тап.", r"Нүктенің координаталарын қойып, $\nabla u(M)$ векторын жаз.",
          r"Бағыт векторын тауып, ұзындығына бөл: бірлік вектор $\mathbf{e}$ шығады.", r"$\nabla u(M)$ мен $\mathbf{e}$ векторларын скаляр көбейт.",
          r"Ең үлкен өсу жылдамдығы ретінде $|\nabla u(M)|$ ұзындығын есепте."],
    formulas=[r"\nabla u=\left(\frac{\partial u}{\partial x};\frac{\partial u}{\partial y};\frac{\partial u}{\partial z}\right)", r"\frac{\partial u}{\partial\mathbf{a}}=\nabla u\cdot\mathbf{e},\quad \mathbf{e}=\frac{\mathbf{a}}{|\mathbf{a}|}",
              r"\max\frac{\partial u}{\partial\mathbf{a}}=|\nabla u|"],
    methods=["Градиентті бағыттың бірлік векторына скаляр көбейту", "Өрісті қисық бойымен интегралдау", "Үш компоненттің өз туындыларын қосу", "Роторды есептеп, нөлге теңестіру"],
    trap=Trap([r"\nabla u=(2x;2z;2y)", r"\nabla u(M)=(2;4;2)", Bad(r"\frac{\partial u}{\partial\mathbf{a}}=\nabla u(M)\cdot\mathbf{a}=2\cdot2+4\cdot1+2\cdot2=12")],
              q=r"$u=x^2+2yz$ өрісінің $M(1;1;2)$ нүктесінде $\mathbf{a}=(2;1;2)$ бағыты бойынша туындысы есептелді.", claim=(S(12), S(4)),
              why=r"$\mathbf{a}$ векторының ұзындығы $3$, ал формулада бірлік вектор тұр. Дұрысы $12/3=4$. Қатені оңай байқауға болады: туынды $|\nabla u(M)|=\sqrt{24}\approx4{,}9$ санынан үлкен бола алмайды."))
def gradient(r):
    way = r.cycle(["a", "MN", "v", "a", "MN", "curve"])
    kind = r.cycle(["poly", "poly", "ln", "poly", "exp", "poly", "root", "poly", "poly", "frac"])
    if way == "curve":
        cur, t0 = r.pick(CURVES), r.pick([1, 1, -1, 2])
        dcur = tuple(diff(c, t) for c in cur)
        M, a = (tuple(sp.sympify(c).subs(t, t0) for c in q) for q in (cur, dcur))
        u, M, g = field1(r, kind, M)
    else:
        u, M, g = field1(r, kind)
        a = tuple(r.sign() * c for c in r.pick(UNIT3))
    if way == "v":
        for _ in range(60):
            p, q, s = r.nz(-2, 2), r.nz(-2, 2), r.nz(-3, 3)
            w = r.pick([p * x ** 2 + q * y * z, p * x * y + q * z ** 2, p * x * z + s * y, p * y ** 2 + q * x * z, p * x ** 2 + q * y ** 2 + s * z])
            a = tuple(sub(c, M) for c in grad(w))
            if norm(a) in (3, 5, 7, 9):
                break
    L, du = norm(a), grad(u)
    r.need(L in (3, 5, 7, 9))
    top, big = dot(g, a), norm(g)
    res = Q(top, L)
    r.need(top and abs(res) != big and abs(top) <= 60)
    if way == "a":
        how, find = tx(r"$\mathbf{a}=<a>$ векторының бағыты"), []
        why3 = "Туынды бір ұзындық бірлігіне келетін өсімді көрсетеді, сондықтан бағыт векторының ұзындығы $1$ болуы керек. Бөлмесек, жауап вектордың ұзындығына тәуелді болып қалады."
    elif way == "MN":
        N = tuple(p + q for p, q in zip(M, a))
        diffs = par(";".join(plus(q, -p) if p else T(q) for p, q in zip(M, N)))
        how = tx(r"$M$ нүктесінен $N<N>$ нүктесіне қарай бағыт")
        find = [tx(r"\mathbf{a}=\overrightarrow{MN}=<diffs>=<a>")]
        why3 = "Вектордың координаталары: соңғы нүктенің координаталарынан бастапқы нүктенікін азайтамыз. Туынды бір ұзындық бірлігіне есептелетіндіктен, векторды ұзындығына бөліп, бірлік векторға айналдырамыз."
    elif way == "v":
        how = tx(r"$v=<w>$ өрісінің осы нүктедегі градиентінің бағыты")
        find = [tx(r"\nabla v=<grad(w)>,\quad \mathbf{a}=\nabla v(M)=<a>")]
        why3 = r"Бағытты екінші өрістің градиенті береді, сондықтан алдымен $\nabla v(M)$ векторын табамыз. Бізге оның ұзындығы емес, бағыты ғана керек, сол үшін ұзындығына бөлеміз."
    else:
        how = tx(r"$\mathbf{r}(t)=<cur>$ қисығының осы нүктедегі жанамасының ($t$ өсетін жаққа қараған) бағыты")
        find = [tx(r"\mathbf{r}(<t0>)=<M>,\quad \mathbf{r}'(t)=<dcur>"), tx(r"\mathbf{a}=\mathbf{r}'(<t0>)=<a>")]
        why3 = tx(r"Қисықтың жанама векторы $\mathbf{r}'(t)$, ал $M$ нүктесіне $t=<t0>$ сәйкес келеді. Бізге жанаманың бағыты ғана керек, сондықтан векторды ұзындығына бөлеміз.")
    e = tuple(Q(c, L) for c in a)
    M1, step = tuple(p + Q(q, 1000) for p, q in zip(M, a)), Q(L, 1000)
    inc = dec(sp.N(sub_(u, M1) - sub_(u, M), 30), 5)
    slope = Q(inc.replace("{,}", ".")) / step
    near_ = par(";".join(dec(c, 3) for c in M1))
    wrong = [q for q in (L ** 2, sum(map(abs, a)), L + 2, 1) if q != L][:2]
    side = "Таңбасы оң: осы бағытта жүрсек, $u$ өседі." if res > 0 else "Таңбасы теріс: осы бағытта жүрсек, $u$ кемиді."
    return Task(
        q=tx(r"$u$ скаляр өрісінің $M<M>$ нүктесіндегі градиентін, <how> бойынша туындысын және сол нүктедегі ең үлкен өсу жылдамдығын тап."),
        tex=tx("u=<u>"),
        steps=[
            Step("Дербес туындыларын табамыз", [tx("u_x=<du[0]>"), tx("u_y=<du[1]>"), tx("u_z=<du[2]>")], CHAIN[kind]),
            Step("Нүктені қойып, градиентті жазамыз", [tx("u_x(M)=<at(du[0], M)>"), tx("u_y(M)=<at(du[1], M)>"), tx("u_z(M)=<at(du[2], M)>"), tx(r"\nabla u(M)=<g>")],
                 "Нүктені туынды алғаннан кейін ғана қоямыз. Ерте қойсақ, функция тұрақты санға айналып, туындысы нөл болып кетер еді."),
            Step("Бағыттың бірлік векторын табамыз", find + [tx(r"|\mathbf{a}|=\sqrt{<squares(a)>}=<L>"), tx(r"\mathbf e=\frac{\mathbf{a}}{|\mathbf{a}|}=<e>")], why3,
                 ask=Ask(tx(r"$\mathbf{a}=<a>$ векторы бірлік вектор болуы үшін оны қандай санға бөлеміз?"), [L] + wrong, tx(r"Ұзындығына: $|\mathbf{a}|=<L>$."))),
            Step("Градиентті бірлік векторға көбейтеміз", [tx(r"\nabla u(M)\cdot\mathbf{a}=<dots(g, a)>=<top>"), tx(r"\frac{\partial u}{\partial\mathbf{a}}=\nabla u(M)\cdot\mathbf e=<eqs(fr(top, L), res)>")],
                 tx(r"$\mathbf e$ векторы $\mathbf{a}$ векторын $<L>$ санына бөлгеннен шыққан, сондықтан алдымен $\mathbf{a}$ векторына көбейтіп, кейін бөлген жеңіл. <side>")),
            Step("Ең үлкен өсу жылдамдығын табамыз", tx(r"|\nabla u(M)|=\sqrt{<squares(g)>}=<big>"),
                 r"$\nabla u\cdot\mathbf e=|\nabla u|\cos\alpha$, ал косинус $1$-ден аспайды. Сондықтан $u$ градиенттің өз бағытында ($\alpha=0$) ең тез өседі, жылдамдығы $|\nabla u|$.",
                 ask=Ask(r"$u$ өрісі $M$ нүктесінде қай бағытта ең тез өседі?", [r"$\nabla u(M)$ бағытында", r"$\mathbf{a}$ бағытында", r"$\nabla u(M)$ векторына перпендикуляр бағытта"],
                         "Перпендикуляр бағытта туынды нөл, ал градиент бағытында ең үлкен.")),
            Check([tx(r"M'=M+0{,}001\mathbf{a}=<near_>"), tx(r"\frac{u(M')-u(M)}{|MM'|}\approx\frac{<inc>}{<dec(step, 3)>}\approx<dec(slope, 2)>"), tx(r"\frac{\partial u}{\partial\mathbf{a}}=<res>\approx<dec(res, 2)>")],
                  tx(r"$M$ нүктесінен $\mathbf{a}$ бағытымен кішкентай қадам жасап, $u$ қаншаға өзгергенін қадамның ұзындығына бөлдік: табылған туындыға жуық шықты. Модулі де $<big>$ санынан аспайды."),
                  h="Тексереміз: шағын қадам жасаймыз"),
        ],
        keys=[Key("vec", a=g, label=r"$\nabla u(M)$"),
              Key("num", a=res, label=r"$\partial u/\partial\mathbf{a}$", miss=[(top, r"Бағыт векторының ұзындығы $1$ емес: скаляр көбейтіндіні $|\mathbf{a}|$ санына бөл.")]),
              Key("num", a=big, label=r"$|\nabla u(M)|$", miss=[(big ** 2, "Бұл ұзындықтың квадраты: түбірін ал.")])],
        verify=[(res, near((sub_(u, tuple(p + t * q for p, q in zip(M, e))) - sub_(u, M)) / t, t, 0)), (dot(e, e), 1), (big ** 2, dot(g, g))])


# ---------------------------------------------------------------- 2
CROSSED = "Пропорцияны айқас көбейттік: $x$ өз дифференциалымен бір жақта, $y$ екінші жақта қалды. Енді әр жағын бөлек интегралдауға болады."
APART = "Сол жақта тек $x$, оң жақта тек $y$ тұр: айнымалылар өзі бөлініп шықты, енді әр жағын бөлек интегралдай береміз."
ONE_C = "Екі жақта да дәреженің интегралы. Тұрақтыны бір жағына ғана қосамыз: екі тұрақтының айырмасы бәрібір бір тұрақты сан."


def another(G, A, r, same=True, lim=8):
    """G(x, y)=0 қисығының бойындағы A-дан өзге бүтін нүкте (same - A-мен бір тармақта)."""
    g, ok = sp.lambdify((x, y), G, "math"), []
    for i in range(-lim, lim + 1):
        for j in range(-lim, lim + 1):
            if (i, j) != tuple(A) and (not same or i * A[0] > 0 and j * A[1] > 0):
                try:
                    if abs(g(i, j)) < 1e-9:
                        ok.append((abs(i - A[0]) + abs(j - A[1]), i, j))
                except (ZeroDivisionError, OverflowError):
                    pass
    r.need(ok)
    return tuple(map(Integer, min(ok)[1:]))


def powers(r, a, b, A, h=0, k=0):
    """F=(a(x-h); b(y-k)): бөлектенген теңдеуден логарифмдер шығады."""
    X, Y, g, X0, Y0 = x - h, y - k, int(gcd(a, b)), A[0] - h, A[1] - k
    p, q, up, m = abs(b) // g, abs(a) // g, a * b > 0, abs(a * b) // g
    if up:
        c = Q(Y0 ** q, X0 ** p)
        G, res, slope = Y ** q - c * X ** p, Eq(Y ** q, c * X ** p), c * p * X ** (p - 1) / (q * Y ** (q - 1))
        right = par(T(X)) if p == 1 and h else T(X ** p)
        lines = [tx(r"<q:*>\ln|<Y>|=<p:*>\ln|<X>|+\ln|C|"), tx(r"<Y ** q>=C<right>")]
        base = put(x ** p, {x: X0}) if X0 > 0 or p > 1 else par(T(X0))
        const = tx(r"<put(y ** q, {y: Y0})>=C\cdot<base>,\quad C=<c>")
        why = r"Екі жақта да логарифм шықты. Логарифмнен босағанда қосылғыш көбейткішке айналады, сондықтан тұрақтыны бірден $\ln|C|$ түрінде жазған ыңғайлы."
        name = {(1, 1): "түзу", (1, 2): "парабола", (2, 1): "парабола", (1, 3): "кубтық парабола"}.get((q, p))
    else:
        c = S(X0 ** p * Y0 ** q)
        G, res, slope = X ** p * Y ** q - c, Eq(X ** p * Y ** q, c), -p * Y / (q * X)
        lines = [tx(r"<p:*>\ln|<X>|=-<q:*>\ln|<Y>|+\ln|C|"), tx(r"<X ** p * Y ** q>=C")]
        const = "C=" + eqs(put(x ** p * y ** q, {x: X0, y: Y0}), c)
        why = "Минус таңбалы логарифмді сол жаққа көшірсек, екеуінің қосындысы көбейтіндінің логарифміне айналады. Сондықтан сызық бойында дәрежелердің көбейтіндісі тұрақты."
        name = "гипербола" if p == q == 1 else None
    r.need(small(c, 12) or c in (Q(1, 2), Q(3, 2)))
    B = another(G, A, r, not h and not k, 9)
    r.need((B[0] - h) * X0 > 0 and (B[1] - k) * Y0 > 0)
    q_ = q if up else -q
    return dict(sep=[tx(r"<p:*>\frac{dx}{<X>}=<q_:*>\frac{dy}{<Y>}")], lines=lines, why=why, C=c, const=const, res=res, slope=slope, B=B, name=name,
                whysep=tx(r"Екі жағын $<m>$ санына көбейтіп, бөлімдегі коэффициенттерден құтылдық. Енді сол жақта тек $x$, оң жақта тек $y$ бар, әр жағын бөлек интегралдай береміз.") if m > 1 else APART)


def ovals(r, a, b, A):
    """F=(a y; b x): a, b таңбалары әртүрлі болса эллипс, бірдей болса гипербола."""
    g = int(gcd(a, b)) * (1 if b > 0 else -1)
    a, b = a // g, b // g
    c = S(b * A[0] ** 2 - a * A[1] ** 2)
    r.need(c != 0 and abs(c) <= 60)
    return dict(sep=[tx(r"<b * x>\,dx=<a * y>\,dy")], whysep=CROSSED, lines=[tx(r"<b * x ** 2 / 2>=<a * y ** 2 / 2>+C_1"), tx("<b * x ** 2 - a * y ** 2>=C")],
                why="Екі жақта да дәреженің интегралы. Бөлшек қалмас үшін теңдікті $2$-ге көбейтіп, $2C_1$ санын $C$ деп белгіледік: еркін санның екі еселенгені де еркін сан.",
                C=c, const="C=" + eqs(put(b * x ** 2 - a * y ** 2, {x: A[0], y: A[1]}), c), res=Eq(b * x ** 2 - a * y ** 2, c), slope=b * x / (a * y),
                B=(A[0], -A[1]) if a > 0 and c > 0 else (-A[0], A[1]), name="гипербола" if a > 0 else "шеңбер" if a == -b else "эллипс")


def graphs(r, f, A, p):
    """F=(p; p f'(x)) -> y=f(x)+C; f тек y-ке тәуелді болса, F=(p f'(y); p) -> x=f(y)+C."""
    s, w, i = (x, y, 0) if f.has(x) else (y, x, 1)
    c, df, poly = S(A[1 - i] - f.subs(s, A[i])), diff(f, s), f.is_polynomial()
    b = r.pick([q for q in (-2, -1, 0, 1, 2, 3) if q != A[i]]) if poly else pi
    B = (S(b), f.subs(s, b) + c) if s == x else (f.subs(s, b) + c, S(b))
    r.need(small(c, 12) and all(abs(q) <= 20 for q in B) and (s == x or df.subs(s, A[1]) * df.subs(s, b) != 0))
    deg = Poly(f, s).degree() if poly else 0
    return dict(sep=["d" + str(w) + "=" + pdx([df], ["d" + str(s)])], lines=[tx("<w>=<f>+C")], C=c, const=tx("C=<less(A[1 - i], f, A)>=<c>"), res=Eq(w, f + c), B=B,
                whysep="Бір бөлімде айнымалы жоқ, сондықтан бөлектеу оңай: пропорцияны айқас көбейттік." if p == 1 else tx("Бір бөлімде тек $<p>$ саны тұр: пропорцияны айқас көбейтіп, екі жағын сол санға қысқарттық."),
                why=ONE_C if poly else "Оң жақ кестелік интеграл: косинустың алғашқы функциясы - синус. Тұрақтыны бір жағына ғана қосқан жеткілікті.",
                slope=df if s == x else 1 / df, name="парабола" if deg == 2 else None)


def cubics(r, f, g, A):
    """F=(g'(y); f'(x)) -> g(y)=f(x)+C."""
    c, dg, df = S(g.subs(y, A[1]) - f.subs(x, A[0])), diff(g, y), diff(f, x)
    r.need(small(c, 20))
    B = another(g - f - c, A, r, False, 5)
    r.need(B[1] != 0)
    return dict(sep=[tx("<pdx([dg], ['dy'])>=<pdx([df], ['dx'])>")], whysep=CROSSED, lines=[tx("<g>=<f>+C")], why=ONE_C, C=c,
                const=tx("C=<less(g, f, A)>=<c>"), res=Eq(g, f + c), slope=df / dg, B=B, name=None)


def inverses(r, a, b, A):
    """F=(a x^2; b y^2) -> q/y=p/x+C."""
    g = int(gcd(a, b))
    p, q, m = b // g, a // g, abs(a * b) // g
    c = Q(q, A[1]) - Q(p, A[0])
    r.need(c != 0 and c.q <= 6)
    B = another(q * x - p * y - c * x * y, A, r, True, 12)
    return dict(sep=[tx(r"<p:*>\frac{dx}{x^2}=<q:*>\frac{dy}{y^2}")], lines=[tx(r"<-p / x>=<-q / y>+C"), tx(r"<q / y>=<p / x>+C")],
                whysep=tx(r"Екі жағын $<m>$ санына көбейттік: сол жақта тек $x$, оң жақта тек $y$ қалды.") if m > 1 else APART,
                why=r"$1/x^2$ функциясының интегралы $-1/x$: мұнда логарифм шықпайды, логарифмді тек бірінші дәреже береді. Содан кейін мүшелердің орнын ауыстырып, теңдікті оң таңбалы түрге келтірдік.",
                C=c, const="C=" + eqs(plus(Q(q, A[1]), -Q(p, A[0])), c), res=Eq(q / y, p / x + c), slope=p * y ** 2 / (q * x ** 2), B=B, name=None)


def expos(r, k, A):
    """F=(p; pk y) -> y=C e^{kx}; A нүктесі Oy осінде."""
    c = A[1]
    return dict(sep=[tx(r"\frac{dy}{y}=<pdx([k])>")], lines=[tx(r"\ln|y|=<k * x>+\ln|C|"), tx("y=C<exp(k * x)>")], C=c, const=tx(r"<c>=C\cdot e^{0},\quad C=<c>"), res=Eq(y, c * exp(k * x)),
                whysep="Бірінші бөлімде айнымалы жоқ, екіншісінде тек $y$ бар. Сондықтан $y$-ті $dy$-тің астында қалдырып, бірінші бөлімдегі санды оң жаққа шығардық.",
                why=r"Сол жақта логарифм шықты, сондықтан тұрақты $\ln|C|$ түрінде жазылды. Логарифмнен босағанда ол көрсеткіштік функцияның алдындағы көбейткішке айналады.",
                slope=k * c * exp(k * x), B=(log(2), c * S(2) ** k), name=None)


def plane_line(r, kind):
    """Жазықтықтағы өріс: (P, Q, A, шешімі, қосымша: скаляр өріс не ортақ көбейткіш)."""
    i, more = (lambda: r.nz(-4, 4)), None
    if kind in ("pow", "grad", "shift", "common"):
        a, b = r.pick([(1, 2), (1, 3), (2, 1), (1, -1), (1, -2), (2, 4), (3, 6), (2, -2), (-1, 2), (2, 3), (3, 1), (1, 1), (2, -1), (4, 2)])
        A, h, k0 = (r.pick([1, 1, 2, -1, -2, 3, 4]), r.nz(-6, 6)), 0, 0
        if kind == "shift":
            h, k0 = r.nz(-3, 3), r.nz(-3, 3)
        if kind == "grad":
            r.need(a != b and a > 0)
            more = a * x ** 2 + b * y ** 2
            a, b = 2 * a, 2 * b
        s, P, Q_ = powers(r, a, b, (A[0] + h, A[1] + k0), h, k0), a * x - a * h, b * y - b * k0
        A = (A[0] + h, A[1] + k0)
        if kind == "common":
            more = r.pick([x, y, x * y])
            P, Q_ = P * more, Q_ * more
    elif kind in ("ell", "hyp"):
        a, b = r.pick([(1, 1), (1, 2), (2, 1), (1, 3), (1, 4), (4, 1), (2, 3), (3, 2), (2, 2), (4, 9), (9, 4)])
        if kind == "ell":
            a, b = r.pick([(-a, b), (a, -b)])
        A = (r.nz(-3, 3), r.nz(-3, 3))
        s, P, Q_ = ovals(r, a, b, A), a * y, b * x
    elif kind == "par":
        p, k1, c = r.pick([1, 1, 2]), r.nz(-3, 3), r.int(-3, 3)
        f = r.pick([k1 * x ** 2 + c * x, k1 * x ** 3 + c * x, k1 * y ** 2 + c * y, k1 * sin(x)])
        A = (r.int(-2, 2), r.nz(-3, 3)) if f.is_polynomial() else (0, r.nz(-3, 3))
        s = graphs(r, f, A, p)
        P, Q_ = (S(p), expand(p * diff(f, x))) if f.has(x) else (expand(p * diff(f, y)), S(p))
    elif kind == "expo":
        p, k1, A = r.pick([1, 1, 2, 3]), r.pick([1, 2, 3, -1, -2, -3]), (S(0), S(r.nz(-6, 6)))
        s, P, Q_ = expos(r, k1, A), S(p), p * k1 * y
    elif kind == "cub":
        f, g = r.pick([(i() * x ** 3, y ** 2), (r.nz(-2, 2) * x ** 3 + i() * x, y ** 2), (i() * x ** 2, y ** 3), (i() * x, y ** 2), (r.nz(-2, 2) * x ** 3, 2 * y ** 2)])
        A = (r.int(-2, 3), r.nz(-3, 3))
        s, P, Q_ = cubics(r, f, g, A), diff(g, y), diff(f, x)
    else:
        a, b = r.pick([(1, 1), (1, 2), (2, 1), (1, 3), (3, 1), (2, 2), (2, 4)])
        A = (r.pick([1, 2, -1, -2, 3]), r.pick([1, 2, 3, 4, -1, -2, -3]))
        s, P, Q_ = inverses(r, a, b, A), a * x ** 2, b * y ** 2
    return P, Q_, tuple(map(S, A)), s, more


def space_line(r):
    """Кеңістіктегі өріс: y пен z екеуі де x арқылы өрнектеледі."""
    sort = {5: "poly", 12: "pow", 20: "mix"}.get(r.v, r.pick(["poly", "pow", "mix"]))
    if sort == "poly":
        a, b, c, x0 = r.nz(-3, 3), r.nz(-3, 3), r.int(-2, 2), r.int(-1, 2)
        f, g, A = a * x ** 2 + c * x, b * x ** 3, (S(x0), S(r.int(-3, 4)), S(r.nz(-4, 4)))
        F = (S(1), expand(diff(f, x)), diff(g, x))
        c1, c2 = A[1] - f.subs(x, x0), A[2] - g.subs(x, x0)
        Y, Z = f + c1, g + c2
        sep, whysep = tx(r"dy=<pdx([F[1]], ['dx'])>,\quad dz=<pdx([F[2]], ['dx'])>"), "Бірінші бөлімде $1$ тұр, сондықтан $y$ пен $z$-тің әрқайсысы $dx$ арқылы бірден өрнектеледі: үш мүшелі пропорция екі жеке теңдеуге бөлінді."
        lines, why = [tx("y=<f>+C_1"), tx("z=<g>+C_2")], "Екі теңдеу - екі тұрақты. Кеңістіктегі сызық екі беттің қиылысуы болғандықтан, оған бір теңдеу жетпейді."
        const = [tx("C_1=<less(A[1], f, A)>=<c1>"), tx("C_2=<less(A[2], g, A)>=<c2>")]
        B = S(r.pick([q for q in (-1, 0, 1, 2) if q != x0]))
    elif sort == "pow":
        p, q = r.pick([(2, 3), (2, -1), (3, 1), (1, 2), (3, 2), (-1, 2)])
        x0, F = r.pick([1, 1, 2, -1]), (x, p * y, q * z)
        A = (S(x0), S(r.nz(-4, 5)), S(r.nz(-4, 5)))
        c1, c2 = A[1] / S(x0) ** p, A[2] / S(x0) ** q
        r.need(small(c1, 10) and small(c2, 10))
        Y, Z = c1 * x ** p, c2 * x ** q
        sep, whysep = tx(r"\frac{dy}{y}=<p:*>\frac{dx}{x},\quad \frac{dz}{z}=<q:*>\frac{dx}{x}"), "Үш мүшелі пропорцияны екі теңдеуге бөлеміз: бірінде $y$ пен $x$, екіншісінде $z$ пен $x$ бар. Әрқайсысында айнымалылар бөлек тұр."
        cy, cz = tx(r"C_1<x ** p>") if p > 0 else r"\frac{C_1}{x}", tx(r"C_2<x ** q>") if q > 0 else r"\frac{C_2}{x}"
        lines, why = [tx(r"\ln|y|=<p:*>\ln|x|+\ln|C_1|,\quad y=<cy>"), tx(r"\ln|z|=<q:*>\ln|x|+\ln|C_2|,\quad z=<cz>")], "Логарифмнен босағанда қосылғыш көбейткішке айналады. Екі теңдеуден екі бөлек тұрақты шығады, оларды бір әріппен белгілеуге болмайды."
        const = [tx(r"C_<i>=<w0>\cdot<x0:()>=<c0>") if m < 0 else tx(r"<w0>=C_<i>\cdot<x0:()>,\quad C_<i>=<c0>") if m == 1 else tx(r"<w0>=C_<i>\cdot<put(x ** m, {x: S(x0)})>,\quad C_<i>=<c0>")
                 for i, w0, m, c0 in ((1, A[1], p, c1), (2, A[2], q, c2))]
        B = S(2 * x0)
    else:
        k1, a = r.pick([1, 2, -1]), r.nz(-3, 3)
        A = (S(0), S(r.nz(-4, 5)), S(r.nz(-4, 5)))
        F, c1, c2 = (S(1), k1 * y, 2 * a * x), A[1], A[2]
        Y, Z = c1 * exp(k1 * x), a * x ** 2 + c2
        sep, whysep = tx(r"\frac{dy}{y}=<pdx([k1])>,\quad dz=<2 * a * x>\,dx"), "Бірінші бөлімде $1$ тұр, сондықтан пропорция екі тәуелсіз теңдеуге бөлінеді: бірінде тек $y$ пен $x$, екіншісінде тек $z$ пен $x$ бар."
        lines, why = [tx(r"\ln|y|=<k1 * x>+\ln|C_1|,\quad y=C_1<exp(k1 * x)>"), tx("z=<a * x ** 2>+C_2")], "Бірінші теңдеу логарифм береді, сондықтан тұрақтысы көбейткіш болып шығады. Екіншісі дәреженің интегралы, оның тұрақтысы қосылғыш болып қалады."
        const, B = [tx(r"<A[1]>=C_1\cdot e^{0},\quad C_1=<c1>"), tx(r"<A[2]>=<put(a * x ** 2, {x: S(0)})>+C_2,\quad C_2=<c2>")], S(1)
    M = (B, simplify(Y.subs(x, B)), simplify(Z.subs(x, B)))
    way, FB = (S(1), simplify(diff(Y, x).subs(x, B)), simplify(diff(Z, x).subs(x, B))), tuple(sub(c, M) for c in F)
    r.need(all(abs(c) <= 40 for c in M + way) and any(way[1:]) and len({c1, c2}) == 2)
    ratio = FB[0]
    lam = tx(r"=<ratio>\cdot<way>") if ratio != 1 else ""
    return Task(
        q=tx("Кеңістіктегі векторлық өрістің $A<A>$ нүктесінен өтетін өріс сызығын тап: $y$ пен $z$ айнымалыларын $x$ арқылы өрнекте."), tex=tx(r"\mathbf{F}=<F>"),
        steps=[
            Step("Өріс сызығының теңдеуін жазамыз", tx(r"\frac{dx}{<F[0]>}=\frac{dy}{<F[1]>}=\frac{dz}{<F[2]>}") if F[0] != 1 else tx(r"dx=\frac{dy}{<F[1]>}=\frac{dz}{<F[2]>}"),
                 r"Сызықтың жанамасы $(dx;dy;dz)$ әр нүктеде $\mathbf{F}=(P;Q;R)$ векторымен коллинеар. Коллинеар векторлардың сәйкес координаталары пропорционал, сондықтан үш қатынас тең.",
                 ask=Ask("Кеңістіктегі өріс сызығын табу үшін неше теңдеу шешеміз?", ["Екі теңдеу", "Бір теңдеу", "Үш теңдеу"], "Үш қатынастың теңдігі екі тәуелсіз теңдеу береді.")),
            Step("Екі теңдеуге бөліп, айнымалыларды ажыратамыз", sep, whysep),
            Step("Әр теңдеуді интегралдаймыз", lines, why),
            Step("Нүктені қойып, екі тұрақтыны табамыз", const, tx(r"Сызық $A<A>$ нүктесінен өтуі керек, сондықтан $x=<A[0]>$, $y=<A[1]>$, $z=<A[2]>$ мәндері екі теңдікті де қанағаттандырады.")),
            Step("Сызықтың теңдеуін жазамыз", tx(r"y=<Y>,\quad z=<Z>"), "Екі теңдік бірге бір қисықты анықтайды. $x$-ке мән берсек, сызықтың кез келген нүктесі шығады, яғни $x$ параметр рөлін атқарады."),
            Check([tx(r"B<M>:\quad (1;y';z')=<way>"), tx(r"\mathbf{F}(B)=<FB><lam>")],
                  tx(r"Сызықтың $x=<B>$ болатын $B$ нүктесін алып, жанаманың бағытын өріс векторымен салыстырдық: екі вектор коллинеар шықты, демек сызық өріске жанасады."), h="Тексереміз: басқа нүктедегі бағыт"),
        ],
        keys=[Key("expr", a=Y, vars=x, dom=(0.4, 3), label="$y(x)$"), Key("expr", a=Z, vars=x, dom=(0.4, 3), label="$z(x)$")],
        verify=[(diff(Y, x) * F[0], F[1].subs({y: Y, z: Z}), (0.4, 3)), (diff(Z, x) * F[0], F[2].subs({y: Y, z: Z}), (0.4, 3)), (Y.subs(x, A[0]), A[1]), (Z.subs(x, A[0]), A[2])])


@CH.type(
    id="syzyq", title="Нүкте арқылы өтетін өріс сызығы", level=1, weeks=[43],
    when=r"$\mathbf{F}$ векторлық өрісі мен бір нүкте берілген, ал сұралғаны - әр нүктесінде өріс векторына жанасатын қисық. Градиент есебінен айырмасы: жауабы сан емес, қисықтың теңдеуі, сондықтан дифференциалдық теңдеу шешіледі.",
    plan=[r"Өріс сызығының теңдеуін жаз: $dx/P=dy/Q$, кеңістікте $dz/R$ қосылады.", "Айнымалыларды ажырат: әр жақта бір ғана айнымалы қалсын.", "Екі жағын интегралдап, бір жағына тұрақты қос.",
          "Нүктенің координаталарын қойып, тұрақтының мәнін тап.", "Тұрақтыны орнына қойып, қисықтың теңдеуін жаз."],
    formulas=[r"\frac{dx}{P}=\frac{dy}{Q}=\frac{dz}{R}", r"y'=\frac{Q(x;y)}{P(x;y)}"],
    methods=[r"$dx/P=dy/Q$ теңдеуін айнымалыларын ажыратып шешу", r"$P\,dx+Q\,dy=0$ теңдеуін шешу", "Өрістің дивергенциясын нөлге теңестіру", "Өрісті екі нүктенің арасында интегралдау"],
    trap=Trap([r"\frac{dx}{x}=\frac{dy}{2y}", r"\ln|y|=2\ln|x|+C", Bad(r"y=x^2+C"), r"C=3-1^2=2,\quad y=x^2+2"],
              q=r"$\mathbf{F}=(x;2y)$ өрісінің $A(1;3)$ нүктесінен өтетін өріс сызығы ізделді.", claim=(S(4), S(6)),
              why=r"Логарифмнен босағанда қосылған $C$ көбейткішке айналады: $e^{2\ln|x|+C}=e^C x^2$. Дұрысы $y=Cx^2$, яғни $y=3x^2$. Қатені бағыттан байқауға болады: $y=x^2+2$ қисығының $(2;6)$ нүктесінде $y'=4$, ал өрісте $2y/x=6$."))
def syzyq(r):
    kind = r.cycle(["pow", "ell", "par", "grad", "three", "hyp", "expo", "cub", "common", "shift", "ell", "three", "rat", "par", "grad"])
    if kind == "three":
        return space_line(r)
    P, Q_, A, s, more = plane_line(r, kind)
    B, lhs, rhs = s["B"], s["res"].lhs, s["res"].rhs
    FA, FB = (tuple(sub(c, q) for c in (P, Q_)) for q in (A, B))
    r.need(FA[0] and FB[0])
    head = tx(r"\frac{dx}{<P>}=\frac{dy}{<Q_>}") if 1 not in (P, Q_) else tx(r"dx=\frac{dy}{<Q_>}") if P == 1 else tx(r"\frac{dx}{<P>}=dy")
    swap = tx(r"\frac{dx}{<Q_>}=\frac{dy}{<P>}") if 1 not in (P, Q_) else tx(r"\frac{dx}{<Q_>}=dy") if P == 1 else tx(r"dx=\frac{dy}{<P>}")
    first, sep, whysep = [head], s["sep"], s["whysep"]
    if kind == "grad":
        q, tex = tx(r"$u=<more>$ скаляр өрісі берілген. $\nabla u$ градиент өрісінің $A<A>$ нүктесінен өтетін өріс сызығын тап."), ""
        first = [tx(r"\mathbf{F}=\nabla u=(<P>;<Q_>)"), head]
        why1 = r"Алдымен градиентті табамыз: сызық соған жанасуы керек, яғни $(dx;dy)$ мен $\nabla u$ коллинеар, координаталары пропорционал. Мұндай сызық бойымен $u$ әр нүктеде ең тез өседі."
    else:
        q, tex = tx(r"Векторлық өрістің $A<A>$ нүктесінен өтетін өріс сызығының теңдеуін тап."), tx(r"\mathbf{F}=(<P>;<Q_>)")
        why1 = r"Өріс сызығы әр нүктесінде өріс векторына жанасады. Жанаманың бағыты $(dx;dy)$ мен $\mathbf{F}=(P;Q)$ коллинеар, сондықтан сәйкес координаталары пропорционал."
    if kind == "common":
        P0, Q0 = cancel(P / more), cancel(Q_ / more)
        sep = [tx(r"\frac{dx}{<P0>}=\frac{dy}{<Q0>}")] + sep
        whysep = tx(r"Екі бөлімдегі ортақ $<more>$ көбейткіші қысқарды: ол вектордың ұзындығын өзгертеді, ал сызықтардың пішіні сол күйі қалады. Содан кейін айнымалыларды ажыраттық.")
    env, val = {x: B[0], y: B[1]}, sub(s["slope"], B)
    go = "өсетін" if FA[0] > 0 else "кемитін"
    name = s["name"] or ""
    last = tx(r"Табылған қисық - <name>. $\mathbf{F}(A)$ векторы қозғалыс бағытын көрсетеді: $A$ нүктесінен $x$ <go> жаққа қарай жүреміз.") if name else \
        tx(r"Тұрақтының мәнін жалпы теңдеудегі орнына қойдық. $\mathbf{F}(A)$ векторы қозғалыс бағытын көрсетеді: $A$ нүктесінен $x$ <go> жаққа қарай жүреміз.")
    return Task(
        q=q, tex=tex,
        steps=[
            Step("Өріс сызығының теңдеуін жазамыз", first, why1,
                 ask=Ask("Осы өрістің сызықтары қай теңдеуді қанағаттандырады?", [head, swap, pdx((P, Q_)) + "=0"], "$dx$ бірінші компонентке, $dy$ екінші компонентке бөлінеді.")),
            Step("Айнымалыларды ажыратамыз", sep, whysep),
            Step("Екі жағын интегралдаймыз", s["lines"], s["why"]),
            Step("Нүктені қойып, тұрақтыны табамыз", s["const"], tx(r"Жалпы теңдеу шексіз көп сызықты береді, ал бізге $A$ нүктесінен өтетіні керек. Сондықтан $x=<A[0]>$, $y=<A[1]>$ мәндері теңдеуді қанағаттандыруы тиіс."),
                 ask=Ask(tx(r"Қисық $A<A>$ нүктесінен өтуі үшін $C$ неге тең болуы керек?"), Key("num", a=s["C"]), tx("$A$ нүктесінің координаталарын қойсақ, $C=<s['C']:/>$ шығады."))),
            Step("Қисықтың теңдеуін жазамыз", [tx("<lhs>=<rhs>"), tx(r"\mathbf{F}(A)=<FA>")], last),
            Check([tx(r"B<B>:\quad <put(lhs, env)>=<put(rhs, env)>"), tx(r"y'(B)=<eqs(put(s['slope'], env), val)>,\quad \frac{Q(B)}{P(B)}=<eqs(fr(FB[1], FB[0]), FB[1] / FB[0])>")],
                  tx(r"Қисықтың бойынан $B$ нүктесін алып, екі бағытты салыстырдық: қисық жанамасының бұрыштық коэффициенті мен $\mathbf{F}(B)=<FB:/>$ векторынікі бірдей шықты."),
                  h="Тексереміз: басқа нүктедегі бағыт"),
        ],
        keys=[Key("eq", a=s["res"], label="" if kind == "rat" else "Өріс сызығының теңдеуі")],
        verify=[(sub(lhs - rhs, A), 0), (sub(lhs - rhs, B), 0), (val, FB[1] / FB[0]), (sub(s["slope"], A), FA[1] / FA[0])])


# ---------------------------------------------------------------- 3
def field3(r, kind):
    """Үш компонентті өріс пен нүкте: (F, M)."""
    a, b, c, d = r.nz(-3, 3), r.nz(-3, 3), r.nz(-3, 3), r.nz(-2, 2)
    M = tuple(r.int(-2, 2) for _ in range(3))
    if kind == "poly":
        own = [lambda p, q, s: p ** 2, lambda p, q, s: p * q, lambda p, q, s: p * s, lambda p, q, s: p * q ** 2, lambda p, q, s: p ** 2 * s, lambda p, q, s: p * q * s, lambda p, q, s: p ** 3]
        other = [lambda p, q, s: q * s, lambda p, q, s: q ** 2, lambda p, q, s: s ** 2, lambda p, q, s: q, lambda p, q, s: s, lambda p, q, s: 0, lambda p, q, s: 0]
        F = tuple(k1 * r.pick(own)(*v) + r.nz(-2, 2) * r.pick(other)(*v) for k1, v in ((a, (x, y, z)), (b, (y, z, x)), (c, (z, x, y))))
    elif kind == "exp":
        F, M = r.pick([((a * x * exp(y), b * y * z, c * x * z ** 2), (M[0], 0, M[2])), ((a * x ** 2 * y, exp(x * z), b * z * exp(y)), (M[0], 0, 0)), ((exp(a * y), b * x * y ** 2, c * z * exp(x)), (0, 0, M[2])),
                       ((a * x * z, b * y * exp(z), exp(x) + c * y), (0, M[1], 0)), ((x * exp(a * z), b * y ** 2, c * x * y), (M[0], M[1], 0)), ((a * y * z, b * y * exp(x), z * exp(c * x)), (0, M[1], M[2]))])
    elif kind == "trig":
        F, M = r.pick([((a * x * cos(y), b * x * z, c * z ** 2), (M[0], 0, M[2])), ((sin(a * z), b * y ** 2, c * x * y), (M[0], M[1], 0)), ((a * x ** 2, y * cos(z), sin(b * x)), (0, M[1], 0)),
                       ((a * y ** 2, sin(b * y), c * x * z), (M[0], 0, M[2])), ((a * x * z, sin(b * x), z * cos(y)), (0, 0, M[2])), ((a * y * z, b * x * y, sin(c * z)), (M[0], M[1], 0))])
    elif kind == "frac":
        M = (M[0], M[1], r.pick([1, -1, 1, 2]))
        F = r.pick([(a * x / z, b * y * z, c * x * y), (a * x * y, b * y / z, c * x / z), (a * z ** 2, b * x * y, c * y / z), (a * x * log(z), b * y ** 2, c * x * y), (a * y / z, b * y ** 2 * z, c * x ** 2)])
        r.need(not F[0].has(log) or M[2] == 1)
    elif kind == "radial":
        f = [x * y, y * z, x * z][r.v // 10 % 3] * a
        F = tuple(expand(f * s) for s in XYZ)
    elif kind == "gradu":
        w = r.pick([a * x ** 2 * y + b * y * z ** 2, a * x * y * z + b * x ** 2, a * x ** 3 + b * y ** 2 * z, a * x * y ** 2 + b * z ** 3, a * x ** 2 * z ** 2 + b * x * y, a * x ** 2 * y + b * z ** 2 + c * y * z])
        return grad(w), tuple(map(S, M)), w
    return tuple(map(sp.sympify, F)), tuple(map(S, M)), None


@CH.type(
    id="divrot", title="Дивергенция мен ротор", level=1, weeks=[44],
    when=r"Векторлық өріс $\mathbf{F}=(P;Q;R)$ үш компонентімен берілген, ал сұралғаны - $\operatorname{div}\mathbf{F}$ мен $\operatorname{rot}\mathbf{F}$. Градиент скаляр өрістен вектор шығарады, ал мұнда бәрі векторлық өрістен басталады: дивергенция сан береді, ротор вектор береді.",
    plan=[r"$P$, $Q$, $R$ компоненттерін бөлек жазып ал.", r"$P_x$, $Q_y$, $R_z$ туындыларын қосып, $\operatorname{div}\mathbf{F}$ тап.", "Роторға керек қалған алты туындыны есепте.",
          r"$\operatorname{rot}\mathbf{F}=(R_y-Q_z;\ P_z-R_x;\ Q_x-P_y)$ формуласымен үш координатасын құра.", "Нүкте берілсе, координаталарын ең соңында қой."],
    formulas=[r"\operatorname{div}\mathbf{F}=P_x+Q_y+R_z", r"\operatorname{rot}\mathbf{F}=(R_y-Q_z;\ P_z-R_x;\ Q_x-P_y)", r"\operatorname{div}(\operatorname{rot}\mathbf{F})=0"],
    methods=["Компоненттердің дербес туындыларынан қосынды мен үш айырма құру", "Градиентті бірлік векторға көбейту", "Өріс сызығының дифференциалдық теңдеуін шешу", "Контур бойымен қисық сызықты интеграл алу"],
    trap=Trap([r"P=yz,\quad Q=x^2,\quad R=3xz", r"R_y-Q_z=0-0=0", Bad(r"R_x-P_z=3z-y"), r"Q_x-P_y=2x-z", r"\operatorname{rot}\mathbf{F}=(0;3z-y;2x-z)"],
              q=r"$\mathbf{F}=(yz;x^2;3xz)$ өрісінің роторы есептелді.", claim=(3 * z - y, y - 3 * z),
              why=r"Екінші координатада рет керісінше: $P_z-R_x=y-3z$. Қатені $\operatorname{div}(\operatorname{rot}\mathbf{F})=0$ қасиеті көрсетеді: мұндағы вектордан $0-1-1=-2$ шығады, ал дұрысынан $0+1-1=0$."))
def divrot(r):
    kind = r.cycle(["poly", "exp", "poly", "radial", "trig", "poly", "cross", "frac", "poly", "gradu"])
    if kind == "cross":
        return spinning(r)
    F, M, w = field3(r, kind)
    P, Q_, R = F
    d, rt = div(F), rot(F)
    dM, rM = sub(d, M), tuple(sub(c, M) for c in rt)
    r.need(d != 0 and small(dM, 25) and all(small(c, 25) for c in rM) and len(set(map(abs, M))) > 1)
    r.need(kind == "gradu" or sum(1 for c in rM if c) >= 2 or kind == "radial" and rt != (0, 0, 0) and any(rM))
    r.need(kind == "gradu" or sum(1 for c in rt if c) >= 2 and any(diff(c, s) for c, s in zip(rt, XYZ)))
    parts = tuple(diff(c, s) for c, s in zip(F, XYZ))
    six = [diff(R, y), diff(Q_, z), diff(P, z), diff(R, x), diff(Q_, x), diff(P, y)]
    start = [tx("P=<P>"), tx("Q=<Q_>"), tx("R=<R>")]
    why1 = {"poly": "Дивергенция мен ротор компоненттердің туындыларынан құралады. Қай өрнек қай осьтікі екенін бірден бөліп алсақ, туындыларды шатастырмаймыз.",
            "exp": r"Көрсеткіштік функция да туынды алғанда өз айнымалысына қарайды: $e^{w}$ туындысында $w'$ көбейткіші шығады. Сондықтан қай компонентте қай айнымалы бар екенін алдын ала көріп алған дұрыс.",
            "trig": "Синус пен косинустың ішінде қай айнымалы тұрғанына назар аудар: туынды тек сол айнымалы бойынша нөлден өзге болады. Компоненттерді бөлек жазсақ, бұл бірден көрінеді.",
            "frac": "$z$ бөлімде не логарифмнің ішінде тұрған компонентті бөлек белгілеп ал: оның $z$ бойынша туындысы дәрежелік функциядан өзгеше болады.",
            "radial": "Үш компонентте де бір ғана ортақ көбейткіш бар. Жақшаны ашып жазсақ, әр туынды қарапайым дәреженің туындысына айналады.",
            "gradu": r"$\nabla u$ - векторлық өріс, компоненттері $u$ функциясының үш туындысы. Дивергенция мен роторды осы компоненттерден аламыз."}[kind]
    if kind == "gradu":
        start = [tx("P=u_x=<P>"), tx("Q=u_y=<Q_>"), tx("R=u_z=<R>")]
    src_ = "оң, яғни бұл нүкте өрістің көзі сияқты: маңынан шығатын ағын кіретінінен көп" if dM > 0 else "теріс, яғни бұл нүкте ағынды жұтатын жер сияқты: маңына кіретін ағын шығатынынан көп" if dM < 0 else "нөл, яғни бұл нүктеде өріс пайда болмайды да, жоғалмайды да"
    turn = tx(r"Ротор нөлге тең емес, яғни өріс осы нүктенің маңында құйындайды: кішкентай доңғалақтың осін $<rM>$ векторының бойымен қойсақ, ол ең тез айналады.") if any(rM) else \
        "Градиент өрісінің роторы әр нүктеде нөл: аралас туындылар тең болғандықтан, үш айырма да жойылады."
    terms = tuple(diff(c, s) for c, s in zip(rt, XYZ))
    if kind == "gradu":
        q = tx(r"$u=<w>$ скаляр өрісі берілген. $\mathbf{F}=\nabla u$ өрісінің $M<M>$ нүктесіндегі дивергенциясы мен роторын тап.")
        lap = tuple(diff(w, s, 2) for s in XYZ)
        check = Check([tx(r"\Delta u=u_{xx}+u_{yy}+u_{zz}=<sum_(lap)>"), tx(r"\Delta u(M)=<plus(*[sub(c, M) for c in lap])>=<dM>")],
                      r"Градиенттің дивергенциясы екінші ретті үш туындының қосындысына, яғни $\Delta u$ лапласианына тең. Оны тікелей $u$-дан есептеп, сол санды алдық, ал $\operatorname{rot}(\nabla u)=\mathbf{0}$ теңдігі қасиет бойынша орындалуы тиіс.",
                      h="Тексереміз: лапласианмен салыстырамыз")
    else:
        q = tx(r"Векторлық өрістің $M<M>$ нүктесіндегі дивергенциясы мен роторын тап.")
        check = Check([r"\operatorname{div}(\operatorname{rot}\mathbf{F})=(R_y-Q_z)_x+(P_z-R_x)_y+(Q_x-P_y)_z", tx(r"=<sum_(terms, True)>=0")],
                      r"Кез келген тегіс өрістің роторы соленоидты, яғни оның дивергенциясы нөл. Бір координатаның таңбасы қате болса, бұл қосынды әдетте нөлге айналмайды, сондықтан тексеру таңбаны жақсы ұстайды.",
                      h="Тексереміз: ротордың дивергенциясы")
    return Task(
        q=q, tex=tx(r"\mathbf{F}=<F>") if kind != "gradu" else "",
        steps=[
            Step("Компоненттерді бөліп жазамыз", start, why1),
            Step("Дивергенцияны құрамыз", [tx(r"P_x=<parts[0]>,\quad Q_y=<parts[1]>,\quad R_z=<parts[2]>"), tx(r"\operatorname{div}\mathbf{F}=<d>")],
                 r"Дивергенция өрістің әр ось бойымен өз бағытында қаншалықты күшейетінін қосады. Сол үшін $P$ тек $x$ бойынша, $Q$ тек $y$ бойынша, $R$ тек $z$ бойынша дифференциалданады.",
                 ask=Ask("Дивергенцияға қай туындылар кіреді?", ["P_x+Q_y+R_z", "P_x+P_y+P_z", "Q_x+R_y+P_z"], "Әр компонент өз осінің айнымалысы бойынша алынады.")),
            Step("Нүктедегі дивергенцияны есептейміз", tx(r"\operatorname{div}\mathbf{F}(M)=<at(d, M)>"), tx("Дивергенция - сан. Мұнда ол <src_>.")),
            Step("Роторға керек алты туындыны табамыз", [tx(r"R_y=<six[0]>,\quad Q_z=<six[1]>"), tx(r"P_z=<six[2]>,\quad R_x=<six[3]>"), tx(r"Q_x=<six[4]>,\quad P_y=<six[5]>")],
                 "Енді әр компонентті бөтен айнымалылар бойынша дифференциалдаймыз: өріс өз бағытына көлденең жылжығанда өзгерсе, айналу пайда болады. Жұп-жұбымен жазсақ, келесі қадамда тек азайту қалады."),
            Step("Ротордың үш координатасын құрамыз", [tx(r"R_y-Q_z=<less_num(six[0], six[1])>"), tx(r"P_z-R_x=<less_num(six[2], six[3])>"), tx(r"Q_x-P_y=<less_num(six[4], six[5])>")],
                 r"Координаталар $x\to y\to z\to x$ шеңберімен жүреді. Екінші координатада $P_z$ бірінші тұрады: оны $R_x-P_z$ деп жазсақ, таңбасы керісінше шығады.",
                 ask=Ask("Ротордың екінші координатасы қайсы?", ["P_z-R_x", "R_x-P_z", "P_x-R_z"], "$x$, $y$, $z$ айналым ретімен: екінші координатада алдымен $P_z$ тұрады.")),
            Step("Нүктені қойып, роторды жазамыз", [tx(r"\operatorname{rot}\mathbf{F}=<rt>")] + ([tx(r"\operatorname{rot}\mathbf{F}(M)=<rM>")] if any(rt) else []), turn),
            check,
        ],
        keys=[Key("num", a=dM, label=r"$\operatorname{div}\mathbf{F}(M)$"),
              Key("vec", a=rM, label=r"$\operatorname{rot}\mathbf{F}(M)$", miss=[((rM[0], -rM[1], rM[2]), "Екінші координатаның таңбасын қара: ол $P_z-R_x$, керісінше емес.")])],
        verify=[(simplify(sum(terms)), 0), (dM, near(sum(sub_(c, tuple(p + (t if i == j else 0) for j, p in enumerate(M))) - sub_(c, tuple(p - (t if i == j else 0) for j, p in enumerate(M))) for i, c in enumerate(F)) / (2 * t), t, 0)),
                *[(rM[i], near((sub_(F[k1], shift(M, j, t)) - sub_(F[k1], shift(M, j, -t)) - sub_(F[j], shift(M, k1, t)) + sub_(F[j], shift(M, k1, -t))) / (2 * t), t, 0)) for i, j, k1 in ((0, 1, 2), (1, 2, 0), (2, 0, 1))]])


def shift(M, i, h):
    return tuple(p + (h if i == j else 0) for j, p in enumerate(M))


def sum_(cs, all_=False):
    """Қосылғыштарды сол ретімен жазу; all_ болмаса нөлдер түсіп қалады."""
    out = ""
    for c in cs:
        if c != 0 or all_:
            s = T(c)
            s = par(s) if out and sp.sympify(c).is_Add else s
            out += s if not out or s[0] == "-" else "+" + s
    return out or "0"


def spinning(r):
    """Қатты дененің айналуы: F = a x r."""
    a = tuple(r.int(-3, 4) for _ in range(3))
    r.need(sum(1 for c in a if c) >= 2 and len(set(map(abs, a))) > 1)
    F = tuple(expand(c) for c in cross(a, XYZ))
    P, Q_, R = F
    rt, M = tuple(2 * c for c in a), r.pick([(1, 1, 2), (1, 2, 1), (2, 1, 1), (1, 1, 1), (1, 2, 3), (2, 1, 3)])
    V = tuple(sub(c, M) for c in F)
    r.need(any(V))
    return Task(
        q=tx(r"Қатты дене $\mathbf{a}=<a>$ бұрыштық жылдамдығымен айналады. Нүктелерінің жылдамдық өрісі $\mathbf{F}=\mathbf{a}\times\mathbf{r}$, мұнда $\mathbf{r}=(x;y;z)$. Осы өрістің дивергенциясы мен роторын тап."),
        steps=[
            Step("Векторлық көбейтіндіні ашамыз", [tx(r"\mathbf{F}=\begin{vmatrix}\mathbf{i}&\mathbf{j}&\mathbf{k}\\ <a[0]>&<a[1]>&<a[2]>\\ x&y&z\end{vmatrix}"), tx(r"P=<P>"), tx("Q=<Q_>"), tx("R=<R>")],
                 r"Дивергенция мен ротор компоненттер арқылы есептеледі, сондықтан $\mathbf{a}\times\mathbf{r}$ көбейтіндісін алдымен анықтауышпен ашамыз. $\mathbf{j}$ алдындағы минусты ұмытпа."),
            Step("Дивергенцияны табамыз", [r"P_x=0,\quad Q_y=0,\quad R_z=0", r"\operatorname{div}\mathbf{F}=0"],
                 "$P$ өрнегінде $x$ жоқ, $Q$ өрнегінде $y$ жоқ, $R$ өрнегінде $z$ жоқ. Дене айналғанда созылмайды да, сығылмайды да, сондықтан көз де болмайды.",
                 ask=Ask("Дивергенцияға қай туындылар кіреді?", ["P_x+Q_y+R_z", "P_x+P_y+P_z", "Q_x+R_y+P_z"], "Әр компонент өз осінің айнымалысы бойынша алынады.")),
            Step("Роторға керек алты туындыны табамыз", [tx(r"R_y=<a[0]>,\quad Q_z=<-a[0]>"), tx(r"P_z=<a[1]>,\quad R_x=<-a[1]>"), tx(r"Q_x=<a[2]>,\quad P_y=<-a[2]>")],
                 "Компоненттер сызықты, сондықтан әр туынды - айнымалының алдындағы коэффициенттің өзі. Әр жұптағы екі санның таңбасы қарама-қарсы екенін байқа."),
            Step("Ротордың координаталарын құрамыз", [tx(r"R_y-Q_z=<less_num(a[0], -a[0])>"), tx(r"P_z-R_x=<less_num(a[1], -a[1])>"), tx(r"Q_x-P_y=<less_num(a[2], -a[2])>"), tx(r"\operatorname{rot}\mathbf{F}=<rt>")],
                 "Теріс санды азайтқанда ол қосылады, сондықтан әр координата екі еселенеді. Екінші координатада $P_z$ бірінші тұратынын ұмытпа.",
                 ask=Ask("Ротордың екінші координатасы қайсы?", ["P_z-R_x", "R_x-P_z", "P_x-R_z"], "$x$, $y$, $z$ айналым ретімен: екінші координатада алдымен $P_z$ тұрады.")),
            Check([tx(r"\operatorname{rot}\mathbf{F}=2\mathbf{a}=2\cdot<a>=<rt>"), tx(r"M<M>:\quad \mathbf{F}(M)=<V>"), tx(r"\mathbf{F}(M)\cdot\mathbf{a}=<dots(V, a)>=0"), tx(r"\mathbf{F}(M)\cdot\mathbf{r}=<dots(V, M)>=0")],
                  r"Айналу өрісінің роторы әрқашан бұрыштық жылдамдықтың екі еселенгеніне тең. Жылдамдық айналу осіне де, нүктенің радиус-векторына да перпендикуляр болуы керек: екі скаляр көбейтінді де нөл шықты.", h="Тексереміз: айналудың қасиеттері"),
        ],
        keys=[Key("num", a=S(0), label=r"$\operatorname{div}\mathbf{F}$"), Key("vec", a=rt, label=r"$\operatorname{rot}\mathbf{F}$", miss=[(a, "Әр координатада екі туынды қосылады: ротор бұрыштық жылдамдықтан екі есе үлкен.")])],
        verify=[(rot(F), rt), (div(F), 0), (dot(V, a), 0), (dot(V, M), 0)])


def less_num(a, b):
    """a-b айырмасы: 3-(-3)=6. Ықшамдалатын ештеңе болмаса, нәтиженің өзі."""
    a, b = map(sp.sympify, (a, b))
    c, size = expand(a - b), lambda e: len(sp.Add.make_args(e)) if e != 0 else 0
    return tx("<a>-<b:()>=<c>") if b != 0 and (size(c) < size(a) + size(b) or T(b)[0] == "-" or size(b) > 1) else T(c)


# ---------------------------------------------------------------- 4
A_ = symbols("a", real=True)
BOTH, ONLY, POT = "Соленоидты әрі құйынсыз", "Соленоидты, бірақ құйынды", "Құйынсыз, бірақ соленоидты емес"


def with_param(r, kind):
    """a параметрі бар өріс: (F, скаляр потенциал не None, тексеру қорабының қырлары)."""
    a, m, k1, p, q = A_, r.nz(-4, 4), r.nz(-4, 4), r.nz(-3, 3), r.nz(-3, 3)
    X, Y, Z = r.pick([(x, y, z), (y, z, x), (z, x, y)])
    turn = lambda f, g, h: tuple({X: f, Y: g, Z: h}[c] for c in XYZ)               # осьтерді айналдыру
    one, w = (1, 1, 1), r.pick([1, 2, 3])
    side = pi / (2 * w)
    if kind == "line":
        return turn(a * X + p * Y, m * Y + q * Z, k1 * Z + r.pick([p * Y, q * X])), None, one
    if kind == "square":
        return turn(a * X ** 2 + r.pick([0, p * Y * Z, p * Y]), m * X * Y + r.pick([0, q * Z ** 2, q * X]), k1 * X * Z + r.pick([0, q * Y])), None, one
    if kind == "product":
        return r.pick([turn(a * X ** 2 * Y, m * X * Y ** 2, k1 * X * Y * Z), turn(a * X * Z ** 2, m * Y * Z ** 2 + p * X, k1 * Z ** 3), turn(m * X ** 2 * Z, a * X * Y * Z, k1 * X * Z ** 2 + p * Y)]), None, one
    if kind == "cube":
        return turn(m * X * Y ** 2 + p * Z, a * Y ** 3, k1 * Y ** 2 * Z + q * X), None, one
    if kind == "expo":
        g = r.pick([1, 2, -1])
        return r.pick([(a * x * exp(g * y), m * exp(g * y), p * x * y), (m * z * exp(g * x), p * x, a * z ** 2 * exp(g * x)), (m * exp(g * z), a * y * exp(g * x), p * z * exp(g * x))]), None, one
    if kind == "wave":
        f, g, box = r.pick([(m * exp(w * x) * cos(w * y), a * exp(w * x) * sin(w * y), (1, side, 1)), (m * exp(w * x) * sin(w * y), a * exp(w * x) * cos(w * y), (1, side, 1)),
                            (m * cos(w * x) * exp(w * y), a * sin(w * x) * exp(w * y), (side, 1, 1))])
        return (f, g, S(r.pick([0, p]) * x)), None, box
    if kind == "gradx":
        u = p * exp(w * x) * r.pick([sin(a * y), cos(a * y)])
        return grad(u), u, (1, side, 1)
    u = p * x ** 2 + m * y ** 2 + a * z ** 2 + r.pick([0, q * x * y, q * y * z]) if kind == "grad2" else \
        r.pick([p * X ** 3 + a * X * Y ** 2, p * X ** 2 * Y + a * Y ** 3, p * X ** 2 * Z + m * Y ** 2 * Z + a * Z ** 3])
    return grad(u), u, one


@CH.type(
    id="solenoid", title="Соленоидты өріс: параметрі мен түрі", level=2, weeks=[44, 46],
    when=r"Өрістің өрнегінде белгісіз $a$ параметрі тұр, ал өріс соленоидты болуы керек. Алдыңғы түрде дивергенция бір нүктеде есептелсе, мұнда ол барлық нүктеде нөлге тең болатын $a$ ізделеді, содан кейін роторы қаралады.",
    plan=[r"$\operatorname{div}\mathbf{F}=P_x+Q_y+R_z$ өрнегін $a$ арқылы жаз.", "Ұқсас мүшелерді жинап, қосынды кез келген нүктеде нөл болатын шартты жаз.", "Шыққан теңдеуден $a$-ны тауып, өрісті қайта жаз.",
          r"Осы өрістің $\operatorname{rot}\mathbf{F}$ векторын есепте.", "Ротор да нөл болса, өріс әрі соленоидты, әрі құйынсыз."],
    formulas=[r"\operatorname{div}\mathbf{F}=P_x+Q_y+R_z=0", r"\operatorname{rot}\mathbf{F}=(R_y-Q_z;\ P_z-R_x;\ Q_x-P_y)", r"\operatorname{div}(\nabla u)=u_{xx}+u_{yy}+u_{zz}=\Delta u"],
    methods=["Дивергенцияны барлық нүктеде нөлге теңестіру", "Роторды бір нүктеде нөлге теңестіру", "Өрісті тұйық контур бойымен интегралдау", "Өріс сызығының теңдеуін интегралдау"],
    trap=Trap([r"\mathbf{F}=(xz;yz;x-z^2)", r"\operatorname{div}\mathbf{F}=z+z-2z=0", Bad(r"\operatorname{div}\mathbf{F}=0\;\Rightarrow\;\operatorname{rot}\mathbf{F}=\mathbf{0}"), "Қорытынды: өріс соленоидты әрі құйынсыз."],
              q=r"$\mathbf{F}=(xz;yz;x-z^2)$ өрісінің түрі анықталды.", claim=(S(0), x - 1),
              why=r"Дивергенция мен ротор - екі бөлек шарт, біріншісінен екіншісі шықпайды. Мұнда $P_z-R_x=x-1$, ол нөл емес, сондықтан өріс соленоидты, бірақ құйынды. Дивергенция нөл шықса да, ротордың үш координатасын есептеп шық."))
def solenoid(r):
    kind = r.cycle(["square", "grad2", "product", "wave", "line", "grad3", "cube", "expo", "square", "gradx"])
    F, w, box = with_param(r, kind)
    D = factor(div(F))
    fs = [f for f in sp.Mul.make_args(D) if f.has(A_)]
    if kind == "gradx":                                      # (w^2-a^2) көбейткіші екі сызықтыға жіктеледі, a>0 түбірі керек
        q0 = next(c for c in range(1, 4) if div(F).subs(A_, c) == 0)
        cond, a0 = q0 ** 2 - A_ ** 2, S(q0)
    else:
        r.need(len(fs) == 1)
        cond = fs[0] if sp.Poly(fs[0], A_).LC() > 0 else -fs[0]
        r.need(cond.free_symbols == {A_})
        a0 = sp.solve(cond, A_)[0]
    r.need(a0 != 0 and small(a0, 9, 3))
    G = tuple(sp.sympify(c).subs(A_, a0) for c in F)
    rt, parts = rot(G), tuple(diff(c, s) for c, s in zip(F, XYZ))
    rest = simplify(D / cond)
    rest = -rest if rest.could_extract_minus_sign() else rest
    D = simplify(D / cond / rest) * cond * rest if kind == "gradx" else D
    kindof = ONLY if any(rt) else BOTH
    r.need(kind not in ("square", "product") or any(rt) or r.v % 3 == 0)
    # қорап арқылы өтетін ағын: қарама-қарсы жақтардың айырмасы
    flow, lines = [], []
    for i, (s, c) in enumerate(zip(XYZ, G)):
        o = [j for j in range(3) if j != i]
        jump = expand(sp.sympify(c).subs(s, box[i]) - sp.sympify(c).subs(s, 0))
        jump = sp.collect(jump, [q for q in jump.atoms(sin, cos)])
        v = sp.together(expand(integrate(integrate(jump, (XYZ[o[0]], 0, box[o[0]])), (XYZ[o[1]], 0, box[o[1]]))))
        flow.append(v)
        inner = par(T(jump)) if jump.is_Add or T(jump)[0] == "-" else T(jump)
        lines.append(tx(r"\Phi_<s>=0") if jump == 0 else tx(r"\Phi_<s>=\int_0^{<box[o[1]]>}\int_0^{<box[o[0]]>}<inner>\,d<XYZ[o[0]]>\,d<XYZ[o[1]]>=<v>"))
    where = "Бірлік кубты алып" if box == (1, 1, 1) else "Қырлары осьтерге параллель қорап алып"
    if box != (1, 1, 1):
        lines.insert(0, tx(r"0\le x\le<box[0]>,\quad 0\le y\le<box[1]>,\quad 0\le z\le1"))
    eq = tx("<cond>=0")
    other = tx("<rest>=0") if rest.free_symbols else "a=0"
    mirror = tx("<cond.subs(A_, -A_)>=0") if kind != "gradx" else tx("<q0 ** 2 + A_ ** 2>=0")
    if w is not None:
        q = tx(r"$u=<w>$ функциясының $\mathbf{F}=\nabla u$ градиент өрісі $a$ параметрінің қандай мәнінде соленоидты?") if kind != "gradx" else tx(r"$u=<w>$ функциясының $\mathbf{F}=\nabla u$ градиент өрісі $a$ параметрінің қандай оң мәнінде соленоидты?")
        first = [tx(r"\mathbf{F}=\nabla u=<F>"), tx("P_x=<parts[0]>"), tx("Q_y=<parts[1]>"), tx("R_z=<parts[2]>")]
        why1 = r"Соленоидты болу шарты дивергенцияға қойылады, сондықтан алдымен градиенттің компоненттерін тауып, әрқайсысын өз айнымалысы бойынша дифференциалдаймыз. $a$ мұнда жай тұрақты сан."
    else:
        q, first = tx(r"$a$ параметрінің қандай мәнінде өріс соленоидты болады?"), [tx("P_x=<parts[0]>"), tx("Q_y=<parts[1]>"), tx("R_z=<parts[2]>")]
        why1 = "Соленоидты болу шарты дивергенцияға қойылады: әр компонентті өз айнымалысы бойынша дифференциалдаймыз. $a$ мұнда жай тұрақты сан, туынды алғанда ол коэффициент болып қала береді."
    why2 = tx(r"Теңдік бір нүктеде емес, барлық жерде орындалуы керек. $<rest>$ көбейткіші нүктеге қарай өзгереді, оны нөл деп ала алмаймыз, сондықтан нөл болатыны тек $a$ тұрған көбейткіш.") if rest.free_symbols else \
        "Компоненттер сызықты болғандықтан, дивергенция барлық нүктеде бірдей сан болып шықты. Сол сан нөл болуы керек, басқа шарт қалмайды."
    bad = next((n for n, c in zip(("бірінші", "екінші", "үшінші"), rt) if c != 0), "")
    why5 = r"Екі шарт қатар орындалды. Ротор нөл болғандықтан, $\mathbf{F}=\nabla u$ болатын потенциал бар, ал дивергенция нөл болғандықтан, $\Delta u=0$: мұндай $u$ гармониялық функция деп аталады." if kindof == BOTH else \
        tx(r"Дивергенция нөл, бірақ ротордың <bad> координатасы нөл емес. Демек көзі жоқ, бірақ құйыны бар: мұндай өрістің потенциалы болмайды.")
    return Task(
        q=tx("<q> Сол мәндегі өрістің түрін де анықта."), tex=tx(r"\mathbf{F}=<F>") if w is None else "",
        steps=[
            Step("Дивергенцияға керек туындыларды табамыз", first, why1),
            Step("Дивергенцияны нөлге теңестіреміз", [tx(r"\operatorname{div}\mathbf{F}=<eqs(sum_(parts), D)>"), eq], why2,
                 ask=Ask("Дивергенция барлық нүктеде нөл болуы үшін қай теңдік орындалуы керек?", [eq, other, mirror], "Айнымалылар кез келген мән қабылдайды, сондықтан шарт тек $a$ параметріне қойылады.")),
            Step("$a$-ны тауып, өрісті қайта жазамыз", [tx("a=<a0>"), tx(r"\mathbf{F}=<G>")],
                 "Енді параметр жоқ, нақты өріс бар. Түрін анықтау үшін дәл осы өрістің роторын есептейміз, $a$ әрпі қалған өрнектен қорытынды жасауға болмайды." if kind != "gradx" else
                 tx(r"$<cond>=0$ теңдеуінің екі түбірі бар, шарт бойынша оң түбірін аламыз. Енді параметр жоқ, нақты өрістің роторын есептеуге болады.")),
            Step("Роторын есептейміз", [tx(r"R_y-Q_z=<less_num(diff(G[2], y), diff(G[1], z))>"), tx(r"P_z-R_x=<less_num(diff(G[0], z), diff(G[2], x))>"), tx(r"Q_x-P_y=<less_num(diff(G[1], x), diff(G[0], y))>")],
                 "Дивергенцияның нөл болуы ротор туралы ештеңе айтпайды: біреуі көзді, екіншісі құйынды өлшейді. Сондықтан үш айырманы бөлек есептеп шығамыз."),
            Step("Өрістің түрін айтамыз", [tx(r"\operatorname{div}\mathbf{F}=0,\quad \operatorname{rot}\mathbf{F}=<rt>"), kindof + "."], why5),
            Check(lines + [tx(r"\Phi=\Phi_x+\Phi_y+\Phi_z=<sum_(flow, True)>=0")],
                  tx(r"Соленоидты өрісте тұйық бет арқылы қанша кірсе, сонша шығады. <where>, қарама-қарсы жақтардан өтетін ағындардың айырмасын қостық: $\Phi_x$ шамасы $x$ осіне перпендикуляр екі жақтан шығады, қалғандары да солай."),
                  h="Тексереміз: қораптан өтетін ағын"),
        ],
        keys=[Key("num", a=a0, label="$a$", miss=[(-a0, "Таңбасын қара: параметрсіз мүшелер теңдіктің екінші жағына қарама-қарсы таңбамен өтеді." if kind != "gradx" else "Дивергенция бұл мәнде де нөл, бірақ шартта $a$-ның оң мәні сұралған.")]),
              Key("choice", a=kindof, opts=[BOTH, ONLY, POT], label="Өрістің түрі")],
        verify=[(div(G), 0, (0.2, 1.5)), (sum(flow), 0), (div(rot(G)), 0, (0.2, 1.5)), *[(v, quad(sp.sympify(c).subs(s, box[i]) - sp.sympify(c).subs(s, 0), *[(XYZ[j], 0, box[j]) for j in range(3) if j != i])) for i, (s, c, v) in enumerate(zip(XYZ, G, flow))]])


# ---------------------------------------------------------------- 5
def on_curve(r, kind, i):
    """Бірінші текті интегралдың қисығы мен функциясы: name - сипаты, X - r(t), D - r'(t), v=|r'|, whyp, whyd - параметрлеу мен ds себебі."""
    given = False                                           # қисық параметрлік түрде берілген бе
    if kind == "seg2":
        w = r.pick([(3, 4), (4, 3), (6, 8), (-3, 4), (4, -3), (5, 12), (-4, 3), (8, -6)])
        A = (r.int(-2, 3), r.int(-2, 3))
        B, X, a, b, vv = tuple(p + q for p, q in zip(A, w)), tuple(p + q * t for p, q in zip(A, w)), 0, 1, norm(w)
        name, f = tx(r"$C$ - $A<A>$ мен $B<B>$ нүктелерін қосатын кесінді."), r.pick([x + y, x * y, x ** 2, 2 * x - y, x + 2 * y, y ** 2, x ** 2 + y, x - y])
        whyp = tx(r"Кесіндінің кез келген нүктесі $A$-дан $\overrightarrow{AB}=<w>$ бағытымен шығады: $t=0$ болса $A$, $t=1$ болса $B$ нүктесіндеміз.")
        whyd = tx(r"$t$ $0$-ден $1$-ге дейін өссе, нүкте ұзындығы $<vv>$ болатын бүкіл кесіндіні өтеді. Сондықтан $ds$ шамасы $dt$-дан $<vv>$ есе үлкен, бұл көбейткішті тастап кетуге болмайды.")
    elif kind == "seg3":
        w, A = tuple(r.sign() * c for c in r.pick(UNIT3)), tuple(r.int(-2, 2) for _ in range(3))
        B, X, a, b, vv = tuple(p + q for p, q in zip(A, w)), tuple(p + q * t for p, q in zip(A, w)), 0, 1, norm(w)
        name, f = tx(r"$C$ - кеңістіктегі $A<A>$ мен $B<B>$ нүктелерін қосатын кесінді."), r.pick([x + y + z, x * z, y * z, x * y + z, 2 * x - y + z, x ** 2 + z, y ** 2 - x])
        whyp = tx(r"Кеңістікте де жазықтықтағыдай: $A$ нүктесіне $\overrightarrow{AB}=<w>$ векторының $t$ үлесін қосамыз, $t$ $0$-ден $1$-ге дейін өседі.")
        whyd = tx(r"$\overrightarrow{AB}$ векторының ұзындығы $<vv>$: бірлік уақытта нүкте осынша жол жүреді. $ds=dt$ деп алсақ, жауап $<vv>$ есе кішірейіп кетеді.")
    elif kind == "arc":
        R, a, b, place, f = [(4, -pi / 2, pi / 2, r"оң жақ жартысы ($x\ge 0$)", x), (2, 0, pi / 2, "бірінші ширектегі доғасы", x * y),
                             (3, 0, pi, r"жоғарғы жартысы ($y\ge 0$)", x ** 2), (5, pi / 2, pi, "екінші ширектегі доғасы", y - x)][i]
        name, X, vv = tx(r"$C$ - $x^2+y^2=<R ** 2>$ шеңберінің <place>."), (R * cos(t), R * sin(t)), S(R)
        whyp = "Шеңбер бойында $t$ - центрлік бұрыш. Екі координата бір ғана бұрышпен өрнектеледі, ал доғаның ұштары бұрыштың шектерін береді."
        whyd = tx(r"$\sin^2 t+\cos^2 t=1$ болғандықтан, түбір астында тек $<R ** 2>$ қалады. Доғаның ұзындығы - радиус пен радианмен өлшенген бұрыштың көбейтіндісі, $ds=<R>\,dt$ теңдігі соны айтады.")
    elif kind == "parab":
        k1, top, c, up = [(1, 3, 2, True), (2, 8, 6, False), (1, 15, 1, False), (2, 24, 3, True)][i]
        a, b, w, vv, given = 0, sqrt(top) / k1, k1 * t ** 2 / 2, sqrt(1 + k1 ** 2 * t ** 2), False
        name, X, f = (tx(r"$C$ - $y=<w.subs(t, x):/>$ параболасының $0\le x\le <b:/>$ бөлігі."), (t, w), c * x) if up else (tx(r"$C$ - $x=<w.subs(t, y):/>$ параболасының $0\le y\le <b:/>$ бөлігі."), (w, t), c * y)
        whyp = "$y$ айнымалысы $x$ арқылы берілген, сондықтан параметр ретінде $x$-тің өзін аламыз." if up else "Мұнда $x$ айнымалысы $y$ арқылы берілген, сондықтан параметр ретінде $y$-ті аламыз. $y$-ті $x$ арқылы өрнектесек, артық түбір шығар еді."
        whyd = "Парабола тік көтерілген сайын доға элементі ұзарады: $ds$ енді тұрақты емес, $t$-ға тәуелді. Түбір өздігінен ашылмайды, оны алмастыру арқылы жоямыз."
    elif kind == "log":
        a, b, f = [(sqrt(3), sqrt(8), 3 * x ** 2), (sqrt(8), sqrt(15), 6 * x ** 2)][i]
        name, X, vv = tx(r"$C$ - $y=\ln x$ қисығының $<a>\le x\le <b>$ бөлігі."), (t, log(t)), sqrt(t ** 2 + 1) / t
        whyp = r"$y$ айнымалысы $x$ арқылы берілген, сондықтан параметр ретінде $x$-тің өзін аламыз: $x=t$, $y=\ln t$."
        whyd = r"Түбір астын ортақ бөлімге келтірсек, бөлімде $t^2$ қалады. Берілген аралықта $t>0$, сондықтан $\sqrt{t^2}=t$ деп шығаруға болады."
    elif kind == "helix":
        p, q, b, f = [(3, 4, 2 * pi, z), (1, 1, pi, y * z), (4, 3, 2 * pi, y ** 2), (6, 8, pi, x ** 2 + y ** 2 + z)][i]
        a, X, vv, given = 0, (p * cos(t), p * sin(t), q * t), norm((p, q)), True
        name = tx(r"$C$ - $x=<X[0]>$, $y=<X[1]>$, $z=<X[2]>$ бұранда сызығының $0\le t\le <b:/>$ бөлігі.")
        whyd = tx(r"Нүкте радиусы $<p>$ шеңбер бойымен айналып, сонымен бірге жоғары көтеріледі. $\sin^2 t+\cos^2 t=1$ болғандықтан, жылдамдықтың модулі тұрақты, тек сан болып шығады.")
    elif kind == "twist":
        X, vv, b, f = [((2 * t, t ** 2, t ** 3 / 3), t ** 2 + 2, 1, y), ((t ** 2, t ** 3 / 3 - t), t ** 2 + 1, sqrt(3), x),
                       ((6 * t, 3 * t ** 2, t ** 3), 3 * t ** 2 + 6, 1, x), ((t, t ** 2, 2 * t ** 3 / 3), 2 * t ** 2 + 1, 1, x + 3 * z)][i]
        a, given = 0, True
        eqn = ", ".join(tx("$<n1>=<e:/>$") for n1, e in zip("xyz", X))
        name = tx(r"$C$ - <eqn> қисығының $0\le t\le <b>$ бөлігі.")
        whyd = tx(r"Түбір астындағы көпмүше толық квадрат болып шықты. $<vv>$ барлық $t$ үшін оң, сондықтан түбірден модульсіз шығады.")
    elif kind == "polar":
        p, side = [(2, 1), (1, 0)][i]
        w = 2 * p * cos(t) if side else 2 * p * sin(t)
        a, b, X, vv = (-pi / 2, pi / 2, (2 * p * cos(t) ** 2, 2 * p * sin(t) * cos(t)), S(2 * p)) if side else (0, pi, (2 * p * sin(t) * cos(t), 2 * p * sin(t) ** 2), S(2 * p))
        rhs, f = (2 * p * x, sqrt(x ** 2 + y ** 2)) if side else (2 * p * y, x ** 2 + y ** 2)
        name = tx(r"$C$ - $x^2+y^2=<rhs>$ шеңбері.")
        whyp = tx(r"$x^2+y^2$ - нүктенің координаталар басынан қашықтығының квадраты, сондықтан полярлық бұрыш ыңғайлы. $x=r\cos t$, $y=r\sin t$ деп қойып, $r$-ге қысқартсақ, $r=<w>$ шығады.")
        whyd = tx(r"Квадраттардың қосындысында $\sin^2 2t+\cos^2 2t=1$ қалады. Радиус $<p>$, ал көбейткіш $<2 * p>$: $t$ бұрышы $\pi$-ге өзгергенде бүкіл шеңбер өтіледі.")
    else:
        p, f = [(5, y), (2, x ** 2)][i]
        a, b, X, vv, given = 0, pi / 2, (p * cos(t) ** 3, p * sin(t) ** 3), 3 * p * sin(t) * cos(t), True
        name = tx(r"$C$ - $x=<X[0]>$, $y=<X[1]>$ астроидасының $0\le t\le \pi/2$ бөлігі.")
        whyd = r"Ортақ $\sin t\cos t$ көбейткішін түбірден шығардық. Бұл аралықта синус та, косинус та теріс емес, сондықтан модуль белгісі керек болмады."
    D = tuple(diff(c, t) for c in X) if kind != "polar" else (-2 * p * sin(2 * t), 2 * p * cos(2 * t)) if side else (2 * p * cos(2 * t), 2 * p * sin(2 * t))
    return dict(name=name, X=X, D=D, a=S(a), b=S(b), f=f, v=sp.sympify(vv), whyp="" if given else whyp, whyd=whyd, given=given)


def by_parts(r):
    """Тұйық контур бөліктерден тұрады: үшбұрыш не жарты дөңгелектің шекарасы."""
    if r.v < 16:
        p, q = r.pick([(3, 4), (4, 3), (6, 8), (8, 6), (5, 12)])
        f, L = r.pick([x + y, x + 2 * y, 2 * x + y, 3 * x + y]), norm((p, q))
        A, B, X = (p, 0), (0, q), (p - p * t, q * t)
        fx, fy, ft = f.subs(y, 0), f.subs(x, 0), expand(sub_(f, X))
        (l1, v1), (l2, v2), (l3, v3) = newton(integrate(fx, x), 0, p), newton(integrate(fy, y), 0, q), newton(integrate(ft, t), 0, 1, L)
        total, mids = v1 + v2 + v3, [(Q(p, 2), 0), (0, Q(q, 2)), (Q(p, 2), Q(q, 2))]
        fm = [sub(f, m) for m in mids]
        return Task(
            q=tx(r"Бірінші текті қисық сызықты интегралды есепте. $C$ - төбелері $O(0;0)$, $A<A>$, $B<B>$ болатын үшбұрыштың контуры."), tex=tx(r"\oint_C<plain(f)>\,ds"),
            steps=[
                Step("Контурды қабырғаларға бөлеміз", r"\oint_C=\int_{OA}+\int_{OB}+\int_{AB}", "Қабырғалардың теңдеулері әртүрлі, сондықтан бір параметрмен жаза алмаймыз. Бірінші текті интеграл бағытқа тәуелді емес: әр қабырғаны өзімізге ыңғайлы бағытпен өтеміз.",
                     ask=Ask(r"$\int_{OB}$ пен $\int_{BO}$ бірінші текті интегралдары қалай байланысты?", ["Екеуі тең", "Таңбалары қарама-қарсы", "Қосындысы нөл"], "$ds$ - ұзындық, ол жүру бағытына қарамайды. Таңба тек екінші текті интегралда ауысады.")),
                Step("$OA$ қабырғасы бойымен", [tx(r"y=0,\quad 0\le x\le <p>,\quad ds=dx"), tx(r"\int_{OA}=\int_0^{<p>}<plain(fx)>\,dx=<l1>")], "Кесінді $x$ осінде жатыр, ондағы ұзындық $x$-тің өзімен өлшенеді, сондықтан $ds=dx$. Функцияға $y=0$ қойылды."),
                Step("$OB$ қабырғасы бойымен", [tx(r"x=0,\quad 0\le y\le <q>,\quad ds=dy"), tx(r"\int_{OB}=\int_0^{<q>}<plain(fy)>\,dy=<l2>")], "Бұл кесінді $y$ осінде жатыр: енді $x=0$, ал ұзындықты $y$ өлшейді."),
                Step("$AB$ қабырғасы бойымен", [tx(r"\mathbf{r}(t)=<X>,\quad 0\le t\le 1"), tx(r"ds=\sqrt{<squares((p, q))>}\,dt=<L>\,dt"), tx(r"\int_{AB}=<L>\int_0^{1}<plain(ft)>\,dt=<l3>")],
                     tx(r"Көлбеу қабырғада $ds$ енді $dx$-ке де, $dy$-ке де тең емес: $\overrightarrow{AB}$ векторының ұзындығы $<L>$ көбейткіш болып шығады."),
                     ask=Ask(r"$AB$ бойында $ds$ неге тең?", [tx(r"ds=<L>\,dt"), r"ds=dt", tx(r"ds=<p + q>\,dt")], tx(r"$|\mathbf{r}'(t)|=\sqrt{<p ** 2>+<q ** 2>}=<L>$."))),
                Step("Үш бөлікті қосамыз", tx(r"\oint_C<plain(f)>\,ds=<eqs(plus(v1, v2, v3), total)>"), "Аддитивтік қасиет: контурдағы интеграл бөліктердегі интегралдардың қосындысына тең, таңбалар ауыспайды."),
                Check([tx(r"f(M_1)=<fm[0]>,\quad f(M_2)=<fm[1]>,\quad f(M_3)=<fm[2]>"), tx(r"<fm[0]:()>\cdot<p>+<fm[1]:()>\cdot<q>+<fm[2]:()>\cdot<L>=<total>")],
                      tx(r"Функция сызықты болғандықтан, кесіндідегі орташа мәні оның ортасындағы мәнге тең. $M_1$, $M_2$, $M_3$ - $OA$, $OB$, $AB$ қабырғаларының орталары, сол мәндерді ұзындықтарына көбейтіп қостық."), h="Тексереміз: қабырғалардың орталары"),
            ],
            keys=[Key("num", a=total, miss=[(v1 + v2 + v3 / L, tx(r"$AB$ қабырғасында $ds=dt$ емес: $\overrightarrow{AB}$ векторының ұзындығына көбейту керек.")), (v1 + v2, "$AB$ қабырғасындағы интеграл қосылмаған.")])],
            verify=[(v1, quad(fx, (x, 0, p))), (v2, quad(fy, (y, 0, q))), (v3, quad(ft * L, (t, 0, 1))), (total, v1 + v2 + v3)])
    R, f = r.pick([2, 3]), r.pick([x ** 2 + y, x ** 2 + y ** 2, x ** 2 + 2 * y])
    X, fx = (R * cos(t), R * sin(t)), f.subs(y, 0)
    ft = simplify(expand(R * sub_(f, X)))
    red, G = by_t(ft)
    (l1, v1), (l2, v2) = newton(integrate(fx, x), -R, R), newton(G, 0, pi)
    total = simplify(v1 + v2)
    Z, w1 = chords(f, X, 0, pi, 4)
    ds = [num2(dec(norm(c), 2)) for c in Z]
    fk = [num2(dec(c, 2)) for c in w1]
    appr = sum(p * q for p, q in zip(ds, fk))
    s1 = Q(2 * R, 6) * (2 * fx.subs(x, R) + 4 * fx.subs(x, 0))
    return Task(
        q=tx(r"Бірінші текті қисық сызықты интегралды есепте. $C$ - $x^2+y^2\le <R ** 2>$, $y\ge 0$ жарты дөңгелегінің толық шекарасы."), tex=tx(r"\oint_C<plain(f)>\,ds"),
        steps=[
            Step("Шекараны екі бөлікке бөлеміз", r"\oint_C=\int_{C_1}+\int_{C_2}", r"Толық шекара доғадан ғана тұрмайды: жарты дөңгелекті төменнен диаметр жауып тұр. $C_1$ - доға, $C_2$ - диаметр, олардың параметрленуі бөлек.",
                 ask=Ask("Бұл контур неше бөліктен тұрады?", ["Доға мен диаметр", "Тек доға", "Доға мен екі радиус"], "Жарты дөңгелектің шекарасында диаметр де бар, оны ұмытсақ, контур тұйықталмайды.")),
            Step("Доғаны параметрлейміз", [tx(r"C_1:\ \mathbf{r}(t)=<X>,\quad 0\le t\le\pi"), tx(r"ds=\sqrt{<R ** 2 * sin(t) ** 2>+<R ** 2 * cos(t) ** 2>}\,dt=<R>\,dt")],
                 "$t$ - центрлік бұрыш, жоғарғы жарты шеңберде ол $0$-ден $\\pi$-ге дейін өседі. Доға элементі радиус пен бұрыш өсімшесінің көбейтіндісіне тең."),
            Step("Доға бойындағы интегралды есептейміз", [tx(r"\int_{C_1}=\int_0^{\pi}<plain(ft)>\,dt"), tx(r"\int_{C_1}=<l2>")],
                 "Косинустың квадратының дәрежесін төмендетіп интегралдадық: $\\cos^2 t=(1+\\cos 2t)/2$." if red is not None else "Доғаның бойында $x^2+y^2$ тұрақты, сондықтан интеграл астында тек сан қалды."),
            Step("Диаметр бойындағы интегралды есептейміз", [tx(r"C_2:\ y=0,\quad -<R>\le x\le <R>,\quad ds=dx"), tx(r"\int_{C_2}=\int_{-<R>}^{<R>}<fx>\,dx=<l1>")], "Диаметр $x$ осінде жатыр, сондықтан $ds=dx$, ал функцияға $y=0$ қойылады. Бірінші текті интегралда бағыт маңызды емес, солдан оңға қарай жүрдік."),
            Step("Екі бөлікті қосамыз", tx(r"\oint_C<plain(f)>\,ds=<v2>+<v1>"), "Доға мен диаметр бірге тұйық контурды құрайды, интегралдың аддитивтігі бойынша мәндері қосылады."),
            Check([tx(r"\int_{C_2}=\frac{<2 * R>}{6}(<fx.subs(x, R)>+4\cdot0+<fx.subs(x, R)>)=<s1>"), tx(r"\int_{C_1}\approx\sum f(M_k)\,\Delta s_k\approx<dec(appr, 2)>,\quad <v2>\approx<dec(v2, 2)>")],
                  "Диаметрде квадраттық функция тұр, оған Симпсон формуласы дәл мән береді. Доғаны төрт тең хордаға бөліп, функцияның доға орталарындағы мәндерін хорда ұзындықтарына көбейтіп қостық.", h="Тексереміз: Симпсон мен төрт хорда"),
        ],
        keys=[Key("num", a=total, miss=[(v2, "Диаметр бойындағы интеграл қосылмаған: шекара тұйық болуы керек."), (v1, "Доға бойындағы интеграл қосылмаған.")])],
        verify=[(v1, quad(fx, (x, -R, R))), (v2, quad(sub_(f, X) * R, (t, 0, pi))), (abs(appr / v2 - 1) < 0.06, True), (s1, v1)])


@CH.type(
    id="birinshi", title="Бірінші текті қисық сызықты интеграл", level=2, weeks=[45],
    when=r"Интеграл астында векторлық өріс емес, скаляр функция мен доға элементі тұр: $\int_C f\,ds$. Сымның массасы, қисықтың ұзындығы да осындай есеп. Жүру бағыты айтылмайды, өйткені $ds$ - ұзындық, ол бағытқа тәуелді емес.",
    plan=[r"Қисықты $\mathbf{r}(t)$ түрінде параметрлеп, $t$ шектерін анықта.", r"$\mathbf{r}'(t)$ векторын тауып, $ds=|\mathbf{r}'(t)|\,dt$ доға элементін жаз.", "$f$ функциясына қисық нүктесінің координаталарын қой.",
          "Шыққан анықталған интегралды есепте, төменгі шек жоғарғысынан кіші болсын.", "Жауапты бірнеше хорда бойынша құрылған қосындымен салыстыр."],
    formulas=[r"\int_C f\,ds=\int_a^b f(\mathbf{r}(t))\,|\mathbf{r}'(t)|\,dt", r"|\mathbf{r}'(t)|=\sqrt{x'^2+y'^2+z'^2}", r"m=\int_C \mu\,ds"],
    methods=[r"$ds=|\mathbf{r}'(t)|\,dt$ арқылы анықталған интегралға көшу", r"$P\,dx+Q\,dy$ өрнегіне параметрлеуді қою", "Грин формуласымен қос интегралға көшу", "Потенциалдың екі ұштағы мәндерін азайту"],
    trap=Trap([r"\mathbf{r}(t)=(3\cos t;3\sin t),\quad 0\le t\le\pi", Bad(r"\int_C y\,ds=\int_0^{\pi}3\sin t\,dt"), r"\int_0^{\pi}3\sin t\,dt=6"], q=r"$C$ - $x^2+y^2=9$ шеңберінің жоғарғы жартысы, $\int_C y\,ds$ есептелді.", claim=(S(6), S(18)),
              why=r"$ds$ - бұрыштың емес, доғаның өсімшесі: $ds=|\mathbf{r}'(t)|\,dt=3\,dt$. Дұрысы $\int_0^{\pi}9\sin t\,dt=18$. Байқау оңай: $y$ орнына $1$ қойсақ, жарты шеңбердің ұзындығы $3\pi$ шығуы керек, ал мұндай жазумен тек $\pi$ шығады."))
def birinshi(r):
    order = ["seg2", "arc", "parab", "helix", "twist", "seg3", "polar", "log", "parts", "astroid", "arc", "seg3", "parab", "twist", "helix"]
    kind = r.cycle(order)
    if kind == "parts":
        return by_parts(r)
    c = on_curve(r, kind, nth(r, order))
    X, D, a, b, f, vv = c["X"], c["D"], c["a"], c["b"], c["f"], c["v"]
    ft = simplify(sub_(f, X)) if kind == "polar" else sub_(f, X)
    if kind == "polar" and f.has(sqrt(x ** 2 + y ** 2)):
        ft = f.coeff(sqrt(x ** 2 + y ** 2)) * (2 * X[0] / cos(t) / 2 if f.has(sqrt(x ** 2 + y ** 2)) else X[1] / sin(t))
    if kind in ("arc", "helix", "polar"):
        ft = trigsimp(ft) if kind == "polar" or f.has(x ** 2 + y ** 2) or f in (x ** 2 + y ** 2, x ** 2 + y ** 2 + z) else ft
    g = expand(ft * vv) if kind not in ("parab", "log") else simplify(ft * vv)
    r.need(g != 0)
    mass = r.v in (3, 6, 10, 15, 18, 21, 25, 30)
    pts = [float(sp.N(ft.subs(t, a + (b - a) * Q(2 * i + 1, 20)))) for i in range(10)]
    r.need(not mass or min(pts) > 0)
    under = plus(*[expand(d ** 2) for d in D])
    if kind == "log":
        under = r"1+\frac{1}{t^2}"
    vT = T(vv)
    speed = tx(r"|\mathbf{r}'(t)|=\sqrt{<under>}=<vT>") if kind != "parab" else tx(r"|\mathbf{r}'(t)|=\sqrt{<under>}")
    dsT = tx(r"ds=<by(vv)>")
    # қате нұсқалар: түбірді ұмыту, ұзындық орнына компоненттерді қосу, ds=dt
    total = sum(abs(d) for d in D) if kind in ("seg2", "seg3") else (vv if X[0].coeff(cos(t)) == diff(X[2], t) else S(0)) + X[0].coeff(cos(t)) + diff(X[2], t) if kind == "helix" else S(1) if kind == "arc" else vv / 2 if kind == "polar" else vv / sin(t) / cos(t) if kind == "astroid" else expand(sum(D))
    square = expand(vv ** 2)
    ask = Ask("Осы қисықта доға элементі $ds$ неге тең?", [dsT, tx(r"ds=<by(square)>"), tx(r"ds=<by(total)>")], r"$ds=|\mathbf{r}'(t)|\,dt$: компоненттердің квадраттарын қосып, түбір аламыз.")
    lim = tx(r"<a>\le t\le <b>")
    if c["given"]:
        first = [Step("Жылдамдық векторын табамыз", tx(r"\mathbf{r}'(t)=<D>"), "Қисық параметрлік түрде дайын берілген, параметрдің шектері де белгілі. Ұзындық өлшемі - $\\mathbf{r}'(t)$ векторының модулі, сондықтан алдымен әр координатаны $t$ бойынша дифференциалдаймыз."),
                 Step("Доға элементін табамыз", [speed, dsT], c["whyd"], ask=ask)]
    else:
        first = [Step("Қисықты параметрлейміз", [tx(r"\mathbf{r}(t)=<X>"), lim], c["whyp"]),
                 Step("Доға элементін табамыз", [tx(r"\mathbf{r}'(t)=<D>"), speed, dsT], c["whyd"], ask=ask)]
    s_f = "f" if not mass else r"\mu"
    env = dict(zip(XYZ, X))
    laid = put(f, env) if kind not in ("polar",) else None
    fline = [tx(r"<s_f>(\mathbf{r}(t))=<eqs(laid, expand(ft) if ft.is_polynomial(t) else ft)>")] if laid else [tx(r"<s_f>(\mathbf{r}(t))=<ft>")]
    whyf = "Интеграл тек қисықтың нүктелерін қамтиды, сондықтан $x$ пен $y$ енді еркін емес: олардың орнына $t$ арқылы өрнектері қойылады." if len(X) == 2 else "Үш координата да қисық бойында бір ғана $t$-ға тәуелді, сондықтан функция бір айнымалының функциясына айналады."
    if kind == "polar":
        side = c["a"] != 0
        whyf = tx(r"$x^2+y^2=r^2$, ал қисықта $r=<X[0] / cos(t)>$. Бұл аралықта косинус теріс емес, сондықтан $\sqrt{r^2}=r$ модульсіз алынады.") if side else tx(r"$x^2+y^2=r^2$, ал қисықта $r=<X[1] / sin(t)>$. $0$ мен $\pi$ арасында синус теріс емес, сондықтан $\sqrt{r^2}=r$ модульсіз алынады.")
    integral = tx(r"\int_C\mu\,ds=\int_{<a>}^{<b>}<by(g)>") if mass else tx(r"\int_C f\,ds=\int_{<a>}^{<b>}<by(g)>")
    extra = []
    if kind in ("parab", "log"):
        inside = expand(vv ** 2) if kind == "parab" else t ** 2 + 1
        w0, w1, dw = inside.subs(t, a), inside.subs(t, b), diff(inside, t)
        kk = simplify(g / sqrt(inside) / dw)
        value = simplify(kk * Q(2, 3) * (w1 ** Q(3, 2) - w0 ** Q(3, 2)))
        k3 = kk * Q(2, 3)
        ww = Symbol("w", positive=True)
        r.need(small(value, 200, 6) and w0 != w1)
        lead, up3, lo3 = T(k3) if k3 != 1 else "", w1 * sqrt(w1), w0 * sqrt(w0)
        calc = [Step("Түбірді алмастыру арқылы жоямыз", [tx(r"w=<inside>,\quad dw=<dw>\,dt"), tx(r"t=<a>\Rightarrow w=<w0>,\qquad t=<b>\Rightarrow w=<w1>")],
                     tx(r"Түбір алдындағы $t$ көбейткіші - түбір астындағы өрнек туындысының бөлігі, сондықтан дәл осы алмастыру интегралды қарапайым дәрежеге айналдырады. Шектері де $w$ тіліне көшеді."),
                     ask=Ask(tx(r"$w=<inside>$ алмастыруында интегралдың жаңа шектері қандай?"), [tx(r"\left[<w0>;<w1>\right]"), tx(r"\left[<a>;<b>\right]"), tx(r"\left[<w0>;<w1 ** 2>\right]")], tx("Шекке $w$ формуласын қолданамыз: $t=<b:/>$ болса, $w=<w1>$."))),
                Step("Интегралды есептейміз", [tx(r"\int_{<w0>}^{<w1>}<kk * sqrt(ww)>\,dw=<lead>\left[w\sqrt{w}\right]_{<w0>}^{<w1>}"), tx(r"<lead:()>\cdot(<up3>-<lo3>)=<value>") if lead else tx(r"<up3>-<lo3>=<value>")],
                     r"$\sqrt{w}=w^{1/2}$, оның алғашқы функциясы $\frac23w^{3/2}$, яғни $\frac23w\sqrt{w}$. Жаңа шектерге көшкендіктен, $t$-ға қайта оралудың қажеті жоқ.".replace(r"\frac23", "(2/3)"))]
    else:
        red, G = by_t(g)
        G = expand(G)
        line, value = newton(G, a, b)
        lines = ([tx(r"<g>=<red>")] if red is not None else []) + [line]
        poly = g.is_polynomial(t)
        whyc = "Тригонометриялық квадраттың дәрежесін төмендетіп алдық: $\\cos 2t$ пен $\\sin 2t$-ны бірден интегралдай аламыз." if red is not None else "Жақшаларды ашқаннан кейін тек дәрежелер қалды, әр мүше бөлек интегралданады." if poly and g.is_Add else \
            "Интеграл астында бір ғана дәреже қалды, сондықтан Ньютон-Лейбниц формуласын бірден қолданамыз." if poly else \
            "Бір функцияның дәрежесі екіншісіне, яғни өз туындысына көбейтілген: дифференциал белгісінің астына енгізсек, дәреженің интегралы шығады." if g.has(sin(t)) and g.has(cos(t)) and not g.has(t * sin(t)) else \
            "$t$ пен тригонометриялық функцияның көбейтіндісі бөліктеп интегралданады: $u=t$ деп алсақ, туындысы бірге айналып, көбейткіш жоғалады." if g.has(t * sin(t)) or g.has(t * cos(t)) else \
            "Кестелік интеграл қалды. Шектерді қойғанда косинус пен синустың арнайы бұрыштардағы мәндерін қолданамыз."
        calc = [Step("Интегралды есептейміз", lines, whyc)]
        r.need(not value.is_Rational or small(value, 300, 15))
    r.need(value != 0)
    if kind in ("seg2", "seg3"):
        M = [sub(f, tuple(cc.subs(t, s) for cc in X)) for s in (0, Q(1, 2), 1)]
        check = Check([tx(r"<s_f>(A)=<M[0]>,\quad <s_f>(M)=<M[1]>,\quad <s_f>(B)=<M[2]>"), tx(r"\frac{<vv>}{6}\left(<M[0]>+4\cdot<M[1]:()><M[2]:+>\right)=<value>")],
                      "Кесінді бойында функция - дәрежесі екіден аспайтын көпмүше, ал оған Симпсон формуласы дәл мән береді: екі ұшы мен $M$ ортасындағы мәндер жетеді. Кесіндінің ұзындығы бөлек көбейтіледі.", h="Тексереміз: Симпсон формуласы")
        extra = [(vv * (M[0] + 4 * M[1] + M[2]) / 6, value)]
    else:
        m, word = (6, "алты") if kind == "polar" else (4, "төрт")
        Z, w1 = chords(f, X, a, b, m)
        ds, fk = [num2(dec(norm(q), 2)) for q in Z], [num2(dec(q, 2)) for q in w1]
        appr = sum(p * q for p, q in zip(ds, fk))
        r.need(abs(float(appr) / float(sp.N(value)) - 1) < 0.07)
        r.need(all(abs(q) < 1000 for q in fk))
        s_, nd = r"\mu" if mass else "f", 1 if abs(value) > 20 else 2
        check = Check([tx(r"<s_>(M_k)\approx <seq(fk)>"), tx(r"\Delta s_k\approx <seq(ds)>"), tx(r"\sum <s_>(M_k)\,\Delta s_k\approx <dec(appr, nd)>,\quad \int\approx <dec(value, nd)>")],
                      tx(r"Интегралдың анықтамасына оралдық: қисықты <word> бөлікке бөліп, әр бөліктің ортасындағы мәнді хорданың ұзындығына көбейттік. $|\mathbf{r}'|$ мұнда қолданылмады, сондықтан бұл тәуелсіз бақылау."), h=tx("Тексереміз: <word> хорда бойынша қосынды"))
    fxy = "x;y" if len(X) == 2 else "x;y;z"
    name = c["name"]
    q = tx(r"Сым $C$ қисығы бойымен иілген, сызықтық тығыздығы $\mu(<fxy>)=<f:/>$. <name> Сымның массасын тап.") if mass else tx("Бірінші текті қисық сызықты интегралды есепте. <name>")
    miss = [(simplify(value / vv), r"Доға элементі ұмытылған: $ds=dt$ емес, $ds=|\mathbf{r}'(t)|\,dt$.")] if not vv.free_symbols else []
    steps = first + [Step("Функцияны қисық бойында жазамыз", fline, whyf),
                     Step("Анықталған интегралға көшеміз", integral, "Функция да, $ds$ те $t$ арқылы жазылды, сондықтан қисық сызықты интеграл кәдімгі анықталған интегралға айналды. $ds$ теріс болмайды, сол себепті төменгі шек әрқашан кіші сан.")] + calc + [check]
    return Task(q=q, tex="" if mass else tx(r"\int_C<plain(f)>\,ds"), steps=steps,
                keys=[Key("num", a=value, label="$m$" if mass else "", miss=miss)],
                verify=[(value, quad(sub_(f, X) * sqrt(sum(diff(q, t) ** 2 for q in X)), (t, a, b), m=24)), (sum(d ** 2 for d in D), vv ** 2, (float(sp.N(a)) + 0.01, float(sp.N(b)) - 0.01)), *extra])


# ---------------------------------------------------------------- 6
def path(r, kind, i):
    """Жұмыс есебінің жолы мен өрісі: (сипаты, r(t), t_A, t_B, өріс, параметрлеудің себебі)."""
    j, two = (lambda: r.nz(-3, 3)), [x * y, y, x + y, x - y, y ** 2, x * y + 1, 2 * y, x ** 2 + y]
    if kind == "graph":
        m, n = r.pick([(1, 2), (2, 2), (1, 3), (3, 2), (-1, 2)]) if not i else r.pick([(1, 3), (2, 3), (4, 2)])
        F = (r.pick(two), j() * r.pick([x, x ** 2, x * y]))
        name = {2: "параболасының", 3: "кубтық параболасының"}[n]
        return tx(r"$C$ - $y=<m * x ** n>$ <name> $O(0;0)$ нүктесінен $A(1;<m>)$ нүктесіне дейінгі бөлігі."), (t, m * t ** n), 0, 1, F, \
            r"$y$ айнымалысы $x$ арқылы берілген, сондықтан $x=t$ деп аламыз. Жол $x=0$ нүктесінен басталады, демек $t$ шектері де $0$-ден $1$-ге дейін."
    if kind == "side":
        m, e = r.pick([(1, 1), (1, 2), (2, 1), (3, 1)])
        F = (r.pick([y, x * y, x + y, y ** 2]), j() * r.pick([x, x * y, x - y]))
        return tx(r"$C$ - $x=<m * y ** 2>$ параболасының $O(0;0)$ нүктесінен $A(<m * e ** 2>;<e>)$ нүктесіне дейінгі бөлігі."), (m * t ** 2, t), 0, e, F, \
            "Мұнда $x$ айнымалысы $y$ арқылы берілген, сондықтан параметр ретінде $y$-ті аламыз. $y$-ті $x$ арқылы өрнектесек, түбірлермен жұмыс істеуге тура келер еді."
    if kind == "back":
        c = r.pick([1, 4])
        e = int(sqrt(c))
        F = (r.pick([y, x * y, x + y]), j() * r.pick([x, x ** 2]))
        return tx(r"$C$ - $y=<c - x ** 2>$ параболасының $A(<e>;0)$ нүктесінен $B(0;<c>)$ нүктесіне дейінгі бөлігі."), (t, c - t ** 2), e, 0, F, \
            tx(r"Параметр $x$-тің өзі, бірақ жол $x=<e>$ нүктесінен басталып, $x=0$ нүктесінде бітеді. Төменгі шек жолдың басына сәйкес болады, ол жоғарғысынан үлкен шықса да, орнын ауыстырмаймыз.")
    if kind == "seg":
        A, B = (r.int(-2, 3), r.int(-2, 3)), (r.int(-2, 4), r.int(-2, 4))
        r.need(A[0] != B[0] and A[1] != B[1] and abs(A[0] - B[0]) + abs(A[1] - B[1]) <= 6)
        F = (r.pick(two), j() * r.pick([x, x ** 2, x * y, x - y, x + 2]))
        return tx(r"$C$ - $A<A>$ нүктесінен $B<B>$ нүктесіне баратын түзу кесінді."), tuple(p + (q - p) * t for p, q in zip(A, B)), 0, 1, F, \
            tx(r"Түзу жолдың әр нүктесі $A+t\cdot\overrightarrow{AB}$ түрінде жазылады, мұнда $\overrightarrow{AB}=(<B[0] - A[0]>;<B[1] - A[1]>)$. $t=0$ бастапқы, $t=1$ соңғы нүктені береді.")
    if kind == "seg3":
        A = tuple(r.int(-1, 2) for _ in range(3)) if i else (0, 0, 0)
        w = tuple(r.nz(-3, 3) for _ in range(3))
        B = tuple(p + q for p, q in zip(A, w))
        F = (j() * r.pick([y, y * z, z, x + y]), j() * r.pick([x, z, x * z]), r.pick([x, y, x * y, y + z]))
        start = "$O(0;0;0)$" if not i else tx("$A<A>$")
        return tx(r"$C$ - <start> нүктесінен $B<B>$ нүктесіне баратын кеңістіктегі кесінді."), tuple(p + q * t for p, q in zip(A, w)), 0, 1, F, \
            tx(r"Кеңістікте де түзу жол бастапқы нүкте мен бағыттаушы вектор арқылы жазылады: бағыты $<w>$, ал $t$ $0$-ден $1$-ге дейін өседі.")
    if kind == "arc":
        R, a, b, words = r.pick([(1, 0, pi / 2), (2, 0, pi / 2), (2, 0, pi), (3, 0, pi)] if not i else [(2, pi / 2, 0), (1, pi, 0), (3, pi / 2, 0), (2, pi, 0)]) + ("сағат тіліне қарсы" if not i else "сағат тілімен",)
        F = r.pick([(-y, x), (x - y, x + y), (y, 2 * x), (x * y, y), (y, x * y), (2 * y, -x), (x ** 2, x * y), (y ** 2, x)])
        A, B = (R * cos(a), R * sin(a)), (R * cos(b), R * sin(b))
        return tx(r"$C$ - $x^2+y^2=<R ** 2>$ шеңберінің $A<A>$ нүктесінен $B<B>$ нүктесіне <words> жүретін доғасы ($y\ge 0$)."), (R * cos(t), R * sin(t)), a, b, F, \
            "Шеңбер бойымен сағат тіліне қарсы жүргенде $t$ бұрышы өседі. Бастапқы нүкте төменгі шекті, соңғы нүкте жоғарғы шекті береді." if not i else "Сағат тілімен жүргенде $t$ бұрышы кемиді, сондықтан төменгі шек жоғарғысынан үлкен. Шектерді «ретке келтіріп» ауыстырсақ, жұмыстың таңбасы теріс болып кетеді."
    if kind == "ell":
        p, q = r.pick([(2, 1), (3, 2), (1, 2), (3, 1), (2, 3), (4, 3)])
        F = r.pick([(y, 3 * x), (-2 * y, x), (x + 2 * y, y - x), (x - y, 2 * x), (y, y - x)])
        a, b, words = (0, 2 * pi, "сағат тіліне қарсы") if not i else (2 * pi, 0, "сағат тілімен")
        eqn = tx(r"$x=<p * cos(t)>$, $y=<q * sin(t)>$")
        return tx(r"$C$ - <eqn> эллипсі, ол <words> бір рет айналып өтіледі."), (p * cos(t), q * sin(t)), a, b, F, \
            tx(r"$x=<p>\cos t$, $y=<q>\sin t$ болғанда $t$ өссе, нүкте сағат тіліне қарсы қозғалады. Бағыт осындай, сондықтан шектер $0$-ден $2\pi$-ге дейін.") if not i else \
            r"$t$ өскенде нүкте сағат тіліне қарсы жүреді, ал бізге керісінше бағыт керек. Сондықтан $t$ $2\pi$-ден $0$-ге дейін кемиді."
    if kind == "cubic":
        X, e = r.pick([((t, t ** 2, t ** 3), 1), ((t ** 2, t, t ** 3), 1), ((t, 2 * t, t ** 2), 1)]) if not i else r.pick([((t ** 2, t ** 3, t), 1), ((2 * t, t ** 2, t), 1), ((t, t ** 2, 2 * t), 2)])
        F = (r.pick([y, z, y * z, x + y]), j() * r.pick([x, z, x * z]), r.pick([x, y, x * y, y + 1]))
        eqn = ", ".join(tx("$<n1>=<c>$") for n1, c in zip("xyz", X))
        return tx(r"$C$ - <eqn> қисығының $t=0$ нүктесінен $t=<e>$ нүктесіне дейінгі бөлігі."), X, 0, e, F, None
    if kind == "helix":
        p, q, b = r.pick([(1, 1, 2 * pi), (2, 1, pi), (1, 2, pi)]) if not i else r.pick([(1, 3, pi / 2), (2, 2, 2 * pi), (3, 1, pi)])
        F = r.pick([(-y, x, z), (y, -x, 2 * z), (y, x, z ** 2), (x, y, z), (-y, x, 3)]) if not i else r.pick([(y, z, x), (z, y, -x), (-y, x, 2 * z)])
        r.need(any(rot(F)))
        eqn = tx(r"$x=<p * cos(t)>$, $y=<p * sin(t)>$, $z=<q * t>$")
        return tx(r"$C$ - <eqn> бұранда сызығының $t=0$ нүктесінен $t=<b:/>$ нүктесіне дейінгі бөлігі."), (p * cos(t), p * sin(t), q * t), 0, b, F, None
    if kind == "sine":
        F, b = [((y, 2 * cos(x)), pi), ((y ** 2, x), pi)][i]
        return tx(r"$C$ - $y=\sin x$ қисығының $O(0;0)$ нүктесінен $A(\pi;0)$ нүктесіне дейінгі бөлігі."), (t, sin(t)), 0, b, F, \
            "$y$ айнымалысы $x$ арқылы берілген, сондықтан $x=t$. Қисықтың басы $x=0$, соңы $x=\\pi$: шектер осыдан шығады."
    m, a, b = [(1, 1, 2), (2, 1, 2)][i]
    F = r.pick([(y, x ** 2), (x * y, 2 * x), (2 * y, x * y)]) if not i else r.pick([(y, x ** 3), (y, 3 * x ** 2), (x ** 2 * y, x)])
    return tx(r"$C$ - $y=<S(m) / x:/>$ гиперболасының $A(<a>;<Q(m, a)>)$ нүктесінен $B(<b>;<Q(m, b):/>)$ нүктесіне дейінгі бөлігі."), (t, m / t), a, b, F, \
        tx(r"Гипербола $y$-ті $x$ арқылы береді, сондықтан $x=t$. Берілген бөлікте $x>0$, бөлім нөлге айналмайды, шектер - ұштарының абсциссалары.")


def broken(r):
    """Осьтерге параллель екі кесіндіден тұратын жол."""
    A, w, h, first = (r.int(-1, 2), r.int(-1, 2)), r.nz(-3, 4), r.nz(-3, 4), r.v < 16
    B, D = (A[0] + w, A[1] + h), (A[0] + w, A[1]) if first else (A[0], A[1] + h)
    F = (r.pick([x * y, x + y, y ** 2, 2 * x * y, x ** 2 + y, y]), r.nz(-3, 3) * r.pick([x, x ** 2, x * y, x - y]))
    r.need(any(rot(F + (0,))))
    P, q_ = F
    x0 = D[0] if first else A[0]                             # тік кесіндінің абсциссасы
    y0 = A[1] if first else B[1]                             # жатық кесіндінің ординатасы
    Px, Qy = expand(P.subs(y, y0)), expand(q_.subs(x, x0))
    r.need(Px != 0 and Qy != 0)
    l1, v1 = newton(integrate(Px, x), A[0], B[0])
    l2, v2 = newton(integrate(Qy, y), A[1], B[1])
    total = v1 + v2
    r.need(small(total, 60, 6) and total != 0 and v1 != 0 and v2 != 0)
    flat = ["AD", "жатық", tx(r"y=<y0>,\quad dy=0"), tx(r"\int_{<A[0]>}^{<B[0]>}<by(Px, 'dx')>=<l1>")]
    up = ["DB", "тік", tx(r"x=<x0>,\quad dx=0"), tx(r"\int_{<A[1]>}^{<B[1]>}<by(Qy, 'dy')>=<l2>")]
    if not first:
        flat[0], up[0] = "DB", "AD"
    (n1, _, e1, i1), (n2, _, e2, i2) = (flat, up) if first else (up, flat)
    vals = (v1, v2) if first else (v2, v1)
    whyflat = tx(r"Жатық кесіндіде $y$ өзгермейді, сондықтан $dy=0$ болып, $Q\,dy$ мүшесі жоғалады. $P$-ға $y=<y0>$ қойып, $x$ бойынша жүру бағытымен интегралдаймыз.")
    whyup = tx(r"Тік кесіндіде $x$ өзгермейді, сондықтан $dx=0$ болып, $P\,dx$ мүшесі жоғалады. $Q$-ға $x=<x0>$ қойып, $y$ бойынша жүру бағытымен интегралдаймыз.")
    S1 = [sub(P, (c, y0)) for c in (A[0], Q(A[0] + B[0], 2), B[0])]
    S2 = [sub(q_, (x0, c)) for c in (A[1], Q(A[1] + B[1], 2), B[1])]
    a1, a2 = (B[0] - A[0]) * (S1[0] + 4 * S1[1] + S1[2]) / 6, (B[1] - A[1]) * (S2[0] + 4 * S2[1] + S2[2]) / 6
    other = "Екеуін" if first else "Екеуін"
    return Task(
        q=tx(r"Екінші текті қисық сызықты интегралды есепте. $C$ - $A<A>$ нүктесінен $D<D>$ арқылы $B<B>$ нүктесіне баратын сынық сызық."), tex=tx(r"\int_C<pdx(F)>"),
        steps=[
            Step("Жолды екі кесіндіге бөлеміз", r"\int_C=\int_{AD}+\int_{DB}", r"Сынық сызықтың бұрышында бағыт бірден өзгереді, сондықтан бүкіл жолға бір параметр ыңғайсыз. Әр кесінді оське параллель болғандықтан, онда бір дифференциал нөлге айналады."),
            Step(tx("$<n1>$ кесіндісі бойымен"), [e1, tx(r"\int_{<n1>}P\,dx=") + i1 if first else tx(r"\int_{<n1>}Q\,dy=") + i1], whyflat if first else whyup,
                 ask=Ask(tx("$<n1>$ кесіндісінде қай дифференциал нөлге тең?"), ["$dy=0$", "$dx=0$", "Екеуі де нөл емес"] if first else ["$dx=0$", "$dy=0$", "Екеуі де нөл емес"], "Кесінді бойында өзгермейтін координатаның дифференциалы нөлге тең.")),
            Step(tx("$<n2>$ кесіндісі бойымен"), [e2, tx(r"\int_{<n2>}Q\,dy=") + i2 if first else tx(r"\int_{<n2>}P\,dx=") + i2], whyup if first else whyflat),
            Step("Екі бөлікті қосамыз", tx(r"\int_C<pdx(F)>=<eqs(plus(*vals), total)>"), "Жұмыс аддитивті шама: әр кесіндідегі жұмыс өз таңбасымен қосылады. Екі кесіндіде бағыт дұрыс алынса, таңбаны қосымша өзгертудің қажеті жоқ."),
            Check([tx(r"\frac{<B[0] - A[0]>}{6}\left(<S1[0]>+4\cdot<S1[1]:()><S1[2]:+>\right)=<a1>"), tx(r"\frac{<B[1] - A[1]>}{6}\left(<S2[0]>+4\cdot<S2[1]:()><S2[2]:+>\right)=<a2>"), tx("<plus(a1, a2)>=<total>")],
                  "Әр интегралды Симпсон формуласымен қайта есептедік: бірінші жолда $P$-ның жатық кесіндінің екі ұшы мен ортасындағы мәндері, екінші жолда $Q$-дың тік кесіндідегі мәндері тұр. Квадраттық функцияға бұл формула дәл.", h="Тексереміз: Симпсон формуласы"),
        ],
        keys=[Key("num", a=total, miss=[(-total, "Таңба керісінше: шектердің төменгісі жолдың басына сәйкес болуы керек."), (v1, "Тік кесіндідегі жұмыс қосылмаған."), (v2, "Жатық кесіндідегі жұмыс қосылмаған.")])],
        verify=[(v1, quad(Px, (x, A[0], B[0]))), (v2, quad(Qy, (y, A[1], B[1]))), (a1, v1), (a2, v2)])


@CH.type(
    id="zhumys", title="Екінші текті интеграл: өрістің жұмысы", level=2, weeks=[45],
    when=r"Интеграл астында $P\,dx+Q\,dy$ тұр не күштің жұмысы сұралған, жолдың басы мен бағыты көрсетілген. Бірінші текті интегралдан айырмасы: мұнда ұзындық емес, $dx$ пен $dy$ бар, жүру бағыты ауысса, жауаптың таңбасы да ауысады.",
    plan=["Жолды параметрлеп, $t$-ның бастапқы және соңғы нүктедегі мәндерін тап.", "$dx$, $dy$ (кеңістікте $dz$) дифференциалдарын $dt$ арқылы жаз.", "$P$, $Q$, $R$ функцияларына жол нүктесінің координаталарын қой.",
          r"$P\,dx+Q\,dy+R\,dz$ қосындысын бір $dt$-ға жина.", "Төменгі шегі жолдың басына, жоғарғысы соңына сәйкес интегралды есепте."],
    formulas=[r"W=\int_C\mathbf{F}\cdot d\mathbf{r}=\int_C P\,dx+Q\,dy+R\,dz", r"\int_C\mathbf{F}\cdot d\mathbf{r}=\int_{t_A}^{t_B}\mathbf{F}(\mathbf{r}(t))\cdot\mathbf{r}'(t)\,dt"],
    methods=[r"$\mathbf{F}(\mathbf{r}(t))\cdot\mathbf{r}'(t)$ өрнегін $t$ бойынша интегралдау", r"$f(\mathbf{r}(t))\,|\mathbf{r}'(t)|$ өрнегін интегралдау", "Потенциалдың екі нүктедегі мәндерін азайту", "Гаусс-Остроградский формуласын қолдану"],
    trap=Trap([r"y=x^2,\quad 0\le x\le 1", r"y\,dx+x^2\,dy,\quad y=x^2", Bad(r"\int_0^1(x^2+x^2)\,dx=\frac{2}{3}")], q=r"$\int_C y\,dx+x^2\,dy$ есептелді, $C$ - $y=x^2$ параболасының $O(0;0)$ нүктесінен $A(1;1)$ нүктесіне дейінгі бөлігі.", claim=(Q(2, 3), Q(5, 6)),
              why=r"$dy$ орнына жай ғана $dx$ жазылған, ал $y=x^2$ болғанда $dy=2x\,dx$. Дұрысы: $\int_0^1(x^2+x^2\cdot2x)\,dx=5/6$. Интеграл астына көшкенде әр дифференциал ауыстырылғанын тексер: екі түрлі $d$ бірдей болып қалса, туынды ұмытылған."))
def zhumys(r):
    order = ["graph", "seg", "arc", "side", "cubic", "broken", "ell", "helix", "back", "seg3", "sine", "arc", "graph", "hyp", "seg"]
    kind = r.cycle(order)
    if kind == "broken":
        return broken(r)
    count = nth(r, order)
    i = {"arc": count % 2, "graph": count // 2, "seg": 0}.get(kind, count)
    name, X, a, b, F, whyp = path(r, kind, i)
    three = len(X) == 3
    r.need(any(rot(tuple(F) + (0,) * (3 - len(F)))))        # потенциалды өріс болса, есеп келесі түрге жатады
    D = tuple(diff(c, t) for c in X)
    on = tuple(expand(sub_(c, X)) for c in F)
    g = expand(sum(p * q for p, q in zip(on, D)))
    short = trigsimp(g) if g.has(sin(t)) else g
    short = expand(short) if short.is_polynomial(t) or not short.has(sin(2 * t), cos(2 * t)) else g
    r.need(short != 0)
    try:
        red, G = by_t(short)
    except (ValueError, KeyError):
        r.need(False)
    G = expand(G)
    line, value = newton(G, a, b)
    r.need(value != 0 and (not value.is_Rational or small(value, 60, 15)))
    force = r.v % 3 == 0
    W = "W" if force else r"\int_C"
    env, names = dict(zip(XYZ, X)), ("P", "Q", "R")
    dT = r",\quad ".join(tx("d<n1>=<by(c)>") if c != 0 else tx("d<n1>=0") for n1, c in zip("xyz", D))
    laid = [tx("<n1>=<eqs(put(f, env), c)>") for n1, f, c in zip(names, F, on)]
    prod = [(p, q) for p, q in zip(on, D) if p != 0 and q != 0]
    raw_ = ""
    for p, q in prod:                                       # P x'+Q y' әлі ашылмаған түрі
        s = T(p) if q == 1 else (T(q) if p == 1 else _tex.factor_(p) + r"\cdot" + _tex.factor_(q))
        raw_ += s if not raw_ or s[0] == "-" else "+" + s
    lazy = expand(sum(on))                                   # туындысыз қосу: жиі қате
    minus = expand(on[0] * D[0] - on[1] * D[1] + (on[2] * D[2] if three else 0))
    shown = lambda e: trigsimp(e) if e.has(sin(t)) else e
    wrong = [c for c in (lazy, minus, expand(2 * short), -short) if simplify(c - short) != 0 and c != 0]
    pickd = []
    for c in wrong:
        if all(simplify(c - d) != 0 for d in pickd):
            pickd.append(c)
    ask = Ask(tx(r"$<pdx(F)>$ өрнегі $t$ арқылы қалай жазылады?"), [by(short), by(shown(pickd[0])), by(shown(pickd[1]))], "Әр компонентті өз дифференциалына көбейтеміз, ал дифференциалда $t$ бойынша туынды бар.")
    poly = short.is_polynomial(t)
    whyc = "Квадраттың дәрежесін төмендетіп алдық, әйтпесе алғашқы функцияны бірден жаза алмаймыз." if red is not None else "Көпмүшені мүшелеп интегралдадық. Шектерді қойғанда алдымен жолдың соңындағы, содан кейін басындағы мән алынады." if poly else \
        "Тұрақты сан интегралданды: өріс жолға әр нүктеде бірдей бұрышпен бағытталған, сондықтан жұмыс жүрілген бұрышқа пропорционал." if not short.free_symbols else \
        "Кестелік интегралдар. Алдымен жоғарғы, содан кейін төменгі шектің мәнін қоямыз: төменгі шек - жолдың басы."
    if not short.free_symbols:
        G, line = short * t, newton(short * t, a, b)[0]
    if kind == "seg" or kind == "seg3":
        w = tuple(c.subs(t, 1) - c.subs(t, 0) for c in map(sp.sympify, X))
        vals = [sub(dot(F, w), tuple(sp.sympify(c).subs(t, s) for c in X)) for s in (0, Q(1, 2), 1)]
        check = Check([tx(r"\mathbf{F}(A)\cdot\overrightarrow{AB}=<vals[0]>,\quad \mathbf{F}(M)\cdot\overrightarrow{AB}=<vals[1]>") if not (kind == "seg3" and not i) else tx(r"\mathbf{F}(O)\cdot\overrightarrow{OB}=<vals[0]>,\quad \mathbf{F}(M)\cdot\overrightarrow{OB}=<vals[1]>"),
                       tx(r"\mathbf{F}(B)\cdot\overrightarrow{AB}=<vals[2]>") if not (kind == "seg3" and not i) else tx(r"\mathbf{F}(B)\cdot\overrightarrow{OB}=<vals[2]>"),
                       tx(r"\frac{<vals[0]>+4\cdot<vals[1]:()><vals[2]:+>}{6}=<value>")],
                      "Түзу жолда өрістің орын ауыстыру векторына скаляр көбейтіндісін екі ұшта және $M$ ортасында есептедік. Функция квадраттық болғандықтан, Симпсон формуласы дәл мән береді.", h="Тексереміз: Симпсон формуласы")
        r.need(simplify((vals[0] + 4 * vals[1] + vals[2]) / 6 - value) == 0)
    else:
        m, word = (4, "төрт") if kind not in ("ell", "helix") else (6, "алты")
        Z, fs = chords(F, X, a, b, m)
        parts = [num2(dec(sum(p * q for p, q in zip(c, f)), 2)) for c, f in zip(Z, fs)]
        appr, scale = sum(parts), sum(abs(p) for p in parts)
        r.need(abs(float(appr) - float(sp.N(value))) < 0.09 * float(scale) and abs(float(appr) - float(sp.N(value))) < 0.12 * abs(float(sp.N(value))))
        show = "W" if force else "I"
        check = Check([tx(r"\mathbf{F}(M_k)\cdot\Delta\mathbf{r}_k\approx <seq(parts)>") if m == 4 else tx(r"\mathbf{F}(M_k)\cdot\Delta\mathbf{r}_k\approx <seq(parts[:3])>;"), *([tx(r"<seq(parts[3:])>")] if m == 6 else []),
                       tx(r"\sum\mathbf{F}(M_k)\cdot\Delta\mathbf{r}_k\approx <dec(appr, 2)>,\quad <show>\approx <dec(value, 2)>")],
                      tx(r"Жолды <word> бөлікке бөліп, әр хорданың векторын бөліктің ортасындағы өріс векторына скаляр көбейттік. Қосынды да, оның таңбасы да табылған мәнге жақын: бағыт дұрыс алынған."), h=tx("Тексереміз: <word> хорда бойынша жұмыс"))
    first = [] if whyp is None else [Step("Жолды параметрлейміз", [tx(r"\mathbf{r}(t)=<X>"), tx(r"t_A=<a>,\quad t_B=<b>")], whyp)]
    whyd = "Қисық параметрлік түрде дайын берілген, бағытын да $t$-ның өсуі көрсетеді. Бізге $dx$, $dy$, $dz$ керек: әр координатаның туындысын $dt$-ға көбейтеміз." if whyp is None else \
        "Екінші текті интегралда ұзындық емес, координаталардың өсімшелері жиналады. Сондықтан әрқайсысының өз туындысы керек, олардың таңбасы жолдың бағытын сақтайды."
    q = tx(r"$\mathbf{F}=<F>$ күші нүктені $C$ жолымен жылжытты. <name> Күштің жұмысын тап.") if force else tx(r"Екінші текті қисық сызықты интегралды есепте. <name>")
    sign_ = r"\oint_C" if kind == "ell" else r"\int_C"
    return Task(
        q=q, tex="" if force else tx(r"<sign_><pdx(F)>"),
        steps=first + [
            Step("Дифференциалдарды табамыз", dT, whyd),
            Step("Өрісті жол бойында жазамыз", laid, "Өрістің мәні тек жолдың бойында керек, сондықтан $P$ мен $Q$ ішіндегі координаталарды $t$ арқылы өрнектейміз." if not three else "Үш компоненттің де ішіндегі координаталар $t$ арқылы өрнектеледі: жолдан тыс нүктелердегі мәндер жұмысқа әсер етпейді."),
            Step("Бәрін бір дифференциалға жинаймыз", [tx(r"<raw_>=<short>")] if raw_ != T(short) else [tx(r"\mathbf{F}\cdot\mathbf{r}'(t)=<short>")],
                 r"$dt$ жақшаның сыртына шықты: $P\,dx+Q\,dy$ қосындысы $\mathbf{F}$ мен $\mathbf{r}'(t)$ векторларының скаляр көбейтіндісіне айналды." if not three else r"$P\,dx+Q\,dy+R\,dz$ - $\mathbf{F}$ мен $\mathbf{r}'(t)$ векторларының скаляр көбейтіндісі, ортақ $dt$ көбейткіші жақшаның сыртында қалды.", ask=ask),
            Step("Анықталған интегралды есептейміз", [tx(r"<W if force else sign_>=\int_{<a>}^{<b>}<by(short)>") if False else tx(r"\int_{<a>}^{<b>}<by(short)>")] + ([tx("<short>=<red>")] if red is not None else []) + [line], whyc),
            check,
        ],
        keys=[Key("num", a=value, label="$W$" if force else "", miss=[(-value, "Таңба керісінше: жолдың бағытын қара, төменгі шек жолдың басына сәйкес келеді.")])],
        verify=[(value, along(F, X, a, b)), (g, dot(on, D), (0.1, 1.4))])
