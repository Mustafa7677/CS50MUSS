# © 2026 AO17 командасы. All Rights Reserved.
"""«Сегіз қанаттың» жеңіл нұсқасы: форматтары бұрыннан бар сабақтарға (Математика, English, CS Universe, IELTS, SAT, 3D зертханалар).

Жаңа мазмұн жазылмайды. Екі нәрсе қосылады:
1) strip()  - бет басындағы қысқа жолақ: осы бетте ШЫНЫМЕН бар форматтар ғана, әрқайсысы өз бөліміне апарады;
2) section() - соңындағы «Ойын мен карточка»: сабақтың өз ұғымдары, қателері, есептері мен сұрақтары.
Дерек build кезінде алынып, қатаң сүзіледі (ok(), bad()): сынық мәтін, ұзын жауап, көрсетілмейтін формула өтпейді; ойынға
таза дерек жетпесе, ол ойын тізімге кірмейді, ештеңе жетпесе - бөлім мүлде шықпайды. Дерек файлы (files()) оқушы ашқанда ғана жүктеледі.
Пішіні - assets/js/ao-wings-games.js күтетін D (tools/academy/wingkit.py data_json) және cards: [[кілт, алды, қосымшасы, арты, ескертпе]].
Браузерде: assets/js/ao-wings-lite.js, карточка - ao-wings-lite-cards.js. Сақталуы: localStorage["ao17:<академия>"].fmt (w, g, srs).
Лекция беттеріне (math/, en/) блоктарды apply() кірістіреді: <!-- wl:... --> белгілерінің арасы, қайта іске қосса өзгермейді.
"""
import functools
import hashlib
import html
import json
import re
from pathlib import Path

import figs as FG

ROOT = Path(__file__).resolve().parents[2]
E = FG.E
CSS, JS = "assets/css/ao-wings-lite.css", "assets/js/ao-wings-lite.js"
GAME = {"asyq": "Асық ату", "baige": "Бәйге", "keruen": "Керуен", "bestas": "Бес тас", "qoi": "Қой қоралау", "arqan": "Арқан тарту"}   # ao-wings-games.js: GAMES
COLOR = {"math": ("#fcd34d", "#b45309"), "en": ("#fda4af", "#be123c"), "cs": ("#7fc4ad", "#1f6b55"), "ielts": ("#e3a2a2", "#8f2f3a"), "sat": ("#d9b977", "#8a6a2f"), "prog": ("#e2b04a", "#7c1d2e")}   # registry.py
KK = {"math": "Математика академиясы", "en": "English Academy", "cs": "CS Universe", "ielts": "IELTS академиясы", "sat": "Digital SAT академиясы"}
CARDS_MIN, CARDS_MAX = 3, 20
NOTE = "tools/academy/winglite.py жасаған файл: қолмен түзетпеңіз."
key = lambda t: hashlib.md5(str(t).strip().lower().encode()).hexdigest()[:6]  # noqa: E731


# ---------------------------------------------------------------- сүзгі
SUB = str.maketrans("0123456789+-=()ijknmaxt", "₀₁₂₃₄₅₆₇₈₉₊₋₌₍₎ᵢⱼₖₙₘₐₓₜ")
SUP = str.maketrans("0123456789+-=()ijknmaxtT", "⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁼⁽⁾ⁱʲᵏⁿᵐᵃˣᵗᵀ")
RAW = re.compile(r"</?[a-z][^>]*>|&[a-z]+;|\*\*|`|\bundefined\b|\bNaN\b|#\{|[—–]", re.I)
SEEN = re.compile(r"\b(жоғарыда|төменде|сурет|график|сызба|кесте|диалог|мәтінде|мәтін бойынша|(?:осы|бұл|мына) (?:код|дерек|граф|сөйлем|мәтін|кадр)|мына(?:ндай)?\b|алдыңғы есеп|\d-қорытудағы|транскрипт|жоспары бойынша|абзацта айтылады)", re.I)   # беттен тыс түсініксіз сұрақ


def text(t):
    """HTML не Markdown → жай мәтін. Ауыстыруға келмейтін белгі қалса, ok() өткізбейді."""
    t = str(t).replace("\r", "")
    t = re.sub(r"<sub>([^<]{1,4})</sub>", lambda m: m.group(1).translate(SUB) if all(ord(c) in SUB for c in m.group(1)) else m.group(0), t)
    t = re.sub(r"<sup>([^<]{1,4})</sup>", lambda m: m.group(1).translate(SUP) if all(ord(c) in SUP for c in m.group(1)) else m.group(0), t)
    t = re.sub(r"</?(?:b|i|em|strong|code|p|u|small|span)(?:\s[^>]*)?>|<br\s*/?>", " ", t)
    t = html.unescape(re.sub(r"\*\*(.+?)\*\*", r"\1", t).replace("`", ""))
    t = re.sub(r"(?<!\S)-+>(?!\S)", "→", t)
    t = re.sub(r"(?<!\\)\s+([.,;?»)])", r"\1", re.sub(r"([(«])\s+", r"\1", re.sub(r"\s+", " ", t)))
    return t.strip()


def seen_len(t):
    """Экрандағы ұзындығы шамамен: LaTeX командасы бір таңба болып саналады."""
    return len(re.sub(r"\$([^$]*)\$", lambda m: re.sub(r"[{}_^]|\\[,;! ]", "", re.sub(r"\\[A-Za-z]+", "x", m.group(1))), t))


def bad(t, lo, hi, tex=False):
    """Мәтін неге жарамайды (жараса None)."""
    if not isinstance(t, str) or not t.strip():
        return "бос"
    n = seen_len(t)
    if not lo <= n <= hi:
        return f"{n} таңба, {lo}-{hi} керек"
    if t.count("$") % 2 or ("$" in t and not tex) or (not tex and re.search(r"\\[a-z]{2,}", t)):
        return "көрсетілмейтін формула"
    if tex and re.search(r"\\(begin|end|qquad|underbrace|tag|label)\b", t):
        return "ойынға сыймайтын формула"
    p = re.sub(r"\$[^$]*\$", "x", t)
    if re.search(r"\\[A-Za-z]{2,}|[_^]\{", p) or re.search(r"\d\{\}", t):
        return "формуладан тыс TeX"
    if RAW.search(p):
        return "тазаланбаған белгі"
    if p.count("(") != p.count(")") and not re.search(r"[\[(][^()\[\]]*[;,][^()\[\]]*[\])]", p) or p.count("«") != p.count("»"):
        return "жақша не тырнақша жабылмаған"
    if re.search(r"[,:;(«\-−=]$", p) and not re.search(r"\d\s*[-−]$", p):
        return "аяқталмаған сөйлем"
    if re.match(r"[,.;:)»]", p):
        return "басы жоқ сөйлем"
    if any(len(w) > 34 for w in re.split(r"[\s/\-–_.,()=;:]+", p)):
        return "сыймайтын ұзын сөз"
    return None


ok = lambda t, lo, hi, tex=False: bad(t, lo, hi, tex) is None  # noqa: E731


def sentences(t):
    """Сөйлемдер; формуланың ішіндегі нүкте бөлмейді."""
    hold = []
    t = re.sub(r"\$[^$]*\$", lambda m: hold.append(m.group(0)) or f"\x00{len(hold) - 1}\x00", t)
    return [re.sub("\x00(\\d+)\x00", lambda m: hold[int(m.group(1))], s) for s in re.split(r"(?<=[.!?])\s+(?=[A-ZА-ЯӘҒҚҢӨҰҮҺІ0-9«(\x00])", t)]


def cut(t, hi):
    """Басынан бүтін сөйлемдермен hi таңбаға дейін; бірінші сөйлемнің өзі сыймаса - бос."""
    out = ""
    for s in sentences(t):
        if seen_len(out + " " + s) > hi:
            break
        out = (out + " " + s).strip()
    return out


def mask(name, en, d):
    """Ойынның сипаттамасында ұғымның өз аты тұрмауы керек: жауабын айтып қояды."""
    d = re.sub(r"\s*\(" + re.escape(en) + r"\)", "", d, flags=re.I)
    st = [re.escape(w[:max(4, len(w) - 2)]) + r"\w*" for w in re.findall(r"[\w-]+", name)]
    return re.sub(r"(?<!\w)[«]?" + r"[\s-]+".join(st) + r"[»]?", "[...]", d, flags=re.I) if st else d


def why(t):
    """Нұсқаның түсіндірмесі: алдындағы «Дұрыс:» белгісі алынады, қалғаны бас әріптен басталады. Бос болса, сұрақ сүзгіден өтпейді."""
    t = re.sub(r"^Дұрыс\s*[:.]\s*", "", text(t))
    return t[:1].upper() + t[1:] if re.match(r"[а-яәғқңөұүһі]", t) else t


# ---------------------------------------------------------------- ойындардың дерегі
def lesson(aid, lid, kk, terms=(), facts=(), order=None, sort=None, quiz=(), cards=(), tex=False):
    """Бір сабақтың дерегі: жарамайтыны сүзіледі, ойыны да, карточкасы да жоқ болса - None."""
    T, seen, defs = [], set(), set()
    for name, en, d, ex in terms:
        if ok(name, 2, 40) and ok(en, 2, 90) and ok(d, 3, 230, tex) and name.lower() not in d.lower() and key(name) not in seen and d.lower() not in defs and (not ex or ok(ex, 3, 140)):
            seen.add(key(name))
            defs.add(d.lower())
            T.append([name, en, d, ex, key(name)])
    F = [[a, 1 if b else 0, c] for a, b, c in facts if ok(a, 8, 170, tex) and ok(c, 4, 260, tex)]
    F = list({f[0]: f for f in F}.values())[:12]
    if len(T) < 4:
        T = []
    if len(F) < 4 or len({f[1] for f in F}) < 2:
        F = []
    Q = []
    for q, o, a, w in quiz:
        if ok(q, 6, 230, tex) and 2 <= len(o) <= 5 and len(set(o)) == len(o) and all(ok(x, 1, 110, tex) for x in o) and all(ok(x, 2, 320, tex) for x in w):
            Q.append([q, list(o), a, list(w)])
    Q = list({q[0]: q for q in Q}.values())[:16]
    if order and not (ok(order["q"], 8, 190, tex) and 3 <= len(order["s"]) <= 8 and len(set(order["s"])) == len(order["s"]) and all(ok(s, 1, 120, tex) for s in order["s"])):
        order = None
    if sort:
        I = [x for x in sort["items"] if ok(x[0], 2, 150, tex) and ok(x[2], 3, 300, tex)][:12]
        n = [sum(x[1] == b for x in I) for b in range(len(sort["bins"]))]
        sort = {"q": sort["q"], "bins": sort["bins"], "items": I} if len(I) >= 4 and min(n) >= 2 else None
    C = [[key(k), f, s, b, x] for k, f, s, b, x in cards if ok(f, 2, 230, tex) and ok(b, 1, 420, tex) and (not s or ok(s, 2, 120, tex)) and (not x or ok(x, 2, 340, tex))]
    C = list({c[0]: c for c in C}.values())[:CARDS_MAX]
    D = {"id": lid, "aid": aid, "kk": kk, "terms": T, "facts": F, "order": order, "sort": sort, "quiz": Q, "cards": C if len(C) >= CARDS_MIN else [], **({"m": 1} if tex else {})}
    return D if D["cards"] or games(D) else None


def duel(D):
    """ao-wings-games.js duelPool() беретін сұрақ саны."""
    even, n = lambda x: x - x % 2, 0
    n += even(min(len(D["quiz"]), 10))
    n += even(min(len(D["terms"]), 10 - n))
    return n + (even(min(len(D["facts"]), 10 - n)) if n // 2 < 3 else 0)


def games(D):
    """Осы дерекпен шын ойналатын ойындар: ao-wings-games.js GAMES[..].has() шартымен бірдей (tests/academy/wings-lite.test.js)."""
    g = {"asyq": len(D["terms"]) >= 4, "baige": len(D["facts"]) >= 4, "keruen": bool(D["order"]), "bestas": len(D["terms"]) >= 4, "qoi": bool(D["sort"]), "arqan": duel(D) >= 6}
    return [k for k in GAME if g[k]]


def order_of(steps, q):
    return {"q": q, "s": list(steps)}


def right_wrong(rows):
    """[(қате, неге, дұрысы)] → «Қой қоралау»: екі қора."""
    items = []
    for w, why, fix in rows:
        items += [[w, 0, f"{why} Дұрысы: {fix}"], [fix, 1, f"Мұндағы жиі қате: {w}"]]
    return {"q": "Қайсысы қате, қайсысы дұрыс? Әрқайсысын өз қорасына айда.", "bins": ["Қате", "Дұрыс"], "items": items}


# ---------------------------------------------------------------- Математика
def js_list(fp):
    s = Path(fp).read_text(encoding="utf-8")
    m = re.search(r"\w+\.(\w+)\s*=\s*(\[.*\])\s*;?\s*$", s, re.S)
    return json.loads(m.group(2))   # таза JSON: мәтінге тиетін «жөндеу» формуладағы {,} үтірін жеп қояды


def blocks(s, cls):
    """Бет ішіндегі интерактив есептер: [(түрі, id, дерек)]."""
    out = []
    for t, i, b in re.findall(r'data-type="(\w+)"\s+data-id="([^"]+)"(?:(?!data-type=).)*?class="' + cls + r'-data">(.*?)</script>', s, re.S):
        out.append((t, i, json.loads(b)))
    return out


PLAIN = re.compile(r"\b(?:дұрыс(?:ын)?|жауап\w*|пікір\w*|тұжырым\w*|нұсқа\w*|түрді|әр|барлы[қғ]\w*|ақиқат\w*|жалған|екенін|мұқият|таңдаңыз|белгілеңіз|бағалаңыз|тексеріңіз|талдаңыз|негіздеңіз|немесе|не|па|бірнеше|болуы|мүмкін|\w+іншісінде|\w+інші|сұрақта)\b", re.I)


def task(s, i):
    """Тапсырманың тақырыбы мен шарты: сұрақ беттен бөлек көрінгенде де түсінікті болуы үшін. Жалпы нұсқау («Таңдаңыз.») алынбайды."""
    t = s[s.index(f'data-id="{i}"'):]
    t = t[:t.index("</script>")]
    h, p = re.search(r"<h3[^>]*>(.*?)</h3>", t, re.S), re.search(r"</h3>\s*</div>\s*(.*?)\s*<script", t, re.S)
    p = text(p.group(1)) if p else ""
    return re.sub(r"^\d+\.\s*", "", text(h.group(1))) if h else "", p if re.search(r"[\w$]", PLAIN.sub("", p)) else ""


def asked(q, title, given, alone=True):
    """Сұрақ + шарты. Өзі толық сұрақ болмаса («$x^2-y^2=0$»), алдына тапсырманың тақырыбы қойылады."""
    q = " ".join(x for x in (given, q) if x)
    return q if alone and q.endswith("?") and re.search(r"[а-яәғқңөұүһі]{3}", q, re.I) or title.rstrip(".").lower() in q.lower() else f"{title.rstrip('.')}{'' if title[-1:] in '?!' else ':'} {q}"


def term_text(t, auto):
    """(карточканың арты, ойынның сипаттамасы) не None. Сабақ мәтінінен автоматты жиналған сөздікте (auto) «анықтама» орнында
    дәлелдің басы не басқа ұғымның анықтамасы жиі тұрады: ұғымды шынымен анықтайтын сөйлем ғана алынады."""
    d, nm, en = text(t["def"]), t["kz"], t["en"]
    if nm == en:   # «RSA (RSA)»
        d, auto = re.sub(rf"{re.escape(nm)} \({re.escape(en)}\)", nm, d), auto and f"({en})" not in d
    if d.startswith("Негіздеме"):
        return None
    if not auto:
        return cut(d, 330), mask(nm, en, cut(d, 200))
    st, me = sentences(d), f"{nm} ({en})".lower()
    k = next((i for i, x in enumerate(st) if me in x.lower()), -1)
    if k < 0:
        return None
    x = st[k]
    i = x.lower().index(me)
    pre, post = x[:i], x[i + len(me):]
    opens = re.fullmatch(r"(?:Бұл - )?", pre) and re.match(r"\s*(?:\$[^$]*\$)?\s*(?:\([^)]*\))?\s*(?:-|:|,?\s*егер)\s", post)
    named = re.match(r"\s*(?:\$[^$]*\$\s*)?деп атала", post) or (re.search(r"[-–]\s*(?:\$[^$]*\$-\S+\s+)?$", pre) and re.match(r"\s*(?:\$[^$]*\$)?\s*(?:[,;.]|$)", post))
    given = re.search(r"\bегер\b", post)
    if not (opens or named or given):
        return None
    full = x if opens else " ".join(st[:k + 1])
    for y in st[k + 1:]:
        if seen_len(full + " " + y) > 330 or re.search(r"\bдәлел|(?:төменде|жоғарыда)", y, re.I):
            break
        full += " " + y
    body = x if opens or k == 0 else " ".join(st[:k + 1])
    return (full, mask(nm, en, body)) if seen_len(full) <= 330 else None


@functools.lru_cache(maxsize=1)
def math_lessons():
    import math_defs as MD
    import math_plan as MP
    cache, out = {}, {}
    for fp in sorted((ROOT / "math" / "lectures").glob("week-*.html"), key=lambda p: int(p.stem[5:])):
        s = fp.read_text(encoding="utf-8")
        n = int(fp.stem[5:])
        slug = re.search(r'data-msubj="(\w+)"', s).group(1)
        no = MP.locate(n)[1] + 1
        if slug not in cache:
            cache[slug] = [js_list(ROOT / f"assets/data/math-{k}-{slug}.js") for k in ("terms", "formulas")]
        tr, fr = ([x for x in part if x["lesson"] == no] for part in cache[slug])
        auto = any(f"({x['en']})".lower() in x["def"].lower() for x in cache[slug][0])
        terms, cards = [], []
        for t in tr:
            nm, en, hand = t["kz"], t["en"], MD.own(slug, t)
            two = (hand, mask(nm, en, cut(hand, 200))) if hand else term_text(t, auto)
            if two:
                terms.append((nm, en, two[1], ""))
                cards.append((nm, nm, en if en != nm else "", two[0], ""))
        for f in fr:
            cond, note = f"Шарты: ${f['cond'].strip().rstrip('.')}$." if f.get("cond") else "", text(f.get("note") or "")
            cards.append(("f:" + f["name"], f["name"], "Формуласы қандай?", f"${f['tex']}$", f"{cond} {note}".strip()))
        facts, quiz, order = [], [], None
        for t, i, d in blocks(s, "math-ex"):
            title, given = task(s, i)
            for x in d.get("items", []):
                q, e = text(x.get("q", "")), text(x.get("e", ""))
                if SEEN.search(f"{given} {q}"):
                    continue
                if t == "tf":
                    e = re.sub(r"^(Ақиқат|Жалған|Дұрыс|Бұрыс|Қате)\s*[:.,-]\s*", "", e)
                    facts.append((f"{given} {q}".strip(), x["a"], e[:1].upper() + e[1:]))
                elif t == "choice" and isinstance(x["a"], int):
                    o = [text(z) for z in x["o"]]
                    said = [k for k, z in enumerate(o) if len(z) > 3 and "$" not in z and z.lower() in e.lower()]
                    if said and x["a"] not in said:   # түсіндірмесі басқа нұсқаны атайды: дерекқорда жауабы қате болуы мүмкін
                        continue
                    quiz.append((asked(q, title, given), o, x["a"], [why(e)] * len(o)))
                elif t == "order" and x.get("steps"):
                    o = order_of([text(z) for z in x["steps"]], asked(q, title, "", False))
                    if not order and ok(o["q"], 8, 190, True) and all(ok(z, 1, 120, True) for z in o["s"]):
                        order = o
        D = lesson("math", f"{slug}-{no}", text(re.search(r"<h1>(.*?)</h1>", s, re.S).group(1)), terms, facts, order, None, quiz, cards, tex=True)
        out[fp.stem] = (s, slug, D)
    return out


# ---------------------------------------------------------------- English
POS = {"noun": "Зат есім", "verb": "Етістік", "adj": "Сын есім", "adv": "Үстеу"}


@functools.lru_cache(maxsize=1)
def en_lessons():
    vocab = {lv: js_list(ROOT / f"assets/data/en-vocab-{lv}.js") for lv in ("a0", "a1", "a2", "b1", "b2", "c1")}
    out = {}
    for fp in sorted((ROOT / "en" / "lectures").glob("week-*.html"), key=lambda p: int(p.stem[5:])):
        s, n = fp.read_text(encoding="utf-8"), int(fp.stem[5:])
        lv, vs = next(((lv, [v for v in a if v.get("lesson") == n]) for lv, a in vocab.items() if any(v.get("lesson") == n for v in a)), ("", []))
        body = text(re.sub(r"<script.*?</script>", " ", s[s.index('id="main"'):], flags=re.S)).lower()
        rows, sort = [], []
        for v in vs:
            w, kz, ex = v["w"], text(v["kz"]), text(v.get("ex", ""))
            m = re.search(r"(?<![\w'])" + re.escape(w) + r"(?:s|es|d|ed|ing)?(?![\w'])", ex, re.I)
            if not m or len(ex.split()) < 3:
                continue
            gap = ex[:m.start()] + "___" + ex[m.end():]
            # сабақ мәтінінде жиі кездесетін сөз алда тұрады: карточка сөздіктің өзегінен басталады
            rows.append((-min(6, body.count(w.lower())), len(rows), (w, gap, kz, ex), text(v.get("exkz", "")), v["pos"]))
        rows.sort(key=lambda r: r[:2])
        terms = [r[2] for r in rows]
        cards = [(w, w, POS.get(p, "").lower() or ("тіркес" if " " in w else ""), kz, ex + (f" - {exkz}" if exkz else "")) for _a, _b, (w, _g, kz, ex), exkz, p in rows]
        for _a, _b, (w, _g, kz, ex), _x, p in rows[:40]:
            if p in POS and " " not in w:
                sort.append((p, [f"{w}: «{ex}»", w, kz]))
        cnt = {p: sum(x[0] == p for x in sort) for p in POS}
        bins = [p for p in POS if cnt[p] >= 3][:3]
        srt = None
        if len(bins) >= 2:
            items = [[t, bins.index(p), f"«{w}» - {POS[p].lower()}: {kz}."] for b in bins for p, (t, w, kz) in [x for x in sort if x[0] == b][:4]]
            srt = {"q": "Сөйлемдегі сөз қай сөз табы?", "bins": [POS[b] for b in bins], "items": items}
        facts, quiz, order = [], [], []
        for t, i, d in blocks(s, "en-ex"):
            apart = re.search(r"read|listen|dialog|dict", i)   # мәтінге не жазбаға сүйенген сұрақ бөлек тұрғанда түсініксіз
            for x in d.get("items", []):
                if t == "choice" and "___" in x["q"] and x.get("e") and not apart:
                    o = [text(z) for z in x["o"]]
                    quiz.append((text(x["q"]), o, x["a"], [text(x["e"])] * len(o)))
                elif t == "choice" and i.endswith("truefalse") and x["o"] == ["True", "False"]:
                    e = text(x.get("e", ""))
                    facts.append((text(x["q"]), x["a"] == 0, e if len(e) > 8 else "Сабақтағы ереже дәл осылай айтады."))
                elif t == "order" and len(x["a"]) == 1:
                    w = [text(z) for z in x["w"]]
                    if 5 <= len(w) <= 8 and len({z.lower().strip(".,?!") for z in w}) == len(w) and re.sub(r"\W+", " ", " ".join(w)).strip().lower() == re.sub(r"\W+", " ", x["a"][0]).strip().lower():
                        order.append(order_of(w, f"Сөйлемді құрастыр: «{text(x['kz'])}»"))
        D = lesson("en", f"{lv}-{n}", text(re.search(r"<h1>(.*?)</h1>", s, re.S).group(1)), terms[:12], facts, max(order, key=lambda o: len(o["s"])) if order else None, srt, quiz, cards)
        out[fp.stem] = (s, lv, D)
    return out


# ---------------------------------------------------------------- CS Universe
def cs_quiz(L):
    return [(text(x["q"]), [text(o) for o in x["options"]], x["answer"], [why(w) for w in x["why"]])
            for x in [*L["exercises"], *L["assessment"]] if x["type"] == "mc" and not SEEN.search(x["q"])]


def cs_lessons(lessons):
    """Арқан тартуға сабақтың өз сұрағы аз (1-3), сондықтан модульдің алдыңғы сабақтарынан қосылады: қайталау да осы."""
    out, mod = {}, {}
    for L in sorted(lessons, key=lambda x: (x["moduleId"], x["slug"])):
        own, before = cs_quiz(L), mod.setdefault(L["moduleId"], [])
        quiz = own + before[::-1]
        mod[L["moduleId"]] = before + own
        m = [(text(x["mistake"]), text(x["why"]), text(x["fix"])) for x in L["mistakes"]]
        cards = [(t["title"], text(t["title"]), {"definition": "Анықтамасы қандай?", "theorem": "Не айтады?"}[t["kind"]], cut(text(t["body"]), 330), "")
                 for t in L["theory"] if t["kind"] in ("definition", "theorem") and not re.search(r"<(pre|ul|ol|table|li)", t["body"])]
        cards += [("m:" + w, f"Қатесі неде? {w}", "", why, "Дұрысы: " + fix) for w, why, fix in m]
        lid = L["id"].split(".", 1)[1]
        D = lesson("cs", lid, L["title"], (), (), order_of([text(s) for s in L["derivation"]], "Сабақтағы қорыту қандай ретпен жүрді?"), right_wrong(m), quiz, cards)
        out[L["id"]] = D
    return out


# ---------------------------------------------------------------- IELTS, SAT
def guide_lesson(L):
    tr = [(text(t["wrong"]), text(t["why"]), text(t["fix"])) for t in L["traps"]]
    quiz = [(text(x["q"]), [text(o) for o in x["options"]], x["answer"], [why(w) for w in x["why"]])
            for x in [*L["practice"], *L["mastery"]] if x["type"] == "mc" and x.get("why") and not x.get("passage") and not SEEN.search(x["q"])]
    cards = [("t:" + w, f"Қақпан: {w}", "Неге қате, дұрысы қандай?", fix, why) for w, why, fix in tr]
    st = L["method"]["steps"]
    cards += [("s:" + s["name"], s["name"], f"Әдістің {i}-қадамы: мұнда не істейсің?", text(s["text"]), "") for i, s in enumerate(st, 1)]
    return lesson(L["acad"], L["slug"], L["title"], (), (), order_of([text(s["name"]) for s in st], f"{text(L['method']['title'])}. Қадамдарын ретке қой."), right_wrong(tr), quiz, cards)


# ---------------------------------------------------------------- 3D зертханалар
ASKS = re.compile(r"қайсы|қай (тұжырым|жауап|нұсқа|сөйлем)|мыналардың|дұрыс па|осылардың", re.I)


# Жауабы тек 3D модельдің экранында не сабақтың өз мысалында тұрған сұрақ: басқа бетте (емтихан, келесі сабақтың ойыны) шешілмейді
APART = re.compile(r"^модельде\b|\bмодельде\)|\bбіздің (?!\d)|зертханада|жоғарыда|\bбұл (?:осалдық|шабуыл|арна|сұраныс|жолы)", re.I)


def lab_lesson(aid, L, kk, before):
    """before - осы зертхананың алдыңғы сабақтарының сұрақтары: екі топтық ойынға өз сұрағы жетпесе, солардан толады."""
    qs, order = [], None
    for s in L.get("steps", []):
        for q in s.get("quiz", []):
            qs.append((text(q["question"]), [text(o) for o in q["options"]], q["answer"], text(q.get("explain", ""))))
        w = s.get("worked")
        if w and not order:
            o = order_of([text(x["line"]) for x in w["steps"]], text(w["problem"]))
            if ok(o["q"], 8, 190) and all(ok(z, 1, 120) for z in o["s"]) and 3 <= len(o["s"]) <= 8:
                order = o
    cards = [("q:" + q, q, "", o[a], e) for q, o, a, e in qs if not ASKS.search(q)]
    quiz = [(q, o, a, [e] * len(o)) for q, o, a, e in qs if not SEEN.search(q)]
    D = lesson(aid, L["id"], kk, (), (), order, None, quiz + before[::-1][:max(0, 8 - len(quiz))], cards)
    before += [x for x in quiz if not APART.search(x[0])]
    return D


@functools.lru_cache(maxsize=1)
def lab_lessons():
    import academies as AC
    import lab3d as L3
    labs, by, _ = L3.data()
    home = {x: a["id"] for a in AC.ACADEMIES for x in a["labs"]}
    out = {}
    for lab in (x["id"] for x in labs):
        seen = []
        out[lab] = {L["id"]: lab_lesson(home.get(lab) or {"algo": "cs", "math": "math"}[lab], L, L3.kk(L), seen) for L in by[lab]}
    return out


# ---------------------------------------------------------------- бет бөліктері
ICON = {"f": "video", "r": "book-open", "v": "shapes", "x": "box", "c": "messages-square", "e": "pencil", "code": "code", "l": "headphones", "sp": "mic", "q": "list-checks", "w": "lightbulb", "g": "dice-5", "k": "layers"}


def counts(D):
    g = games(D)
    return g, len(D["cards"])


def style_of(aid, col=None):
    a, b = col or COLOR[aid]
    return f"--a:{a};--a2:{b}"


def strip(D, fm, aid, lid, sty, done=""):
    """fm: [(кілт, атауы, сілтеме, толығырақ)] - осы бетте бар бөлімдер. Соңына ойын мен карточка қосылады."""
    fm = list(fm)
    if D:
        g, k = counts(D)
        if g:
            fm.append(("g", "Ойын", "#wl-play", GAME[g[0]] if len(g) == 1 else f"{len(g)} түрлі"))
        if k:
            fm.append(("k", "Карточка", "#wl-play", f"{k} дана"))
    small = lambda x: f"<small>{E(x)}</small>" if x else ""  # noqa: E731
    li = "".join(f'<li><a href="{E(h)}" data-wing="{k}">{FG.ico(ICON[k], "wl-i")}<span>{E(t)}{small(x)}</span></a></li>' for k, t, h, x in fm)
    test = f' data-wl-test="{E(done)}"' if done else ""
    return f'<nav class="wl-strip" aria-label="Сабақтың форматтары" data-wl="{E(lid)}" data-wl-key="ao17:{aid}"{test} style="{sty}"><ul>{li}</ul></nav>'


def section(D, src, sty, note=""):
    """Соңғы бөлім. src - дерек файлының сайттағы жолы: батырма басылғанша жүктелмейді."""
    if not D:
        return ""
    g, k = counts(D)
    names = ", ".join(f"«{GAME[x]}»" for x in g)
    p = " ".join(x for x in (f"Ойын{'дар' if len(g) > 1 else ''}: {names}." if g else "", "Карточка білмегеніңді жиірек, білгеніңді сирек қайтарады." if k else "", note) if x)
    b = ((f'<button type="button" class="btn gold" data-wl-open="g" aria-expanded="false">{FG.ico(ICON["g"], "wl-i")}<span>Ойнау</span></button>' if g else "")
         + (f'<button type="button" class="btn secondary" data-wl-open="k" aria-expanded="false">{FG.ico(ICON["k"], "wl-i")}<span>{k} карточка</span></button>' if k else ""))
    return (f'<section class="wl" id="wl-play" data-wl-src="{E(src)}" aria-labelledby="wl-h" style="{sty}"><h2 class="wl-h" id="wl-h">Ойын мен карточка</h2><p class="wl-p">{p}</p>'
            f'<p class="wl-acts">{b}</p><div class="wl-box" id="wp-k" data-wl-box></div>'
            '<noscript><p>Ойын мен карточка браузерде JavaScript қосулы болғанда ашылады. Сабақтың мәтіні мен жауаптары онсыз да оқылады.</p></noscript></section>')


# ---------------------------------------------------------------- лекция беттері: math/, en/
S1, S2 = ("<!-- wl:strip -->", "<!-- /wl:strip -->"), ("<!-- wl:play -->", "<!-- /wl:play -->")


def tags(rel):
    pre = "../" * rel.count("/")
    return f'<link rel="stylesheet" href="{pre}{CSS}">', f'<script defer src="{pre}{JS}"></script>'


def has(s, i):
    return re.search(rf'\bid="{re.escape(i)}"', s) is not None


def first(s, t):
    m = re.search(rf'data-type="{t}" data-id="[^"]+"(?:(?!</h3>).)*?<h3 id="([^"]+)"', s, re.S)
    return m.group(1) if m else ""


def lecture_formats(course, s):
    q = s.count('class="question"')
    ex = len(re.findall(r'class="(?:math|en)-ex-data"', s))
    at = lambda *ids: next(("#" + i for i in ids if has(s, i)), "")  # noqa: E731
    fm = [("r", "Мәтін", at("intuition", "story", "notice", "theory", "goals"), "")]
    if course == "math":
        fm += [("w", "Шешілген мысал", at("examples"), ""), ("v", "Модель", at("viz") if 'class="math-viz"' in s else "", "")]
    else:
        fm += [("l", "Тыңдау", "#" + first(s, "listen") if first(s, "listen") else "", ""), ("sp", "Айту", "#" + first(s, "speak") if first(s, "speak") else "", "")]
    fm += [("e", "Жаттығу", at("exercises"), f"{ex} тапсырма" if ex else ""), ("q", "Тест", at("quiz") if q else "", f"{q} сұрақ")]
    return [x for x in fm if x[2]]


def lecture(course, rel, s, sub, D):
    """Лекция бетінің жаңа мәтіні. Белгілердің арасы ауысады, қалғаны өзгермейді."""
    for a, b in (S1, S2):
        s = re.sub(r"[ \t]*" + re.escape(a) + r".*?" + re.escape(b) + r"\n*", "", s, flags=re.S)
    css, js = tags(rel)
    s = re.sub(r"[ \t]*" + re.escape(css) + r"\n", "", s)
    s = re.sub(r"[ \t]*" + re.escape(js) + r"\n", "", s)
    if not D:
        return s
    n = Path(rel).stem
    sty = style_of(course)
    st = strip(D, lecture_formats(course, s), course, D["id"], sty, f"lec|{course}:{n}")
    m = re.search(r'[ \t]*<nav class="(?:en|math)-subnav"', s)
    i = m.start() if m else -1
    j = s.rfind('<nav class="pager">')
    if i < 0 or j < 0:
        return s
    j = s.rindex("\n", 0, j) + 1
    v = s.rfind("<!-- aov:links -->", 0, j)   # viz_links.py блогынан бұрын: екі кірістіруші бірін-бірі қозғамайды
    if v > 0:
        j = s.rindex("\n", 0, v) + 1
    note = 'Барлық ұғым <a href="../glossary.html">сөздікте</a> тұр.' if course == "math" else 'Сабақтың барлық сөзі <a href="../vocab.html">сөздікте</a> тұр.'
    s = (s[:i] + f"      {S1[0]}{st}{S1[1]}\n" + s[i:j] + f"      {S2[0]}{section(D, data_rel(course, sub), sty, note)}{S2[1]}\n" + ("" if v > 0 else "\n") + s[j:])
    k = s.index("</head>")
    k = s.rindex("\n", 0, k) + 1
    return s[:k] + f"  {css}\n  {js}\n" + s[k:]


PROG = {"lectures": "x", "python/lectures": "python", "sql/lectures": "sql", "web/lectures": "web", "ai/lectures": "ai", "cpp/lectures": "cpp", "java/lectures": "java"}


def prog_formats(s):
    """Бағдарламалау лекциясындағы бар бөлімдер. Код пен модельдің сілтемесі - солар тұрған тақырып."""
    heads = [(m.start(), m.group(1)) for m in re.finditer(r'<h2 id="([\w-]+)"', s)]
    if not heads:
        return []
    under = lambda i: next((h for p, h in reversed(heads) if p < i), "") if i > 0 else ""  # noqa: E731
    code = [m.start() for m in re.finditer(r'<code class="language-(?!plaintext)', s)]
    viz, q, t = s.find('class="viz"'), s.count('class="question"'), len(re.findall(r'class="task"', s))
    task = next((i for i in ("practice", "exercises", "problem-set") if has(s, i)), "")
    fm = [("r", "Мәтін", heads[0][1], ""), ("code", "Код", under(code[0]) if code else "", f"{len(code)} мысал"), ("v", "Модель", under(viz), ""),
          ("e", "Жаттығу", task if t else "", f"{t} тапсырма"), ("q", "Тест", "quiz" if q and has(s, "quiz") else "", f"{q} сұрақ")]
    return [(k, n, "#" + h, x) for k, n, h, x in fm if h]


def prog_lecture(rel, s):
    """Бағдарламалау лекциясы: тек жолақ. Ойын мен карточка жоқ - мәтіннің лицензиясы басқа (data-license), одан жабық дерек файлы шығарылмайды."""
    s = re.sub(r"[ \t]*" + re.escape(S1[0]) + r".*?" + re.escape(S1[1]) + r"\n", "", s, flags=re.S)
    css, js = tags(rel)
    for x in (css, js):
        s = re.sub(r"[ \t]*" + re.escape(x) + r"\n", "", s)
    fm, m = prog_formats(s), re.search(r'<div class="lecture-head[^"]*"[^>]*>', s)
    if not m or len(fm) < 3:
        return s
    depth = 0
    for d in re.finditer(r"<div\b|</div>", s[m.start():]):   # лекция басының өз жабылатын </div>-і
        depth += 1 if d.group(0) != "</div>" else -1
        if not depth:
            break
    else:
        return s
    i = m.start() + d.end()
    if s[i:i + 1] != "\n":
        return s
    course, n = PROG[str(Path(rel).parent)], Path(rel).stem
    st = strip(None, fm, "prog", f"{course}-{n}", style_of("prog"), f"lec|{n if course == 'x' else course + ':' + n}")
    s = s[:i + 1] + f"      {S1[0]}{st}{S1[1]}\n" + s[i + 1:]
    k = s.rindex("\n", 0, s.index("</head>")) + 1
    return s[:k] + f"  {css}\n  {js}\n" + s[k:]


def data_rel(aid, sub):
    """Жабық сабақтардың дерегі assets/data/ ішінде: gate.py оны да жабады (math-*, en-*, cs-*)."""
    return f"assets/data/{aid}-lite-{sub}.js" if aid in ("math", "en", "cs") else f"academy/{aid}/lite.js" if aid in ("sat", "ielts") else f"academy/3d/{sub}/lite.js"


def apply(root=ROOT):
    """math/lectures мен en/lectures беттеріне жолақ пен соңғы бөлімді кірістіреді. tools/build.py-дан шақырылады."""
    n = 0
    for course, get in (("math", math_lessons), ("en", en_lessons)):
        get.cache_clear()   # бет мәтіні build кезінде өзгерген болуы мүмкін
        for name, (s, sub, D) in get().items():
            rel = f"{course}/lectures/{name}.html"
            t = lecture(course, rel, s, sub, D)
            if t != s:
                (root / rel).write_text(t, encoding="utf-8")
                n += 1
    for d in PROG:
        for fp in sorted((root / d).glob("week-*.html")):
            s = fp.read_text(encoding="utf-8")
            t = prog_lecture(f"{d}/{fp.name}", s)
            if t != s:
                fp.write_text(t, encoding="utf-8")
                n += 1
    return n


# ---------------------------------------------------------------- дерек файлдары
def groups(lessons=None, guides=None):
    """{жолы: {сабақ: D}}."""
    out = {}
    put = lambda rel, D: D and out.setdefault(rel, {}).__setitem__(D["id"], D)  # noqa: E731
    for course, get in (("math", math_lessons), ("en", en_lessons)):
        for _s, sub, D in get().values():
            put(data_rel(course, sub), D)
    if lessons is not None:
        for i, D in cs_lessons(lessons).items():
            put(data_rel("cs", i.split(".")[1]), D)
    if guides is not None:
        for L in guides:
            put(data_rel(L["acad"], ""), guide_lesson(L))
    for lab, ls in lab_lessons().items():
        for D in ls.values():
            put(data_rel("lab", lab), D)
    return out


def files(lessons=None, guides=None):
    out = {}
    for rel, g in groups(lessons, guides).items():
        rows = ",\n".join(json.dumps(k) + ":" + json.dumps(D, ensure_ascii=False, separators=(",", ":")) for k, D in sorted(g.items()))
        out[rel] = f"/* © 2026 AO17 командасы. All Rights Reserved. {NOTE} */\nwindow.AO17Lite = Object.assign(window.AO17Lite || {{}}, {{\n{rows}\n}});\n"
    return out


def validate(lessons=None, guides=None):
    """Сүзгіден өткен деректің қайталама тексерісі: жауап индексі, қайталанған кілт, жауабын айтып қоятын сипаттама."""
    errs = []
    for rel, g in groups(lessons, guides).items():
        for lid, D in g.items():
            p = f"winglite {rel} {lid}"
            for q, o, a, w in D["quiz"]:
                if not 0 <= a < len(o) or len(w) != len(o):
                    errs.append(f"{p}: «{q[:40]}» жауабының индексі дұрыс емес")
            ks = [c[0] for c in D["cards"]]
            if len(set(ks)) != len(ks):
                errs.append(f"{p}: карточканың кілті қайталанады")
            if D["aid"] == "math":
                for t in D["terms"]:
                    if t[0].lower() in t[2].lower():
                        errs.append(f"{p}: «{t[0]}» ұғымының сипаттамасында өз аты тұр")
            if D["sort"] and any(not 0 <= x[1] < len(D["sort"]["bins"]) for x in D["sort"]["items"]):
                errs.append(f"{p}: сұрыптау тобы жоқ")
    return errs


if __name__ == "__main__":
    import sys
    sys.path[:0] = [str(ROOT / "tools")]
    print("ao-wings-lite:", apply(), "лекция беті")
