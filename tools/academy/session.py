# © 2026 AO17 командасы. All Rights Reserved.
"""AO17 Сессия академиясы: academy/session/*.html (жария беттер, тегін).

Университет студентінің аралық бақылауына (1- және 2-рубежка) және сессия емтиханына бір жерден дайындалу:
  index.html - сессия жоспарлаушысы (бақылаулардың күні, қалған күн, дайындық деңгейі, бүгінгі жоспар), әлсіз тақырыптар,
               қорытынды баға калькуляторы (рейтинг пен емтиханның үлесі), дайындалу әдісі;
  code.html  - бағдарламалау рубежкасы: C++ не Java, теория бөлімі уақытпен (C++ және Java курстарының тест банкі),
               практикалық бөлім - University Exam Lab-тың сол құрылымдағы емтиханы (1-рубежка = Midterm, 2-рубежка = Endterm, сессия = Final);
  math.html  - математика рубежкасы: 24 университет пәні, сұрақтар пәннің емтихан банкінен (math-course.js, data-math-app="session").
Мазмұн жаңадан ойдан жазылмайды: сұрақтар бар, тексерілген банктерден алынады. Интерфейс - assets/js/session.js, стиль - assets/css/session.css.
Дерек тек осы құрылғыда: localStorage «ao17:session».
"""
import html
from pathlib import Path

E = lambda s: html.escape(str(s), quote=True)  # noqa: E731
ROOT = Path(__file__).resolve().parents[2]
DIR = "academy/session"
ID = "session"
NAME = "Сессия академиясы"
EN = "Session & Midterm Academy"
A1, A2 = "#5eead4", "#0f766e"
ICON = ('<rect x="9" y="7" width="30" height="34" rx="3"/><path d="M15 15h18M15 21h18M15 27h10"/>'
        '<circle cx="34" cy="34" r="7"/><path d="M34 30v4l3 2"/>')
CARD = ("Университеттің 1- және 2-рубежкасы мен сессиясына дайындық: бағдарламалау (C++, Java) мен математикадан уақытпен өтетін сынақ, "
        "100 балдық баға, сессия жоспарлаушысы, әлсіз тақырыптар және қорытынды баға калькуляторы.")
STYLES = ("assets/css/session.css",)
LEC = ("cpp/data/lectures.js", "java/data/lectures.js")
PLAN = "math/data/plan.js"

VIEWS = [
    ("index", "Жоспар", "Сессия академиясы: рубежка мен сессияға дайындық",
     "Университеттің 1-, 2-рубежкасы мен сессиясына дайындық: бақылау күндерінің жоспары, дайындық деңгейі, әлсіз тақырыптар және қорытынды баға калькуляторы. Бағдарламалау мен математика."),
    ("code", "Бағдарламалау", "Сессия академиясы: бағдарламалау рубежкасы (C++, Java)",
     "C++ не Java бойынша 1-, 2-рубежка мен сессияның сынағы: теория бөлімі уақытпен, 100 балдық баға, тақырыптар бойынша талдау және Exam Lab-тағы практикалық бөлім."),
    ("math", "Математика", "Сессия академиясы: математика рубежкасы",
     "Университеттің 24 математика пәні бойынша 1-, 2-рубежка мен сессияның сынағы: уақытпен, автоматты тексеру, 100 балдық баға және тақырыптар бойынша талдау."),
]


def _nav(cur):
    items = "".join(f'<a href="{v}.html"{" aria-current=\"page\"" if v == cur else ""}>{E(lbl)}</a>' for v, lbl, _t, _d in VIEWS)
    return f'<nav class="ss-nav" aria-label="Сессия академиясының бөлімдері">{items}<a href="../examlab/index.html">Exam Lab</a></nav>'


def _shell(view, inner):
    here = NAME if view == "index" else dict((v, lbl) for v, lbl, _t, _d in VIEWS)[view]
    crumb = "" if view == "index" else f' / <a href="index.html">{NAME}</a>'
    return f"""  <div class="layout single wide">
    <article class="content ss ss-{view}" id="main" data-ss-view="{view}">
      <p class="ac-crumb"><a href="../index.html">Академия</a>{crumb} / {E(here)}</p>
      {_nav(view)}
{inner}
      <noscript><p class="ss-note">Сессия академиясы JavaScript арқылы жұмыс істейді: сынақтар браузерде құралып, браузерде тексеріледі.</p></noscript>
      <p class="translator-note">Сессия академиясы - AO17 командасының авторлық құралы. Сұрақтар AO17-нің өз курстарының банктерінен алынады (C++ және Java курстарының тесттері, математика курсының емтихан банкі). Ешбір университеттің ресми бақылауы емес; баға шкаласы мен рейтингтің үлесі университетте өзгеше болуы мүмкін.</p>
    </article>
  </div>"""


def index_html():
    import film_kit as FK   # tools/film_kit.py: академия фильмінің сілтемесі
    return """      <header class="ss-hero">
        <div>
          <h1>Сессия академиясы</h1>
          <p class="ss-sub">1-рубежка, 2-рубежка және сессия: бағдарламалау мен математика</p>
          <p class="ss-lede">Университеттегі әр бақылауға жоспармен дайындал. Бақылаудың күнін қосасың, академия қанша күн қалғанын, дайындық деңгейіңді және бүгін қай тақырыпты оқу керегін көрсетеді. Сынақ нағыз бақылаудай өтеді: уақыт өлшенеді, кеңес жоқ, соңында 100 балдық баға мен әріптік баға, ал қате тақырыптар «Әлсіз тақырыптар» тізіміне түседі.</p>
          <p class="ss-act"><a class="btn gold" href="math.html">Математика рубежкасы</a> <a class="btn secondary" href="code.html">Бағдарламалау рубежкасы</a></p>
          <!--film-->
        </div>
        <aside class="ss-book" aria-labelledby="h-book">
          <h2 id="h-book">Рубежка қалай құралады</h2>
          <ol>
            <li><b>1-рубежка</b> - пәннің бірінші жартысы (Exam Lab-та Midterm).</li>
            <li><b>2-рубежка</b> - екінші жартысы (Exam Lab-та Endterm).</li>
            <li><b>Сессия</b> - барлық тақырып, күрделі есептермен (Exam Lab-та Final).</li>
          </ol>
          <p class="ss-gi">Сенің пәніңнің бөлінуі басқаша болса, тақырыптар тізімі сынақ бетінде көрінеді: керегін сабақ сілтемесінен қайтала.</p>
        </aside>
      </header>
      <section class="ss-sec" aria-labelledby="h-plan">
        <h2 id="h-plan">Менің сессиям</h2>
        <p class="ss-gi">Әр бақылауды қос. Дайындық деңгейі - сол бақылаудың соңғы үш сынағының орташасы (жаңасы салмақтырақ).</p>
        <div data-ss-hub></div>
      </section>
      <section class="ss-sec" aria-labelledby="h-weak">
        <h2 id="h-weak">Әлсіз тақырыптар</h2>
        <p class="ss-gi">Сынақта қате жіберілген тақырыптар: қате үлесі ең көбі бірінші. Тақырыпты қайталаған соң «Қайталадым» бас: келесі сынақ оны қайта тексереді.</p>
        <div data-ss-weakbox aria-live="polite"></div>
      </section>
      <section class="ss-sec" aria-labelledby="h-calc">
        <h2 id="h-calc">Қорытынды баға калькуляторы</h2>
        <p class="ss-gi">Кредиттік жүйеде көбіне: рейтинг (ОРД) = (1-рубежка + 2-рубежка) / 2, қорытынды = рейтинг × 60% + емтихан × 40%. Университетіңде үлес басқаша болса, өзгерт.</p>
        <div data-ss-calcbox></div>
      </section>
      <section class="ss-sec" aria-labelledby="h-way">
        <h2 id="h-way">Дайындалу әдісі</h2>
        <ol class="ss-steps">
          <li><b>Диагностика.</b> Бақылауға дейін бірінші сынақты тапсыр: қай тақырып әлсіз екенін көресің.</li>
          <li><b>Жоспар.</b> Қалған күндерге тақырыптар бөлінеді, әлсізі бірінші. Күн сайын «Бүгінгі жоспарды» орында.</li>
          <li><b>Белсенді қайталау.</b> Сабақты оқып шығу аз: есепті өзің шығар, сосын ғана түсіндірмеге қара.</li>
          <li><b>Жаңа нұсқа.</b> Әр сынақтың сұрақтары өзгереді: жауапты жаттау емес, бұрын көрмеген есепті шығару өлшенеді.</li>
          <li><b>Соңғы күн.</b> Бір толық сынақ уақытпен, тек қате жауаптардың түсіндірмесін қайтала және ұйқыңды қандыр.</li>
        </ol>
      </section>
      <section class="ss-sec" aria-labelledby="h-br">
        <h2 id="h-br">Академияның бөлімдері</h2>
        <ul class="ss-branches">
          <li><a href="math.html"><b>Математика рубежкасы</b><span>24 университет пәні: сызықтық алгебра, анализ, дифференциалдық теңдеулер, ықтималдық, дискретті математика т.б.</span></a></li>
          <li><a href="code.html"><b>Бағдарламалау рубежкасы</b><span>C++ не Java: теория бөлімі уақытпен және Exam Lab-тағы практикалық бөлім.</span></a></li>
          <li><a href="../examlab/index.html"><b>University Exam Lab</b><span>Код жазу, «код не басады?», тұзақтар, Visual Debugger, Skill DNA.</span></a></li>
          <li><a href="../../math/practice.html"><b>Математика жаттықтырғышы</b><span>Әлсіз тақырып бойынша кездейсоқ есептер сериясы.</span></a></li>
        </ul>
      </section>
      <section class="ss-sec" aria-labelledby="h-data">
        <h2 id="h-data">Дерек және шектеулер</h2>
        <ul>
          <li>Жоспар, нәтижелер мен әлсіз тақырыптар тек осы құрылғыда сақталады және ешқайда жіберілмейді.</li>
          <li>Бұл университеттің ресми бақылауы не сертификат емес. Сұрақтар AO17 курстарының банктерінен алынады, сенің оқытушыңның билетінен емес.</li>
          <li>Тексеру ереже негізінде: дұрыс жауап алдын ала белгілі. Жасанды интеллект қолданылмайды.</li>
        </ul>
        <p class="ss-act"><button type="button" class="btn secondary" data-ss-reset>Деректі өшіру</button></p>
      </section>""".replace("<!--film-->", FK.link_html("session", "../../"))


def code_html():
    return """      <header>
        <h1>Бағдарламалау рубежкасы</h1>
        <p class="ss-sub">C++ не Java: 1-рубежка, 2-рубежка, сессия</p>
        <p class="ss-gi">Рубежка екі бөліктен тұрады. Теория бөлімі осы бетте: AO17-нің C++ және Java курстарының тест банкінен, бақылауға кіретін апталардан кездейсоқ сұрақтар, уақыт шегімен. Практикалық бөлім - University Exam Lab-та сол құрылымдағы емтихан: код жазу, «код не басады?» және қатені тап.</p>
      </header>
      <div data-ss-code></div>"""


def math_html():
    return """      <header>
        <h1>Математика рубежкасы</h1>
        <p class="ss-sub">24 университет пәні: 1-рубежка, 2-рубежка, сессия</p>
        <p class="ss-gi">Пән мен бақылауды таңда. Әр сабақтан тест сұрағы мен есептер алынады; сессияда күрделі есептер қосылады. Жауаптар автоматты тексеріледі: сан, өрнек, аралық не матрица. Кеңес пен шешім тапсырғаннан кейін ашылады.</p>
      </header>
      <div class="mx-app" id="mx-app" data-math-app="session"><p class="mx-loading">Жүктелуде...</p></div>"""


BODIES = {"index": index_html, "code": code_html, "math": math_html}
SCRIPTS = {
    "index": (PLAN,) + LEC + ("assets/js/session.js",),
    "code": LEC + ("assets/js/session.js",),
    "math": (PLAN, "assets/vendor/katex/katex.min.js", "assets/vendor/katex/auto-render.min.js", "assets/js/session.js", "assets/js/math-course.js"),
}
EXTRA_STYLES = {"math": ("assets/vendor/katex/katex.min.css", "assets/css/math-course.css")}


def validate():
    errs = []
    for f in ("assets/js/session.js", "assets/css/session.css", "assets/js/math-course.js", PLAN) + LEC:
        if not (ROOT / f).exists():
            errs.append(f"session: {f} жоқ")
    mc = (ROOT / "assets/js/math-course.js").read_text(encoding="utf-8") if (ROOT / "assets/js/math-course.js").exists() else ""
    if len(math_subjects()) < 20:
        errs.append("session: math/data/plan.js-тен пәндер оқылмады")
    if 'kind === "session"' not in mc:
        errs.append("session: math-course.js-те data-math-app=\"session\" қолданбасы тіркелмеген")
    return errs


def pages(page):
    out = []
    for v, _lbl, title, desc in VIEWS:
        rel = f"{DIR}/{v}.html"
        out.append((rel, page(rel, title, desc, _shell(v, BODIES[v]()), scripts=SCRIPTS[v], styles=EXTRA_STYLES.get(v, ()) + STYLES)))
    return out


def math_subjects():
    """Университет математикасының пәндері (math/data/plan.js, мектеп арифметикасынсыз)."""
    import re
    slugs = re.findall(r'"slug":"([a-z]+)"', (ROOT / PLAN).read_text(encoding="utf-8"))
    return [x for x in slugs if x != "arith"]


def card_html(prefix=""):
    return f'''      <a class="ac-card ac-card-x" id="session-academy" href="{prefix}{DIR}/index.html" style="--a:{A1};--a2:{A2};--i:0" data-skill="session">
        <span class="ac-world" aria-hidden="true"></span><span class="ac-door dl" aria-hidden="true"></span><span class="ac-door dr" aria-hidden="true"></span>
        <svg class="ac-ico" viewBox="0 0 48 48" aria-hidden="true">{ICON}</svg>
        <span class="ac-name">{NAME}</span>
        <span class="ac-en">{EN}</span>
        <span class="ac-desc">{E(CARD)}</span>
        <span class="ac-facts"><b>{len(math_subjects())}</b> математика пәні <b>2</b> бағдарламалау тілі</span>
        <span class="ac-go">Академияға кіру</span>
      </a>'''
