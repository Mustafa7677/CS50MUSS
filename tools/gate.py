# © 2026 AO17 командасы. All Rights Reserved.
"""AO17 жабық платформа: жариялау нұсқасын (dist/) жасау және жабық мазмұнды Storage-қа жүктеу.

    python3 tools/gate.py build            # dist/ (жария) + dist-private/ (жабық) + dist-private/catalog.json
    python3 tools/gate.py upload           # dist-private/ -> Storage «ao-content», каталог -> ao_pages, ao_asset_refs
    python3 tools/gate.py check            # dist/ ішінде жабық мазмұн қалмағанын тексеру

upload үшін орта айнымалылары (ешқашан репозиторийге жазылмайды):
    SUPABASE_URL=https://<жоба>.supabase.co
    SUPABASE_SERVICE_ROLE_KEY=<service_role кілті>   (Supabase -> Project Settings -> API)

Не жабылады (docs/PLATFORM.md):
  * лекциялар: lectures/*.html, <курс>/lectures/*.html;
  * курстың ішкі беттері: <курс>/*.html (index.html-ден басқа);
  * жаттығу, ойын, емтихан, сөздік беттері (TOOLS);
  * мазмұн дерек файлдары: assets/data/*.js (PUBLIC_DATA, PUBLIC_PREFIX-тен басқа), <курс>/data/week-*.js (тапсырма эталондары;
    сервер тек assets/data/*.js жолын қабылдайды, сондықтан қоймада олар assets/data/<курс>-week-*.js атымен тұрады).
Басты бет, каталог, курс туралы беттер, кіру, кабинет - жария. Жария бет сүйенетін файл жабық болса, check() жинақты тоқтатады.
"""
import collections
import concurrent.futures
import html
import json
import os
import re
import shutil
import sys
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DIST = ROOT / "dist"
PRIV = ROOT / "dist-private"

COURSES = ["python", "sql", "ai", "web", "cpp", "java", "en", "math"]
# Жаттығу, ойын, емтихан т.б.: курс «tools» (мұғалім бір ауыстырғышпен не бет-бетімен ашады)
TOOLS = {"practice.html": "task", "exam.html": "test", "flashcards.html": "task", "games.html": "game",
         "detective.html": "game", "debug.html": "task", "playground.html": "task", "glossary.html": "page",
         "cheatsheet.html": "page", "viz.html": "page", "flask.html": "task"}
PROJECTS = {"projects.html": "task"}
ACADEMY_PUBLIC = {"academy/index.html", "academy/map.html", "academy/models.html", "academy/study.html",
                  "academy/passport.html",   # дағдылар паспорты: тек сабақ атаулары мен сілтемелері, нәтижені браузерден оқиды
                  "academy/course.html", "academy/comics.html",   # AO17 CS курсының беті және комикс хабы - каталог
                  "academy/certificate.html",   # сертификат: жабық мазмұны жоқ, нәтижені браузерден оқиды
                  "academy/plan.html",   # оқу кестесі: тек сабақ атаулары мен сілтемелері (курс бетінде де ашық)
                  "academy/teach/index.html",   # мұғалімге: сабақ үлгісі мен КТЖ (атаулар мен мақсаттар academy/index.html-де де ашық);
                                                # апта беттері (толық жоспар, шығу парағы мен жауап кілті) сабақтар сияқты жабық
                  "academy/methods.html",   # оқу тактикалары: түпнұсқа мәтін мен құралдар, сабақтардың тек атаулары
                  "academy/oyu.html",   # ою студиясы: түпнұсқа тапсырмалар мен галерея
                  "academy/bota.html",   # Бота әлемі: түпнұсқа деңгейлер (Python-мен Ботаны жүргізу)
                  "academy/xray.html",   # AO17 X-RAY: кодтың рентгені (түпнұсқа құрал мен мысалдар)
                  "academy/morph.html"}   # AO17 MORPH: математиканың пішінге айналуы (түпнұсқа сахналар)
ACADEMY_TESTS = {"academy/exam.html"}   # AO17 CS емтиханы: 1-бөлімнің сұрақтары жабық сабақтардан, сондықтан бет те жабық
# IELTS, Digital SAT және CS зертханалары - ашық жаттығу орталары (деректері браузерде): жария
ACADEMY_PUBLIC_DIRS = ("academy/tracks/", "academy/ielts/", "academy/sat/", "academy/labs/", "academy/3d/",   # 3D зертхана: ашық лекциялар мен симуляция
                       # технология академиялары (tools/academy/academies.py): каталог беті, ішіндегі жабық сабақтар өз ережесімен
                       "academy/ai/", "academy/software/", "academy/security/", "academy/data/", "academy/cloud/", "academy/gamedev/", "academy/engineering/",
                       "academy/career/",   # Мансап академиясы (tools/academy/career.py): мәтін, тест және құралдар - бәрі ашық
                       "academy/business/",   # Бизнес мектебі (tools/academy/business.py): дәл солай
                       "academy/global/",   # Әлемдік нарық академиясы (tools/academy/global_.py): дәл солай
                       "academy/design/",   # Дизайн академиясы (tools/academy/design.py): дәл солай
                       "academy/research/",   # Ғылыми зерттеу академиясы (tools/academy/research.py): дәл солай
                       "academy/finance/",   # Қаржылық сауаттылық академиясы (tools/academy/finance.py): дәл солай
                       "academy/ailit/",   # ЖИ сауаттылығы академиясы, 1-11 сынып (tools/academy/ailit.py): дәл солай
                       "academy/automation/",   # AI және бизнес автоматтандыру академиясы (tools/academy/automation.py): дәл солай
                       "academy/mobile/",   # Мобильді қосымша инженериясы академиясы (tools/academy/mobile.py): дәл солай
                       "academy/qa/",   # QA және тестілеуді автоматтандыру академиясы (tools/academy/qa.py): дәл солай
                       "academy/world/", "academy/agi/", "academy/robotics/", "academy/quantum/", "academy/future/",   # болашақ академиялары (tools/academy/world.py, agi.py, robotics.py, quantum.py, futuresys.py): мәтін, тест және құралдар - бәрі ашық
                       "academy/pro/",   # кәсіби IT бағдарламаларының картасы (tools/academy/programs.py): жоспар, ашық
                       "academy/session/",   # Сессия академиясы (tools/academy/session.py): рубежка мен сессияға дайындық, барлық бет ашық
                       "academy/trading/",   # Трейдинг академиясы (tools/academy/trading.py): сабақтар мен Нарық ойыны, барлық бет ашық
                       "academy/stocks/",    # Акциялар академиясы (бонус, tools/academy/stocks.py): дәл солай
                       "academy/waves/",    # 8D академиясы: толқын мен дыбыс (tools/academy/waves.py): сабақтар мен 8D студиясы, барлық бет ашық
                       "academy/se/", "academy/is/",   # 8D университеті: SE және IS курстары (tools/academy/uni_se.py, uni_is.py): барлық бет ашық
                       "academy/examlab/",   # University Exam Lab (tools/academy/examlab.py): оқу тегін, барлық бет ашық
                       "academy/codeexam/",   # Code Exam Academy (tools/academy/codeexam.py): ағылшынша жеке академия, барлық бет ашық
                       "academy/bank/")   # «Build a Bank» миссиясы (tools/academy/bank.py): Exam Lab-тың жалғасы, барлық бет ашық
# Курстың ішкі беттерінің түрі (атауы бойынша)
SUB_KIND = {"exam": "test", "ubt": "test", "placement": "test", "practice": "task", "vocab": "task",
            "grammar": "task", "phrasebank": "task", "skills": "task"}
# Жария дерек: каталог, басты беттің безендіруі. Олимпиада есептері (olimp.js) мен КодПен сөздігі (kodpen-terms.js) - жабық: беттері жария,
# ал мазмұны кірген оқушыға ашылады, кірмегенге беттің өзі (ao-olimp.js, ao-kodpen.js) кіру сілтемесін көрсетеді
PUBLIC_DATA = {"lectures.js", "quotes.js", "portraits.js"}
PUBLIC_PREFIX = ("ielts-", "sat-", "rl-")   # IELTS, Digital SAT орталықтары мен CS зертханалары: беттері жария, деректері де жария
# Жариялауға мүлде кірмейтін (әзірлеу) бумалар мен файлдар
EXCLUDE_DIRS = {".git", ".github", "tools", "tests", "test-results", "supabase", "qazaqcode", "node_modules",
                "dist", "dist-private", "sources", "licensing", ".claude", "__pycache__"}


def page_rule(rel):
    """rel -> (course, kind) жабық бет болса, әйтпесе None."""
    parts = rel.split("/")
    if len(parts) == 2 and parts[0] == "lectures" and rel.endswith(".html"):
        return "x", "lecture"
    if len(parts) == 3 and parts[0] in COURSES and parts[1] == "lectures" and rel.endswith(".html"):
        return parts[0], "lecture"
    if len(parts) == 2 and parts[0] in COURSES and parts[1].endswith(".html") and parts[1] != "index.html":
        return parts[0], SUB_KIND.get(parts[1][:-5], "page")
    # Мұғалім жоспарлары (academy/teach/m*.html, жауап кілтімен): бөлек «teach» курсы. Мұғалім мен Super Admin
    # жабық мазмұнның бәрін көреді (ao_can_view), ал оқушыға «academy» курсы ашылғанда да бұл беттер жабық қалады.
    if rel.startswith("academy/teach/") and rel.endswith(".html") and rel not in ACADEMY_PUBLIC:
        return "teach", "page"
    # AO17 CS Universe: каталог (index) мен білім картасы жария; сабақтар мен зертхана - жабық, курс «academy»
    # Бағыт беттері (academy/tracks/*) - каталог, сондықтан жария
    if parts[0] == "academy" and rel.endswith(".html") and rel not in ACADEMY_PUBLIC and not rel.startswith(ACADEMY_PUBLIC_DIRS):
        return "academy", "test" if rel in ACADEMY_TESTS else "task" if parts[-1] == "lab.html" else "lecture"
    if rel in TOOLS:
        return "tools", TOOLS[rel]
    if rel in PROJECTS:
        return "projects", PROJECTS[rel]
    return None


def data_rule(rel):
    """assets/data/*.js, <курс>/data/week-*.js -> asset_refs 'page' мәні (жабық болса), әйтпесе None."""
    c = re.fullmatch(r"(\w+)/data/week-\d+\.js", rel)
    if c and c.group(1) in COURSES:   # SQL мен Web тапсырмаларының демо базалары мен эталон жауаптары
        return "course:" + c.group(1)
    m = re.fullmatch(r"assets/data/([A-Za-z0-9_.-]+\.js)", rel)
    if not m or m.group(1) in PUBLIC_DATA or m.group(1).startswith(PUBLIC_PREFIX):
        return None
    name = m.group(1)
    if name.startswith("math-"):
        return "course:math"
    if name.startswith("en-"):
        return "course:en"
    return "*"


# Сервер жағының ережелері (supabase/platform.sql мен functions/ao-content/handler.ts): бұларға сай келмеген жазбаны дерекқор қабылдамайды
ASSET_OK = re.compile(r"assets/data/[A-Za-z0-9_.-]+\.js")
PAGE_OK = re.compile(r"(?:[a-z0-9][a-z0-9_-]*/)*[a-z0-9][a-z0-9_.-]*\.html")
KIND_OK = {"lecture", "task", "test", "game", "page"}


def stored(rel):
    """Жабық дерек файлының қоймадағы аты: сервер тек assets/data/*.js жолын біледі, сондықтан sql/data/week-0.js -> assets/data/sql-week-0.js."""
    m = re.fullmatch(r"(\w+)/data/(week-\d+\.js)", rel)
    return f"assets/data/{m.group(1)}-{m.group(2)}" if m else rel


def relink(text, rel):
    """Жабық беттің мәтінінде қоймада аты өзгерген дерек файлдарының сілтемелері (<script src>, data-src, data-dbsrc) жаңа атқа ауысады."""
    base = os.path.dirname(rel)

    def src(m):
        old = os.path.normpath(os.path.join(base, m.group(2)))
        new = stored(old)
        return m.group(0) if new == old else f'{m.group(1)}"{os.path.relpath(new, base or ".")}"'
    text = re.sub(r'(<script\b[^>]*?\ssrc=)"([^":?#]+/week-\d+\.js)"', src, text)
    return re.sub(r'(\sdata-(?:db)?src=)"([^"]+\.js)"', lambda m: f'{m.group(1)}"{stored(m.group(2))}"', text)


def title_of(text, rel):
    m = re.search(r"<h1[^>]*>(.*?)</h1>", text, re.S)
    t = m.group(1) if m else (re.search(r"<title>(.*?)</title>", text, re.S) or [None, rel])[1]
    t = html.unescape(re.sub(r"<[^>]+>", " ", t))
    t = re.sub(r"\s+", " ", t).strip()
    return re.sub(r"\s+-\s+AO17$", "", t)[:200] or rel


def sort_of(rel):
    m = re.fullmatch(r"academy/m(\d+)/l(\d+)\.html", rel)
    if m:
        return int(m.group(1)) * 100 + int(m.group(2))
    m = re.search(r"week-(\d+)\.html$", rel)
    return int(m.group(1)) if m else (900 if rel.endswith("ai.html") else 1000)


def site_files():
    for p in sorted(ROOT.rglob("*")):
        rel = p.relative_to(ROOT)
        if not p.is_file() or rel.parts[0] in EXCLUDE_DIRS or any(x == "__pycache__" for x in rel.parts) or rel.parts[:2] == ("film", "src"):   # film/src - фильм беттерінің үлгілері
            continue
        yield rel.as_posix(), p


def shell(rel, title):
    pre = "../" * rel.count("/")
    t = html.escape(title)
    return f"""<!DOCTYPE html>
<html lang="kk">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex">
  <title>{t} - AO17</title>
  <link rel="icon" href="{pre}assets/img/icon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="{pre}assets/fonts/fonts.css">
  <link rel="stylesheet" href="{pre}assets/css/style.css">
  <script src="{pre}assets/js/ao.js" defer></script>
  <script src="{pre}assets/js/ao-gate.js" data-path="{html.escape(rel)}" defer></script>
</head>
<body>
  <main class="ao-gate-msg"><h1>{t}</h1><p>Жүктелуде…</p><noscript>Бұл бетке JavaScript керек.</noscript></main>
</body>
</html>
"""


def build():
    for d in (DIST, PRIV):
        shutil.rmtree(d, ignore_errors=True)
        d.mkdir()
    pages, assets, closed = [], [], []
    for rel, p in site_files():
        rule = page_rule(rel)
        aref = data_rule(rel)
        if rule:
            text = p.read_text(encoding="utf-8")
            title = title_of(text, rel)
            pages.append({"path": rel, "course": rule[0], "kind": rule[1], "title": title, "sort": sort_of(rel)})
            out = PRIV / rel
            out.parent.mkdir(parents=True, exist_ok=True)
            out.write_text(relink(text, rel), encoding="utf-8")
            dst = DIST / rel
            dst.parent.mkdir(parents=True, exist_ok=True)
            dst.write_text(shell(rel, title), encoding="utf-8")
        elif aref:
            assets.append({"asset": stored(rel), "page": aref})
            closed.append(rel)
            out = PRIV / stored(rel)
            out.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(p, out)
        else:
            dst = DIST / rel
            dst.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(p, dst)
    gated = sorted(a["asset"] for a in assets)
    prelude = "window.AO_GATED=" + json.dumps(gated, separators=(",", ":")) + ";\n"
    for js in ("assets/js/main.js", "assets/js/ao-gate.js"):
        f = DIST / js
        f.write_text(prelude + f.read_text(encoding="utf-8"), encoding="utf-8")
    # sw.js: жабық дерек файлдары Pages-те жоқ - офлайн кэш тізімінен алып тастаймыз (addAll құламасын)
    sw = DIST / "sw.js"
    if sw.exists():
        s = sw.read_text(encoding="utf-8")
        for g in closed:
            s = s.replace(f'"{g}", ', "").replace(f', "{g}"', "").replace(f'"{g}"', "")
        sw.write_text(s, encoding="utf-8")
    # sitemap: жабық беттің орнында тек кіру қабығы тұр, оны іздеу жүйесіне де, «Бүкіл сайтты жүктеу» тізіміне де бермейміз
    sm = DIST / "sitemap.xml"
    if sm.exists():
        s, shut = sm.read_text(encoding="utf-8"), {p["path"] for p in pages}
        site = re.search(r"<loc>([^<]+)</loc>", s).group(1)   # бірінші мекенжай - сайттың түбірі
        sm.write_text(re.sub(r"[ \t]*<url><loc>([^<]+)</loc></url>\n", lambda m: "" if m.group(1)[len(site):] in shut else m.group(0), s), encoding="utf-8")
    # Pages: Jekyll өңдемесін
    (DIST / ".nojekyll").write_text("", encoding="utf-8")
    catalog = {"pages": pages, "assets": assets}
    (PRIV / "catalog.json").write_text(json.dumps(catalog, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"gate: {len(pages)} жабық бет, {len(assets)} жабық дерек файлы -> dist-private/; жария нұсқа -> dist/")
    return catalog


def check():
    """dist/ ішінде жабық мазмұн жоқ: жабық беттер - тек қабық, жабық дерек файлдары - жоқ."""
    cat = json.loads((PRIV / "catalog.json").read_text(encoding="utf-8"))
    bad = []
    for pg in cat["pages"]:
        t = (DIST / pg["path"]).read_text(encoding="utf-8")
        if "ao-gate.js" not in t or len(t) > 2000:
            bad.append(pg["path"])
    for a in cat["assets"]:
        if (DIST / a["asset"]).exists():
            bad.append(a["asset"])
    if bad:
        print("gate check: жабық мазмұн dist/ ішінде қалды:", *bad[:20], sep="\n  ")
        sys.exit(1)
    # Дерекқор мен ao-content қабылдамайтын жол не түр болса, жүктеу жарты жолда тоқтайды: оны осы жерде ұстаймыз
    odd = [a["asset"] for a in cat["assets"] if not ASSET_OK.fullmatch(a["asset"]) or not (PRIV / a["asset"]).exists()]
    odd += [p["path"] for p in cat["pages"] if not PAGE_OK.fullmatch(p["path"]) or len(p["path"]) > 200 or p["kind"] not in KIND_OK or not re.fullmatch(r"[a-z0-9-]{1,32}", p["course"])]
    odd += [a for a, n in collections.Counter(a["asset"] for a in cat["assets"]).items() if n > 1]
    # Жабық бет сүйенетін дерек файлы не жария нұсқада, не қоймада болуы керек
    have = {a["asset"] for a in cat["assets"]}
    for pg in cat["pages"]:
        t, base = (PRIV / pg["path"]).read_text(encoding="utf-8"), os.path.dirname(pg["path"])
        refs = [os.path.normpath(os.path.join(base, u)) for u in re.findall(r'<script\b[^>]*?\ssrc="([^":?#]+)(?:[?#][^"]*)?"', t)] + re.findall(r'\sdata-(?:db)?src="([^"?#]+\.js)[?#"]', t)
        odd += [f"{pg['path']} -> {u}" for u in sorted(set(refs)) if u not in have and not (DIST / u).exists()]
    if odd:
        print(f"gate check: сервер қабылдамайтын не жоқ {len(odd)} жол:", *odd[:30], sep="\n  ")
        sys.exit(1)
    # Жария бет сүйенетін файл (скрипт, стиль, сурет) dist/ ішінде тұруы керек: әйтпесе бет бос ашылады
    shells, lost = {p["path"] for p in cat["pages"]}, []
    for f in sorted(DIST.rglob("*.html")):
        rel = f.relative_to(DIST).as_posix()
        if rel in shells or rel.startswith("academy/3d/app/"):
            continue
        t = re.sub(r"<(script)\b(?![^>]*\bsrc=)[^>]*>.*?</\1>|<!--.*?-->|<(pre|code|textarea)\b.*?</\2>", " ", f.read_text(encoding="utf-8"), flags=re.S)
        for u in re.findall(r"<(?:script|link|img|source|video|audio|track)\b[^>]*?\s(?:src|href|poster)=\"([^\"#?]+)", t):
            if not re.match(r"[a-z][a-z0-9+.-]*:|//", u, re.I) and not (DIST / os.path.normpath(os.path.join(os.path.dirname(rel), urllib.parse.unquote(u)))).exists():
                lost.append(f"{rel} -> {u}")
    if lost:
        print(f"gate check: жария бет сүйенетін {len(lost)} файл dist/ ішінде жоқ:", *lost[:30], sep="\n  ")
        sys.exit(1)
    # SQL тапсырмаларының эталон жауаптары мен sitemap-тегі жабық беттер
    keys = [f.relative_to(DIST).as_posix() for f in DIST.rglob("*.js") if "vendor" not in f.parts and re.search(r"CS50KZ_SQLCHECKS\s*=", f.read_text(encoding="utf-8", errors="ignore"))]
    urls = re.findall(r"<loc>([^<]+)</loc>", (DIST / "sitemap.xml").read_text(encoding="utf-8")) if (DIST / "sitemap.xml").exists() else []
    keys += [u for u in urls if u[len(urls[0]):] in shells]
    if keys:
        print("gate check: жария нұсқада қалған эталон жауап не sitemap-тегі жабық бет:", *keys[:20], sep="\n  ")
        sys.exit(1)
    if not cat["pages"]:
        print("gate check: жабық бет табылмады")
        sys.exit(1)
    print(f"gate check: OK ({len(cat['pages'])} бет, {len(cat['assets'])} дерек файлы жабық)")


# ---------------------------------------------------------------- Supabase-ке жүктеу
def _env():
    url = os.environ.get("SUPABASE_URL", "").rstrip("/")
    key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "")
    if not url or not key:
        sys.exit("SUPABASE_URL мен SUPABASE_SERVICE_ROLE_KEY орта айнымалылары керек (docs/PLATFORM.md)")
    return url, key


def _req(method, url, key, body=None, ctype="application/json", extra=None):
    h = {"apikey": key, "Content-Type": ctype}
    if key.startswith("eyJ"):   # ескі service_role JWT; жаңа sb_secret_ кілті тек apikey тақырыбымен жүреді
        h["Authorization"] = "Bearer " + key
    h.update(extra or {})
    data = body if isinstance(body, (bytes, type(None))) else json.dumps(body).encode()
    import time
    for attempt in range(4):   # 5xx (мысалы Cloudflare 520), 429 (тым жиі сұрау) және желі үзілісі - уақытша: 2, 4, 8 с кейін қайталау
        r = urllib.request.Request(url, data=data, method=method, headers=h)
        try:
            with urllib.request.urlopen(r, timeout=60) as res:
                return res.status, res.read()
        except urllib.error.HTTPError as e:
            if (e.code >= 500 or e.code == 429) and attempt < 3:
                time.sleep(2 ** (attempt + 1))
                continue
            raise SystemExit(f"{method} {url.split('?')[0]} -> {e.code}: {e.read()[:300].decode('utf-8', 'replace')}")
        except (urllib.error.URLError, TimeoutError) as e:
            if attempt < 3:
                time.sleep(2 ** (attempt + 1))
                continue
            raise SystemExit(f"{method} {url.split('?')[0]} -> желі қатесі: {e}")


def _key_role(key):
    """JWT кілттің рөлі (anon / service_role); sb_secret_ - service_role; басқасы - None."""
    if key.startswith("sb_secret_"):
        return "service_role"
    if key.startswith("eyJ") and key.count(".") == 2:
        import base64
        part = key.split(".")[1]
        try:
            return json.loads(base64.urlsafe_b64decode(part + "=" * (-len(part) % 4))).get("role")
        except ValueError:
            return None
    return None


def upload():
    url, key = _env()
    role = _key_role(key)
    if role != "service_role":
        sys.exit(f"SUPABASE_SERVICE_ROLE_KEY - service_role кілті емес (табылған рөл: {role or 'белгісіз'}). "
                 "Supabase -> Settings -> API Keys -> Legacy -> service_role (secret) кілтін қойыңыз.")
    cat = json.loads((PRIV / "catalog.json").read_text(encoding="utf-8"))
    files = [p["path"] for p in cat["pages"]] + [a["asset"] for a in cat["assets"]]

    def put(rel):
        ctype = "text/html; charset=utf-8" if rel.endswith(".html") else "text/javascript; charset=utf-8"
        _req("POST", f"{url}/storage/v1/object/ao-content/{urllib.parse.quote(rel)}", key,
             (PRIV / rel).read_bytes(), ctype, {"x-upsert": "true", "cache-control": "no-store"})
    # Алты файл қатар жүктеледі (бір-бірден жібергенде 700 файл 10 минут алатын). Бірі жүктелмесе, _req тоқтатады да, төмендегі каталог жазылмайды
    with concurrent.futures.ThreadPoolExecutor(6) as pool:
        try:
            for i, _ in enumerate(pool.map(put, files), 1):
                if i % 100 == 0:
                    print(f"  {i}/{len(files)}", flush=True)
        except BaseException:
            pool.shutdown(wait=False, cancel_futures=True)
            raise
    rest = url + "/rest/v1/"
    up = {"Prefer": "resolution=merge-duplicates,return=minimal"}
    _req("POST", rest + "ao_pages?on_conflict=path", key, cat["pages"], extra=up)
    # каталогтан түскен беттер: олардың рұқсаттары әсер етпейді, жазбасын өшіреміз
    _, raw = _req("GET", rest + "ao_pages?select=path", key)
    keep = {p["path"] for p in cat["pages"]}
    stale = [r["path"] for r in json.loads(raw) if r["path"] not in keep]
    for i in range(0, len(stale), 50):
        q = ",".join('"' + s + '"' for s in stale[i:i + 50])
        _req("DELETE", rest + "ao_pages?path=in.(" + urllib.parse.quote(q) + ")", key)
    _req("DELETE", rest + "ao_asset_refs?asset=like.assets*", key)
    _req("POST", rest + "ao_asset_refs", key, cat["assets"], extra=up)
    print(f"upload: {len(files)} файл Storage-та; ao_pages={len(cat['pages'])}, ao_asset_refs={len(cat['assets'])}, өшірілген={len(stale)}")


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else "build"
    if cmd == "build":
        build()
        check()
    elif cmd == "check":
        check()
    elif cmd == "upload":
        upload()
    else:
        sys.exit(__doc__)
