# © 2026 AO17 командасы. All Rights Reserved.
"""Басты беттің жоғарғы бөлігі - күнделікті оқу орталығы (index.html, <!-- build:home-hub -->).

Жаңа келген адам бірнеше секундта қайдан бастайтынын көреді, ал оқып жүрген адам бірден жалғастырады:
  * шағын брендтік баннер (Алаш Орда, 1917, шаңырақ) - толық оқиға (#story) осы блоктың астында қалады;
  * «Жалғастыру»: оқушының өз құрылғысындағы нақты прогресі (assets/js/home-hub.js, main.js myCourses);
  * «Қайдан бастаймын?»: кімге арналған сүзгімен каталогқа;
  * алты бағыт (tools/academy/registry.py DIRECTIONS) - әр бағыттағы академия саны тізімнен есептеледі;
  * ұсынылатын академиялар: бастауға ыңғайлы бірнешеуі ғана (34-і бәрі каталогта, academies.html);
  * AO17 CS комикс курсы;
  * жаңалықтар мен афиша: сайттағы нақты өзгерістер, әрқайсысы бар бетке апарады (тізім қолмен, күні бойынша).
Ойдан қосылған сан, жаңалық не батырма жоқ: әр сілтеменің беті, әр суреттің файлы бар болуы тексеріледі (validate).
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
    ("film/", "Фильм «Шақыру»: Алаш 1917", "AO17 қайдан басталды: қысқа фильм.", "assets/img/posters/films/alash.jpg", 640, 360),
    ("posters.html", "Афиша: постерлер мен фильмдер", "Курс постерлері мен академия фильмдері бір галереяда.", "assets/img/posters/thumb/ao17cs-3d-arch.jpg", 240, 360),
]

MONTHS = ["қаңтар", "ақпан", "наурыз", "сәуір", "мамыр", "маусым", "шілде", "тамыз", "қыркүйек", "қазан", "қараша", "желтоқсан"]
QUICK = [("academies.html?for=s", "#fcd34d", "Мектеп оқушысымын"), ("academies.html?for=u", "#7cc4ff", "Студентпін"),
         ("academies.html?for=c", "#6ee7b7", "Мамандық пен мансап"), ("#teachers", "#fda4af", "Мұғаліммін")]


def _index():
    return (ROOT / "index.html").read_text(encoding="utf-8")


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
    for href, _, _ in QUICK:
        t = _target(href)
        if t is not None and not t.exists():
            errs.append(f"home_hub: бет жоқ: {href}")
    return errs


SHAN = ('<svg class="hh-shan" viewBox="-60 -60 120 120" aria-hidden="true" focusable="false">'
        + "".join(f'<line x1="{30 * c:.1f}" y1="{30 * s:.1f}" x2="{54 * c:.1f}" y2="{54 * s:.1f}"/>'
                  for c, s in ((math.cos(i * math.pi / 12), math.sin(i * math.pi / 12)) for i in range(24)))
        + '<circle r="28"/><path d="M-20-9H20M-20 9H20M-9-20V20M9-20V20"/></svg>')


def hub_html(prefix=""):
    errs = validate()
    if errs:
        raise SystemExit("\n".join(errs))
    ents = RG.directed(_index())
    by = {e["id"]: e for e in ents}
    total = len(ents)

    dirs = []
    for k, name, _ex in RG.DIRECTIONS:
        items = [e for e in ents if e["g"] == k]
        if not items:
            continue
        first = items[0]
        names = ", ".join(e["kk"] for e in items[:3]) + (" ..." if len(items) > 3 else "")
        dirs.append(f'''        <li><a class="hh-dir" href="{prefix}academies.html?g={k}" style="--a:{first["a"]}">
          <svg class="hh-dico" viewBox="0 0 48 48" aria-hidden="true">{first["icon"]}</svg>
          <span class="hh-dname">{E(name)}</span>
          <span class="hh-dn">{len(items)} академия</span>
          <span class="hh-dlist">{E(names)}</span>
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

    quick = "".join(f'<a href="{prefix if not h.startswith("#") else ""}{h}" style="--a:{c}">{E(t)}</a>' for h, c, t in QUICK)

    return f'''<!-- build:home-hub -->
  <section class="hh" id="today" aria-labelledby="hh-title">
    <div class="hh-in">
      <div class="hh-head">
        <h2 id="hh-title"><span class="hh-hi">Сәлем!</span> Бүгін немен айналысамыз?</h2>
        <a class="hh-bell" href="{prefix}student.html" aria-label="Хабарламалар мен тапсырмалар (оқушы кабинеті)" title="Хабарламалар мен тапсырмалар"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg></a>
      </div>
      <a class="hh-brand" href="#story">
        {SHAN}
        <span class="hh-btext"><span class="hh-bk">Алаш Орда · 1917</span><b>Бір шаңырақ - <!--n:academies-->{total}<!--/n--> академия</b><span class="hh-bs">Тегін, қазақ тілінде, тіркелусіз</span></span>
        <span class="hh-bgo">AO17 оқиғасы</span>
      </a>
      <div class="hh-resume" hidden></div>
      <section class="my-courses" aria-label="Менің курстарым" hidden></section>
      <nav class="st-start" aria-label="Қайдан бастаймын?">
        <p class="st-start-h">Қайдан бастаймын?</p>
        <div class="st-quick">{quick}</div>
      </nav>
      <section class="hh-sec" aria-labelledby="hh-dirs-t">
        <div class="hh-sh"><h3 id="hh-dirs-t">Бағыттар</h3><a href="{prefix}academies.html">Барлық академиялар</a></div>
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
      <a class="hh-comic" href="{prefix}academy/course.html">
        <img src="{prefix}assets/img/posters/thumb/ao17cs-w01.jpg" alt="" width="240" height="360" loading="lazy" decoding="async">
        <span class="hh-ctext"><span class="hh-bk">Біздің курс</span><b>AO17 CS: комикс курсы</b><span>Он екі апта, әр аптаның сұрағын комикс ашады, кодты өзің жазасың.</span><span class="hh-cgo">Курсты ашу</span></span>
      </a>
      <section class="hh-sec" aria-labelledby="hh-news-t">
        <div class="hh-sh"><h3 id="hh-news-t">Жаңалықтар мен афиша</h3><a href="{prefix}posters.html">Афиша</a></div>
        <ul class="hh-row hh-newsrow">
{chr(10).join(news)}
        </ul>
      </section>
    </div>
  </section>
  <script src="{prefix}assets/js/home-hub.js" defer></script>
  <!-- /build:home-hub -->'''


if __name__ == "__main__":
    problems = validate()
    print("\n".join(problems) or f"home_hub: OK, {len(RECOMMEND)} академия, {len(NEWS)} жаңалық, {len(SHOWS)} афиша")
    sys.exit(1 if problems else 0)
