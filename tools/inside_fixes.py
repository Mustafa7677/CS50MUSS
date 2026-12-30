#!/usr/bin/env python3
"""3D зертхана сабақтарының мәтініне AO17-де тексеру кезінде енгізілген түзетулер.

Сабақтардың түпнұсқасы INSIDE TECH репозиторийінде (tools/sync_inside.py). Сол жақта түзетілгенше, түзетулер мына тізімде тұрады:
tools/academy/data/inside_fixes.json - [{"lesson": сабақ id-і, "at": сабақ ішіндегі жол, "old": бұрынғы мәтін, "new": дұрыс мәтін}, ...].
sync_inside.py әр жаңартудан кейін оларды екі жерге қайта қолданады: inside_lessons.json (оқу беттері, тесттер) және academy/3d/app/app.js (3D зертхана).

Бумада сабақ дерегінде жоқ не бөлшектеніп тұрған мәтін де бар: батырма мен кеңес, комикс пен фильм сөзі, дәрістің «Тереңірек» бөлімі. Олардың
түзетулері бөлек: tools/academy/data/inside_app_fixes.json - [{"old": тұтас жол, "new": дұрысы}, ...]. Жолдағы ⟦1⟧, ⟦2⟧ - бағдарлама өзі қоятын
мән (JavaScript үлгісіндегі ${...}): түзетуде олар сол ретімен сақталады. Мұндай мәтін бумада бірнеше жерде тұрса, бәрі түзетіледі.
Бөлшектеніп тұрған дәріс inside_fixes.json-да "parts": true деп белгіленеді: оның әр өзгерген жолы екінші тізімде болуы керек, болмаса скрипт айтады.

  python3 tools/inside_fixes.py            түзетулерді қолдану (қайта-қайта іске қосуға болады)
  python3 tools/inside_fixes.py --collect <коммит>   inside_lessons.json-ға қолмен енгізілген өзгерістерді тізімге жинау
"""
import json, pathlib, re, subprocess, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
DATA = ROOT / "tools/academy/data/inside_lessons.json"
LIST = ROOT / "tools/academy/data/inside_fixes.json"
APP_LIST = ROOT / "tools/academy/data/inside_app_fixes.json"
APP = ROOT / "academy/3d/app/app.js"


def dump(d):
    return json.dumps(d, ensure_ascii=False, indent=1) + "\n"


def walk(a, b, at=()):
    """Екі құрылымның айырмасы: (жол, бұрынғы мәтін, жаңа мәтін)."""
    if isinstance(a, dict) and isinstance(b, dict) and a.keys() == b.keys():
        for k in a:
            yield from walk(a[k], b[k], at + (k,))
    elif isinstance(a, list) and isinstance(b, list) and len(a) == len(b):
        for i, (x, y) in enumerate(zip(a, b)):
            yield from walk(x, y, at + (i,))
    elif a != b:
        assert isinstance(a, str) and isinstance(b, str), f"inside_fixes: мәтін емес өзгеріс {at}"
        yield at, a, b


def collect(rev):
    show = lambda p: subprocess.run(["git", "show", f"{rev}:{p.relative_to(ROOT).as_posix()}"], cwd=ROOT, capture_output=True, text=True, check=True).stdout
    old, new, t = json.loads(show(DATA)), json.loads(DATA.read_text(encoding="utf-8")), show(APP)
    where = index(t)
    a, b = ({x["lesson"]["id"]: x["lesson"] for x in d["lessons"]} for d in (old, new))
    assert a.keys() == b.keys(), "inside_fixes: сабақтар тізімі өзгерген"
    LIST.write_text(dump([{"lesson": k, "at": list(at), "old": x, "new": y, **({} if places(t, where, x) else {"parts": True})} for k in a for at, x, y in walk(a[k], b[k])]), encoding="utf-8")


def forms(s):
    """Мәтіннің бумадағы жазылуы: esbuild ASCII емес таңбаны \\uXXXX, \\u{XXXXX} не \\xXX, ал </script дегенді <\\/script қылады; тырнақшаны да, `үлгіні` де қолданады."""
    esc = lambda t: "".join(c if ord(c) < 128 else f"\\x{ord(c):02X}" if ord(c) < 256 else f"\\u{ord(c):04X}" if ord(c) < 65536 else f"\\u{{{ord(c):X}}}" for c in t)
    b = s.replace("\\", "\\\\").replace("</script", "<\\/script")
    return [esc(b.replace("`", "\\`").replace("${", "\\${")), esc(b.replace('"', '\\"').replace("\n", "\\n")), esc(b.replace("'", "\\'").replace("\n", "\\n"))]


HEAD = 12   # индекс кілті: тырнақшадан кейінгі алғашқы таңбалар


def index(t):
    """Тырнақшадан кейінгі алғашқы таңбалар → орындары. 7 МБ буманы әр мәтін үшін қайта ақтармау үшін бір рет құрылады."""
    at = {}
    for m in re.finditer("[\"'`]", t):
        at.setdefault(t[m.end():m.end() + HEAD], []).append(m.end())
    return at


def starts(at, f):
    """f-тен басталатын жолдар болуы мүмкін орындар."""
    return at.get(f[:HEAD], []) if len(f) >= HEAD else sorted(p for h, ps in at.items() if h.startswith(f) for p in ps)


def places(t, at, s):
    """Мәтіннің бумадағы орындары: [(орны, қай жазылу түрі)]. Тек тұтас жол саналады: екі жағында бірдей тырнақша тұр."""
    out = {}
    for k, f in enumerate(forms(s)):
        q = "`\"'"[k]
        for p in starts(at, f):
            if t[p - 1] == q and t.startswith(f + q, p):
                out[p] = k
    return sorted(out.items())


def skip_expr(t, i):
    """${...} өрнегінің соңы: i - «${»-дан кейінгі орын, қайтарылатыны - жабатын «}» орны. Ішіндегі тырнақша, үлгі мен жақша ескеріледі."""
    depth = 0
    while True:
        c = t[i]
        if c in "\"'":
            i = _quoted(t, i, c)
        elif c == "`":
            i = _template(t, i + 1)
        elif c == "{":
            depth += 1
        elif c == "}":
            if not depth:
                return i
            depth -= 1
        i += 1


def _quoted(t, i, c):
    i += 1
    while t[i] != c:
        i += 2 if t[i] == "\\" else 1
    return i


def _template(t, i):
    """Үлгінің соңындағы «`» орны; i - басындағы «`»-дан кейінгі орын."""
    while t[i] != "`":
        if t[i] == "\\":
            i += 2
        elif t.startswith("${", i):
            i = skip_expr(t, i + 2) + 1
        else:
            i += 1
    return i


def spans(t, at, old):
    """Бумадағы тұтас жол не үлгі: [[(басы, соңы, жазылу түрі), ...], ...] - әр кездескен жерде әр бөлігінің орны."""
    parts = re.split(r"⟦\d+⟧", old)
    if len(parts) == 1:
        return [[(p, p + len(forms(old)[k]), k)] for p, k in places(t, at, old)]
    raw, out = [forms(x)[0] for x in parts], []
    for p in starts(at, raw[0] + "${"):
        if t[p - 1] != "`" or not t.startswith(raw[0] + "${", p):
            continue
        one, i = [(p, p + len(raw[0]), 0)], p + len(raw[0]) + 2
        for n, r in enumerate(raw[1:], 1):
            i = skip_expr(t, i) + 1
            if not t.startswith(r + ("${" if n < len(raw) - 1 else "`"), i):
                break
            one.append((i, i + len(r), 0))
            i += len(r) + 2
        else:
            out.append(one)
    return out


def splice(t, put):
    """Барлық ауыстыру бір-ақ: put - {басы: (соңы, жаңа мәтін)}, орындар ауыстыруға дейінгі мәтіннен."""
    out, i = [], 0
    for a, (b, y) in sorted(put.items()):
        assert a >= i, "inside_fixes: орындар қабаттасады"
        out += [t[i:a], y]
        i = b
    return "".join(out) + t[i:]


def find_strings(t, at, rows):
    """Бағдарламаның өз мәтіндері: (ауыстырулар, бумадан табылмағаны)."""
    put, left = {}, []
    for f in rows:
        old, new = (re.split(r"⟦\d+⟧", f[k]) for k in ("old", "new"))
        assert re.findall(r"⟦\d+⟧", f["old"]) == re.findall(r"⟦\d+⟧", f["new"]), f"inside_app_fixes: ⟦n⟧ сақталмаған: {f['old'][:60]}"
        found = spans(t, at, f["old"])
        if not found and not spans(t, at, f["new"]):
            left.append(f)
        for one in found:
            put.update({a: (b, forms(y)[k]) for (a, b, k), x, y in zip(one, old, new) if x != y})
    return put, left


def texts(o, at=()):
    """Нысандағы барлық мәтін: (жолы, мәтін)."""
    if isinstance(o, str):
        yield at, o
    elif isinstance(o, (dict, list)):
        for k, x in o.items() if isinstance(o, dict) else enumerate(o):
            yield from texts(x, at + (k,))


def find_lessons(t, at, fixes, lessons):
    """Сабақ мәтіндері: (ауыстырулар, бумадан табылмағаны). Мәтін бумада бірнеше рет кездессе, сол сұрақтың не қадамның бірегей мәтініне ең жақыны алынады."""
    put, left, was = {}, [], {(f["lesson"], *f["at"]): f["old"] for f in fixes}
    for f in fixes:
        o, near, way = lessons.get(f["lesson"]), None, ()
        for i, k in enumerate(f["at"][:-1], 1):
            o = o[k] if o is not None and (isinstance(o, dict) and k in o or isinstance(o, list) and k < len(o)) else None
            near, way = (o, tuple(f["at"][:i])) if isinstance(o, dict) else (near, way)   # ең ішкі нысан: сұрақ не қадам
        olds, news = places(t, at, f["old"]), places(t, at, f["new"])
        if len(olds) > 1 or olds and news:
            around = {x for p, s in texts(near or {}) for x in (s, was.get((f["lesson"], *way, *p), s)) if len(x) > 25} - {f["old"], f["new"]}   # бумада бұрынғысы да, жаңасы да тұруы мүмкін
            marks = [m[0][0] for s in sorted(around) for m in [places(t, at, s)] if len(m) == 1]
            gap = lambda x: min((abs(x[0] - m) for m in marks), default=10 ** 9)
            best = min(olds + news, key=gap)
            if gap(best) > 3000:
                left.append(f)
                continue
            olds = [best] if best in olds else []   # ең жақыны жаңа мәтін болса, түзету бұрын қолданылған
        if olds:
            p, k = olds[0]
            put[p] = (p + len(forms(f["old"])[k]), forms(f["new"])[k])
        elif not news:
            left.append(f)
    return put, left


def uncovered(fixes, own):
    """Бумада бөлшектеніп тұрған мәтіндердің ішінен өзгерген жолы inside_app_fixes.json-да жоғы. Бумада «INSIDE TECH» орнына «AO17» тұр."""
    ao = lambda s: s.replace("INSIDE TECH-тің", "AO17-нің").replace("INSIDE TECH", "AO17")
    have = {x for r in own for x in ao(r["new"]).split("\n")}
    holes = [re.compile(".+".join(map(re.escape, re.split(r"⟦\d+⟧", x)))) for x in have if "⟦" in x]
    fresh = lambda f: set(ao(f["new"]).split("\n")) - set(ao(f["old"]).split("\n")) - have
    return [f for f in fixes if any(not any(h.fullmatch(x) for h in holes) for x in fresh(f))]


def apply_data(d, fixes):
    """Сабақ дерегіндегі түзету. Түпнұсқасы өзгерген түзетулерді қайтарады: оларды қолмен қарау керек."""
    by, left = {x["lesson"]["id"]: x["lesson"] for x in d["lessons"]}, []
    for f in fixes:
        try:
            o = by[f["lesson"]]
            for k in f["at"][:-1]:
                o = o[k]
            now = o[f["at"][-1]]
        except (KeyError, IndexError, TypeError):
            now = None
        if now == f["old"]:
            o[f["at"][-1]] = f["new"]
        elif now != f["new"]:
            left.append(f)
    return left


def apply():
    fixes = json.loads(LIST.read_text(encoding="utf-8"))
    raw = DATA.read_text(encoding="utf-8")
    d = json.loads(raw)
    left = apply_data(d, fixes)
    if d != json.loads(raw):
        tail = "\n" if raw.endswith("\n") else ""
        kw = {"indent": 1} if raw[:3] == "{\n " and raw[3] != " " else {"indent": 2} if raw[:4] == "{\n  " else {"separators": (",", ":")}
        DATA.write_text(json.dumps(d, ensure_ascii=False, **kw) + tail, encoding="utf-8")
    t = APP.read_text(encoding="utf-8")
    at, own = index(t), json.loads(APP_LIST.read_text(encoding="utf-8")) if APP_LIST.exists() else []
    put, lost = find_lessons(t, at, [f for f in fixes if not f.get("parts")], {x["lesson"]["id"]: x["lesson"] for x in d["lessons"]})
    lost += uncovered([f for f in fixes if f.get("parts")], own)
    put2, gone = find_strings(t, at, own)
    assert not put.keys() & put2.keys(), "inside_fixes: бір орынға екі түзету"
    t2 = splice(t, {**put, **put2})
    if t2 != t:
        APP.write_text(t2, encoding="utf-8")
    for name, rows in (("inside_lessons.json", left), ("app.js", lost)):
        for f in rows:
            print(f"inside_fixes: {name}: {f['lesson']} {f['at']}: түпнұсқа мәтін өзгерген, түзетуді қолмен қара")
    for f in gone:
        print(f"inside_fixes: app.js: «{f['old'][:70]}»: бумада жоқ, түзетуді қолмен қара")
    print(f"inside_fixes: {len(fixes)} + {len(own)} түзету, қолданылмағаны: дерек {len(left)}, бума {len(lost)} + {len(gone)}")
    return left + lost + gone


if __name__ == "__main__":
    if sys.argv[1:2] == ["--collect"]:
        collect(sys.argv[2])
    elif sys.argv[1:]:
        sys.exit(__doc__)
    apply()
