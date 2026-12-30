# © 2026 AO17 командасы. All Rights Reserved.
# «Есеп талдау»: автор құралдары (tools/math_taldau), құрастырушының қате хабарлары, құжаттағы мысал, хаб.
# python3 tests/academy/math_taldau_test.py  (sympy мен node керек; браузер тексерушісінің өзі - math_taldau.test.js)
import json
import re
import shutil
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path[:0] = [str(ROOT / "tools"), str(ROOT / "tools" / "math_taldau")]
sys.dont_write_bytecode = True
import _lint  # noqa: E402
import _read  # noqa: E402
import _rules  # noqa: E402
import kit  # noqa: E402
import math_taldau_build as B  # noqa: E402
from kit import *  # noqa: E402,F403

ok = fail = 0


def check(cond, msg):
    global ok, fail
    if cond:
        ok += 1
    else:
        fail += 1
        print("FAIL:", msg)


def eq(got, want, msg=""):
    check(got == want, f"{msg or want}: {got!r} шықты, {want!r} керек")


def error(fn, words, msg):
    try:
        fn()
    except (kit.KitError, kit.TexError, ValueError) as e:
        check(words in str(e), f"{msg}: хабары «{e}», ішінде «{words}» болуы керек")
    else:
        check(False, f"{msg}: қате шықпады")


# ---------------------------------------------------------------- сандар: Python нұсқасына тәуелсіз, кез келген машинада бірдей
r = kit.R("mysal.syzyqtyq.1.0", 1)
eq([r.int(-9, 9) for _ in range(8)], [0, 6, -3, 5, -3, 8, -9, 1], "r.int тізбегі тұрақты")
eq((r.shuffle([1, 2, 3, 4, 5, 6]), r.sample("abcdef", 3), r.frac(5, 4), r.sign(), r.nz(-3, 3), r.pick("abc")), ([3, 6, 4, 1, 2, 5], ["e", "f", "a"], Q(5, 4), -1, 1, "b"), "r-дің қалған әдістері тұрақты")
eq([kit.R("k", v).cycle("abc") for v in range(1, 7)], list("abcabc"), "r.cycle нұсқамен кезектеседі")
check(all(kit.R(f"z{i}", 1).nz(-1, 1) for i in range(40)), "r.nz нөл бермейді")
check(all(kit.R(f"z{i}", 1).int(0, 3, no=(1, 2)) in (0, 3) for i in range(40)), "no=(…) мәндері шықпайды")
check(all(not kit.R(f"z{i}", 1).frac(7, 3).is_integer for i in range(40)), "r.frac бүтін сан бермейді")
error(lambda: kit.R("a", 1).int(1, 2, no=(1, 2)), "сан қалмады", "r.int бос аралық")
error(lambda: kit.R("a", 1).sample([1, 2], 3), "алынбайды", "r.sample артық мүше")

# ---------------------------------------------------------------- жалғау: сан қалай оқылса, соған қарай
KZ = {0: "ге ді ден де дің мен", 1: "ге ді ден де дің мен", 2: "ге ні ден де нің мен", 3: "ке ті тен те тің пен", 4: "ке ті тен те тің пен", 5: "ке ті тен те тің пен",
      6: "ға ны дан да ның мен", 7: "ге ні ден де нің мен", 8: "ге ді ден де дің бен", 9: "ға ды дан да дың бен", 10: "ға ды нан да ның мен", 20: "ға ны дан да ның мен",
      30: "ға ды дан да дың бен", 40: "қа ты тан та тың пен", 50: "ге ді ден де дің мен", 60: "қа ты тан та тың пен", 100: "ге ді ден де дің бен", 1000: "ға ды нан да ның мен"}
for num_, forms in KZ.items():
    eq([kz(num_, c) for c in ("ге", "ді", "ден", "де", "нің", "мен")], [f"${num_}$-{f}" for f in forms.split()], f"kz({num_})")
eq((kz(-4, "ге"), kz(125, "ге"), kz(Q(1, 2), "ге"), kz(Q(3, 4), "ден"), kz(2.5, "ге"), kz("x", "ді")), ("$-4$-ке", "$125$-ке", "$1/2$-ге", "$3/4$-тен", "$2{,}5$-ке", "$x$-ті"), "kz(): теріс, бөлшек, ондық, әріп")
error(lambda: kz(3, "қа қа"), "септігі белгісіз", "kz() бейтаныс жалғау")

# ---------------------------------------------------------------- T(), tx()
for e, want in [
        (x**2 - 3*x + 2, "x^2-3x+2"), (Q(-3, 4), r"-\frac{3}{4}"), (sqrt(3)/2, r"\frac{\sqrt{3}}{2}"), (exp(2*x), "e^{2x}"), (log(Abs(x)), r"\ln|x|"), (atan(x/2)/2, r"\frac{1}{2}\arctan\frac{x}{2}"),
        (sin(x)**2, r"\sin^2 x"), (3 - 2*I, "3-2i"), (x*exp(-x)*sin(2*x), r"xe^{-x}\sin 2x"), (Matrix([[1, 2], [3, 4]]), r"\begin{pmatrix} 1 & 2 \\ 3 & 4 \end{pmatrix}"), (Eq(x + y, 2), "x+y=2"),
        ((1, -2, Q(1, 2)), r"\left(1;-2;\frac{1}{2}\right)"), ((x - 1)**2*(x + 3), "(x-1)^2(x+3)"), (C1*exp(x) + C2*exp(2*x), "C_1e^x+C_2e^{2x}"), (Interval.open(-oo, 2), r"(-\infty;2)"), (tan(x) + cot(x), r"\tan x+\cot x")]:
    eq(T(e), want, f"T({e})")


def forms():
    a, b, c, phi, k = Integer(-3), Integer(1), Integer(4), 5*pi/6, 2
    eq(tx(r"<a> x<a:+> <c:+> 2\cdot<a:()> 2\cdot<c:()> <a:^>^2 <c:^>^2 <b:*>x <-b:*>x x^2<b:+*>x x^2<a:+*>x"), r"-3 x-3 +4 2\cdot(-3) 2\cdot4 (-3)^2 4^2 x -x x^2+x x^2-3x", "tx() пішімдері")
    eq(tx("$<phi:/>$, $<a/c:/>$, $<(x+1)/2:/>$, $<1/(2*x):/>$"), r"$5\pi/6$, $-3/4$, $x/2+1/2$, $1/(2x)$", "tx(): сөйлем ішіндегі бөлшек")
    eq(tx("<c:ге> теңестір, <a:ден> бастап"), "$4$-ке теңестір, $-3$-тен бастап", "tx(): жалғау")
    eq(tx(r"\le<x> <abs(a)> <max(b, c)> <sum(j for j in range(4))>"), r"\le x 3 4 6", "tx(): өрнек пен функциялар")
    eq([tx("<j*k>") for j in range(3)], ["0", "2", "4"], "tx(): тізім ішіндегі айнымалы")
    eq(tx("<m>", m=7), "7", "tx(): қосымша атау")
    t_ = tx("$<a>$ пен $<c>$")
    eq((t_.tpl.split("\x01"), t_.fills), (["$", "$ пен $", "$"], ("-3", "4")), "tx() үлгісін есте сақтайды")
    error(lambda: tx("\tan <a>"), 'r"…" деп баста', "tx(): басқару таңбасы")
    error(lambda: tx(r"<a if a > 0 else b>"), "айнымалыға сал", "tx(): шартты өрнек")
    error(lambda: tx(r"<zzz>"), "есептелмеді", "tx(): белгісіз атау")
    error(lambda: tx(r"<a:++>"), "пішімі жоқ", "tx(): бейтаныс пішім")


forms()
eq((dec(sqrt(2), 2), dec(Q(-5, 2), 0), dec(Q(1, 8), 2), dec(-0.001, 2)), (r"1{,}41", "-3", r"0{,}13", r"0{,}00"), "dec()")
eq((ftex("cos", pi/3), ftex("sin", x, 2), ftex("e", 2*x)), (r"\cos\frac{\pi}{3}", r"\sin^2 x", "e^{2x}"), "ftex()")
eq(kit.vmat([[1, 2], [3, 4]]), r"\begin{vmatrix} 1 & 2 \\ 3 & 4 \end{vmatrix}", "vmat()")
check(same(nint(x**2, (x, 0, 3)), 9) is None and same(nint(x*y, (y, 0, x), (x, 0, 1)), Q(1, 8)) is None and same(nint(exp(-x), (x, 0, oo)), 1) is None, "nint(): жай, еселі, меншіксіз интеграл")
check(same(near(sin(x)/x, x, 0), 1) is None and same(near((1 + 1/x)**x, x, oo), E) is None and same(near(Abs(x)/x, x, 0, side=-1), -1) is None, "near(): нүктедегі, шексіздіктегі, бір жақты шек")
check(same((x + 1)**2, x**2 + 2*x + 1) is None and same(sqrt(x**2), x, (1, 3)) is None and same(sqrt(x**2), x) and same(x, x + 1) and same([1, 2], [1, 2]) is None, "same(): тепе-теңдік, аралық, тізім")

# ---------------------------------------------------------------- көрсетілген формуладағы теңдіктерді есептеу
RIGHT = [r"\int (2x+1)^3\,dx=\frac{(2x+1)^4}{8}+C", r"\frac{1}{2}+\frac{1}{3}=\frac{5}{6}", r"2\cdot(-3)+4=-6+4=-2", r"\left(\frac{x^2}{2}\right)'=x", r"\sqrt{8}=2\sqrt{2}", r"\int_0^1 x^2\,dx=\frac{1}{3}",
         r"\lim_{x\to 0}\frac{\sin x}{x}=1", r"\begin{vmatrix} 1 & 2 \\ 3 & 4 \end{vmatrix}=1\cdot 4-2\cdot 3=-2", r"(1+2i)(3-i)=3-i+6i-2i^2=5+5i", r"\pi\approx 3{,}14", r"C_5^2=10", r"5!=120",
         r"\lim_{x\to+\infty}\left(\sqrt{x^2+6x}-x\right)=3", r"\lim_{x\to 0^+}\frac{1}{x}=+\infty", r"\lim_{n\to\infty}\left(1+\frac{2}{n}\right)^n=e^2", r"\sum_{k=1}^{4}k^2=1+4+9+16=30", r"\left.\frac{x^3}{3}\right|_0^3=9", r"|3-4i|=\sqrt{9+16}=5", r"2^{10}=1024", r"x^2-1=(x-1)(x+1)=x^2-1"]
WRONG = [r"\int (2x+1)^3\,dx=\frac{(2x+1)^4}{4}+C", r"\frac{1}{2}+\frac{1}{3}=\frac{2}{5}", r"2\cdot(-3)+4=-6+4=2", r"\left(x^3\right)'=x^2", r"\int_0^1 x^2\,dx=\frac{1}{2}", r"\lim_{x\to 0}\frac{\sin 2x}{x}=1", r"\lim_{x\to 0^-}\frac{1}{x}=+\infty", r"\lim_{x\to 2}\frac{x^2-4}{x-2}=\lim_{x\to 2}(x-2)=0",
         r"\begin{vmatrix} 1 & 2 \\ 3 & 4 \end{vmatrix}=2", r"(1+2i)(3-i)=5-5i", r"\pi\approx 3{,}15", r"3\lt 2", r"C_5^2=20", r"\sum_{k=1}^{4}k^2=29", r"(x+1)^2=x^2+1=x^2+1"]
for s in RIGHT:
    bad, good, _ = _read.inspect(s)
    check(not bad and good, f"дұрыс теңдік: {s}: {bad or 'оқылмады'}")
for s in WRONG:
    check(_read.problems(s), f"қате теңдік өтіп кетті: {s}")
check(_read.inspect(Raw("0=5")) == ([], 0, []), "Raw(…) есептелмейді")
for s in (r"\lim_{x\to 0^+}x\ln x=0", r"\lim_{x\to 0}\sin\frac{1}{x}=1", r"\int_1^{+\infty}\frac{dx}{x}=+\infty", r"\lim_{x\to 1}x^2+x=2", r"\lim_{n\to\infty}a_n=0", r"f(2)=5"):
    bad, _, skipped = _read.inspect(s)
    check(not bad and skipped and _read.problems("2x+3=5") == [], f"сандық түрде сенімсіз не теңдеу: қате саналмайды, оқылмағаны айтылады: {s}: {bad}")

# ---------------------------------------------------------------- жазу ережелері
for s, words in [("Бұл – қате", "ұзын сызықша"), ('"мән"', "тырнақша"), ("2.5 см", "үтірмен"), ("3 % өсті", "пайыз"), ("Есепте ,сосын", "бос орын"), ("әр түрлі жол", "әртүрлі"), ("Жауабын табыңыз", "«сен»"), ("Сізге керек", "«сен»"),
                 ("бұл сияды", "сыяды"), ("ИИ айтады", "ЖИ"), ("Нұрай шешті", "атты"), ("x^{2} болады", "$…$ ішінде"), ("$x+1", "жұп емес"), ("$3$-ге тең", "3$-ке"), ("6-ға мен 5-ден", "5-тен"), ("<b>мән</b>", "HTML"), ("ұшыpы", "араласқан"),
                 ("мән $2,5$ болды", "ондық бөлшек")]:
    got = _lint.text(s)
    check(any(words in e for e in got), f"мәтін ережесі «{s}»: {got}")
for s, words in [("2.5", "2{,}5"), ("x+-3", "екі таңба"), (r"2\cdot -3", "жақшаға"), ("1x", "1 коэффициенті"), ("x^1", "бірінші дәреже"), (r"\frac{x}{1}", "бөлімі 1"), ("x≤2", "Unicode"), (r"\operatorname{tg} x", r"\tan"), (r"x\leq 2", r"\le"),
                 ("(1,2)", "(1;2)"), ("мән=2", "кирилл"), (r"\text{ғ}", "қаріпінде"), ("2*x", r"\cdot")]:
    got = _lint.tex(s)
    check(any(words in e for e in got), f"TeX ережесі «{s}»: {got}")
for s in ("$x$-ті $3$-ке көбейтеміз: 2,5 есе артады.", "Бұл - түбір, ал мәні 3% ғана.", "$n$-дәрежелі түбір, 45-ке тең, $1/2$-ге бөл."):
    check(not _lint.text(s), f"дұрыс мәтін қайтарылды: {s}: {_lint.text(s)}")
for s in (r"\int_0^1 2{,}5x\,dx", r"k=0,1,2", r"z_{1,2}=\pm 3", r"[0;2]\cup(3;+\infty)", r"\left(1;-2\right)", r"10x^{10}+100"):
    check(not _lint.tex(s), f"дұрыс TeX қайтарылды: {s}: {_lint.tex(s)}")

# ---------------------------------------------------------------- құжаттағы мысал: сол күйінде 30 нұсқасы қатесіз өтеді
DOC = (ROOT / "docs" / "MATH-TALDAU.md").read_text(encoding="utf-8")
CODE = re.search(r"```python\n(# ©.*?)```", DOC, re.S).group(1)
TMP = Path(tempfile.mkdtemp(prefix="taldau-"))
FULL = range(1, kit.VARIANTS + 1)


def make(code=CODE, variants=range(1, 3), slug="mysal"):
    p = TMP / f"{slug}.py"
    p.write_text(code, encoding="utf-8")
    return _rules.make(p, variants)


rep = make(variants=FULL)
check(not rep.errors and not rep.warns, f"құжаттағы мысал: {rep.errors[:3]} {rep.warns[:3]}")
out = B.node({"tex": [k for k, _ in rep.tex.items()], "keys": rep.keys, "mathml": []})
check(not out["tex"] and not out["keys"], f"құжаттағы мысал браузерде: {out['tex'][:2]} {out['keys'][:2]}")
rows = [[json.dumps(row, ensure_ascii=False) for row in make(variants=v).data["t"][0]["v"]] for v in (range(1, 6), range(1, 6))]
eq(rows[0], rows[1], "қайта іске қосқанда нәтиже бірдей")


def unpack(d):
    """Браузердегі ашу: сан - ортақ жол, тізім - үлгі мен толтырғыштары."""
    s = d["s"]

    def one(o):
        if isinstance(o, bool) or o is None or isinstance(o, str):
            return o
        if isinstance(o, int):
            return s[o]
        if isinstance(o, list) and o and isinstance(o[0], int) and not isinstance(o[0], bool) and all(isinstance(q, str) for q in o[1:]) and len(o) > 1:
            parts = s[o[0]].split("\x01")
            return "".join(a + b for a, b in zip(parts, o[1:] + [""]))
        return [one(q) for q in o] if isinstance(o, list) else o
    return [[[one(row[0]), one(row[1]), [[one(h), [one(q) for q in ls], one(w)] for h, ls, w, *_ in row[2]], [one(q) for q in row[3]]] for row in t_["v"]] for t_ in d["t"]]


CH_ = _rules.load(TMP / "mysal.py")
seen, tasks = set(), []
for v_ in FULL:
    tasks.append(_rules.build_task(_rules.Report("mysal"), CH_, CH_.types[0], v_, seen, TMP / "mysal.py"))
got = unpack(rep.data)[0]
check(all([g[0], g[1]] == [t_.q, t_.tex] and [[h, w] for h, _, w in g[2]] == [[s.h, s.why or None] for s in t_.steps] and [ls for _, ls, _ in g[2]] == [[str(q) for q in s.lines] for s in t_.steps] for g, t_ in zip(got, tasks)),
      "ықшамдалған дерек ашылғанда бастапқы мәтінге тең")
eq(len({(t_.q, str(t_.tex)) for t_ in tasks}), 30, "30 нұсқаның шарты әртүрлі")


# ---------------------------------------------------------------- қате хабарлары: мекенжайы (түр, нұсқа, қадам) мен ережесі дәл
def broken(old, new, where, words, variants=range(1, 3), msg="", field="errors"):
    check(CODE.count(old) == 1, f"сынақ ескірген: құжаттағы мысалда «{old[:60]}» дәл бір рет болуы керек")
    rep = make(CODE.replace(old, new), variants)
    got = getattr(rep, field)
    check(any(re.search(where, a) and words in b for a, b in got), f"{msg or words}: {got[:3] or 'қате шықпады'}")


W1 = r"^mysal\.syzyqtyq, 1-нұсқа"
broken("verify=[(diff(F, x), w**p)])", "verify=[])", W1, "verify=[(сол, оң), …] керек", msg="verify жоқ")
broken("verify=[(diff(F, x), w**p)])", "verify=[(1, 1), (diff(F, x), w)])", W1, "verify 2-жұп орындалмайды", msg="verify қате")
broken('Key("anti", a=F,', 'Key("anti", a=2*F,', W1 + ", кілт$", "туындысы f-ке тең емес", msg="алғашқы функция қате")
broken('Key("anti", a=F, f=w**p,', 'Key("num", a=x,', W1, "", msg="санның орнында өрнек")
broken('Key("anti", a=F, f=w**p,', 'Key("anti", a=F, dam=2,', W1, "артық параметр dam", msg="бейтаныс параметр")
broken('Key("anti", a=F, f=w**p,', 'Key("intt", a=F,', W1, "мұндай түр жоқ", msg="бейтаныс кілт")
broken('tx(r"\\int \\left(<w>\\right)^{<p>}\\,dx=<F>+C")', 'tx(r"\\int \\left(<w>\\right)^{<p>}\\,dx=2<F:()>+C")', W1 + ", 4-қадам", "теңдік дұрыс емес", msg="қадамдағы қате теңдік")
broken('Step("$x$-ке қайтамыз", ', 'Step("$x$-ке қайтамыз.", ', W1 + ", 4-қадам тақырыбы", "тыныс белгісі", msg="тақырыптағы нүкте")
broken('tx(r"t=<w>")', 'tx("t=\\frac{<w>}{2}")', W1, 'r"…" деп баста', msg="r қойылмаған жол")
broken('Check(tx(r"', 'Step("Соңы", tx(r"', W1, "", msg="Check жоқ")
broken("a, b, p = r.int(2, 5), r.nz(-7, 7), r.cycle([2, 3, 4, 5])", "a, b, p = Integer(2), Integer(1), 3", r"^mysal\.syzyqtyq, 2-нұсқа", "талпыныста бұрынғы нұсқадан өзге шарт", msg="қайталанған шарт")
broken("w = a*x + b\n", "w = a*x + b\n    r.need(False)\n", W1, "талпыныста r.need", msg="орындалмайтын шарт")
broken("w = a*x + b\n", "w = a*x + bb\n", W1, "mysal.py:", msg="Python қатесінің жол нөмірі")
broken('Bad(r"\\int (2x+1)^3\\,dx=\\int t^3\\,dt")', 'r"\\int (2x+1)^3\\,dx=\\int t^3\\,dt"', r"^mysal\.syzyqtyq, trap", "дәл бір Bad", msg="Bad жоқ")
broken("claim=(diff((2*x + 1)**4/4, x), (2*x + 1)**3)", "claim=(1, 1)", r"trap$", "claim", msg="қате жол дұрыс болып шықты")
broken('methods=["$t=ax+b$ алмастыруы", ', "methods=[", r"^mysal\.syzyqtyq$", "methods: 3-4", msg="тәсіл саны")
broken("weeks=[33],\n    when", "weeks=[34],\n    when", r"^mysal\.syzyqtyq$", "weeks", msg="түрдің сабағы тараудан тыс")
broken('slug="mysal"', 'slug="basqa"', r"^mysal$", "файл атымен бірдей", msg="slug пен файл аты")
broken('title="Сызықтық функцияның дәрежесі"', 'title="Сызықтық функцияның дәрежесі", tur=1', r"^mysal$", "mysal.py:", msg="@CH.type артық параметрі")
broken('q="Анықталмаған интегралды тап."', 'q="Анықталмаған интегралды табыңыз."', W1 + r", шарты \(q\)", "«сен»", msg="шарттағы сөз ережесі")
broken('q="Анықталмаған интегралды тап."', 'q="Анықталмаған $\\\\frac{1}{2}$ интегралды тап."', W1, "ұсақ көрінеді", msg="сөйлемдегі \\frac", field="warns")
for old, new, words, msg in [('Check(tx(r"\\left(<F>\\right)\'=\\frac{<p+1>\\cdot <a:()>}{<a*(p+1)>}\\left(<w>\\right)^{<p>}=\\left(<w>\\right)^{<p>}")', 'Check("Туындысын алсақ, интеграл астындағы функция шығады."', "түрлі ғана", "Check барлық нұсқада бірдей"),
                             ('ask=Ask(tx(r"$dt=<a:*>\\,dx$ болса, $dx$ неге тең?")', 'ask=None and Ask(tx(r"$dt=<a:*>\\,dx$ болса, $dx$ неге тең?")', "Ask(…) жоқ", "сұрақ жоқ")]:
    broken(old, new, r"^mysal\.syzyqtyq$", words, FULL, msg)
rep = make("from kit import *\nCH = Chapter(slug='mysal', title='Мысал тарау', weeks=[33], lead='Бір ғана түрден тұратын үлгі тарау.')\n")
check(any("бірде-бір @CH.type жоқ" in b for _, b in rep.errors), "бос тарау")
rep = make("x = 1\n")
check(any("CH = Chapter" in b for _, b in rep.errors), "CH жоқ файл")

# Кілт түрлері: әрқайсысының дұрыс жауабы браузер тексерушісінен өтеді, қате үлгілері қайтарылады
KEYS = [Key("num", a=sqrt(3)/2), Key("num", a=pi, round=2), Key("cnum", a=3 - 2*I), Key("cnum", a=6*exp(I*pi/6)), Key("expr", a=x**2*exp(-x)), Key("expr", a=log(x - 1), dom=(2, 5)), Key("expr", a=(x - 1)*(x + 3), form="factor"),
        Key("anti", a=log(Abs(2*x + 1))/2, f=1/(2*x + 1)), Key("anti", a=x**2*y + y**3, vars=[x, y], f=[2*x*y, x**2 + 3*y**2]), Key("eq", a=Eq(y, 2*x - 1)), Key("eq", a=Eq(x + 2*y - z, 3), vars=[x, y, z]),
        Key("ode", a=C1*exp(x) + C2*exp(2*x), eq=Eq(d2y - 3*dy + 2*y, 0)), Key("ode", a=Eq(x**2 + y**2, C), eq=Eq(y*dy + x, 0), dom={x: (0.2, 1), y: (0.5, 2)}), Key("ode", a=[C1*exp(t) + C2*exp(-t), C1*exp(t) - C2*exp(-t)], eq=[dx - y, dy - x], fn=[x, y], var=t),
        Key("set", a=[-3, Q(1, 2)]), Key("set", a=[(1, 2), (-3, 4)]), Key("set", a=[pi/6 + 2*pi*n, 5*pi/6 + 2*pi*n], param=n), Key("cset", a=[1 + 2*I, 1 - 2*I]), Key("vec", a=(2, -3, 1)), Key("vec", a=(2, -3, 1), prop=True),
        Key("matrix", a=Matrix([[1, 2], [3, 4]])), Key("interval", a=Union(Interval(-oo, 2), Interval.open(3, oo))), Key("interval", a=Interval.Lopen(-1, 3)), Key("choice", a="Жинақты", opts=["Жинақты", "Жинақсыз"])]
packed, rep = [], _rules.Report("kilt")
for i, key in enumerate(KEYS):
    _rules.check_key(rep, f"{i}: {key.kind}", key)
    d, good, bad = _rules.pack(key)
    packed.append([f"{i}: {key.kind}", d, good, bad, []])
    check(len(bad) >= (1 if key.kind == "choice" else 2), f"{key.kind}: қате үлгісі аз")
eq({key.kind for key in KEYS}, set(kit.KEY_OPTS), "барлық кілт түрі сыналды")
check(not rep.errors, f"кілттің математикасы: {rep.errors[:2]}")
out = B.node({"tex": [], "keys": packed, "mathml": []})
check(not out["keys"], f"кілттер браузерде: {out['keys'][:3]}")
packed[0][2], packed[1][3] = ["1/3"], ["3,14", "7", "8"]
out = B.node({"tex": [[r"\frac{1", True]], "keys": packed, "mathml": []})
check(len(out["tex"]) == 1 and len(out["keys"]) == 2, f"node тексерушісі қатені көреді: {out['tex']} {out['keys']}")
error(lambda: Key("choice", a="Жоқ", opts=["Бар", "Белгісіз"]), "opts тізімінде", "choice: дұрысы тізімде жоқ")
error(lambda: Key("anti", a=x), "f=… міндетті", "anti: f жоқ")
error(lambda: Chapter("Үлгі", "а", "б", [1]), "латын", "slug кириллмен")

# ---------------------------------------------------------------- хаб: дайын дерек файлдарынан, sympy-сіз
one = B.put("a<nav>", "zz", "B", [r"<nav>"])
eq(one, "a<!-- build:zz -->B<!-- /build:zz --><nav>", "put(): қосу")
eq((B.put(one, "zz", "B", [r"<nav>"]), B.put(one, "zz", "V", []), B.put(one, "zz", "", [])), (one, one.replace(">B<", ">V<"), "a<nav>"), "put(): қайталау, ауыстыру, алып тастау")
eq((B.plain(r"$n$-дәрежелі $\int \sin^3 x\cos^2 x\,dx$ түбірлер"), B.words("Түбір, түбір $x$", "Матрица мен AB")), ("n-дәрежелі … түбірлер", "түбір матрица мен"), "plain(), words()")
real = (B.MATH, B.DATA, B.write_page)
B.MATH, B.DATA = TMP / "math", TMP / "data"
(B.MATH / "lectures").mkdir(parents=True), B.DATA.mkdir()
for name in ("index.html", "practice.html", "lectures/week-33.html", "lectures/week-34.html"):
    shutil.copy(real[0] / name, B.MATH / name)
B.write_page = lambda path, text: [B.save(path, text), 1][1]
rep = make(variants=FULL)
B.save(B.data_path("mysal"), '/* src:0 */\n(window.CS50KZ_TALDAU = window.CS50KZ_TALDAU || {})["mysal"] = ' + json.dumps({**rep.data, "order": 33}, ensure_ascii=False) + ";\n")
eq(len(B.chapters()), 0, "беті жоқ тарау хабқа шықпайды")
out = B.node({"tex": [], "keys": [], "mathml": B.page_math(rep.meta)})
B.save(B.MATH / "taldau-mysal.html", B.chapter_page(rep.meta, [[s, d, m] for (s, d), m in zip(B.page_math(rep.meta), out["mathml"])]))
(B.DATA / "math-taldau-buzyq.js").write_text("жарты", encoding="utf-8"), (B.MATH / "taldau-buzyq.html").write_text("", encoding="utf-8")
err, sys.stderr = sys.stderr, open(TMP / "err.txt", "w", encoding="utf-8")
B.hub()
again = B.hub()
sys.stderr.close()
sys.stderr = err
check("math-taldau-buzyq.js оқылмады" in (TMP / "err.txt").read_text(encoding="utf-8"), "бұзық дерек файлы ескертіліп, қалғаны жиналады")
eq(again, 0, "--hub қайта іске қосқанда ештеңе өзгермейді")
page = {n: (B.MATH / n).read_text(encoding="utf-8") for n in ("taldau.html", "taldau-mysal.html", "index.html", "practice.html", "lectures/week-33.html", "lectures/week-34.html")}
check('href="taldau-mysal.html#syzyqtyq"' in page["taldau.html"] and "<b>1</b> тарау, <b>1</b> есеп түрі, <b>30</b> есеп" in page["taldau.html"] and "buzyq" not in page["taldau.html"], "хаб: тек дайын тарау, саны есептелген")
check('href="../taldau-mysal.html#syzyqtyq"' in page["lectures/week-33.html"] and "mx-taldau" not in page["lectures/week-34.html"], "сілтеме тек байланған сабақта")
check(page["lectures/week-33.html"].count("<!-- build:mtaldau -->") == 1 and page["index.html"].count("<!-- build:mtalcard -->") == page["index.html"].count("<!-- build:mtalhero -->") == 1 and page["practice.html"].count('class="mx-tallink"') == 1, "сабақ, курс және жаттықтырғыш сілтемелері бір реттен")
s = page["taldau-mysal.html"]
check(all(w in s for w in ('data-taldau="mysal"', "1-нұсқаның шешімі", "Қатесін тап", "Неге?", "<math", 'id="mt-app" hidden', "math-taldau.js", "<noscript>")) and "$" not in re.sub(r"(?s)<annotation.*?</annotation>|<script.*?</script>", "", s.split("taldau:begin")[1]), "тарау беті: JavaScript-сіз де толық мәтін")
check("math-taldau-mysal" not in s and "assets/data/" not in s.split("taldau:begin")[1].split("taldau:end")[0], "беттің ішінде жабық дерек файлына тікелей сілтеме жоқ")
entry = B.search_entries()
check(len(entry) == 1 and entry[0]["u"] == "math/taldau-mysal.html#syzyqtyq" and "$" not in entry[0]["t"] and "\\" not in entry[0]["h"] + entry[0]["t"], f"іздеу жазбасы: {entry}")
(B.DATA / "math-taldau-mysal.js").unlink()
B.hub()
check("mx-taldau" not in (B.MATH / "lectures/week-33.html").read_text(encoding="utf-8") and "mtallink" not in (B.MATH / "practice.html").read_text(encoding="utf-8"), "тарау өшсе, сілтемелері де кетеді")
B.MATH, B.DATA, B.write_page = real
shutil.rmtree(TMP)

# ---------------------------------------------------------------- дискідегі дайын тараулар
import math_plan as P  # noqa: E402
for c in B.chapters():
    s = B.data_path(c["slug"]).read_text(encoding="utf-8")
    check(s.startswith("/* © 2026 AO17") and len(s.encode()) < 1.2 * B.SIZE_LIMIT, f"{c['slug']}: авторлық жол мен көлемі ({len(s.encode())} байт)")
    check(all(0 <= w < P.TOTAL for w in c["weeks"]) and all(set(t_["w"]) <= set(c["weeks"]) for t_ in c["types"]), f"{c['slug']}: сабақ нөмірлері")
    check(c["n"] == 30 * len(c["types"]), f"{c['slug']}: әр түрде 30 нұсқа")
check(any(c["slug"] == "kompleks" and len(c["types"]) == 9 for c in B.chapters()), "үлгі тарау kompleks: 9 түр")

print(f"math_taldau_test: {ok} дұрыс, {fail} қате")
sys.exit(1 if fail else 0)
