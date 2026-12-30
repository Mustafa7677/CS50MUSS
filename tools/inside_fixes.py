#!/usr/bin/env python3
"""3D зертхана сабақтарының мәтініне AO17-де тексеру кезінде енгізілген түзетулер.

Сабақтардың түпнұсқасы INSIDE TECH репозиторийінде (tools/sync_inside.py). Сол жақта түзетілгенше, түзетулер мына тізімде тұрады:
tools/academy/data/inside_fixes.json - [{"lesson": сабақ id-і, "at": сабақ ішіндегі жол, "old": бұрынғы мәтін, "new": дұрыс мәтін}, ...].
sync_inside.py әр жаңартудан кейін оларды екі жерге қайта қолданады: inside_lessons.json (оқу беттері, тесттер) және academy/3d/app/app.js (3D зертхана).

  python3 tools/inside_fixes.py            түзетулерді қолдану (қайта-қайта іске қосуға болады)
  python3 tools/inside_fixes.py --collect <коммит>   inside_lessons.json-ға қолмен енгізілген өзгерістерді тізімге жинау
"""
import json, pathlib, subprocess, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
DATA = ROOT / "tools/academy/data/inside_lessons.json"
LIST = ROOT / "tools/academy/data/inside_fixes.json"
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
    old = json.loads(subprocess.run(["git", "show", f"{rev}:{DATA.relative_to(ROOT).as_posix()}"], cwd=ROOT, capture_output=True, text=True, check=True).stdout)
    new = json.loads(DATA.read_text(encoding="utf-8"))
    a, b = ({x["lesson"]["id"]: x["lesson"] for x in d["lessons"]} for d in (old, new))
    assert a.keys() == b.keys(), "inside_fixes: сабақтар тізімі өзгерген"
    LIST.write_text(dump([{"lesson": k, "at": list(at), "old": x, "new": y} for k in a for at, x, y in walk(a[k], b[k])]), encoding="utf-8")


def forms(s):
    """Мәтіннің бумадағы жазылуы: esbuild ASCII емес таңбаны \\uXXXX не \\xXX қылады, тырнақшаны да, `үлгіні` де қолданады."""
    esc = lambda t: "".join(c if ord(c) < 128 else f"\\u{ord(c):04X}" if ord(c) > 255 else f"\\x{ord(c):02X}" for c in t)
    b = s.replace("\\", "\\\\")
    return [esc(b.replace("`", "\\`").replace("${", "\\${")), esc(b.replace('"', '\\"').replace("\n", "\\n")), esc(b.replace("'", "\\'").replace("\n", "\\n"))]


def places(t, s):
    """Мәтіннің бумадағы орындары: [(орны, қай жазылу түрі)]. Тек тұтас жол саналады: екі жағында бірдей тырнақша тұр."""
    out = {}
    for k, f in enumerate(forms(s)):
        p = t.find(f)
        while p >= 0:
            if t[p - 1] in "\"'`" and t[p + len(f)] == t[p - 1]:
                out.setdefault(p, k)
            p = t.find(f, p + 1)
    return sorted(out.items())


def texts(o):
    return [o] if isinstance(o, str) else [s for x in (o.values() if isinstance(o, dict) else o if isinstance(o, list) else ()) for s in texts(x)]


def apply_app(t, fixes, lessons):
    """Бума мәтініндегі түзету. Мәтін бумада бірнеше рет кездессе, сол сұрақтың не қадамның бірегей мәтініне ең жақыны алынады."""
    left = []
    for f in fixes:
        o, near = lessons.get(f["lesson"]), None
        for k in f["at"][:-1]:
            o = o[k] if o is not None and (isinstance(o, dict) and k in o or isinstance(o, list) and k < len(o)) else None
            near = o if isinstance(o, dict) else near   # ең ішкі нысан: сұрақ не қадам
        olds, news = places(t, f["old"]), places(t, f["new"])
        if len(olds) > 1 or olds and news:
            marks = [m[0][0] for s in texts(near or {}) if len(s) > 25 and s not in (f["old"], f["new"]) for m in [places(t, s)] if len(m) == 1]
            gap = lambda x: min((abs(x[0] - m) for m in marks), default=10 ** 9)
            best = min(olds + news, key=gap)
            if gap(best) > 3000:
                left.append(f)
                continue
            olds = [best] if best in olds else []   # ең жақыны жаңа мәтін болса, түзету бұрын қолданылған
        if olds:
            p, k = olds[0]
            t = t[:p] + forms(f["new"])[k] + t[p + len(forms(f["old"])[k]):]
        elif not news:
            left.append(f)
    return t, left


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
    t2, lost = apply_app(t, fixes, {x["lesson"]["id"]: x["lesson"] for x in d["lessons"]})
    if t2 != t:
        APP.write_text(t2, encoding="utf-8")
    for name, rows in (("inside_lessons.json", left), ("app.js", lost)):
        for f in rows:
            print(f"inside_fixes: {name}: {f['lesson']} {f['at']}: түпнұсқа мәтін өзгерген, түзетуді қолмен қара")
    print(f"inside_fixes: {len(fixes)} түзету, қолданылмағаны: дерек {len(left)}, бума {len(lost)}")
    return left + lost


if __name__ == "__main__":
    if sys.argv[1:2] == ["--collect"]:
        collect(sys.argv[2])
    elif sys.argv[1:]:
        sys.exit(__doc__)
    apply()
