# © 2026 AO17 командасы. All Rights Reserved.
"""AO17 академияларының бірыңғай тізімі (registry): барлық академия бір жерде.

Дерек көзі: өз генераторы жоқ алты негізгі академия - data/core_academies.json (сандары <!--n:...--> белгісінде, оларды build.py
толтырады), қалғаны - academies.blocks() (технология, дағды, кәсіби IT, ағылшын тіліндегі, университет студентіне, болашақ, нарық
және 8D академиялары). Осы тізімнен:
  * academies.html - барлық академияның каталогы: алты бағытқа топталған 35 карта, іздеу, бағыт және «кімге арналған»
    сүзгісі (<!-- build:academy-catalog -->);
  * site(), more() - сайт іздеуі, курс мәзірі және компас үшін дерек: assets/js/ao-catalog.js (platform_catalog.py);
  * беттердегі академия саны (<!--n:academies-->) - осы тізімнің ұзындығы (build.py flat_stats);
  * жабық платформаның каталогы (assets/js/ao-catalog.js) мен осы тізім салыстырылады: мұғалім тапсырма ете алатын әр
    академия тізімде бар болуы керек.
Академия қосылса, оны academies.blocks() тізіміне қосу жеткілікті: каталог беті, сандар мен тексеріс өзі жаңарады.
"""
import functools
import html
import json
import re
from pathlib import Path

import academies as AC

E = html.escape
ICONS = json.loads((Path(__file__).parent / "data" / "wing_icons.json").read_text(encoding="utf-8"))   # Lucide (ISC)

# Құрылу топтары (academies.blocks() кілттері): түсірілімде қақпалардың топ атауы болып шығады (tools/make_film.py)
CORE = Path(__file__).parent / "data" / "core_academies.json"
GROUP_NAME = {"core": "Негізгі академиялар", "tech": "Технология академиялары", "skill": "Дағды академиялары",
              "pro": "Кәсіби IT академиялары", "intl": "Ағылшын тіліндегі академия", "uni": "Университет студентіне",
              "future": "Болашақ академиялары", "market": "Нарық: трейдинг және акциялар", "d8": "8D академиясы"}

# Алты бағыт (academies.html, іздеу, курс мәзірі): (кілт, атауы, мысалдар). Әр академияның бағыты - DIRECTION_OF_ID
# (редакциялық топтау), бағыттың белгішесі - DIRECTION_ICON (Lucide).
DIRECTIONS = [
    ("edu", "Білім", "математика, ағылшын, бағдарламалау"),
    ("tech", "Технология", "AI, инженерия, киберқауіпсіздік"),
    ("prof", "Кәсіп", "бизнес, дизайн, мансап"),
    ("uni", "Университет", "емтихан, сессия, кәсіби IT"),
    ("future", "Болашақ", "робототехника, AGI, кванттық есептеу"),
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


def directed():
    """entries() + әр академияның бағыты («g» - алты бағыттың бірі)."""
    return [dict(e, g=DIRECTION_OF_ID.get(e["id"], "edu")) for e in entries()]

# Кімге арналған: s - мектеп оқушысы, u - студент, c - маман және мансап. Редакциялық белгі, сүзгі үшін ғана.
AUDIENCE = [("s", "Оқушыға"), ("u", "Студентке"), ("c", "Маманға")]
TAG = {"s": "Мектеп", "u": "Студент", "c": "Маман"}   # картадағы қысқа белгі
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

# «Не істей аласың»: каталог картасының бір сөйлемі. Академияның өз мәтінінен қысқартылған (карта сипаттамасы, LEDE, OUTCOME),
# сондықтан мұнда академияда жоқ уәде берілмейді. Академияның мәтіні өзгерсе, осы жолды да қарап шық.
CAN = {
    "programming": "Алгоритмнен веб пен жасанды интеллектке дейін код жазасың.",
    "en": "Ағылшынша нөлден бастап оқып, жазып, тыңдап, сөйлеп үйренесің.",
    "math": "Сандар мен бөлуден бастап жоғары математикаға дейін есеп шығарасың.",
    "cs": "Компьютер ғылымын логика мен алгоритмнен зерттеуге дейін меңгересің.",
    "ielts": "Тыңдау, оқу, жазу және айтуды емтихан форматында жаттықтырасың.",
    "sat": "Математика мен мәтін бөліміне қазақша түсіндірмемен дайындаласың.",
    "ai": "Нейрон желісін өз қолыңмен баптап, моделіңді адал бағалайсың.",
    "software": "Сервері, дерекқоры мен тесттері бар веб-қосымша жасайсың.",
    "security": "Шабуылшының көзімен қарап, веб пен желіні қорғауды үйренесің.",
    "data": "SQL сұрауын жазып, шешімді болжамға емес, дерекке сүйеніп қабылдайсың.",
    "cloud": "Сервисті іске қосып, жүктеме өскенде де тоқтатпай ұстайсың.",
    "gamedev": "Физикасы мен жау логикасы бар өз ойыныңның прототипін жасайсың.",
    "engineering": "Датчиктен моторға дейінгі басқару жүйесін өзің құрасың.",
    "career": "Түйіндеме мен портфолио жасап, жұмыс сұхбатына дайындаласың.",
    "business": "Идеяңды клиентпен тексеріп, қаржы жоспары мен питч дайындайсың.",
    "global": "Қашықтан жұмысқа, фрилансқа не шетелде оқуға дайындаласың.",
    "design": "Түсін, қарпін, торын өзің таңдап, бәріне түсінікті интерфейс жасайсың.",
    "research": "Зерттеу сұрағынан аннотацияға дейін ғылыми жобаңды өзің жасайсың.",
    "finance": "Бюджет құрасың, несиенің нақты бағасын есептейсің, алаяқты танисың.",
    "ailit": "ЖИ-ді қауіпсіз әрі адал қолданасың, жауабын өзің тексересің.",
    "automation": "Қайталанатын жұмысты картаға түсіріп, нені автоматтандыруды шешесің.",
    "mobile": "Android мен iOS-қа бір кодтан қосымша құрасың.",
    "qa": "Аз тестпен көп ақау табуды үйреніп, баг-репорт жазасың.",
    "codeexam": "C++ не Java емтиханына нөлден дайындаласың. Сабақтар ағылшынша.",
    "session": "Уақытпен сынақ тапсырып, рубежка мен сессияға дайындаласың.",
    "world": "Банк, IT компания және аурухана миссияларында шешім қабылдайсың.",
    "agi": "Нейрон желісін браузерде үйретіп, тәжірибеден адал қорытынды шығарасың.",
    "robotics": "Симулятордағы роботты басқарасың: сенсор, мотор, қол, жол табу.",
    "quantum": "Симуляторда кубитті бұрып, кванттық тізбек пен кілт құрасың.",
    "future": "Көлік, энергия, ғарыш және экология модельдерінде шешім қабылдайсың.",
    "trading": "График оқып, тәуекел есептеуді ойын ақшасымен үйренесің.",
    "stocks": "Акция, дивиденд пен әртараптандыруды шартты сандармен есептейсің.",
    "waves": "Толқын мен дыбысты көріп, естіп, есептеп, кодын өзің түзейсің.",
    "se": "Big-O, хэш-кесте, тестілеу және Scrum-ды кодпен, есеппен меңгересің.",
    "is": "SQL, нормализация, желі және кезек теориясын есеппен меңгересің.",
}

MARK = re.compile(r"<!--n:[A-Za-z_]+-->(.*?)<!--/n-->", re.S)


def _text(s):
    return html.unescape(re.sub(r"<[^>]+>", "", MARK.sub(r"\1", s))).strip()


def _id(href):
    """Беттің академиясы (каталогтағы id-мен бірдей): academy/<id>/index.html, en/, math/, programming.html."""
    if href.startswith("academy/") and href.endswith("/index.html") and href.count("/") == 2:
        return href.split("/")[1]
    return {"programming.html": "programming", "en/": "en", "math/": "math", "academy/index.html": "cs"}.get(href, href)


def entries():
    """Барлық академия, ретімен: алты негізгі, сосын academies.blocks(). «g» - құрылу тобы, «facts» - нақты сандар (<b> белгісімен)."""
    core = json.loads(CORE.read_text(encoding="utf-8"))
    return [dict(e, g=g, portal=e.get("portal", "")) for g, cards in [("core", core), *AC.blocks()] for e in cards]


def validate(catalog_ids=()):
    errs = []
    ents = entries()
    ids = [e["id"] for e in ents]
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
        if not 30 <= len(CAN.get(e["id"], "")) <= 76:
            errs.append(f"{w}: «не істей аласың» жолы жоқ не тым ұзын (registry.CAN)")
        if e["id"] == "sat" and facts_text(e)[0] != f"{sat_labs()} зертхана":
            errs.append(f"{w}: картада «{facts_text(e)[0]}», ал зертханасы {sat_labs()} ({CORE.name})")
        target = e["href"] + ("index.html" if e["href"].endswith("/") else "")
        if not (AC.ROOT / target).exists():
            errs.append(f"{w}: бет жоқ ({target})")
    for cid in catalog_ids:
        if cid not in ids:
            errs.append(f"registry: жабық платформаның каталогындағы «{cid}» академиясы тізімде жоқ")
    extra = (set(FOR) | set(DIRECTION_OF_ID) | set(CAN)) - set(ids)
    if extra:
        errs.append(f"registry.FOR/DIRECTION_OF_ID/CAN: тізімде жоқ академиялар: {sorted(extra)}")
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


def full(aid):
    """Барлық сабағы барлық форматта (WK.WINGS) дайын академия: каталогтың «Барлық форматы бар» сүзгісі."""
    import wingkit as WK
    f = formats(aid)
    return bool(f) and f[0] == len(WK.WINGS) and f[1] == f[2]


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


def site():
    """Барлық академия (іздеу, мәзір, компас): тізім ретімен, әр жолы бір академия."""
    out = []
    for e in directed():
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


@functools.lru_cache(None)
def _lessons():
    """Каталогқа кірмейтін жеті академияның сабақ беттері: {id: [бет, ...]} (more, closed)."""
    pages = {"programming": [r for c in ("lectures", "python/lectures", "sql/lectures", "ai/lectures", "web/lectures", "cpp/lectures", "java/lectures") for r in _weeks(c)],
             "en": _weeks("en/lectures"), "math": _weeks("math/lectures")}
    pages["cs"] = sorted(p.relative_to(AC.ROOT).as_posix() for d in "msc" for p in (AC.ROOT / "academy").glob(f"{d}[0-9][0-9]/*.html") if p.stem != "index")
    pages["cs"].sort(key=lambda r: ("mcs".index(r.split("/")[1][0]), r))
    for a in ("ielts", "sat", "session"):
        ps = [p.name for p in sorted((AC.ROOT / "academy" / a).glob("*.html")) if p.stem != "index"]
        pages[a] = [f"academy/{a}/{n}" for n in sorted(ps, key=lambda n: (not n.startswith("lesson-"), n))]
    return pages


def sat_labs():
    """Digital SAT зертханаларының саны: сабақ (lesson-*) та, емтихан да емес беттер."""
    return sum(1 for r in _lessons()["sat"] if not re.search(r"/(lesson-[^/]*|exam)\.html$", r))


def closed():
    """Сабағы кіруді талап ететін академиялар: tools/gate.py page_rule сабақ беттерінің бәрін жабық десе. Қолмен жазылмайды:
    қақпаның ережесі өзгерсе, «кіру керек» белгісі өзі жоғалады. Қалған академиялардың сабағы - хабтың өз қалтасы мен ашық 3D зертхана."""
    return {a for a, rs in _lessons().items() if rs and all(AC.gated(r) for r in rs)}


def more():
    """Жабық платформаның каталогына кірмейтін жеті академияның (programming, en, math, cs, ielts, sat, session) сабақтары:
    {id: [[атауы, беті], ...]}. Атауы беттің өз <h1> тақырыбынан алынады, сондықтан ешқашан ескірмейді.
    Математикада үшінші өріс - карточка мен қанат сақталатын id (winglite.math_lessons: «precalc-1»), оны беттің атынан табу мүмкін емес."""
    return {a: [[t, r, *([_math_id(r)] if a == "math" else [])] for r in rs for t in [_h1(r)] if t] for a, rs in _lessons().items()}


def _math_id(rel):
    import math_plan as MP
    slug = re.search(r'data-msubj="(\w+)"', (AC.ROOT / rel).read_text(encoding="utf-8")).group(1)
    return f"{slug}-{MP.locate(int(re.search(r'week-(\d+)', rel).group(1)))[1] + 1}"


# ---------------------------------------------------------------- каталог беті
def short(kk):
    """Академиялардың ортасында тұрған атауда «академиясы» сөзі қайталанбайды."""
    return re.sub(r" академиясы(?=:|$)", "", kk)


def card_html(e, prefix="", lock=False):
    """Бір академияның картасы. Реті әр картада бірдей, сондықтан қатар салыстырылады: атауы, нақты сандар, не істей аласың, кімге
    арналған (сабағы кіруді талап етсе - «кіру керек»), осы құрылғыдағы прогресс."""
    name = next(n for k, n, _ in DIRECTIONS if k == e["g"])
    q = " ".join([e["kk"], e["en"], e["desc"], CAN.get(e["id"], ""), name]).lower()
    portal = f' data-portal="{E(e["portal"])}"' if e["portal"] else ""
    # академияның өз саны <b> ішінде сан сөзінен бөлінбейді
    facts = "".join("<span>" + re.sub(r"(\d+) ", "<b>\\1</b>\u00a0", E(x), count=1) + "</span>" for x in facts_text(e))
    if format_text(e["id"]):
        facts += f'<span class="acat-fmt">{E(format_text(e["id"]))}</span>'
    tags = "".join(f"<span>{TAG[k]}</span>" for k in "suc" if k in FOR.get(e["id"], ""))
    return f'''        <li><a class="acat-card" href="{prefix}{E(e["href"])}"{portal} style="--a:{e["a"]};--a2:{e["a2"]}" data-id="{E(e["id"])}" data-g="{e["g"]}" data-for="{FOR.get(e["id"], "")}"{' data-full="1"' if full(e["id"]) else ""} data-q="{E(q)}">
          <svg class="acat-ico" viewBox="0 0 48 48" aria-hidden="true" focusable="false">{e["icon"]}</svg>
          <span class="acat-txt"><b class="acat-name">{E(short(e["kk"]))}</b> <span class="acat-facts">{facts}</span></span>
          <span class="acat-can">{E(CAN[e["id"]])}</span>
          <span class="acat-foot"><span class="acat-tags"><span class="sr-only">Кімге:</span>{tags}</span>{lock_html("acat-lock") if lock else ""}</span>
          <span class="acat-prog" hidden></span>
        </a></li>'''


def lock_html(cls):
    return f'<span class="{cls}">{ico("lock", "ic")}кіру керек</span>'


def catalog_html(prefix=""):
    """<!-- build:academy-catalog --> блогы: жабысқақ жолақ (іздеу, алты бағыт), оның астында сүзгі қатары (саны, кімге, форматы) және
    барлық академия бағыт бойынша. Бәрі бірден көрінеді; сүзгіні assets/js/academies.js қосады. JS жоқ болса бағыттар бөлімге сілтеме болып қалады."""
    ents = directed()
    total, shut, n8 = len(ents), closed(), sum(full(e["id"]) for e in ents)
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
{chr(10).join(card_html(e, prefix, e["id"] in shut) for e in items)}
        </ul>
      </section>''')
    return f'''<!-- build:academy-catalog -->
      <div class="acat-tools" role="search" aria-label="Академиялар каталогы">
        <label class="acat-search">{ico("search")}<span class="sr-only">Академияны іздеу</span><input id="acat-q" type="search" placeholder="Іздеу" autocomplete="off" enterkeyhint="search"></label>
        <nav class="acat-dirs" aria-label="Бағыттар">
          <button type="button" class="acat-all" data-g="all" aria-pressed="true">Бәрі</button>
{chr(10).join(dirs)}
        </nav>
      </div>
      <div class="acat-more">
        <p class="acat-count" role="status"><b id="acat-shown">{total}</b> <span id="acat-lbl">академия</span></p>
        <label class="acat-aud">{ico("users")}<span aria-hidden="true">Кімге:</span><select id="acat-for" aria-label="Кімге арналған">{aud}</select></label>
        {f'<button type="button" class="acat-full" aria-pressed="false">{ico("layers")}<span>Барлық форматы бар</span> <b>{n8}</b></button>' if n8 else ""}
      </div>
      <div class="acat-empty" hidden></div>
{chr(10).join(sections)}
      <!-- /build:academy-catalog -->'''
