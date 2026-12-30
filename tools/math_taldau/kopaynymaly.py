# © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама (LICENSE-PROPRIETARY.md, COPYRIGHT.md).
"""«Көп айнымалы функция» тарауы: анықталу облысынан Лагранж көбейткіштеріне дейін (36-40-сабақтар)."""
import re

from kit import *

CH = Chapter(slug="kopaynymaly", title="Көп айнымалы функция", weeks=[36, 37, 38, 39, 40],
             lead="Екі айнымалы функцияның анықталу облысынан шартты экстремумға дейін. Әр есепте карта мен беттің қай жері туралы айтылып тұрғанын көруге үйренесің.")

# ---------------------------------------------------------------- жазу көмекшілері
_TOK = re.compile(r"\\[a-zA-Z]+|\\.|\d+(?:\{,\}\d+)?|[a-zA-Z]|\S")
_FN = {r"\ln", r"\sin", r"\cos", r"\tan", r"\arctan", r"\arcsin"}
_BEG = re.compile(r"\d|[a-zA-Z]|\(|\\(?:frac|sqrt|pi|ln|sin|cos|tan|arctan|arcsin)\b")
_CMD = re.compile(r"\\[a-zA-Z]+$")


def put(e, vals, w=None):
    """T(e) жазуындағы әріптердің орнына сандарын қояды, есептемей: 2xy^2 -> 2\\cdot3\\cdot(-1)^2. w - санның жазуы (dm: ондық)."""
    w = w or T
    vals = {str(k): S(v) for k, v in vals.items()}

    def go(tk):
        out, end, i = "", 0, 0                               # end: 1 - көбейткіштің соңы, 2 - ол қойылған сан
        while i < len(tk):
            t, nx, pv = tk[i], tk[i + 1] if i + 1 < len(tk) else None, tk[i - 1] if i else None
            if t in _FN and nx and re.match(r"\d|[a-z]", nx):   # \sin 2x -> \sin(2\cdot1)
                j = i + 1
                while j < len(tk) and re.match(r"\d|[a-zA-Z]$", tk[j]):
                    j += 1
                if j - i > 2 and any(a in vals for a in tk[i + 1:j]):
                    out += (r"\cdot " if end == 2 else "") + t + "(" + go(tk[i + 1:j]) + ")"
                    end, i = 1, j
                    continue
            if t in vals and pv == "^" and vals[t] == 1:     # e^x, x=1: e
                out, end = out[:-1], 2
            elif t in vals:
                s = w(vals[t])
                if nx == "^":
                    s = base_(vals[t]) if w is T else s if vals[t] >= 0 else f"({s})"
                elif pv == "^":
                    s = s if len(s) == 1 else "{" + s + "}"
                elif s[0] == "-" and not (pv in (None, "{", "(") and nx in (None, "}", ")", "+", "-")):
                    s = "(" + s + ")" if "frac" not in s else rf"\left({s}\right)"
                out += (r"\cdot " if end else "") + (" " if _CMD.search(out) and not end and s[0] != "(" else "") + s
                end = 2
            else:
                out += (r"\cdot " if end == 2 and _BEG.match(t) else "") + (" " if _CMD.search(out) and re.match(r"[a-zA-Z\d]", t) else "") + t
                end = 1 if re.match(r"\d|[a-zA-Z]|[)}|]|\\pi$", t) else 0
            i += 1
        return out
    return go(_TOK.findall(T(e)))


def base_(v):
    s = T(v)
    return s if v.is_Integer and v >= 0 or v is pi else rf"\left({s}\right)" if "frac" in s else f"({s})"


def dm(q):
    """Шекті ондық бөлшек: 1247/250 -> 4{,}988."""
    q = Q(q)
    d = q.q
    n = 0
    while d % 10 == 0 or d % 2 == 0 or d % 5 == 0:
        d = d // 10 if d % 10 == 0 else d // 2 if d % 2 == 0 else d // 5
        n += 1
    if d != 1:
        raise ValueError(f"dm({q}): шекті ондық бөлшек емес")
    s = dec(q, max(n, 1))
    return s.rstrip("0").removesuffix("{,}") if "{,}" in s else s


def inl(e):
    """Сөйлем ішіндегі бөлшек қиғаш сызықпен: 1/3, x^2/y (кіші \\frac орнына)."""
    m = re.fullmatch(r"(-?)\\frac\{([^{}]+)\}\{([^{}]+)\}", T(S(e)))
    if not m:
        return T(S(e))
    par = lambda w: f"({w})" if re.search(r"[+-]", w) else w
    return m.group(1) + par(m.group(2)) + "/" + par(m.group(3))


def par_(w):
    """Көбейткіш ретінде: минуспен басталса не қосынды болса, жақшаға алынады."""
    depth, plus = 0, w[0] == "-"
    for ch in w:
        depth += (ch in "({") - (ch in ")}")
        plus = plus or depth == 0 and ch in "+-"
    return w if not plus else rf"\left({w}\right)" if "frac" in w else f"({w})"


def fac_(g, v):
    """Бір көбейткіштің туындысы, ықшамдалмаған: (TeX, күрделі ме)."""
    d = T(diff(g, v))
    if g.is_Function or isinstance(g, exp):
        u_, name = g.args[0], type(g).__name__
        du = diff(u_, v)
        out = {"exp": f"e^{{{T(u_)}}}", "log": rf"\frac{{1}}{{{T(u_)}}}", "sin": T(cos(u_)), "cos": "-" + T(sin(u_)), "atan": rf"\frac{{1}}{{1+{par_(T(u_)) if T(u_).isalpha() and len(T(u_)) == 1 else '(' + T(u_) + ')'}^2}}"}[name]
        if du != 1 and name in ("sin", "cos") and "(" not in out:   # \cos xy\cdot y емес, y\cdot\cos xy
            return ("-" if out[0] == "-" else "") + (T(du) if out[0] != "-" else par_(T(du))) + r"\cdot " + out.lstrip("-"), True
        return (out, False) if du == 1 else (out + r"\cdot " + par_(T(du)), True)
    if g.is_Pow and g.base != v and g.exp.is_Rational:
        w, m = g.base, g.exp
        dw = diff(w, v)
        if m == Q(1, 2):
            return rf"\frac{{1}}{{2\sqrt{{{T(w)}}}}}" + ("" if dw == 1 else r"\cdot " + par_(T(dw))), dw != 1
        if m > 1:
            return (f"{T(m)}({T(w)})" + ("" if m == 2 else f"^{{{T(m - 1)}}}" if m != 3 else "^2") + ("" if dw == 1 else r"\cdot " + par_(T(dw)))), dw != 1
    return d, False


def mid(e, v):
    """Туындының ықшамдалмаған жазуы: (TeX не None, ереже: sum | chain | prod | quot, көбейткіштер)."""
    out, rule, who = "", "sum", ()
    for t_ in e.as_ordered_terms() if e.is_Add else [e]:
        c, g = t_.as_independent(v)
        if g == 1:
            continue
        num_, den = g.as_numer_denom() if not (g.is_Function or isinstance(g, exp)) else (g, S(1))
        num_ = num_ * 1
        if den != 1 and den.has(v) and not den == v and not (den.is_Pow and den.base == v):
            w, m_ = den.as_base_exp()
            dw = par_(T(diff(w, v)))
            if num_.has(v):
                top = "2" + f"({T(w)})" + ("" if dw == "1" else r"\cdot " + dw) if m_ == 2 else dw
                m = rf"\frac{{{par_(fac_(num_, v)[0])}\cdot {par_(T(den))}-{par_(T(num_))}\cdot {top}}}{{{T(w ** (2 * m_)) if m_ != 1 else '(' + T(w) + ')^2'}}}"
                rule, who = "quot", (num_, den)
            else:                                            # (w^-m)' = -m w'/w^(m+1)
                a_, b_ = S(m_).as_numer_denom()
                up = T(a_) if dw == "1" else dw if a_ == 1 else T(a_) + r"\cdot " + dw
                m = rf"-\frac{{{(T(num_) + chr(92) + 'cdot ') if num_ != 1 else ''}{up}}}{{{'' if b_ == 1 else T(b_)}{T((w ** (m_ + 1)))}}}"
                rule = "neg" if rule == "sum" else rule
        elif g.is_Mul and len([q for q in g.args if q.has(v)]) == 2:
            a, b = sorted(g.args, key=lambda q: (not (q == v or q.is_Pow and q.base == v), not q.is_Add, str(q)))
            m = par_(fac_(a, v)[0]) + r"\cdot " + T(b) + "+" + par_(T(a)) + r"\cdot " + par_(fac_(b, v)[0])
            rule, who = "prod", (a, b)
            m = m if c == 1 else rf"\left({m}\right)" if "frac" in m else f"({m})"
        else:
            m, deep = fac_(g, v)
            if deep and rule == "sum":
                rule, who = "chain", (g, diff(g.args[0], v))
            if not deep:
                m, c = T(diff(t_, v)), S(1)
        if c != 1:
            m = ("-" if c == -1 else T(c) + r"\cdot ") + (par_(m) if not m.startswith(r"\left(") and not m.startswith("(") else m)
        out += m if not out or m[0] == "-" else "+" + m
    return (out or None), rule, who


def s0(p):
    """Нөл болса ештеңе, әйтпесе таңбасымен: -x^2+p жазуына."""
    return "" if p == 0 else T(p) if T(p)[0] == "-" else "+" + T(p)


def rd(v, nd=4):
    """Дөңгелектелген сан (Rational)."""
    return Q(dec(v, nd).replace("{,}", "."))


def slope(name, F, pt, var, h=Q(1, 100), nd=4):
    """Тексеру жолы: екі жаққа h-қа жылжығандағы өсімше / 2h. Қайтарады: TeX жолы."""
    vs = list(pt)
    p = [{**pt, var: pt[var] + s * h} for s in (1, -1)]
    val = [rd(F.subs(q), nd) for q in p]
    arg = [";".join(dm(q[w]) if Q(q[w]).q != 1 else T(q[w]) for w in vs) for q in p]
    d = 2 * h
    q = (val[0] - val[1]) / d
    return rf"\frac{{{name}({arg[0]})-{name}({arg[1]})}}{{{dm(d)}}}\approx\frac{{{dm(val[0])}{'-' + dm(val[1]) if val[1] >= 0 else '+' + dm(-val[1])}}}{{{dm(d)}}}={dm(q)}"


# ---------------------------------------------------------------- 1
class Shart:
    """Облысқа қойылатын бір шарт. a - бекітілетін айнымалы, b - екіншісі (sw=True болса, x пен y орын ауысқан)."""
    REQ = {"root": r"\ge0", "ln": r"\gt0", "inv": r"\gt0", "div": r"\ne0"}
    WHY = {"root": "Квадрат түбір теріс емес саннан ғана алынады, нөл де жарайды.", "ln": "Логарифм тек оң саннан алынады: нөлдің де, теріс санның да логарифмі жоқ.",
           "inv": "Түбір бөлімде тұр, сондықтан астындағы өрнек теріс те, нөл де бола алмайды.", "asin": "Арксинустың аргументі синустың мәні болуы керек, ал синус $-1$ мен $1$-дің арасында ғана.",
           "div": "Бөлім нөлге айналмауы ғана керек, таңбасы маңызды емес."}

    def __init__(self, fn, kind, p, q, sw):
        a, b = (y, x) if sw else (x, y)
        self.fn, self.kind, self.strict = fn, kind, fn != "root" and fn != "asin"
        up, down = ("оңға қарай", "солға қарай") if sw else ("жоғары", "төмен")
        ge, le = (r"\gt", r"\lt") if self.strict else (r"\ge", r"\le")
        inc = "шекарасы кірмейді" if self.strict else "шекарасы да кіреді"
        A, B = T(a), T(b)
        gap = lambda e: (" " if e[0].isalpha() else "") + e
        self.a, self.b, self.p, self.q, self.border = a, b, p, q, "түзу"
        if kind in ("disc", "ext"):                          # p - радиустың квадраты
            inside = kind == "disc"
            self.g, self.gt = (p - x ** 2 - y ** 2, tx(r"<p>-x^2-y^2")) if inside else (x ** 2 + y ** 2 - p, tx(r"x^2+y^2-<p>"))
            self.ineq, self.anti = (r"x^2+y^2" + s + str(p) for s in ((le, ge) if inside else (ge, le)))
            self.border = "шеңбер"
            where, cmp_, loc = ("іші", "кіші", "ішінде") if inside else ("сырты", "үлкен", "сыртында")
            self.desc = tx("Бұл - центрі $(0;0)$, радиусы $<sqrt(p)>$ шеңбердің <where>, <inc>.")
            self.why = tx("$x^2+y^2$ - нүктеден координаталар басына дейінгі қашықтықтың квадраты. Ол <p:ден> <cmp_> болса, нүкте шеңбердің <loc> жатады.")
        elif kind in ("up", "low"):                          # b > a^2 + p не b < p - a^2
            hi = kind == "up"
            self.g = b - a ** 2 - p if hi else p - a ** 2 - b
            self.gt = tx(r"<B>-<A>^2<s0(-p)>") if hi else tx(r"<p>-<A>^2-<B>") if p else tx(r"-<A>^2-<B>")
            self.edge = edge = tx(r"<A>^2<s0(p)>") if hi else tx(r"<p>-<A>^2") if p else tx(r"-<A>^2")
            self.ineq, self.anti = B + (ge if hi else le) + gap(edge), B + (le if hi else ge) + gap(edge)
            self.border = "парабола"
            side, cmp_ = (up, "үлкен") if hi else (down, "кіші")
            self.desc = tx("Бұл - $<B>=<edge>$ параболасынан <side> жатқан бөлік, <inc>.")
            self.why = tx("$<B>$ жалғыз қалса, оны параболадағы $<edge>$ мәнімен салыстыру ғана қалады: <cmp_> болса, нүкте параболадан <side> тұр.")
        elif kind in ("over", "under"):                      # b > p a + q не b < p a + q
            hi = kind == "over"
            line = p * a + q
            self.g, self.edge = (b - line, T(line)) if hi else (line - b, T(line))
            self.gt = tx(r"<B><s0(-p*a)><s0(-q)>") if hi else tx(r"<line>-<B>")
            self.ineq, self.anti = B + (ge if hi else le) + gap(self.edge), B + (le if hi else ge) + gap(self.edge)
            side, cmp_, edge = (up, "үлкен", self.edge) if hi else (down, "кіші", self.edge)
            self.desc = tx("Бұл - $<B>=<edge>$ түзуінен <side> жатқан жарты жазықтық, <inc>.")
            self.why = tx("$<B>$ бір жақта жалғыз тұрса, керек жағы бірден көрінеді: ол түзудегі мәннен <cmp_>, демек нүкте түзуден <side> жатыр.")
        elif kind == "strip":                                # arcsin((b - q)/p)
            self.g = (b - q) / p
            top = tx(r"<B><s0(-q)>")
            self.gt = top if p == 1 else tx(r"\frac{<top>}{<p>}")
            self.ineq, self.anti = tx(r"<q-p>\le <B>\le<q+p>"), tx(r"<q-p>\lt <B>\lt<q+p>")
            self.border = "жолақтың шеті"
            self.desc = tx("Бұл - $<B>=<q-p>$ және $<B>=<q+p>$ түзулерінің арасындағы жолақ, түзулердің өзі де кіреді.")
            aim = " Мақсат - ортасында арксинуссыз жалғыз айнымалы қалдыру."
            self.why = ("Мұнда ешнәрсені өзгертпейміз: ортасында айнымалы онсыз да жалғыз тұр." if p == 1 and q == 0 else
                        tx("Үш бөлігін де <p:ге> көбейттік.<aim>") if q == 0 else
                        (tx("Үш бөлігіне де <q:ді> қостық.<aim>") if q > 0 else tx("Үш бөлігінен де <-q:ді> азайттық.<aim>")) if p == 1 else
                        tx("Алдымен үш бөлігін де <p:ге> көбейттік, содан кейін <q:ді> қостық.<aim>") if q > 0 else tx("Алдымен үш бөлігін де <p:ге> көбейттік, содан кейін <-q:ді> азайттық.<aim>"))
        elif kind == "band":                                 # arcsin(b - a^2) не arcsin(b - p a)
            mid = a ** 2 if p == 0 else p * a
            self.g, self.gt = b - mid, tx(r"<B><s0(-mid)>")
            self.ineq, self.anti = tx(r"<mid>-1\le <B>\le <mid>+1"), tx(r"<mid>-1\lt <B>\lt <mid>+1")
            self.border = "жолақтың шеті"
            what = "параболаларының" if p == 0 else "параллель түзулерінің"
            self.desc = tx("Бұл - $<B>=<mid>-1$ және $<B>=<mid>+1$ <what> арасындағы жолақ, шекарасы да кіреді.")
            self.why = tx("Қос теңсіздіктің үш бөлігіне де $<mid>$ қостық, сонда ортасында $<B>$ жалғыз қалады.")
        else:                                                # div: b != p a + q
            line = p * a + q
            self.g, self.edge = b - line, T(line)
            self.gt = tx(r"<B><s0(-p*a)><s0(-q)>")
            self.ineq, self.anti = B + r"\ne" + gap(self.edge), B + r"\gt" + gap(self.edge)
            self.desc = tx("Жазықтықтан тек $<B>=<line>$ түзуі алынып тасталады.")
            self.why = "Бұл шарт аймақты кеспейді: түзудің екі жағы да қалады, тек оның өз нүктелері кірмейді."
        self.req = rf"-1\le{gap(self.gt)}\le1" if fn == "asin" else self.gt + self.REQ[fn]
        self.whole = {"root": r"\sqrt{%s}", "ln": r"\ln(%s)", "inv": r"\frac{1}{\sqrt{%s}}", "div": r"\frac{1}{%s}", "asin": r"\arcsin%s" if self.gt[0] == "\\" else r"\arcsin(%s)"}[fn] % self.gt

    def at(self, w):
        return self.g.subs({x: w[0], y: w[1]})

    def ok(self, w):
        v = self.at(w)
        return bool(-1 <= v <= 1) if self.fn == "asin" else bool(v != 0) if self.fn == "div" else bool(v > 0) if self.strict else bool(v >= 0)

    def cut(self, r, c):
        """a = c түзуіндегі b аралығы: (жиын, TeX)."""
        o, B, p, q, A = self.strict, T(self.b), self.p, self.q, S(c)
        lt = r"\lt" if o else r"\le"
        if self.kind in ("disc", "ext"):
            m2 = p - c * c
            m = sqrt(m2)
            r.need(m2 > 0 and m.is_Integer)
            if self.kind == "disc":
                return Interval(-m, m, o, o), rf"{B}^2{lt}{m2},\quad {-m}{lt} {B}{lt}{m}"
            gt = r"\gt" if o else r"\ge"
            return Union(Interval(-oo, -m, True, o), Interval(m, oo, o, True)), rf"{B}^2{gt}{m2},\quad |{B}|{gt}{m}"
        if self.kind in ("up", "low", "over", "under"):
            v = {"up": A ** 2 + p, "low": p - A ** 2, "over": p * A + q, "under": p * A + q}[self.kind]
            hi = self.kind in ("up", "over")
            raw = put(self.edge, {self.a: c})
            return (Interval(v, oo, o, True) if hi else Interval(-oo, v, True, o)), B + ((r"\gt" if o else r"\ge") if hi else lt) + raw + ("" if raw == T(v) else "=" + T(v))
        if self.kind == "strip":
            return Interval(q - p, q + p), self.ineq
        v = A ** 2 if self.kind == "band" and p == 0 else p * A + (q if self.kind == "div" else 0)
        if self.kind == "band":
            return Interval(v - 1, v + 1), rf"{T(v - 1)}\le {B}\le{T(v + 1)}"
        return Union(Interval(-oo, v, True, True), Interval(v, oo, True, True)), rf"{B}\ne{T(v)}"

    def show(self, w):
        """Нүктені шартқа қою: 5-(-2)^2-1=0."""
        s, v = put(self.gt, {x: w[0], y: w[1]}), T(self.at(w))
        s = s if s == v else s + "=" + v
        return (rf"-1\le {s}\le1" if self.fn == "asin" else s + self.REQ[self.fn]) if self.ok(w) else s + (r"\gt1" if self.at(w) > 1 else r"\lt-1" if self.fn == "asin" else r"\lt0" if self.at(w) < 0 else "")

    def fail(self, w):
        v = self.at(w)
        return ("арксинустың аргументі бірден асып кетті" if v > 1 else "арксинустың аргументі $-1$-ден кіші болып шықты") if self.fn == "asin" else \
               ("логарифмнің астында нөл шықты" if self.fn == "ln" else "бөлім нөлге айналды") if v == 0 else "логарифмнің астында теріс сан шықты" if self.fn == "ln" else "түбірдің астында теріс сан шықты"


FORMS = [("root", "ln"), ("ln", "root"), ("asin", "ln"), ("root", "inv"), ("ln", "inv"), ("root", "div"), ("inv", "root"), ("asin", "inv"), ("root", "root"), ("ln", "ln")]


def join2(r, s1, s2):
    """Екі шарттан бір функция."""
    first = s1.whole.replace("{1}", "{" + r.pick(["x", "y", "xy", "x+y"]) + "}", 1) if s1.fn == "inv" else s1.whole
    if s2.fn in ("inv", "div"):
        return first, rf"\frac{{{first}}}{{{s2.gt}}}" if s2.fn == "div" else rf"\frac{{{first}}}{{\sqrt{{{s2.gt}}}}}"
    return first, first + r.pick(["+", "-"]) + s2.whole


@CH.type(
    id="oblys", title="Анықталу облысы", level=1, weeks=[36],
    when="Екі айнымалы функция формуламен берілген, ал сұралғаны - оның мәні бар нүктелер жиыны. Түбір, логарифм, бөлшек не арксинус көрінсе, әрқайсысы $x$ пен $y$-ке бір шарт қояды. "
         "Деңгей сызығынан айырмасы: мұнда теңдеу емес, теңсіздік шығады, ал жауабы сызық емес, аймақ.",
    plan=["Функцияның шарт қоятын бөліктерін тап: түбір, логарифм, бөлім, арксинус.", "Әр бөліктің шартын жеке теңсіздік етіп жаз.",
          "Теңсіздіктің шекарасын танып (түзу, шеңбер, парабола), қай жағы керегін анықта.", "Барлық шарттың ортақ бөлігін ал да, шекараның қай бөлігі кіретінін айт."],
    formulas=[r"\sqrt{g}:\ g\ge0,\qquad \frac{1}{g}:\ g\ne0", r"\ln g:\ g\gt0,\qquad \frac{1}{\sqrt{g}}:\ g\gt0", r"\arcsin g:\ -1\le g\le1"],
    methods=["Әр бөліктің шартын жазып, теңсіздіктердің ортақ бөлігін алу", "Функцияны тұрақты санға теңестіріп, қисығын салу", "Дербес туындыларын нөлге теңестіру", "Градиентін табу"],
    trap=Trap([r"\sqrt{x-y^2}:\quad x-y^2\ge0", Bad(r"D=\{(x;y):\ x\ge y^2\}"), r"(1;1):\quad 1\ge1^2,\quad (1;1)\in D"],
              q=r"$f(x,y)=y/\sqrt{x-y^2}$ функциясының анықталу облысы ізделді.", claim=(True, False),
              why=r"Түбір бөлімде тұр, сондықтан ол нөлге де тең болмауы керек: $x-y^2\gt0$. Күмәндансаң, шекарадан нүкте қойып көр: $(1;1)$ нүктесінде $\sqrt{1-1}=0$, нөлге бөлу шығады. Дұрысы $x\gt y^2$, парабола облысқа кірмейді."))
def oblys(r):
    f1, f2 = r.cycle(FORMS)
    sw = r.cycle([False, True, False, False, True, False, False])
    k1 = r.pick(["strip", "band"]) if f1 == "asin" else r.pick(["disc", "disc", "up", "low"] + (["ext"] if f1 != "root" or f2 != "div" else []))
    k2 = "div" if f2 == "div" else r.pick(["over", "under"] + (["up", "low"] if k1 in ("disc", "strip") else ["low"] if k1 == "up" else ["up"] if k1 == "low" else []))

    def par(k):
        if k in ("disc", "ext"):
            return r.pick([4, 5, 8, 9, 10, 13, 16, 20, 25]), 0
        if k in ("up", "low"):
            return (r.int(-3, 2) if k == "up" else r.int(0, 5)), 0
        if k == "strip":
            return r.int(1, 3), r.int(-1, 2)
        if k == "band":
            return r.pick([0, 0, 1, -1, 2]), 0
        return r.pick([1, 1, -1, 2, -2, 0]), r.int(-3, 3)
    (p1, q1), (p2, q2) = par(k1), par(k2)
    r.need(k2 not in ("over", "under", "div") or p2 != 0 or (q2 != 0 and k1 != "strip"))
    s1, s2 = Shart(f1, k1, p1, q1, sw), Shart(f2, k2, p2, q2, sw)
    c = r.int(-3, 3)
    (i1, t1), (i2, t2) = s1.cut(r, c), s2.cut(r, c)
    sec = i1.intersect(i2)
    r.need(sec != i1 and sec != i2 and sec is not S.EmptySet and not isinstance(sec, FiniteSet))
    r.need(isinstance(sec, Interval) or f2 == "div" and all(isinstance(w, Interval) for w in sec.args))
    grid = [(i, j) for i in range(-4, 5) for j in range(-4, 5)]
    size = lambda w: abs(w[0]) + abs(w[1])
    ins = sorted((w for w in grid if s1.ok(w) and s2.ok(w) and s1.at(w) != 0), key=lambda w: (w[0] * w[1] == 0, size(w), w))
    r.need(ins)
    P = ins[0]
    half = [w for w in grid if s1.ok(w) ^ s2.ok(w)]
    out = [w for w in half if any(s.strict and s.at(w) == 0 for s in (s1, s2))] or half
    r.need(out)
    G = min(out, key=lambda w: (size(w), w))
    bad = s1 if not s1.ok(G) else s2
    A, B = T(s1.a), T(s1.b)
    first, f = join2(r, s1, s2)
    n1, n2 = ("бірінші парабола", "екінші парабола") if s1.border == s2.border else (s1.border, s2.border)
    N1 = n1.capitalize()
    inc = {(True, True): "Екеуі де кіреді", (True, False): tx("<N1> кіреді, <n2> кірмейді"), (False, True): tx("<N1> кірмейді, <n2> кіреді"), (False, False): "Екеуі де кірмейді"}
    right = (not s1.strict, not s2.strict)
    nxt = [k for k in ((True, True), (False, False), (False, True), (True, False)) if k != right][:2]

    def vary(s):                                             # шекарасы басқаша алынған түрі
        g, h = (r"\ge", r"\gt") if r"\g" in s.ineq else (r"\le", r"\lt")
        return s.ineq.replace(g, h) if g in s.ineq else s.ineq.replace(h, g)
    opt = lambda u, w: tx("$<u>$ және $<w>$", u=u, w=w)
    region = opt(s1.ineq, s2.ineq)
    opts = [region, opt(vary(s1), s2.ineq)] + ([opt(s1.ineq, s2.ineq.replace(r"\ne", w)) for w in (r"\gt", r"\lt")] if f2 == "div" else [opt(s1.ineq, vary(s2)), opt(s1.ineq, s2.anti)])
    hard = s2 if s2.fn != "root" else s1
    rel = {"root": [r"\ge0", r"\gt0", r"\ne0"], "asin": ["", r"\ge0", r"\ne0"], "div": [r"\ne0", r"\gt0", r"\ge0"]}.get(hard.fn, [r"\gt0", r"\ge0", r"\ne0"])
    asked = [hard.gt + w if w else hard.req for w in rel]
    what = {"inv": r"1/\sqrt{%s}", "div": "1/(%s)", "root": r"\sqrt{%s}", "ln": r"\ln(%s)"}.get(hard.fn, r"\arcsin(%s)") % hard.gt
    bad_, tag1 = bad.fail(G), "бірінші" if bad is s1 else "екінші"
    ys = [Q(j, 2) for j in range(-16, 17)]
    at = (lambda w: (w, c)) if sw else (lambda w: (c, w))
    return Task(
        q=tx("Функцияның анықталу облысын тап. Оның $<A>=<c>$ түзуінің бойындағы бөлігін аралық түрінде жаз."),
        tex="f(x,y)=" + f,
        steps=[
            Step("Әр бөліктің шартын жазамыз", [s1.whole + r":\quad " + s1.req, s2.whole + r":\quad " + s2.req], tx("<w1><w2>", w1=s1.WHY[f1], w2=" " + s2.WHY[f2] if f1 != f2 else " Екінші бөлікке де сол ереже жүреді."),
                 ask=Ask(tx("$<what>$ өрнегі қандай шарт қояды?") if hard.gt[0] != "\\" else "Арксинус қандай шарт қояды?", asked, hard.WHY[hard.fn])),
            Step("Бірінші шарттың аймағын танимыз", [s1.ineq, s1.desc], s1.why),
            Step("Екінші шарттың аймағын танимыз", [s2.ineq, s2.desc], s2.why),
            Step("Екі аймақтың ортақ бөлігін аламыз", rf"D=\{{(x;y):\ {s1.ineq},\ {s2.ineq}\}}", "Формулада екі бөлік бірге тұр: біреуінің мәні жоқ болса, бүкіл функцияның да мәні жоқ. Сондықтан екі шарт бір мезгілде орындалатын нүктелер ғана қалады.",
                 ask=Ask(tx("Шекарадағы нүктелер облысқа кіре ме: <n1> мен <n2>?"), [inc[right]] + [inc[k] for k in nxt], "Қатаң емес теңсіздік шекараны қосады, қатаң теңсіздік қоспайды.")),
            Step(tx("$<A>=<c>$ түзуінің бойындағы бөлігін табамыз"), [t1, t2, rf"{B}\in{T(sec)}"], tx("$<A>=<c>$ болса, екі шартта да тек $<B>$ қалады. Екеуіне де сай мәндер - осы екі жиынның ортақ бөлігі.")),
            Check([rf"P({P[0]};{P[1]}):\quad {s1.show(P)},\quad {s2.show(P)}", rf"Q({G[0]};{G[1]}):\quad {bad.show(G)}"],
                  tx("$P$ нүктесін облыстан алдық: екі шарт та орындалды, функцияның мәні бар. $Q$ нүктесі сыртынан алынды: <bad_>, мәні жоқ. Жақтары мен шекарасы дұрыс таңдалған."), h="Тексереміз: екі нүктені қоямыз"),
        ],
        keys=[Key("choice", a=region, opts=opts, label="Облыс"),
              Key("interval", a=sec, label=tx("$<A>=<c>$ болғанда $<B>$ аралығы"))],
        verify=[([bool(s1.ok(at(w)) and s2.ok(at(w))) for w in ys], [bool(sec.contains(w)) for w in ys]), (s1.ok(P) and s2.ok(P), True), (s1.ok(G) and s2.ok(G), False)])


# ---------------------------------------------------------------- 2
SYRT = {"": lambda g: g, "sqrt": sqrt, "ln": log, "exp": exp, "inv": lambda g: 1 / g}
# сыртқы функция | ішкі өрнек (ratio: алымы, бөлімі) | P0 | түрі | параметрлері | тексеретін нүкте
DENGEY = [
    ("", x**2 + 3*y**2, (3, 1), "ell", (1, 0, 3, 0), (0, -2)),
    ("", x**2 + y**2 - 2*x + 4*y, (4, 2), "circ", (1, -2), (5, 1)),
    ("ln", y - x**2, (2, 7), "pary", (1, 0), (-1, 4)),
    ("", x*y, (-3, 2), "hyp", (0, 0), (6, -1)),
    ("ratio", (y - 1, x + 2), (1, 7), "line", (), (-1, 3)),
    ("sqrt", 14 - x**2 - y**2, (1, 2), "circ", (0, 0), (-2, 1)),
    ("ratio", (y, x**2), (2, 8), "pary", (2, 0), (-1, 2)),
    ("", x**2 - y**2, (3, 1), "hypx", (1, 1), (-3, -1)),
    ("ratio", (x**2 + y**2, x), (2, 4), "circ0", (), (9, 3)),
    ("ln", x**2 + 2*y**2, (2, 1), "ell", (1, 0, 2, 0), (-2, -1)),
    ("exp", x - 2*y, (5, 1), "line", (), (1, -1)),
    ("", x + y**2, (1, 2), "parx", (-1, 0), (4, -1)),
    ("inv", x**2 + y**2, (3, 1), "circ", (0, 0), (-1, 3)),
    ("ln", x*y, (-2, -3), "hyp", (0, 0), (1, 6)),
    ("", 9*x**2 + y**2, (1, 3), "ell", (9, 0, 1, 0), (-1, -3)),
    ("ratio", (x, x**2 + y**2), (2, 2), "circ0", (), (4, 0)),
    ("sqrt", y - 2*x**2, (1, 6), "pary", (2, 0), (-1, 6)),
    ("", y**2 - x**2, (1, 3), "hypy", (1, 1), (-1, -3)),
    ("ratio", (x + y, x - y), (3, 1), "line", (), (-6, -2)),
    ("", x**2 + y**2 + 6*x, (1, 3), "circ", (-3, 0), (0, 4)),
    ("exp", x*y, (2, -1), "hyp", (0, 0), (-1, 2)),
    ("", 2*x**2 + 3*y**2, (3, 2), "ell", (2, 0, 3, 0), (-3, -2)),
    ("", x**2 - 4*x + y, (1, 2), "pary", (-1, 2), (4, -1)),
    ("exp", -x**2 - y**2, (1, -2), "circ", (0, 0), (2, 1)),
    ("ratio", (2*x - y, x + 1), (1, 0), "line", (), (3, 2)),
    ("ln", y**2 - x, (-1, 2), "parx", (1, 0), (4, -3)),
    ("", x**2 - 3*y**2, (3, 1), "hypx", (1, 3), (-3, 1)),
    ("inv", x**2 + 5*y**2, (5, 1), "ell", (1, 0, 5, 0), (-5, -1)),
    ("", x*(y + 2), (1, 1), "hyp", (0, -2), (-3, -3)),
    ("", x**2 + 2*y**2 - 4*x, (4, 2), "ell", (1, 2, 2, 0), (0, 2)),
]
QISYQ = {"circ": "Шеңбер", "circ0": "Шеңбер", "ell": "Эллипс", "pary": "Парабола", "parx": "Парабола", "hyp": "Гипербола", "hypx": "Гипербола", "hypy": "Гипербола", "line": "Түзу"}


def sq(v, h):
    """(x-h)^2 жазуы: (sympy, TeX)."""
    return (v - h) ** 2, T(v ** 2) if h == 0 else tx(r"(<T(v)><s0(-h)>)^2")


@CH.type(
    id="dengey", title="Деңгей сызықтары", level=1, weeks=[36],
    when="Функция мен бір нүкте беріледі де, мәні сол нүктедегідей болатын барлық нүкте ізделеді. Есепте «деңгей сызығы», «мәні бірдей», «картадағы сызық» деген сөздер кездеседі. "
         "Анықталу облысынан айырмасы: мұнда теңсіздік емес, $f(x,y)=C$ теңдеуі шығады, ал жауабы аймақ емес, қисық.",
    plan=["Берілген нүктеде $C=f(x_0,y_0)$ мәнін есепте.", "$f(x,y)=C$ теңдеуін жаз.", "Логарифм, түбір, көрсеткіш не бөлшек болса, одан құтыл.", "Толық квадрат бөліп не $y$-ті өрнектеп, канондық түрге келтір.", "Қисықты танып, басқа бір нүктесін бастапқы функцияға қойып тексер."],
    formulas=[r"f(x,y)=C,\qquad C=f(x_0,y_0)", r"(x-a)^2+(y-b)^2=R^2", r"\frac{x^2}{a^2}+\frac{y^2}{b^2}=1,\qquad \frac{x^2}{a^2}-\frac{y^2}{b^2}=1", r"y=kx^2+m,\qquad xy=m"],
    methods=["Нүктедегі мәнін тауып, функцияны соған теңестіру", "Функцияны нөлге теңестіріп, түбірлерін табу", "Анықталу облысының шекарасын жазу", "Дербес туындыларын есептеп, нүктені қою"],
    trap=Trap([r"x^2+5y^2=20", r"\frac{x^2}{20}+\frac{y^2}{4}=1", Bad(r"a=20,\quad b=4"), r"(20;0):\quad 20^2+5\cdot 0^2=400\ne20"],
              q="$x^2+5y^2=20$ деңгей сызығының жарты осьтері ізделді.", claim=(20, 2 * sqrt(5)),
              why=r"Канондық теңдеуде бөлімдерде жарты осьтердің өздері емес, квадраттары тұрады: $a^2=20$, $b^2=4$. Сондықтан $a=2\sqrt{5}$, $b=2$. Төбесін теңдеуге қойсаң, қате бірден көрінеді: $400\ne20$."))
def dengey(r):
    out, g, P, kind, p, K = DENGEY[(r.v * 11 - 11) % 30]
    a, b = P
    at = {x: a, y: b}
    if out == "ratio":
        num_, den = g
        f, fT = num_ / den, rf"\frac{{{T(num_)}}}{{{T(den)}}}"
        fP = rf"\frac{{{put(num_, at)}}}{{{put(den, at)}}}"
        fK = rf"\frac{{{put(num_, {x: K[0], y: K[1]})}}}{{{put(den, {x: K[0], y: K[1]})}}}"
    else:
        f, gT = SYRT[out](g), T(g) if g != 14 - x**2 - y**2 else "14-x^2-y^2"
        W = {"": "%s", "sqrt": r"\sqrt{%s}", "ln": r"\ln(%s)", "exp": "e^{%s}", "inv": r"\frac{1}{%s}"}[out]
        sub = lambda q: put(g, {x: q[0], y: q[1]}) if g != 14 - x**2 - y**2 else tx(r"14-<q[0]:^>^2-<q[1]:^>^2", q=q)
        fT, fP, fK = W % gT, W % sub(P), W % sub(K)
    C = f.subs(at)
    N = (g.subs(at) if out != "ratio" else None)
    # ---- күрделі түрден құтылу
    line2 = fT + "=" + T(C)
    if out == "ratio":
        flat = [rf"{T(num_)}={T(C * den)}"] if den != x**2 + y**2 else [rf"x^2+y^2={T(num_ / C)}"]
        if kind == "line":
            flat = [rf"{T(num_)}={T(C)}({T(den)})" if C != 1 else rf"{T(num_)}={T(den)}"]
        hw = f"Екі жағын ${T(den)}$ өрнегіне көбейттік. Бөлім нөл болатын нүктеде функцияның мәні жоқ, сондықтан ондай нүкте сызыққа кірмейді."
        if den == x**2 + y**2:
            hw = "Пропорцияның қасиеті: айқастыра көбейттік те, екі жағын коэффициентке бөлдік. $(0;0)$ нүктесінде бөлім нөл, сондықтан ол сызыққа кірмейді."
        hh = "Бөлшектен құтыламыз"
        level = Eq(num_, C * den)
    else:
        level = Eq(g, N)
        hh, hw = {"": ("", ""), "sqrt": ("Түбірден құтыламыз", f"Екі жағы да теріс емес, сондықтан квадраттауға болады: бөтен нүкте қосылмайды. $x$ пен $y$ енді түбірсіз тұр."),
                  "ln": ("Логарифмнен құтыламыз", "Логарифм әр мәнін бір-ақ рет қабылдайды: логарифмдері тең болса, астындағы сандары да тең."),
                  "exp": ("Көрсеткіштерді теңестіреміз", "$e^t$ функциясы тек өседі, бір мәнді екі рет қабылдамайды. Сондықтан дәрежелері тең болса, көрсеткіштері де тең."),
                  "inv": ("Бөлшекті аударамыз", "Алымдары бірдей екі бөлшек тең болса, бөлімдері де тең.")}[out]
        flat = [] if not out else [tx(r"<T(g)>=<N>")]
        if g == 14 - x**2 - y**2:
            flat = [tx(r"14-x^2-y^2=<N>")]
    # ---- канондық түр
    if kind == "circ":
        h, k = p
        R2 = (a - h)**2 + (b - k)**2
        eq, nice = (x - h)**2 + (y - k)**2 - R2, Eq((x - h)**2 + (y - k)**2, R2) if h * k or h == k else Eq(g, C)
        cir = tx(r"<sq(x,h)[1]>+<sq(y,k)[1]>=<R2>")
        if (h, k) != (0, 0):
            add = [w for w in (h, k) if w]
            parts = "+".join(tx(r"(<T(e)>+<w*w>)", e=v**2 - 2*w*v, w=w) if w else T(v**2) for v, w in ((x, h), (y, k)))
            can = [parts + "=" + T(C) + "".join("+" + T(w*w) for w in add), cir]
            why = "Толық квадрат бөлу үшін " + ("$x$-тің" if k == 0 else "екі айнымалының") + " жанындағы коэффициенттің жартысын квадраттап қостық. Теңдік бұзылмауы үшін сол сандар оң жағына да қосылды."
        else:
            can = [cir]
            why = "Айнымалыларды бір жаққа, сандарды екінші жаққа жинадық: координаталардың квадраттарының қосындысы - бас нүктеге дейінгі қашықтықтың квадраты."
            if can == flat:
                can = [rf"x^2+y^2=\left(\sqrt{{{R2}}}\right)^2"]
        desc = tx("Бұл - центрі $(<h>;<k>)$, радиусы $<sqrt(R2)>$ шеңбер.")
        dw = "Шеңбер теңдеуінің оң жағында радиус емес, оның квадраты тұрады, сондықтан түбір аламыз."
        ask = Ask("Шеңбердің радиусы нешеге тең?", [T(sqrt(R2)), T(R2), T(Q(R2, 2))], "Оң жақтағы сан - радиустың квадраты.")
    elif kind == "circ0":
        m = C if out == "ratio" and num_ != x else 1 / C
        h, k, R2 = m / 2, 0, m * m / 4
        eq, nice = x**2 + y**2 - m * x, Eq(x**2 + y**2, m * x)
        can = [tx(r"(x^2<T(-m*x)>+<R2>)+y^2=<R2>"), tx(r"(x-<h>)^2+y^2=<R2>")]
        why = tx("$x$ бар мүшелерді сол жаққа жинап, <R2:ді> екі жағына да қостық: сонда $x$-тің толық квадраты шығады.")
        desc = tx("Бұл - центрі $(<h>;0)$, радиусы $<h>$ шеңбер, одан $(0;0)$ нүктесі алынып тасталған.")
        dw = "Шеңбер бас нүкте арқылы өтеді, бірақ онда функцияның бөлімі нөлге айналады: ол нүкте деңгей сызығына кірмейді."
        ask = Ask("Бас нүкте осы деңгей сызығында жата ма?", ["Жоқ, ол нүктеде функцияның мәні жоқ", "Иә, шеңбер сол нүктеден өтеді", "Иә, онда функция нөлге тең"], "Теңдеуді көбейтпей тұрып бөлімге қара: $(0;0)$ нүктесінде ол нөл.")
    elif kind == "ell":
        A, h, B, k = p
        M = A * (a - h)**2 + B * (b - k)**2
        eq, nice = A * (x - h)**2 + B * (y - k)**2 - M, Eq(A * (x - h)**2 + B * (y - k)**2, M) if h == 0 else Eq(g, C)
        A2, B2 = Q(M, A), Q(M, B)
        can = [rf"\frac{{{sq(x, h)[1]}}}{{{A2}}}+\frac{{{sq(y, k)[1]}}}{{{B2}}}=1"]
        if h:
            can = [tx(r"(x^2<T(-2*h*x)>+<h*h>)+<B*y**2>=<C>+<h*h>"), tx(r"<sq(x,h)[1]>+<B*y**2>=<M>")] + can
        why = (tx("Алдымен $x$-тің толық квадратын бөлдік, ол үшін екі жағына да <h*h:ді> қостық. Содан кейін <M:ге> бөлдік: оң жағында 1 тұруы керек.") if h
               else tx("Екі жағын да <M:ге> бөлдік: оң жағында 1 тұрса, бөлімдерінен жарты осьтердің квадраттары оқылады."))
        desc = tx(r"Бұл - центрі $(<h>;<k>)$, жарты осьтері $Ox$ бойымен $<sqrt(A2)>$, $Oy$ бойымен $<sqrt(B2)>$ болатын эллипс.")
        dw = "Екі квадраттың да таңбасы оң, бірақ бөлімдері әртүрлі: шеңбер бір бағытта көбірек созылған."
        ask = Ask("Жарты осьтері қандай ($Ox$ бойымен; $Oy$ бойымен)?", [tx(r"<sqrt(A2)>;\ <sqrt(B2)>"), tx(r"<A2>;\ <B2>"), tx(r"<sqrt(B2)>;\ <sqrt(A2)>")], "Бөлімдерде жарты осьтердің квадраттары тұр: $x^2$-тың астындағысы $Ox$ бойымен, $y^2$-тың астындағысы $Oy$ бойымен.")
    elif kind in ("pary", "parx"):
        c0, h = p
        w, o_ = (y, x) if kind == "pary" else (x, y)
        W0, O0 = (b, a) if kind == "pary" else (a, b)
        m = W0 - c0 * (O0 - h)**2
        rhs = c0 * (o_ - h)**2 + m
        eq, nice = w - rhs, Eq(w, rhs)
        full = T(expand(rhs))
        can = [f"{T(w)}={full}"]
        if h:
            can += [tx(r"<T(w)>=-(<T(o_**2 - 2*h*o_)>+<h*h>)+<h*h><s0(m-h*h)>"), rf"{T(w)}={T(m)}-{sq(o_, h)[1]}"]
        why = ("$y$-ті жалғыз қалдырдық та, толық квадрат бөлдік: сонда параболаның төбесі бірден көрінеді." if h else tx("$<w>$ бірінші дәрежеде, $<o_>$ екінші дәрежеде: $<w>$ жалғыз қалса, параболаның үйреншікті теңдеуі шығады."))
        side = {("pary", True): "жоғары", ("pary", False): "төмен", ("parx", True): "оңға", ("parx", False): "солға"}[kind, c0 > 0]
        top = (h, m) if kind == "pary" else (m, h)
        end = "; төбесінің өзі сызыққа кірмейді" if out == "ratio" else ""
        desc = tx("Бұл - төбесі $(<top[0]>;<top[1]>)$ нүктесінде жатқан, тармақтары <side> қараған парабола<end>.")
        sg, ud = ("оң", "артады") if c0 > 0 else ("теріс", "кемиді")
        dw = tx("Квадраты бар айнымалы - $<o_>$, оның коэффициенті <sg>: төбеден алыстаған сайын $<w>$ <ud>, сондықтан тармақтары <side> кетеді.")
        ask = Ask("Параболаның тармақтары қай жаққа қарайды?", [side.capitalize()] + [q.capitalize() for q in ("жоғары", "оңға", "төмен", "солға") if q != side][:2], "Қай айнымалы бірінші дәрежеде тұрғанына және квадраттың таңбасына қара.")
    elif kind == "hyp":
        _, k = p
        m = a * (b - k)
        eq, nice = x * (y - k) - m, Eq(g, C) if k else Eq(x * y, m)
        can = [tx(r"y=<S(m)/x><s0(k)>")]
        why = "$x=0$ бұл теңдеуді қанағаттандырмайды (сол жағы нөл болып кетеді), сондықтан екі жағын $x$-ке бөлуге болады."
        q13 = "бірінші және үшінші" if m > 0 else "екінші және төртінші"
        sg, eq_ = ("оң", "бірдей") if m > 0 else ("теріс", "әртүрлі")
        desc = tx("Бұл - асимптоталары $x=0$ және $y=0$ болатын гипербола, тармақтары <q13> ширектерде.") if k == 0 else tx("Бұл - асимптоталары $x=0$ және $y=<k>$ болатын гипербола.")
        dw = (tx("Көбейтінді <sg>, демек $x$ пен $y$-тің таңбалары <eq_>: тармақтардың қай ширекте жатқаны осыдан шығады.") if k == 0
              else "Кәдімгі $y=3/x$ гиперболасынан $2$ азайтылған: қисық екі бірлік төмен жылжиды, асимптотасы да бірге түседі.")
        ask = (Ask("Гиперболаның тармақтары қай ширектерде жатыр?", [q13.capitalize(), ("Екінші және төртінші" if m > 0 else "Бірінші және үшінші"), "Бірінші және екінші"], "Көбейтіндінің таңбасына қара: ол $x$ пен $y$-тің таңбалары бірдей не әртүрлі екенін айтады.") if k == 0
               else Ask("Горизонталь асимптотасы қайсы?", ["y=-2", "y=0", "y=2"], "$x$ шексіз өскенде $3/x$ нөлге ұмтылады да, $y$-тің мәні $-2$-ге жақындайды."))
    elif kind in ("hypx", "hypy"):
        A, B = p
        M = abs(A * a * a - B * b * b)
        s_ = 1 if kind == "hypx" else -1
        eq, nice = s_ * (A * x**2 - B * y**2) - M, Eq(s_ * (A * x**2 - B * y**2), M)
        u_, v_, U, V = (x, y, Q(M, A), Q(M, B)) if kind == "hypx" else (y, x, Q(M, B), Q(M, A))
        can = [rf"\frac{{{T(u_)}^2}}{{{U}}}-\frac{{{T(v_)}^2}}{{{V}}}=1"]
        why = tx("Екі жағын да <M:ге> бөлдік. Квадраттардың алдында әртүрлі таңба тұр: бұл эллипс емес, гипербола.")
        ax = "Ox" if kind == "hypx" else "Oy"
        tops = rf"(\pm {T(sqrt(U))};0)" if kind == "hypx" else rf"(0;\pm {T(sqrt(U))})"
        k2 = V / U if kind == "hypx" else U / V             # асимптотаның бұрыштық коэффициентінің квадраты
        asy = tx(r"y=\pm <sqrt(k2)*x>") if k2 >= 1 else tx(r"x=\pm <sqrt(1/k2)*y>")
        desc = tx("Бұл - төбелері $<tops>$ нүктелерінде, асимптоталары $<asy>$ болатын гипербола.")
        dw = tx("Оң таңбалы квадрат - $<u_>^2$, сондықтан қисық $<ax>$ осін қияды; екінші осьпен ортақ нүктесі жоқ.")
        other = "Oy" if ax == "Ox" else "Ox"
        ask = Ask("Бұл гипербола қай осьті қияды?", [tx("Тек $<ax>$ осін"), tx("Тек $<other>$ осін"), "Екі осьті де"], tx("$<v_>=0$ қойсақ, шешімі бар; $<u_>=0$ қойсақ, сол жағы теріс болып қалады."))
    else:
        sol = solve(level, y)[0]
        eq, nice = y - sol, Eq(x, solve(level, x)[0]) if out == "ratio" and sol.subs(x, 0) == 0 else Eq(g, N) if out == "exp" else Eq(y, expand(sol))
        can = [f"y={T(expand(sol))}"]
        why = "$x$ пен $y$ тек бірінші дәрежеде қалды. $y$-ті өрнектесек, түзудің үйреншікті теңдеуі шығады."
        s1_ = diff(sol, x)
        no = solve([Eq(den, 0), Eq(num_, 0)], [x, y]) if out == "ratio" else None
        k_ = inl(s1_)
        if no and no[x] == no[y] == 0:
            desc = tx("Бұл - бұрыштық коэффициенті $<k_>$, бас нүктеге қарай тартылған түзу, бірақ $(0;0)$ нүктесінің өзі оған кірмейді.")
        elif no:
            desc = tx("Бұл - бұрыштық коэффициенті $<k_>$, $Oy$ осін $(0;<sol.subs(x,0)>)$ нүктесінде қиятын түзу; $(<no[x]>;<no[y]>)$ нүктесі оған кірмейді.")
        else:
            desc = tx("Бұл - бұрыштық коэффициенті $<k_>$, $x=<solve(level,x)[0].subs(y,0)>$ нүктесінде $Ox$ осін қиятын түзу.")
        dw = "Алынып тасталған нүктеде бөлім де, алым да нөлге айналады: функцияның ол жерде мәні жоқ." if no else "Деңгей сызықтарының бәрі параллель түзулер: $C$ өзгерсе, түзу тек жылжиды."
        wrong = [w for w in (-s1_, 1 / s1_, -1 / s1_, 2 * s1_) if w != s1_]
        ask = Ask("Бұл түзудің бұрыштық коэффициенті нешеге тең?", [T(s1_)] + [T(w) for w in list(dict.fromkeys(wrong))[:2]], "$y=kx+b$ түріндегі $x$-тің коэффициентіне қара.")
    ans = flat[-1] if flat else line2
    steps = [
        Step("$P_0$ нүктесіндегі мәнін табамыз", tx(r"C=f(<a>;<b>)=<fP>=<C>"), "Деңгей сызығындағы нүктелердің бәрінде функцияның мәні бірдей. $P_0$ сол сызықта жатуы керек, сондықтан ортақ мәнді дәл осы нүкте береді."),
        Step("Функцияны осы мәнге теңестіреміз", line2, "$z=f(x,y)$ бетін $z=C$ биіктігінде көлденең қиямыз. Қимадағы нүктелердің $x$ пен $y$-і осы теңдеуді қанағаттандырады.",
             ask=Ask("Деңгей сызығының теңдеуі қайсы?", [line2, fT + "=0", tx("z=<C>")], "$f(x,y)=0$ - басқа деңгейдің сызығы, ал $z=C$ - кеңістіктегі көлденең жазықтық.")),
    ]
    if flat:
        steps.append(Step(hh, flat, hw))
    if not (flat and can == flat):
        steps.append(Step("Канондық түрге келтіреміз" if kind not in ("line", "pary", "parx", "hyp") else "$x$-ті өрнектейміз" if kind == "parx" else "$y$-ті өрнектейміз", can, why))
    steps += [
        Step("Қисықты танып, негізгі өлшемдерін оқимыз", desc, dw, ask=ask),
        Check(tx(r"f(<K[0]>;<K[1]>)=<fK>=<C>", K=K), tx("$(<K[0]>;<K[1]>)$ нүктесін табылған теңдеу бойынша алдық: ол да сызықта жатыр. Бастапқы функцияда да мәні $C$ шықты, демек түрлендіргенде қателеспедік.", K=K), h="Тексереміз: сызықтың басқа нүктесі"),
    ]
    names = ["Шеңбер", "Эллипс", "Парабола", "Гипербола", "Түзу"]
    right = QISYQ[kind]
    near = {"Шеңбер": ["Эллипс", "Парабола", "Гипербола"], "Эллипс": ["Шеңбер", "Гипербола", "Парабола"], "Парабола": ["Гипербола", "Түзу", "Шеңбер"], "Гипербола": ["Эллипс", "Парабола", "Түзу"], "Түзу": ["Парабола", "Гипербола", "Шеңбер"]}[right]
    return Task(
        q=tx("Функцияның $P_0(<a>;<b>)$ нүктесінен өтетін деңгей сызығын тап: теңдеуін жаз да, қандай қисық екенін анықта."), tex="f(x,y)=" + fT, steps=steps,
        keys=[Key("num", a=C, label="$C$"), Key("eq", a=nice, vars=[x, y], label="Деңгей сызығының теңдеуі"), Key("choice", a=right, opts=[right] + near, label="Қисықтың түрі")],
        verify=[(f.subs({x: K[0], y: K[1]}), C), (eq.subs(at), 0), (eq.subs({x: K[0], y: K[1]}), 0)] + [(simplify(level.lhs - level.rhs).subs({x: w}) / eq.subs({x: w}), (simplify((level.lhs - level.rhs) / eq)).subs({x: w}), {y: (1, 2)}) for w in (Q(7, 3),)])


# ---------------------------------------------------------------- 3
def pl(es, sep="+"):
    """Мүшелерді берілген ретпен қосып жазу: [x^3y^2, -4xy, 2y] -> x^3y^2-4xy+2y; 0 мүшелері қалады."""
    out = ""
    for e in es:
        s = T(e)
        out += s if not out or s[0] == "-" else sep + s
    return out


SYRTQY = {"ln": (log, lambda w: rf"\ln({w})", lambda w: rf"\frac{{1}}{{{w}}}", "Логарифмнің туындысы - бірді астындағы өрнекке бөлгені"),
          "sqrt": (sqrt, lambda w: rf"\sqrt{{{w}}}", lambda w: rf"\frac{{1}}{{2\sqrt{{{w}}}}}", "Түбірдің туындысында сол түбір екі еселеніп, бөлімге түседі"),
          "atan": (atan, lambda w: rf"\arctan({w})" if "frac" not in w else rf"\arctan{w}", lambda w: rf"\frac{{1}}{{1+{w}^2}}" if w == "u" else rf"\frac{{1}}{{1+({w})^2}}" if "frac" not in w else rf"\frac{{1}}{{1+\left({w}\right)^2}}", "Арктангенстің туындысында бөлімде бір мен аргументтің квадраты тұрады"),
          "exp": (exp, lambda w: f"e^{{{w}}}", lambda w: f"e^{{{w}}}" if w != "u" else "e^u", "Көрсеткіштік функцияның туындысы өзіне тең"),
          "sin": (sin, lambda w: rf"\sin({w})", lambda w: rf"\cos({w})" if w != "u" else r"\cos u", "Синустың туындысы - косинус, аргументі өзгермейді"),
          "cos": (cos, lambda w: rf"\cos({w})", lambda w: rf"-\sin({w})" if w != "u" else r"-\sin u", "Косинустың туындысы - минус синус, аргументі өзгермейді"),
          "inv": (lambda w: 1 / w, lambda w: rf"\frac{{1}}{{{w}}}", lambda w: rf"-\frac{{1}}{{({w})^2}}" if w != "u" else r"-\frac{1}{u^2}", "$1/u$ бөлшегінің туындысы теріс, бөлімі квадратталады"),
          "p3": (lambda w: w ** 3, lambda w: rf"({w})^3", lambda w: rf"3({w})^2" if w != "u" else "3u^2", "Дәреженің туындысы: көрсеткіш алдына шығады, дәреже бірге кемиді"),
          "p4": (lambda w: w ** 4, lambda w: rf"({w})^4", lambda w: rf"4({w})^3" if w != "u" else "4u^3", "Дәреженің туындысы: көрсеткіш алдына шығады, дәреже бірге кемиді")}
DERBES = [
    ("sum", [x**3*y**2, -4*x*y, 2*y], (1, 2)), ("fn", "ln", x**2 - 2*y, (3, 4)), ("quo", 2*x - y, x + y, (1, 2)), ("sum", [x*sqrt(y), y/x], (-2, 4)),
    ("mul", x, "exp", x*y, (2, 0)), ("fn", "sqrt", x**2 + 5*y**2, (2, 1)), ("sum", [2*x**2*y, -x*y**3, 5*x], (2, 1)), ("fn", "atan", y/x, (1, 2)),
    ("pow", 1, (2, 3)), ("fn", "p4", x**2*y - 3, (2, 1)), ("sum", [x*log(y), y**2], (4, 2)), ("quo", x*y, x + y, (1, 2)),
    ("fn", "sin", x*y, (1, pi)), ("mul", y, "ln", x + y**2, (0, 1)), ("sum", [x**2/y, -3*y**2], (4, 2)), ("fn", "exp", x**2 - y, (1, 1)),
    ("quo", x**2, x - y, (2, 1)), ("fn", "sqrt", x**3 + 2*y, (2, 4)), ("sum", [x**2*exp(y), -3*x*y], (-1, 0)), ("fn", "inv", x**2 + y**2, (1, -1)),
    ("mul", x + y, "exp", x - y, (1, 1)), ("fn", "ln", x*y + y**2, (1, 2)), ("sum", [y**3, -2*x*y**2, 6/x], (-1, 2)), ("quo", y**2, x - 2*y, (4, 1)),
    ("fn", "atan", x*y, (1, -1)), ("pow", 2, (2, 1)), ("fn", "p3", 2*x - y**2, (1, 1)), ("mul", x, "sqrt", x + y**2, (3, 1)),
    ("fn", "cos", x**2*y, (1, pi/2)), ("quo", x, x**2 + y**2, (1, 2)),
]


@CH.type(
    id="derbes", title="Дербес туындылар және нүктедегі мәні", level=1, weeks=[37],
    when=r"Екі айнымалы функция беріліп, $f_x$ пен $f_y$ не олардың бір нүктедегі мәні сұралады. Белгісі: $\partial f/\partial x$ таңбасы, «$x$ бойынша туынды», «$y$ бекітілген» деген сөздер. "
         "Күрделі функциядан айырмасы: мұнда $x$ пен $y$ бір-біріне де, үшінші айнымалыға да тәуелді емес.",
    plan=["$f_x$ үшін $y$-ті тұрақты сан деп сана да, $x$ бойынша кәдімгі туындыны тап.", "$f_y$ үшін керісінше: $x$ тұрақты, $y$ айнымалы.", "Қосынды, көбейтінді, бөлінді не күрделі функция екенін көріп, соның ережесін қолдан.", "Нүктенің координаталарын дайын туындыға қой.", "Нүктеден $0{,}01$-ге жылжып, өзгеру жылдамдығымен салыстыр."],
    formulas=[r"f_x=\lim_{h\to0}\frac{f(x+h,y)-f(x,y)}{h}", r"(uv)_x=u_xv+uv_x,\qquad \left(\frac{u}{v}\right)_x=\frac{u_xv-uv_x}{v^2}", r"(F(u))_x=F'(u)\cdot u_x"],
    methods=["Бір айнымалыны бекітіп, екіншісі бойынша туындылау", "$x$ пен $y$ бойынша бірден туындылап, көбейту", "Алдымен нүктені қойып, содан кейін туындылау", "Функцияны $y$-ке бөліп, $x$-ті өрнектеу"],
    trap=Trap([r"f(x,y)=x^2y^3", Bad(r"f_x=2x\cdot 3y^2=6xy^2"), r"f_x(1;2)=6\cdot 1\cdot 2^2=24"], q="$f(x,y)=x^2y^3$ үшін $f_x(1;2)$ ізделді.", claim=(24, 16),
              why="Екі көбейткіш те туындыланып кеткен. $x$ бойынша туындылағанда $y^3$ - тұрақты коэффициент, ол орнында қалады: $f_x=2xy^3$, мәні $16$. Белгісі: $f_x$-те $y$-тің дәрежесі функциядағыдай болып қалуы керек."))
def derbes(r):
    row = DERBES[(r.v * 7 - 7) % 30]
    kind, P = row[0], row[-1]
    a, b = map(S, P)
    at = {x: a, y: b}
    box = {x: (2, 4), y: (1, 2)} if kind == "fn" and row[1] == "sqrt" else {x: (a + Q(1, 5), a + 2), y: (b + Q(1, 5), b + 1)}
    if kind == "sum":
        ts = row[1]
        f, fT = sum(ts), pl(ts)
        fx, fy = diff(f, x), diff(f, y)
        big = [q for q in ts if q.has(x) and q.has(y)][0]

        def one(v, w, fv):
            ds, flat = [diff(q, v) for q in ts], [q for q in ts if not q.has(v)]
            co, rest = big.as_independent(v)
            B_ = inl(big)
            why = "$<w>$-ті сан деп ойла: $<B_>$ мүшесінде $<co>$ коэффициент болып орнында қалады, тек $<rest>$ туындыланады."
            why = tx(why + " $<inl(flat[0])>$ мүшесінде $<v>$ жоқ, сондықтан оның туындысы нөл.", w=w, v=v, co=inl(co), rest=inl(rest)) if flat else tx(why, w=w, v=v, co=inl(co), rest=inl(rest))
            par = [rf"\left({T(q)}\right)_{v}={T(d)}" if "frac" in T(q) else f"({T(q)})_{v}={T(d)}" for q, d in zip(ts, ds)]
            return Step(tx("$<v>$ бойынша туындылаймыз, $<w>$ тұрақты", v=v, w=w), [r",\quad ".join(par), f"f_{v}={pl([d for d in ds if d != 0])}"], why)
        steps = [one(x, y, fx), one(y, x, fy)]
        steps[0].ask = Ask(tx("$x$ бойынша туындылағанда $<inl(big)>$ мүшесінен не шығады?"), [T(w) for w in dict.fromkeys([diff(big, x), diff(big, y), diff(big, x, y)])], "Тек $x$ бар көбейткіш туындыланады, $y$ бар көбейткіш коэффициент болып тұра береді.")
    elif kind == "fn":
        F, wrap, dF, rule = SYRTQY[row[1]]
        u_ = row[2]
        f, uT = F(u_), T(u_)
        fT = wrap(uT)
        ux, uy = diff(u_, x), diff(u_, y)
        fx, fy = (simplify(diff(f, v)) if row[1] == "atan" else diff(f, v) for v in (x, y))
        fu = {"ln": r"\ln u", "sqrt": r"\sqrt{u}", "atan": r"\arctan u", "exp": "e^u", "sin": r"\sin u", "cos": r"\cos u", "inv": r"\frac{1}{u}", "p3": "u^3", "p4": "u^4"}[row[1]]
        by = lambda d: r"\cdot " + (T(d) if T(d)[0] != "-" else rf"\left({T(d)}\right)" if "frac" in T(d) else f"({T(d)})")
        steps = [Step("Ішкі функцияны бөліп аламыз", [tx(r"f=<fu>,\quad u=<u_>"), tx(r"u_x=<ux>,\quad u_y=<uy>")],
                      "Функция екі қабатты: сыртқысы $u$-ға, ал $u$ өзі $x$ пен $y$-ке тәуелді. Ішкі туындыларды алдын ала жазып қойсақ, тізбектік ережедегі көбейткіш ұмытылмайды.",
                      ask=Ask("Ішкі функцияның $y$ бойынша туындысы қандай?", [T(w) for w in dict.fromkeys([uy, ux, ux + uy])], "$y$ бойынша туындылағанда $x$ бар мүшелер мен көбейткіштер тұрақты сан ретінде қалады.")),
                 Step("$f_x$ туындысын тізбектік ережемен табамыз", [rf"f_x={dF('u')}\cdot u_x={dF(uT)}{by(ux)}", tx("f_x=<fx>")], tx("<rule>. Оны ішкі туынды $u_x$-ке көбейтеміз, өйткені $x$ функцияға $u$ арқылы ғана әсер етеді.")),
                 Step("$f_y$ туындысын дәл солай табамыз", [rf"f_y={dF('u')}\cdot u_y={dF(uT)}{by(uy)}", tx("f_y=<fy>")], "Сыртқы туынды сол күйі қалады, тек ішкі көбейткіш ауысады: енді $y$ бойынша жылжимыз, сондықтан $u_x$ емес, $u_y$ керек.")]
    elif kind == "mul":
        p, o, u_ = row[1], row[2], row[3]
        F, wrap, dF, rule = SYRTQY[o]
        g, uT = F(u_), T(u_)
        gT, pT, f = wrap(uT), f"({T(p)})" if p.is_Add else T(p), p * g
        fT = pT + gT
        fx, fy = (factor(simplify(diff(f, v) / g)) * g if o == "exp" else diff(f, v) for v in (x, y))

        def prod(v, w, fv):
            du = diff(u_, v)
            tail = "" if du == 1 else r"\cdot " + (T(du) if T(du)[0] != "-" else f"({T(du)})")
            if not p.has(v):
                return Step(tx("$<v>$ бойынша туындылаймыз, $<w>$ тұрақты", v=v, w=w), [rf"f_{v}={pT}\cdot ({gT})_{v}={pT}\cdot {dF(uT)}{tail}", tx("f_<v>=<fv>", v=v, fv=fv)],
                            tx("Алдындағы $<pT>$ көбейткішінде $<v>$ жоқ, сондықтан ол тұрақты сан сияқты шетте тұра береді. Тек екінші көбейткіш тізбектік ережемен туындыланады.", v=v))
            return Step(tx("$<v>$ бойынша туындылаймыз, $<w>$ тұрақты", v=v, w=w), [rf"f_{v}=({T(p)})_{v}\cdot {gT}+{pT}\cdot ({gT})_{v}", rf"({T(p)})_{v}=1,\quad ({gT})_{v}={dF(uT)}{tail}", tx("f_<v>=<fv>", v=v, fv=fv)],
                        tx("Екі көбейткіште де $<v>$ бар, сондықтан көбейтінді ережесі керек: бірін туындылағанда екіншісі өзгеріссіз қалады. Күрделі көбейткіштің өз ішкі туындысы да қосылады.", v=v))
        steps = [prod(x, y, fx), prod(y, x, fy)]
        steps[0].ask = Ask("$f_x$ үшін көбейтінді ережесі керек пе?", ["Иә, екі көбейткіште де $x$ бар", "Жоқ, тек біріншісінде $x$ бар", "Жоқ, тек екіншісінде $x$ бар"] if p.has(x) else ["Жоқ, $x$ тек екінші көбейткіште бар", "Иә, екі көбейткіште де $x$ бар", "Жоқ, $x$ тек бірінші көбейткіште бар"], "Әр көбейткіште $x$ бар-жоғын қара: жоқ болса, ол коэффициент қана.")
    elif kind == "quo":
        p, d = row[1], row[2]
        f, fT = p / d, tx(r"\frac{<p>}{<d>}")
        br = lambda e: f"({T(e)})" if e.is_Add or T(e)[0] == "-" else T(e)
        fx, fy = (expand(p.diff(v) * d - p * d.diff(v)) / d ** 2 for v in (x, y))
        rule = "Бөліндінің ережесі: алымының туындысын бөлімге, алымын бөлімінің туындысына көбейтіп, біріншісінен екіншісін азайтамыз."
        quo = lambda v, fv: [rf"f_{v}=\frac{{{br(diff(p, v))}\cdot ({T(d)})-{br(p)}\cdot {br(diff(d, v))}}}{{({T(d)})^2}}", tx("f_<v>=<fv>", v=v, fv=fv)]
        steps = [Step("$x$ бойынша туындылаймыз, $y$ тұрақты", quo(x, fx), tx("<rule> Мұнда $(<p>)_x=<diff(p,x)>$, $(<d>)_x=<diff(d,x)>$."),
                      ask=Ask("Бөлшектің туындысында алымы қалай құралады?", ["u_xv-uv_x", "u_xv+uv_x", "uv_x-u_xv"], "Алдымен алымы туындыланады, ортасында минус тұрады: реті ауысса, таңбасы да ауысады.")),
                 Step("$y$ бойынша туындылаймыз, $x$ тұрақты", quo(y, fy), tx("Ереже сол, бірақ ішкі туындылар басқа: енді $(<p>)_y=<diff(p,y)>$, $(<d>)_y=<diff(d,y)>$."))]
    else:
        m = row[1]
        w = m * y
        f, fT = x ** w, tx("x^{<w>}")
        fx, fy = w * x ** (w - 1), m * x ** w * log(x)
        steps = [Step("$x$ бойынша туындылаймыз, $y$ тұрақты", tx("f_x=<w>x^{<w>-1}"), tx("$y$ бекітілсе, $x^{<w>}$ - кәдімгі дәрежелік функция, мысалы $x^3$ сияқты. Көрсеткіш алдына шығады, дәреже бірге кемиді.")),
                 Step("$y$ бойынша туындылаймыз, $x$ тұрақты", tx(r"f_y=x^{<w>}\ln x") if m == 1 else tx(r"f_y=x^{<w>}\ln x\cdot (<w>)_y=<m>x^{<w>}\ln x"), "Енді айнымалы көрсеткіште тұр, ал негізі тұрақты: бұл $3^y$ сияқты көрсеткіштік функция. Оның туындысында негізінің логарифмі пайда болады.",
                      ask=Ask(tx("$x^{<w>}$ функциясын $y$ бойынша қай ережемен туындылаймыз?"), ["Көрсеткіштік функцияның ережесімен", "Дәрежелік функцияның ережесімен", "Екі ереженің қосындысымен"], "$y$ бойынша туындылағанда негіз тұрақты, көрсеткіш өзгереді, яғни функция көрсеткіштік."))]
    vx, vy = fx.subs(at), fy.subs(at)
    val = lambda n, e, v: (lambda w: tx("f_<n>(<a>;<b>)=<w>", n=n) + ("" if w == T(v) else "=" + T(v)))(put(e, {x: a, y: b}))
    steps.append(Step("Нүктенің координаталарын қоямыз", [val("x", fx, vx), val("y", fy, vy)], "Туынды алдымен жалпы түрінде табылды, сан содан кейін ғана қойылды. Нүктені ертерек қойсақ, функция тұрақты санға айналып, туындысы нөл болып шығар еді."))
    say = lambda v: inl(v) if v.is_Rational else rf"{T(v)}\approx {dec(v, 3)}"
    P2 = {v: {pi: Q("3.1416"), pi / 2: Q("1.5708")}.get(w, w) for v, w in at.items()}
    steps.append(Check([slope("f", f, P2, x), slope("f", f, P2, y)], tx("Нүктеден екі жаққа $0{,}01$-ге жылжып, функцияның өзгерісін жолдың ұзындығына бөлдік: туындының анықтамасы осы. Шыққан сандар $<say(vx)>$ және $<say(vy)>$ мәндеріне жуық."),
                       h="Тексереміз: өзгеру жылдамдығын санаймыз"))
    return Task(q=tx("Функцияның дербес туындыларын тап және олардың $P_0(<a>;<inl(b)>)$ нүктесіндегі мәндерін есепте."), tex="f(x,y)=" + fT, steps=steps,
                keys=[Key("expr", a=fx, vars=[x, y], label="$f_x$", dom=box), Key("expr", a=fy, vars=[x, y], label="$f_y$", dom=box),
                      Key("num", a=vx, label=tx("$f_x(<a>;<inl(b)>)$")), Key("num", a=vy, label=tx("$f_y(<a>;<inl(b)>)$"))],
                verify=[(diff(f, x), fx, box), (diff(f, y), fy, box), (diff(f, x).subs(at), vx), (diff(f, y).subs(at), vy)])


# ---------------------------------------------------------------- 4
_EE = re.compile(r"e\^(?:\{[^{}]*\}|[a-z0-9])e\^")


def nice(e, fact=False):
    """Туындының ең қысқа дұрыс жазуы; көпмүше жіктелмейді (fact=True болса, жіктеледі), e^{u} екіге бөлінбейді."""
    ex = [q for q in e.atoms(exp) if q.args[0].is_Add]
    if len(ex) == 1:
        return factor(expand(simplify(e / ex[0]))) * ex[0]
    if e.is_polynomial(x, y):
        return factor(e) if fact else expand(e)
    up, dn = factor(simplify(e)).as_numer_denom()
    cand = [e, expand(e), expand(up) / dn, factor(e), factor(simplify(e))]
    return min((q for q in cand if not _EE.search(T(q))), key=lambda q: len(T(q)))


def tz(e, v, fact=False):
    """Туынды: мүшелеп алынса, сол күйінде; ережемен алынса, ықшамдалған."""
    d = diff(e, v)
    return d if mid(e, v)[1] == "sum" and not fact else nice(d, fact)


EKINSHI = [
    (x**3*y**2 - 2*x*y**3 + 4*x, (1, 2)), (exp(x*y), (2, 1)), (y**2/x, (2, 3)), (log(x + 2*y), (1, 1)), (x**2*exp(y) - y*exp(x), (0, 2)), (x/(x + y), (1, 1)),
    (sin(2*x + y), (0, pi/2)), (x*log(y) - y*log(x), (2, 3)), ((2*x - y)**4, (1, 1)), (x*y*exp(x), (1, 2)), (sqrt(x + 2*y), (2, 1)), (x**2*y**4 - 5*x*y + 3*y**2, (1, -1)),
    (x**y, (1, 3)), (y*cos(x) + x*cos(y), (pi/2, 0)), (1/(x + 3*y), (-1, 1)), (exp(x**2 - y), (1, 1)), (x**2*sqrt(y), (3, 4)), (x*log(x + y), (2, -1)),
    (x*sin(y) + y**2, (2, 0)), ((x - y)/(x + y), (2, -1)), (exp(2*x - 3*y), (3, 2)), (x**4 - 3*x**2*y**2 + y**4, (1, 2)), (log(x**2 + y), (1, 1)), (sin(x)*cos(2*y), (0, pi/4)),
    (x**3/y**2, (2, -1)), (sin(x*y), (1, pi)), ((x**2 + y)**3, (1, -2)), (log(x) + 3*log(y), (2, 3)), (x*exp(-2*y) + x**3, (1, 0)), (atan(y/x), (1, 2)),
]
EREZHE = {"chain": "Күрделі көбейткіш бар, сондықтан тізбектік ереже керек: сыртқы туынды ішкі өрнектің туындысына көбейтіледі.",
          "prod": "Айнымалы екі көбейткіште де бар, сондықтан көбейтінді ережесінің екі қосылғышы да керек: біреуі түсіп қалса, жауап бұзылады.",
          "neg": "Бөлімін теріс көрсеткішті дәреже деп қара: көрсеткіш минусымен алдына шығады, бөлімнің дәрежесі артады, ішкі өрнектің туындысы көбейткіш болып қосылады.",
          "quot": "Айнымалы бөлшектің алымында да, бөлімінде де бар: бөлінді ережесі керек, ортасындағы минус пен бөлімнің квадратын ұмытпа."}


def tuyndy(nm, e, v, res):
    """Туынды жолдары: nm=(e)_v=ықшамдалмаған, nm=жауап. Қайтарады: (жолдар, ереже, көбейткіштер)."""
    m, rule, who = mid(e, v)
    head = f"{nm}=" + (f"({T(e)})_{v}" if "frac" not in T(e) else rf"\left({T(e)}\right)_{v}")
    if m is None or rule == "sum" or m == T(res):
        return [f"{head}={T(res)}"], rule, who
    return [f"{head}={m}", f"{nm}={T(res)}"], rule, who


@CH.type(
    id="ekinshi", title="Екінші ретті және аралас туындылар", level=2, weeks=[37],
    when=r"$f_{xx}$, $f_{xy}$, $f_{yy}$ таңбаларының бірі не «екінші ретті», «аралас» деген сөз кездеседі. Бірінші ретті туындыдан айырмасы: туындылау екі рет, қатарынан жүреді, екінші ретінде дайын $f_x$ пен $f_y$ қайта туындыланады.",
    plan=["Алдымен $f_x$ пен $f_y$-ті тауып, ықшамда.", "$f_x$-ті тағы $x$ бойынша туындылап, $f_{xx}$-ті тап.", "$f_y$-ті тағы $y$ бойынша туындылап, $f_{yy}$-ті тап.", "$f_x$-ті $y$ бойынша туындылап, $f_{xy}$-ті тап.", "$f_y$-ті $x$ бойынша туындыла: $f_{yx}$ сол өрнек болып шығуы керек."],
    formulas=[r"f_{xx}=(f_x)_x,\qquad f_{yy}=(f_y)_y", r"f_{xy}=(f_x)_y,\qquad f_{yx}=(f_y)_x", r"f_{xy}=f_{yx}"],
    methods=["Дайын $f_x$ пен $f_y$ функцияларын қайта туындылау", "$f_x$ пен $f_y$-ті бір-біріне көбейту", "$f_x$-тің квадратын алу", "Толық дифференциалды квадраттау"],
    trap=Trap([r"f(x,y)=e^{xy}", r"f_x=ye^{xy}", Bad(r"f_{xy}=y\cdot xe^{xy}=xye^{xy}"), r"f_{xy}(0;0)=0\cdot 0\cdot e^{0}=0"], q="$f(x,y)=e^{xy}$ үшін $f_{xy}(0;0)$ ізделді.", claim=(0, 1),
              why=r"$f_x=ye^{xy}$ ішінде $y$ екі жерде тұр: алдында да, көрсеткіште де. Мұнда тек көрсеткіш туындыланып, $1\cdot e^{xy}$ қосылғышы түсіп қалған. Дұрысы $f_{xy}=e^{xy}+xye^{xy}$, мәні $1$. Белгісі: көбейтіндінің туындысында екі қосылғыш болуы керек, ал мұнда біреу ғана."))
def ekinshi(r):
    f, P = EKINSHI[(r.v * 7 - 7) % 30]
    a, b = map(S, P)
    at = {x: a, y: b}
    split = f == log(x) + 3*log(y)
    fT = r"\ln(xy^3)" if split else r"\arctan\frac{y}{x}" if f.has(atan) else T(f)
    pw = f.is_Pow and f.base.is_Add and f.is_polynomial()    # (2x-y)^4: жақшаны ашпаймыз
    fx, fy = tz(f, x, pw), tz(f, y, pw)
    fxx, fxy, fyy = tz(fx, x, pw), tz(fx, y, pw), tz(fy, y, pw)
    box = {x: (S(a) + Q(1, 7), a + 2), y: (b + Q(1, 7), b + 1)} if not f.is_polynomial() else {}

    def first(nm, v, res):
        m, rule, who = mid(f, v)
        return ([f"{nm}={T(res)}"] if m is None or rule == "sum" or m == T(res) else [f"{nm}={m}={T(res)}"]), rule
    (l1, r1), (l2, r2) = first("f_x", x, fx), first("f_y", y, fy)
    if f == x**y:
        l1, l2 = ["f_x=yx^{y-1}"], [r"f_y=x^y\ln x"]
    rule1 = r1 if r1 != "sum" else r2
    why1 = ("Екінші туынды - бірінші туындының туындысы, сондықтан алдымен $f_x$ пен $f_y$ дайын болуы керек. " +
            ("Логарифмнің қасиеті көбейтіндіні қосындыға жіктейді: $x$ пен $y$ бөлек мүшелерде қалды." if split else
             "$x$ бойынша туындылағанда бұл дәрежелік функция, $y$ бойынша көрсеткіштік функция: екі туындының ережесі екі басқа." if f == x**y else
             {"sum": "Әр мүше бөлек туындыланады, бекітілген айнымалы коэффициент рөлінде.", "chain": "Күрделі бөліктен ішкі туынды көбейткіш болып шығады.", "neg": "Бөлшекті теріс дәреже деп санасақ, минус пен бөлімнің квадраты бірден шығады.",
              "prod": "Айнымалы екі көбейткіште де тұрған жерде көбейтінді ережесі керек.", "quot": "Айнымалы алымында да, бөлімінде де тұрған жерде бөлінді ережесі керек."}[rule1]))

    def second(h, nm, e, v, res):
        ls, rule, who = tuyndy(nm, e, v, res)
        w = y if v == x else x
        if res == 0:
            why = tx("$<e>$ ішінде $<v>$ мүлде жоқ, сондықтан $<v>$ бойынша туындысы нөл.", v=v) if "frac" not in T(e) else tx("Бұл өрнекте $<v>$ мүлде жоқ, сондықтан $<v>$ бойынша туындысы нөл.", v=v)
        elif f == x**y:
            why = {"f_{xx}": "$y$ мен $y-1$ - тұрақты көбейткіштер. Дәреже тағы бірге кеміп, жаңа көрсеткіш $y-1$ алдына шығады.", "f_{yy}": r"$\ln x$ - тұрақты көбейткіш, ал көрсеткіштік функция өзінің туындысында тағы бір $\ln x$ береді.",
                   "f_{xy}": "$y$ екі жерде тұр: алдында да, көрсеткіште де. Көбейтінді ережесінің екі қосылғышы да керек."}[nm]
        elif rule == "sum":
            gone = [q for q in e.as_ordered_terms() if not q.has(v)] if e.is_Add else []
            why = (tx("$<gone[0]>$ мүшесінде $<v>$ жоқ, одан нөл шығады. Қалған мүшелерде $<w>$ бар көбейткіш коэффициент болып сақталады.", v=v, w=w) if gone and "frac" not in T(gone[0]) else
                   tx("$<w>$ бар көбейткіш тұрақты коэффициент болып сақталады, тек $<v>$-ке тәуелді бөлігі туындыланады.", v=v, w=w))
        else:
            why = EREZHE[rule]
        return Step(h, ls, why)
    sxx, syy, sxy = second("$f_x$-ті $x$ бойынша тағы туындылаймыз", "f_{xx}", fx, x, fxx), second("$f_y$-ті $y$ бойынша тағы туындылаймыз", "f_{yy}", fy, y, fyy), second("Аралас туынды: $f_x$-ті енді $y$ бойынша", "f_{xy}", fx, y, fxy)
    if f == x**y:
        sxx.lines, syy.lines, sxy.lines = [r"f_{xx}=y(y-1)x^{y-2}"], [r"f_{yy}=x^y\ln x\cdot \ln x=x^y\ln^2x"], [r"f_{xy}=1\cdot x^{y-1}+y\cdot x^{y-1}\ln x", r"f_{xy}=x^{y-1}(1+y\ln x)"]
    m, rule, who = mid(fx, y)
    if rule == "prod" and f != x**y:
        lazy = simplify(diff(fx, y) - diff(who[0], y) * fx / who[0])
        opts = [fxy, nice(lazy), nice(fxy - lazy)]
        sxy.ask = Ask("$f_x$ ішінде $y$ екі көбейткіште де бар. $f_{xy}$ неге тең?", [T(w) for w in dict.fromkeys(opts)], "Көбейтінді ережесі екі қосылғыш береді: алдымен бірінші, содан кейін екінші көбейткіш туындыланады.")
    else:
        sxy.ask = Ask("$f_{xy}$ табу үшін не істейміз?", ["$f_x$-ті $y$ бойынша туындылаймыз", "$f_x$-ті $x$ бойынша тағы туындылаймыз", "$f_x$ пен $f_y$-ті көбейтеміз"], "Индекстер солдан оңға оқылады: алдымен $x$, содан кейін $y$ бойынша.")
    ly, _, _ = tuyndy("f_{yx}", fy, x, fxy)
    if f == x**y:
        ly = [r"f_{yx}=(x^y\ln x)_x=yx^{y-1}\ln x+x^y\cdot \frac{1}{x}"]
    v0 = fxy.subs(at)
    num_ = put(fxy, {x: a, y: b})
    last = tx("f_{xy}(<a>;<b>)=<num_>") + ("" if num_ == T(v0) else "=" + T(v0))
    return Task(
        q="Функцияның екінші ретті дербес туындыларын тап: $f_{xx}$, $f_{xy}$, $f_{yy}$.", tex="f(x,y)=" + fT,
        steps=[Step("Бірінші ретті туындыларды табамыз", ([r"f=\ln x+3\ln y"] if split else []) + l1 + l2, why1), sxx, syy, sxy,
               Check(ly + [last], tx("Туындылау ретін ауыстырып көрдік: алдымен $y$, содан кейін $x$ бойынша. Екі жол бір өрнекке келді, Шварц теоремасы да соны айтады. $(<inl(a)>;<inl(b)>)$ нүктесінде екеуі де $<inl(v0)>$ береді."), h="Тексереміз: $f_{yx}$ сондай ма?")],
        keys=[Key("expr", a=fxx, vars=[x, y], label="$f_{xx}$", dom=box or None), Key("expr", a=fxy, vars=[x, y], label="$f_{xy}$", dom=box or None), Key("expr", a=fyy, vars=[x, y], label="$f_{yy}$", dom=box or None)],
        verify=[(diff(f, x, 2), fxx, box), (diff(f, x, y), fxy, box), (diff(f, y, 2), fyy, box), (diff(fy, x), fxy, box)] if box else [(diff(f, x, 2), fxx), (diff(f, x, y), fxy), (diff(f, y, 2), fyy)])


# ---------------------------------------------------------------- 5
TEN = [
    ("lap", 3*x**2*y - y**3 + 5*x, 1, (1, 2)), ("wave", sin(x)*cos(3*t), 9, (pi/2, 0)), ("eul", x**2*y + 2*y**3, 3, (1, 2)), ("heat", exp(-4*t)*sin(2*x), 1, (pi/4, 0)),
    ("rot", log(x**2 + y**2 + 1), 0, (1, 2)), ("lap", x**2 + 3*x*y - 2*y**2, 1, (1, 1)), ("wave", (x - 2*t)**3, 4, (3, 1)), ("xy", sin(x*y), 0, (1, pi)),
    ("eul", x**2 + 3*y, 2, (1, 2)), ("heat", x**2 + 6*t, 3, (1, 1)), ("lap", exp(2*x)*sin(2*y), 1, (0, pi/4)), ("mix", exp(x + 2*y), 0, (0, 0)),
    ("eul", sqrt(x**2 + 3*y**2), 1, (1, 1)), ("wave", exp(x - 2*t), 2, (0, 0)), ("xy", x**2*y**2 + 3*x*y, 0, (1, 2)), ("heat", exp(-2*t)*cos(2*x), 1, (0, 0)),
    ("lap", log(x**2 + y**2), 1, (1, 2)), ("rot", exp(x**2 - y**2), 0, (1, 1)), ("wave", cos(2*x)*sin(3*t), 4, (0, pi/2)), ("eul", x*y/(x + y), 1, (1, 2)),
    ("mixy", x*sin(y) + exp(x), 0, (2, pi)), ("heat", x**3 + 6*x*t, 1, (1, 2)), ("lap", x**4 - 6*x**2*y**2 + y**4, 1, (2, 1)), ("xy", x**2*y, 0, (1, 2)),
    ("wave", log(x - 3*t), 9, (5, 1)), ("eul", x**3/y, 2, (2, 2)), ("rot", (x**2 + y**2)**3, 0, (1, -1)), ("lap", exp(x)*cos(2*y), 1, (0, 0)),
    ("heat", exp(-18*t)*sin(3*x), 2, (pi/6, 0)), ("prod", (x + 3)*(y - 2), 0, (1, 5)),
]
TEN_Q = "Функция берілген теңдеуді қанағаттандыра ма? Керек туындыларын тап та, теңдеудің екі жағын салыстыр."
TEN_IA = {
    "lap": "Бет $Ox$ бойымен қалай иілсе, $Oy$ бойымен сонша кері иілген. Мұндай функция гармониялық деп аталады.",
    "wave": "Екі жағы барлық $x$ пен $t$ үшін бірдей. Бұл - толқын теңдеуі: пішін уақыт өткен сайын жылжиды не тербеледі.",
    "heat": "Екі жағы барлық $x$ пен $t$ үшін бірдей. Бұл - жылуөткізгіштік теңдеуі: иілген жері неғұрлым көп болса, температура соғұрлым тез өзгереді.",
    "eul": "Функция біртекті: $x$ пен $y$-ті қатар үлкейтсек, мәні сол коэффициенттің дәрежесіне көбейеді. Эйлер теңдеуі дәл осыны айтады.",
    "rot": "Функция тек $x^2+y^2$ арқылы өзгереді, сондықтан бас нүктені айнала жүргенде мәні тұрақты. Теңдеу соны білдіреді.",
    "xy": "Функция тек $xy$ көбейтіндісіне тәуелді. $x$-ті үлкейтіп, $y$-ті сонша есе кішірейтсек, мәні өзгермейді: теңдеудің мағынасы осы.",
    "mixy": "$x$-ке ғана тәуелді $e^x$ мүшесі $y$ бойынша туындылағанда жоғалады, сондықтан ол теңдікке кедергі болмайды.",
    "prod": "Әр айнымалы өз көбейткішінде ғана тұр: бірінің туындысы екіншісін қалдырады, екеуін көбейтсек, функцияның өзі шығады."}


@CH.type(
    id="tendeu", title="Функция дербес туындылы теңдеуді қанағаттандыра ма", level=2, weeks=[37],
    when=r"Функция да, ішінде $u_x$, $u_{xx}$, $u_t$ сияқты туындылары бар теңдеу де берілген, ал сұрақ «қанағаттандыра ма», «шешімі ме» деп қойылады. Теңдеуді шешудің керегі жоқ: дайын функцияны орнына қойып, екі жағын салыстырамыз. "
         "Екінші туындыны табу есебінен айырмасы: мұнда туынды мақсат емес, құрал.",
    plan=["Теңдеуде қай туындылар тұрғанын жазып ал.", "Функцияның сол туындыларын ғана тап.", "Оларды теңдеуге қойып, сол жағы мен оң жағын бөлек ықшамда.", "Екі жағы барлық нүктеде бірдей болса, жауабы «иә», әйтпесе «жоқ».", "Бір нүктенің сандарын қойып, екі жағын тағы салыстыр."],
    formulas=[r"u_{xx}+u_{yy}=0,\qquad u_{tt}=a^2u_{xx}", r"u_t=ku_{xx},\qquad xu_x+yu_y=mu"],
    methods=["Функцияның туындыларын теңдеуге қойып, екі жағын салыстыру", "Теңдеуді интегралдап, жалпы шешімін табу", "Градиентті нөлге теңестіру", "Функцияны бір нүктеде ғана есептеу"],
    trap=Trap([r"u=e^{-9t}\sin 3x,\quad u_t=-9e^{-9t}\sin 3x", r"u_x=3e^{-9t}\cos 3x", Bad(r"u_{xx}=9e^{-9t}\sin 3x"), r"u_t\ne u_{xx}"], q=r"$u=e^{-9t}\sin 3x$ функциясы $u_t=u_{xx}$ теңдеуіне қойып тексерілді.", claim=(9, -9),
              why=r"Косинустың туындысы минус синус, ал мұнда минус жоғалған: $u_{xx}=-9e^{-9t}\sin 3x$. Сонда екі жағы бірдей, функция теңдеуді қанағаттандырады. Синусты екі рет туындыласаң, таңбасы міндетті түрде ауысуы керек."))
def tendeu(r):
    kind, u_, k, P = TEN[(r.v * 7 - 7) % 30]
    a, b = map(S, P)
    vs = (x, t) if kind in ("wave", "heat") else (x, y)
    at = dict(zip(vs, (a, b)))
    pw = u_.is_Pow and u_.base.is_Add
    v2 = vs[1]
    ux, uv = tz(u_, x, pw), tz(u_, v2, pw)
    uxx, uvv, uxy = tz(ux, x, pw), tz(uv, v2, pw), tz(ux, v2, pw)
    w = T(v2)
    eq = {"lap": "u_{xx}+u_{yy}=0", "wave": f"u_{{tt}}={k}u_{{xx}}", "heat": tx("u_t=<k:*>u_{xx}"), "eul": tx("xu_x+yu_y=<k:*>u"), "rot": "yu_x=xu_y", "xy": "xu_x=yu_y", "mix": "u_{xy}=u", "mixy": "xu_{xy}=u_y", "prod": r"u_x\cdot u_y=u"}[kind]
    (nA, A), (nB, B) = {"lap": (("u_{xx}", uxx), ("u_{yy}", uvv)), "wave": (("u_{tt}", uvv), (f"{k}u_{{xx}}", nice(k * uxx, pw))), "heat": (("u_t", uv), (tx("<k:*>u_{xx}"), nice(k * uxx))),
                        "eul": (("xu_x+yu_y", nice(x * ux + y * uv)), (tx("<k:*>u"), nice(k * u_))), "rot": (("yu_x", nice(y * ux, pw)), ("xu_y", nice(x * uv, pw))), "xy": (("xu_x", expand(x * ux)), ("yu_y", expand(y * uv))),
                        "mix": (("u_{xy}", uxy), ("u", u_)), "mixy": (("xu_{xy}", expand(x * uxy)), ("u_y", uv)), "prod": ((r"u_x\cdot u_y", ux * uv), ("u", u_))}[kind]
    ok = simplify(A + B if kind == "lap" else A - B) == 0
    uT = T(u_).replace("6tx", "6xt")

    def der(nm, e, v, res):
        m, rule, who = mid(e, v)
        return (f"{nm}={T(res)}" if m is None or rule == "sum" or m == T(res) else f"{nm}={m}={T(res)}"), rule
    first = [der("u_x", u_, x, ux), der(f"u_{w}", u_, v2, uv)]
    why = {"sum": "Әр мүшені бөлек туындылаймыз, екінші айнымалы тұрақты коэффициент рөлінде қалады.", "chain": "Күрделі функцияда ішкі өрнектің туындысы көбейткіш болып шығады: таңбасы мен коэффициентін жоғалтпа.",
           "prod": "Айнымалы екі көбейткіште де бар, көбейтінді ережесі керек.", "quot": "Айнымалы алымында да, бөлімінде де бар, бөлінді ережесі керек.", "neg": "Бөлімді теріс дәреже деп қарап туындылаймыз."}
    rule = first[0][1] if first[0][1] != "sum" else first[1][1]
    need = {"lap": "Теңдеуде $u_{xx}$ пен $u_{yy}$ тұр, оларға $u_x$ пен $u_y$ арқылы жетеміз.", "wave": "Теңдеуде $u_{tt}$ мен $u_{xx}$ тұр, оларға $u_t$ мен $u_x$ арқылы жетеміз.", "heat": "Теңдеуде $u_t$ мен $u_{xx}$ тұр: уақыт бойынша бір рет, $x$ бойынша екі рет туындылаймыз.",
            "mix": "Теңдеуде аралас туынды тұр, оған $u_x$ арқылы жетеміз.", "mixy": "Теңдеуде $u_y$ пен аралас туынды $u_{xy}$ тұр."}.get(kind, "Теңдеуде тек бірінші ретті туындылар бар, екінші рет туындылаудың керегі жоқ.")
    steps = [Step("Бірінші ретті туындыларды табамыз", [q[0] for q in first], tx("<need> <w1>", w1=why[rule]))]
    if kind in ("lap", "wave", "heat", "mix", "mixy"):
        sec = [der("u_{xx}", ux, x, uxx)] if kind == "heat" else [der("u_{xy}", ux, y, uxy)] if kind in ("mix", "mixy") else [der("u_{xx}", ux, x, uxx), der(f"u_{{{w}{w}}}", uv, v2, uvv)]
        rl = max((q[1] for q in sec), key=lambda q: ["sum", "chain", "neg", "prod", "quot"].index(q))
        trig = u_.has(sin) or u_.has(cos)
        steps.append(Step("Екінші ретті туындыларды табамыз" if kind != "mix" and kind != "mixy" else "Аралас туындыны табамыз", [q[0] for q in sec],
                          "Синус пен косинусты екі рет туындыласақ, функцияның өзі минус таңбасымен қайтып келеді. Ішкі коэффициент әр туындылаған сайын бір рет шығады, сондықтан екінші ретте ол квадратталады." if trig and kind != "mixy" else
                          "Енді $u_x$-ті $y$ бойынша туындылаймыз, $x$ тұрақты." if kind in ("mix", "mixy") else why[rl] + " Дайын бірінші туындыны ғана қайта туындылаймыз."))
    sides = {"lap": [tx("u_{xx}+u_{yy}=<uxx>") + (T(uvv) if T(uvv)[0] == "-" else "+" + T(uvv)) + "=" + T(simplify(uxx + uvv))]}.get(kind)
    if sides is None:
        def side(nm, res):
            parts = {"xu_x+yu_y": [(x, ux), (y, uv)], "yu_x": [(y, ux)], "xu_y": [(x, uv)], "xu_x": [(x, ux)], "yu_y": [(y, uv)], "xu_{xy}": [(x, uxy)]}.get(nm)
            if nm == "u" or nm == "u_y" or nm in ("u_{tt}", "u_t", "u_{xy}"):
                return f"{nm}={T(res)}"
            if parts:
                body = "+".join(T(c) + r"\cdot " + par_(T(d)) for c, d in parts)
            elif nm == r"u_x\cdot u_y":
                body = par_(T(ux)) + par_(T(uv))
            else:
                body = T(S(k)) + r"\cdot " + par_(T(u_ if nm[-1] == "u" else uxx))
                if k == 1:
                    return f"{nm}={T(res)}"
            return f"{nm}={body}" + ("" if body == T(res) else "=" + T(res))
        sides = [side(nA, A), side(nB, B)]
    steps.append(Step("Туындыларды теңдеуге қоямыз", sides, "Екі жағын бөлек есептейміз: бірден теңестіріп жазсақ, әлі дәлелденбеген нәрсені дұрыс деп алған боламыз." if kind != "lap" else "Оң жағында нөл тұр, сондықтан екі екінші туындының қосындысын ғана ықшамдаймыз.",
                      ask=Ask(tx("$<eq>$ теңдеуін тексеру үшін не істейміз?"), ["Туындыларды қойып, екі жағын салыстырамыз", "Теңдеуден $u$-ды өрнектейміз", "Функцияның экстремумын іздейміз"], "Функция дайын тұр, сондықтан теңдеуді шешпейміз, тек орындалатынын тексереміз.")))
    va, vb = (simplify(q.subs(at)) for q in (A, B))
    if ok:
        steps.append(Step("Қорытынды жасаймыз", tx("Екі жағы бірдей: $<eq>$ теңдеуі орындалады.") if kind != "lap" else "Қосынды барлық нүктеде нөл: теңдеу орындалады.", TEN_IA[kind]))
    else:
        dif = simplify(A + B if kind == "lap" else A - B)
        steps.append(Step("Қорытынды жасаймыз", (tx(r"u_{xx}+u_{yy}=<dif>\ne0") if kind == "lap" else tx(r"<A>\ne <B>")),
                          "Айырмасы тепе-тең нөл емес, сондықтан функция бұл теңдеудің шешімі емес. Кейбір жеке нүктелерде теңдік кездейсоқ орындалуы мүмкін, бірақ теңдеу барлық нүктеде орындалуы керек."))
    pa, pb = put(A, at), put(B, at)
    L = lambda nm, q, v: rf"{nm}={q}" + ("" if q == T(v) else "=" + T(v))
    fin = tx("$(<inl(a)>;<inl(b)>)$ нүктесінің сандарын қойдық. ")
    steps.append(Check([L(nA, pa, va), L(nB, pb, vb)], fin + (("Екі сан қарама-қарсы, қосындысы нөл." if kind == "lap" else "Екі жағында бір сан шықты.") + " Бір нүкте дәлел емес, бірақ туындыда қате кетсе, осы жерде көрінер еді." if ok else
                 "Сандар " + ("қосылғанда нөл бермейді" if kind == "lap" else "әртүрлі") + ". Бір нүктеде бұзылғаны жеткілікті: функция шешім емес."), h="Тексереміз: бір нүктенің сандары"))
    yes, no = "Иә, қанағаттандырады", "Жоқ, қанағаттандырмайды"
    dom = {x: (4, 6), t: (0, 1)} if u_ == log(x - 3*t) else {v: (S(1) / 3, 2) for v in vs}
    return Task(q=TEN_Q, tex=rf"u={uT},\qquad {eq}", steps=steps,
                keys=[Key("expr", a=A, vars=list(vs), label=f"${nA}$", dom=dom), Key("expr", a=B, vars=list(vs), label=f"${nB}$", dom=dom), Key("choice", a=yes if ok else no, opts=[yes, no], label="Қорытынды")],
                verify=[(simplify({"lap": diff(u_, x, 2) + diff(u_, v2, 2), "wave": diff(u_, v2, 2) - k * diff(u_, x, 2), "heat": diff(u_, v2) - k * diff(u_, x, 2), "eul": x * diff(u_, x) + y * diff(u_, v2) - k * u_, "rot": y * diff(u_, x) - x * diff(u_, v2),
                                   "xy": x * diff(u_, x) - y * diff(u_, v2), "mix": diff(u_, x, v2) - u_, "mixy": x * diff(u_, x, v2) - diff(u_, v2), "prod": diff(u_, x) * diff(u_, v2) - u_}[kind]) == 0, ok), (ux, diff(u_, x), dom), (uv, diff(u_, v2), dom), (uxx, diff(u_, x, 2), dom)])


# ---------------------------------------------------------------- 6
a_, h_, U_, R_, m_, v_, s_ = symbols("a h U R m v s", real=True)
DX, DY = symbols("dx dy", real=True)
# түрі | f | тірек | өсімшелері | туындылар туралы | (өмірден: шамалары, мәтіні, бірлігі)
ZHUYQ = [
    ("fn", x**3*y**2, (2, 1), ("0.01", "-0.02"), "mul"), ("san", x**y, (1, 3), ("0.03", "-0.02"), "pow"),
    ("fn", x/y, (6, 2), ("0.1", "0.04"), "div"), ("san", sqrt(x**2 + y**2), (8, 6), ("0.05", "-0.05"), "root"),
    ("omir", a_**2*h_, (3, 5), ("0.02", "-0.05"), "mul", ("V", a_, h_, "дм³"), "Табаны квадрат қораптың табан қабырғасы $3$ дм-ден $3{,}02$ дм-ге ұзарды, ал биіктігі $5$ дм-ден $4{,}95$ дм-ге қысқарды. Көлемі шамамен қаншаға өзгерді және қандай болды?"),
    ("fn", log(x**2 - 3*y), (2, 1), ("0.03", "0.02"), "ln"), ("san", x**2/y, (4, 2), ("0.02", "-0.03"), "div"),
    ("fn", x**2*y - 3*y**2, (3, 1), ("-0.03", "0.02"), "sum"), ("san", sqrt(x*y), (2, 8), ("-0.02", "0.04"), "root"),
    ("omir", U_/R_, (12, 4), ("0.2", "0.04"), "div", ("I", U_, R_, "А"), "Тізбектегі кернеу $12$ В-тан $12{,}2$ В-қа, кедергі $4$ Ом-нан $4{,}04$ Ом-ға өсті. Ток күші $I=U/R$ шамамен қаншаға өзгерді және қандай болды?"),
    ("fn", exp(x - 2*y), (2, 1), ("0.05", "0.01"), "exp"), ("san", x**2*y**3, (3, 1), ("-0.03", "0.02"), "mul"),
    ("fn", sqrt(x + 2*y), (5, 2), ("0.12", "0.03"), "root"), ("san", log(x**2 + y), (1, 0), ("-0.02", "0.03"), "ln"),
    ("omir", m_*v_**2/2, (2, 3), ("0.02", "-0.05"), "mul", ("E", m_, v_, "Дж"), "Арбаның массасы $2$ кг-нан $2{,}02$ кг-ға артты, ал жылдамдығы $3$ м/с-тан $2{,}95$ м/с-қа түсті. Кинетикалық энергиясы $E=mv^2/2$ шамамен қаншаға өзгерді және қандай болды?"),
    ("fn", x*sqrt(y), (3, 4), ("0.02", "-0.04"), "root"), ("san", x/(y**2 + 1), (5, 2), ("0.05", "0.02"), "div"),
    ("fn", (x - y)/(x + y), (3, 1), ("0.08", "0.08"), "div"), ("san", sqrt(x)*exp(y), (4, 0), ("-0.04", "0.05"), "exp"),
    ("omir", s_/t, (120, 2), ("1", "-0.02"), "div", ("v", s_, t, "км/сағ"), "Көлік $120$ км жолды $2$ сағатта жүреді деп есептелген еді. Шынында жол $121$ км, уақыт $1{,}98$ сағат болып шықты. Орташа жылдамдығы $v=s/t$ шамамен қаншаға өзгерді және қандай болды?"),
    ("fn", x*exp(y) + y**2, (2, 0), ("0.1", "-0.03"), "exp"), ("san", sqrt(x)/y, (9, 1), ("0.06", "0.02"), "div"),
    ("fn", (2*x - y)**3, (1, 1), ("0.01", "-0.02"), "chain"), ("san", sqrt(x**3 + y), (2, 1), ("0.02", "0.06"), "root"),
    ("omir", x*y/(x + y), (3, 6), ("0.09", "-0.18"), "div", ("R", x, y, "Ом"), "Параллель қосылған екі резистордың ортақ кедергісі $R=xy/(x+y)$. Бірінші кедергі $3$ Ом-нан $3{,}09$ Ом-ға өсті, екіншісі $6$ Ом-нан $5{,}82$ Ом-ға кеміді. $R$ шамамен қаншаға өзгерді және қандай болды?"),
    ("fn", x*cos(y) + y, (3, 0), ("-0.05", "0.02"), "trig"), ("san", x**5*y**2, (1, 1), ("0.02", "-0.03"), "mul"),
    ("fn", y*log(x), (1, 4), ("0.02", "0.1"), "ln"), ("san", (x**2 + y**2)**Q(1, 3), (2, 2), ("0.06", "-0.03"), "root"),
    ("omir", sqrt(x**2 + y**2), (5, 12), ("0.13", "-0.13"), "root", ("c", x, y, "м"), "Діңгекті тіреп тұрған арқан діңгекке $12$ м биіктікте, ал жерге діңгек түбінен $5$ м қашықтықта бекітілген. Жердегі ұшын $5{,}13$ м-ге жылжытып, жоғарғы ұшын $11{,}87$ м-ге түсірді. Арқанның $c=\\sqrt{x^2+y^2}$ ұзындығы шамамен қаншаға өзгерді және қандай болды?"),
]
ZH_WHY = {"mul": "Көбейтіндіде екінші айнымалының дәрежесі тұрақты көбейткіш болып сақталады, сондықтан оның да мәнін ұмытпай қоямыз.",
          "pow": r"$x$ бойынша туындылағанда бұл дәрежелік функция, $y$ бойынша көрсеткіштік функция. $\ln1=0$ болғандықтан, көрсеткіштің кішкене өзгерісі нәтижеге әсер етпейді.",
          "div": "Алымындағы айнымалы артса, бөлшек өседі, бөліміндегісі артса, кемиді: туындылардың таңбасы осымен үйлесуі керек.",
          "root": "Түбірдің туындысында сол түбір бөлімге түседі. Тірек нүктеде ол бүтін сан болғандықтан, бөлшектер ұсақ шығады.",
          "ln": "Логарифмнің туындысында ішкі өрнек бөлімге түседі, ал тірек нүктеде ол $1$-ге тең: бөлшек қалмайды.",
          "exp": "$e^{u}$ туындысында өзі қалады, ал тірек нүктеде $u=0$, $e^0=1$. Тірек дәл осы үшін таңдалған.", "sum": "Әр мүшені бөлек туындылап, содан кейін ғана нүктенің сандарын қоямыз: сан бұрын қойылса, туындылайтын ештеңе қалмайды.",
          "chain": "Дәреженің туындысы ішкі өрнектің туындысына көбейтіледі: $x$ үшін ол $2$, $y$ үшін $-1$.", "trig": r"$\cos0=1$, $\sin0=0$: тірек нүктеде тригонометриялық мүшелер таза санға айналады."}


@CH.type(
    id="zhuyq", title="Толық дифференциал және жуықтап есептеу", level=2, weeks=[38],
    when=r"Сандар «дөңгелек» мәндерге өте жақын ($2{,}01$ мен $0{,}98$ сияқты), ал сұралғаны - функцияның жуық мәні не оның кішкене өзгерісі. Дербес туынды табу есебінен айырмасы: мұнда екі туынды $dx$ пен $dy$ өсімшелеріне көбейтіліп, бір санға жиналады.",
    plan=["Берілген сандарға жақын, мәні ауызша шығатын $(x_0;y_0)$ тірек нүктесін ал.", "Өсімшелерін тап: $dx=x-x_0$, $dy=y-y_0$, таңбасымен.", "Тірек нүктеде функцияның мәнін және екі дербес туындысын есепте.", "$df=f_x\\,dx+f_y\\,dy$ өрнегіне өсімшелерді қой.", "$f(x_0;y_0)$ мәніне $df$-ті қосып, жуық мәнін жаз."],
    formulas=[r"df=f_x\,dx+f_y\,dy", r"dx=x-x_0,\qquad dy=y-y_0", r"f(x;y)\approx f(x_0;y_0)+df"],
    methods=["Тірек нүктеде толық дифференциал құрып, өсімшелерді қою", "Нүктенің координаталарын $f_x$ пен $f_y$-ке көбейтіп қосу", "Дербес туындыларды нөлге теңестіріп, экстремум табу", "Айнымалыларды $t$ арқылы өрнектеп туындылау"],
    trap=Trap([r"f(x,y)=x^2y,\quad f(3;2)=18", r"f_x(3;2)=2\cdot3\cdot2=12,\quad f_y(3;2)=3^2=9", Bad(r"df=12\cdot3{,}01+9\cdot1{,}98=53{,}94"), r"18+53{,}94=71{,}94"],
              q=r"$f(x,y)=x^2y$ функциясының $f(3{,}01;1{,}98)$ мәні $(3;2)$ тірегімен жуықталды.", claim=(Q("53.94"), Q("-0.06")),
              why=r"$dx$ пен $dy$ орнына нүктенің координаталары қойылған, ал олар тіректен ауытқу ғана: $dx=0{,}01$, $dy=-0{,}02$. Сонда $df=0{,}12-0{,}18=-0{,}06$, жуық мәні $17{,}94$. Белгісі: кішкене қадам функцияны $18$-ден $71{,}94$-ке секірте алмайды."))
def zhuyq(r):
    row = ZHUYQ[(r.v * 7 - 7) % 30]
    kind, f, (a, b), (da, db), wk = row[:5]
    a, b, da, db = S(a), S(b), Q(da), Q(db)
    nm, X, Y, unit = row[5] if kind == "omir" else ("f", x, y, "")
    f0, fa, fb = f.subs({X: a, Y: b}), diff(f, X).subs({X: a, Y: b}), diff(f, Y).subs({X: a, Y: b})
    f0, fa, fb = map(simplify, (f0, fa, fb))
    ca, cb = fa * da, fb * db
    d, near_ = ca + cb, f0 + ca + cb
    x1, y1 = a + da, b + db
    true = f.subs({X: x1, Y: y1})
    tv = rd(true, 4)
    nx, ny = T(X), T(Y)
    P0, P1 = f"({T(a)};{T(b)})", f"({dm(x1)};{dm(y1)})"
    fT, shown = T(f), put(f, {X: x1, Y: y1}, dm)
    if f == x*y/(x + y):
        gx, gy = y**2/(x + y)**2, x**2/(x + y)**2
    elif f == x**y:
        gx, gy = "yx^{y-1}", r"x^y\ln x"
    else:
        gx, gy = (nice(diff(f, w), w_) if f != (x**2 + y**2)**Q(1, 3) else diff(f, w) for w, w_ in ((X, True), (Y, True)))
    at = {X: a, Y: b}
    val = lambda g, v: T(v) if "}{1}" in put(g, at) else put(g, at)
    one = lambda i, w, g, v: [f"{nm}_{w}={g if isinstance(g, str) else T(g)}", rf"{nm}_{w}{P0}=" + (r"3\cdot1^{2}=3" if g == "yx^{y-1}" else r"1^3\cdot\ln1=0" if isinstance(g, str) else val(g, v) + ("" if val(g, v) == T(v) else "=" + T(v)))]
    dn = lambda q: dm(q) if q >= 0 else f"({dm(q)})"
    wa, wb = f"d{nx}", f"d{ny}"
    start = {
        "fn": ("Тірек нүкте мен өсімшелерді анықтаймыз", [], tx("$<P0>$ нүктесінде функция ауызша есептеледі, ал <P1> оған өте жақын.", P1="$" + P1 + "$") + " Өсімшенің таңбасын сақтаймыз: " + ("екеуі де артты, екеуі де оң." if da > 0 and db > 0 else "$y$ кеміді, сондықтан $dy$ теріс." if db < 0 else "$x$ кеміді, сондықтан $dx$ теріс.")),
             "san": ("Функция мен тірек нүктені таңдаймыз", ["f(x,y)=" + fT], tx("$<A>$ орнына $x$, $<B>$ орнына $y$ қойсақ, өрнек екі айнымалы функцияға айналады. Тірек екі талапқа сай: сандарға жақын әрі $<P0>$ нүктесінде мәні бірден шығады.", A=dm(x1), B=dm(y1))),
             "omir": ("Бастапқы мәндер мен өсімшелерді жазамыз", [f"{nm}={fT}"], "Бастапқы өлшемдер - тірек нүкте, ал өлшемдердің қаншаға өзгергені - өсімшелер. " + ("Кеміген шаманың өсімшесі теріс." if min(da, db) < 0 else "Екеуі де артқандықтан, екі өсімше де оң."))}[kind]
    fs = f"{T(fa) if fa != 1 else ''}" if fa != -1 else "-"
    lin = lambda k, w, lead: "" if k == 0 else (("" if lead or k < 0 else "+") + ("" if k == 1 else "-" if k == -1 else T(k) + (r"\," if "frac" not in T(k) else "")) + w)
    dfx = lin(fa, wa, True) + lin(fb, wb, fa == 0)
    prod = lambda k, q, lead: ("" if lead or k < 0 else "+") + T(k) + r"\cdot" + (dn(q))
    line = f"d{nm}=" + prod(fa, da, True) + prod(fb, db, False)
    sums = dm(ca) + (dm(cb) if cb < 0 else "+" + dm(cb)) if ca != 0 and cb != 0 else ""
    line2 = f"d{nm}=" + (sums + "=" if sums else "") + dm(d)
    big_ = X if abs(ca) > abs(cb) else Y
    ask1 = {"fn": Ask(tx("$<P1>$ нүктесі үшін $d<w>$ неге тең?", w=ny if db < 0 or da > 0 else nx), [T_ for T_ in dict.fromkeys([dm(db if db < 0 or da > 0 else da), dm(-(db if db < 0 or da > 0 else da)), dm(y1 if db < 0 or da > 0 else x1)])], "Жаңа координатадан тірек координатаны азайтамыз, таңбасы сақталады."),
            "san": Ask("Қай тірек нүкте ыңғайлы?", ["$" + P0 + "$", "$" + P1 + "$", tx("$(<T(a+1)>;<T(b+1)>)$")], "Тіректе функцияның мәні ауызша шығуы керек, ал берілген сандар оған өте жақын болуы керек."),
            "omir": Ask(tx("$d<w>$ неге тең?", w=ny), list(dict.fromkeys([dm(db), dm(-db), dm(y1)])), "Өсімше - жаңа мән мен бастапқы мәннің айырмасы, кемісе, теріс болады.")}[kind]
    q = {"fn": tx("$<P0>$ нүктесіндегі $df$ толық дифференциалын құр да, $f<P1>$ мәнін сол арқылы жуықта."), "san": "Өрнектің жуық мәнін толық дифференциал арқылы тап. Функция мен тірек нүктені өзің таңда.", "omir": row[6] if kind == "omir" else ""}[kind]
    unit_ = f", {unit}" if unit else ""
    keys = [Key("expr", a=fa*DX + fb*DY, vars=[DX, DY], label=tx("$df$, $<P0>$ нүктесінде ($dx$ пен $dy$ арқылы)"))] if kind == "fn" else [Key("num", a=d, label=(f"$d{nm}$" if kind == "san" else f"Өзгерісі $d{nm}${unit_}"), miss=[(-d, "Өсімшелердің таңбасын қайта қара.")])]
    keys.append(Key("num", a=near_, label={"fn": tx("$f<P1>$, жуық мәні"), "san": "Жуық мәні", "omir": "Жаңа мәні" + unit_}[kind], miss=[(tv, "Бұл калькулятордың мәніне ұқсайды. Мұнда тіректегі мән мен дифференциалдың қосындысы керек."), (f0 - d, "Дифференциалдың таңбасын тексер.")]))
    err = abs(tv - near_)
    return Task(
        q=q, tex=f"f(x,y)={fT}" if kind == "fn" else shown if kind == "san" else f"{nm}={fT}",
        steps=[
            Step(start[0], start[1] + [f"{nx}_0={T(a)},\\quad {ny}_0={T(b)}", f"{wa}={dm(x1)}-{T(a)}={dm(da)}", f"{wb}={dm(y1)}-{T(b)}={dm(db)}"], start[2], ask=ask1),
            Step("Тірек нүктедегі мәнін есептейміз", f"{nm}{P0}={put(f, at)}" + ("" if put(f, at) == T(f0) else "=" + T(f0)), "Жуық мән осы саннан басталады. Дифференциал оған кішкене түзету ғана қосады."),
            Step("Дербес туындыларын тірек нүктеде табамыз", one(0, nx, gx, fa) + one(1, ny, gy, fb), ZH_WHY[wk]),
            Step("Толық дифференциалды құрамыз", f"d{nm}={dfx}", tx("Туынды - еселік: $<wa>$ функцияға $<inl(fa)>$ есе, $<wb>$ болса $<inl(fb)>$ есе болып беріледі. Екі әсер қосылады, себебі нүктенің қасында бет жазықтықтан айнымайды.") if fb != 0 else tx("Туынды - еселік: $<wa>$ функцияға $<inl(fa)>$ есе болып беріледі, ал $<wb>$ әсер етпейді, себебі $<nm>_<ny>$ мұнда нөл.")),
            Step("Өсімшелерді қоямыз", [line, line2], (tx("Екі үлестің үлкені - $<big_>$ бойынша үлес, сондықтан қосындының таңбасын сол шешті.") if ca * cb < 0 and d != 0 else "Екі үлес бір бағытта: бірін-бірі күшейтеді." if ca * cb > 0 else "Екінші айнымалының туындысы нөл болғандықтан, өзгерісті жалғыз $x$ береді."),
                 ask=Ask("Толық дифференциалға өсімшелер ретінде не қойылады?", [tx("$<wa>=<dm(da)>$, $<wb>=<dm(db)>$"), tx("$<wa>=<dm(x1)>$, $<wb>=<dm(y1)>$"), tx("$<wa>=<T(a)>$, $<wb>=<T(b)>$")], "Дифференциал ауытқуға көбейтіледі, нүктенің координатасына емес.")),
            Step("Жуық мәнін жазамыз", ({"fn": f"f{P1}", "san": shown, "omir": nm}[kind]) + rf"\approx{T(f0)}{'+' if d > 0 else ''}{dm(d)}={dm(near_)}" if f0 != 0 else ({"fn": f"f{P1}", "san": shown}[kind]) + rf"\approx 0{'+' if d > 0 else ''}{dm(d)}={dm(near_)}",
                 "Тірек нүктедегі мәнге өзгерісті қостық. " + ("Таңбасы оң, функция сәл өсті." if d > 0 else "Таңбасы теріс, функция сәл кеміді.")),
            Check([(f"{shown}" if kind != "omir" else shown) + rf"\approx{dm(tv)}", rf"|{dm(tv)}-{dm(near_) if near_ >= 0 else '(' + dm(near_) + ')'}|={dm(err)}"],
                  tx("Функция $<dm(abs(d))>$ шамасына өзгергенде, біздің қатеміз $<dm(err)>$ ғана. Қадам кіші болған сайын қате одан да тез кішірейеді.") if err != 0 else "Калькулятордың төрт таңбасымен айырма көрінбейді: қадам кішкене болғандықтан, жазықтық бетпен дәл дерлік беттеседі.", h="Тексереміз: калькулятормен салыстырамыз"),
        ],
        keys=keys, ans=rf"df={dfx},\quad f{P1}\approx{dm(near_)}" if kind == "fn" else rf"df={dm(d)},\quad {shown}\approx{dm(near_)}" if kind == "san" else rf"d{nm}={dm(d)},\quad {nm}\approx{dm(near_)}",
        verify=[(fa, near((f.subs(X, a + z) - f0).subs(Y, b) / z, z, 0)), (fb, near((f.subs(Y, b + z) - f0).subs(X, a) / z, z, 0)), (abs(true.evalf() - near_) < abs(d) / 6, True), (d, fa * da + fb * db)])
