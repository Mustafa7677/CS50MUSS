# © 2026 AO17 командасы. All Rights Reserved.
"""AO17 академияларының бірыңғай тізімі (registry): барлық академия бір жерде.

Дерек көзі - басты беттің академия карталары: қолмен жазылған алты негізгі академия (index.html, #academies) және
құрастырылатын блок (academies.cards_html(): технология, дағды, кәсіби IT, ағылшын тіліндегі, университет студентіне,
болашақ, нарық және 8D академиялары). Осы тізімнен:
  * academies.html - барлық академияның каталогы: іздеу, санат және «кімге арналған» сүзгісі (<!-- build:academy-catalog -->);
  * басты беттегі академия саны (<!--n:academies-->) - осы тізімнің ұзындығымен бірдей болуы тексеріледі;
  * жабық платформаның каталогы (assets/js/ao-catalog.js) мен осы тізім салыстырылады: мұғалім тапсырма ете алатын әр
    академия тізімде бар болуы керек.
Бір академия қосылса, оны басты беттің блогына қосу жеткілікті: каталог беті, сандар мен тексеріс өзі жаңарады.
"""
import html
import re

import academies as AC

E = html.escape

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

# Каталогтағы бағыттар (academies.html): сегіз бағыт. Басты беттегі блоктар осы бағыттарға түседі; «intl» (Code Exam
# Academy, ағылшын тілінде) «Университет» бағытына қосылады. Кілттер мекенжайда сақталады (?g=tech), сондықтан ескі кілттер қалады.
DIRECTIONS = [
    ("core", "Негізгі білім"),
    ("tech", "Технология"),
    ("skill", "Кәсіби дағдылар"),
    ("pro", "Кәсіби IT"),
    ("uni", "Университет"),
    ("future", "Болашақ технологиялары"),
    ("market", "Қаржы және нарық"),
    ("d8", "8D білім беру"),
]
DIRECTION_OF = {"intl": "uni"}

# Кімге арналған: s - мектеп оқушысы, u - студент, c - маман және мансап. Редакциялық белгі, сүзгі үшін ғана.
AUDIENCE = [("s", "Мектеп оқушысына"), ("u", "Студентке"), ("c", "Мансап пен маманға")]
FOR = {
    "programming": "suc", "en": "suc", "math": "su", "cs": "su", "ielts": "su", "sat": "s",
    "ai": "uc", "software": "uc", "security": "uc", "data": "uc", "cloud": "uc", "gamedev": "suc", "engineering": "uc",
    "career": "uc", "business": "c", "global": "c", "design": "uc", "research": "su", "finance": "suc",
    "automation": "c", "mobile": "uc", "qa": "c",
    "codeexam": "u", "session": "u",
    "world": "sc", "agi": "uc", "robotics": "su", "quantum": "u", "future": "su",
    "trading": "uc", "stocks": "uc",
    "waves": "s", "se": "u", "is": "u",
}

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
        target = e["href"] + ("index.html" if e["href"].endswith("/") else "")
        if not (AC.ROOT / target).exists():
            errs.append(f"{w}: бет жоқ ({target})")
    for cid in catalog_ids:
        if cid not in ids:
            errs.append(f"registry: жабық платформаның каталогындағы «{cid}» академиясы тізімде жоқ")
    extra = set(FOR) - set(ids)
    if extra:
        errs.append(f"registry.FOR: тізімде жоқ академиялар: {sorted(extra)}")
    return errs


def catalog_html(index_text, prefix=""):
    """<!-- build:academy-catalog --> блогы: іздеу, сүзгілер және барлық академияның картасы (JS-сіз де толық тізім көрінеді)."""
    ents = [dict(e, g=DIRECTION_OF.get(e["g"], e["g"])) for e in entries(index_text)]
    counts = {k: sum(1 for e in ents if e["g"] == k) for k, _ in DIRECTIONS}
    chips = [f'<button type="button" class="acat-chip on" data-g="" aria-pressed="true">Барлығы <span>{len(ents)}</span></button>']
    chips += [f'<button type="button" class="acat-chip" data-g="{k}" aria-pressed="false">{E(n)} <span>{counts[k]}</span></button>'
              for k, n in DIRECTIONS if counts[k]]
    aud = ['<button type="button" class="acat-chip on" data-for="" aria-pressed="true">Кез келген оқырман</button>']
    aud += [f'<button type="button" class="acat-chip" data-for="{k}" aria-pressed="false">{E(n)}</button>' for k, n in AUDIENCE]
    sections = []
    for k, name in DIRECTIONS:
        items = [e for e in ents if e["g"] == k]
        if not items:
            continue
        cards = []
        for i, e in enumerate(items):
            q = " ".join([e["kk"], e["en"], e["desc"], name]).lower()
            portal = f' data-portal="{E(e["portal"])}"' if e["portal"] else ""
            cards.append(f'''        <a class="ac-card acat-card" href="{prefix}{E(e["href"])}"{portal} style="--a:{e["a"]};--a2:{e["a2"]};--i:{i}" data-id="{E(e["id"])}" data-g="{k}" data-for="{FOR.get(e["id"], "")}" data-q="{E(q)}">
          <svg class="ac-ico" viewBox="0 0 48 48" aria-hidden="true">{e["icon"]}</svg>
          <span class="ac-name">{E(e["kk"])}</span>
          <span class="ac-en">{E(e["en"])}</span>
          <span class="ac-desc">{E(e["desc"])}</span>
          <span class="ac-facts">{e["facts"]}</span>
          <span class="acat-prog" hidden></span>
          <span class="ac-go">Академияға кіру</span>
        </a>''')
        sections.append(f'''      <section class="acat-sec" data-g="{k}" aria-labelledby="acat-{k}">
        <h2 id="acat-{k}">{E(name)} <span class="acat-n">{len(items)}</span></h2>
        <div class="acat-grid">
{chr(10).join(cards)}
        </div>
      </section>''')
    return f'''<!-- build:academy-catalog -->
      <div class="acat-tools" role="search">
        <label class="acat-search"><span class="sr-only">Академияны іздеу</span><span aria-hidden="true">⌕</span><input id="acat-q" type="search" placeholder="Іздеу: Python, IELTS, роботтар, бизнес..." autocomplete="off"></label>
        <div class="acat-chips" role="group" aria-label="Санат">{"".join(chips)}</div>
        <div class="acat-chips acat-for" role="group" aria-label="Кімге арналған">{"".join(aud)}</div>
        <p class="acat-count" aria-live="polite"><b id="acat-shown">{len(ents)}</b> академия көрсетілген</p>
      </div>
      <p class="acat-empty" hidden>Ештеңе табылмады. Басқа сөзбен іздеп көріңіз не сүзгіні алып тастаңыз.</p>
{chr(10).join(sections)}
      <!-- /build:academy-catalog -->'''
