#!/usr/bin/env python3
# © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама (LICENSE-PROPRIETARY.md, COPYRIGHT.md).
"""Математика: тереңдік қабаты - AO17 түсіндіру стандартының 10 деңгейі (docs/EXPLANATION-STANDARD.md, docs/MATH-COURSE-GUIDE.md §4.5).

Сабақ бетіне төрт нәрсе қосылады (бар бөлімдер өзгермейді):
  1) «Тереңдікті таңдаңыз» навигаторы: 10 деңгей, әрқайсысы сабақтың нақты бөліміне сілтеме; үш жол (жылдам, толық, университет).
  2) h2#origin «Шығу тегі»: ұғым қандай сұрақтан туды (уақыт сызығы).
  3) h2#lab «Зертхана»: алдымен болжа, сосын өлше, бақыла, түсіндір. Түрлері: diff (айырымдық
     қатынас), riemann (Риман қосындылары), shift (g(x) = f(x - a) мәндері: графиктің жылжуы),
     power (2×2 матрицаның дәрежелері M^n және жоғарғы жолдың қатынасы (M^n)11/(M^n)12), dice (сүйек ойынын
     модельдеу: алғашқы N ойындағы ұтыс жиілігі; кездейсоқ сандар - тұрақты seed-ті mulberry32, кесте әр ашылғанда бірдей).
  4) h2#apply «Қолданыс» (кіріспесі - apply_lead) және h2#mastery «Шеберлік»: ойлау қатесін табу (әр қате жауап - нақты
     қате ой) және «шын ба, жалған ба».

Дерек: tools/math_depth/<slug>/d<k>.py, ішінде DEPTH = dict(levels, origin, lab, apply_lead, apply, diagnose, claims).
Мәтінде TeX $...$ және **қалың**; HTML-ді генератор экрандайды (< белгісін қалыпты жазыңыз).
Есептелетін әр нәтиже sympy-мен тексеріледі: lab.answer (туынды, интеграл, төбенің орны, дәрежелер қатынасының шегі не
ұтыс ықтималдығы), lab.wrong кілттері (жауапқа тең емес, tol + wtol-дан алыс, бір-бірінен 2·wtol-дан алыс), егіз-мысал,
lab/apply/diagnose/claims[].v (матрица да болады). dice түрінде бетте көрінетін модельдеу (JS-тің Python көшірмесі) ең
үлкен N-де дәл мәннен 3σ-дан алыс болмауы керек.

  python3 tools/math_depth.py            # беттерге енгізу (тексерістермен)
  python3 tools/math_depth.py --check    # беттер сәйкес пе және тексерістер өте ме (өзгертпейді)

Әр бөлік <!--depth-->…<!--/depth--> ішінде, қайта іске қосу қауіпсіз. Орындары басқа қабаттармен (math_easy_inject, math_explain,
math_pedagogy) қақтығыспайды: навигатор «Бір сөйлеммен» алдында, «Шығу тегі» «Қысқаша еске салу» алдында, зертхана
«Интерактивті есептер» алдында (есептер аймағынан тыс), қолданыс пен шеберлік «Қорытынды формулалар» алдында.
"""
import hashlib
import html
from fractions import Fraction
import importlib.util
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
import math_plan as P  # noqa: E402

SRC = ROOT / "tools" / "math_depth"
LECT = ROOT / "math" / "lectures"
OPEN, CLOSE = "<!--depth-->", "<!--/depth-->"
STRIP = re.compile(re.escape(OPEN) + r".*?" + re.escape(CLOSE) + r"\n?[ \t]*", re.S)

# AO17 түсіндіру стандарты: 10 деңгей (атаулары барлық академияда бірдей)
LEVELS = ["Интуиция", "Неге керек", "Шығу тегі", "Көрнекі бейне", "Механизм",
          "Формаль теория", "Қорытып шығару", "Тәжірибе", "Қолданыс", "Шеберлік"]
PATHS = [("quick", "Жылдам түсіну", [1, 2, 4, 9]),
         ("full", "Толық жол", list(range(1, 11))),
         ("uni", "Университет деңгейі", [5, 6, 7, 8, 10])]
NEW_IDS = ("origin", "lab", "apply", "mastery")
# Зертхана түрлері және әр түрдің қосымша кілттері: diff - айырымдық қатынас (h -> 0), riemann - Риман қосындылары (n -> ∞),
# shift - g(x) = f(x - a) мәндерінің кестесі (төбе қай x-те, a - жылжу), power - 2×2 бүтін матрицаның дәрежелері
# (name - атауы, m - элементтері, ns - дәрежелер; өлшенетіні (M^n)11/(M^n)12, n -> ∞), dice - сүйек ойыны (game - ойынның
# сипаттамасы, бір ойында rolls рет dice сүйек лақтырылады, ұтыс - кемінде бір лақтыруда барлық сүйек face көрсетеді;
# seed - кездейсоқ сандар генераторының бастамасы, ns - ойын саны N; өлшенетіні ұтыс жиілігі, N -> ∞)
BASE = ("predict", "answer", "truth", "observe", "explain")
KINDS = {"diff": ("tex", "f", "a", "hs"), "riemann": ("tex", "f", "a", "b", "ns"), "shift": ("tex", "f", "a", "xs"),
         "power": ("tex", "name", "m", "ns"), "dice": ("game", "rolls", "dice", "face", "seed", "ns")}
M32 = 0xFFFFFFFF


def md(t):
    return re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", html.escape(t, quote=False))


def _load(path):
    spec = importlib.util.spec_from_file_location(f"math_depth_{path.parent.name}_{path.stem}", path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod.DEPTH


def _strings(x):
    if isinstance(x, str):
        yield x
    elif isinstance(x, dict):
        for v in x.values():
            yield from _strings(v)
    elif isinstance(x, (list, tuple)):
        for v in x:
            yield from _strings(v)


def check(D, name):
    errs = []
    lv = D.get("levels") or []
    if len(lv) != 10:
        errs.append(f"деңгей саны {len(lv)}: дәл 10 керек")
    ids = [a for a, _ in lv]
    for need in NEW_IDS:
        if need not in ids:
            errs.append(f"деңгейлер ішінде «{need}» бөлімі жоқ")
    if len(set(ids)) != len(ids):
        errs.append("деңгейлер бір бөлімге қайталанып сілтейді")
    o = D.get("origin") or {}
    if not o.get("lead") or len(o.get("events") or []) < 3:
        errs.append("origin: lead және кемінде 3 оқиға керек")
    lab = D.get("lab") or {}
    kind = lab.get("kind", "diff")
    if kind not in KINDS:
        errs.append(f"lab.kind: «{kind}» белгісіз ({', '.join(KINDS)})")
    for k in BASE + KINDS.get(kind, ()):
        if k not in lab:
            errs.append(f"lab: «{k}» жоқ")
    if kind == "diff":
        hs = lab.get("hs") or []
        if not any(float(h) > 0 for h in hs) or not any(float(h) < 0 for h in hs) or any(float(h) == 0 for h in hs):
            errs.append("lab.hs: оң және теріс h керек, h = 0 болмайды")
    if kind == "riemann":
        ns_ = [int(n) for n in lab.get("ns") or []]
        if len(ns_) < 4 or ns_ != sorted(set(ns_)) or ns_[0] < 1 or ns_[-1] < 100:
            errs.append("lab.ns: кемінде 4 өсетін n керек, ең үлкені 100-ден кем емес")
    if kind == "shift":
        xs_ = [Fraction(str(v)) for v in lab.get("xs") or []]
        ans = Fraction(str(lab.get("answer", 0)))
        if len(xs_) < 5 or xs_ != sorted(set(xs_)) or ans not in xs_ or not xs_[0] < ans < xs_[-1]:
            errs.append("lab.xs: кемінде 5 өсетін x керек, жауап солардың бірі болсын және оның екі жағында да мән болсын")
        if Fraction(str(lab.get("a", 0))) == 0:
            errs.append("lab.a: жылжу нөл болмайды")
        tw_ = lab.get("twin")
        if tw_ and not (tw_.get("rel") and tw_.get("ys")):
            errs.append("lab.twin: shift түрінде rel (= 0 теңдеуінің сол жағы) және ys (y-тің тармақтары) керек")
    if kind == "power":
        mat2 = lambda m: isinstance(m, list) and len(m) == 2 and all(isinstance(r, list) and len(r) == 2 and all(type(e) is int for e in r) for r in m)  # noqa: E731
        if not mat2(lab.get("m")):
            errs.append("lab.m: 2×2 бүтін сандар матрицасы керек, мысалы [[1, 1], [1, 0]]")
        ns_ = [int(n) for n in lab.get("ns") or []]
        if len(ns_) < 4 or ns_ != sorted(set(ns_)) or ns_[0] < 1 or ns_[-1] < 10:
            errs.append("lab.ns: кемінде 4 өсетін дәреже керек (1-ден бастап), ең үлкені 10-нан кем емес")
        tw_ = lab.get("twin")
        for nm in [lab.get("name")] + ([tw_.get("name")] if tw_ else []):
            if not re.fullmatch(r"[A-Z]", str(nm or "")):
                errs.append(f"lab.name: матрицаның атауы - бір латын бас әрпі («{nm}» емес)")
        if tw_ and not (mat2(tw_.get("m")) and tw_.get("tex") and tw_.get("note") and int(tw_.get("period") or 0) >= 2):
            errs.append("lab.twin: power түрінде m (2×2 бүтін), tex, note және period (кемінде 2) керек")
    if kind == "dice":
        pos = lambda v: type(v) is int and v >= 1  # noqa: E731
        games = [lab] + ([lab["twin"]] if lab.get("twin") else [])
        for g in games:
            if not (pos(g.get("rolls")) and pos(g.get("dice")) and type(g.get("face")) is int and 1 <= g["face"] <= 6
                    and type(g.get("seed")) is int and 0 <= g["seed"] <= M32):
                errs.append("lab: dice түрінде rolls пен dice (бүтін, >= 1), face (1-6) және seed (0 <= seed < 2^32) керек")
        ns_ = [int(n) for n in lab.get("ns") or []]
        if len(ns_) < 4 or ns_ != sorted(set(ns_)) or ns_[0] < 10 or ns_[-1] < 10000:
            errs.append("lab.ns: кемінде 4 өсетін N керек (10-нан бастап), ең үлкені 10000-нан кем емес")
        elif any(pos(g.get("rolls")) and pos(g.get("dice")) and g["rolls"] * g["dice"] * ns_[-1] > 5_000_000 for g in games):
            errs.append("lab: бір модельдеуде 5 миллионнан көп лақтыру (rolls · dice · ең үлкен N) - бетте баяу")
        tw_ = lab.get("twin")
        if tw_ and not (tw_.get("label") and tw_.get("note") and tw_.get("answer")):
            errs.append("lab.twin: dice түрінде label (батырманың мәтіні), note және answer керек")
    if "wtol" in lab and not (type(lab["wtol"]) in (int, float) and 0 <= lab["wtol"] < 0.5):
        errs.append("lab.wtol: 0 мен 0,5 арасындағы сан (қате болжамды тану аралығы)")
    for k in lab.get("wrong", {}):
        try:
            kv = Fraction(str(k))
        except (ValueError, ZeroDivisionError):
            errs.append(f"lab.wrong: «{k}» сан емес (бүтін, ондық не жай бөлшек: 2, 1.5, 2/3)")
            continue
        if kv and abs(kv) < Fraction(1, 10000):
            errs.append(f"lab.wrong: «{k}» тым кіші (|k| < 0,0001): бетте сан басқаша жазылады")
    if not D.get("apply_lead"):
        errs.append("apply_lead: «Қолданыс» бөлімінің кіріспесі керек (осы сабақтың салаларын біріктіретін сұрақ)")
    if len(D.get("apply") or []) < 3:
        errs.append("apply: кемінде 3 сала керек")
    dg = D.get("diagnose") or []
    if len(dg) < 3:
        errs.append("diagnose: кемінде 3 сұрақ керек")
    for i, q in enumerate(dg, 1):
        oks = [x for x in q["opts"] if x[1] is None]
        if len(oks) != 1:
            errs.append(f"diagnose {i}: дұрыс жауап дәл біреу болуы керек")
        if any(x[1] is not None and not (x[1] and x[2]) for x in q["opts"]) or len(q["opts"]) < 3:
            errs.append(f"diagnose {i}: әр қате жауапқа қате ойдың атауы мен түсіндірмесі керек (кемінде 3 нұсқа)")
        if not (q.get("follow") and all(q["follow"])):
            errs.append(f"diagnose {i}: тексеру сұрағы (follow) керек")
    cl = D.get("claims") or []
    if len(cl) < 3 or not any(c["true"] for c in cl) or all(c["true"] for c in cl):
        errs.append("claims: кемінде 3 тұжырым, шыны да, жалғаны да болсын")
    for s in _strings(D):
        if s.replace(r"\$", "").count("$") % 2:
            errs.append(f"жұп емес $: {s[:60]}")
        if "&lt;" in s or "&gt;" in s or "&amp;" in s:
            errs.append(f"HTML мнемоникасы жазылмайды (генератор өзі экрандайды): {s[:60]}")
        for m in re.finditer(r"\$([^$]+)\$", s):
            if re.search(r"[әғқңөұүһіА-Яа-яЁё]", m.group(1)):
                errs.append(f"TeX ішінде кирилл әрпі: ${m.group(1)[:40]}$")
    if errs:
        raise SystemExit(f"{name}: " + "; ".join(errs))
    return D


def verify(D, name):
    try:
        import sympy as sp
    except ImportError:
        raise SystemExit("math_depth: sympy орнатылмаған (pip install sympy)")
    ns = {k: getattr(sp, k) for k in dir(sp) if not k.startswith("_")}
    for s in "x t q w".split():
        ns[s] = sp.Symbol(s, real=True)
    ns["n"], ns["k"] = sp.Symbol("n", positive=True, integer=True), sp.Symbol("k", integer=True)
    safe = {"__builtins__": {}}
    bad = []

    def ev(src):
        return sp.sympify(eval(src, safe, ns))

    def vcheck(where, vs):
        for lhs, rhs in vs:
            try:
                dd = sp.simplify(ev(lhs) - ev(rhs))
                # матрица да тексеріледі: айырмасы нөл матрица болуы керек (өлшемі басқа болса - қате)
                ok = dd.is_zero_matrix is True if isinstance(dd, sp.MatrixBase) else dd == 0
            except Exception as e:  # noqa: BLE001
                ok, lhs = False, f"{lhs} (қате: {e})"
            if not ok:
                bad.append(f"{name} {where}: {lhs} ≠ {rhs}")

    lab = D["lab"]
    kind = lab.get("kind", "diff")
    x = ns["x"]
    fx = lambda src: sp.sympify(src.replace("^", "**").replace("abs(", "Abs("), locals={"x": x})  # noqa: E731
    # жауап: сан («8/3», «1.75») дәл бөлшек ретінде, өрнек («(1+sqrt(5))/2») sympy-мен
    exact = lambda v: sp.Rational(str(v)) if re.fullmatch(r"-?\d+(?:\.\d+)?(?:/\d+)?", str(v)) else sp.sympify(str(v).replace("^", "**"))  # noqa: E731
    ans = exact(lab["answer"])
    if kind not in ("power", "dice"):
        f, a = fx(lab["f"]), sp.Rational(str(lab["a"]))
    if kind == "dice":
        # дәл ықтималдық санау арқылы; бетте көрінетін модельдеу (сол seed) оны адастырмайды
        d, what = _dice_p(lab), f"P(ұтыс), {lab['rolls']} лақтыру × {lab['dice']} сүйек"
        bad += _dice_sim(lab, d, [int(n) for n in lab["ns"]], f"{name} lab")
    elif kind == "power":
        # бетте JS дәрежелерді бүтін сандармен есептейді: элементтер 2^53-тен кіші, (M^n)12 нөл емес (қатынас анықталған)
        M, ns_ = sp.Matrix(lab["m"]), [int(v) for v in lab["ns"]]
        for k in ns_:
            P = M ** k
            if P[0, 1] == 0 or max(abs(e) for e in P) >= 2 ** 53:
                bad.append(f"{name} lab: n={k} кезінде (M^n)12 = 0 не элементі 2^53-тен үлкен (бетте дәл есептелмейді)")
        # шек: деректегі ең үлкен n-нен әлдеқайда үлкен екі көрші дәрежеде қатынас жауаптан 10^-9-дан аз ауытқиды
        big = max(60, 3 * ns_[-1])
        rs = [P[0, 0] / P[0, 1] if P[0, 1] != 0 else sp.nan for P in (M ** big, M ** (big + 1))]
        near = all(r.is_finite and abs(float(r) - float(ans)) < 1e-9 for r in rs)
        d = ans if near else (sp.N(rs[-1], 15) if rs[-1].is_finite else sp.nan)
        what = f"(M^n)11/(M^n)12 (n = {big}, {big + 1})"
    elif kind == "diff":
        d, what = sp.diff(f, x).subs(x, a), f"f'({lab['a']})"
    elif kind == "shift":
        # g(x) = f(x - a): жалғыз ең кіші нүкте (төбе), ол өлшенетін x-тердің ішінде де ең кіші мән береді
        g = f.subs(x, x - a)
        mins = [r for r in sp.solve(sp.diff(g, x), x) if r.is_real and sp.diff(g, x, 2).subs(x, r) > 0]
        d, what = (mins[0] if len(mins) == 1 else sp.nan), f"f(x-({lab['a']})) төбесі"
        vals = {sp.Rational(str(p)): g.subs(x, sp.Rational(str(p))) for p in lab["xs"]}
        low = min(vals.values())
        if [p for p, v in vals.items() if v == low] != [d]:
            bad.append(f"{name} lab: xs ішіндегі ең кіші мән жалғыз болуы және төбеде ({d}) болуы керек")
    else:
        b = sp.Rational(str(lab["b"]))
        d, what = sp.integrate(f, (x, a, b)), f"∫ {lab['a']}..{lab['b']}"
        # сандық тексеріс: ең үлкен n-де екі қосынды да интегралға жақын
        n = int(lab["ns"][-1])
        F, dx = sp.lambdify(x, f), float(b - a) / n
        lo = dx * sum(F(float(a) + i * dx) for i in range(n))
        hi = dx * sum(F(float(a) + i * dx) for i in range(1, n + 1))
        if abs(lo - float(d)) > 0.01 * max(1, abs(float(d))) or abs(hi - float(d)) > 0.01 * max(1, abs(float(d))):
            bad.append(f"{name} lab: n={n} кезінде L={lo:.4f}, R={hi:.4f} интегралдан ({float(d):.4f}) алыс")
    if sp.simplify(d - ans) != 0:
        bad.append(f"{name} lab: {what} = {d}, ал answer = {lab['answer']}")
    tol, wt = float(lab.get("tol", 0)), float(lab.get("wtol", 0))
    keys = []
    for k in lab.get("wrong", {}):
        kv = sp.Rational(str(k))
        gap = abs(float(sp.N(kv - ans)))
        if gap == 0:
            bad.append(f"{name} lab.wrong: {k} - дұрыс жауап, қате болжам емес")
        elif gap <= tol + wt:
            # бетте tol ішіндегі болжам «өте жақын» саналады: бұл қатенің түсіндірмесін ешкім көрмейді
            bad.append(f"{name} lab.wrong: {k} жауаптан tol + wtol = {tol + wt} ішінде, «қате болжам» бола алмайды")
        keys.append((float(kv), k))
    keys.sort()
    for (v1, k1), (v2, k2) in zip(keys, keys[1:]):
        if v2 - v1 <= 2 * wt:  # бір болжамға екі түсіндірме шықпасын (wtol = 0 болса - бірдей мән: 2/3 пен 4/6)
            bad.append(f"{name} lab.wrong: {k1} мен {k2} тану аралықтары (± wtol = {wt}) қиылысады")
    vcheck("lab", lab.get("v", []))
    tw = lab.get("twin")
    if tw and kind == "diff":  # туындысы жоқ нүкте: оң және теріс жақты қатынастың шегі әртүрлі
        g = fx(tw["f"])
        b, h = sp.Rational(str(tw["a"])), sp.Symbol("h", positive=True)
        r = sp.limit((g.subs(x, b + h) - g.subs(x, b)) / h, h, 0)
        L = sp.limit((g.subs(x, b - h) - g.subs(x, b)) / (-h), h, 0)
        if r == L:
            bad.append(f"{name} lab.twin: {tw['f']} функциясының {tw['a']}-дегі туындысы бар ({r}), «туындысы жоқ» мысал емес")
    if tw and kind == "riemann":  # интегралдың шекті мәні жоқ
        g = fx(tw["f"])
        val = sp.integrate(g, (x, sp.Rational(str(tw["a"])), sp.Rational(str(tw["b"]))))
        if val.is_finite:
            bad.append(f"{name} lab.twin: {tw['f']} интегралы шекті ({val}), «интегралы жоқ» мысал емес")
    if tw and kind == "shift":  # функция емес: тармақтар теңдеуді қанағаттандырады, кемінде бір x-ке екі әртүрлі y
        y = sp.Symbol("y", real=True)
        rel = sp.sympify(tw["rel"].replace("^", "**"), locals={"x": x, "y": y})
        ys = [fx(src) for src in tw["ys"]]
        for src, br in zip(tw["ys"], ys):
            if sp.simplify(rel.subs(y, br)) != 0:
                bad.append(f"{name} lab.twin: y = {src} тармағы {tw['rel']} = 0 теңдеуін қанағаттандырмайды")
        if not any(len({v for v in (br.subs(x, sp.Rational(str(p))) for br in ys) if v.is_real}) >= 2 for p in lab["xs"]):
            bad.append(f"{name} lab.twin: өлшенетін x-тердің ешқайсысында екі y жоқ, «функция емес» мысал емес")
    if tw and kind == "dice":  # пропорция ережесі (rolls · (1/6)^dice) екі ойынға бірдей баға береді, ал шын ықтималдықтар әртүрлі
        pw = _dice_p(tw)
        if sp.simplify(pw - exact(tw["answer"])) != 0:
            bad.append(f"{name} lab.twin: ұтыс ықтималдығы ≈ {sp.N(pw, 10)}, ал answer = {tw['answer']}")
        naive = lambda g: g["rolls"] * sp.Rational(1, 6) ** g["dice"]  # noqa: E731
        if naive(tw) != naive(lab) or pw == ans:
            bad.append(f"{name} lab.twin: пропорция бағасы екі ойында бірдей ({naive(lab)}), ал шын ықтималдық әртүрлі болуы керек")
        bad += _dice_sim(tw, pw, [int(n) for n in lab["ns"]], f"{name} lab.twin")
    if tw and kind == "power":  # дәрежелер шекке жақындамайды: period қадам сайын қайталанады, одан ертерек емес
        R, per = sp.Matrix(tw["m"]), int(tw["period"])
        E = sp.eye(2)
        if R ** per != E or any(R ** k == E for k in range(1, per)):
            bad.append(f"{name} lab.twin: {tw['m']} дәрежелерінің периоды {per} емес")
    if tw:
        vcheck("lab.twin", tw.get("v", []))

    for i, ap in enumerate(D["apply"], 1):
        vcheck(f"apply {i}", ap.get("v", []))
    for i, q in enumerate(D["diagnose"], 1):
        vcheck(f"diagnose {i}", q.get("v", []))
    for i, c in enumerate(D["claims"], 1):
        vcheck(f"claims {i}", c.get("v", []))
    return bad


def _dice_p(g):
    """Ұтыс ықтималдығы, дәл: бір лақтырудың 6^dice нәтижесінің біреуінде ғана барлық сүйек face көрсетеді, ұтылыс - rolls
    лақтырудың ешқайсысында ол шықпау, яғни 6^(dice·rolls) тең мүмкіндікті тізбектің (6^dice - 1)^rolls-і (көбейту ережесі).
    Кеңістік кіші болса (10^6 тізбекке дейін), әр тізбекті тікелей санап, формуланы салыстырамыз."""
    import itertools
    import sympy as sp
    r, k, face = g["rolls"], g["dice"], g["face"]
    p = 1 - sp.Rational((6 ** k - 1) ** r, 6 ** (k * r))
    if 6 ** (k * r) <= 10 ** 6:
        won = sum(1 for t in itertools.product(range(1, 7), repeat=k * r) if any(all(v == face for v in t[i * k:(i + 1) * k]) for i in range(r)))
        if sp.Rational(won, 6 ** (k * r)) != p:
            raise SystemExit(f"math_depth: ұтыс ықтималдығы тікелей санағанда {won}/{6 ** (k * r)}, формуламен {p}")
    return p


def _dice_play(g, ns):
    """assets/js/math-course.js depthLab (dice) көшірмесі: mulberry32(seed), бір ұзақ тәжірибе; әр ойын rolls · dice сүйек
    алады (ерте тоқтамай, JS-пен бірдей), сүйек = 1 + ⌊6u / 2^32⌋. Нәтиже: {N: алғашқы N ойындағы ұтыс саны}."""
    s, face, rolls, dice = g["seed"] & M32, g["face"], g["rolls"], g["dice"]
    want, hits, out = set(ns), 0, {}
    for i in range(1, max(ns) + 1):
        won = False
        for _ in range(rolls):
            allf = True
            for _ in range(dice):
                s = (s + 0x6D2B79F5) & M32
                t = ((s ^ (s >> 15)) * (1 | s)) & M32
                t = ((t + (((t ^ (t >> 7)) * (61 | t)) & M32)) & M32) ^ t
                if 1 + ((((t ^ (t >> 14)) & M32) * 6) >> 32) != face:
                    allf = False
            won = won or allf
        hits += won
        if i in want:
            out[i] = hits
    return out


def _dice_sim(g, p, ns, where):
    """Бетте көрінетін ең үлкен N-дегі жиілік дәл мәннен 3σ-дан алыс болмасын (σ = √(p(1 - p)/N)): кесте оқушыны адастырмасын."""
    N = max(ns)
    h = _dice_play(g, ns)[N]
    sig = (float(p) * (1 - float(p)) / N) ** 0.5
    if abs(h / N - float(p)) > 3 * sig:
        return [f"{where}: seed = {g['seed']} модельдеуінде N = {N} кезіндегі жиілік {h / N:.4f}, дәл мәннен ({float(p):.4f}) 3σ = {3 * sig:.4f}-дан алыс - басқа seed алыңыз"]
    return []


def nav(D, key):
    lv = D["levels"]
    paths = "".join(f'<button type="button" data-path="{p}" aria-pressed="{"true" if p == "full" else "false"}">{html.escape(t)} <small>{len(ns)} деңгей</small></button>'
                    for p, t, ns in PATHS)
    al = lambda i, desc: (f' aria-label="{html.escape(x)}"' if (x := say(f"{i:02d} {LEVELS[i - 1]}. {desc}")) else "")  # noqa: E731
    items = "\n".join(f'          <li data-lv="{i}"><a href="#{aid}"{al(i, desc)}><span class="mx-depth-n">{i:02d}</span><span class="mx-depth-name">{LEVELS[i - 1]}</span>'
                      f'<span class="mx-depth-d">{md(desc)}</span></a></li>' for i, (aid, desc) in enumerate(lv, 1))
    data = html.escape(json.dumps({p: ns for p, _, ns in PATHS}, separators=(",", ":")), quote=True)
    return f'''{OPEN}<nav class="mx-depth" aria-labelledby="depth-t" data-key="{key}" data-paths="{data}">
        <p class="mx-depth-t" id="depth-t">Тереңдікті таңдаңыз</p>
        <p class="mx-depth-lead">Сабақ 10 деңгейден тұрады: қарапайым суреттен университеттік дәлелге дейін. Деңгейді бассаңыз, сабақтың сол бөліміне өтесіз.</p>
        <div class="mx-depth-paths" role="group" aria-label="Оқу жолы" hidden>{paths}</div>
        <ol class="mx-depth-list">
{items}
        </ol>
        <p class="mx-depth-prog" aria-live="polite"></p>
      </nav>{CLOSE}
      '''


def origin(D):
    o = D["origin"]
    ev = "\n".join(f'        <li><span class="mx-t-when">{md(w)}</span> <b class="mx-t-who">{md(who)}</b><p>{md(t)}</p></li>' for w, who, t in o["events"])
    out = f'<p class="mx-o-outro"><b>Сабаққа байланысы.</b> {md(o["outro"])}</p>\n' if o.get("outro") else ""
    return f'''{OPEN}<h2 id="origin">Шығу тегі: ұғым қандай сұрақтан туды</h2>
      <p>{md(o["lead"])}</p>
      <ol class="mx-timeline">
{ev}
      </ol>
      {out}      {CLOSE}
      '''


def _num(v):
    """Деректегі жауап («8/3», 6, «(1+sqrt(5))/2») -> JSON саны: бүтін болса бүтін, әйтпесе float."""
    try:
        q = Fraction(str(v))
    except ValueError:  # өрнек: иррационал жауап (мысалы алтын қима) сандық мәнімен
        import sympy as sp
        return float(sp.sympify(str(v).replace("^", "**")))
    return q.numerator if q.denominator == 1 else float(q)


def _jsnum(v):
    """Қате болжамның кілті беттегі data-wrong-та assets/js/math-course.js fmtNum пішімінде: бүтін болса бүтін, әйтпесе 10 мәнді
    цифрға дейін (2/3 -> 0.6666666667). JS оны болжаммен сан ретінде салыстырады (wtol аралығымен)."""
    x = float(Fraction(str(v)))
    return str(round(x)) if abs(x - round(x)) < 1e-9 else repr(float(f"{x:.10g}"))


def _grp(n):
    """Үлкен бүтін сан топтап жазылады (10 000, 100 000), төрт таңбалы сан топталмайды - JS-тегі grp-пен бірдей."""
    s = str(int(n))
    return s if len(s) <= 4 else f"{int(n):,}".replace(",", "\u00a0")


def lab(D):
    L = D["lab"]
    kind = L.get("kind", "diff")
    a = L.get("a")
    cfg = {"kind": kind, "answer": _num(L["answer"])}
    if kind not in ("power", "dice"):
        cfg.update(f=L["f"], a=a)
    if L.get("tol"):
        cfg["tol"] = float(L["tol"])
    if L.get("wtol"):
        cfg["wtol"] = float(L["wtol"])
    if kind == "diff":
        cfg["hs"] = L["hs"]
        setup = f'функция ${md(L["tex"])}$, нүкте $x={a}$'
        btns = "".join(f'<button type="button" data-h="{html.escape(h)}">h = {html.escape(h.replace(".", ","))}</button>' for h in L["hs"])
        measure = f'$h$ мәнін таңдаңыз: кестеге $\\frac{{f({a}+h)-f({a})}}{{h}}$ қатынасы қосылады. Оң да, теріс те $h$ алыңыз.'
        group, cap = "h мәні", "Айырымдық қатынастар кестесі"
        head = f'<th scope="col">$h$</th><th scope="col">$f({a}+h)$</th><th scope="col">Қатынас</th>'
        need = "Алдымен болжаңыз және кемінде үш $h$ өлшеңіз (оң да, теріс те)."
    elif kind == "shift":
        cfg["xs"] = [_num(v) for v in L["xs"]]
        A = Fraction(str(a))
        sh = f"x-{abs(A)}" if A > 0 else f"x+{abs(A)}"
        setup = f'функция ${md(L["tex"])}$ және оның жылжуы $g(x)=f({sh})$'
        btns = "".join(f'<button type="button" data-x="{_num(v)}">x = {str(_num(v)).replace(".", ",")}</button>' for v in L["xs"])
        measure = f'$x$ мәнін таңдаңыз: кестеге $f$ автоматына баратын кіріс ${sh}$ және шығыс $g(x)=f({sh})$ қосылады.'
        group, cap = "x мәні", "g(x) мәндерінің кестесі"
        head = f'<th scope="col">$x$</th><th scope="col">${sh}$</th><th scope="col">$g(x)$</th>'
        need = "Алдымен болжаңыз және кемінде үш $x$ өлшеңіз."
    elif kind == "power":
        N = L["name"]
        cfg["m"], cfg["ns"] = L["m"], [int(n) for n in L["ns"]]
        setup = f'матрица ${md(L["tex"])}$ және оның дәрежелері ${N}^n$'
        btns = "".join(f'<button type="button" data-n="{int(n)}">n = {int(n)}</button>' for n in L["ns"])
        measure = (f'Дәреже $n$-ді таңдаңыз: кестеге ${N}^n$ матрицасы және оның жоғарғы жолындағы екі элементтің қатынасы '
                   f'$({N}^n)_{{11}}/({N}^n)_{{12}}$ қосылады. Кіші $n$-нен бастап, үлкеніне дейін алыңыз.')
        group, cap = "n мәні", f"{N} матрицасының дәрежелері"
        head = f'<th scope="col">$n$</th><th scope="col">${N}^n$</th><th scope="col">$({N}^n)_{{11}}/({N}^n)_{{12}}$</th>'
        need = "Алдымен болжаңыз және кемінде үш $n$ өлшеңіз."
    elif kind == "dice":
        cfg.update({k: L[k] for k in ("rolls", "dice", "face", "seed")}, ns=[int(n) for n in L["ns"]])
        setup = md(L["game"])
        btns = "".join(f'<button type="button" data-n="{int(n)}">N = {_grp(n)}</button>' for n in L["ns"])
        measure = ("Ойын санын $N$ таңдаңыз. Компьютер бір ұзақ тәжірибе жасайды: ойынды қайта-қайта ойнап, ұтыстарды санайды. "
                   "Кестеге алғашқы $N$ ойындағы ұтыс саны мен ұтыс жиілігі (ұтыс саны бөлу $N$) қосылады. Кіші $N$-нен бастап, үлкеніне дейін алыңыз.")
        group, cap = "N мәні", "Ұтыс жиіліктерінің кестесі"
        head = '<th scope="col">$N$</th><th scope="col">Ұтыс саны</th><th scope="col">Жиілік</th>'
        need = "Алдымен болжаңыз және кемінде үш $N$ өлшеңіз."
    else:
        b = L["b"]
        cfg["b"], cfg["ns"] = b, [int(n) for n in L["ns"]]
        setup = f'функция ${md(L["tex"])}$, кесінді $[{a};{b}]$'
        btns = "".join(f'<button type="button" data-n="{int(n)}">n = {int(n)}</button>' for n in L["ns"])
        measure = "Бөлік санын $n$ таңдаңыз: кестеге сол жақ $L_n$ және оң жақ $R_n$ қосындылары қосылады. Кіші $n$-нен бастап, үлкеніне дейін алыңыз."
        group, cap = "n мәні", "Риман қосындыларының кестесі"
        head = '<th scope="col">$n$</th><th scope="col">$L_n$</th><th scope="col">$R_n$</th>'
        need = "Алдымен болжаңыз және кемінде үш $n$ өлшеңіз."
    wrong = "".join(f'<p class="mx-lab-why" data-wrong="{html.escape(_jsnum(k))}" hidden>{md(t)}</p>' for k, t in L.get("wrong", {}).items())
    twin = ""
    T = L.get("twin")
    if T:
        if kind == "shift":
            cfg["twin"] = {"ys": T["ys"]}
        elif kind == "power":
            cfg["twin"] = {"m": T["m"]}
        elif kind == "dice":
            cfg["twin"] = {k: T[k] for k in ("rolls", "dice", "face", "seed")}
        else:
            cfg["twin"] = {"f": T["f"], "a": T["a"], **({"b": T["b"]} if kind == "riemann" else {})}
        if kind == "diff":
            th, tcap, thead = "Тексер: туындысы жоқ нүкте", "Екінші функция үшін айырымдық қатынастар", '<th scope="col">$h$</th><th scope="col">Қатынас</th>'
        elif kind == "shift":
            th, tcap, thead = "Тексер: функция емес сәйкестік", "Екінші сәйкестік үшін y мәндері", '<th scope="col">$x$</th><th scope="col">$y$ мәндері</th>'
        elif kind == "power":
            th, tcap, thead = ("Тексер: дәрежелері тұрақтанбайтын матрица", f"{T['name']} матрицасының дәрежелері",
                               f'<th scope="col">$n$</th><th scope="col">${T["name"]}^n$</th>')
        elif kind == "dice":
            th, tcap, thead = ("Тексер: пропорция ережесі алдайтын ойын", "Екінші ойынның ұтыс жиіліктері",
                               '<th scope="col">$N$</th><th scope="col">Жиілік</th>')
        else:
            th, tcap, thead = "Тексер: интегралы жоқ жағдай", "Екінші функция үшін оң жақ қосындылар", '<th scope="col">$n$</th><th scope="col">$R_n$</th>'
        # батырма: dice - деректегі мәтін (label), басқа түрлер - «<формула> үшін өлшеу» (атауы aria-label-де)
        btxt = md(T["label"]) if kind == "dice" else f'${md(T["tex"])}$ үшін өлшеу'
        tal = "" if kind == "dice" else (f' aria-label="{html.escape(x)}"' if (x := say(f"${T['tex']}$ үшін өлшеу")) else "")
        # why - өлшегеннен кейін ашылатын түсіндірме (міндетті емес)
        why = f'\n            <p class="mx-lab-twin-why" hidden>{md(T["why"])}</p>' if T.get("why") else ""
        twin = f'''
          <li class="mx-lab-step" data-step="twin"><h3>{th}</h3>
            <p>{md(T["note"])}</p>
            <p><button type="button" class="btn secondary" data-lab-twin{tal}>{btxt}</button></p>
            <table class="math-table mx-lab-table" data-twin-table hidden><caption class="sr-only">{tcap}</caption>
              <thead><tr>{thead}</tr></thead><tbody></tbody></table>{why}
          </li>'''
    return f'''{OPEN}<h2 id="lab">Зертхана: алдымен болжа, сосын өлше</h2>
      <p>Ғалым алдымен болжайды, сосын өлшейді, соңында болжамы неге дұрыс не бұрыс болғанын түсіндіреді. Сіз де солай істейсіз: {setup}.</p>
      <div class="mx-lab" data-lab="{html.escape(json.dumps(cfg, separators=(",", ":"), ensure_ascii=False), quote=True)}">
        <ol class="mx-lab-steps">
          <li class="mx-lab-step" data-step="predict"><h3>Болжа</h3>
            <p>{md(L["predict"])}</p>
            <form class="mx-lab-pred"><label>Болжамыңыз <input name="p" inputmode="decimal" autocomplete="off" required></label> <button class="btn" type="submit">Болжамды бекіту</button></form>
            <p class="mx-lab-fb" aria-live="polite"></p>
          </li>
          <li class="mx-lab-step" data-step="measure"><h3>Өлше</h3>
            <p>{measure}</p>
            <div class="mx-lab-hs" role="group" aria-label="{group}">{btns}</div>
            <table class="math-table mx-lab-table"><caption class="sr-only">{cap}</caption>
              <thead><tr>{head}</tr></thead><tbody></tbody></table>
          </li>
          <li class="mx-lab-step" data-step="observe"><h3>Бақыла</h3>
            <p>{md(L["observe"])}</p>
            <p><button type="button" class="btn secondary" data-lab-reveal disabled>Өлшеуді болжаммен салыстыру</button> <small class="mx-lab-need">{need}</small></p>
            <div class="mx-lab-out" aria-live="polite"><p class="mx-lab-truth" hidden><b>Өлшеу:</b> {md(L["truth"])}</p><p class="mx-lab-res"></p>{wrong}</div>
          </li>
          <li class="mx-lab-step" data-step="explain"><h3>Түсіндір</h3>
            <p class="mx-lab-explain">{md(L["explain"])}</p>
          </li>{twin}
        </ol>
      </div>
      {CLOSE}
      '''


def apply_(D):
    items = "\n".join(f'''        <div class="mx-apply-i"><h3>{md(ap["area"])}</h3><p>{md(ap["what"])}</p><p>{md(ap["meaning"])}</p></div>''' for ap in D["apply"])
    return f'''<h2 id="apply">Қолданыс: бір ұғым, әртүрлі сала</h2>
      <p>{md(D["apply_lead"])}</p>
      <div class="mx-apply">
{items}
      </div>
'''


SUP = str.maketrans("0123456789n-T", "⁰¹²³⁴⁵⁶⁷⁸⁹ⁿ⁻ᵀ")
SUB = str.maketrans("0123456789n", "₀₁₂₃₄₅₆₇₈₉ₙ")
STRUCT = {"frac", "dfrac", "tfrac", "sqrt"}
SAY = {"infty": "∞", "cdot": "·", "pi": "π", "circ": "∘", "cup": " ∪ ", "cap": " ∩ ", "ne": " ≠ ", "neq": " ≠ ",
       "le": " ≤ ", "leq": " ≤ ", "ge": " ≥ ", "geq": " ≥ ", "to": " → ", "left": "", "right": "",
       "sum": "∑", "int": "∫", "dots": "…", "ldots": "…", "cdots": "⋯", "approx": " ≈ ", "times": "×", "pm": "±",
       "in": " ∈ ", "quad": " ", "qquad": " ", "Rightarrow": " ⇒ ", "mapsto": " ↦ ", "varphi": "φ", "psi": "ψ",
       **{g: chr(c) for g, c in (("alpha", 945), ("beta", 946), ("gamma", 947), ("delta", 948), ("Delta", 916), ("varepsilon", 949),
                                 ("epsilon", 1013), ("theta", 952), ("lambda", 955), ("mu", 956), ("sigma", 963), ("phi", 966), ("omega", 969))},
       **{f: f + " " for f in ("sin", "cos", "tan", "ln", "log", "exp", "min", "max", "lim", "det")}}
MATS = {"pmatrix": "()", "bmatrix": "[]", "vmatrix": "||"}


def _tex_say(s):
    """TeX формуласы -> экран оқитын мәтін (8/3, 2π, x ≠ 5, f⁻¹(x), ∫₀³ x² dx, (0, −1; 1, 0)); белгісіз команда болса None."""
    s = re.sub(r"\\[,;:!]", " ", s)
    s = re.sub(r"\\(?:text|mathrm|operatorname|mathbf|boldsymbol)\s*\{([^{}]*)\}", r"\1", s)
    s = re.sub(r"\^\s*\{?\s*\\circ\s*\}?", "°", s)  # 90^\circ -> 90°
    # матрица жол-жолымен: элементтер үтірмен, жолдар нүктелі үтірмен - (0, −1; 1, 0)
    s = re.sub(r"\\begin\{([pbv]matrix)\}(.*?)\\end\{\1\}", lambda m: MATS[m.group(1)][0] + "; ".join(
        ", ".join(c.strip() for c in row.split("&")) for row in m.group(2).split("\\\\")) + MATS[m.group(1)][1], s, flags=re.S)
    if any(c not in SAY and c not in STRUCT for c in re.findall(r"\\([A-Za-z]+)", s)) or "\\" in re.sub(r"\\[A-Za-z]+", "", s):
        return None
    # белгілер (π, ∞, ≠); команданың артындағы бос орын - тек бөлгіш. Бөлшек пен түбір - келесі қадамда
    s = re.sub(r"\\([A-Za-z]+)\s*", lambda m: m.group(0) if m.group(1) in STRUCT else SAY[m.group(1)], s)
    # жалғыз сан не жалғыз әріп жақшасыз, қалғаны жақшада: 1/(2a), ^(2π), (x−3)/2
    wrap = lambda e: e if re.fullmatch(r"\d+(?:[.,]\d+)?|[^\W\d_]", e) else f"({e})"  # noqa: E731
    prev = None
    while prev != s:  # ішкі жақшадан бастап: \dfrac{1}{\sqrt{x+1}}
        prev = s
        s = re.sub(r"\\sqrt\s*(?:\{([^{}]*)\}|(\w))", lambda m: "√" + wrap(m.group(1) if m.group(1) is not None else m.group(2)), s)
        s = re.sub(r"\\[dt]?frac\s*(\{[^{}]*\}|\w)\s*(\{[^{}]*\}|\w)", lambda m: wrap(m.group(1).strip("{}")) + "/" + wrap(m.group(2).strip("{}")), s)
    if "\\" in s:
        return None
    # дәреже мен индекс: Unicode белгісі бар болса ⁻¹, ₙ; әйтпесе ^(2π) түрінде
    script = lambda c, tab, mark: c.translate(tab) if all(ch in tab for ch in map(ord, c)) else mark + wrap(c)  # noqa: E731
    s = re.sub(r"\^\s*(?:\{([^{}]*)\}|(\S))", lambda m: script(m.group(1) if m.group(1) is not None else m.group(2), SUP, "^"), s)
    s = re.sub(r"_\s*(?:\{([^{}]*)\}|(\S))", lambda m: script(m.group(1) if m.group(1) is not None else m.group(2), SUB, "_"), s)
    s = s.replace("{", "").replace("}", "").replace("-", "−").replace("'", "′")
    return re.sub(r"\s*([<>=])\s*", r" \1 ", s)


def say(t):
    """Формуласы бар интерактив элементтің атауы (aria-label). KaTeX-тің MathML бөлігі батырма мен сілтеме атауына
    кірмейді: тек формула болса атау бос (axe: button-name), мәтінмен аралас болса сан түсіп қалады («бірлік оңға»).
    Формуласыз мәтінге не оқуға келмейтін формулаға "" қайтарады (атау мазмұннан алынады)."""
    if "$" not in t:
        return ""
    out = []
    for i, seg in enumerate(t.split("$")):
        if i % 2:
            r = _tex_say(seg)
            if r is None:
                return ""
            out.append(r)
        else:
            out.append(seg.replace("**", ""))
    return re.sub(r"\s+", " ", "".join(out)).strip()


def mastery(D, key):
    o = []
    for i, q in enumerate(D["diagnose"], 1):
        # нұсқалардың реті тұрақты (беттің --check-і үшін). Деректе дұрыс жауап бірінші жазылады, ал бетте оның орны
        # сұрақтан сұраққа бір қадамға жылжиды (4 сұрақта 4 орынның әрқайсысы бір рет), қате нұсқалардың реті хешпен
        sha = lambda t: hashlib.sha256(t.encode()).hexdigest()  # noqa: E731
        ok = next(j for j, x in enumerate(q["opts"]) if x[1] is None)
        rest = sorted((j for j in range(len(q["opts"])) if j != ok), key=lambda j: sha(f"{key}/{i}/{j}"))
        pos = (int(sha(key), 16) + i) % len(q["opts"])
        order = rest[:pos] + [ok] + rest[pos:]
        btn = "".join(f'<button type="button" data-o="{j}"{" data-ok" if mis is None else ""}'
                      + (f' aria-label="{html.escape(say(t))}"' if say(t) else "") + f'>{md(t)}</button>' for j, (t, mis, _) in ((j, q["opts"][j]) for j in order))
        fb = "".join((f'<div class="mx-diag-fb ok" data-fb="{j}" hidden><p><b>Дұрыс.</b> Енді өзіңізді тексеріңіз.</p></div>' if mis is None
                      else f'<div class="mx-diag-fb bad" data-fb="{j}" hidden><p><b>Ойлау қатесі: {md(mis)}.</b> {md(ex)}</p><p class="mx-diag-again">Қайта таңдап көріңіз.</p></div>')
                     for j, (t, mis, ex) in enumerate(q["opts"]))
        fq, fa = q["follow"]
        o.append(f'''        <div class="mx-diag">
          <p class="mx-diag-q"><b>{i}.</b> {md(q["q"])}</p>
          <div class="mx-diag-opts" role="group" aria-label="{i}-сұрақтың жауап нұсқалары">{btn}</div>
          <div class="mx-diag-out" aria-live="polite">{fb}</div>
          <details class="mx-diag-follow" hidden><summary{(f' aria-label="{html.escape(x)}"' if (x := say("Тексеру сұрағы: " + fq)) else "")}>Тексеру сұрағы: {md(fq)}</summary><p>{md(fa)}</p></details>
        </div>''')
    cl = []
    for c in D["claims"]:
        v = "1" if c["true"] else "0"
        cl.append(f'''        <div class="mx-claim" data-v="{v}">
          <p class="mx-claim-t">{md(c["claim"])}</p>
          <div class="mx-claim-btns" role="group" aria-label="Тұжырым шын ба, жалған ба"><button type="button" data-v="1">Шын</button><button type="button" data-v="0">Жалған</button></div>
          <div class="mx-claim-fb" aria-live="polite"><p hidden><b class="mx-claim-r"></b> Бұл тұжырым {"шын" if c["true"] else "жалған"}. {md(c["why"])}</p></div>
        </div>''')
    return f'''<h2 id="mastery">Шеберлік: ойлау қатесін тап</h2>
      <p>Қате жауаптың артында әдетте нақты бір қате ой тұрады. Төмендегі сұрақтарда әр қате нұсқа сондай бір ойдан шығады: таңдасаңыз, қай ой екенін және оны қалай түзетуге болатынын көресіз.</p>
{chr(10).join(o)}
      <h3>Шын ба, жалған ба?</h3>
      <p>Математик тұжырымды не дәлелдейді, не оған қарсы мысал табады. Алдымен өзіңіз шешіңіз, сосын түсіндірмені оқыңыз.</p>
{chr(10).join(cl)}
'''


def inject(page, D, key, name):
    page = STRIP.sub("", page)

    def before(p, marks, block):
        for m in marks:
            i = p.find(m)
            if i >= 0:
                return p[:i] + block + p[i:]
        raise SystemExit(f"{name}: орын табылмады: {marks}")

    # «Бір сөйлеммен» <h2 id="goals"> алдында тұрады (math_easy_inject қосқан не сабақ генераторының өзі жазған); навигатор одан бұрын
    page = before(page, ['<!--easy--><div class="mx-big">', '<div class="mx-big">', '<h2 id="goals"'], nav(D, key))
    # Шығу тегі - стандарттағыдай интуициядан кейін (3-деңгей), белгілерден бұрын: белгілер кестесі Лейбниц жазуын тарихтан
    # кейін түсіндіреді. math_easy_inject-тің ұқсастықтар мен белгілер блогы тұтас (оның ішіне кірмейміз), сондықтан ол бар
    # бетте шығу тегі блоктың алдында; ұқсастықтарды сабақ генераторы жазған бетте олар интуицияда қалады, шығу тегі белгілердің алдында.
    page = before(page, ['<!--easy--><div class="mx-analogy">', '<!--easy--><h2 id="symbols"', '<h2 id="symbols"', '<!--explain-->', '<h2 id="theory"'], origin(D))
    page = before(page, ['<h2 id="exercises"'], lab(D))
    page = before(page, ['<h2 id="summary"'], f"{OPEN}{apply_(D)}\n{mastery(D, key)}      {CLOSE}\n      ")
    for aid, _ in D["levels"]:
        if f'id="{aid}"' not in page:
            raise SystemExit(f"{name}: деңгейдің бөлімі бетте жоқ: #{aid}")
    return page


def main():
    chk = "--check" in sys.argv
    stale, bad, n = [], [], 0
    for si, sb in enumerate(P.SUBJECTS):
        slug = sb[1]
        if not (SRC / slug).is_dir():
            continue
        for k in range(1, len(sb[7]) + 1):
            f = SRC / slug / f"d{k}.py"
            if not f.exists():
                continue
            name = f"{slug}/d{k}.py"
            D = check(_load(f), name)
            bad += verify(D, name)
            p = LECT / f"week-{P.STARTS[si] + k - 1}.html"
            old = p.read_text(encoding="utf-8")
            new = inject(old, D, p.stem, name)
            n += 1
            if new != old:
                if chk:
                    stale.append(p.name)
                else:
                    p.write_text(new, encoding="utf-8")
    if bad:
        raise SystemExit("math_depth: тексеріс құлады:\n  " + "\n  ".join(bad))
    if chk and stale:
        raise SystemExit(f"math_depth: беттер ескірген {stale} - python3 tools/math_depth.py іске қосыңыз")
    print(f"math_depth: {n} сабақ" + (" сәйкес" if chk else ""))


if __name__ == "__main__":
    main()
