# © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама (LICENSE-PROPRIETARY.md, COPYRIGHT.md).
"""«Есеп талдау»: экранда көрінетін TeX жолын оқып, теңдіктерін есептеп тексеру.

problems(line) - жолдағы қате теңдіктер тізімі: 2\\cdot3=5, \\int x\\,dx=x^2+C, \\sqrt2\\approx1{,}5, \\det(…)=… .
Оқылмаған бөлік (f(x), \\vec a, баяу жинақталатын шек …) өткізіліп жіберіледі, сондықтан ескерту шықса, ол - шын қате.
Айнымалысы бар екі бөлікті теңдік (2x+3=5) теңдеу де бола алады, ол қате саналмайды; үш бөлікті тізбек пен интеграл тепе-теңдік деп тексеріледі.
"""
import cmath
import math
import re


class Skip(Exception):
    """Бұл бөлік оқылмайды (қолдау жоқ белгі)."""


class Raw(str):
    """Автоматты тексеруге берілмейтін жол: Raw(r"0=1") - әдейі жазылған қайшылық сияқты."""


TOK = re.compile(r"\\[a-zA-Z]+|\\.|\d+(?:\{,\}\d+)?|[a-zA-Z]|\S")
DROP = {r"\left", r"\displaystyle", r"\textstyle", r"\,", r"\;", r"\!", r"\ ", r"\:", r"\limits", r"\bigl", r"\bigr", r"\Bigl", r"\Bigr", r"\biggl", r"\biggr", r"\nolimits"}
BARS = {r"\big", r"\Big", r"\bigg", r"\Bigg"}
FN = {r"\sin": cmath.sin, r"\cos": cmath.cos, r"\tan": cmath.tan, r"\cot": lambda z: 1 / cmath.tan(z), r"\sec": lambda z: 1 / cmath.cos(z), r"\csc": lambda z: 1 / cmath.sin(z),
      r"\arcsin": cmath.asin, r"\arccos": cmath.acos, r"\arctan": cmath.atan, r"\sinh": cmath.sinh, r"\cosh": cmath.cosh, r"\tanh": cmath.tanh, r"\ln": cmath.log, r"\exp": cmath.exp,
      r"\lg": cmath.log10, "Re": lambda z: complex(z.real), "Im": lambda z: complex(z.imag), r"\arg": lambda z: complex(cmath.phase(z)), "arcctg": lambda z: math.pi / 2 - cmath.atan(z),
      "arccot": lambda z: math.pi / 2 - cmath.atan(z), "arsinh": cmath.asinh, "arcosh": cmath.acosh, "artanh": cmath.atanh, "sgn": lambda z: complex((z.real > 0) - (z.real < 0)),
      "coth": lambda z: 1 / cmath.tanh(z), r"\coth": lambda z: 1 / cmath.tanh(z), "erf": lambda z: complex(math.erf(z.real))}
GREEK = {r"\alpha", r"\beta", r"\gamma", r"\delta", r"\varepsilon", r"\zeta", r"\eta", r"\theta", r"\kappa", r"\lambda", r"\mu", r"\nu", r"\xi", r"\rho", r"\sigma", r"\tau", r"\varphi", r"\chi",
         r"\psi", r"\omega", r"\Delta", r"\Omega", r"\Phi", r"\Psi", r"\Gamma", r"\Lambda", r"\Theta"}
MULT = set("xtabcnkmie") | {"r"}      # осы әріптен кейінгі жақша - көбейту; басқасы (f, y, P …) - функция мәні, оқылмайды
RELS = {"=": "=", r"\approx": "~", "<": "<", ">": ">", r"\lt": "<", r"\gt": ">", r"\le": "<=", r"\ge": ">=", r"\ne": "!=", r"\equiv": "=="}
SPLIT = {r"\quad", r"\qquad", r"\Rightarrow", r"\iff", r"\Leftrightarrow", r"\Longrightarrow", ",", ";", r"\text"}


class Mat(list):
    """Матрица (жолдар тізімі) не вектор-баған."""

    def map(self, f):
        return Mat([[f(a) for a in row] for row in self])


def _add(a, b, s=1):
    if isinstance(a, Mat) or isinstance(b, Mat):
        if not (isinstance(a, Mat) and isinstance(b, Mat)) or len(a) != len(b) or len(a[0]) != len(b[0]):
            raise Skip("матрица өлшемі")
        return Mat([[p + s * q for p, q in zip(r1, r2)] for r1, r2 in zip(a, b)])
    return a + s * b


def _mul(a, b):
    am, bm = isinstance(a, Mat), isinstance(b, Mat)
    if am and bm:
        if len(a[0]) != len(b):
            if len(a) == 1 and len(b) == 1 and len(a[0]) == len(b[0]):    # (1;2;3)\cdot(4;5;6) - скаляр көбейтінді
                return sum(p * q for p, q in zip(a[0], b[0]))
            raise Skip("матрица өлшемі")
        return Mat([[sum(a[i][k] * b[k][j] for k in range(len(b))) for j in range(len(b[0]))] for i in range(len(a))])
    if am or bm:
        m, c = (a, b) if am else (b, a)
        return m.map(lambda p: p * c)
    return a * b


def _cross(a, b):
    if isinstance(a, Mat) and isinstance(b, Mat) and len(a) == len(b) == 1 and len(a[0]) == len(b[0]) == 3:
        (x, y, z), (p, q, r) = a[0], b[0]
        return Mat([[y * r - z * q, z * p - x * r, x * q - y * p]])
    return _mul(a, b)


def _det(m):
    m, d = [list(r) for r in m], 1 + 0j
    if any(len(r) != len(m) for r in m):
        raise Skip("анықтауыш квадрат емес")
    for c in range(len(m)):
        p = max(range(c, len(m)), key=lambda r: abs(m[r][c]))
        if abs(m[p][c]) < 1e-14:
            return 0j
        if p != c:
            m[p], m[c], d = m[c], m[p], -d
        d *= m[c][c]
        for r in range(c + 1, len(m)):
            q = m[r][c] / m[c][c]
            m[r] = [x - q * y for x, y in zip(m[r], m[c])]
    return d


def _inv(m):
    k = len(m)
    d = _det(m)
    if abs(d) < 1e-14 or len(m[0]) != k:
        raise Skip("кері матрица жоқ")
    if k == 1:
        return Mat([[1 / m[0][0]]])
    cof = lambda i, j: (-1) ** (i + j) * _det([[m[r][c] for c in range(k) if c != j] for r in range(k) if r != i])
    return Mat([[cof(j, i) / d for j in range(k)] for i in range(k)])


def _pow(b, p):
    if isinstance(b, Mat):
        if not isinstance(p, complex) or abs(p - round(p.real)) > 1e-12:
            raise Skip("матрица дәрежесі")
        n = round(p.real)
        b, n = (_inv(b), -n) if n < 0 else (b, n)
        r = Mat([[complex(i == j) for j in range(len(b))] for i in range(len(b))])
        for _ in range(n):
            r = _mul(r, b)
        return r
    if abs(p - round(p.real)) < 1e-12 and abs(p) < 1000:
        return b ** int(round(p.real))
    if b == 0:
        return 0j if p.real > 0 else 1 / 0j
    return b ** p


# ---------------------------------------------------------------- квадратура: tanh-sinh (шеттегі ерекшелік пен шексіз шек те болады)
def quad(f, a, b):
    if a == b:
        return 0j
    if a.real > b.real:
        return -quad(f, b, a)
    inf_a, inf_b = a.real == -math.inf, b.real == math.inf
    if inf_a or inf_b:
        if inf_a and inf_b:
            return quad(f, a, 0j) + quad(f, 0j, b)
        c = b if inf_a else a                                # x = c ± (1-t)/t
        s = -1 if inf_a else 1
        g = lambda q: f(c + s * (1 - q) / q) / (q * q)
        return quad(g, 0j, 1 + 0j)
    m, h2 = (a + b) / 2, (b - a) / 2
    old, h = None, 0.5
    for _ in range(5):
        s, k = 0j, -int(3.4 / h)
        while k * h <= 3.4:
            u = math.pi / 2 * math.sinh(k * h)
            p, w = math.tanh(u), math.pi / 2 * math.cosh(k * h) / math.cosh(u) ** 2
            x = m + h2 * p
            if x != a and x != b:
                try:
                    v = f(x)
                    if v == v and abs(v) < 1e300:
                        s += w * v
                except (ZeroDivisionError, OverflowError, ValueError):
                    pass
            k += 1
        s *= h * h2
        if old is not None and abs(s - old) <= 1e-10 * max(1, abs(s)):
            return s
        old, h = s, h / 2
    raise Skip("интеграл сандық түрде жинақталмады")


GL = [(0.1834346424956498, 0.362683783378362), (0.525532409916329, 0.3137066458778873), (0.7966664774136267, 0.2223810344533745), (0.9602898564975363, 0.1012285362903763)]


def _gauss(f, a, b):
    m, h = (a + b) / 2, (b - a) / 2
    return h * sum(w * (f(m + h * p) + f(m - h * p)) for p, w in GL)


# ---------------------------------------------------------------- шек: Ричардсон экстраполяциясы
def lim(f, a, side, whole):
    """f(q)-дың q -> a кездегі мәні. side: 1 оң, -1 сол жақ, 0 екі жақ; whole - бүтін айнымалы (n). Екі баға сәйкес келмесе, шек оқылмаған болып саналады."""
    far = abs(a) == math.inf

    def run(s):
        vs = []
        for j in range(7):
            h = 2.0 ** -(j + (5 if far else 4))
            q = complex(s * (round(1 / h) if whole else 1 / h) if far else a + s * h)
            try:
                w = f(q)
            except (ZeroDivisionError, OverflowError, ValueError):
                if len(vs) >= 4:
                    break
                raise Skip("шекке жақын нүктеде мән жоқ") from None
            if isinstance(w, Mat) or w != w:
                raise Skip("шек сан емес")
            vs.append(w)
        if len(vs) < 4:
            raise Skip("шекке жақын нүкте аз")
        grow = [abs(q) / abs(p) if p else 0 for p, q in zip(vs, vs[1:])]
        if min(grow) >= 1.4 and grow[-1] >= grow[-2] ** 0.8 and abs(vs[-1]) > 30:   # шексіз өседі: қадам сайынғы өсімі бәсеңдемейді (e^{120}-ға ұмтылатын тізбектен айырмасы осы)
            if abs(vs[-1].imag) > 1e-9 * abs(vs[-1]):
                raise Skip("комплекс шексіздік")
            return complex(math.copysign(math.inf, vs[-1].real))

        def rich(row):
            p = 1
            while len(row) > 1:
                row = [(2 ** p * q - w) / (2 ** p - 1) for w, q in zip(row, row[1:])]
                p += 1
            return row[0]
        u, w = rich(vs[:-1]), rich(vs[1:])
        if abs(u - w) > 1e-5 * max(1, abs(w)):
            raise Skip("шек сандық түрде жинақталмады")
        return w
    if far:
        return run(1 if a.real > 0 else -1)
    if side:
        return run(side)
    got = []
    for s in (1, -1):
        try:
            got.append(run(s))
        except Skip as e:
            got.append(e)
    fine = [w for w in got if not isinstance(w, Skip)]
    if len(fine) == 2 and (abs(fine[0] - fine[1]) <= 1e-4 * max(1, abs(fine[0])) or fine[0] == fine[1]):
        return fine[0]
    real = [w for w in fine if abs(w.imag) < 1e-9]           # түбір, логарифм: бір жағында ғана нақты
    if len(real) == 1 and len(fine) == 2:
        return real[0]
    raise got[0] if isinstance(got[0], Skip) else Skip("бір жақты шектері әртүрлі")


# ---------------------------------------------------------------- оқу: TeX -> функция(env)
class P:
    def __init__(self, toks):
        self.t, self.i, self.free, self.anti, self.dvar, self.prime, self.bars = toks, 0, set(), set(), None, False, 0
        self.loose = self.quad = False                       # шек бар (дәлдігі төмен), анықталған интеграл бар

    def peek(self, k=0):
        return self.t[self.i + k] if self.i + k < len(self.t) else None

    def next(self):
        t = self.peek()
        if t is None:
            raise Skip("жол аяқталып қалды")
        self.i += 1
        return t

    def eat(self, s):
        if self.next() != s:
            raise Skip(f"{s} күтілген")

    def group(self):
        """{…} не бір таңба."""
        if self.peek() == "{":
            return self.atom()
        if self.peek() == "-":
            raise Skip("жалғыз минус")
        t = self.next()
        if t.isdigit() and len(t) > 1:                       # x^12 = x^1 2: TeX бір ғана цифрды алады
            self.i -= 1
            self.t = self.t[:self.i] + [t[0], t[1:]] + self.t[self.i + 1:]
            self.i += 1
            return lambda e, v=complex(int(t[0])): v
        self.i -= 1
        return self.atom()

    def raw(self):
        """{…} ішінің мәтіні (индекс)."""
        if self.peek() != "{":
            return self.next()
        self.i += 1
        d, out = 1, []
        while d:
            t = self.next()
            d += (t == "{") - (t == "}")
            out.append(t)
        return "".join(out[:-1])

    def sum(self):
        neg = False
        while self.peek() in ("-", "+"):
            neg ^= self.next() == "-"
        f = self.term()
        if neg:
            f = lambda e, g=f: _mul(-1, g(e))
        while self.peek() in ("+", "-"):
            s = 1 if self.next() == "+" else -1
            g = self.term()
            f = lambda e, a=f, b=g, s=s: _add(a(e), b(e), s)
        return f

    def inside(self, shut):
        """Жақша іші: сыртқы |…| белгісі мұнда жабылмайды."""
        old, self.bars = self.bars, 0
        f = self.sum()
        self.bars = old
        if shut:
            self.eat(shut)
        return f

    STOP = {None, "+", "-", "}", ")", "]", "&", r"\\", r"\end", r"\}", r"\rangle", ";", ","}

    def stop(self, t):
        return t in self.STOP or t in BARS or (t == "|" and self.bars > 0)

    def term(self):
        f, first = None, True
        mixed = None
        while True:
            t = self.peek()
            if self.stop(t):
                break
            if t in (r"\cdot", r"\times", ":", "/"):
                if f is None:
                    raise Skip("амал алдында сан жоқ")
                self.i += 1
                if self.peek() == "-":
                    raise Skip("таңба")
                g = self.factor()
                f = (lambda e, a=f, b=g: _mul(a(e), b(e))) if t == r"\cdot" else (lambda e, a=f, b=g: _cross(a(e), b(e))) if t == r"\times" else (lambda e, a=f, b=g: _mul(a(e), 1 / b(e)))
                mixed = None
                continue
            if t == "d" and self.dvar == "" and re.fullmatch(r"[a-zA-Z]|\\[a-z]+", self.peek(1) or ""):
                self.i += 1
                self.dvar = self.name()
                if f is None:                                # \int_0^1 dx \int …: интеграл астындағы функция dx-тен кейін
                    f = (lambda e: 1 + 0j) if self.stop(self.peek()) else self.term()
                break
            start = self.i
            if t[0].isdigit() and start and self.t[start - 1][0].isdigit() and f is not None:
                raise Skip("екі сан қатар тұр")
            g = self.factor()
            if mixed and t in (r"\frac", r"\dfrac", r"\tfrac") and all(q.isdigit() or q in "{}" for q in self.t[start + 1:self.i]):   # 2\frac13 - аралас сан
                f = lambda e, a=f, b=g: a(e) + b(e)
            else:
                f = g if f is None else (lambda e, a=f, b=g: _mul(a(e), b(e)))
            mixed = first and t.isdigit() and self.i == start + 1
            first = False
        if f is None:
            raise Skip("бос өрнек")
        if self.peek() in BARS and self.peek(1) == "|":      # F(x)\Big|_a^b
            self.i += 2
            f = self.bar(f)
        return f

    def bar(self, f):
        if len(self.free - {"@"}) != 1:
            raise Skip("айнымалы біреу емес")
        v = next(iter(self.free - {"@"}))
        lo = hi = None
        while self.peek() in ("_", "^"):
            if self.next() == "_":
                self.assign(v)
                lo = self.group_eq(v)
            else:
                hi = self.group_eq(v)
        self.free.discard(v)
        if lo is None:
            raise Skip("шек жоқ")
        ev = lambda e, g: f({**e, v: g(e)})
        return (lambda e: ev(e, lo)) if hi is None else (lambda e: _add(ev(e, hi), ev(e, lo), -1))

    def assign(self, v):
        """|_{x=0} жазуында «x=» бөлігі алынып тасталады."""
        if self.peek() == "{" and self.peek(1) == v and self.peek(2) == "=":
            del self.t[self.i + 1:self.i + 3]

    def group_eq(self, v):
        keep = set(self.free)
        f = self.limit()
        if v in self.free - keep:
            raise Skip("шекте сол айнымалы бар")
        return f

    def limit(self):
        """Интеграл шегі: сан, өрнек не ±\\infty."""
        s = self.i
        body = [self.peek()] if self.peek() != "{" else self.t[s + 1:self.close(s)]
        if [b for b in body if b != "+"] in ([r"\infty"], ["-", r"\infty"]):
            self.i = s + 1 if self.peek() != "{" else self.close(s) + 1
            v = complex(-math.inf if "-" in body else math.inf)
            return lambda e: v
        return self.group()

    def close(self, i):
        d = 0
        for j in range(i, len(self.t)):
            d += (self.t[j] == "{") - (self.t[j] == "}")
            if d == 0:
                return j
        raise Skip("жақша")

    def name(self):
        """Айнымалының аты: әріп + индекс + штрихтар."""
        n = self.next()
        while self.peek() == "_":
            self.i += 1
            n += "_" + self.raw()
        while self.peek() == "'":
            self.i += 1
            n += "'"
        return n

    def factor(self):
        f = self.atom()
        while True:
            t = self.peek()
            if t == "^":
                self.i += 1
                if self.peek() == r"\circ" or (self.peek() == "{" and self.peek(1) == r"\circ" and self.peek(2) == "}"):
                    self.i += 1 if self.peek() == r"\circ" else 3
                    f = lambda e, a=f: a(e) * math.pi / 180
                elif self.peek() in ("T", r"\top"):
                    self.i += 1
                    f = lambda e, a=f: self.transpose(a(e))
                else:
                    g = self.group()
                    f = lambda e, a=f, b=g: _pow(a(e), b(e))
            elif t == "!":
                self.i += 1
                f = lambda e, a=f: self.fact(a(e))
            elif t == r"\%":
                self.i += 1
                f = lambda e, a=f: a(e) / 100
            elif t == "'":                                   # (x^2)' - туынды
                self.i += 1
                if len(self.free - {"@"}) != 1:
                    raise Skip("туынды айнымалысы белгісіз")
                v, g, self.prime = next(iter(self.free - {"@"})), f, True
                f = lambda e, g=g, v=v: deriv(g, e, v)
            else:
                return f

    @staticmethod
    def transpose(m):
        if not isinstance(m, Mat):
            raise Skip("T дәрежесі")
        return Mat([list(r) for r in zip(*m)])

    @staticmethod
    def fact(a):
        if abs(a - round(a.real)) > 1e-9 or not 0 <= a.real <= 170:
            raise Skip("факториал")
        return complex(math.factorial(round(a.real)))

    def func(self, fn, head):
        """\\sin^2 2x, \\ln|x|, \\cos\\frac{\\pi}{3}, \\log_2 8."""
        p = None
        if self.peek() == "^":
            self.i += 1
            if self.peek() == "{" and self.peek(1) == "-":
                raise Skip("кері функция жазуы")
            p = self.group()
        if self.peek() in ("(", "|", r"\{", "[", "{"):
            a = self.atom()
        else:                                                # жақшасыз аргумент: келесі функцияға, + не \cdot белгісіне дейін
            a, k = None, 0
            while True:
                t = self.peek()
                if self.stop(t) or t in (r"\cdot", r"\times", ":", "/", "(", "[") or t in FN or t in (r"\operatorname", r"\int", r"\log", r"\sum") or (k and t in ("e", "i")) or (t == "d" and self.dvar == ""):
                    break
                g = self.factor()
                a, k = (g if a is None else lambda e, p=a, q=g: _mul(p(e), q(e))), k + 1
            if a is None:
                raise Skip(f"{head} аргументі жоқ")
        f = lambda e: fn(self.scalar(a(e)))
        return f if p is None else (lambda e: _pow(f(e), p(e)))

    @staticmethod
    def scalar(v):
        if isinstance(v, Mat):
            raise Skip("матрицадан функция")
        return v

    def paren(self, shut):
        """Жақша: өрнек не координаталар (1;2;3)."""
        f = self.inside(None)
        items = [f]
        while self.peek() == ";":
            self.i += 1
            items.append(self.inside(None))
        self.eat(shut)
        return f if len(items) == 1 else (lambda e: Mat([[g(e) for g in items]]))

    def atom(self):
        t = self.next()
        if t[0].isdigit():
            v = complex(float(t.replace("{,}", ".")))
            return lambda e: v
        if t in ("(", "["):
            return self.paren(")" if t == "(" else "]")
        if t == "{":
            return self.inside("}")
        if t == "|":
            self.bars += 1
            f = self.sum()
            self.eat("|")
            self.bars -= 1
            return lambda e: self.norm(f(e))
        if t in (r"\frac", r"\dfrac", r"\tfrac"):
            a, b = self.group(), self.group()
            return lambda e: _mul(a(e), 1 / self.scalar(b(e)))
        if t == r"\sqrt":
            n = None
            if self.peek() == "[":
                self.i += 1
                n = self.inside("]")
            g = self.group()

            def root(e):
                b, q = self.scalar(g(e)), 2 if n is None else round(n(e).real)
                if q % 2 and abs(b.imag) < 1e-14:            # тақ дәрежелі түбір нақты теріс санда нақты
                    return complex(math.copysign(abs(b.real) ** (1 / q), b.real))
                return b ** (1 / q) if b else 0j
            return root
        if t in FN:
            return self.func(FN[t], t)
        if t == r"\log":
            b = None
            if self.peek() == "_":
                self.i += 1
                b = self.group()
            f = self.func(cmath.log, t)
            return f if b is None else (lambda e: f(e) / cmath.log(b(e)))
        if t == r"\operatorname":
            n = self.raw()
            if n in FN:
                return self.func(FN[n], n)
            if n in ("tr", "rank"):
                raise Skip(n)
            raise Skip(rf"\operatorname{{{n}}}")
        if t in (r"\overline", r"\bar"):
            f = self.group()
            return lambda e: f(e).map(lambda c: c.conjugate()) if isinstance(f(e), Mat) else f(e).conjugate()
        if t == r"\det":
            f = self.atom()
            return lambda e: _det(f(e))
        if t == r"\begin":
            return self.matrix()
        if t == r"\int":
            return self.integral()
        if t == r"\sum":
            return self.series()
        if t == r"\lim":
            return self.limes()
        if t == r"\binom":
            a, b = self.group(), self.group()
            return lambda e: complex(math.comb(round(a(e).real), round(b(e).real)))
        if t == r"\pi":
            return lambda e: math.pi + 0j
        if t == "e" and self.peek() != "_":
            return lambda e: math.e + 0j
        if t == "C" and self.peek() == "_" and self.peek(1):  # C_n^k
            j = self.i
            self.i += 1
            a = self.raw()
            if a.isdigit() and self.peek() == "^":
                self.i += 1
                b = self.raw()
                if b.isdigit() and int(b) <= int(a) and int(a) > 1:
                    return lambda e: complex(math.comb(int(a), int(b)))
            self.i = j
        if re.fullmatch(r"[a-zA-Z]", t) or t in GREEK:
            self.i -= 1
            n = self.name()
            if self.peek() == "(" and n not in MULT and t not in GREEK:
                raise Skip(f"{n}(…) - функция мәні")
            if n == "i":
                return lambda e: e.get("i", 1j)
            if n == "d" or n.endswith("'") and n[0] in "fghFG":
                raise Skip(n)
            self.free.add(n)

            def var(e):
                if n not in e:
                    raise Skip(f"{n} белгісіз")
                return e[n]
            return var
        raise Skip(f"{t} белгісі")

    @staticmethod
    def norm(v):
        if isinstance(v, Mat):
            if len(v) == 1 or len(v[0]) == 1:
                return complex(math.sqrt(sum(abs(c) ** 2 for r in v for c in r)))
            return _det(v)
        return complex(abs(v))

    def matrix(self):
        env = self.raw()
        if env not in ("pmatrix", "bmatrix", "vmatrix", "matrix"):
            raise Skip(env)
        rows = [[]]
        while True:
            rows[-1].append(self.sum())
            t = self.next()
            if t == r"\\":
                if self.peek() == r"\end":
                    self.i += 1
                    break
                rows.append([])
            elif t == r"\end":
                break
            elif t != "&":
                raise Skip("матрица")
        self.raw()
        if len({len(r) for r in rows}) != 1:
            raise Skip("матрица жолдары")
        f = lambda e: Mat([[self.scalar(c(e)) for c in r] for r in rows])
        return (lambda e: _det(f(e))) if env == "vmatrix" else f

    def integral(self):
        lo = hi = None
        while self.peek() in ("_", "^"):
            if self.next() == "_":
                lo = self.limit()
            else:
                hi = self.limit()
        keep, old, self.dvar = set(self.free), self.dvar, ""
        if self.peek() in ("+", "-"):
            raise Skip("интеграл астында таңба")
        f = self.term()
        while self.dvar == "" and self.peek() in ("+", "-"):  # \int x+1\,dx
            s = 1 if self.next() == "+" else -1
            g = self.term()
            f = lambda e, a=f, b=g, s=s: _add(a(e), b(e), s)
        v = self.dvar
        if not v:
            raise Skip("dx жоқ")
        self.dvar = old
        g = lambda q, e: self.scalar(f({**e, v: q}))
        if (lo is None) != (hi is None):
            raise Skip("бір ғана шек")
        if lo is None:                                       # анықталмаған: @ нүктесінен бастап интеграл, туындысы ғана салыстырылады
            self.anti.add(v)
            self.free.add(v)
            return lambda e: _gauss(lambda q: g(q, e), e["@"], e[v])
        self.free = (self.free - {v}) | (keep & {v})
        self.quad = True
        return lambda e: quad(lambda q: g(q, e), lo(e), hi(e))

    def limes(self):
        """\\lim_{x\\to 0^+} …: белгіден кейінгі бүкіл қосылғыш шектің астында."""
        self.eat("_")
        self.eat("{")
        v = self.name()
        self.eat(r"\to")
        end = next((j for j in range(self.i, len(self.t)) if self.t[j] == "}" and sum((q == "{") - (q == "}") for q in self.t[self.i:j]) == 0), None)
        if end is None:
            raise Skip("шек белгісі")
        to, side = self.t[self.i:end], 0
        for tail, s in ((["^", "+"], 1), (["^", "-"], -1), (["^", "{", "+", "}"], 1), (["^", "{", "-", "}"], -1), (["+", "0"], 1), (["-", "0"], -1)):
            if len(to) > len(tail) and to[-len(tail):] == tail:
                to, side = to[:-len(tail)], s
                break
        if [q for q in to if q != "+"] in ([r"\infty"], ["-", r"\infty"]):
            w = complex(-math.inf if "-" in to else math.inf)
            point = lambda e: w
        else:
            p = P(list(to))
            point = p.sum()
            if p.i != len(p.t) or v in p.free:
                raise Skip("айнымалы ұмтылатын нүкте")
            self.free |= p.free
        self.i = end + 1
        keep = set(self.free)
        f = self.term()
        rest = self.t[self.i:]
        rest = rest[:rest.index(r"\lim")] if r"\lim" in rest else rest
        if v in rest:                                        # \lim x^2+x: екінші қосылғыш шектің астында ма, белгісіз
            raise Skip("шектің астындағы қосынды жақшаға алынбаған")
        if any("_" in q and v in q.split("_", 1)[1] for q in self.free - keep):
            raise Skip("тізбектің мүшесі")
        self.free = (self.free - {v}) | (keep & {v})
        self.loose = True
        return lambda e: lim(lambda q: self.scalar(f({**e, v: q})), point(e), side, v in ("n", "k", "m"))

    def series(self):
        if self.peek() != "_":
            raise Skip("қосынды шегі жоқ")
        self.i += 1
        self.eat("{")
        v = self.name()
        self.eat("=")
        lo = self.sum()
        self.eat("}")
        self.eat("^")
        hi = self.limit()
        keep = set(self.free)
        f = self.term()
        self.free = (self.free - {v}) | (keep & {v})

        def total(e):
            a, b = lo(e), hi(e)
            if b.real == math.inf or b.real - a.real > 5000:
                raise Skip("шексіз қосынды")
            s = 0j
            for q in range(round(a.real), round(b.real) + 1):
                s = _add(s, f({**e, v: complex(q)})) if not isinstance(s, complex) or s else f({**e, v: complex(q)})
            return s
        return total


def deriv(f, e, v):
    """Орталық айырым (Ричардсон)."""
    x, h = e[v], 1e-3
    d = lambda s: _mul(_add(f({**e, v: x + s, "@": x}), f({**e, v: x - s, "@": x}), -1), 1 / (2 * s))
    return _add(_mul(16 / 15, _add(_mul(4 / 3, d(h / 2)), _mul(1 / 3, d(h)), -1)), _mul(1 / 15, _add(_mul(4 / 3, d(h)), _mul(1 / 3, d(2 * h)), -1)), -1)


# ---------------------------------------------------------------- жол -> тізбектер
def _tokens(s):
    s = re.sub(r"(?<=\d)\\,(?=\d{3}(?!\d))", "", s)          # 10\,000 - бір сан
    s = re.sub(r"\\text\{[^{}]*\}", r"\\text ", s)
    s = re.sub(r"\\(?:mathbf|mathrm|boldsymbol)\{([^{}]*)\}", r"\1", s)
    out = []
    for t in TOK.findall(s):
        if t in (r"\right", r"\left"):
            continue
        if t not in DROP:
            out.append(t)
    return out


def _raw_tokens(s):
    """\\left. … \\right|_a^b жақшалы жазуға айналады: ( … )\\Big|_a^b."""
    s = re.sub(r"\\left\s*\.", "(", s)
    s = re.sub(r"\\right\s*\|\s*(?=_)", r")\\Big|", s)
    return _tokens(s)


def chains(line):
    """Жолды жеке тізбектерге бөлу: [(бөліктер, қатынастар)], бөлік - белгілер тізімі."""
    line = re.sub(r"\\begin\{(aligned|cases|gathered)\}|\\end\{(aligned|cases|gathered)\}", r"\\quad ", line) if re.search(r"\\begin\{(aligned|cases|gathered)\}", line) else line
    line = re.sub(r":\s*(?=\\(?:quad|qquad|\s|;))", r"\\quad ", line)
    toks, d, env = _raw_tokens(line), 0, 0
    out, cur = [], [[]]
    ops = []

    def flush():
        if ops and all(cur):
            out.append(([list(c) for c in cur], list(ops)))
        cur[:] = [[]]
        ops.clear()
    for i, t in enumerate(toks):
        env += (t == r"\begin") - (t == r"\end")
        d += (t in ("(", "[", "{", r"\{")) - (t in (")", "]", "}", r"\}"))
        if d == 0 and env == 0 and not (i and toks[i - 1] == r"\end"):
            if t in SPLIT or t in (r"\\", "&"):
                if t == "&":
                    continue
                flush()
                continue
            if t in RELS:
                ops.append(RELS[t])
                cur.append([])
                continue
        if t == "&" and env == 0:
            continue
        cur[-1].append(t)
    flush()
    return out


def _compile(toks):
    mod = None
    if r"\pmod" in toks:
        j = toks.index(r"\pmod")
        mod = int("".join(q for q in toks[j + 1:] if q.isdigit()) or 0)
        toks = toks[:j]
    p = P(list(toks))
    if [q for q in toks if q != "+"] in ([r"\infty"], ["-", r"\infty"]):      # жолдың жеке тұрған ±\infty бөлігі
        p.sign = "+" in toks or "-" in toks
        w = complex(-math.inf if "-" in toks else math.inf)
        return (lambda e: w), p, mod
    f = p.sum()
    if p.i != len(p.t):
        raise Skip(f"{p.peek()} белгісі")
    return f, p, mod


def _close(a, b, tol):
    if isinstance(a, Mat) or isinstance(b, Mat):
        if not (isinstance(a, Mat) and isinstance(b, Mat)):
            return False
        fa, fb = [c for r in a for c in r], [c for r in b for c in r]
        if len(fa) != len(fb):
            return False
        return all(_close(x, y, tol) for x, y in zip(fa, fb))
    return abs(a - b) <= tol * max(1, abs(a), abs(b))


def _fmt(v):
    if isinstance(v, Mat):
        return "[" + "; ".join(", ".join(_fmt(c) for c in r) for r in v) + "]"
    if abs(v) == math.inf:
        return "-∞" if v.real < 0 else "∞"
    if abs(v.imag) < 1e-9 * max(1, abs(v)):
        return f"{v.real:.7g}"
    return f"{v.real:.6g}{v.imag:+.6g}i"


def _digits(toks):
    """Жазылған ондық таңбалар саны; ондық бөлшек болмаса, 0."""
    ds = [len(t.split("{,}")[1]) for t in toks if "{,}" in t]
    return min(ds) if ds else 0


PTS = [0.37, 0.83, 1.29, 1.77, 2.43, 3.61, -0.58, -1.43, 5.3]


def inspect(line):
    """(қателер, тексерілген теңдік саны, оқылмаған бөліктердің себептері)."""
    if isinstance(line, Raw):
        return [], 0, []
    bad, good, skipped = [], 0, []
    for parts, ops in chains(line):
        cs = []
        for toks in parts:
            try:
                cs.append(_compile(toks))
            except Skip as e:
                cs.append(None)
                skipped.append(f"{''.join(toks)[:40]}: {e}")
            except (IndexError, RecursionError, ValueError, TypeError) as e:
                cs.append(None)
                skipped.append(f"{''.join(toks)[:40]}: {type(e).__name__}")
        text = lambda i: "".join(t + (" " if t[0] == "\\" and t[1:].isalpha() else "") for t in parts[i]).strip()
        # 1) сандық бөліктер: көршілес екеуінің қатынасы дұрыс болуы керек
        last = None
        for i, c in enumerate(cs):
            if c is None or c[1].free or c[1].anti:
                continue
            try:
                v = c[0]({})
            except (Skip, ZeroDivisionError, OverflowError, ValueError, TypeError, AttributeError) as e:
                skipped.append(f"{text(i)[:40]}: {e}")
                continue
            if isinstance(v, (int, float)):
                v = complex(v)
            if last is not None:
                j, w = last
                rel = {o for o in ops[j:i] if o != "="}      # арасындағы оқылмаған бөліктердің қатынасы да есепке алынады
                op = "=" if not rel else rel.pop() if len(rel) == 1 else None
                msg = op and _relation(op, w, v, parts[j], parts[i], cs[-1][2] if cs[-1] else None, cs[j][1], cs[i][1])
                if msg is Skip:
                    skipped.append(f"{text(j)[:30]}, {text(i)[:30]}: шексіздікпен салыстырылмайды")
                elif msg:
                    bad.append(f"{text(j)} {op if op != '~' else '≈'} {text(i)}: {msg}")
                else:
                    good += 1
            last = (i, v)
        # 2) айнымалысы бар бөліктер: интеграл, туынды және үш бөлікті тізбек тепе-теңдік болуы керек
        if any(o != "=" for o in ops):
            continue
        anti = {w for c in cs if c for w in c[1].anti}
        pairs = []
        for w in sorted(anti):                               # алмастыруда x пен t бөліктері жеке-жеке салыстырылады
            idx = [i for i, c in enumerate(cs) if c and w in c[1].free]
            pairs += [(p, q, w) for p, q in zip(idx, idx[1:])]
        if not anti:
            groups = {}
            for i, c in enumerate(cs):
                if c and c[1].free:
                    groups.setdefault(frozenset(c[1].free), []).append(i)
            for idx in groups.values():
                strict = len(parts) > 2 or any(cs[i][1].prime for i in idx)
                pairs += [(p, q, None if strict else "?") for p, q in zip(idx, idx[1:])]
        for a, b, v in pairs:
            if v == "?":                                     # екі бөлікті теңдік: тепе-теңдік болса есептеледі, болмаса - теңдеу
                if _identity(cs[a], cs[b], None) is True:
                    good += 1
                else:
                    skipped.append(f"{text(a)[:30]} = {text(b)[:30]}: теңдеу деп саналды")
                continue
            r = _identity(cs[a], cs[b], v)
            if r is None:
                skipped.append(f"{text(a)[:30]} = {text(b)[:30]}: салыстыруға нүкте жетпеді")
            elif r is True:
                good += 1
            else:
                bad.append(f"{text(a)} = {text(b)}: " + ("екі жағының туындысы" if v else "екі жағының мәні") + f" тең емес ({r})")
    return bad, good, skipped


def _relation(op, a, b, ta, tb, mod, pa, pb):
    if not isinstance(a, Mat) and not isinstance(b, Mat) and math.inf in (abs(a), abs(b)):
        if op != "=" or pa.quad or pb.quad:                  # жинақсыз интегралдың сандық мәніне сенбейміз
            return Skip
        if abs(a) == abs(b):
            signed = getattr(pa, "sign", False) or getattr(pb, "sign", False)
            return f"{_fmt(a)} ≠ {_fmt(b)}" if signed and a.real != b.real else None
        return f"{_fmt(a)} ≠ {_fmt(b)}"
    near = 1e-4 if pa.loose or pb.loose else 1e-9            # шек Ричардсонмен табылады: дәлдігі төмендеу
    if isinstance(a, Mat) or isinstance(b, Mat):
        if isinstance(a, Mat) != isinstance(b, Mat):
            return "бірі матрица (вектор), бірі сан" if op == "=" else None
        return None if op != "=" or _close(a, b, near) else f"{_fmt(a)} ≠ {_fmt(b)}"
    if op == "=":
        return None if _close(a, b, near) else f"{_fmt(a)} ≠ {_fmt(b)}"
    if op == "~":
        d = max(_digits(tb), 0) if any("{,}" in t for t in tb) or not any("{,}" in t for t in ta) else _digits(ta)
        return None if abs(a - b) <= 0.51 * 10 ** -d + 1e-9 else f"{_fmt(a)} және {_fmt(b)}: дөңгелектеу дұрыс емес"
    if op == "==":
        return None if not mod or abs((a - b).real / mod - round((a - b).real / mod)) < 1e-9 else f"{_fmt(a)} мен {_fmt(b)} {mod} модулі бойынша тең емес"
    if op == "!=":
        return "екі жағы тең" if _close(a, b, 1e-12) else None
    if abs(a.imag) > 1e-9 or abs(b.imag) > 1e-9:
        return None
    ok = {"<": a.real < b.real, ">": a.real > b.real, "<=": a.real <= b.real + 1e-12, ">=": a.real >= b.real - 1e-12}[op]
    return None if ok else f"{_fmt(a)} және {_fmt(b)}: теңсіздік орындалмайды"


def _identity(c1, c2, v):
    """True - сәйкес; мәтін - барлық нүктеде айырмашылық бар; None - тексере алмадық."""
    names = sorted((c1[1].free | c2[1].free | c1[1].anti | c2[1].anti) - {"@"})
    diff, same = None, 0
    for k in range(len(PTS)):
        e = {n: complex(PTS[(k + 4 * j) % len(PTS)] + 0.011 * j) for j, n in enumerate(names)}
        try:
            if v:
                a, b = deriv(c1[0], {**e, "@": e[v]}, v), deriv(c2[0], {**e, "@": e[v]}, v)
            else:
                a, b = c1[0]({**e, "@": 0j}), c2[0]({**e, "@": 0j})
        except (Skip, ZeroDivisionError, OverflowError, ValueError, KeyError, TypeError, AttributeError):
            continue
        nan = lambda q: any(c != c or abs(c) == math.inf for r in q for c in r) if isinstance(q, Mat) else q != q or abs(q) == math.inf
        if nan(a) or nan(b):
            continue
        if _close(a, b, 1e-4 if c1[1].loose or c2[1].loose else 1e-6 if v or c1[1].prime or c2[1].prime else 1e-9):
            same += 1
        else:
            diff = diff or f"{', '.join(f'{n}={_fmt(e[n])}' for n in names)}: {_fmt(a)} және {_fmt(b)}"
    if same >= 2:
        return True
    return diff


def problems(line):
    return inspect(line)[0]
