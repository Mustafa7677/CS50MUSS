#!/usr/bin/env python3
# © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама (LICENSE-PROPRIETARY.md, COPYRIGHT.md).
# Harvard CS50 материалдары (олар осы файлда сақталмайды) CC BY-NC-SA 4.0 бойынша; үшінші тарап компоненттері өз лицензияларымен.
"""«Ағылшын тілі A0-C1» курсының (en/) бастапқы беттерін жасайды. Бір реттік скаффолдер; кейін беттер қолмен/мазмұн агенттерімен жазылады.

  python3 tools/make_en_pages.py            # жоқ беттерді жасайды (бар беттерге тиіспейді)
  python3 tools/make_en_pages.py --index    # en/index.html-ді қайта жазады (жоспар өзгергенде)
  python3 tools/make_en_pages.py --force    # БАРЛЫҚ жасалатын беттерді қайта жазады (мазмұнды өшіреді! тек тұғыр беттерге қолданыңыз)

Жасайтындары: en/index.html, en/vocab.html, en/grammar.html, en/phrasebank.html, en/placement.html және
en/lectures/week-0..23.html тұғырлары (<!-- soon --> белгісімен). Дайын сабақ беттері (белгісі жоқ) ЕШҚАШАН қайта жазылмайды.
Содан кейін:  python3 tools/build.py
"""
import ast
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
EN = ROOT / "en"
COLOR, COLOR2, GLOW = "#0f766e", "#134e4a", "rgb(45 212 191 / .32)"
sys.path.insert(0, str(Path(__file__).resolve().parent))
import en_method  # noqa: E402
import en_plan  # noqa: E402  жоспардың жалғыз көзі: деңгейлер, сабақтар реті мен белгілері

LEVELS = en_plan.LEVELS
# Академия бетіне кірер алдындағы фильм-прологы (academy_build.py үлгісімен бірдей) және фильм сілтемесі
INTRO = '  <script>/* Академияға кірер алдында - оның фильм-прологы: әр келушіге бір рет (localStorage). Сілтемеде #… болса, ?nofilm, іздеу роботы не автотест болса - жоқ. */\n  (function () { try {\n    var k = "ao17-intro-en";\n    if (localStorage.getItem(k) || sessionStorage.getItem(k) || location.hash || /nofilm/.test(location.search) || navigator.webdriver || /bot|crawl|spider|slurp|preview|lighthouse/i.test(navigator.userAgent) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;\n    sessionStorage.setItem(k, "1"); localStorage.setItem(k, "1");\n    location.replace("../film/en/?intro=1");\n  } catch (e) {} })();\n  </script>\n'
FILM = '          <a class="ac-film" href="../film/en/">Фильм: «Кітапхана бөлмелері», 37 секунд</a>\n'
OWN_NOTE = ('Бұл курс - AO17 командасының авторлық оқу материалы: Harvard CS50 курсының аудармасы емес, онан мәтін алынбаған. '
            'Сөздік, мысал және жаттығулар өз сөзімізбен жазылған; Oxford, Cambridge, British Council т.б. басылымдарының тізімдері мен мәтіндері көшірілмеген. '
            '© 2026 AO17 командасы, барлық құқықтар қорғалған. {a}Авторлық құқық және лицензиялар</a>.')
NOTE = ('<b>Назар аударыңыз.</b> Бұл курстың авторлары әрі мазмұнына жауапты - AO17 командасы. Қате не түсініксіз жер байқасаңыз, хабарлаңыз: түзетемін. '
        'A0-C1 белгілері CEFR шкаласына тек «шамамен сәйкес» дегенді білдіреді: бұл ресми емтихан, куәлік немесе IELTS/TOEFL '
           'баламасы емес. Деңгей анықтау тесті - болжамды құрал, нақты нәтиже емес.')


def icons():
    src = (ROOT / "tools/make_course_pages.py").read_text(encoding="utf-8")
    m = re.search(r"^ICONS = (\{.*?^\})", src, re.S | re.M)
    return ast.literal_eval(m.group(1))


ICONS = icons()
TPL = (ROOT / "cpp/index.html").read_text(encoding="utf-8")
HEAD_END = TPL.index("<body")
HEAD_TPL = TPL[:HEAD_END]


def head(title, desc, prefix, extra_css="", extra_js="", noindex=False):
    h = HEAD_TPL
    h = re.sub(r"<title>.*?</title>", f"<title>{title}</title>", h, count=1)
    h = re.sub(r'<!-- build:head -->.*?<!-- /build:head -->', "<!-- build:head -->\n  <!-- /build:head -->", h, flags=re.S)
    h = re.sub(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{desc}">' + ('\n  <meta name="robots" content="noindex">' if noindex else ""), h)
    h = h.replace('href="../assets/', f'href="{prefix}assets/').replace('src="../assets/', f'src="{prefix}assets/')
    h = h.replace('  <script src="' + prefix + 'assets/js/main.js"></script>', '  <script src="' + prefix + 'assets/js/main.js"></script>' + extra_js)
    if extra_css:
        h = h.replace('  <script src="' + prefix + 'assets/js/main.js"></script>', extra_css + '\n  <script src="' + prefix + 'assets/js/main.js"></script>', 1)
    return h


def shell(prefix):
    return f'''<body data-license="B" data-course="en">
  <a class="skip-link" href="#main">Мазмұнға өту</a>
  <header class="topbar">
    <div class="topbar-inner">
      <a class="brand" href="{prefix}index.html">AO<span>17</span></a>
      <nav class="nav"></nav>
    </div>
  </header>
'''


FOOT = '''
  <footer class="footer"></footer>
</body>
</html>
'''


def subnav(prefix, cur):
    items = [("index.html#weeks", "Сабақтар", "weeks"), ("skills.html", "Дағдылар", "skills"), ("vocab.html", "Сөздік", "vocab"), ("grammar.html", "Грамматика", "grammar"),
             ("phrasebank.html", "IT-фразалар", "phrasebank"), ("placement.html", "Деңгей тесті", "placement")]
    a = "".join(f'<a href="{prefix}{h}"' + (' aria-current="page"' if k == cur else "") + f">{t}</a>" for h, t, k in items)
    return f'<nav class="en-subnav" aria-label="Ағылшын курсының бөлімдері">{a}</nav>'


def lesson_label(i):
    return en_plan.label(i)


def lesson(i):
    """(атауы, сипаттамасы, белгіше)."""
    return en_plan.entry(i)[2:]


# ---------------------------------------------------------------- курс беті
def card(i, c=COLOR):
    t, d, ico = lesson(i)
    return f'''    <div class="week-card soon" data-id="week-{i}" data-lv="{en_plan.level(i)}" style="--c:{c}">
      <span class="wc-ico" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">{ICONS[ico]}</svg></span>
      <div class="num">{lesson_label(i)}</div>
      <h3>{t}</h3>
      <p>{d}</p>
      <div class="status">Жақында</div>
    </div>'''


def index_page():
    # Барлық сабақ жазылса, «Жақында» туралы ескерту керек емес
    def written(i):
        f = EN / "lectures" / f"week-{i}.html"
        return f.exists() and '<meta name="robots" content="noindex">' not in f.read_text(encoding="utf-8")
    missing = [i for i in range(en_plan.TOTAL) if not written(i)]
    ready_note = ("Жазылып біткен сабақтар ашық, қалғандары «Жақында» белгісімен тұр." if missing
                  else "Барлық сабақ жазылып біткен: A0-ден C1-ге дейін бір оқиғамен жүретін толық жол.")
    switch = ('<nav class="cx-switch" aria-label="Курсты таңдау"><a href="../index.html">CS50x</a><a href="../python/">CS50P</a><a href="../sql/">SQL</a>'
              '<a href="../ai/">AI</a><a href="../web/">Web</a><a href="../cpp/">C++</a><a href="../java/">Java</a><a class="on" aria-current="page" href="../en/">English</a><a href="../math/">Математика</a></nav>')
    groups = []
    for li, (code, name, desc) in enumerate(LEVELS):
        cards = "\n".join(card(k) for k in en_plan.level_lessons(li))
        groups.append(f'''      <h3 id="level-{code.lower()}">{code} · {name}</h3>
      <p class="en-level-desc">{desc}</p>
      <div class="weeks course-weeks">
{cards}
      </div>''')
    levels_cards = "\n".join(f'        <div class="oc-card"><h3>{c} · {n}</h3><p>{d}</p></div>' for c, n, d in LEVELS)
    tools = [("skills.html", "Дағдылар зертханасы", "Тыңдау (диктант), айту (сөйлеуді тану), оқу және жазу: әр деңгейде бөлек жаттығу және жеке прогресс кестесі."),
             ("vocab.html", "Сөздік және карточкалар", "Деңгей мен тақырып бойынша сөздер, іздеу, «жаттадым» белгісі, интервалды қайталау карточкалары."),
             ("grammar.html", "Грамматика анықтамалығы", "Ережелер деңгей бойынша: қысқа түсіндірме, мысал, қазақ тілді оқушылардың жиі қателері."),
             ("phrasebank.html", "IT-фразалар жинағы", "Stand-up, code review, баг-репорт, e-mail, интервью: дайын тіркестер көшіріп алуға ыңғайлы."),
             ("placement.html", "Деңгей анықтау тесті", "30 шақты сұрақ; нәтиже «шамамен A?-B?» және қай сабақтан бастауға болатынын көрсетеді. Болжамды құрал.")]
    tool_html = "\n".join(f'        <a class="oc-card en-tool-card" href="{h}"><h3>{t}</h3><p>{d}</p></a>' for h, t, d in tools)
    return head("English: Ағылшын тілі A0-C1 - AO17",
                f"Ағылшын тілі A0-C1: авторлық қазақша курс. Грамматика, сөздік, оқу, жазу, тыңдау мен айту жаттығулары, IT-ағылшын. {en_plan.TOTAL} сабақ, деңгей анықтау тесті.", "../", extra_css='  <link rel="stylesheet" href="../assets/css/en-course.css">', extra_js='\n  <script defer src="../assets/js/en-home.js"></script>').replace('<meta name="viewport" content="width=device-width, initial-scale=1">\n', '<meta name="viewport" content="width=device-width, initial-scale=1">\n' + INTRO, 1) + shell("../") + f'''
  <div class="layout single wide">
    <article class="content course-home own-course en-course" id="main">
      <section class="py-hero oc-hero" data-c="en" style="--hc:{COLOR};--hc2:{COLOR2};--hglow:{GLOW}">
        <div class="py-hero-text">
          {switch}
          <span class="cx-eyebrow">Авторлық курс · AO17 командасы</span>
          <h1>English Academy <span>A0-C1</span></h1>
          <p>Ағылшын тілін нөлден бастап үйреніңіз: грамматика, ереже, сөздік, оқу, жазу, тыңдау мен айту. Мысалдардың көбі IT және бағдарламалау жұмысынан алынған: stand-up, commit хабарламасы, баг-репорт, code review, e-mail, интервью.</p>
          <div class="hero-actions">
            <a class="btn gold" href="lectures/week-0.html">Бастау: A0 · 1-сабақ <span aria-hidden="true">→</span></a>
            <a class="btn ghost" href="placement.html">Деңгейімді анықтау</a>
            <a class="btn ghost" href="vocab.html">Сөздік</a>
            <a class="btn ghost" href="grammar.html">Грамматика</a>
          </div>
{FILM}          <div class="cx-stats">
            <div><b><!--n:lect_en-->1<!--/n--></b><span>сабақ дайын</span></div><div><b><!--n:plan_en-->{en_plan.TOTAL}<!--/n--></b><span>сабақ жоспарда</span></div><div><b>6</b><span>деңгей</span></div>
          </div>
        </div>
        <div class="py-win" aria-hidden="true">
          <div class="py-win-bar"><i></i><i></i><i></i><span>standup.txt</span></div>
<pre class="py-win-code"><span class="k">Yesterday</span> I <span class="f">fixed</span> a bug in the login page.
<span class="k">Today</span> I <span class="f">am writing</span> tests for it.
I <span class="f">have</span> no blockers.</pre>
          <div class="py-win-out"><span class="p">▶</span> Қазақша:<br><b>Кеше кіру бетіндегі қатені түзеттім.</b><br>Бүгін оған тест жазып жатырмын.<br>Кедергілерім жоқ.<span class="cur"></span></div>
        </div>
      </section>
      <div class="callout warn en-ai-note" id="ai-note">
        <span class="callout-title">Маңызды ескерту</span>
        <p>{NOTE}</p>
      </div>
      <div class="course-progress" aria-live="polite"></div>
      <!-- build:route -->
      <!-- /build:route -->
      <div class="callout tip">
        <span class="callout-title">Алдын ала не білу керек?</span>
        <p>Ештеңе керек емес: курс әліпбиден басталады. Деңгейіңізді білмесеңіз, алдымен <a href="placement.html">деңгей анықтау тестін</a> өтіп көріңіз. Дыбыстау батырмалары браузердің өз дыбыс синтезін қолданады (сыртқы қызметсіз): құлаққап пен Chrome, Edge не Safari ыңғайлы.</p>
      </div>
      {subnav("", "weeks")}
      <h2 id="weeks">Сабақтар</h2>
      <p>{en_plan.TOTAL} сабақ: 6 деңгей, әр деңгейде {en_plan.TOTAL // 6} сабақ; әр деңгей қорытынды жоба-сабақпен бітеді. Әр сабақта мақсаттар, түсіндірме, сөздік, ереже мен жиі қателер, жаттығулар, IT-ағылшын бөлімі және қорытынды тест бар. {ready_note}</p>
{chr(10).join(groups)}
      <section class="oc-block" aria-labelledby="levels">
        <h2 id="levels">Деңгейлер туралы</h2>
        <p>A0-C1 белгілері Еуропалық CEFR шкаласының баспалдақтарына <b>шамамен</b> сәйкес келеді. Ресми емтихан немесе куәлік олардың орнын баспайды: бұл тек өзіңізге бағдар беретін жол.</p>
        <div class="oc-cards">
{levels_cards}
        </div>
      </section>
      <section class="oc-block" aria-labelledby="tools">
        <h2 id="tools">Құралдар</h2>
        <div class="oc-cards en-tools">
{tool_html}
        </div>
      </section>
      <section class="oc-block" aria-labelledby="how">
        <h2 id="how">Қалай оқу керек</h2>
        <p>Жаңа сабақтар жеті қадаммен құрылған. Біз әлемдегі тиімді тіл үйрету тәсілдерінің принциптерін алып, қазақ тілді оқушыға бейімдедік: мазмұнның бәрі өзіміздікі.</p>
        <ol class="oc-steps">
          <li><b>Тыңда.</b> Сабақ ережеден емес, қысқа диалогтан басталады. Алдымен мағынасын болжап көріңіз, аудармасын кейін ашыңыз.</li>
          <li><b>Байқа.</b> Мәтіндегі үлгіні өзіңіз тауып, ережені өзіңіз тұжырымдайсыз. Сосын қазақ тілімен салыстырасыз.</li>
          <li><b>Құрастыр.</b> Сөйлем бір сөзден басталып, біртіндеп ұзарады. Әр қадамда бір ғана жаңа бөлшек қосылады, сондықтан жаттамайсыз.</li>
          <li><b>Тіркестер.</b> Жеке сөз емес, тірі тіркестер үйренесіз: олар сөйлеуді жылдамдатады.</li>
          <li><b>Айт.</b> Үлгіні тыңдап, бірге қайталайсыз (көлеңкелеу): айтылым мен ырғақ осылай қалыптасады.</li>
          <li><b>Қайтала.</b> Әр сабақ алдыңғы сабақтардың сөздерін 1, 3 және 7 сабақ аралықпен өзі қайтарады. Сөздік карточкаларын күніне 5-10 минут ашыңыз.</li>
          <li><b>Қолдан.</b> Сабақ шынайы тапсырмамен бітеді: кездесу келісу, тапсырыс беру, өзіңізді таныстыру. Әр деңгей қорытынды жоба-сабақпен аяқталады.</li>
        </ol>
        <h3 id="serial">Бір оқиға, көп серия</h3>
        <p>A1-ден бастап жаңа сабақтардың «Тыңда» бөлімі - бір сериалдың сериялары. Айда мен Павлодардан келген әзірлеуші Дэн IT-клубта танысады, хакатонға қатысып, кітапхананың брондау ботын жасайды. Әр серия «Алдыңғы сериядан» деген қысқа еске салудан басталып, келесі сабаққа ілмекпен бітеді: кейіпкерлермен бірге сіздің тіліңіз де деңгейден деңгейге өседі.</p>
        <p>Әр тапсырмада <b>нақты өмірдегі миссия</b> бар: дайын сұрақтарды досыңызға қою, үйіңізге дейінгі жолды ағылшынша жазып жіберу, демалысқа шақыру хатын жолдау. Тіл парақта емес, нақты әрекетте бекиді.</p>
        <p class="oc-note">Ұзын сабақты 2-3 отырысқа бөліңіз: әр сабақтың басында ұсынылатын бөлу жазылған. Күн сайын 20 минут аптасына бір рет 3 сағаттан тиімдірек.</p>
        <p class="oc-note">Дыбыстау браузер мүмкіндігіне байланысты: кей құрылғыда ағылшын дауысы болмауы мүмкін. Онда сабақ мәтіні мен қазақша оқылу нұсқасы қалады.</p>
      </section>
      <section class="oc-block oc-project" id="project" aria-labelledby="project-h">
        <h2 id="project-h">Жоба: IT-ағылшын портфолиоң</h2>
        <p>Курс бойы өз жазбаларыңызды бір файлға жинаңыз: бұл жұмыс іздегенде не шетелдік командаға қосылғанда көрсетуге болатын нақты үлгі.</p>
        <ul class="oc-feats"><li>10 commit хабарламасы (Fix, Add, Update, Remove)</li><li>Бір баг-репорт және бір Stack Overflow сұрағы</li><li>Бір апталық stand-up мәтіндері</li><li>Бір ресми e-mail және өзіңізді таныстыру (60 секунд)</li></ul>
        <p class="oc-note">Бұл жобаны автоматты тексеретін жүйе жоқ: сабақтардағы өзін-өзі тексеру критерийлерімен өзіңіз немесе мұғалімнің көмегімен бағалайсыз.</p>
      </section>
      <p class="translator-note">{OWN_NOTE.format(a='<a href="../copyright.html">')}</p>
    </article>
  </div>
''' + FOOT


# ---------------------------------------------------------------- сабақ тұғыры
def pager_links(i):
    return en_method.pager_links(i)


def placeholder(i):
    t, d, _ = lesson(i)
    lab = lesson_label(i)
    prev_, next_ = pager_links(i)
    desc = f"Ағылшын тілі {lab}: {t}. Сабақ жақында жазылады."
    return head(f"English {lab}: {t} - AO17", desc, "../../",
                extra_css='  <link rel="stylesheet" href="../../assets/css/en-course.css">', noindex=True) + shell("../../") + f'''
  {SOON}
  <div class="layout">
    <aside class="toc">
      <h4>Мазмұны</h4>
      <ol></ol>
    </aside>

    <article class="content" id="main">
      <div class="lecture-head" style="--lc:{COLOR}" data-n="{i}">
        <div class="num">{lab}</div>
        <h1>{t}</h1>
        <p>{d}</p>
      </div>

      <h2 id="soon">Бұл сабақ жақында</h2>
      <p>Сабақ әлі жазылып жатыр. Осы кезде <a href="../vocab.html">сөздік</a> пен <a href="../grammar.html">грамматика анықтамалығын</a> қолдануға, ал <a href="../placement.html">деңгей тестін</a> өтуге болады.</p>

      <nav class="pager">
        {prev_}
        {next_}
      </nav>

      <p class="translator-note">{OWN_NOTE.format(a='<a href="../../copyright.html">')}</p>
    </article>
  </div>
''' + FOOT


SOON = "<!-- soon -->"
LV_IDS = en_plan.LV_IDS


# ---------------------------------------------------------------- ортақ беттер
TOOLS = {
    "vocab": ("Сөздік", "Ағылшын сөздігі", "Деңгей мен тақырып бойынша сөздер, іздеу, «жаттадым» белгісі және интервалды қайталау карточкалары.",
              "Ағылшын курсының сөздігі: деңгей мен тақырып бойынша сөздер, іздеу, жатталған сөздерді белгілеу және интервалды қайталау карточкалары.",
              [f"../assets/data/en-vocab-{l}.js" for l in LV_IDS] + ["data/lectures.js"]),
    "grammar": ("Грамматика", "Грамматика анықтамалығы", "Ережелер деңгей бойынша: қысқа түсіндірме, мысалдар және қазақ тілді оқушылардың жиі қателері.",
                "Ағылшын грамматикасының анықтамалығы A0-C1: ереже, мысал және қазақ тілді оқушылардың жиі қателері, іздеу мен деңгей сүзгісі.",
                [f"../assets/data/en-grammar-{l}.js" for l in LV_IDS] + ["data/lectures.js"]),
    "phrasebank": ("IT-фразалар", "IT-ағылшын фразалары", "Stand-up, code review, баг-репорт, e-mail, интервью: дайын тіркестер, көшіру және дыбыстау.",
                   "IT-ағылшын фразалар жинағы: stand-up, code review, баг-репорт, commit, e-mail және интервью тіркестері қазақша аудармасымен.",
                   ["../assets/data/en-phrases.js"]),
    "placement": ("Деңгей тесті", "Деңгей анықтау тесті", "Шамамен 30 сұрақ: нәтиже «шамамен A?-B?» түрінде және қай сабақтан бастауға болатыны көрсетіледі. Болжамды құрал.",
                  "Ағылшын тілінің деңгейін болжамды анықтау тесті: нәтиже шамамен A0-C1 аралығында және қай сабақтан бастау керегі.",
                  ["../assets/data/en-placement.js", "data/lectures.js"]),
}


def tool_page(key):
    label, h1, intro, desc, scripts = TOOLS[key]
    js = "".join(f'\n  <script defer src="{s}"></script>' for s in scripts) + \
         '\n  <script defer src="../assets/js/en-course.js"></script>' + ('\n  <script defer src="../assets/js/en-trainer.js"></script>' if key in ("vocab", "grammar", "phrasebank") else "") + '\n  <script defer src="../assets/js/en-tools.js"></script>'
    warn = ('<div class="callout warn"><span class="callout-title">Болжамды құрал</span><p>Нәтиже ресми емтихан деңгейі емес және IELTS/TOEFL баламасы емес: тек қай сабақтан бастауға болатынын болжайды. '
            'Контентті тәжірибелі ағылшын тілі мұғалімімен тексерген жөн.</p></div>' if key == "placement" else "")
    return head(f"English · {label} - AO17", desc, "../", extra_css='  <link rel="stylesheet" href="../assets/css/en-course.css">', extra_js=js) + shell("../") + f'''
  <div class="layout single wide">
    <article class="content en-tool" id="main">
      <div class="lecture-head" style="--lc:{COLOR}">
        <div class="num">Ағылшын тілі A0-C1 · {label}</div>
        <h1>{h1}</h1>
        <p>{intro}</p>
      </div>
      {subnav("", key)}
      {warn}
      <div class="en-app" id="en-app" data-app="{key}"><p class="en-loading">Жүктелуде...</p></div>
      <noscript><p class="callout warn">Бұл бет JavaScript арқылы жұмыс істейді. Браузерде JavaScript-ті қосыңыз.</p></noscript>
      <p class="translator-note">{OWN_NOTE.format(a='<a href="../copyright.html">')}</p>
    </article>
  </div>
''' + FOOT


def write(path, text, force, replace_if=None):
    path.parent.mkdir(parents=True, exist_ok=True)
    if path.exists() and not force:
        cur = path.read_text(encoding="utf-8")
        if not (replace_if and replace_if(cur)):
            return False
    path.write_text(text, encoding="utf-8")
    return True


def main():
    force = "--force" in sys.argv
    n = 0
    if "--index" in sys.argv or force or not (EN / "index.html").exists():
        (EN / "index.html").parent.mkdir(exist_ok=True)
        (EN / "index.html").write_text(index_page(), encoding="utf-8")
        n += 1
    for key in TOOLS:
        n += write(EN / f"{key}.html", tool_page(key), force)
    for i in range(en_plan.TOTAL):
        n += write(EN / "lectures" / f"week-{i}.html", placeholder(i), force, replace_if=lambda cur: SOON in cur and "--refresh" in sys.argv)
    print(f"en: {n} файл жазылды")


if __name__ == "__main__":
    main()
