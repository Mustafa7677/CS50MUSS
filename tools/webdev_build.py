#!/usr/bin/env python3
# © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама (LICENSE-PROPRIETARY.md, COPYRIGHT.md).
"""«Веб-әзірлеу» курсының генераторы: tools/webdev/lessons/*.md -> сабақ беттері мен деректері, курс пен кезең беттері.

  python3 tools/webdev_build.py               бәрін жинайды (tools/build.py да осыны шақырады)
  python3 tools/webdev_build.py --only 5 6    тек осы сабақтардың беті мен дерегі: басқа сабақтың қатесі кедергі болмайды
  python3 tools/webdev_build.py --lint 5      тек тексереді, ештеңе жазбайды
  python3 tools/webdev_build.py --check       қате жоқ па және дискідегі файлдар жаңа ма

Сабақтың пішімі мен ережелері - docs/WEBDEV.md. Талдаушы - tools/webdev/source.py, дерекқорлар - tools/webdev/db.py, жоспар - tools/webdev/plan.py.
Бет дискіге дайын күйінде жазылады (бас, мәзір, footer: build.page_text), сондықтан --check файлды сол күйінде салыстырады.
"""
import argparse
import json
import os
import re
import sqlite3
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path[:0] = [str(ROOT / "tools"), str(ROOT / "tools" / "academy")]
import build as B  # noqa: E402
import winglite as WL  # noqa: E402  формат жолағы мен «Ойын мен карточка»
from webdev import db as DB  # noqa: E402
from webdev import pages as PG  # noqa: E402  курс пен кезең беттері
from webdev import plan as P  # noqa: E402
from webdev import source as S  # noqa: E402

E, EA = S.E, S.EA
NOTE = "/* © 2026 AO17 командасы. All Rights Reserved. tools/webdev_build.py жасаған файл: қолмен түзетпеңіз. */\n"
jd = lambda x: json.dumps(x, ensure_ascii=False, separators=(",", ":"))  # noqa: E731


# ---------------------------------------------------------------- сабақ беті
def pre(f, code):
    ext = f.rsplit(".", 1)[-1]
    run = " data-norun" if ext == "sql" else ""   # main.js SQL кодына өз батырмасын қоспайды: мұнда қозғалтқыш бар
    return f'<pre data-file="{EA(f)}" data-lang="{ext}"{run}><code class="language-{S.LANG[ext]}">{E(code)}</code></pre>'


def attrs(n, x):
    """Мысал, болжау және тапсырма белгілерінің ортақ атрибуттары (қозғалтқыш оқиды)."""
    a = [("data-wd", f"w{n}-{x['id']}"), ("data-kind", x["kind"]), ("data-view", x["view"]), ("data-h", x.get("height")), ("data-w", x.get("w")), ("data-db", x.get("db"))]
    return "".join(f' {k}="{EA(v)}"' for k, v in a if v)


def src(x):
    return '<div class="wd-src">' + "".join(pre(f, c) for f, c, _ in x["files"]) + "</div>"


def live(n, x):
    err = ' data-error="expected"' if x["error"] else ""
    return f'<figure class="wd-live"{attrs(n, x)}{err}>\n{src(x)}\n<figcaption>{x["note"]}</figcaption>\n</figure>'


def predict(n, x):
    name = f"w{n}-{x['id']}"
    rows = "".join(f'<label><input type="radio" name="{name}" value="{i}"> <span>{h}</span></label>' for i, (_o, h) in enumerate(x["opts"]))
    return (f'<div class="wd-predict"{attrs(n, x)}>\n<p class="wd-q">{x["q"]}</p>\n{src(x)}\n<fieldset data-a="{x["right"]}"><legend>Алдымен болжа</legend>{rows}</fieldset>\n'
            f'<div class="wd-why" hidden>{x["why"]}</div>\n</div>')


KEY = lambda c: '<span class="wd-pk">бастапқы кілт</span>' if c["pk"] and not c["fk"] else (f'<span class="wd-fk">{"бастапқы әрі " if c["pk"] else ""}сыртқы кілт: {E(c["fk"])}</span>' if c["fk"] else "")  # noqa: E731


def schema(name):
    """Дерекқордың кестелері: бағандары, кілттері, не сақтайтыны. Сипаттамасы tools/webdev/db/<аты>.sql ішінен алынады."""
    d = DB.load()[name]
    out = []
    for t in d["tables"]:
        rows = "".join(f'<tr><th scope="row"><code>{c["n"]}</code></th><td><code>{c["t"]}</code>{KEY(c)}</td><td>{E(c["note"])}</td></tr>' for c in t["cols"])
        out.append(f'<table class="wd-tab"><caption><code>{t["name"]}</code> - {E(t["note"])}, {t["rows"]} жол</caption><thead><tr><th scope="col">Баған</th><th scope="col">Типі</th><th scope="col">Не сақтайды</th></tr></thead><tbody>{rows}</tbody></table>')
    return f'<div class="wd-schema" data-db="{name}">\n<p><strong>«{E(d["name"])}» дерекқоры.</strong> {E(d["about"])}</p>\n' + "\n".join(out) + "\n</div>"


def task(n, t):
    cls, label = S.LEVEL[str(t["level"])]
    fix = '<span class="wd-fix">Қатесін тап</span>' if t["type"] == "fix" else ""
    return (f'<section class="task wd-task" id="t-{t["id"]}"{attrs(n, t)} data-level="{t["level"]}" data-type="{t["type"]}">\n'
            f'<div class="task-head"><span class="badge {cls}">{label}</span>{fix}<h3>{t["title"]}</h3></div>\n{t["text"]}\n<div class="wd-lab"></div>\n</section>')


def question(i, q):
    opts = "\n".join(f'<label><input type="radio" value="{"abcd"[k]}"> {h}</label>' for k, h in enumerate(q["oh"]))
    code = q["code"] + "\n" if q["code"] else ""
    return f'<div class="question" data-answer="{"abcd"[q["right"]]}">\n<p class="q-text">{i}. {q["qh"]}</p>\n{code}{opts}\n<p class="explain">{q["eh"]}</p>\n</div>'


def games(L):
    """«Ойын мен карточка» дерегі (пішіні tools/academy/winglite.py lesson() беретіндей). Мәтінде тег атаулары бар: оларды ойын өзі экрандайды."""
    raw = lambda t: re.sub(r"\*\*|`", "", re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", t)).strip()  # noqa: E731
    up = lambda t: t[:1].upper() + t[1:]  # noqa: E731
    terms = [[kz, en, raw(d), "", WL.key(kz)] for kz, en, _h, d in L.terms]
    k = len(terms)
    facts = []
    for i, (kz, _en, d, _x, _k) in enumerate(terms):
        other = terms[(i + k // 2) % k]
        facts += [[f"{up(kz)}: {d}", 1, f"Бұл - «{kz}» ұғымының анықтамасы."], [f"{up(kz)}: {other[2]}", 0, f"Бұл - «{other[0]}» ұғымының анықтамасы. {up(kz)}: {d}"]]
    quiz = [[raw(q["q"]), [raw(o) for o, _ in q["o"]], q["right"], [raw(q["e"])] * 4] for q in L.quiz if not q["code"]]
    cards = [[WL.key(kz), up(kz), en, d, ""] for kz, en, d, _x, _k in terms] + [[WL.key(q), q, "", o[a], w[a]] for q, o, a, w in quiz]
    return {"id": f"webdev-week-{L.n}", "aid": "prog", "kk": L.meta["title"], "terms": terms, "facts": facts[:12], "order": None, "sort": None, "quiz": quiz, "cards": cards[:WL.CARDS_MAX]}


def lite_rel(n):
    return f"assets/data/webdev-lite-{n}.js"


def lesson_page(L, have):
    n, rel = L.n, f"webdev/lectures/week-{L.n}.html"
    st, lab = P.stage(n), P.label(n)
    body = []
    for kind, x in L.body:
        body.append(x if kind == "html" else {"live": live, "predict": predict}[kind](n, x) if kind != "schema" else schema(x))
    D = games(L)
    sty = WL.style_of("prog")
    code_at = next((i for i, (k, _x) in enumerate(L.body) if k == "live"), 0)
    under = [m.group(1) for k, x in L.body[:code_at] if k == "html" for m in re.finditer(r'<h2 id="([\w-]+)"', x)]
    fm = [("r", "Мәтін", "#" + L.sections[0][0], ""), ("code", "Код", "#" + (under or [L.sections[0][0]])[-1], f"{len(L.live)} мысал"),
          ("e", "Тапсырма", "#exercises", f"{len(L.tasks)} дана"), ("q", "Тест", "#quiz", f"{len(L.quiz)} сұрақ")]
    strip = WL.strip(D, fm, "prog", D["id"], sty, f"lec|webdev:week-{n}")
    goals = "".join(f"<li>{g}</li>" for g in L.goals)
    terms = "".join(f'<div><dt><strong>{E(kz)}</strong> (<span class="term-en">{E(en)}</span>)</dt><dd>{h}</dd></div>' for kz, en, h, _d in L.terms)
    self_ = "".join(f'<li><input type="checkbox"> <span>{g}</span></li>' for g in L.goals)
    back = [k for k in have if k < n][-1:]
    fwd = [k for k in have if k > n][:1]
    prev = f'<a href="week-{back[0]}.html"><small>Алдыңғы</small>← {P.label(back[0])}: {E(P.LESSONS[back[0]][2])}</a>' if back else '<a href="../index.html"><small>Курс</small>← Веб-әзірлеу</a>'
    nxt = (f'<a class="next" href="week-{fwd[0]}.html"><small>Келесі</small>{P.label(fwd[0])}: {E(P.LESSONS[fwd[0]][2])} →</a>' if fwd
           else f'<a class="next" href="../{st["id"] + ".html" if st["id"] in P.PAGES else "index.html"}"><small>Кезең</small>{E(st["name"])}: барлық сабақ →</a>')
    lead_task = "Әр тапсырманы осы беттің өзінде жазасың: «Іске қосу» нәтижесін көрсетеді, «Тексеру» әр талапты жеке тексереді. Тұрып қалсаң, кеңестерді бірінен соң бірін аш."
    main = f"""  <div class="layout">
    <aside class="toc">
      <h4>Мазмұны</h4>
      <ol></ol>
    </aside>

    <article class="content wd" id="main" role="main">
      <div class="lecture-head">
        <div class="num">{lab}</div>
        <h1>{E(L.meta["title"])}</h1>
        <p>{L.meta["lead_html"]}</p>
        <p class="lecture-meta mx-meta" aria-label="Сабақтың шамамен ұзақтығы"><span>≈ {L.meta["time"]} минут</span></p>
      </div>
      {WL.S1[0]}{strip}{WL.S1[1]}
      <div class="wd-goals"><p>Сабақ соңында қолыңнан келеді</p><ul>{goals}</ul></div>

{chr(10).join(body)}

<h2 id="exercises">Тапсырмалар</h2>
<p>{lead_task}</p>
{chr(10).join(task(n, t) for t in L.tasks)}

<h2 id="summary">Қысқа конспект</h2>
<ul>{"".join(f"<li>{r}</li>" for r in L.recap)}</ul>
<h3 id="terms">Сабақтың терминдері</h3>
<dl class="wd-terms">{terms}</dl>
<h3 id="self">Өзіңді тексер</h3>
<ul class="checklist" data-id="wd{n}-self">{self_}</ul>
<p class="progress"></p>

<h2 id="quiz">Тест</h2>
<div class="quiz">
{chr(10).join(question(i, q) for i, q in enumerate(L.quiz, 1))}
<button class="btn quiz-check" type="button">Жауаптарды тексеру</button>
<p class="result" aria-live="polite"></p>
</div>

      {WL.S2[0]}{WL.section(D, lite_rel(n), sty)}{WL.S2[1]}

      <nav class="pager">
        {prev}
        {nxt}
      </nav>

      <p class="translator-note">{PG.OWN_NOTE.format(p="../../", what="Бұл сабақ")}</p>
    </article>
  </div>"""
    css, js = WL.tags(rel)
    ti = f"{st['name']}, {P.place(n)}-сабақ: {L.meta['title']}" if st["id"] in P.PAGES else f"Веб-әзірлеу: {L.meta['title']}"
    head = f"""{PG.ENGINE.format(p="../../")}
  {css}
  {js}"""
    return PG.page(rel, ti, f"Веб-әзірлеу курсы, {lab}. {P.LESSONS[n][3]}", main, head, active="index")


# ---------------------------------------------------------------- деректер
def lesson_data(L):
    """assets/data/webdev-N.js: тапсырманың бастапқы файлдары, үлгі шешімі, тексерулері. Жабық файл (tools/gate.py)."""
    lv = {x["id"]: {k: v for k, v in (("error", int(x["error"])), ("db", x.get("db"))) if v} for x in L.live}
    keep = ("kind", "level", "type", "view", "w", "height", "db", "db2", "order", "cols", "files", "tests", "types", "probe", "hints", "after")
    tk = {t["id"]: {"title": t["plain"], **{k: t[k] for k in keep if t.get(k)}} for t in L.tasks}
    return f'{NOTE}window.CS50KZ_WEBDEV = Object.assign(window.CS50KZ_WEBDEV || {{}}, {{"w{L.n}": {jd({"live": lv, "tasks": tk})}}});\n'


def lite_data(L):
    D = games(L)
    return f"{NOTE}window.AO17Lite = Object.assign(window.AO17Lite || {{}}, {{{jd(D['id'])}: {jd(D)}}});\n"


def db_data():
    return f"{NOTE}window.CS50KZ_WEBDEV_DB = {{\n" + ",\n".join(f"{jd(k)}: {jd(v['sql'])}" for k, v in DB.load().items()) + "\n};\n"


# ---------------------------------------------------------------- SQL тексерісі: үлгі шынымен жұмыс істейді, бастапқы код өтпейді
def sql_checks(L):
    dbs = DB.load()
    for x in L.live:
        if x["kind"] == "sql" and x.get("db") in dbs:
            code = "\n".join(c for f, c, _ in x["files"] if f.endswith(".sql"))
            try:
                DB.result(code, dbs[x["db"]]["sql"])
                if x["error"]:
                    L.err(x["line"], f"live {x['id']}", "@ error: expected тұр, бірақ сұрау қатесіз орындалды")
            except sqlite3.Error as e:
                if not x["error"]:
                    L.err(x["line"], f"live {x['id']}", f"SQL қатесі: {e}")
    for t in L.tasks:
        if t["kind"] != "sql" or t.get("db") not in dbs:
            continue
        w = f"task {t['id']}"
        if "db2" not in t and t["db"] + "2" in dbs:
            t["db2"] = t["db"] + "2"   # жауапты жаттап жазса да өтіп кетпесін: екінші нұсқада да тексеріледі
        q = [f for f in t["files"] if f["l"] == "sql"]
        start, ref = "\n".join(f["s"] for f in q), "\n".join(f.get("r", f["s"]) for f in q)
        same = lambda a, b: len(a) == len(b) and all((not t.get("cols") or x[0] == y[0]) and len(x[0]) == len(y[0]) and (x[1] == y[1] if t.get("order") else sorted(map(repr, x[1])) == sorted(map(repr, y[1]))) for x, y in zip(a, b))  # noqa: E731, B023
        got = []
        for k in ("db", "db2"):
            if t.get(k):
                try:
                    got.append(DB.result(ref, dbs[t[k]]["sql"], t.get("probe", "")))
                    if not got[-1]:
                        L.err(t["line"], w, "үлгі шешім нәтиже қайтармайды: SELECT болмаса, «=== probe» керек")
                except sqlite3.Error as e:
                    L.err(t["line"], w, f"үлгі шешім «{t[k]}» дерекқорында қате берді: {e}")
                    return
        if len(got) == 2 and got[0] and same(got[0], got[1]):
            L.warn(t["line"], w, "екі дерекқорда да жауап бірдей: жаттап жазған жауап та өтіп кетеді")
        if got and any(not x[1] for x in got[0]) and not t.get("probe"):
            L.warn(t["line"], w, "үлгі шешімнің нәтижесінде бір де жол жоқ")
        try:
            if got and same(DB.result(start, dbs[t["db"]]["sql"], t.get("probe", "")), got[0]):
                L.err(t["line"], w, "бастапқы код тексеруден бірден өтеді")
        except sqlite3.Error:
            pass
        if re.search(r"\border\s+by\b", ref, re.I) and not t.get("order") and not t.get("probe"):
            L.warn(t["line"], w, "үлгіде ORDER BY бар, ал «@ order: yes» жоқ: рет тексерілмейді")


def across(lessons):
    """Сабақтар арасындағы бірізділік: бір ағылшынша термин - бүкіл курста бір қазақша атау."""
    seen, out = {}, []
    for L in lessons:
        for kz, en, _h, _d in L.terms:
            a = seen.setdefault(en.lower(), (kz, L))
            if a[0].lower() != kz.lower():
                out.append(f"{L.rel}:1 [terms] «{en}» мұнда «{kz}», ал {Path(a[1].rel).name} ішінде «{a[0]}»: бір термин - бір атау")
    return out


# ---------------------------------------------------------------- жинау
def sources():
    return [n for n in range(P.TOTAL) if (S.SRC / P.source(n)).exists()]


def load(n):
    L = S.load(n, DB.load(), set(sources()))
    if not L.errs:
        sql_checks(L)
        L.errs.sort()
    return L


def lesson_files(L, have):
    return {f"webdev/lectures/week-{L.n}.html": lesson_page(L, have), f"assets/data/webdev-{L.n}.js": lesson_data(L), lite_rel(L.n): lite_data(L)}


MAIN = "assets/js/main.js"


def cert_tasks(lessons):
    """main.js ішіндегі CERT_TASKS.webdev: сертификат деңгейіне керек, әр сабақтағы тапсырма саны (жазылмағанында 0)."""
    n = {L.n: len(L.tasks) for L in lessons}
    s, k = re.subn(r"(webdev: \[)[\d, ]*(\], /\* webdev-tasks)", lambda m: m.group(1) + ", ".join(str(n.get(i, 0)) for i in range(P.TOTAL)) + m.group(2), (ROOT / MAIN).read_text(encoding="utf-8"))
    if k != 1:
        sys.exit(f"{MAIN}: CERT_TASKS ішінен «webdev: [...], /* webdev-tasks» жолы табылмады")
    return s


def write(rel, text):
    """Бүтін жазады: 58 автор қатар жинағанда бет жартылай оқылмайды."""
    fp = ROOT / rel
    if fp.exists() and fp.read_text(encoding="utf-8") == text:
        return False
    fp.parent.mkdir(parents=True, exist_ok=True)
    tmp = fp.with_name(f".{fp.name}.{os.getpid()}.tmp")
    tmp.write_text(text, encoding="utf-8")
    os.replace(tmp, fp)
    return True


def stale(have):
    """Мәтіні жоқ сабақтың ескі файлдары."""
    keep = {f"webdev/lectures/week-{n}.html" for n in have} | {f"assets/data/webdev-{n}.js" for n in have} | {lite_rel(n) for n in have}
    old = [*(ROOT / "webdev/lectures").glob("week-*.html"), *(f for f in (ROOT / "assets/data").glob("webdev-*.js") if re.fullmatch(r"webdev-(?:lite-)?\d+", f.stem))]
    return [f for f in sorted(old) if f.relative_to(ROOT).as_posix() not in keep]


def report(lessons, more=()):
    bad = [m for L in lessons for _n, m in L.errs] + list(more)
    for L in lessons:
        for _n, m in L.warns:
            print(m, file=sys.stderr)
    for m in bad:
        print(m, file=sys.stderr)
    return len(bad)


def build(check=False):
    """Бүкіл курс. Қатесі болса, ештеңе жазылмайды."""
    have = sources()
    lessons = [load(n) for n in have]
    n = report(lessons, across([L for L in lessons if not L.errs]))
    if n:
        sys.exit(f"webdev_build: {n} қате")
    # Алдымен сабақтар: курс бетіндегі маршрут бірінші сабақтың дискідегі бетін оқиды (build.route_block)
    files, done, old = {}, 0, [f.relative_to(ROOT).as_posix() for f in stale(have)]
    for make in (lambda: {r: t for L in lessons for r, t in lesson_files(L, have).items()} | {"assets/data/webdev-db.js": db_data()},
                 lambda: PG.pages(lessons, DB.load()) | {MAIN: cert_tasks(lessons)}):
        part = make()
        files |= part
        for r, t in part.items():
            if not check:
                done += write(r, t)
            elif not (ROOT / r).exists() or (ROOT / r).read_text(encoding="utf-8") != t:
                old.append(r)
    if check:
        if old:
            sys.exit("Ескірген файлдар (python3 tools/webdev_build.py іске қос): " + ", ".join(old[:12]) + (f" және тағы {len(old) - 12}" if len(old) > 12 else ""))
        print(f"webdev_build --check: {len(lessons)} сабақ, {len(files)} файл жаңа, қате жоқ")
        return
    for f in stale(have):
        f.unlink()
    print(f"Веб-әзірлеу: {len(lessons)} сабақ, {sum(len(L.tasks) for L in lessons)} тапсырма, {len(files)} файл ({done} өзгерді)")


def some(ids, write_=True):
    """Тек аталған сабақтар: қатесі барының беті жазылмайды, қалғандары дайын болады."""
    have = sources()
    miss = [n for n in ids if n not in have]
    for n in miss:
        print(f"tools/webdev/lessons/{P.source(n) if 0 <= n < P.TOTAL else n}: файл жоқ", file=sys.stderr)
    lessons = [load(n) for n in ids if n in have]
    bad = report(lessons) + len(miss)
    if write_:
        write("assets/data/webdev-db.js", db_data())
        for L in lessons:
            if not L.errs:
                for r, t in lesson_files(L, have).items():
                    write(r, t)
    for L in lessons:
        lv = [t["level"] for t in L.tasks]
        print(f"w{L.n} {P.label(L.n)} «{P.LESSONS[L.n][2]}»: " + (f"{len(L.errs)} қате" if L.errs else f"{len(L.sections)} бөлім, {len(L.live)} мысал, {len(L.predict)} болжау, {len(L.tasks)} тапсырма ({'/'.join(str(lv.count(k)) for k in (1, 2, 3))}), "
              f"{len(L.quiz)} сұрақ, {len(L.warns)} ескерту" + (f" -> webdev/lectures/week-{L.n}.html" if write_ else "")))
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description="Веб-әзірлеу курсының генераторы (docs/WEBDEV.md)")
    ap.add_argument("--only", nargs="+", type=int, metavar="N", help="тек осы сабақтарды жинау")
    ap.add_argument("--lint", nargs="+", type=int, metavar="N", help="тек тексеру, файл жазылмайды")
    ap.add_argument("--check", action="store_true", help="дискідегі файлдар жаңа ма")
    a = ap.parse_args()
    if a.only or a.lint:
        some(a.only or a.lint, bool(a.only))
    else:
        build(a.check)
