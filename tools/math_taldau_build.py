#!/usr/bin/env python3
# © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама (LICENSE-PROPRIETARY.md, COPYRIGHT.md).
"""«Есеп талдау» бөлімін жинау: tools/math_taldau/<тарау>.py -> math/taldau-<тарау>.html + assets/data/math-taldau-<тарау>.js. Нұсқаулық: docs/MATH-TALDAU.md.

  python3 tools/math_taldau_build.py --only kompleks --fast      # алғашқы 5 нұсқа, ештеңе жазылмайды (жазып отырғанда)
  python3 tools/math_taldau_build.py --show kompleks.bolu:7      # бір есептің толық талдауын экранға басу
  python3 tools/math_taldau_build.py --only kompleks             # 30 нұсқа: тексереді, тек осы тараудың беті мен дерегін жазады
  python3 tools/math_taldau_build.py                             # бастапқы коды өзгерген тараулардың бәрі, сосын --hub
  python3 tools/math_taldau_build.py --hub                       # хаб, сабақтардағы сілтемелер, санақ (sympy керек емес; tools/build.py осыны өзі шақырады)
  python3 tools/math_taldau_build.py --check [--only …]          # бәрін қайта есептейді, тексереді, дискідегі файлмен салыстырады; ештеңе жазбайды

Қосымша: --jobs N (процесс саны), --force (коды өзгермеген тарауды да қайта жазу). Қате болса, сол тарау жазылмайды, код 1.
"""
import argparse
import concurrent.futures
import hashlib
import html
import json
import os
import re
import subprocess
import sys
import time
from pathlib import Path

TOOLS = Path(__file__).resolve().parent
ROOT = TOOLS.parent
SRC = TOOLS / "math_taldau"
DATA = ROOT / "assets" / "data"
MATH = ROOT / "math"
sys.path.insert(0, str(TOOLS))
import make_math_pages as MP  # noqa: E402
import math_plan as P  # noqa: E402
import math_prereq as Q  # noqa: E402

VARIANTS, FAST = 30, 5
SIZE_LIMIT = 250_000                                         # тарау дерегінің шамамен алғандағы шегі (байт)
LEVELS = {1: "Негізгі", 2: "Орта", 3: "Күрделі"}
CORE = ("kit.py", "_tex.py", "_rules.py")                    # нәтижеге әсер ететін ортақ файлдар: өзгерсе, барлық тарау қайта жиналады
COPY_JS = ("/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық "
           "пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */\n")


def esc(s):
    return html.escape(str(s), quote=False)


def sources():
    """Барлық тараудың файлдары: ішінде CH = Chapter(…) барлары (kit.py, pic.py сияқты көмекші модульдер тарау емес)."""
    return {p.stem: p for p in sorted(SRC.glob("*.py")) if not p.stem.startswith("_") and re.search(r"^CH\s*=\s*Chapter\(", p.read_text(encoding="utf-8"), re.M)}


def src_hash(slug):
    h = hashlib.sha256(b"taldau-3")
    for name in CORE + (slug + ".py",):
        h.update((SRC / name).read_bytes())
    return h.hexdigest()[:16]


# ---------------------------------------------------------------- бір тарау: жеке процесте
def node(payload):
    r = subprocess.run(["node", str(SRC / "_node.js")], input=json.dumps(payload, ensure_ascii=False), capture_output=True, text=True, encoding="utf-8")
    if r.returncode:
        raise RuntimeError("node tools/math_taldau/_node.js іске қосылмады:\n" + r.stderr[-1500:])
    return json.loads(r.stdout)


def split_math(s):
    return [(i % 2 == 1, p) for i, p in enumerate(s.split("$")) if p]


CYR = re.compile("[а-яәғқңөұүһіА-ЯӘҒҚҢӨҰҮҺІё]")


def is_text(s):
    return "$" in s or bool(CYR.search(re.sub(r"\\text\{[^{}]*\}", "", s)))


def page_math(meta):
    """Беттің тұрақты бөлігіндегі барлық формула: [(TeX, жеке жолда ма)]."""
    out = {}

    def add(s, block=False):
        if not s:
            return
        if block and not is_text(s):
            out[(s, True)] = 1
        else:
            out.update({(p, False): 1 for m, p in split_math(s) if m})
    for t in meta["types"]:
        for s in [t["title"], t["when"]] + t["plan"]:
            add(s)
        for s in t["fm"]:
            add(s, True)
        q, line, bad, why = t["trap"] or (None, [], 0, None)
        add(q), add(why)
        for s in line:
            add(s, True)
        if t["v1"]:
            q, tex, steps, ans, _ = t["v1"]
            add(q), add(tex, True)
            if tex:
                out[(tex, False)] = 1                        # мазмұндағы үлгі
            for st in steps:
                add(st[0]), add(st[2])
                for s in st[1]:
                    add(s, True)
            for s in ans:
                add(s, True)
    return list(out)


def work(job):
    """Тарауды жасау және тексеру. Қайтарады: JSON мәтіні (Tx сияқты объектілер негізгі процеске шықпасын)."""
    slug, count = job
    t0 = time.time()
    sys.path.insert(0, str(SRC))
    import _rules
    rep = _rules.make(SRC / f"{slug}.py", range(1, count + 1))
    tex = list(rep.tex.items())
    res = {"slug": slug, "data": None, "meta": None, "mathml": [], "stats": dict(rep.stats)}
    want = page_math(rep.meta) if rep.meta and not rep.errors else []
    out = node({"tex": [k for k, _ in tex], "keys": rep.keys, "mathml": want})
    for i, msg in out["tex"]:
        rep.err(tex[i][1], f"KaTeX: {msg} [{tex[i][0][0][:90]}]")
    for where, msg in out["keys"]:
        rep.err(where, msg)
    res.update(errors=[(str(a), str(b)) for a, b in rep.errors], warns=[(str(a), str(b)) for a, b in rep.warns], keys=len(rep.keys), tex=len(tex))
    if rep.data:
        res["data"] = json.dumps(rep.data, ensure_ascii=False, separators=(",", ":"))
        res["meta"] = json.dumps(rep.meta, ensure_ascii=False)
        res["mathml"] = [[s, d, m] for (s, d), m in zip(want, out["mathml"])]
    res["sec"] = round(time.time() - t0, 1)
    return json.dumps(res, ensure_ascii=False)


def report(res, limit=14):
    """Қателерді бірдейін біріктіріп шығару: «kompleks.bolu, 7-нұсқа, 3-қадам: …  (тағы 22 жерде)»."""
    def group(items):
        seen = {}
        for where, msg in items:
            key = (re.sub(r"\d+-нұсқа", "", where), re.sub(r"\[.*", "", re.sub(r"[-\d.,{}]+", "#", msg)))
            seen.setdefault(key, [where, msg, 0])[2] += 1
        return seen.values()
    errs = list(group(res["errors"]))
    for where, msg, n in errs[:limit]:
        print(f"  ҚАТЕ {where}: {msg}" + (f"  (тағы {n - 1} жерде)" if n > 1 else ""))
    if len(errs) > limit:
        print(f"  … тағы {len(errs) - limit} түрлі қате: алдымен жоғарыдағыларын түзет")
    for where, msg, n in list(group(res["warns"]))[:6]:
        print(f"  ескерту {where}: {msg}" + (f"  (тағы {n - 1} жерде)" if n > 1 else ""))


# ---------------------------------------------------------------- дерек файлы
def data_text(slug, data):
    return (COPY_JS + f"/* tools/math_taldau/{slug}.py -> tools/math_taldau_build.py; қолмен өзгертпе. src:{src_hash(slug)} */\n"
            f'(window.CS50KZ_TALDAU = window.CS50KZ_TALDAU || {{}})["{slug}"] = {data};\n')


def unhash(s):
    """Бастапқы кодтың хэшінсіз: kit.py-дың нәтижеге әсер етпеген түзетуі «ескірген» болып саналмайды."""
    return re.sub(r"src:[0-9a-f]+", "src:", s, count=1)


def data_path(slug):
    return DATA / f"math-taldau-{slug}.js"


def read_data(slug):
    """Дайын дерек файлы: (бастапқы кодтың хэші, сөздік)."""
    s = data_path(slug).read_text(encoding="utf-8")
    m = re.search(r"src:([0-9a-f]+)", s)
    return m.group(1) if m else "", json.loads(s[s.index('"] = ') + 5:s.rindex(";")])


# ---------------------------------------------------------------- тараудың беті: JavaScript-сіз де оқылатын толық мәтін
def week_link(n, prefix=""):
    i, k = P.locate(n)
    s = P.SUBJECTS[i]
    return f'<a href="{prefix}lectures/week-{n}.html" title="{html.escape(s[3])} · {k + 1}-сабақ">{esc(s[7][k][0])}</a>'


class Static:
    """TeX-ті алдын ала дайындалған MathML-ге ауыстырып, мәтінді HTML-ге айналдырады."""

    def __init__(self, mathml):
        self.m = {(s, d): h for s, d, h in mathml}

    def rich(self, s):
        return "".join(self.m[(p, False)] if m else esc(p) for m, p in split_math(s))

    def line(self, s):
        return f"<p>{self.rich(s)}</p>" if is_text(s) else f'<div class="mt-tex">{self.m[(s, True)]}</div>'

    def toc(self, meta):
        rows = []
        for i, t in enumerate(meta["types"], 1):
            v = t["v1"]
            ex = f'<span class="mt-ex" aria-hidden="true">{self.m[(v[1], False)]}</span>' if v and v[1] and len(v[1]) < 90 else ""
            rows.append(f'          <li><a href="#{t["id"]}" data-type="{t["id"]}"><span class="mt-no" aria-hidden="true">{i}</span><span class="mt-tt">{self.rich(t["title"])}</span>{ex}'
                        f'<span class="mt-lv" data-lv="{t["lv"]}">{LEVELS[t["lv"]]}</span></a></li>')
        return ('      <nav class="mt-toc" id="turler" aria-label="Есеп түрлері">\n        <ol>\n' + "\n".join(rows) + "\n        </ol>\n      </nav>")

    def section(self, i, t):
        q, tex, steps, ans, _ = t["v1"]
        out = [f'      <section class="mt-type" id="{t["id"]}" aria-labelledby="{t["id"]}-h">',
               f'        <h2 id="{t["id"]}-h">{i}. {self.rich(t["title"])}</h2>',
               f'        <p class="mt-when">{self.rich(t["when"])}</p>',
               '        <h3>Тәсіл</h3>\n        <ol class="mt-plan">' + "".join(f"<li>{self.rich(p)}</li>" for p in t["plan"]) + "</ol>",
               '        <div class="mt-fm">' + "".join(f'<div class="mt-tex">{self.m[(f, True)]}</div>' for f in t["fm"]) + "</div>",
               f'        <h3>1-нұсқаның шешімі</h3>\n        <p class="mt-q">{self.rich(q)}</p>' + (self.line(tex) if tex else ""),
               '        <ol class="mt-steps">']
        for h, lines, why, *_ in steps:
            out.append(f"          <li><h4>{self.rich(h)}</h4>" + "".join(self.line(s) for s in lines) + (f'<p class="mt-why"><b>Неге?</b> {self.rich(why)}</p>' if why else "") + "</li>")
        out.append("        </ol>\n" + '        <div class="mt-ans"><b>Жауабы</b>' + "".join(self.line(s) for s in ans) + "</div>")
        tq, tl, bad, why = t["trap"]
        out.append("        <h3>Қатесін тап</h3>" + (f"<p>{self.rich(tq)}</p>" if tq else "") + '<ol class="mt-trap">' + "".join(f"<li>{self.line(s)}</li>" for s in tl)
                   + f"</ol><details><summary>Жауабы</summary><p>Қате {bad + 1}-жолда. {self.rich(why)}</p></details>\n      </section>")
        return "\n".join(out)

    def body(self, meta):
        ws, n = meta["weeks"], len(meta["types"])
        links = ", ".join(week_link(w) for w in ws[:6]) + (f" және тағы {len(ws) - 6} сабақ" if len(ws) > 6 else "")
        return f'''<div class="lecture-head" style="--lc:{MP.COLOR}">
        <div class="num">Математика · Есеп талдау</div>
        <h1>{esc(meta["title"])}</h1>
        <p>{esc(meta["lead"])}</p>
      </div>
      {{subnav}}
      <p class="mt-meta"><b>{n}</b> есеп түрі, әрқайсысында <b>{VARIANTS}</b> нұсқа. {"Сабағы" if len(ws) == 1 else "Сабақтары"}: {links}.</p>
{self.toc(meta)}
      <div class="mt-app" id="mt-app" hidden></div>
      <div class="mt-static">
{chr(10).join(self.section(i, t) for i, t in enumerate(meta["types"], 1))}
      </div>'''


def page_shell(title, desc, attrs, body):
    h = MP.head(title, desc, "../", katex=True)
    h = h.replace('assets/css/math-course.css">\n', 'assets/css/math-course.css">\n  <link rel="stylesheet" href="../assets/css/math-taldau.css">\n', 1)
    h = h.replace('assets/js/math-course.js"></script>\n', 'assets/js/math-course.js"></script>\n  <script defer src="../assets/js/math-taldau.js"></script>\n', 1)
    h = h.replace("</head>", "  <noscript><style>.mt-static { display: block; }</style></noscript>\n</head>", 1)   # JavaScript өшік болса, 1-нұсқалардың толық шешуі көрінеді
    return h + MP.shell("../") + f'''
  <div class="layout single wide">
    <article class="content math-tool mt" id="main" {attrs}>
      <!-- taldau:begin -->
      {body}
      <!-- taldau:end -->
      <p class="translator-note">{MP.OWN_NOTE.format(a='<a href="../copyright.html">')}</p>
    </article>
  </div>
''' + MP.FOOT


def merge_page(path, title, desc, attrs, body):
    """Бар беттің бас/мәзір/футер блоктары (build.py жазған) сақталады: тек тақырыбы, сипаттамасы және taldau бөлігі ауысады."""
    fresh = page_shell(title, desc, attrs, body)
    if not path.exists():
        return fresh
    s = path.read_text(encoding="utf-8")
    part = r"<!-- taldau:begin -->.*?<!-- taldau:end -->"
    if not re.search(part, s, re.S):
        return fresh
    s = re.sub(part, lambda _: re.search(part, fresh, re.S).group(0), s, count=1, flags=re.S)
    s = re.sub(r"<title>.*?</title>", lambda _: f"<title>{MP.a(title)}</title>", s, count=1, flags=re.S)
    return re.sub(r'(<meta name="description" content=")[^"]*', lambda m: m.group(1) + MP.a(desc), s, count=1)


def save(path, text):
    """Файл бір қимылмен ауысады: қатар жұмыс істеп жатқан процесс жартылай жазылған файлды оқып қалмайды."""
    tmp = path.with_name(f".{path.name}.{os.getpid()}")
    tmp.write_text(text, encoding="utf-8")
    os.replace(tmp, path)


def write_page(path, text):
    """Бетті жазып, жалпы бас/мәзір/футерді қосады (tools/build.py-дың дәл сол функциясы): толық build күтпей-ақ көруге болады."""
    old = path.read_text(encoding="utf-8") if path.exists() else None
    save(path, text)
    import build
    new = build.process_page(path, "../", "")
    return new != old


def chapter_page(meta, mathml):
    n = len(meta["types"])
    body = Static(mathml).body(meta).replace("{subnav}", MP.subnav("", "taldau"))
    names = [re.sub(r"\$[^$]*\$", "", t["title"]).strip() for t in meta["types"]]
    desc = f"{meta['title']}: {n} есеп түрі, әрқайсысында {VARIANTS} нұсқа, қадамдап талдау және жауапты тексеру. {'; '.join(names)}."
    if len(desc) > 200:
        desc = desc[:200].rsplit(";", 1)[0] + "."
    return merge_page(MATH / f"taldau-{meta['slug']}.html", f"Есеп талдау: {meta['title']} - AO17", desc, f'data-taldau="{meta["slug"]}"', body)


# ---------------------------------------------------------------- хаб, сабақ сілтемелері, іздеу: тек дайын дерек файлдарынан (sympy керек емес)
_CH = {}


def chapters():
    """Дайын тараулар оқу ретімен: [{slug, title, lead, weeks, types: [{id, title, lv, w, when}], n}]."""
    out = []
    for fp in sorted(DATA.glob("math-taldau-*.js")):
        slug = fp.stem[len("math-taldau-"):]
        if not (MATH / f"taldau-{slug}.html").exists():
            continue
        key = (slug, fp.stat().st_mtime_ns)
        if key not in _CH:
            try:
                d = read_data(slug)[1]
            except ValueError as e:                          # бір бұзық файл хабты да, tools/build.py-ды да тоқтатпайды; оны --check қате деп көрсетеді
                print(f"ескерту: {fp.name} оқылмады, хабқа енбеді ({e})", file=sys.stderr)
                continue
            _CH[key] = {"slug": slug, "title": d["title"], "lead": d["lead"], "weeks": d["weeks"], "order": d.get("order", min(d["weeks"])),
                        "types": [{k: t[k] for k in ("id", "title", "lv", "w", "when")} | {"m": t["me"][0]} for t in d["t"]], "n": sum(len(t["v"]) for t in d["t"])}
        out.append(_CH[key])
    return sorted(out, key=lambda c: (stage(c)[1], c["order"], c["slug"]))


STAGES = ["Мектеп негізі", "Мектеп негізі", "1-курс", "2-курс", "Қолданбалы математика", "Жоғары курс"]   # math_prereq.ROUTE кезеңдерінің қысқа аты


def stage(c):
    """Тараудың хабтағы тобы мен пәнінің оқу жолындағы орны (ең бірінші сабағы бойынша)."""
    subj = P.SUBJECTS[P.locate(min(c["weeks"]))[0]][1]
    route = [(s, i) for i, (_, _, subs) in enumerate(Q.ROUTE) for s in subs]
    k = next(k for k, (s, _) in enumerate(route) if s == subj)
    return STAGES[route[k][1]], k


def plain(s):
    """TeX-сіз қысқа мәтін: іздеу мен атауларға."""
    s = re.sub(r"\$([^$]*)\$", lambda m: re.sub(r"\\[a-zA-Z]+|[{}\\]", "", m.group(1)) if len(m.group(1)) < 14 else "…", s)
    return re.sub(r"\s+", " ", s).strip()


def words(*parts):
    """Хабтағы іздеуге арналған сөздер: қайталанбайды, кіші әріппен, қысқалары жоқ."""
    return html.escape(" ".join(dict.fromkeys(w for w in re.findall(r"[a-zа-яәғқңөұүһі]{3,}", plain(" ".join(parts)).lower()))))


def hub_page(chs):
    types, tasks = sum(len(c["types"]) for c in chs), sum(c["n"] for c in chs)
    groups = {}
    for c in chs:
        i, _ = P.locate(min(c["weeks"]))
        col, glyph = P.STYLE[P.SUBJECTS[i][1]]
        subj = " · ".join(dict.fromkeys(P.SUBJECTS[P.locate(w)[0]][3] for w in c["weeks"]))
        rows = "".join(f'<li><a href="taldau-{c["slug"]}.html#{t["id"]}" data-w="{words(t["m"])}">{esc(t["title"])}</a></li>' for t in c["types"])
        lessons = [P.SUBJECTS[j][7][m][0] for j, m in map(P.locate, c["weeks"])]
        groups.setdefault(stage(c)[0], []).append(f'''          <section class="mt-card" data-slug="{c["slug"]}" data-n="{c["n"]}" data-w="{words(subj, *lessons)}" style="--sc:{col}" aria-labelledby="c-{c["slug"]}">
            <span class="mt-glyph" aria-hidden="true">{esc(glyph)}</span>
            <h3 class="mt-ct" id="c-{c["slug"]}"><a href="taldau-{c["slug"]}.html">{esc(c["title"])}</a></h3>
            <p class="mt-clead">{esc(re.split(r"(?<=[.!?]) ", c["lead"])[0])}</p>
            <p class="mt-csub">{len(c["types"])} түр · {esc(subj)}</p>
            <details><summary>Есеп түрлері</summary><ol>{rows}</ol></details>
          </section>''')
    grid = "\n".join(f'''        <h2 class="mt-gr">{esc(g)}</h2>
        <div class="mt-cards">
{chr(10).join(cards)}
        </div>''' for g, cards in groups.items()) or "        <p>Тараулар дайындалып жатыр.</p>"
    body = f'''<div class="lecture-head" style="--lc:{MP.COLOR}">
        <div class="num">Математика · Есеп талдау</div>
        <h1>Есеп талдау</h1>
        <p>Әр тақырыптың негізгі есептері: түрін таны, шешуін қадамдап қара, сосын өзің шығарып, жауабыңды тексер.</p>
      </div>
      {MP.subnav("", "taldau")}
      <p class="mt-meta"><b>{len(chs)}</b> тарау, <b>{types}</b> есеп түрі, <b>{tasks}</b> есеп. Әр түрінде {VARIANTS} нұсқа бар, бәрінің толық талдауы жазылған.</p>
      <div class="mt-find" id="mt-find" hidden></div>
      <div class="mt-all" id="taraular">
{grid}
      </div>
      <section class="mt-how" aria-labelledby="how-h">
        <h2 id="how-h">Қалай жұмыс істейді</h2>
        <ol>
          <li><b>Түрін таны.</b> Әр есептің басында оны қандай белгісінен тануға болатыны мен қолданатын тәсілі айтылады.</li>
          <li><b>Қадамдап қара.</b> Келесі қадамды өзің ойлап көр, сосын аш. Әр қадамның қасында неге бұлай істелгені жазылған.</li>
          <li><b>Өзің шығар.</b> Басқа нұсқаны алып, жауабын енгіз: қай жерінде қате барын бірден көресің.</li>
        </ol>
      </section>
      <section class="mt-teach" aria-labelledby="teach-h">
        <h2 id="teach-h">Мұғалімге</h2>
        <p>Тарауды ашып, «Топқа парақ» бөлімінен есеп түрлері мен нұсқаларды таңда: әр оқушыға бөлек парақ және жеке жауап кестесі шығады. «Тақтаға» батырмасы есепті толық экранда ірі қаріппен көрсетеді.</p>
        <p class="mt-teach-l">{" ".join(f'<a class="btn secondary" href="taldau-{c["slug"]}.html#paraq">Топқа парақ: {esc(c["title"])}</a>' for c in chs[:1])}</p>
      </section>'''
    desc = f"Математика есептерін қадамдап талдау: {len(chs)} тарау, {types} есеп түрі, әр түрінде {VARIANTS} нұсқа. Жауапты тексеру, бақылау жұмысы, топқа арналған парақтар."
    return merge_page(MATH / "taldau.html", "Есеп талдау: математика есептерінің шешуі - AO17", desc, "data-taldau-hub", body)


def lesson_block(n, chs):
    """Сабақ бетіндегі қысқа блок: осы сабаққа байланған есеп түрлері."""
    got = [(c, t) for c in chs for t in c["types"] if n in t["w"]]
    if not got:
        return ""
    slugs = list(dict.fromkeys(c["slug"] for c, _ in got))
    lis = "".join(f'<li><a href="../taldau-{c["slug"]}.html#{t["id"]}">{esc(t["title"])}</a></li>' for c, t in got[:8])
    more = f' Барлығы осы сабаққа {len(got)} түр бар.' if len(got) > 8 else ""
    book = ", ".join(f'<a href="../taldau-{s}.html">{esc(next(c["title"] for c in chs if c["slug"] == s))}</a>' for s in slugs)
    return (f'\n      <div class="callout note mx-taldau"><span class="callout-title">Осы тақырыптың есептерін талдау</span><ul>{lis}</ul>'
            f'<p>Әр түрінде {VARIANTS} нұсқа бар, шешуі қадамдап ашылады. Тарауы: {book}.{more}</p></div>\n      ')


def put(s, name, block, anchors, after=False):
    """<!-- build:name --> блогын ауыстыру не қосу; block бос болса - алып тастау. Қайта іске қосса, нәтиже өзгермейді."""
    pat = re.compile(rf"<!-- build:{name} -->.*?<!-- /build:{name} -->", re.S)
    if not block:
        return pat.sub("", s, count=1)
    full = f"<!-- build:{name} -->{block}<!-- /build:{name} -->"
    if pat.search(s):
        return pat.sub(lambda _: full, s, count=1)
    for a in anchors:
        m = re.search(a, s, re.S)
        if m:
            at = m.end() if after else m.start()
            return s[:at] + full + s[at:]
    return s


def write_if_changed(p, s):
    if p.read_text(encoding="utf-8") != s:
        save(p, s)
        return 1
    return 0


def hub(quiet=True):
    """Хаб беті, сабақтардағы сілтемелер, математика мен жаттықтырғыш беттеріндегі кіру жолы. Тек дайын тараулар көрсетіледі."""
    chs, n = chapters(), 0
    path = MATH / "taldau.html"
    text = hub_page(chs)
    if not path.exists() or path.read_text(encoding="utf-8") != text:
        n += write_page(path, text)
    for c in chs:                                            # бөлім мәзірі өзгерсе, дайын тарау беттері де жаңарады
        p = MATH / f"taldau-{c['slug']}.html"
        n += write_if_changed(p, re.sub(r'<nav class="math-subnav".*?</nav>', lambda _: MP.subnav("", "taldau"), p.read_text(encoding="utf-8"), count=1, flags=re.S))
    for w in range(P.TOTAL):
        p = MATH / "lectures" / f"week-{w}.html"
        if p.exists():
            s = p.read_text(encoding="utf-8")
            if "<!-- soon -->" not in s:
                n += write_if_changed(p, put(s, "mtaldau", lesson_block(w, chs), [r"<!-- build:mmorph -->", r"<!-- build:mexam -->", r'<nav class="pager">']))
    types, tasks = sum(len(c["types"]) for c in chs), sum(c["n"] for c in chs)
    p = MATH / "index.html"
    s = p.read_text(encoding="utf-8")
    s = put(s, "mtalcard", f'<a class="oc-card en-tool-card" href="taldau.html"><h3>Есеп талдау</h3><p>{len(chs)} тарау, {types} есеп түрі, {tasks} есеп: түрін таны, шешуін қадамдап аш, '
            'өзің шығарып тексер. Мұғалімге: топқа арналған парақтар мен жауап кестесі.</p></a>' if chs else "", [r'<a class="oc-card en-tool-card" href="formulas\.html">'])
    s = put(s, "mtalhero", '<a class="btn ghost" href="taldau.html">Есеп талдау</a>\n            ' if chs else "", [r'<a class="btn ghost" href="formulas\.html">'])
    n += write_if_changed(p, s)
    p = MATH / "practice.html"
    s = put(p.read_text(encoding="utf-8"), "mtallink", '<p class="mx-tallink">Есептің шешуін қадамдап көргің келсе, <a href="taldau.html">«Есеп талдау»</a> бөлімін аш: әр түрінің тәсілі мен толық талдауы сонда.</p>\n      '
            if chs else "", [r"<noscript>"])
    n += write_if_changed(p, s)
    if not quiet:
        print(f"хаб: {len(chs)} тарау, {types} түр, {tasks} есеп; өзгерген бет: {n}")
    return n


def search_entries():
    """assets/data/search-index.js жазбалары (tools/build.py қосады): атауы мен тану белгісі, жауап жоқ."""
    return [{"l": f"Есеп талдау · {c['title']}", "h": plain(t["title"]), "u": f"math/taldau-{c['slug']}.html#{t['id']}", "t": plain(t["when"])[:300]} for c in chapters() for t in c["types"]]


# ---------------------------------------------------------------- экранға басу: --show slug.type[:v]
def show(spec):
    m = re.fullmatch(r"([a-z0-9]+)\.([a-z0-9]+)(?::(\d+))?", spec)
    if not m or m.group(1) not in sources():
        sys.exit(f"--show {spec}: пішімі slug.түр:нұсқа, мысалы kompleks.bolu:7; тараулар: {', '.join(sources())}")
    sys.path.insert(0, str(SRC))
    import _lint
    import _read
    import _rules
    slug, tid, v = m.group(1), m.group(2), int(m.group(3) or 1)
    try:
        ch = _rules.load(SRC / f"{slug}.py")
    except Exception as e:
        sys.exit(f"{slug}: {type(e).__name__}: {e}")
    t = next((t for t in ch.types if t.id == tid), None)
    if not t:
        sys.exit(f"{slug}: «{tid}» түрі жоқ; бары: {', '.join(x.id for x in ch.types)}")
    rep, seen, task = _rules.Report(slug), set(), None
    for i in range(1, v + 1):                                # алдыңғы нұсқалар да жасалады: қайталанған шарт ауыстырылатындықтан нәтиже дәл беттегідей шығады
        task = _rules.build_task(rep, ch, t, i, seen, SRC / f"{slug}.py")
    if task is None:
        sys.exit("\n".join(f"{a}: {b}" for a, b in rep.errors[-3:]))
    mark = lambda s: "" if isinstance(s, _read.Raw) else (lambda r: "   [тексерілді]" if r[1] and not r[0] else "   [ҚАТЕ: " + r[0][0] + "]" if r[0] else "   [" + r[2][0] + "]" if r[2] else "")(
        _read.inspect(s) if not _lint.is_text(s) else ([], 0, []))
    print(f"\n{ch.title} · {t.title} · {v}-нұсқа\n\n{task.q}\n    {task.tex}\n")
    for i, s in enumerate(task.steps, 1):
        if s.ask:
            print(f"   ? {s.ask.q}  " + (" / ".join(str(o) for o in s.ask.opts) if s.ask.opts else f"[{s.ask.key.kind}: {s.ask.key.a}]"))
        print(f"{i}. {s.h}")
        for ln in s.lines:
            ln = ln if isinstance(ln, str) else _rules.T(ln)
            print(f"      {ln}{mark(ln)}")
        if s.why:
            print(f"   Неге? {s.why}")
    ans, _ = _rules.answer(task)
    print("\nЖауабы: " + " | ".join(ans))
    for key in task.keys:
        d, good, bad = _rules.pack(key)
        print(f"   кілт {key.label or ''} {json.dumps(d, ensure_ascii=False)}\n      қабылданады: {good}\n      қайтарылады: {bad}")
    rep = _rules.Report(slug)
    _rules.check_task(rep, f"{slug}.{tid}, {v}-нұсқа", task)
    for a, b in rep.errors:
        print(f"ҚАТЕ {a}: {b}")


# ---------------------------------------------------------------- негізгі
def main():
    ap = argparse.ArgumentParser(description="«Есеп талдау» бөлімін жинау", epilog="Нұсқаулық: docs/MATH-TALDAU.md")
    ap.add_argument("--only", nargs="+", metavar="SLUG", help="тек осы тарау(лар): хаб пен сабақтарға тиіспейді")
    ap.add_argument("--fast", action="store_true", help=f"алғашқы {FAST} нұсқа, ештеңе жазылмайды")
    ap.add_argument("--check", action="store_true", help="қайта есептеп, тексеріп, дискідегімен салыстыру; ештеңе жазылмайды")
    ap.add_argument("--hub", action="store_true", help="тек хаб, сабақ сілтемелері мен санақ")
    ap.add_argument("--show", metavar="SLUG.TYPE[:V]", help="бір есептің толық талдауын экранға басу")
    ap.add_argument("--force", action="store_true", help="коды өзгермеген тарауды да қайта жинау")
    ap.add_argument("--jobs", type=int, default=0, help="процесс саны (әдепкіде 4-тен аспайды)")
    o = ap.parse_args()
    if o.show:
        return show(o.show)
    if o.hub:
        hub(quiet=False)
        return 0
    have = sources()
    slugs = o.only or list(have)
    lost = [s for s in slugs if s not in have and not (SRC / f"{s}.py").exists()]
    if lost:
        sys.exit(f"tools/math_taldau/{lost[0]}.py жоқ; бар тараулар: {', '.join(have) or 'бірде-біреуі'}")
    todo = []
    for s in slugs:
        fresh = data_path(s).exists() and (MATH / f"taldau-{s}.html").exists() and read_data(s)[0] == src_hash(s)
        if o.check or o.fast or o.force or o.only or not fresh:
            todo.append(s)
    count, bad, t0 = FAST if o.fast else VARIANTS, 0, time.time()
    jobs = o.jobs or min(4, os.cpu_count() or 1, max(1, len(todo)))
    with concurrent.futures.ProcessPoolExecutor(max_workers=jobs) as ex:
        for res in map(json.loads, ex.map(work, [(s, count) for s in todo])):
            slug, st = res["slug"], res["stats"]
            bad += bool(res["errors"])
            size = len(data_text(slug, res["data"]).encode()) if res["data"] else 0
            print(f"{slug}: {'ҚАТЕ ' + str(len(res['errors'])) if res['errors'] else 'дұрыс'}, {st.get('task', 0)} есеп, {res['keys']} кілт, {res['tex']} формула, "
                  f"{st.get('eq', 0)} теңдік есептеліп тексерілді ({st.get('skip', 0)} бөлік оқылмады), {size // 1000} КБ, {res['sec']} с")
            report(res)
            if res["errors"] or o.fast:
                continue
            if size > SIZE_LIMIT:
                print(f"  ескерту {slug}: дерек {size // 1000} КБ, шегі шамамен {SIZE_LIMIT // 1000} КБ: ұзын мәтінді tx() үлгісімен жаз, сонда қайталанбайды")
            meta = json.loads(res["meta"])
            data = json.loads(res["data"])
            data["order"] = meta["order"]
            text = data_text(slug, json.dumps(data, ensure_ascii=False, separators=(",", ":")))
            page, path = chapter_page(meta, res["mathml"]), MATH / f"taldau-{slug}.html"
            if o.check:
                old = data_path(slug).read_text(encoding="utf-8") if data_path(slug).exists() else ""
                if unhash(old) != unhash(text) or not path.exists() or path.read_text(encoding="utf-8") != page:
                    print(f"  ҚАТЕ {slug}: дискідегі файл ескірген: python3 tools/math_taldau_build.py --only {slug}")
                    bad += 1
                continue
            save(data_path(slug), text)
            write_page(path, page)
            print(f"  жазылды: math/taldau-{slug}.html, assets/data/math-taldau-{slug}.js")
    if o.check and not o.only:
        old = {p.stem[len("math-taldau-"):] for p in DATA.glob("math-taldau-*.js")} - set(have)
        if old:
            print(f"ҚАТЕ: бастапқы коды жоқ дерек файлы: {', '.join(sorted(old))}")
            bad += 1
    elif not o.check and not o.only and not o.fast:
        hub(quiet=False)
    print(f"{len(todo)} тарау, {time.time() - t0:.0f} с" + (f", қатесі бар: {bad}" if bad else ", қате жоқ") + ("" if o.fast or o.check else f"; өзгермегені: {len(slugs) - len(todo)}" if len(slugs) > len(todo) else ""))
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
