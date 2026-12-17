# © 2026 AO17 командасы. All Rights Reserved.
"""Ықшам басты бет пен оның көршілері (build.py маркерлері).

  * index.html, <!-- build:home-hub -->: бренд (AO17, «Алаш бастаған білім жолы», шаңырақ), екі нұсқалы сәлем
    (жаңа қолданушы: «Бағытты таңдау» / «Академияларды шолу»; тұрақты оқушы: «Соңғы сабақ» / «Менің прогресім»,
    assets/js/home-hub.js), бес жылдам кіру (Каталог, 3D/8D, Код, Ойындар, Комикс), «Менің оқуым», «AO17 әлемі».
  * platform.html, <!-- build:platform-hub -->: «Платформа туралы» - Алаш тарихы, философия, команда, серіктестер,
    статистика сілтемелері, алты бағыт (registry DIRECTIONS), ұсынылатын академиялар, жаңалықтар мен афиша.
  * world.html, <!-- build:world-hub -->: «AO17 әлемі» - AO17 CS комиксі мен AO17 Cinema фильмдері.
Ештеңе жойылмайды, тек өз орнына көшеді. Ойдан қосылған сан, жаңалық не батырма жоқ: әр сілтеменің беті,
әр суреттің файлы бар болуы тексеріледі (validate).
"""
import html
import math
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools" / "academy"))
import registry as RG  # noqa: E402

E = html.escape

# Ұсынылатын академиялар (registry id, кадр). Кадрлар - академия фильмдерінің суреттері (assets/img/posters/films).
RECOMMEND = [
    ("programming", "assets/img/posters/films/code.jpg"),
    ("en", "assets/img/posters/films/en.jpg"),
    ("math", "assets/img/posters/films/math.jpg"),
    ("cs", "assets/img/posters/films/cs.jpg"),
    ("ai", "assets/img/posters/films/ai.jpg"),
    ("career", "assets/img/posters/films/career.jpg"),
]

# Жаңалықтар: (күні, атауы, бір сөйлем, бет). Тек сайтқа шынымен қосылған нәрсе; жаңасы жоғарыда.
NEWS = [
    ("2026-12-17", "Промо-ролик: Шақыру жалғасады", "Алаштың 1917 жылғы оқуға шақыруынан бүгінгі AO17-ге дейін, 39 секунд.", "film/promo/"),
    ("2026-12-16", "Алты бағыт", "34 академия алты бағытқа топталды: Білім, Технология, Кәсіп, Университет, Болашақ, Қаржы.", "academies.html"),
    ("2026-12-16", "Зертхана", "3D, 8D, код редакторы, визуализация, SQL детектив және ойындар бір бетте.", "lab.html"),
    ("2026-12-16", "Оқушы кабинеті", "Мұғалім берген тапсырмалар, мерзімдер күнтізбесі және хабарламалар.", "student.html"),
    ("2026-12-15", "Академиялар каталогы", "Барлық академия бір бетте: іздеу, бағыттар және өз прогресің.", "academies.html"),
    ("2026-12-14", "8D академиясы: толқын мен дыбыс", "Толқынды 8 өлшемде көріп, дыбысты өзің құрастырасың.", "academy/waves/index.html"),
    ("2026-12-14", "8D университеті: SE және IS", "Бағдарламалық инженерия мен ақпараттық жүйелердің терең сабақтары.", "academy/se/index.html"),
    ("2026-12-13", "Комикстің жаңа кейіпкерлері", "AO17 CS курсында аптаның сұрағын Төлеген мен Қызжібек ашады.", "academy/course.html"),
]

# Афиша: фильм мен постерлер (бет, атауы, бір сөйлем, сурет, ені, биіктігі)
SHOWS = [
    ("film/promo/", "Ролик: Шақыру жалғасады", "AO17 туралы 39 секундтық бейне: жүктеп, бөлісуге болады.", "assets/video/ao17-promo-poster.jpg", 1280, 720),
    ("film/", "Фильм «Шақыру»: Алаш 1917", "AO17 қайдан басталды: қысқа фильм.", "assets/img/posters/films/alash.jpg", 640, 360),
    ("posters.html", "Афиша: постерлер мен фильмдер", "Курс постерлері мен академия фильмдері бір галереяда.", "assets/img/posters/thumb/ao17cs-3d-arch.jpg", 240, 360),
]

MONTHS = ["қаңтар", "ақпан", "наурыз", "сәуір", "мамыр", "маусым", "шілде", "тамыз", "қыркүйек", "қазан", "қараша", "желтоқсан"]
QUICK = [("academies.html?for=s", "#fcd34d", "Мектеп оқушысымын"), ("academies.html?for=u", "#7cc4ff", "Студентпін"),
         ("academies.html?for=c", "#6ee7b7", "Мамандық пен мансап"), ("platform.html#teachers", "#fda4af", "Мұғаліммін")]


def _index():
    """Академиялар оқиғасы мен қолмен жазылған негізгі карталар енді «Платформа туралы» бетінде (platform.html #academies)."""
    return (ROOT / RG.SOURCE).read_text(encoding="utf-8")


def _target(href):
    path = href.split("#")[0].split("?")[0]
    if not path:
        return None
    return ROOT / (path + "index.html" if path.endswith("/") else path)


def _kk_date(d):
    y, m, day = (int(x) for x in d.split("-"))
    return f"{day} {MONTHS[m - 1]}"


def _short(text, limit=96):
    """Сипаттаманың бірінші сөйлемі; ұзын болса сөз шекарасында қысқартылады."""
    s = re.split(r"(?<=[.!?])\s", text.strip(), maxsplit=1)[0]
    if len(s) <= limit:
        return s
    return s[:limit].rsplit(" ", 1)[0].rstrip(",;:-") + "..."


def validate():
    errs = []
    ents = {e["id"]: e for e in RG.entries(_index())}
    for aid, img in RECOMMEND:
        if aid not in ents:
            errs.append(f"home_hub: ұсынылған академия тізімде жоқ: {aid}")
        if not (ROOT / img).exists():
            errs.append(f"home_hub: сурет жоқ: {img}")
    dates = [d for d, *_ in NEWS]
    if dates != sorted(dates, reverse=True):
        errs.append("home_hub: жаңалықтар күні бойынша (жаңасы жоғарыда) тұруы керек")
    for d, title, text, href in NEWS:
        if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", d):
            errs.append(f"home_hub: жаңалықтың күні жарамсыз: {d}")
        t = _target(href)
        if t is None or not t.exists():
            errs.append(f"home_hub: жаңалықтың беті жоқ: {href}")
        if not title or not text:
            errs.append(f"home_hub: жаңалықтың атауы не мәтіні жоқ: {href}")
    for href, title, text, img, _, _ in SHOWS:
        t = _target(href)
        if t is None or not t.exists():
            errs.append(f"home_hub: афишаның беті жоқ: {href}")
        if not (ROOT / img).exists():
            errs.append(f"home_hub: сурет жоқ: {img}")
    for href in [h for h, _, _ in QUICK] + [t[0] for t in TILES] + [w[0] for w in WORLD] + [a[0] for a in ABOUT_LINKS]:
        t = _target(href)
        if t is not None and not t.exists():
            errs.append(f"home_hub: бет жоқ: {href}")
    for w in WORLD:
        if not (ROOT / w[3]).exists():
            errs.append(f"home_hub: сурет жоқ: {w[3]}")
    return errs


SHAN = ('<svg class="hh-shan" viewBox="-60 -60 120 120" aria-hidden="true" focusable="false">'
        + "".join(f'<line x1="{30 * c:.1f}" y1="{30 * s:.1f}" x2="{54 * c:.1f}" y2="{54 * s:.1f}"/>'
                  for c, s in ((math.cos(i * math.pi / 12), math.sin(i * math.pi / 12)) for i in range(24)))
        + '<circle r="28"/><path d="M-20-9H20M-20 9H20M-9-20V20M9-20V20"/></svg>')


BELL = ('<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
        '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>')

# Басты беттің жылдам кірулері (макет): бет, атауы, түсі, белгі (бір стильдегі сызық белгілер, 24×24)
TILES = [
    ("academies.html", "Каталог", "#ffd36b", '<path d="M4 5h7v6H4zM13 5h7v6h-7zM4 13h7v6H4zM13 13h7v6h-7z"/>'),
    ("lab.html#lh-d3", "3D/8D", "#7cc4ff", '<path d="M12 3 20 7.5v9L12 21l-8-4.5v-9z"/><path d="M12 12 20 7.5M12 12v9M12 12 4 7.5"/>'),
    ("playground.html", "Код", "#6ee7b7", '<path d="m8 8-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14"/>'),
    ("games.html", "Ойындар", "#fda4af", '<rect x="3" y="7" width="18" height="10" rx="5"/><path d="M8 10v4M6 12h4M15.5 11h.01M18 13h.01"/>'),
    ("academy/comics.html", "Комикс", "#c4b5fd", '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/>'),
]

# «AO17 әлемі»: (бет, атауы, бір сөйлем, сурет, ені, биіктігі)
WORLD = [
    ("world.html#ao17cs", "AO17 CS", "Комикс арқылы білім: он екі апта, әр аптаның сұрағын Төлеген мен Қызжібек ашады.", "assets/img/posters/thumb/ao17cs-w01.jpg", 240, 360),
    ("world.html#cinema", "AO17 Cinema", "Фильмдер әлемі: «Шақыру: Алаш 1917» және әр академияның қысқа фильмі.", "assets/img/posters/films/alash.jpg", 640, 360),
]

# «Платформа туралы» бетіндегі сілтемелер: Алаш тарихы, философия, команда, серіктестер, сайт статистикасы
ABOUT_LINKS = [
    ("#story", "AO17 оқиғасы", "Алаш Орда, 1917: білім жолының басы"),
    ("alash.html", "Алаш тұлғалары", "Білім жолын бастаған адамдар"),
    ("team.html", "Команда", "Платформаны жасаған бес адам"),
    ("partners.html", "Серіктестер", "Серіктестер мен инвесторларға"),
    ("metrics.html", "Сайт статистикасы", "Сабақтар, тесттер, қолдану сандары"),
    ("#teachers", "Мұғалімдерге", "Сынып, тапсырма, нәтиже"),
]


def _tile(prefix, href, name, color, icon):
    return (f'<a class="hh-tile" href="{prefix}{href}" style="--a:{color}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" '
            f'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{icon}</svg><span>{E(name)}</span></a>')


def hub_html(prefix=""):
    """Басты бет (index.html): ықшам оқу орталығы. Жаңа оқушы мен тұрақты оқушыға екі нұсқа (assets/js/home-hub.js ауыстырады)."""
    errs = validate()
    if errs:
        raise SystemExit("\n".join(errs))
    total = len(RG.entries(_index()))
    tiles = "".join(_tile(prefix, *t) for t in TILES)
    quick = "".join(f'<a href="{prefix}{h}" style="--a:{c}">{E(t)}</a>' for h, c, t in QUICK)
    world = "\n".join(f'''        <li><a class="hh-wcard" href="{prefix}{E(h)}">
          <img src="{prefix}{img}" alt="" width="{w}" height="{hh}" loading="lazy" decoding="async">
          <span class="hh-wname">{E(t)}</span>
          <span class="hh-wtext">{E(d)}</span>
        </a></li>''' for h, t, d, img, w, hh in WORLD)
    return f'''<!-- build:home-hub -->
  <main class="hh" id="main" data-state="new">
    <div class="hh-in" id="today">
      <header class="hh-hero">
        {SHAN}
        <p class="hh-bk">AO17</p>
        <h1 class="hh-h1">Алаш бастаған білім жолы</h1>
        <p class="hh-bs">Бір шаңырақ. <!--n:academies-->{total}<!--/n--> академия. Білім. Ғылым. Болашақ.</p>
        <a class="hh-about" href="{prefix}platform.html">Платформа туралы</a>
      </header>
      <section class="hh-greet" aria-labelledby="hh-title">
        <div class="hh-head">
          <h2 id="hh-title"><span class="hh-hi">Қош келдің!</span> <span class="hh-q">Қандай бағытты үйренгің келеді?</span></h2>
          <a class="hh-bell" href="{prefix}student.html" aria-label="Хабарламалар мен тапсырмалар (оқушы кабинеті)" title="Хабарламалар мен тапсырмалар">{BELL}</a>
        </div>
        <p class="hh-acts hh-for-new"><a class="btn gold" href="{prefix}academies.html">Бағытты таңдау</a> <a class="btn secondary" href="{prefix}academies.html?g=all">Академияларды шолу</a></p>
        <p class="hh-acts hh-for-back" hidden><a class="btn gold hh-last" href="{prefix}academy/study.html">Соңғы сабақ</a> <a class="btn secondary" href="{prefix}academy/study.html">Менің прогресім</a></p>
      </section>
      <nav class="hh-tiles" aria-label="Жылдам кіру">{tiles}</nav>
      <section class="hh-sec hh-learn" aria-labelledby="hh-learn-t">
        <div class="hh-sh"><h3 id="hh-learn-t">Менің оқуым</h3><a href="{prefix}academy/study.html">Толығырақ</a></div>
        <div class="hh-resume" hidden></div>
        <section class="my-courses" aria-label="Менің курстарым" hidden></section>
        <nav class="st-start" aria-label="Қайдан бастаймын?">
          <p class="st-start-h">Қайдан бастаймын?</p>
          <div class="st-quick">{quick}</div>
        </nav>
      </section>
      <section class="hh-sec hh-world" aria-labelledby="hh-world-t">
        <div class="hh-sh"><h3 id="hh-world-t">AO17 әлемі</h3><a href="{prefix}world.html">Барлығы</a></div>
        <ul class="hh-wrow">
{world}
        </ul>
      </section>
    </div>
  </main>
  <script src="{prefix}assets/js/ao17-motion.js" defer></script>
  <script src="{prefix}assets/js/home-hub.js" defer></script>
  <!-- /build:home-hub -->'''


def platform_html(prefix=""):
    """«Платформа туралы» (platform.html): басты беттен көшкен ақпарат. Бағыттар, ұсынылатын академиялар, жаңалықтар мен афиша
    осында; астында - AO17 оқиғасы (Алаш, философия, академиялар, команда), мұғалімдерге және курстар (бет файлының өзінде)."""
    errs = validate()
    if errs:
        raise SystemExit("\n".join(errs))
    ents = RG.directed(_index())
    by = {e["id"]: e for e in ents}
    dirs = []
    for k, name, ex in RG.DIRECTIONS:
        items = [e for e in ents if e["g"] == k]
        if not items:
            continue
        first = items[0]
        dirs.append(f'''        <li><a class="hh-dir" href="{prefix}academies.html?g={k}" style="--a:{first["a"]}">
          <svg class="hh-dico" viewBox="0 0 48 48" aria-hidden="true">{first["icon"]}</svg>
          <span class="hh-dname">{E(name)}</span>
          <span class="hh-dn">{len(items)} академия</span>
          <span class="hh-dlist">{E(ex)}</span>
        </a></li>''')
    recs = []
    for aid, img in RECOMMEND:
        e = by[aid]
        recs.append(f'''        <li><a class="hh-card" href="{prefix}{E(e["href"])}" style="--a:{e["a"]}">
          <img src="{prefix}{img}" alt="" width="640" height="360" loading="lazy" decoding="async">
          <span class="hh-cname">{E(e["kk"])}</span>
          <span class="hh-cdesc">{E(_short(e["desc"]))}</span>
        </a></li>''')
    news = []
    for d, title, text, href in NEWS:
        news.append(f'''        <li><a class="hh-news" href="{prefix}{E(href)}">
          <time datetime="{d}">{_kk_date(d)}</time>
          <span class="hh-ntitle">{E(title)}</span>
          <span class="hh-ntext">{E(text)}</span>
        </a></li>''')
    for href, title, text, img, w, h in SHOWS:
        news.append(f'''        <li><a class="hh-news hh-show" href="{prefix}{E(href)}">
          <img src="{prefix}{img}" alt="" width="{w}" height="{h}" loading="lazy" decoding="async">
          <span class="hh-ntitle">{E(title)}</span>
          <span class="hh-ntext">{E(text)}</span>
        </a></li>''')
    links = "".join(f'<li><a href="{"" if h.startswith("#") else prefix}{h}"><b>{E(t)}</b><span>{E(d)}</span></a></li>' for h, t, d in ABOUT_LINKS)
    return f'''<!-- build:platform-hub -->
  <section class="hh hh-plat" aria-labelledby="pl-title">
    <div class="hh-in">
      <header class="hh-hero">
        {SHAN}
        <p class="hh-bk">AO17 · Алаш Орда 1917</p>
        <h2 class="hh-h1" id="pl-title">Платформа туралы</h2>
        <p class="hh-bs">Сыртынан қарапайым, ішінен терең: Алаш бастаған білім жолы, <!--n:academies-->{len(ents)}<!--/n--> академия, команда мен серіктестер бір бетте.</p>
      </header>
      <ul class="pl-links">{links}</ul>
      <section class="hh-sec" aria-labelledby="hh-dirs-t">
        <div class="hh-sh"><h3 id="hh-dirs-t">Алты бағыт</h3><a href="{prefix}academies.html">Барлық академиялар</a></div>
        <ul class="hh-dirs">
{chr(10).join(dirs)}
        </ul>
      </section>
      <section class="hh-sec" aria-labelledby="hh-rec-t">
        <div class="hh-sh"><h3 id="hh-rec-t">Бастауға ыңғайлы академиялар</h3><a href="{prefix}academies.html">Каталог</a></div>
        <ul class="hh-row hh-recs">
{chr(10).join(recs)}
        </ul>
      </section>
      <section class="hh-sec" aria-labelledby="hh-news-t">
        <div class="hh-sh"><h3 id="hh-news-t">Жаңалықтар мен афиша</h3><a href="{prefix}posters.html">Афиша</a></div>
        <ul class="hh-row hh-newsrow">
{chr(10).join(news)}
        </ul>
      </section>
    </div>
  </section>
  <!-- /build:platform-hub -->'''


def _films():
    """AO17 Cinema: «Шақыру» және academy фильмдері (film/<id>/index.html, постер assets/img/posters/films/<id>.jpg), команданың 3D фильмі."""
    out = [("film/", "Шақыру: Алаш 1917", "assets/img/posters/films/alash.jpg"),
           ("film/promo/", "Шақыру жалғасады: промо-ролик", "assets/video/ao17-promo-poster.jpg")]
    for d in sorted((ROOT / "film").iterdir()):
        page, img = d / "index.html", f"assets/img/posters/films/{d.name}.jpg"
        if d.name != "promo" and d.is_dir() and page.exists() and (ROOT / img).exists():
            t = re.search(r"<title>(.*?)</title>", page.read_text(encoding="utf-8"), re.S).group(1)
            out.append((f"film/{d.name}/", re.sub(r"\s+-\s+AO17$", "", html.unescape(t).strip()), img))
    return out


def world_html(prefix=""):
    """«AO17 әлемі» (world.html): комикс курсы (бет файлындағы build:ao17cs-home) және AO17 Cinema - фильмдер тізімі."""
    films = _films()
    cards = "\n".join(f'''        <li><a class="hh-wcard" href="{prefix}{E(h)}">
          <img src="{prefix}{img}" alt="" width="640" height="360" loading="lazy" decoding="async">
          <span class="hh-wname">{E(t)}</span>
        </a></li>''' for h, t, img in films)
    team3d = ROOT / "team" / "3d.html"
    extra = (f'\n      <p class="wld-more"><a href="{prefix}team/3d.html">The Unmade: команда туралы 3D фильм</a> · '
             f'<a href="{prefix}posters.html">Афиша: постерлер мен фильмдер</a></p>') if team3d.exists() else ""
    return f'''<!-- build:world-hub -->
  <section class="hh hh-world-page" aria-labelledby="wld-title">
    <div class="hh-in">
      <header class="hh-hero">
        {SHAN}
        <p class="hh-bk">AO17</p>
        <h1 class="hh-h1" id="wld-title">AO17 әлемі</h1>
        <p class="hh-bs">Комикс арқылы білім және фильмдер әлемі. Сабақтар мен академиялар осы кейіпкерлер мен оқиғалармен жалғасады.</p>
      </header>
      <section class="hh-sec" id="cinema" aria-labelledby="wld-cin">
        <div class="hh-sh"><h2 id="wld-cin">AO17 Cinema: {len(films)} фильм</h2><a href="{prefix}posters.html">Афиша</a></div>
        <ul class="hh-wgrid">
{cards}
        </ul>{extra}
      </section>
    </div>
  </section>
  <!-- /build:world-hub -->'''


if __name__ == "__main__":
    problems = validate()
    print("\n".join(problems) or f"home_hub: OK, {len(RECOMMEND)} академия, {len(NEWS)} жаңалық, {len(SHOWS)} афиша")
    sys.exit(1 if problems else 0)
