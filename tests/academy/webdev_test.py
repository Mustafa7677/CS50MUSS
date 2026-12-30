# © 2026 AO17 командасы. All Rights Reserved.
# «Веб-әзірлеу» курсы: талдаушының ережелері, жоспар мен тіркеу, жасалған файлдар, жабық дерек. python3 tests/academy/webdev_test.py
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path[:0] = [str(ROOT / "tools"), str(ROOT / "tools" / "academy")]
import gate as G  # noqa: E402
import webdev_build as W  # noqa: E402
from webdev import db as DB  # noqa: E402
from webdev import plan as P  # noqa: E402
from webdev import source as S  # noqa: E402
from webdev import terms as T  # noqa: E402

ok = fail = 0
DBS = DB.load()


def check(cond, msg):
    global ok, fail
    if cond:
        ok += 1
    else:
        fail += 1
        print("FAIL:", msg)


# ---------------------------------------------------------------- дұрыс сабақ: барлық блогы бар, ережеге сай ең шағын мәтін
def live(i):
    return f""":::live ex{i}
@ note: Санды {i} қыл.
=== index.html
<p>Мысал {i}</p>
:::
"""


def task(i, level, kind="write"):
    start = f"<p>Қате {i}<p>" if kind == "fix" else f"<p>Бос {i}</p>"
    return f""":::task job{i}
@ level: {level}
@ type: {kind}
@ title: Жұмыс {i}
=== text
Бетте «Дайын {i}» деген бір абзац тұрсын.
=== start index.html
{start}
=== ref index.html
<p>Дайын {i}</p>
=== tests
- Бір ғана абзац бар :: $$("p").length === 1
- Мәтіні «Дайын {i}» :: text($("p")) === "Дайын {i}"
=== hints
- Мысалға қара.
- Абзацты толық жаз.
- Мәтінін ауыстыр.
=== after
Абзац жабылды.
:::
"""


def quiz(key="abcdabcd"):
    out = []
    for i, k in enumerate(key, 1):
        out.append(f"{i}. Сұрақ {i}?\n" + "".join(f"{c}) Нұсқа {c}{i}{' !' if c == k else ''}\n" for c in "abcd") + f"> Себебі {i}.\n")
    return ":::quiz\n" + "\n".join(out) + ":::\n"


PREDICT = """:::predict guess{i}
@ q: Нешеу шығады?
=== script.js
console.log({i} + 1);
=== options
* 7
*! {n}
* 9
=== why
Екі сан қосылды.
:::
"""
HEAD = f"""---
stage: html
title: {P.LESSONS[1][2]}
lead: Қысқа кіріспе.
time: 40
goals:
- Абзац жазу
- Тізім жасау
- Сілтеме қою
terms:
- абзац | paragraph | Бөлек тұрған ой.
- тізім | list | Қатар тұрған тармақтар.
- сілтеме | link | Басқа бетке апаратын мәтін.
- файл жолы | file path | Файлдың тұрған жері.
recap:
- Бірінші ой.
- Екінші ой.
- Үшінші ой.
- Төртінші ой.
---
"""
BASE = (HEAD + "## Бірінші бөлім {#one}\n\nМәтін мен `<p>` тегі. **Абзац** (paragraph) керек.\n\n" + live(1) + "\n## Екінші бөлім {#two}\n\n- бір\n- екі\n\n" + live(2) + "\n"
        + PREDICT.format(i=1, n=2) + "\n## Үшінші бөлім {#three}\n\nМәтін.\n\n" + live(3) + "\n:::warn\nҚате осылай болады.\n:::\n\n" + PREDICT.format(i=2, n=3)
        + "\n## Төртінші бөлім {#four}\n\n| А | Б |\n|---|---|\n| 1 | 2 |\n\n" + live(4) + "\n"
        + "\n".join(task(i, lv, k) for i, lv, k in ((1, 1, "write"), (2, 1, "fix"), (3, 2, "write"), (4, 2, "write"), (5, 3, "write"), (6, 3, "write"))) + "\n" + quiz())


def parse(text, n=1):
    return S.Lesson(n, text, DBS, {0, 1})


L = parse(BASE)
check(not L.errs, f"үлгі сабақ қатесіз: {[m for _l, m in L.errs][:4]}")
check([len(L.live), len(L.predict), len(L.tasks), len(L.quiz), len(L.sections)] == [4, 2, 6, 8, 4], "үлгі сабақтың құрамы")
check(L.tasks[1]["type"] == "fix" and L.tasks[0]["files"][0]["r"] == "<p>Дайын 1</p>" and L.quiz[2]["right"] == 2, "үлгі сабақтың дерегі")

# ---------------------------------------------------------------- әр ереже: (не ауысты, неге ауысты, хабардың бөлігі)
BAD = [
    ("stage: html", "stage: css", "жоспарда «html»"), (f"title: {P.LESSONS[1][2]}", "title: Басқа атау", "жоспарда"), ("time: 40", "time: көп", "time - минут саны"),
    ("lead: Қысқа кіріспе.\n", "", "«lead:» жоқ"), ("time: 40\n", "time: 40\nauthor: Айша\n", "белгісіз кілт «author»"), ("- Сілтеме қою\n", "", "«goals»: 2 тармақ"),
    ("- Сілтеме қою", "- Сілтеме қою.", "нүктесіз"), ("абзац | paragraph | Бөлек тұрған ой.", "абзац | paragraph", "пішімі"), ("Бөлек тұрған ой.", "Бұл - абзац.", "өз түсіндірмесінде қайталанған"),
    ("абзац | paragraph", "азат жол | paragraph", "бұл курста «абзац»"), ("**Абзац** (paragraph)", "**Параграф** (paragraph)", "бұл курста «абзац»"), ("абзац | paragraph", "абзац | абзац", "ағылшынша болуы керек"),
    ("## Екінші бөлім {#two}", "## Екінші бөлім", "«## Атауы {#id}»"), ("{#two}", "{#one}", "қайталанған"), ("{#two}", "{#quiz}", "беттің өзіне керек"), ("{#two}", "{#t-job1}", "беттің өзіне керек"),
    ("---\n## Бірінші", "---\nМәтін.\n\n## Бірінші", "бірінші «## Тақырып"), (":::warn\nҚате осылай болады.\n:::\n", "", "кемінде бір «Жиі қате»"), (":::warn\n", ":::tip\n", "белгісіз блок «:::tip»"),
    ("@ note: Санды 1 қыл.\n", "", "@ note керек"), ("@ note: Санды 1 қыл.", "@ nota: Санды 1 қыл.", "белгісіз жол"), ("@ note: Санды 1 қыл.", "@ note: Санды 1 қыл.\n@ kind: php", "@ kind"),
    ("@ note: Санды 1 қыл.", "@ note: Санды 1 қыл.\n@ height: 9000", "80-700"), ("=== index.html\n<p>Мысал 1</p>", "=== index\n<p>Мысал 1</p>", "файл аты дұрыс емес"), ("<p>Мысал 1</p>\n:::", "<p>Мысал 1</p>", "жабылмаған"),
    ("<p>Мысал 1</p>", "<p>Мысал 1", "<p> жабылмаған"), ("<p>Мысал 1</p>", '<img src="a.svg">', "alt жоқ"), ("<p>Мысал 1</p>", '<img src="https://a.kz/a.png" alt="а">', "сыртқы файл"),
    ("<p>Мысал 1</p>", "<p>Мысал 1</p>\t", "табуляция"), ("<p>Мысал 1</p>", "<p>Мысал 1</p> ", "артық бос орын"), ("<p>Мысал 1</p>", "<p>" + "а" * 120 + "</p>", "100-ден аспасын"), ("ex1", "Ex1", "кіші латын"),
    ("* 7\n*! 2", "*! 7\n*! 2", "дұрыс жауап («*!») біреу"), ("*! 2\n", "* 2\n", "дұрыс жауап («*!») біреу"), ("* 7\n*! 2\n* 9", "*! 2", "3-5 керек"), ("=== why\nЕкі сан қосылды.\n:::\n\n## Үшінші", ":::\n\n## Үшінші", "«=== why»"),
    ("@ title: Жұмыс 1\n", "", "@ title керек"), ("@ level: 1\n@ type: write\n@ title: Жұмыс 1", "@ level: 5\n@ type: write\n@ title: Жұмыс 1", "@ level"), ("=== ref index.html\n<p>Дайын 1</p>\n", "", "үлгі шешімсіз"),
    ("<p>Дайын 1</p>\n", "<p>Бос 1</p>\n", "бастапқымен бірдей"), ("=== ref index.html\n<p>Дайын 1</p>", "=== ref a.html\n<p>Дайын 1</p>", "оқушыда да болмайды"), ("- Мысалға қара.\n", "", "дәл 3 керек"),
    ('text($("p")) === "Дайын 1"', 'mazmun($("p")) === "Дайын 1"', "белгісіз көмекші mazmun()"), ('text($("p")) === "Дайын 1"', 'text($(".card")) === "Дайын 1"', ".card шартта да, бастапқы кодта да аталмаған"),
    ('text($("p")) === "Дайын 1"', 'text($("[data-id]")) === "Дайын 1"', "[data-id] шартта да"), ("- Мәтіні «Дайын 1» :: ", "- Бір ғана абзац бар :: ", "екі рет тұр"), ("- Мәтіні «Дайын 1» :: ", "- Мәтіні «Дайын 1» ", "«- атауы :: өрнек»"),
    ("<p>Қате 2<p>", "", "бастапқы код бос болмайды"), (":::task job2", ":::task job1", "қайталанған"), ("@ type: fix", "@ type: write", "Қатесін тап"), ("@ level: 1\n@ type: fix", "@ level: 3\n@ type: fix", "оңайдан қиынға"),
    ("d) Нұсқа d1\n", "", "3 нұсқа тұр"), ("b) Нұсқа b1\n", "b) Нұсқа b1 !\n", "біреу болуы керек"), ("> Себебі 1.\n", "", "түсіндірме"), ("c) Нұсқа c1", "c) Нұсқа b1", "екі нұсқа бірдей"),
    ("2. Сұрақ 2?", "3. Сұрақ 2?", "сұрақ нөмірі"), ("Мәтін мен `<p>` тегі.", "Мәтін — ой.", "ұзын сызықша"), ("Мәтін мен `<p>` тегі.", 'Мәтін "ой".', "тырнақша"), ("Мәтін мен `<p>` тегі.", "Бағасы 2.5 теңге.", "2,5"),
    ("Мәтін мен `<p>` тегі.", "Мәтін мен <p> тегі.", "код ішінде тұруы керек"), ("Мәтін мен `<p>` тегі.", "Жартысы 50 % болды.", "3%"), ("Мәтін мен `<p>` тегі.", "Мәтін ✅ дайын.", "эмодзи"), ("Мәтін мен `<p>` тегі.", "Сіз кнопканы басыңыз.", "батырма"),
    ("Мәтін мен `<p>` тегі.", "Сіз бәрін көресіз.", "«сен» деп жаз"), ("Мәтін мен `<p>` тегі.", "Мәтiн (латын і) тұр.", "латын мен кирилл"), ("Мәтін мен `<p>` тегі.", "Бұл HTML-да бар.", "жалғау"),
    ("Мәтін мен `<p>` тегі.", "Бұл CSS-ді үйретеді.", "қатаң"), ("Мәтін мен `<p>` тегі.", "Нұрай жазды.", "аты қолданылмайды"), ("Мәтін мен `<p>` тегі.", "[Мұнда](week-99.html) бар.", "ондай сабақ жоқ"),
    ("Мәтін мен `<p>` тегі.", "[Мұнда](#none) бар.", "ондай id жоқ"), ("Мәтін мен `<p>` тегі.", "[Мұнда](../../joq.html) бар.", "бар бетке апармайды"), ("Мәтін мен `<p>` тегі.", "Мәтін `<p> тегі.", "жабылмаған"),
    ("Мәтін мен `<p>` тегі.", "```\nкод\n```", "тіл жазылады"), ("Мәтін мен `<p>` тегі.", ":::schema joq\n:::", "дерекқоры жоқ"),
]
for a, b, want in BAD:
    check(BASE.count(a) >= 1, f"сынақтың өзі ескірген: {a[:50]!r}")
    E = parse(BASE.replace(a, b, 1)).errs
    check(any(want in m for _l, m in E), f"{b[:60]!r}: «{want}» күтілді, шыққаны {[m for _l, m in E][:3]}")
    check(all(re.match(r"tools/webdev/lessons/01-text\.md:\d+ \[[^\]]+\] \S", m) for _l, m in E), "хабардың пішімі: файл:жол [блок] ереже")

at = parse(BASE.replace("<p>Мысал 3</p>", "<p>Мысал 3", 1)).errs
check(at and at[0][0] == BASE[:BASE.index("<p>Мысал 3</p>")].count("\n") + 1, "қатенің жолы дәл көрсетіледі")
check(len(parse(BASE.replace("time: 40", "time: көп").replace("* 7\n*! 2", "* 7\n* 2", 1).replace("— ", "").replace("Мәтін.", "Мәтін \"ой\".", 1)).errs) >= 3, "қателердің бәрі бірден шығады")
for key, want in (("aaaabcdb", "әрпінде"), ("abcabcab", "3 әріпте ғана"), ("abbbcdad", "қатар тұрған үш")):
    check(any(want in m for _l, m in parse(BASE.replace(quiz(), quiz(key))).errs), f"тест жауаптары {key}: «{want}»")
check(any("ең ұзын нұсқа" in m for _l, m in parse(re.sub(r"(Нұсқа \w\d) !", r"\1 және толық, ұзақ түсіндірмесі бар !", BASE)).errs), "дұрыс жауап ұдайы ең ұзын")
check(not parse(BASE.replace("@ note: Санды 1 қыл.\n", "@ note: Санды 1 қыл.\n@ broken: yes\n").replace("<p>Мысал 1</p>", "<p>Мысал 1")).errs, "@ broken: yes жабылмаған тегке рұқсат береді")
check(any("|| \"хабар\"" in m for _l, m in parse(BASE.replace('text($("p")) === "Дайын 1"', '$("p").matches("p")', 1)).warns), "хабарсыз тексеру ескертіледі")
check(any("week-5.html әлі жазылмаған" in m for _l, m in parse(BASE.replace("Мәтін мен `<p>` тегі.", "Кейін [семантикада](week-5.html) көресің.")).warns), "жазылмаған сабаққа сілтеме - ескерту")

# ---------------------------------------------------------------- SQL: үлгі шынымен орындалады
SQL = HEAD.replace("stage: html", "stage: sql").replace(P.LESSONS[1][2], P.LESSONS[50][2]).replace("абзац | paragraph | Бөлек тұрған ой.", "сұрау | query | Дерекқорға қойылған сұрақ.")
SQL += "## Кесте {#one}\n\n:::live q1\n@ db: kitaphana\n@ note: Санын өзгерт.\n=== query.sql\nSELECT name FROM readers LIMIT 3;\n:::\n\n"
SQL += """:::task q2
@ level: 1
@ title: Оқырмандар
@ db: kitaphana
=== text
8-сынып оқырмандарының аттарын шығар.
=== start query.sql
SELECT name FROM readers;
=== ref query.sql
SELECT name FROM readers WHERE grade = 8;
=== hints
- Шарт керек.
- `WHERE` қос.
- `grade = 8` деп жаз.
=== after
Шарт жолдарды сүзеді.
:::
"""


def sql(text):
    x = parse(text, 50)
    W.sql_checks(x)
    return [m for _l, m in x.errs if "[құрам]" not in m], x


e, x = sql(SQL)
check(not e and x.tasks[0].get("db2") == "kitaphana2", f"SQL тапсырмасы: екінші дерекқор өзі қосылады {e[:2]}")
check(any("үлгі шешім" in m and "қате берді" in m for m in sql(SQL.replace("WHERE grade = 8", "WHERE grad = 8"))[0]), "үлгідегі SQL қатесі ұсталады")
check(any("бірден өтеді" in m for m in sql(SQL.replace("SELECT name FROM readers;", "SELECT readers.name FROM readers WHERE grade = 8;"))[0]), "бастапқы сұрау дайын жауап болмауы керек")
check(any("SQL қатесі" in m for m in sql(SQL.replace("FROM readers LIMIT 3", "FROM reader LIMIT 3"))[0]), "мысалдағы SQL қатесі ұсталады")
check(any("probe" in m for m in sql(SQL.replace("SELECT name FROM readers WHERE grade = 8;", "DELETE FROM loans;"))[0]), "дерек өзгертетін тапсырмада probe керек")

# ---------------------------------------------------------------- нұсқаулықтағы мысалдар ережеге сай (docs/WEBDEV.md)
DOC = (ROOT / "docs/WEBDEV.md").read_text(encoding="utf-8")
SAMPLES = [m.group(2) for m in re.finditer(r"^(```+)text\n(:::.*?)\n\1$", DOC, re.S | re.M)]
check(len(SAMPLES) >= 6, f"нұсқаулықта блок мысалдары бар ({len(SAMPLES)})")
for s in SAMPLES:
    x = parse(HEAD + "## Бөлім {#one}\n\n" + s + "\n", 1)
    e = [m for _l, m in x.errs if "[құрам]" not in m and "[quiz]" not in m]
    check(not e, f"docs/WEBDEV.md мысалы: {s[:30]!r} {e[:2]}")
m = re.search(r"^```text\n(---\n.*?\n---)\n```$", DOC, re.S | re.M)
x = S.Lesson(7, (m.group(1) if m else "") + "\n## Бөлім {#one}\n\nМәтін.\n", DBS, {7})
e = [t for _l, t in x.errs if "[құрам]" not in t]
check(m and not e, f"docs/WEBDEV.md файл басының мысалы {e[:3]}")
check(set(re.findall(r"`([\w$]+)\(", DOC.split("## 5.")[1].split("### SQL")[0])) - {"app", "db", "fetch"} <= S.HELPERS | {"sum", "map"}, "нұсқаулықтағы көмекшілер талдаушыға белгілі")

# ---------------------------------------------------------------- жоспар мен тіркеу бір-біріне сай
MAIN = (ROOT / "assets/js/main.js").read_text(encoding="utf-8")
check(P.TOTAL == len(P.LESSONS) == 59 and len({x[2] for x in P.LESSONS}) == len({P.source(n) for n in range(P.TOTAL)}) == 59, "жоспарда 59 сабақ, атауы қайталанбайды")
wd = re.findall(r'\["([^"]+)", (\d+)\]', re.search(r"const WD_STAGES = (\[\[.*?\]\]);", MAIN).group(1))
check([(s["name"], len(s["lessons"])) for s in P.STAGES if s["id"] in P.PAGES] == [(a, int(b)) for a, b in wd], "main.js ішіндегі WD_STAGES жоспардағыдай")
check(int(re.search(r'webdev: \{ code: "Веб-әзірлеу", total: (\d+)', MAIN).group(1)) == P.TOTAL, "main.js ішіндегі сабақ саны")
check([P.label(n) for n in (0, 6, 7, 16, 17, 31, 58)] == ["HTML · 1-сабақ", "HTML · 7-сабақ", "CSS · 1-сабақ", "CSS · 10-сабақ", "JavaScript · 1-сабақ", "TypeScript · 1-сабақ", P.label(58)], "сабақтың белгісі")
check(all(not T.clash(k, e) for e, k in T.BY_EN.items()), "терминдер кестесі өзіне қайшы емес")

# ---------------------------------------------------------------- дерекқорлар
for name, d in DBS.items():
    if name != DB.EMPTY:
        check(4 <= len(d["tables"]) <= 6 and all(6 <= t["rows"] <= 60 and all(c["note"] for c in t["cols"]) for t in d["tables"]), f"{name}: 4-6 кесте, 6-60 жол, әр бағанның түсіндірмесі бар")
        check(d["like"] == "" or [t["name"] for t in d["tables"]] == [t["name"] for t in DBS[d["like"]]["tables"]], f"{name}: екінші нұсқаның кестелері бірдей")

# ---------------------------------------------------------------- жасалған файлдар жаңа, жауаптар жабық
r = subprocess.run([sys.executable, str(ROOT / "tools/webdev_build.py"), "--check"], capture_output=True, text=True)
check(r.returncode == 0, f"webdev_build --check: {(r.stdout + r.stderr)[-600:]}")
HAVE = W.sources()
check(0 in HAVE, "бірінші сабақ бар")
for f in (*(f"webdev/lectures/week-{n}.html" for n in HAVE), "webdev/alan.html"):
    check((G.page_rule(f) or [""])[0] == "webdev", f"{f} жабық")
for f in ("webdev/index.html", *(f"webdev/{s}.html" for s in P.PAGES)):
    t = (ROOT / f).read_text(encoding="utf-8")
    check(G.page_rule(f) is None, f"{f} жария")
    check(not re.search(r"assets/data/webdev-|data/week-", t), f"{f} жабық дерекке сүйенбейді")
for f in sorted((ROOT / "assets/data").glob("webdev-*.js")):
    check(G.data_rule(f"assets/data/{f.name}") == "course:webdev", f"{f.name} жабық")
KEEP = re.compile(r"\s+")
secret = set()
for n in HAVE:
    for t in S.load(n, DBS, set(HAVE)).tasks:
        given = KEEP.sub(" ", t["text"] + " ".join(f["s"] for f in t["files"]))
        for f in t["files"]:
            secret |= {ln.strip() for ln in f.get("r", "").split("\n") if len(ln.strip()) >= 30 and KEEP.sub(" ", S.E(ln.strip())) not in given and KEEP.sub(" ", ln.strip()) not in given}
        secret |= {x["c"].split("\n")[0].strip() for x in t["tests"]} | {t["after"]}
common = {x for x in secret if re.fullmatch(r'<meta [^>]*>|\$\$?\("[^"]*"\)', x)}
seen = 0
for rel, p in G.site_files():
    if p.suffix not in (".html", ".js", ".json", ".xml", ".md") or rel.startswith(("assets/vendor/", "docs/")) or G.page_rule(rel) or G.data_rule(rel):
        continue
    t = p.read_text(encoding="utf-8")
    if "webdev" not in t:
        continue
    seen += 1
    leak = next((x for x in secret - common if x in t or S.E(x) in t), None)
    check(leak is None, f"{rel} ішінде тапсырманың жауабы не тексерісі тұр: {leak!r}")
check(seen > 20 and len(secret) > 20 * len(HAVE) / 2, f"жария файлдар шынымен қаралды ({seen} файл, {len(secret)} белгі)")

print(f"webdev_test: {ok} дұрыс, {fail} қате")
sys.exit(1 if fail else 0)
