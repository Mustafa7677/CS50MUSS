# © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама (LICENSE-PROPRIETARY.md, COPYRIGHT.md).
"""«Есеп талдау»: sympy өрнегін жазу және есептеу.

T(e)      - оқулықтағыдай TeX (қосылғыштар реті тұрақты, ондық бөлшек үтірмен);
src(e)    - сайттың тексерушісі түсінетін жазу: x^2/3+ln(abs(x));
num(e, …) - жылдам сандық мәні (комплекс, екі еселік дәлдік).
Екі жазу да sympy-дің өз принтеріне сүйенбейді: кітапхананың нұсқасы ауысса да нәтиже өзгермейді.
"""
import cmath
import math
import re

import sympy as sp
from sympy import Abs, Add, E, Float, I, Integer, Mul, Pow, Rational, Symbol, exp, log, oo, pi, zoo

GREEK = {"alpha", "beta", "gamma", "delta", "varepsilon", "zeta", "eta", "theta", "kappa", "lambda", "mu", "nu", "xi", "rho", "sigma", "tau", "varphi",
         "chi", "psi", "omega", "Delta", "Omega", "Phi", "Psi", "Gamma", "Sigma", "Lambda", "Theta"}
RENAME = {"phi": "varphi", "epsilon": "varepsilon", "lamda": "lambda"}
FN_TEX = {"sin": r"\sin", "cos": r"\cos", "tan": r"\tan", "cot": r"\cot", "sec": r"\sec", "csc": r"\csc", "asin": r"\arcsin", "acos": r"\arccos", "atan": r"\arctan",
          "acot": r"\operatorname{arccot}", "sinh": r"\sinh", "cosh": r"\cosh", "tanh": r"\tanh", "coth": r"\coth", "asinh": r"\operatorname{arsinh}",
          "acosh": r"\operatorname{arcosh}", "atanh": r"\operatorname{artanh}", "log": r"\ln", "sign": r"\operatorname{sgn}", "erf": r"\operatorname{erf}",
          "re": r"\operatorname{Re}", "im": r"\operatorname{Im}", "arg": r"\arg", "gamma": r"\Gamma", "Max": r"\max", "Min": r"\min"}
FN_SRC = {"log": "ln", "Abs": "abs", "sin": "sin", "cos": "cos", "tan": "tan", "cot": "cot", "sec": "sec", "csc": "csc", "asin": "asin", "acos": "acos", "atan": "atan",
          "acot": "acot", "sinh": "sinh", "cosh": "cosh", "tanh": "tanh", "asinh": "asinh", "acosh": "acosh", "atanh": "atanh", "sign": "sign", "erf": "erf", "floor": "floor", "ceiling": "ceil"}
RANK = ["exp", "sin", "cos", "tan", "cot", "sec", "csc", "sinh", "cosh", "tanh", "log", "asin", "acos", "atan", "acot"]   # функциялардың қосындыдағы реті
A, M, P, X = 1, 2, 3, 4   # басымдық: қосынды, көбейтінді, дәреженің негізі, жалғыз таңба


class TexError(Exception):
    """Өрнекті жазу мүмкін емес: автор TeX-ін өзі жазуы керек."""


def is_c(s):
    """Интегралдау тұрақтысы: C, C1, C2 …"""
    return isinstance(s, Symbol) and s.name[:1] == "C" and (len(s.name) == 1 or s.name[1:].lstrip("_").isdigit())


def fname(e):
    return "exp" if isinstance(e, exp) or (isinstance(e, Pow) and e.base is E) else type(e).__name__


# ---------------------------------------------------------------- қосылғыштар мен көбейткіштердің реті
def _shape(t):
    """Қосылғыштың пішіні: (тұрақтылар C, көпмүшелік дәрежелер, функциялар, i бар ма)."""
    cs, deg, fns, im = [], {}, [], False
    for f in Mul.make_args(t):
        if f is I:
            im = True
        elif is_c(f) or (isinstance(f, Pow) and is_c(f.base)):
            cs.append(str(f))
        elif isinstance(f, Symbol):
            deg[f.name] = deg.get(f.name, 0) + 1
        elif isinstance(f, Pow) and isinstance(f.base, Symbol) and f.exp.is_number:
            deg[f.base.name] = deg.get(f.base.name, 0) + float(f.exp)
        elif f.free_symbols:
            fns.append(f)
    return cs, deg, fns, im


def _term_key(t):
    """Салыстыру кілті: (санат, -дәреже, әріптер, дәрежелер, тұрақтылар, функция реті, мәтіні)."""
    cs, deg, fns, im = _shape(t)
    names = sorted(deg)
    total, exps = sum(deg.values()), tuple(-deg[s] for s in names)
    rank = min((RANK.index(fname(f)) if fname(f) in RANK else 50 for f in fns), default=0)
    if cs:
        cat = 0 if deg or fns else 9                        # C1·f(x) басында, жалғыз C ең соңында
        return (cat, 0.0, "", (), "|".join(sorted(cs)), rank, str(t))
    cat = 3 if fns else (4 if im else 2) if deg else (6 if im else 5)
    if cat >= 5:
        total = -1.0 if t.as_coeff_Mul()[1] in (1, I) else 0.0   # алдымен рационал сан, сосын түбір: 2-\sqrt3
        total = -total
    return (cat, -float(total), "".join(names[:1]) if cat != 3 else "", exps if cat != 3 else (), "", rank, str(t))


def ordered(e):
    """Қосынды мүшелері оқулықтағы ретпен: көпмүше (дәрежесі кемиді), функциялар, сандар, i бар мүше, соңында C."""
    ts = list(Add.make_args(e))
    many = len({s for t in ts for s in _shape(t)[0]}) > 1   # C1+C2x: тұрақтылар өз ретімен, жалғыз C1 соңына кетпейді
    ts.sort(key=lambda t: (0,) + _term_key(t)[1:] if many and _shape(t)[0] else _term_key(t))
    if len(ts) == 2 and _neg(ts[0]) and not _neg(ts[1]) and not any(_shape(t)[3] or is_c(t) for t in ts):
        ts.reverse()                                        # «-x+1» емес, «1-x»
    return ts


def _neg(t):
    c = t.as_coeff_Mul()[0]
    return bool(c.is_number and c.is_real and c < 0)


def _factor_key(f):
    b = f.base if isinstance(f, Pow) else f
    if f.is_number:
        if f is I:
            return (1, "")
        if f is pi or f is E:
            return (2, str(f))
        return (0 if f.is_Rational else 3, str(f))
    if is_c(b):
        return (4, str(b))
    if isinstance(b, Symbol) and not (isinstance(f, Pow) and f.exp.is_Rational and not f.exp.is_Integer):
        return (5, b.name)
    if isinstance(b, Add):
        return (6, str(b).replace(" + ", " ~ "))            # (x-1)(x+1)
    if isinstance(f, Pow) and not isinstance(f, exp) and b is not E and not b.is_number and f.exp.is_Rational and not f.exp.is_Integer:
        return (7, str(b))
    if isinstance(f, exp) or (isinstance(f, Pow) and b.is_number):
        return (8, str(f))
    n = fname(b)
    return (9, f"{RANK.index(n) if n in RANK else 60:02d}{f}")


# ---------------------------------------------------------------- TeX
def _symbol(s):
    n = s.name
    head, _, sub = n.partition("_")
    if not sub:
        i = len(head)
        while i > 1 and head[i - 1].isdigit():
            i -= 1
        head, sub = head[:i], head[i:]
    head = RENAME.get(head, head)
    if head in GREEK:
        head = "\\" + head
    return head + (f"_{sub}" if len(sub) == 1 else f"_{{{sub}}}" if sub else "")


def _dec(v):
    s = format(float(v), ".12g")
    if "e" in s:
        m, p = s.split("e")
        return m.replace(".", "{,}") + rf"\cdot 10^{{{int(p)}}}"
    return s.replace(".", "{,}")


def _sup(s):
    return s if len(s) == 1 else "{" + s + "}"


def _exponent(e):
    """Дәреже көрсеткіші: бөлшек қиғаш сызықпен (e^{x/2}), әйтпесе ұсақ қаріпте оқылмайды."""
    if isinstance(e, Add):
        out = ""
        for t in ordered(e):
            s = _exponent(t)
            out += s if not out or s[0] == "-" else "+" + s
        return out
    c, rest = e.as_coeff_Mul()
    if c.is_Rational and rest == I * pi:                     # e^{i\\pi/3}, бірақ e^{2\\pi i/3}: курстың жазуы
        return ("-" if c < 0 else "") + (r"i\pi" if abs(c.p) == 1 else rf"{abs(c.p)}\pi i") + (f"/{c.q}" if c.q != 1 else "")
    if c.is_Rational and c.q != 1:
        top = _tex(rest * abs(c.p), M)
        return ("-" if c < 0 else "") + top + "/" + str(c.q)
    return _tex(e, 0)


def _args_simple(a):
    """Функция аргументі жақшасыз жазыла ма: \\sin 2x, \\ln x, \\cos\\frac{\\pi}{3}."""
    if isinstance(a, Symbol) or a is pi or (a.is_Integer and a >= 0):
        return True
    if isinstance(a, Pow) and isinstance(a.base, Symbol) and a.exp.is_Integer and a.exp > 0:
        return True
    if isinstance(a, Rational) and a > 0:
        return True
    if isinstance(a, Mul):
        c, rest = a.as_coeff_Mul()
        return c.is_Rational and c > 0 and all(isinstance(f, Symbol) or f is pi for f in Mul.make_args(rest))
    return isinstance(a, Pow) and a.exp == Rational(1, 2) and a.base.is_Integer


def paren(s):
    big = "\\frac" in s or "\\int" in s or "\\sum" in s or "\\begin" in s
    return rf"\left({s}\right)" if big else f"({s})"


def _bars(s):
    return rf"\left|{s}\right|" if "\\frac" in s or "|" in s else f"|{s}|"


def _func(name, a, power=""):
    head = name + (f"^{_sup(power)}" if power else "")
    if name == r"\ln" and isinstance(a, Abs):
        return head + _bars(_tex(a.args[0], 0))
    s = _tex(a, 0)
    if not _args_simple(a):
        return head + paren(s)
    return head + ("" if s[0] == "\\" else " ") + s


def _join(parts):
    out = ""
    for s in parts:
        if not out:
            out = s
        elif s[0].isdigit() or s.startswith("-"):
            out += r"\cdot " + s
        elif out.endswith("}") and s[0].isalpha() and _root_tail(out):
            out += r"\," + s                               # \sqrt{2}\,x: таңба түбірдің астына «кірмейді»
        elif out[-1].isalpha() and s[0].isalpha() and "\\" in out and out[out.rfind("\\"):].lstrip("\\").isalpha():
            out += " " + s                                  # \pi r
        else:
            out += s
    return out


def _root_tail(s):
    """Жол түбірмен аяқталған ба: …\\sqrt{…}"""
    d = 0
    for i in range(len(s) - 1, -1, -1):
        d += (s[i] == "}") - (s[i] == "{")
        if d == 0:
            return s[:i].endswith("\\sqrt") or s[:i].endswith("]") and "\\sqrt[" in s[:i]
    return False


def _mul(e):
    c, rest = e.as_coeff_Mul()
    if not c.is_Rational:
        c, rest = Integer(1), e
    sign, c = ("-", -c) if c < 0 else ("", c)
    if isinstance(c, Float):
        return sign + _join([_dec(c)] + [_tex(f, M) for f in sorted(Mul.make_args(rest), key=_factor_key) if f != 1])
    top, bot = [], []
    for f in Mul.make_args(rest):
        if f == 1:
            continue
        if isinstance(f, Pow) and f.base is not E and f.exp.as_coeff_Mul()[0].is_negative:
            bot.append(1 / f)
        else:
            top.append(f)
    top.sort(key=_factor_key)
    bot.sort(key=_factor_key)
    p, q = c.p, c.q
    if not bot and q == 1:
        parts = [] if p == 1 and top else [str(p)]
        one = len(top) == 1 and not parts
        return sign + _join(parts + [_tex(f, A if one and not sign else P if isinstance(f, Add) else M) for f in top])
    out = []
    if not bot:                                             # 1/2 sin 2x: функция бөлшектің сыртында, x^3/3: ішінде
        out = [f for f in top if _factor_key(f)[0] >= 8 or f is I]
        top = [f for f in top if f not in out]
    num_p = ([] if p == 1 and top else [str(p)]) + [_tex(f, 0 if len(top) == 1 and p == 1 else P if isinstance(f, Add) else M) for f in top]
    den_p = ([str(q)] if q != 1 or not bot else []) + [_tex(f, 0 if len(bot) == 1 and q == 1 else P if isinstance(f, Add) else M) for f in bot]
    return sign + _join([rf"\frac{{{_join(num_p)}}}{{{_join(den_p)}}}"] + [_tex(f, P if isinstance(f, Add) else M) for f in out])


def _pow(e, lvl):
    if isinstance(e, exp) or e.base is E:
        return f"e^{_sup(_exponent(e.exp if not isinstance(e, exp) else e.args[0]))}"
    b, p = e.base, e.exp
    if p.as_coeff_Mul()[0].is_negative:
        return rf"\frac{{1}}{{{_tex(1 / e, 0)}}}"
    if p.is_Rational and not p.is_Integer:
        if p.p == 1:
            return (r"\sqrt" if p.q == 2 else rf"\sqrt[{p.q}]") + f"{{{_tex(b, 0)}}}"
        return _tex(b, X) + f"^{{{p.p}/{p.q}}}"
    if isinstance(b, sp.Function) and p.is_Integer and type(b).__name__ in FN_TEX and len(b.args) == 1:
        return _func(FN_TEX[type(b).__name__], b.args[0], str(p))
    return _tex(b, X) + f"^{_sup(_exponent(p))}"


def _matrix(m, env="pmatrix"):
    rows = [" & ".join(_tex(sp.sympify(c), 0) for c in m.row(i)) for i in range(m.rows)]
    return rf"\begin{{{env}}} " + r" \\ ".join(rows) + rf" \end{{{env}}}"


def _ends(e):
    return (r"-\infty" if e == -oo else r"+\infty" if e == oo else _tex(e, 0))


def _tex(e, lvl=0):
    if isinstance(e, bool):
        raise TexError("логикалық мән TeX-ке айналмайды")
    if isinstance(e, int):
        e = Integer(e)
    if isinstance(e, float):
        e = Float(e)
    if e.is_Integer:
        s = str(int(e))
        return f"({s})" if int(e) < 0 and lvl >= M else s
    if e.is_Rational:
        s = ("-" if e < 0 else "") + rf"\frac{{{abs(e.p)}}}{{{e.q}}}"
        return paren(s) if lvl >= X or (e < 0 and lvl >= M) else s
    if isinstance(e, Float):
        s = _dec(e)
        return f"({s})" if e < 0 and lvl >= M else s
    if e is I:
        return "i"
    if e is pi:
        return r"\pi"
    if e is E:
        return "e"
    if e == oo:
        return r"\infty"
    if e == -oo:
        return r"-\infty"
    if e is sp.nan or e is zoo:
        raise TexError("өрнектің мәні жоқ (0-ге бөлу?)")
    if isinstance(e, Symbol):
        return _symbol(e)
    if isinstance(e, Add):
        out = ""
        for t in ordered(e):
            s = _tex(t, A)
            out += s if not out or s[0] == "-" else "+" + s
        return paren(out) if lvl >= M else out
    if isinstance(e, Mul):
        s = _mul(e)
        return paren(s) if (s[0] == "-" and lvl >= M) or lvl >= X else s
    if isinstance(e, (Pow, exp)):
        s = _pow(e, lvl)
        return paren(s) if lvl >= X else s
    if isinstance(e, Abs):
        return _bars(_tex(e.args[0], 0))
    if isinstance(e, sp.factorial):
        return _tex(e.args[0], X) + "!"
    if isinstance(e, sp.binomial):
        return f"C_{_sup(_tex(e.args[0], 0))}^{_sup(_tex(e.args[1], 0))}"
    if isinstance(e, sp.conjugate):
        return rf"\overline{{{_tex(e.args[0], 0)}}}"
    if isinstance(e, sp.floor):
        return rf"\lfloor {_tex(e.args[0], 0)}\rfloor"
    if isinstance(e, sp.Integral):
        f, lims = e.function, e.limits
        s = "".join(r"\int" + (rf"_{_sup(_tex(l[1], 0))}^{_sup(_tex(l[2], 0))}" if len(l) == 3 else "") for l in reversed(lims))
        body = _tex(f, M if isinstance(f, Add) else 0)
        return s + ("" if body[0] in "\\(" else " ") + body + "".join(rf"\,d{_symbol(l[0])}" for l in lims)
    if isinstance(e, sp.Function):
        n = type(e).__name__
        if n in FN_TEX and len(e.args) == 1:
            return _func(FN_TEX[n], e.args[0])
        return f"{RENAME.get(n, n)}({', '.join(_tex(a, 0) for a in e.args)})"
    raise TexError(f"T() бұл өрнекті білмейді: {type(e).__name__}; TeX-ін қолмен жаз")


def T(e, lvl=0):
    """Өрнектің TeX-і. Сан, sympy өрнегі, матрица, теңдеу, теңсіздік, аралық, кортеж (нүкте) немесе дайын TeX мәтіні."""
    if isinstance(e, str):
        return e
    if isinstance(e, (tuple, sp.Tuple)):
        return paren(";".join(T(a) for a in e))
    if isinstance(e, sp.MatrixBase):
        return _matrix(e)
    if isinstance(e, sp.Equality):
        return f"{T(e.lhs)}={T(e.rhs)}"
    if isinstance(e, sp.core.relational.Relational):
        op = {"!=": r"\ne ", "<": "<", "<=": r"\le ", ">": ">", ">=": r"\ge "}[e.rel_op]
        return f"{T(e.lhs)}{op}{T(e.rhs)}"
    if isinstance(e, sp.Interval):
        return ("(" if e.left_open else "[") + _ends(e.start) + ";" + _ends(e.end) + (")" if e.right_open else "]")
    if isinstance(e, sp.Union):
        return r"\cup ".join(T(a) for a in sorted(e.args, key=lambda s: float(s.inf)))
    if isinstance(e, sp.FiniteSet):
        return r"\{" + ";".join(T(a) for a in sorted(e.args, key=lambda s: complex(s).real)) + r"\}"
    if e is sp.S.EmptySet:
        return r"\varnothing"
    if e is sp.S.Reals:
        return r"\mathbb R"
    return _tex(sp.sympify(e), lvl)


def ftex(name, a, power=""):
    """Функцияның есептелмеген түрі: ftex("cos", pi/3) -> \\cos\\frac{\\pi}{3}; ftex("sin", x, 2) -> \\sin^2 x; ftex("e", I*pi/3) -> e^{i\\pi/3}."""
    a = sp.sympify(a)
    if name == "e":
        return "e^" + _sup(_exponent(a))
    head = FN_TEX.get({"ln": "log", "arcsin": "asin", "arccos": "acos", "arctan": "atan"}.get(name, name))
    if not head:
        raise TexError(f"ftex(): «{name}» функциясы белгісіз; бары: e, ln, {', '.join(sorted(FN_TEX))}")
    return _func(head, a, str(power))


def signed(e):
    """Алдында мүше бар: +3, -3, +2x."""
    s = T(e)
    return s if s[0] == "-" else "+" + s


def factor_(e):
    """Көбейткіш ретінде: теріс сан мен қосынды жақшаға алынады."""
    if isinstance(e, str):
        return e
    return _tex(sp.sympify(e), P if not isinstance(sp.sympify(e), Add) else M)


def base_(e):
    """Дәреженің негізі ретінде: бөлшек те, көбейтінді де жақшаға алынады."""
    return e if isinstance(e, str) else _tex(sp.sympify(e), X)


def _group(s, i):
    """s[i] = "{" жақшасының жабылатын орны."""
    d = 0
    for j in range(i, len(s)):
        d += (s[j] == "{") - (s[j] == "}")
        if d == 0:
            return j
    raise TexError(f"жақша жабылмаған: {s}")


def slash(e):
    """Сөйлем ішіне арналған жазу: 5\\pi/6, (x+1)/2, 1/(2x). Қатар ішіндегі \\frac индекстей ұсақ шығады."""
    s = T(e)
    while (i := s.find(r"\frac{")) >= 0:
        j = _group(s, i + 5)
        m = _group(s, j + 1)
        a, b, head, tail = s[i + 6:j], s[j + 2:m], s[:i], s[m + 1:]
        if re.search(r"[+-]", re.sub(r"\{[^{}]*\}|\([^()]*\)", "", a)):
            a = f"({a})"
        if not re.fullmatch(r"\d+|[a-zA-Z]|\\[a-z]+|[a-zA-Z]\^(?:\d|\{\d+\})|\\sqrt\{[^{}]*\}|\|[^|]*\|", b):
            b = f"({b})"
        one = f"{a}/{b}"
        if re.search(r"\\[a-z]+(?:\^\S)?$", head) and not re.search(r"\\(?:left|cdot|pm|le|ge|lt|gt|ne|in|quad|approx|to)$", head) or not re.match(r"$|[+\-,;)=\]}|\s]|\\(?:right|quad|le|ge|lt|gt|ne|cup|in)\b", tail):
            one = f"({one})"                                 # \sin(x/2), (1/2)\ln x
        s = head + one + tail
    return s if re.search(r"\\(?:int|sum|begin)", s) else re.sub(r"\\(?:left|right)(?=[()|\[\]])", "", s)


def coef(e):
    """Әріптің алдындағы коэффициент: 1 жазылмайды, -1 - тек минус."""
    v = sp.sympify(e)
    return "" if v == 1 else "-" if v == -1 else _tex(v, M if isinstance(v, Add) else 0)


# ---------------------------------------------------------------- тексерушінің жазуы
def src(e, lvl=0):
    """sympy өрнегі -> math-course.js парсері түсінетін жол."""
    e = sp.sympify(e)

    def par(s, my):
        return f"({s})" if my < lvl else s
    if e.is_Integer:
        return par(str(int(e)), 2 if e < 0 else 9)
    if e.is_Rational:
        return par(f"{e.p}/{e.q}", 2)
    if isinstance(e, Float):
        s = format(float(e), ".15g")
        if "e" in s:
            m, p = s.split("e")
            s = f"{m}*10^({int(p)})"
        return par(s, 2 if e < 0 or "*" in s else 9)
    if e is I:
        return "i"
    if e is pi:
        return "pi"
    if e is E:
        return "e"
    if e == oo:
        return "oo"
    if e == -oo:
        return "-oo"
    if isinstance(e, Symbol):
        return e.name if e.name.isalpha() else _src_name(e.name)
    if isinstance(e, Add):
        out = ""
        for t in ordered(e):
            s = src(t, 1)
            out += s if not out or s[0] == "-" else "+" + s
        return par(out, 1)
    if isinstance(e, (Pow, exp)) and (isinstance(e, exp) or e.base is E):
        return par(f"e^({src(e.exp if not isinstance(e, exp) else e.args[0])})", 4)
    if isinstance(e, Pow):
        b, p = e.base, e.exp
        if p == Rational(1, 2):
            return f"sqrt({src(b)})"
        if p.is_Rational and p < 0:
            return par(f"1/{src(1 / e, 3)}", 2)
        if p.is_Rational and p.q % 2 == 1 and p.q > 1:      # тақ дәрежелі түбір теріс санда да бар
            r = f"root({p.q},{src(b)})"
            return r if p.p == 1 else par(f"{r}^({p.p})", 4)
        return par(f"{src(b, 5)}^{src(p, 5) if p.is_Integer and p >= 0 or isinstance(p, Symbol) else '(' + src(p) + ')'}", 4)
    if isinstance(e, Mul):
        c, rest = e.as_coeff_Mul()
        sign = "-" if c.is_number and c.is_real and c < 0 else ""
        c = -c if sign else c
        top, bot = ([] if c == 1 or c.is_Rational and c.p == 1 else [src(Integer(c.p) if c.is_Rational else c, 3)]), ([str(c.q)] if c.is_Rational and c.q != 1 else [])
        for f in sorted(Mul.make_args(rest), key=_factor_key):
            if f == 1:
                continue
            if isinstance(f, Pow) and f.base is not E and f.exp.as_coeff_Mul()[0].is_negative:
                bot.append(src(1 / f, 3))
            else:
                top.append(src(f, 3))
        s = sign + "*".join(top or ["1"]) + ("/" + (bot[0] if len(bot) == 1 else "(" + "*".join(bot) + ")") if bot else "")
        return par(s, 2)
    if isinstance(e, sp.factorial):
        return src(e.args[0], 5) + "!"
    if isinstance(e, sp.Function) and type(e).__name__ in FN_SRC:
        return f"{FN_SRC[type(e).__name__]}({src(e.args[0])})"
    raise TexError(f"src() бұл өрнекті білмейді: {type(e).__name__} ({e})")


def _src_name(n):
    head = n.rstrip("0123456789").rstrip("_")
    return f"{head}_{n[len(head):].lstrip('_')}"


# ---------------------------------------------------------------- сандық мән
_FN = {"sin": cmath.sin, "cos": cmath.cos, "tan": cmath.tan, "cot": lambda z: 1 / cmath.tan(z), "sec": lambda z: 1 / cmath.cos(z), "csc": lambda z: 1 / cmath.sin(z), "asin": cmath.asin,
       "acos": cmath.acos, "atan": cmath.atan, "acot": lambda z: cmath.atan(1 / z), "sinh": cmath.sinh, "cosh": cmath.cosh, "tanh": cmath.tanh, "coth": lambda z: 1 / cmath.tanh(z), "asinh": cmath.asinh,
       "acosh": cmath.acosh, "atanh": cmath.atanh, "exp": cmath.exp, "log": cmath.log, "Abs": lambda z: complex(abs(z)), "conjugate": lambda z: z.conjugate(),
       "re": lambda z: complex(z.real), "im": lambda z: complex(z.imag), "arg": lambda z: complex(cmath.phase(z)), "sign": lambda z: z / abs(z) if z else 0j,
       "erf": lambda z: complex(math.erf(z.real))}


def num(e, env=None):
    """Өрнектің жуық мәні (complex). env: {Symbol: сан}. Мәні жоқ болса - ValueError."""
    env = env or {}
    try:
        v = _num(sp.sympify(e), env)
    except (ZeroDivisionError, OverflowError) as x:
        raise ValueError("мәні жоқ") from x
    if v != v or abs(v) == float("inf"):
        raise ValueError("мәні жоқ")
    return v


def _num(e, env):
    if e.is_Rational:
        return complex(e.p / e.q)
    if e.is_Symbol:
        if e not in env:
            raise ValueError(f"{e} мәні берілмеген")
        return complex(env[e])
    if isinstance(e, Add):
        return sum((_num(a, env) for a in e.args), 0j)
    if isinstance(e, Mul):
        v = 1 + 0j
        for a in e.args:
            v *= _num(a, env)
        return v
    if isinstance(e, exp):
        return cmath.exp(_num(e.args[0], env))
    if isinstance(e, Pow):
        b, p = _num(e.base, env), e.exp
        if p.is_Integer:
            return b ** int(p)
        q = _num(p, env)
        if b == 0:
            if q.real > 0:
                return 0j
            raise ZeroDivisionError
        return b ** q
    if e is I:
        return 1j
    n = type(e).__name__
    if n in _FN and len(e.args) == 1:
        return complex(_FN[n](_num(e.args[0], env)))
    if n == "factorial":
        return complex(math.gamma(_num(e.args[0], env).real + 1))
    return complex(e.subs(env).evalf())
