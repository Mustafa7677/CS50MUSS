# © 2026 AO17 командасы. All Rights Reserved.
"""AO17 академияларының бірыңғай тізімі (registry): барлық академия бір жерде.

Дерек көзі - басты беттің академия карталары: қолмен жазылған алты негізгі академия (index.html, #academies) және
құрастырылатын блок (academies.cards_html(): технология, дағды, кәсіби IT, ағылшын тіліндегі, университет студентіне,
болашақ, нарық және 8D академиялары). Осы тізімнен:
  * academies.html - барлық академияның каталогы: алты бағытқа топталған 35 карта, іздеу, бағыт және «кімге арналған»
    сүзгісі (<!-- build:academy-catalog -->);
  * site(), more() - сайт іздеуі, курс мәзірі және компас үшін дерек: assets/js/ao-catalog.js (platform_catalog.py);
  * басты беттегі академия саны (<!--n:academies-->) - осы тізімнің ұзындығымен бірдей болуы тексеріледі;
  * жабық платформаның каталогы (assets/js/ao-catalog.js) мен осы тізім салыстырылады: мұғалім тапсырма ете алатын әр
    академия тізімде бар болуы керек.
Бір академия қосылса, оны басты беттің блогына қосу жеткілікті: каталог беті, сандар мен тексеріс өзі жаңарады.
"""
import html
import json
import re
from pathlib import Path

import academies as AC

E = html.escape
ICONS = json.loads((Path(__file__).parent / "data" / "wing_icons.json").read_text(encoding="utf-8"))   # Lucide (ISC)

# Санаттар: басты беттегі блоктың id-і -> (кілт, атауы). «core» - басты беттегі қолмен жазылған алты карта.
GROUPS = [
    ("core", "Негізгі академиялар", None),
    ("tech", "Технология академиялары", "tech-academies"),
    ("skill", "Дағды академиялары", "skill-academies"),
    ("pro", "Кәсіби IT академиялары", "pro-academies"),
    ("intl", "Ағылшын тіліндегі академия", "intl-academies"),
    ("uni", "Университет студентіне", "session-academies"),
    ("future", "Болашақ академиялары", "future-academies"),
    ("market", "Нарық академиялары", "market-academies"),
    ("d8", "8D академиясы", "d8-academies"),
]
GROUP_NAME = {k: n for k, n, _ in GROUPS}

# Алты бағыт (academies.html, іздеу, курс мәзірі): (кілт, атауы, мысалдар). Әр академияның бағыты - DIRECTION_OF_ID
# (редакциялық топтау), бағыттың белгішесі - DIRECTION_ICON (Lucide).
DIRECTIONS = [
    ("edu", "Білім", "математика, ағылшын, бағдарламалау"),
    ("tech", "Технология", "AI, инженерия, киберқауіпсіздік"),
    ("prof", "Кәсіп", "бизнес, дизайн, мансап"),
    ("uni", "Университет", "емтихан, сессия, кәсіби IT"),
    ("future", "Болашақ", "робототехника, AGI, кванттық"),
    ("money", "Қаржы", "қаржылық сауаттылық, нарық"),
]
DIRECTION_ICON = {"edu": "graduation-cap", "tech": "cpu", "prof": "briefcase", "uni": "landmark", "future": "orbit", "money": "coins"}
DIRECTION_OF_ID = {
    "programming": "edu", "en": "edu", "math": "edu", "cs": "edu", "ielts": "edu", "sat": "edu", "research": "edu", "waves": "edu", "ailit": "edu",
    "ai": "tech", "software": "tech", "security": "tech", "data": "tech", "cloud": "tech", "gamedev": "tech", "engineering": "tech",
    "career": "prof", "business": "prof", "global": "prof", "design": "prof",
    "codeexam": "uni", "session": "uni", "automation": "uni", "mobile": "uni", "qa": "uni", "se": "uni", "is": "uni",
    "world": "future", "agi": "future", "robotics": "future", "quantum": "future", "future": "future",
    "finance": "money", "trading": "money", "stocks": "money",
}
# Бұрынғы сегіз бағыттың кілттері (ескі сілтемелер ?g=core): жаңа бағытқа апарады.
OLD_DIRECTION = {"core": "edu", "skill": "prof", "pro": "uni", "intl": "uni", "market": "money", "d8": "uni"}


def directed(index_text):
    """entries() + әр академияның бағыты («g» - алты бағыттың бірі)."""
    return [dict(e, g=DIRECTION_OF_ID.get(e["id"], "edu")) for e in entries(index_text)]

# Кімге арналған: s - мектеп оқушысы, u - студент, c - маман және мансап. Редакциялық белгі, сүзгі үшін ғана.
AUDIENCE = [("s", "Мектеп оқушысына"), ("u", "Студентке"), ("c", "Маманға")]
FOR = {
    "programming": "suc", "en": "suc", "math": "su", "cs": "su", "ielts": "su", "sat": "s",
    "ai": "uc", "software": "uc", "security": "uc", "data": "uc", "cloud": "uc", "gamedev": "suc", "engineering": "uc",
    "career": "uc", "business": "c", "global": "c", "design": "uc", "research": "su", "finance": "suc", "ailit": "s",
    "automation": "c", "mobile": "uc", "qa": "c",
    "codeexam": "u", "session": "u",
    "world": "sc", "agi": "uc", "robotics": "su", "quantum": "u", "future": "su",
    "trading": "uc", "stocks": "uc",
    "waves": "s", "se": "u", "is": "u",
}

# Академиялар оқиғасы (#academies) мен қолмен жазылған негізгі карталар тұратын бет: басты беттен «Платформа туралы» бетіне көшті.
SOURCE = "platform.html"

CARD = re.compile(r'<a class="ac-card[^"]*"[^>]*>.*?</a>', re.S)
MARK = re.compile(r"<!--n:[A-Za-z_]+-->(.*?)<!--/n-->", re.S)


def _attr(tag, name):
    m = re.search(rf'\s{name}="([^"]*)"', tag)
    return html.unescape(m.group(1)) if m else ""


def _span(card, cls):
    m = re.search(rf'<span class="{cls}">(.*?)</span>\s*(?=<span|</a>)', card, re.S)
    return m.group(1).strip() if m else ""


def _text(s):
    return html.unescape(re.sub(r"<[^>]+>", "", MARK.sub(r"\1", s))).strip()


def _id(href):
    """Академияның қысқа id-і (каталогтағы id-мен бірдей): academy/<id>/index.html, en/, math/, programming.html."""
    if href.startswith("academy/") and href.endswith("/index.html") and href.count("/") == 2:
        return href.split("/")[1]
    return {"programming.html": "programming", "en/": "en", "math/": "math", "academy/index.html": "cs"}.get(href, href)


def _parse(chunk, group):
    out = []
    for card in CARD.findall(chunk):
        tag = card[:card.index(">") + 1]
        href = _attr(tag, "href")
        style = _attr(tag, "style")
        a = re.search(r"--a:(#[0-9a-fA-F]{3,8})", style)
        a2 = re.search(r"--a2:(#[0-9a-fA-F]{3,8})", style)
        ico = re.search(r'<svg class="ac-ico"[^>]*>(.*?)</svg>', card, re.S)
        out.append({
            "id": _id(href), "g": group, "href": href,
            "kk": _text(_span(card, "ac-name")), "en": _text(_span(card, "ac-en")),
            "desc": _text(_span(card, "ac-desc")), "facts": _span(card, "ac-facts"),
            "a": a.group(1) if a else "#7cc4ff", "a2": a2.group(1) if a2 else "#1d6fd1",
            "icon": ico.group(1) if ico else "", "portal": _attr(tag, "data-portal"),
        })
    return out


def entries(index_text):
    """Барлық академия басты беттегі ретімен. index_text - index.html-дің мәтіні (қолмен жазылған карталар осында)."""
    core = re.sub(r"<!-- build:tech-academies -->.*?<!-- /build:tech-academies -->", "", index_text, flags=re.S)
    m = re.search(r'<section[^>]*id="academies".*?(?=<!-- build:tech-academies -->)', core + "<!-- build:tech-academies -->", re.S)
    out = _parse(m.group(0) if m else "", "core")
    block = AC.cards_html("")
    starts = [(block.find(f'id="{bid}"'), key) for key, _, bid in GROUPS if bid]
    starts = sorted((i, k) for i, k in starts if i >= 0)
    for n, (i, key) in enumerate(starts):
        end = starts[n + 1][0] if n + 1 < len(starts) else len(block)
        out += _parse(block[i:end], key)
    return out


def validate(index_text, catalog_ids=()):
    errs = []
    ents = entries(index_text)
    ids = [e["id"] for e in ents]
    if len(ents) != AC.home_marker(index_text):
        errs.append(f"registry: {len(ents)} академия, басты бетте {AC.home_marker(index_text)} карта")
    if len(ids) != len(set(ids)):
        errs.append(f"registry: академия id қайталанады: {sorted({i for i in ids if ids.count(i) > 1})}")
    for e in ents:
        w = f"registry: {e['id']}"
        if not re.fullmatch(r"[a-z0-9-]{1,32}", e["id"]):
            errs.append(f"{w}: id жарамсыз ({e['href']})")
        if not e["kk"] or not e["desc"]:
            errs.append(f"{w}: атауы не сипаттамасы жоқ")
        if e["id"] not in FOR:
            errs.append(f"{w}: «кімге арналған» белгісі жоқ (registry.FOR)")
        if DIRECTION_OF_ID.get(e["id"]) not in {k for k, _, _ in DIRECTIONS}:
            errs.append(f"{w}: бағыты жоқ (registry.DIRECTION_OF_ID)")
        target = e["href"] + ("index.html" if e["href"].endswith("/") else "")
        if not (AC.ROOT / target).exists():
            errs.append(f"{w}: бет жоқ ({target})")
    for cid in catalog_ids:
        if cid not in ids:
            errs.append(f"registry: жабық платформаның каталогындағы «{cid}» академиясы тізімде жоқ")
    extra = (set(FOR) | set(DIRECTION_OF_ID)) - set(ids)
    if extra:
        errs.append(f"registry.FOR/DIRECTION_OF_ID: тізімде жоқ академиялар: {sorted(extra)}")
    return errs


# ---------------------------------------------------------------- дерек: іздеу, мәзір, компас, каталог
def ico(name, cls="acat-i"):
    return f'<svg class="{cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">{ICONS[name]}</svg>'


def _spec(aid):
    for S in [*AC.skill_academies(), *AC.pro_academies(), *AC.future_academies(), *AC.market_academies(), *AC.d8_academies()]:
        if S.ID == aid:
            return S
    return None


def formats(aid):
    """Сабақтың форматтары (tools/academy/wings): (әр сабақта бар формат саны, форматы бар сабақ саны, барлық сабақ) не None.
    Дауысы дайын емес сабақта «Тыңдау» саналмайды; барлық сабақта бар формат қана айтылады, артық уәде жоқ."""
    import wingkit as WK
    S = _spec(aid)
    if not S:
        return None
    W = WK.load(aid)
    per = [len(WK.WINGS) - (0 if any(WK.audio_of(aid, L["id"], W[L["id"]]).values()) else 1) for L in S.CC.LESSONS if L["id"] in W]
    if not per:
        return None
    return min(per), len(per), len(S.CC.LESSONS)


def format_text(aid):
    f = formats(aid)
    if not f:
        return ""
    k, n, total = f
    return f"{k} формат" if n == total else f"{n} сабақ {k} форматта"


def facts_text(e):
    """«<b>12</b> сабақ <b>12</b> интерактив құрал» -> ["12 сабақ", "12 құрал"]: мәтінге айналған нақты сандар."""
    parts = [_text(x) for x in re.split(r"(?=<b>)", e["facts"]) if _text(x)]
    if e["id"] == "programming":   # «7 курс» сайттың курс санымен (site_stats) шатаспасын: сол карта «7 CS курс» дейді
        parts = [re.sub(r"^(\d+) курс$", r"\1 CS курс", re.sub(r"\s+", " ", x)) for x in parts]
    return [re.sub(r"\s+", " ", x).replace("интерактив құрал", "құрал") for x in parts]


def site(index_text):
    """Барлық академия (іздеу, мәзір, компас): тізім ретімен, әр жолы бір академия."""
    out = []
    for e in directed(index_text):
        r = {"id": e["id"], "kk": e["kk"], "en": e["en"], "d": e["desc"], "g": e["g"], "h": e["href"], "a": e["a"], "a2": e["a2"], "i": e["icon"], "f": " · ".join(facts_text(e))}
        if format_text(e["id"]):
            r["w"] = format_text(e["id"])
        out.append(r)
    return out


_H1 = re.compile(r"<h1[^>]*>(.*?)</h1>", re.S)


def _h1(rel):
    m = _H1.search((AC.ROOT / rel).read_text(encoding="utf-8"))
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", m.group(1)))).strip() if m else ""


def _weeks(folder):
    fs = [p for p in (AC.ROOT / folder).glob("*.html") if "<!-- soon -->" not in p.read_text(encoding="utf-8")]
    return [f"{folder}/{p.name}" for p in sorted(fs, key=lambda p: (int((re.search(r"(\d+)", p.stem) or [0, 99])[1]), p.stem))]


def more():
    """Жабық платформаның каталогына кірмейтін жеті академияның (programming, en, math, cs, ielts, sat, session) сабақтары:
    {id: [[атауы, беті], ...]}. Атауы беттің өз <h1> тақырыбынан алынады, сондықтан ешқашан ескірмейді.
    Математикада үшінші өріс - карточка мен қанат сақталатын id (winglite.math_lessons: «precalc-1»), оны беттің атынан табу мүмкін емес."""
    pages = {"programming": [r for c in ("lectures", "python/lectures", "sql/lectures", "ai/lectures", "web/lectures", "cpp/lectures", "java/lectures") for r in _weeks(c)],
             "en": _weeks("en/lectures"), "math": _weeks("math/lectures")}
    pages["cs"] = sorted(p.relative_to(AC.ROOT).as_posix() for d in "msc" for p in (AC.ROOT / "academy").glob(f"{d}[0-9][0-9]/*.html") if p.stem != "index")
    pages["cs"].sort(key=lambda r: ("mcs".index(r.split("/")[1][0]), r))
    for a in ("ielts", "sat", "session"):
        ps = [p.name for p in sorted((AC.ROOT / "academy" / a).glob("*.html")) if p.stem != "index"]
        pages[a] = [f"academy/{a}/{n}" for n in sorted(ps, key=lambda n: (not n.startswith("lesson-"), n))]
    return {a: [[t, r, *([_math_id(r)] if a == "math" else [])] for r in rs for t in [_h1(r)] if t] for a, rs in pages.items()}


def _math_id(rel):
    import math_plan as MP
    slug = re.search(r'data-msubj="(\w+)"', (AC.ROOT / rel).read_text(encoding="utf-8")).group(1)
    return f"{slug}-{MP.locate(int(re.search(r'week-(\d+)', rel).group(1)))[1] + 1}"


# ---------------------------------------------------------------- каталог беті
def card_html(e, prefix=""):
    """Бір академияның картасы: белгіше, атауы, нақты сандар (сабақ, құрал, дайын формат), осы құрылғыдағы прогресс."""
    name = next(n for k, n, _ in DIRECTIONS if k == e["g"])
    q = " ".join([e["kk"], e["en"], e["desc"], name]).lower()
    portal = f' data-portal="{E(e["portal"])}"' if e["portal"] else ""
    # академияның өз саны <b> ішінде (platform.html карталарындағыдай), сан сөзінен бөлінбейді
    facts = "".join("<span>" + re.sub(r"(\d+) ", "<b>\\1</b>\u00a0", E(x), count=1) + "</span>" for x in facts_text(e))
    fmt = format_text(e["id"])
    return f'''        <li><a class="acat-card" href="{prefix}{E(e["href"])}"{portal} style="--a:{e["a"]};--a2:{e["a2"]}" data-id="{E(e["id"])}" data-g="{e["g"]}" data-for="{FOR.get(e["id"], "")}" data-q="{E(q)}">
          <svg class="acat-ico" viewBox="0 0 48 48" aria-hidden="true" focusable="false">{e["icon"]}</svg>
          <span class="acat-txt"><b class="acat-name">{E(e["kk"])}</b> <span class="acat-facts">{facts}</span>{f' <span class="acat-fmt">{E(fmt)}</span>' if fmt else ""} <span class="acat-prog" hidden></span></span>
        </a></li>'''


def catalog_html(index_text, prefix=""):
    """<!-- build:academy-catalog --> блогы: бір жолдық жабысқақ құрал (іздеу, алты бағыт, кімге) және барлық академия бағыт
    бойынша. Бәрі бірден көрінеді; сүзгіні assets/js/academies.js қосады. JS жоқ болса бағыттар бөлімге сілтеме болып қалады."""
    ents = directed(index_text)
    total = len(ents)
    aud = '<option value="">Бәріне</option>' + "".join(f'<option value="{k}">{E(n)}</option>' for k, n in AUDIENCE)
    dirs, sections = [], []
    for k, name, ex in DIRECTIONS:
        items = [e for e in ents if e["g"] == k]
        if not items:
            continue
        dirs.append(f'''          <a class="acat-dir" href="#acat-{k}" data-g="{k}">{ico(DIRECTION_ICON[k])}<span class="acat-dname">{E(name)}</span></a>''')
        sections.append(f'''      <section class="acat-sec" id="acat-{k}" data-g="{k}" aria-labelledby="acat-h-{k}">
        <header class="acat-sh">{ico(DIRECTION_ICON[k])}
          <h2 id="acat-h-{k}">{E(name)}</h2>
          <p class="acat-sub"><span class="acat-n">{len(items)} академия</span> <span class="acat-ex">{E(ex)}</span></p>
        </header>
        <ul class="acat-grid">
{chr(10).join(card_html(e, prefix) for e in items)}
        </ul>
      </section>''')
    return f'''<!-- build:academy-catalog -->
      <div class="acat-tools" role="search" aria-label="Академиялар каталогы">
        <label class="acat-search">{ico("search")}<span class="sr-only">Академияны іздеу</span><input id="acat-q" type="search" placeholder="Іздеу" autocomplete="off" enterkeyhint="search"></label>
        <nav class="acat-dirs" aria-label="Бағыттар">
          <button type="button" class="acat-all" data-g="all" aria-pressed="true">Бәрі</button>
{chr(10).join(dirs)}
        </nav>
        <label class="acat-aud">{ico("users")}<span class="acat-audl" aria-hidden="true">Кімге</span><select id="acat-for" aria-label="Кімге арналған">{aud}</select></label>
      </div>
      <p class="acat-count" role="status"><b id="acat-shown">{total}</b> <span id="acat-lbl">академия</span></p>
      <div class="acat-empty" hidden></div>
{chr(10).join(sections)}
      <!-- /build:academy-catalog -->'''
