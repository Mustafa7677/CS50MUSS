# © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама (LICENSE-PROPRIETARY.md, COPYRIGHT.md).
"""AO17 CS Universe: тереңдік қабаты - AO17 түсіндіру стандартының 10 деңгейі информатика сабағында
(docs/EXPLANATION-STANDARD.md, 7-бөлім). Математикадағы tools/math_depth.py-дің академия беттеріне бейімделген нұсқасы:
деңгейлердің атауы мен оқу жолдары сол файлдан алынады (бір көз), бет пен тексеріс - академияның өз құрылымымен.

Дерек: tools/academy/depth/<модуль>_<сабақ>.py (мысалы m09_l02.py - ao17-foundation.m09.l02), ішінде
DEPTH = dict(levels, warmup, origin, lab, apply_lead, apply, diagnose, claims).
academy_build.py деректі тексереді (validate) және сабақ бетіне қояды (lesson_html):
  навигатор - сабақтың тақырыбынан кейін, фильмнен бұрын;
  «Алдымен қолмен» (warmup) - «Алғышарттардан» (B) кейін, «Ұғымға кіріспеден» (C) бұрын;
  «Шығу тегі» (origin) - C-дан кейін;
  «Зертхана» (lab) - «Жұмыс мысалдарынан» (G) кейін, «Интерактивті эксперименттен» (H) бұрын;
  «Қолданыс» (apply) - «Математикалық пайымдаудан» (J) кейін;
  «Шеберлік» (mastery) - «Жиі қателерден» (K) кейін, «Меңгеруді бағалаудан» (L) бұрын.
levels - 10 жұп (бөлімнің id-і, сипаттама): жаңа бес бөлім міндетті, қалғаны сабақтың бар бөлімдері (s-a ... s-n).

Мәтін - Unicode (академия беттерінде KaTeX жоқ, $ жазылмайды): log₂ n, ⌊x⌋, 2ᵏ; **қалың** рұқсат; < белгісі қалыпты жазылады.
Әр есептелген сан v тізімінде тексеріледі: v = [(өрнек, күтілетін мән)]. Өрнек - шектелген Python (ast арқылы, eval жоқ):
сандар, + - * / // % **, салыстыру, and/or/not, тізім, HELPERS-тегі функциялар.

Зертхана түрлері (lab.kind):
  bsearch - сұрыпталған тізімде сызықтық пен екілік іздеудің ең нашар тексеру саны, n өскенде (ns); болжам - n кезіндегі
            екілік іздеу. Егізі - сол сандар араластырылған (mulberry32(seed), Фишер-Йейтс): екілік іздеу қаншасын табады.
            Бетте JS (assets/js/ao-depth.js), мұнда сол алгоритмдердің Python көшірмесі: сандар бит-бит бірдей.
  bits    - бір санның ондық, екілік және он алтылық жазуының ұзындығы (ns); болжам - n-нің екілік цифр саны (n.bit_length()).
            Егізі - разряд саны тіркелген (twin.ns ⊆ {4, 8, 16, 32}): ең үлкен сан 2ᵇ − 1, оған 1 қосса 0 шығады.
  fib     - тура рекурсивті fib(n)-нің шақырулар саны, бетте функция шын орындалып саналады (ns ≤ 30); болжам - n кезіндегі
            шақырулар (2·F(n + 1) − 1). Егізі - мемоизация (twin.ns ≤ 70): шақырулар 2n − 1.
  ptr     - көрсеткіш арифметикасы: base мекенжайынан p + k, char (1 байт), int (4 байт), double (8 байт); болжам - int * үшін
            p + n. Егізі - int мәнінің 4 байты (little-endian) және оны unsigned char * арқылы оқу: бірінші байт = v mod 256.
  cpu     - сабақтағы оқу процессорының бағдарламасы (CPU_PROG, 1 + 2 + ... + n) шын орындалады (ns ≤ 255); болжам - n кезінде
            орындалған команда саны (4n + 5, жолдар әрқашан 8). Егізі - 8 биттік R0: шын қосынды мен n(n + 1)/2 mod 256.
"""
import ast
import hashlib
import html
import importlib.util
import json
import math
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SRC = Path(__file__).resolve().parent / "depth"
if str(ROOT / "tools") not in sys.path:
    sys.path.append(str(ROOT / "tools"))  # соңына: академия модульдерін көлеңкелемейді
import math_depth as MD  # noqa: E402  стандарттың бір көзі: деңгей атаулары мен оқу жолдары (sympy-сіз жүктеледі)

LEVELS, PATHS = MD.LEVELS, MD.PATHS
NEW_IDS = ("warmup", "origin", "lab", "apply", "mastery")
OLD_IDS = tuple(f"s-{c}" for c in "abcdefghijklmn")
# жаңа бөлім қай бар бөлімнен кейін тұрады (lesson_html пен мазмұн тізімі осы ретпен)
AFTER = {"warmup": "b", "origin": "c", "lab": "g", "apply": "j", "mastery": "k"}
TITLES = {"warmup": "Алдымен қолмен", "origin": "Шығу тегі", "lab": "Зертхана: болжа, сосын өлше",
          "apply": "Қолданыс", "mastery": "Шеберлік: ойлау қатесін тап"}
KINDS = {"bsearch": ("n", "ns"), "bits": ("n", "ns"), "fib": ("n", "ns"), "ptr": ("n", "ns", "base"), "cpu": ("n", "ns")}
PTR_SIZES = (("char", 1), ("int", 4), ("double", 8))   # көп компьютердегі өлшемдер (sizeof)
BIT_WIDTHS = (4, 8, 16, 32)
LAB_BASE = ("predict", "answer", "truth", "observe", "explain", "wrong", "twin")
M32 = 0xFFFFFFFF
E = html.escape


def md(t):
    """**қалың** -> <b>; сан топтарының арасындағы бос орын бөлінбейді: «1 000 000» жолдың соңында үзілмейді."""
    t = re.sub(r"(?<=\d) (?=\d{3}(?!\d))", "\u00a0", t)
    return re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", html.escape(t, quote=False))


# ---------------------------------------------------------------- алгоритмдер (assets/js/ao-depth.js-пен бірдей)
def bs_count(a, x):
    """Екілік іздеу, сабақтағыдай жабық аралық [lo, hi]: (индекс не -1, a[mid] неше рет қаралды)."""
    lo, hi, k = 0, len(a) - 1, 0
    while lo <= hi:
        mid = (lo + hi) // 2
        k += 1
        if a[mid] == x:
            return mid, k
        if a[mid] < x:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1, k


def lb_count(a, x):
    """bisect_left (жарты ашық аралық): (кірістіру орны, a[mid] неше рет қаралды)."""
    lo, hi, k = 0, len(a), 0
    while lo < hi:
        mid = (lo + hi) // 2
        k += 1
        if a[mid] < x:
            lo = mid + 1
        else:
            hi = mid
    return lo, k


def bsearch_worst(n):
    """Ең нашар жағдай: ізделетін сан бәрінен үлкен, іздеу әрқашан үлкен (оң) жартыға кетеді.
    _self_test мұны кіші n-де барлық мүмкін x-пен (бар сандар да, арасындағы жоқ сандар да) салыстырады."""
    return bs_count(range(n), n)[1]


def lower_bound_worst(n):
    """bisect_left-тің ең нашар жағдайы: x бәрінен кіші, іздеу әрқашан сол жақ (үлкен) бөлікке кетеді."""
    return lb_count(range(n), -1)[1]


def bsearch_sizes(n):
    """Ең нашар жағдайда әр тексеру алдындағы аралық ұзындығы: 100 -> [100, 50, 25, 12, 6, 3, 1]."""
    lo, hi, out = 0, n - 1, []
    while lo <= hi:
        out.append(hi - lo + 1)
        lo = (lo + hi) // 2 + 1
    return out


def mulberry32(seed):
    s = seed & M32

    def nxt():
        nonlocal s
        s = (s + 0x6D2B79F5) & M32
        t = ((s ^ (s >> 15)) * (1 | s)) & M32
        t = ((t + (((t ^ (t >> 7)) * (61 | t)) & M32)) & M32) ^ t
        return (t ^ (t >> 14)) & M32
    return nxt


def shuffled(n, seed):
    """0..n-1 сандарын араластыру: Фишер-Йейтс, j = ⌊u·(i + 1)⌋, u = mulberry32 / 2³². JS-те u·(i + 1) көбейтіндісі
    double-да дәл (32 + 20 бит < 53), сондықтан ⌊⌋ бүтін санмен есептегенмен бірдей."""
    R, a = mulberry32(seed), list(range(n))
    for i in range(n - 1, 0, -1):
        j = (R() * (i + 1)) >> 32
        a[i], a[j] = a[j], a[i]
    return a


def unsorted_found(n, seed):
    """Араластырылған тізімде 0..n-1 сандарының әрқайсысын екілік іздеумен іздегенде табылғаны."""
    a = shuffled(n, seed)
    return sum(1 for x in range(n) if bs_count(a, x)[0] >= 0)


def fib(n):
    a, b = 0, 1
    for _ in range(n):
        a, b = b, a + b
    return a


def fib_calls_run(n):
    """Сабақтағы тура рекурсивті fib-ті шын орындап, шақыруларды санау (тек кіші n: _self_test формуламен салыстырады)."""
    k = 0

    def f(m):
        nonlocal k
        k += 1
        return m if m < 2 else f(m - 1) + f(m - 2)
    f(n)
    return k


def fib_calls(n):
    """Тура рекурсияның шақырулар саны: C(n) = 2·F(n + 1) − 1 (сабақтың D бөліміндегі теорема)."""
    return 2 * fib(n + 1) - 1


def memo_calls(n):
    """Мемоизациямен fib(n): сөздікке қарамас бұрын да шақыру саналады (ao-depth.js-тегі memoCalls-пен бірдей)."""
    memo, k = {}, 0

    def f(m):
        nonlocal k
        k += 1
        if m in memo:
            return memo[m]
        v = m if m < 2 else f(m - 1) + f(m - 2)
        memo[m] = v
        return v
    f(n)
    return k


def le_bytes(v):
    """32 биттік int-тің жадтағы 4 байты, little-endian: 258 -> [2, 1, 0, 0]."""
    return [(v >> (8 * i)) & 0xFF for i in range(4)]


# Сабақтағы оқу процессорының бағдарламасы (c08.l01, SUM_PROG): R0 = 0, R1 = n; R1 нөл болмаса R0 += R1, R1 -= 1;
# соңында OUT R0. ao-depth.js-тегі CPU_PROG-пен бірдей.
CPU_PROG = (("LI", 0, 0), ("LI", 1, None), ("JZ", 1, 6), ("ADD", 0, 1), ("DEC", 1), ("JMP", 2), ("OUT", 0), ("HALT",))


def cpu_run(n):
    """Сабақтағы бағдарламаны 8 биттік регистрлермен шын орындау: (орындалған команда саны, шығыс)."""
    R, pc, steps, out = [0, 0, 0, 0], 0, 0, []
    while True:
        op, *a = CPU_PROG[pc]
        steps += 1
        pc += 1
        if op == "LI":
            R[a[0]] = (n if a[1] is None else a[1]) & 255
        elif op == "ADD":
            R[a[0]] = (R[a[0]] + R[a[1]]) & 255
        elif op == "DEC":
            R[a[0]] = (R[a[0]] - 1) & 255
        elif op == "JZ":
            if R[a[0]] == 0:
                pc = a[1]
        elif op == "JMP":
            pc = a[0]
        elif op == "OUT":
            out.append(R[a[0]])
        elif op == "HALT":
            return steps, out[0]
        if steps > 10 ** 5:
            raise RuntimeError("cpu_run: бағдарлама тоқтамады")


def digits(n, b):
    """n-нің b негізді жазуындағы цифр саны (n ≥ 1)."""
    k = 0
    while n > 0:
        n //= b
        k += 1
    return k


HELPERS = {
    "log2": math.log2, "ceil": math.ceil, "floor": math.floor, "isqrt": math.isqrt, "round": round, "abs": abs,
    "min": min, "max": max, "len": len, "sum": sum,
    "bsearch_worst": bsearch_worst, "lower_bound_worst": lower_bound_worst, "bsearch_sizes": bsearch_sizes,
    "bs": lambda a, x: bs_count(a, x)[0],                 # екілік іздеудің нәтижесі (индекс не -1)
    "probes": lambda n, x: bs_count(range(n), x)[1],      # 0..n-1 тізімінде x-ті іздегенде неше тексеру
    "lin": lambda a, x: a.index(x) if x in a else -1,     # сызықтық іздеудің нәтижесі
    "all_found": lambda n: all(bs_count(range(n), x)[0] == x for x in range(n)),
    "digits": digits, "fib": fib, "fib_calls": fib_calls, "memo_calls": memo_calls, "le_bytes": le_bytes,
    "bitlen": lambda n: n.bit_length(),
    "cpu_steps": lambda n: cpu_run(n)[0], "cpu_out": lambda n: cpu_run(n)[1],
}


# ---------------------------------------------------------------- шектелген өрнек (v тексерістері)
_BIN = {ast.Add: lambda a, b: a + b, ast.Sub: lambda a, b: a - b, ast.Mult: lambda a, b: a * b, ast.Div: lambda a, b: a / b,
        ast.FloorDiv: lambda a, b: a // b, ast.Mod: lambda a, b: a % b, ast.Pow: lambda a, b: a ** b}
_CMP = {ast.Lt: lambda a, b: a < b, ast.LtE: lambda a, b: a <= b, ast.Gt: lambda a, b: a > b, ast.GtE: lambda a, b: a >= b,
        ast.Eq: lambda a, b: a == b, ast.NotEq: lambda a, b: a != b}


def calc(expr, names=None):
    names = HELPERS if names is None else names

    def ev(n):
        if isinstance(n, ast.Expression):
            return ev(n.body)
        if isinstance(n, ast.Constant) and type(n.value) in (int, float, bool):
            return n.value
        if isinstance(n, (ast.List, ast.Tuple)):
            return [ev(e) for e in n.elts]
        if isinstance(n, ast.UnaryOp) and isinstance(n.op, (ast.USub, ast.UAdd, ast.Not)):
            v = ev(n.operand)
            return -v if isinstance(n.op, ast.USub) else (not v) if isinstance(n.op, ast.Not) else +v
        if isinstance(n, ast.BinOp) and type(n.op) in _BIN:
            a, b = ev(n.left), ev(n.right)
            if isinstance(n.op, ast.Pow) and abs(b) > 4096:
                raise ValueError("дәреже тым үлкен")
            return _BIN[type(n.op)](a, b)
        if isinstance(n, ast.BoolOp):
            vals = [ev(v) for v in n.values]
            return all(vals) if isinstance(n.op, ast.And) else any(vals)
        if isinstance(n, ast.Compare) and all(type(o) in _CMP for o in n.ops):
            left = ev(n.left)
            for op, r in zip(n.ops, n.comparators):
                right = ev(r)
                if not _CMP[type(op)](left, right):
                    return False
                left = right
            return True
        if isinstance(n, ast.Subscript):   # a[i], a[i:j]
            v, sl = ev(n.value), n.slice
            if isinstance(sl, ast.Slice) and sl.step is None:
                return v[ev(sl.lower) if sl.lower else None:ev(sl.upper) if sl.upper else None]
            if not isinstance(sl, ast.Slice):
                return v[ev(sl)]
        if isinstance(n, ast.Call) and isinstance(n.func, ast.Name) and n.func.id in names and not n.keywords:
            return names[n.func.id](*[ev(a) for a in n.args])
        raise ValueError(f"рұқсат етілмеген өрнек: {ast.unparse(n)[:60]}")
    return ev(ast.parse(expr, mode="eval"))


def same(got, want):
    if isinstance(want, bool) or isinstance(got, bool):
        return type(got) is bool and type(want) is bool and got == want
    if isinstance(want, (int, float)) and isinstance(got, (int, float)):
        return got == want if isinstance(got, int) and isinstance(want, int) else abs(got - want) <= 1e-9 * max(1, abs(want))
    if isinstance(want, (list, tuple)):
        return isinstance(got, (list, tuple)) and len(got) == len(want) and all(same(g, w) for g, w in zip(got, want))
    return got == want


def _num(v):
    """Болжам мен қате кілттері: бүтін не ондық сан («20», «19,5»)."""
    t = str(v).replace("\u00a0", "").replace(" ", "").replace(",", ".")
    f = float(t)
    return int(f) if f == int(f) else f


# ---------------------------------------------------------------- дерек
def path_for(lid):
    """ao17-foundation.m09.l02 -> tools/academy/depth/m09_l02.py"""
    p = lid.split(".")
    return SRC / f"{p[-2]}_{p[-1]}.py"


def load(lid):
    f = path_for(lid)
    if not f.exists():
        return None
    spec = importlib.util.spec_from_file_location(f"ao_depth_{f.stem}", f)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod.DEPTH


def orphans(ids):
    """depth/ ішіндегі сабағы жоқ файлдар (қате атау - тереңдік қабаты бетке шықпай қалады)."""
    known = {path_for(i).name for i in ids}
    return sorted(f.name for f in SRC.glob("*.py") if f.name not in known)


def _strings(x):
    if isinstance(x, str):
        yield x
    elif isinstance(x, dict):
        for v in x.values():
            yield from _strings(v)
    elif isinstance(x, (list, tuple)):
        for v in x:
            yield from _strings(v)


def _vlists(D):
    lab = D.get("lab") or {}
    yield "warmup", (D.get("warmup") or {}).get("v", [])
    yield "lab", lab.get("v", [])
    yield "lab.twin", (lab.get("twin") or {}).get("v", [])
    for i, a in enumerate(D.get("apply") or [], 1):
        yield f"apply {i}", a.get("v", [])
    for i, q in enumerate(D.get("diagnose") or [], 1):
        yield f"diagnose {i}", q.get("v", [])
    for i, c in enumerate(D.get("claims") or [], 1):
        yield f"claims {i}", c.get("v", [])


def check(D, lid):
    """Құрылым: деңгейлер, бөлімдер, зертхана кілттері, мәтін ережелері. Қателер тізімін қайтарады."""
    errs = []
    w = lambda m: errs.append(f"{lid} тереңдік: {m}")  # noqa: E731
    lv = D.get("levels") or []
    if len(lv) != 10:
        w(f"деңгей саны {len(lv)}: дәл 10 керек")
    ids = [a for a, _ in lv]
    for need in NEW_IDS:
        if need not in ids:
            w(f"деңгейлер ішінде «{need}» бөлімі жоқ")
    if len(set(ids)) != len(ids):
        w("деңгейлер бір бөлімге қайталанып сілтейді")
    for a in ids:
        if a not in NEW_IDS and a not in OLD_IDS:
            w(f"деңгей белгісіз бөлімге сілтейді: #{a}")
    if not all(d for _, d in lv):
        w("әр деңгейге сипаттама керек")
    wu = D.get("warmup") or {}
    if not (wu.get("title") and wu.get("problem") and len(wu.get("steps") or []) >= 3 and wu.get("takeaway")):
        w("warmup: title, problem, кемінде 3 қадам (steps) және takeaway керек")
    o = D.get("origin") or {}
    if not o.get("lead") or len(o.get("events") or []) < 3 or not o.get("outro"):
        w("origin: lead, кемінде 3 оқиға және outro керек")
    lab = D.get("lab") or {}
    kind = lab.get("kind")
    if kind not in KINDS:
        w(f"lab.kind: «{kind}» белгісіз ({', '.join(KINDS)})")
    for k in LAB_BASE + KINDS.get(kind, ()):
        if k not in lab:
            w(f"lab: «{k}» жоқ")
    if kind == "bsearch":
        ns = lab.get("ns") or []
        if not (len(ns) >= 4 and all(type(n) is int for n in ns) and ns == sorted(set(ns)) and ns[0] >= 1 and ns[-1] <= 10 ** 6):
            w("lab.ns: кемінде 4 өсетін бүтін n керек (1 ... 1 000 000)")
        if lab.get("n") not in ns:
            w("lab.n: болжамның n-і өлшенетін ns ішінде болсын")
        tw = lab.get("twin") or {}
        tns = tw.get("ns") or []
        if not (tw.get("label") and tw.get("note") and tw.get("why") and type(tw.get("seed")) is int and 0 <= tw["seed"] <= M32):
            w("lab.twin: label (батырма), note, why және seed (0 <= seed < 2³²) керек")
        if not (len(tns) >= 4 and all(type(n) is int for n in tns) and tns == sorted(set(tns)) and tns[0] >= 10 and tns[-1] <= 10 ** 5):
            w("lab.twin.ns: кемінде 4 өсетін n керек (10 ... 100 000: Python тексерісі әр n-де n рет іздейді)")
    def _ints(xs, lo, hi, least):
        return len(xs) >= least and all(type(x) is int for x in xs) and xs == sorted(set(xs)) and xs[0] >= lo and xs[-1] <= hi

    if kind in ("bits", "fib", "ptr", "cpu"):
        lim = {"bits": (1, 10 ** 9), "fib": (1, 30), "ptr": (1, 100), "cpu": (1, 255)}[kind]
        if not _ints(lab.get("ns") or [], *lim, 4):
            w(f"lab.ns: кемінде 4 өсетін бүтін сан керек ({lim[0]} ... {lim[1]})")
        if lab.get("n") not in (lab.get("ns") or []):
            w("lab.n: болжамның n-і өлшенетін ns ішінде болсын")
        tw = lab.get("twin") or {}
        if not (tw.get("label") and tw.get("note") and tw.get("why")):
            w("lab.twin: label (батырма), note және why керек")
        tns = tw.get("ns") or []
        if kind == "bits" and not (len(tns) >= 3 and tns == sorted(set(tns)) and all(b in BIT_WIDTHS for b in tns)):
            w(f"lab.twin.ns: кемінде 3 разряд, {BIT_WIDTHS} ішінен, өсу ретімен")
        if kind == "fib" and not _ints(tns, 1, 70, 3):
            w("lab.twin.ns: кемінде 3 өсетін n керек (1 ... 70: F(n + 1) JS-те дәл сан болсын)")
        if kind == "ptr":
            if not _ints(tns, 0, 2 ** 31 - 1, 3):
                w("lab.twin.ns: кемінде 3 өсетін int мәні керек (0 ... 2³¹ − 1)")
            b = lab.get("base")
            if not (type(b) is int and 0 <= b <= 10 ** 6 and b % 8 == 0):
                w("lab.base: 0 ... 1 000 000 аралығындағы 8-ге бөлінетін мекенжай керек")
        if kind == "cpu" and not _ints(tns, 1, 255, 3):
            w("lab.twin.ns: кемінде 3 өсетін n керек (1 ... 255: n 8 биттік регистрге сыйсын)")
    for k in lab.get("wrong", {}):
        try:
            _num(k)
        except ValueError:
            w(f"lab.wrong: «{k}» сан емес")
    if not D.get("apply_lead"):
        w("apply_lead: «Қолданыс» бөлімінің кіріспесі керек")
    ap = D.get("apply") or []
    if len(ap) < 3 or not all(a.get("area") and a.get("what") and a.get("meaning") and a.get("v") for a in ap):
        w("apply: кемінде 3 сала, әрқайсысында area, what, meaning және v")
    dg = D.get("diagnose") or []
    if len(dg) < 3:
        w("diagnose: кемінде 3 сұрақ керек")
    for i, q in enumerate(dg, 1):
        opts = q.get("opts") or []
        if len([x for x in opts if x[1] is None]) != 1:
            w(f"diagnose {i}: дұрыс жауап дәл біреу болуы керек")
        if len(opts) < 3 or any(not x[0] or not x[2] or (x[1] is not None and not x[1]) for x in opts):
            w(f"diagnose {i}: кемінде 3 нұсқа; әр нұсқаға түсіндірме, әр қате нұсқаға қате ойдың атауы")
        if not (q.get("follow") and all(q["follow"])) or not q.get("v"):
            w(f"diagnose {i}: тексеру сұрағы (follow) мен v керек")
    cl = D.get("claims") or []
    if len(cl) < 3 or not any(c["true"] for c in cl) or all(c["true"] for c in cl) or not all(c.get("why") and c.get("v") for c in cl):
        w("claims: кемінде 3 тұжырым (шыны да, жалғаны да), әрқайсысында why мен v")
    for s in _strings(D):
        if "$" in s:
            w(f"$ жазылмайды (академия беттерінде KaTeX жоқ, Unicode жазыңыз): {s[:60]}")
        if re.search(r"&(lt|gt|amp|nbsp);", s):
            w(f"HTML мнемоникасы жазылмайды (генератор өзі экрандайды): {s[:60]}")
    return errs


_SELF = []


def _self_test():
    """Ең нашар жағдай жолдары (бәрінен үлкен не кіші x) кіші n-де барлық x-тің ең үлкенімен және ⌊log₂ n⌋ + 1-мен
    бірдей ме: бетте осы жол өлшенеді, сондықтан ол шын мәнінде ең нашар болуы керек."""
    if not _SELF:
        bad = []
        for n in range(1, 201):
            a = range(0, 2 * n, 2)   # жұп сандар: тақ x-тер - арасындағы жоқ сандар
            xs = range(-1, 2 * n + 1)
            if not (max(bs_count(a, x)[1] for x in xs) == bsearch_worst(n) == n.bit_length()):
                bad.append(f"ldepth: n = {n} - екілік іздеудің ең нашар жағдайы сәйкес емес")
            if max(lb_count(a, x)[1] for x in xs) != lower_bound_worst(n):
                bad.append(f"ldepth: n = {n} - bisect_left-тің ең нашар жағдайы сәйкес емес")
        for n in range(0, 21):
            if fib_calls_run(n) != fib_calls(n):
                bad.append(f"ldepth: n = {n} - fib шақырулары 2·F(n + 1) − 1 формуласымен сәйкес емес")
            if n and memo_calls(n) != 2 * n - 1:
                bad.append(f"ldepth: n = {n} - мемоизацияның шақырулары 2n − 1 емес")
        for n in range(0, 256):
            if cpu_run(n) != (4 * n + 5, n * (n + 1) // 2 % 256):
                bad.append(f"ldepth: n = {n} - оқу процессоры 4n + 5 команда және n(n + 1)/2 mod 256 бермеді")
        for n in (1, 2, 7, 44, 255, 256, 2026, 10 ** 6):
            if not (digits(n, 2) == n.bit_length() == len(format(n, "b")) and digits(n, 16) == len(format(n, "x"))):
                bad.append(f"ldepth: n = {n} - цифр саны сәйкес емес")
        _SELF.append(bad)
    return _SELF[0]


def verify(D, lid):
    """Есептер: зертхананың жауабы мен кестесі, қате кілттер, егіз, барлық v. Қателер тізімін қайтарады."""
    bad = list(_self_test())
    lab = D["lab"]
    kind = lab["kind"]
    if kind in ("bits", "fib", "ptr", "cpu"):
        ans = {"bits": lambda: lab["n"].bit_length(), "fib": lambda: fib_calls(lab["n"]),
               "ptr": lambda: lab["base"] + 4 * lab["n"], "cpu": lambda: cpu_run(lab["n"])[0]}[kind]()
        if _num(lab["answer"]) != ans:
            bad.append(f"{lid} lab: n = {lab['n']} кезінде дұрыс жауап {ans}, ал answer = {lab['answer']}")
        tol = float(lab.get("tol", 0))
        for k in lab["wrong"]:
            if abs(_num(k) - ans) <= tol:
                bad.append(f"{lid} lab.wrong: {k} дұрыс жауаптан tol = {tol} ішінде, «қате болжам» бола алмайды")
        if kind == "fib":
            for n in lab["twin"]["ns"]:
                if memo_calls(n) != 2 * n - 1 or fib_calls(n) <= memo_calls(n):
                    bad.append(f"{lid} lab.twin: n = {n} кезінде мемоизацияның шақырулары 2n − 1 емес")
        if kind == "cpu":
            over = [n * (n + 1) // 2 > 255 for n in lab["twin"]["ns"]]
            # why мәтіні: «шын қосынды 255-тен асқанда регистрде қалдық қалады» - кестеде екеуі де болсын
            if not (any(over) and not all(over)):
                bad.append(f"{lid} lab.twin: ns ішінде қосындысы 255-тен аспайтын да, асатын да n болсын")
    if kind == "bsearch":
        ans = bsearch_worst(lab["n"])
        if _num(lab["answer"]) != ans:
            bad.append(f"{lid} lab: n = {lab['n']} кезінде екілік іздеудің ең нашар жағдайы {ans}, ал answer = {lab['answer']}")
        tol = float(lab.get("tol", 0))
        for k in lab["wrong"]:
            if abs(_num(k) - ans) <= tol:
                bad.append(f"{lid} lab.wrong: {k} дұрыс жауаптан tol = {tol} ішінде, «қате болжам» бола алмайды")
        tw = lab["twin"]
        found = [unsorted_found(n, tw["seed"]) for n in tw["ns"]]
        share = [f / n for f, n in zip(found, tw["ns"])]
        # why мәтіні: «табылатыны аз, n өскенде үлесі нөлге жақындайды» - кесте соны көрсетсін
        if not (all(f >= 1 for f in found) and all(b < a for a, b in zip(share, share[1:])) and share[-1] < 0.01):
            bad.append(f"{lid} lab.twin: табылғандар {found} - үлесі кемімейді не соңғысы 1%-дан көп, басқа seed алыңыз")
    for where, vs in _vlists(D):
        for item in vs:
            expr, want = item
            try:
                got = calc(expr)
            except Exception as e:  # noqa: BLE001 - деректегі өрнектің кез келген қатесі - тексерістің қатесі
                bad.append(f"{lid} {where}: «{expr}» есептелмеді: {e}")
                continue
            if not same(got, want):
                bad.append(f"{lid} {where}: «{expr}» = {got!r}, ал мәтінде {want!r}")
    return bad


def validate(lessons):
    errs = []
    for L in lessons:
        D = load(L["id"])
        if D is None:
            continue
        e = check(D, L["id"])
        errs += e or verify(D, L["id"])
    for f in orphans([L["id"] for L in lessons]):
        errs.append(f"tools/academy/depth/{f}: мұндай сабақ жоқ (атауы <модуль>_<сабақ>.py, мысалы m09_l02.py)")
    return errs


# ---------------------------------------------------------------- бет
def level_of(D, aid):
    return next(i for i, (a, _) in enumerate(D["levels"], 1) if a == aid)


def _sec(D, aid, title, inner):
    n = level_of(D, aid)
    return (f'<section class="ac-sec ad-sec" id="{aid}"><h2><span class="ac-n ad-lv">{n:02d}</span>{E(title)}</h2>'
            f'{inner}</section>')


def nav(D, key):
    paths = "".join(f'<button type="button" data-path="{p}" aria-pressed="{"true" if p == "full" else "false"}">{E(t)} <small>{len(ns)} деңгей</small></button>'
                    for p, t, ns in PATHS)
    items = "".join(f'<li data-lv="{i}"><a href="#{aid}"><span class="ad-n">{i:02d}</span><span class="ad-name">{LEVELS[i - 1]}</span>'
                    f'<span class="ad-d">{md(desc)}</span></a></li>' for i, (aid, desc) in enumerate(D["levels"], 1))
    data = E(json.dumps({p: ns for p, _, ns in PATHS}, separators=(",", ":")), quote=True)
    return (f'<nav class="ad-depth" aria-labelledby="ad-depth-t" data-key="{E(key)}" data-paths="{data}">'
            f'<p class="ad-depth-t" id="ad-depth-t">Тереңдікті таңдаңыз</p>'
            f'<p class="ad-depth-lead">Сабақ AO17 түсіндіру стандартының 10 деңгейімен жазылған: қарапайым ойыннан дәлел мен '
            f'зертханаға дейін. Деңгейді бассаңыз, сабақтың сол бөліміне өтесіз; жолды таңдасаңыз, оған кірмейтін деңгейлер '
            f'бүктеледі.</p>'
            f'<div class="ad-paths" role="group" aria-label="Оқу жолы" hidden>{paths}</div>'
            f'<ol class="ad-levels">{items}</ol>'
            f'<p class="ad-prog" aria-live="polite"></p></nav>')


def warmup(D):
    wu = D["warmup"]
    steps = "".join(f"<li>{md(s)}</li>" for s in wu["steps"])
    return _sec(D, "warmup", f"Алдымен қолмен: {wu['title']}",
                f'<p class="ad-problem">{md(wu["problem"])}</p>'
                f'<details class="ad-wsol"><summary>Алдымен өзіңіз ойлаңыз, сосын шешімін ашыңыз</summary><ol>{steps}</ol></details>'
                f'<p class="ad-take"><b>Не байқадық.</b> {md(wu["takeaway"])}</p>')


def origin(D):
    o = D["origin"]
    ev = "".join(f'<li><span class="ad-when">{md(w)}</span> <b class="ad-who">{md(who)}</b><p>{md(t)}</p></li>' for w, who, t in o["events"])
    return _sec(D, "origin", "Шығу тегі: идея қайдан келді",
                f'<p>{md(o["lead"])}</p><ol class="ad-timeline">{ev}</ol>'
                f'<p class="ad-outro"><b>Сабаққа байланысы.</b> {md(o["outro"])}</p>')


def _grp(n):
    """10 000 және одан үлкен сан бөлінбейтін бос орынмен топталады - JS-тегі grp-пен бірдей."""
    s = str(int(n))
    return s if len(s) <= 4 else f"{int(n):,}".replace(",", "\u00a0")


def lab(D):
    L = D["lab"]
    cfg = {"kind": L["kind"], "answer": _num(L["answer"])}
    if L.get("tol"):
        cfg["tol"] = float(L["tol"])
    T = L["twin"]
    if L["kind"] in ("bits", "fib", "ptr", "cpu"):
        cfg.update(ns=L["ns"], twin={"ns": T["ns"]})
        cols = lambda *cs: "".join(f'<th scope="col">{E(c)}</th>' for c in cs)  # noqa: E731
        need = "Алдымен болжаңыз және кемінде үш n өлшеңіз."
        if L["kind"] == "bits":
            setup = "бір санды ондық, екілік және он алтылық жүйеде жазып, цифрларын санау"
            btns = "".join(f'<button type="button" data-n="{n}">n = {_grp(n)}</button>' for n in L["ns"])
            measure = ("n санын таңдаңыз. Компьютер оны үш жүйеде жазып, әр жазудың цифрларын санайды: ондық жүйеде он цифр "
                       "(0-9), екілік жүйеде екеу (0 мен 1), он алтылық жүйеде он алты (0-9 және A-F). Кестеге үш ұзындық қосылады.")
            group, cap, head = "n мәні", "n санының үш жүйедегі цифр саны", cols("n", "Ондық", "Екілік", "Он алтылық")
            th, tcap = "Тексер: разряд саны тіркелген", "Тіркелген разрядқа сыятын ең үлкен сан"
            thead = cols("Разряд", "Ең үлкен сан", "Оған 1 қосқанда")
        elif L["kind"] == "fib":
            setup = "сабақтағы тура рекурсивті fib(n) неше рет шақырылатынын санау"
            btns = "".join(f'<button type="button" data-n="{n}">n = {n}</button>' for n in L["ns"])
            measure = ("n таңдаңыз. Компьютер сабақтағы fib(n) функциясын шын орындап, ол неше рет шақырылғанын санайды: "
                       "бірінші шақыру да, оның ішіндегі fib(n − 1) мен fib(n − 2) шақырулары да есептеледі. Кестеге fib(n) "
                       "мәні мен шақырулар саны қосылады.")
            group, cap, head = "n мәні", "Тура рекурсивті fib(n): мәні және шақырулар саны", cols("n", "fib(n)", "Шақырулар")
            th, tcap = "Тексер: есте сақтаумен (мемоизация)", "Тура рекурсия мен мемоизацияның шақырулар саны"
            thead = cols("n", "Тура рекурсия", "Мемоизациямен")
        elif L["kind"] == "cpu":
            setup = "сабақтағы оқу процессорының бағдарламасы неше команда орындайтынын санау"
            btns = "".join(f'<button type="button" data-n="{n}">n = {n}</button>' for n in L["ns"])
            measure = ("n таңдаңыз. Компьютер сабақтағы бағдарламаны екінші командасы LI R1, n болатындай етіп оқу процессорында шын "
                       "орындайды: әр команда алынады, танылады, орындалады және саналады. Кестеге цикл денесі неше рет "
                       "орындалғаны және барлығы неше команда орындалғаны қосылады. Бағдарламаның жолдары әрқашан 8.")
            group, cap, head = "n мәні", "Оқу процессоры: цикл айналымы және орындалған командалар", cols("n", "Цикл айналымы", "Орындалған команда")
            th, tcap = "Тексер: 8 биттік регистр", "Шын қосынды және R0 регистрінде қалған сан"
            thead = cols("n", "Шын қосынды", "R0 (8 бит)")
        else:
            cfg["base"] = L["base"]
            setup = "көрсеткішке k қосқанда ол қай мекенжайды көрсететінін өлшеу"
            btns = "".join(f'<button type="button" data-n="{n}">k = {n}</button>' for n in L["ns"])
            measure = (f"k таңдаңыз. Жадтағы массив {L['base']} мекенжайынан басталады, p оның басын көрсетеді. Компьютер үш "
                       "типтегі p көрсеткішіне k қосып, p + k мекенжайын есептейді: char (1 байт), int (4 байт), double (8 байт) - "
                       "бұл өлшемдер көп компьютерге тән. Мекенжайлар ондық санмен жазылған.")
            group, cap, head = "k мәні", "p + k мекенжайы үш типте", cols("k", "char *", "int *", "double *")
            need = "Алдымен болжаңыз және кемінде үш k өлшеңіз."
            th, tcap = "Тексер: сол байттарды басқа типпен оқу", "int санының байттары және оларды unsigned char * арқылы оқу"
            thead = cols("int мәні", "Жадтағы байттар", "Бірінші байт")
    if L["kind"] == "bsearch":
        cfg.update(ns=L["ns"], twin={"seed": T["seed"], "ns": T["ns"]})
        setup = "сұрыпталған тізімде бір санды сызықтық және екілік іздеумен іздеу"
        btns = "".join(f'<button type="button" data-n="{n}">n = {_grp(n)}</button>' for n in L["ns"])
        measure = ("Тізімнің ұзындығын n таңдаңыз. Компьютер 0, 2, 4, ... жұп сандарының тізімін жасап, онда жоқ және бәрінен "
                   "үлкен санды екі әдіспен іздейді: сызықтық іздеу барлық элементті қарайды, ал екілік іздеу әрқашан үлкен жартыға "
                   "кетеді - бұл екеуінің де ең нашар жағдайы. Кестеге әр әдіс неше элементті тексергені қосылады.")
        group, cap = "n мәні", "Ең нашар жағдайдағы тексеру саны"
        head = '<th scope="col">n</th><th scope="col">Сызықтық іздеу</th><th scope="col">Екілік іздеу</th>'
        need = "Алдымен болжаңыз және кемінде үш n өлшеңіз."
        th, tcap = "Тексер: сұрыпталмаған тізім", "Араластырылған тізімде екілік іздеу тапқан сандар"
        thead = '<th scope="col">n</th><th scope="col">Табылғаны</th><th scope="col">Үлесі</th>'
    wrong = "".join(f'<p class="ad-lab-why" data-wrong="{_num(k)}" hidden>{md(t)}</p>' for k, t in L["wrong"].items())
    twin = (f'<li class="ad-lab-step" data-step="twin"><h3>{th}</h3><p>{md(T["note"])}</p>'
            f'<p><button type="button" class="btn secondary" data-lab-twin>{md(T["label"])}</button></p>'
            f'<table class="ad-lab-table" data-twin-table hidden><caption class="sr-only">{tcap}</caption>'
            f'<thead><tr>{thead}</tr></thead><tbody></tbody></table>'
            f'<p class="ad-lab-twin-why" hidden>{md(T["why"])}</p></li>')
    inner = (f'<p>Ғалым алдымен болжайды, сосын өлшейді, соңында болжамы неге дұрыс не бұрыс болғанын түсіндіреді. Сіз де солай '
             f'істейсіз: {setup}.</p>'
             f'<div class="ad-lab" data-adlab="{E(json.dumps(cfg, separators=(",", ":"), ensure_ascii=False), quote=True)}">'
             f'<ol class="ad-lab-steps">'
             f'<li class="ad-lab-step" data-step="predict"><h3>Болжа</h3><p>{md(L["predict"])}</p>'
             f'<form class="ad-lab-pred"><label>Болжамыңыз <input name="p" inputmode="numeric" autocomplete="off" required></label> '
             f'<button class="btn" type="submit">Болжамды бекіту</button></form><p class="ad-lab-fb" aria-live="polite"></p></li>'
             f'<li class="ad-lab-step" data-step="measure"><h3>Өлше</h3><p>{measure}</p>'
             f'<div class="ad-lab-ns" role="group" aria-label="{group}">{btns}</div>'
             f'<table class="ad-lab-table"><caption class="sr-only">{cap}</caption><thead><tr>{head}</tr></thead><tbody></tbody></table></li>'
             f'<li class="ad-lab-step" data-step="observe"><h3>Бақыла</h3><p>{md(L["observe"])}</p>'
             f'<p><button type="button" class="btn secondary" data-lab-reveal disabled>Өлшеуді болжаммен салыстыру</button> '
             f'<small class="ad-lab-need">{need}</small></p>'
             f'<div class="ad-lab-out" aria-live="polite"><p class="ad-lab-truth" hidden><b>Өлшеу:</b> {md(L["truth"])}</p>'
             f'<p class="ad-lab-res"></p>{wrong}</div></li>'
             f'<li class="ad-lab-step" data-step="explain"><h3>Түсіндір</h3><p class="ad-lab-explain">{md(L["explain"])}</p></li>'
             f'{twin}</ol></div>'
             f'<noscript><p class="ac-note">Зертхана JavaScript-пен жұмыс істейді. Онсыз да қадамдарды оқып, кестені өзіңіз есептей аласыз.</p></noscript>')
    return _sec(D, "lab", TITLES["lab"], inner)


def apply_(D):
    items = "".join(f'<div class="ad-apply-i"><h3>{md(a["area"])}</h3><p>{md(a["what"])}</p><p class="ad-mean">{md(a["meaning"])}</p></div>'
                    for a in D["apply"])
    return _sec(D, "apply", "Қолданыс: бір идея, әртүрлі сала", f'<p>{md(D["apply_lead"])}</p><div class="ad-apply">{items}</div>')


def mastery(D, key):
    sha = lambda t: hashlib.sha256(t.encode()).hexdigest()  # noqa: E731
    out = []
    for i, q in enumerate(D["diagnose"], 1):
        # нұсқалардың реті тұрақты; дұрыс жауаптың орны сұрақтан сұраққа бір қадамға жылжиды (math_depth.mastery сияқты)
        ok = next(j for j, x in enumerate(q["opts"]) if x[1] is None)
        rest = sorted((j for j in range(len(q["opts"])) if j != ok), key=lambda j: sha(f"{key}/{i}/{j}"))
        pos = (int(sha(key), 16) + i) % len(q["opts"])
        order = rest[:pos] + [ok] + rest[pos:]
        btn = "".join(f'<button type="button" data-o="{j}"{" data-ok" if q["opts"][j][1] is None else ""}>{md(q["opts"][j][0])}</button>' for j in order)
        fb = "".join((f'<div class="ad-diag-fb ok" data-fb="{j}" hidden><p><b>Дұрыс.</b> {md(ex)}</p></div>' if mis is None
                      else f'<div class="ad-diag-fb bad" data-fb="{j}" hidden><p><b>Ойлау қатесі: {md(mis)}.</b> {md(ex)}</p>'
                           f'<p class="ad-diag-again">Қайта таңдап көріңіз.</p></div>')
                     for j, (_t, mis, ex) in enumerate(q["opts"]))
        fq, fa = q["follow"]
        out.append(f'<div class="ad-diag"><p class="ad-diag-q"><b>{i}.</b> {md(q["q"])}</p>'
                   f'<div class="ad-diag-opts" role="group" aria-label="{i}-сұрақтың жауап нұсқалары">{btn}</div>'
                   f'<div class="ad-diag-out" aria-live="polite">{fb}</div>'
                   f'<details class="ad-diag-follow" hidden><summary>Тексеру сұрағы: {md(fq)}</summary><p>{md(fa)}</p></details></div>')
    cl = "".join(f'<div class="ad-claim" data-v="{"1" if c["true"] else "0"}"><p class="ad-claim-t">{md(c["claim"])}</p>'
                 f'<div class="ad-claim-btns" role="group" aria-label="Тұжырым шын ба, жалған ба"><button type="button" data-v="1">Шын</button>'
                 f'<button type="button" data-v="0">Жалған</button></div>'
                 f'<div class="ad-claim-fb" aria-live="polite"><p hidden><b class="ad-claim-r"></b> Бұл тұжырым {"шын" if c["true"] else "жалған"}. {md(c["why"])}</p></div></div>'
                 for c in D["claims"])
    return _sec(D, "mastery", TITLES["mastery"],
                '<p>Қате жауаптың артында әдетте нақты бір қате ой тұрады. Төмендегі сұрақтарда әр қате нұсқа сондай бір ойдан '
                'шығады: таңдасаңыз, қай ой екенін және оны қалай түзетуге болатынын көресіз.</p>'
                + "".join(out)
                + '<h3>Шын ба, жалған ба?</h3><p>Тұжырымды не дәлелдейміз, не оған қарсы мысал табамыз. Алдымен өзіңіз шешіңіз, '
                  'сосын түсіндірмені оқыңыз.</p>' + cl)


def blocks(D, key):
    """lesson_html үшін: {'nav': ..., 'warmup': ..., 'origin': ..., 'lab': ..., 'apply': ..., 'mastery': ...}."""
    return {"nav": nav(D, key), "warmup": warmup(D), "origin": origin(D), "lab": lab(D), "apply": apply_(D), "mastery": mastery(D, key)}


def toc(D):
    """Мазмұн тізіміндегі жаңа бөлімдер: {кейін тұратын бар бөлімнің әрпі: [(id, деңгей нөмірі "02", қысқа атауы)]}.
    Мазмұн тізімінде бар бөлімнің белгісі - оның әрпі (A ... N), жаңасының белгісі - деңгей нөмірі (бөлім тақырыбындағыдай)."""
    out = {}
    for aid in NEW_IDS:
        out.setdefault(AFTER[aid], []).append((aid, f"{level_of(D, aid):02d}", TITLES[aid].split(":")[0]))
    return out


# ---------------------------------------------------------------- тексеріс (CLI)
def _cli():
    """python3 tools/academy/ldepth.py: әр тереңдік файлы - құрылым, сандар және зертхана алгоритмі; сосын құрастырылған
    бетте (academy/<модуль>/<сабақ>.html) оның блоктары сөзбе-сөз тұрғаны, яғни бет дерекпен сәйкес. sympy-сіз, бірнеше
    секунд: e2e тест (tests/e2e/academy-depth.spec.js) осыны шақырады, толық тексеріс - academy_build.py --check."""
    errs, n = [], 0
    for f in sorted(SRC.glob("*.py")):
        mod, _, slug = f.stem.partition("_")
        lid, key, page = f"tools/academy/depth/{f.name}", f"{mod}.{slug}", ROOT / "academy" / mod / f"{slug}.html"
        D = load(f"x.{mod}.{slug}")
        e = check(D, lid)
        errs += e or verify(D, lid)
        if not page.exists():
            errs.append(f"{lid}: academy/{mod}/{slug}.html беті жоқ (атауы <модуль>_<сабақ>.py, мысалы m09_l02.py)")
            continue
        html_ = re.sub(r'<span class="nb">([^<]*)</span>', r"\1", page.read_text(encoding="utf-8"))   # жол бөлмейтін қаптаманы build.py кейін қосады
        for k, block in ({} if e else blocks(D, key)).items():
            if block not in html_:
                errs.append(f"{lid}: бетте «{k}» блогы дерекпен сәйкес емес - python3 tools/build.py іске қосыңыз")
        n += 1
    for x in errs:
        print(x)
    print(f"тереңдік (CS): {n} сабақ " + ("сәйкес" if not errs else f"- {len(errs)} қате"))
    return 1 if errs else 0


if __name__ == "__main__":
    sys.exit(_cli())
