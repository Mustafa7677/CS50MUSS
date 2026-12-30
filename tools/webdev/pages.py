# © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама (LICENSE-PROPRIETARY.md, COPYRIGHT.md).
"""«Веб-әзірлеу»: курс беті (webdev/index.html), алты кезең беті (webdev/html.html ...) және «Код алаңы» (webdev/alan.html).
Беттің қаңқасы - page(): ортақ бөліктерін (бас, мәзір, footer) tools/build.py page_text() салады.
Сандардың бәрі сабақ файлдарынан есептеледі; жазылмаған сабақ бетте аталмайды."""
import re

import build as B

from . import plan as P
from . import source as S
from .art import ART

E, EA = S.E, S.EA
OWN_NOTE = ('{what} - AO17 командасының авторлық оқу материалы: мәтіні, мысалдары, тапсырмалары мен деректері өзіміздікі. Harvard CS50 лекциясының аудармасы емес. '
            '© 2026 AO17 командасы, барлық құқықтар қорғалған. <a href="{p}copyright.html">Авторлық құқық және лицензиялар</a>.')
STYLE = '<link rel="stylesheet" href="{p}assets/css/webdev.css">'
ENGINE = '<link rel="stylesheet" href="{p}assets/css/ao-weblab.css">\n  ' + STYLE + '\n  <script defer src="{p}assets/js/ao-weblab.js"></script>'

# Кезең беттерінің мәтіні: не үйренеді, не керек, қандай жобамен бітеді. Сабақтардың аттары мен саны plan.py ішінде.
INFO = {
    "html": {
        "lead": "Бетте не тұратынын HTML айтады: тақырып, мәтін, сурет, кесте, форма. Кезең соңында ауыл мерекесінің толық бетін өз қолыңмен жазасың.",
        "before": "Алдын ала білім керек емес. Файл ашып, пернетақтада тере алсаң, жеткілікті.",
        "goals": ["Бос файлдан бастап толық HTML бетін жазу", "Мәтінді тақырып, абзац, тізім мен сілтемеге бөлу", "Сурет, видео және кестені дұрыс қосу",
                  "Браузердің өзі тексеретін форма жасау", "Пернетақтамен де, экран оқу құралымен де оқылатын бет құру"],
        "project": ("Ауыл мерекесінің беті", "Бағдарламасы, кестесі және тіркелу формасы бар толық бет. Оны қадам-қадаммен құрасың, әр қадамы бөлек тексеріледі. Соңында файлды өз компьютеріңе сақтап, браузерден ашасың."),
        "exam": "тегтер, форма және қолжетімділік",
    },
    "css": {
        "lead": "CSS түс, қаріп, қашықтық пен орналасуды басқарады. Кезең соңында бір бет телефонда да, кең экранда да жинақы көрінетін болады.",
        "before": "HTML кезеңін өт не тег пен атрибутты, тізім мен форманы біл.",
        "goals": ["Керек элементті таңдап, оған стиль беру", "Екі ереже таласқанда қайсысы жеңетінін алдын ала айту", "Элементтің енін, шегінісін және жиегін есептеу",
                  "Flexbox пен Grid арқылы мәзір, карточка және галерея құру", "Бетті тар телефоннан кең экранға дейін бейімдеу"],
        "project": ("Наурыз фестивалінің беті", "Күндізгі және түнгі режимі бар, телефонға да, кең экранға да бейімделетін бет. Көрінісі бірнеше экран енінде тексеріледі."),
        "exam": "селектор, қорап моделі, Flexbox, Grid және бейімделу",
    },
    "js": {
        "lead": "JavaScript бетті іске қосады: батырма басылғанда есептейді, тізімді жаңартады, серверден дерек сұрайды. Бұл - курстың ең ұзақ кезеңі, бәрін шағын қадаммен өтесің.",
        "before": "HTML мен CSS кезеңдері керек. Алғашқы жеті сабақ тек тілдің өзін үйретеді, бетке сегізінші сабақта ораласың.",
        "goals": ["Айнымалы, шарт, цикл және функциямен есеп шығару", "Массив пен объектіден керек деректі алу", "Батырма мен өріске жауап беретін бет жасау",
                  "Серверден дерек сұрап, күту мен қате кезеңін көрсету", "Қате мәтінін оқып, себебін өзің табу"],
        "project": ("Тапсырма тақтасы", "Тапсырма қосатын, орындалғанын белгілейтін, сүзетін және бәрін браузерде сақтайтын қосымша. Алдымен күйі, сосын экраны, соңында оқиғалары жазылады."),
        "exam": "тілдің негізі, DOM, оқиғалар және асинхронды код",
    },
    "ts": {
        "lead": "TypeScript - типтері бар JavaScript. Редактор қатені код іске қосылмай тұрып көрсетеді, ал функцияның не қабылдап, не қайтаратыны көзге көрініп тұрады.",
        "before": "JavaScript кезеңі керек: функция, массив, объект және модуль.",
        "goals": ["Айнымалыға, функцияға және объектіге тип жазу", "Тип қатесін оқып, себебін табу", "Бір мәннің бірнеше түрін тексеріп, бәрін қамту",
                  "Кез келген типпен жұмыс істейтін функция жазу", "Серверден келген деректі тексеріп барып қолдану"],
        "project": ("Шығын есебі", "Типтелген есептеу модулі мен оған жалғанған шағын интерфейс. Типтері де, есептің дұрыстығы да бөлек тексеріледі."),
        "exam": "типтер, union, generics және дайын типтер",
    },
    "react": {
        "lead": "React интерфейсті бөлшектерден құрайды. Дерек өзгерсе, экранды React өзі жаңартады, сенің міндетің - күйді дұрыс ойластыру.",
        "before": "JavaScript кезеңі толық керек. TypeScript оныншы сабақта қажет болады.",
        "goals": ["Экранды компоненттерге бөліп, props арқылы байланыстыру", "State арқылы батырма, форма мен тізімді басқару", "Екі компонентке ортақ күйді дұрыс жерде сақтау",
                  "useEffect-ті керек жерде ғана қолдану", "Props пен оқиғаға тип жазу"],
        "project": ("Кітап сөресі", "Іздеуі, сүзгісі және кітап қосатын формасы бар қосымша. Бетті жауып, қайта ашсаң да, тізім орнында тұрады."),
        "exam": "компонент, күй, эффект және өз хугің",
    },
    "sql": {
        "lead": "Дерекқор мыңдаған жазбаны реттеп сақтайды, ал SQL керегін бір сұраумен табады. Кезең бойы үш оқу дерекқорымен жұмыс істейсің: кітапхана, дүкен, қалааралық автобус.",
        "before": "Алғашқы жеті сабақ басқа кезеңдерге сүйенбейді, SQL-ді бірден бастауға болады. Соңғы жобада аздап JavaScript керек.",
        "goals": ["Кестеден керек баған мен жолды таңдап, реттеу", "Топтап санау, қосынды мен орташа мән шығару", "Екі, үш кестені кілтпен біріктіру",
                  "Кестені өзің жобалап, қате деректі кіргізбеу", "SQL инъекциядан қорғалған сұрау жазу"],
        "project": ("Есеп жобасы", "Терезе функцияларымен рейтинг пен үдемелі қосынды шығарасың, сосын дерекқор бойынша толық есеп құрасың."),
        "exam": "таңдау, топтау, біріктіру және жобалау",
    },
    "full": {
        "lead": "Соңғы сабақ алты кезеңді бір жолға қосады. Сұрау браузерден серверге, одан дерекқорға барып, экранға тізім болып қайтады.",
        "project": ("Шағын толық қосымша", ""),
    },
}

# Кезең терезесі: бір карточкаға әр тіл не қосады. ‹k …› - кілт сөз, ‹f …› - атау, ‹s …› - мәтін.
WINDOW = {
    "html": ("index.html", "‹k <article>›\n  ‹k <h2>›Тау жорығы‹k </h2>›\n  ‹k <p>›Сенбі, сағат 09:00‹k </p>›\n  ‹k <button>›Барамын‹k </button>›\n‹k </article>›",
             '<div class="wd-mini plain"><b>Тау жорығы</b><span>Сенбі, сағат 09:00</span><i>Барамын</i></div>'),
    "css": ("style.css", "‹f article› {\n  ‹k padding›: 16px;\n  ‹k border-radius›: 14px;\n  ‹k background›: ‹s white›;\n}\n‹f button› {\n  ‹k color›: ‹s white›;\n  ‹k background›: ‹s #4d7c0f›;\n}",
            '<div class="wd-mini"><b>Тау жорығы</b><span>Сенбі, сағат 09:00</span><i>Барамын</i></div>'),
    "js": ("script.js", "‹k let› n = 4;\n\nbutton.‹f addEventListener›(‹s \"click\"›, () => {\n  n = n + 1;\n  people.textContent = n;\n});",
           '<div class="wd-mini"><b>Тау жорығы</b><span><u>5</u> адам барады</span><i class="on">Барамын</i></div>'),
    "ts": ("trip.ts", "‹k type› ‹f Trip› = {\n  title: ‹k string›;\n  people: ‹k number›;\n};\n\n‹k const› trip: ‹f Trip› = {\n  title: ‹s \"Тау жорығы\"›,\n  ‹e people›: ‹s \"бес\"›,\n};",
           '<div class="wd-mini err"><b>8-жол</b><code>Type \'string\' is not assignable to type \'number\'.</code><span>people санды күтеді, ал мұнда мәтін тұр.</span></div>'),
    "react": ("Trip.jsx", "‹k function› ‹f Trip›({ title }) {\n  ‹k const› [n, setN] = ‹f useState›(4);\n  ‹k return› (\n    ‹k <article>›\n      ‹k <h2>›{title}‹k </h2>›\n      ‹k <button› onClick={() => ‹f setN›(n + 1)}‹k >›\n        {n} адам\n      ‹k </button>›\n    ‹k </article>›\n  );\n}",
              '<div class="wd-mini"><b>Тау жорығы</b><i>5 адам</i></div><div class="wd-mini"><b>Мұражай</b><i>4 адам</i></div>'),
    "sql": ("query.sql", "‹k SELECT› title, ‹f COUNT›(*) ‹k AS› people\n‹k FROM› trips\n‹k JOIN› guests ‹k ON› guests.trip_id = trips.id\n‹k GROUP BY› trips.id\n‹k ORDER BY› people ‹k DESC›;",
            '<table class="wd-mini tab"><tr><th>title</th><th>people</th></tr><tr><td>Тау жорығы</td><td>5</td></tr><tr><td>Мұражай</td><td>4</td></tr><tr><td>Велосипед сапары</td><td>2</td></tr></table>'),
}

TRY = [
    ("index.html", '<link rel="stylesheet" href="style.css">\n<article>\n  <h1>Тау жорығы</h1>\n  <p>Сенбі, сағат 09:00</p>\n  <p><b id="n">4</b> адам барады</p>\n  <button>Мен де барамын</button>\n</article>\n<script src="script.js"></script>'),
    ("style.css", "body { font-family: sans-serif; background: #f3ecde; }\narticle {\n  max-width: 300px;\n  margin: 16px auto;\n  padding: 20px;\n  background: white;\n  border-radius: 16px;\n}\nh1 { margin: 0; color: #4d7c0f; }\nbutton {\n  width: 100%;\n  padding: 14px;\n  border: 0;\n  border-radius: 10px;\n  background: #4d7c0f;\n  color: white;\n  font-size: 16px;\n}"),
    ("script.js", 'const people = document.querySelector("#n");\nconst button = document.querySelector("button");\n\nbutton.addEventListener("click", () => {\n  people.textContent = Number(people.textContent) + 1;\n});'),
]
FLAG = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 21V4m0 1c4-2.5 7 2 12-.5v9c-5 2.5-8-2-12 .5"/></svg>'


# ---------------------------------------------------------------- қаңқа
def page(rel, title, desc, main, head="", active="", body=""):
    pre = "../" * rel.count("/")
    s = f"""<!DOCTYPE html>
<html lang="kk">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{E(title)} - AO17</title>
  <meta name="description" content="{EA(desc)}">
  <meta name="author" content="AO17 командасы">
  <link rel="stylesheet" href="{pre}assets/fonts/fonts.css">
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/styles/github-dark.min.css">
  <link rel="stylesheet" href="{pre}assets/css/style.css">
  <script defer src="https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/highlight.min.js"></script>
  <script src="{pre}assets/js/main.js"></script>
  {head}
</head>
<body data-license="B"{body}>
  <a class="skip-link" href="#main">Мазмұнға өту</a>
  <header class="topbar">
    <div class="topbar-inner">
      <a class="brand" href="{pre}index.html">AO<span>17</span></a>
      <nav class="nav" aria-label="Негізгі мәзір"></nav>
    </div>
  </header>

{main}

  <footer class="footer"></footer>
</body>
</html>
"""
    return B.page_text(s, rel, pre, active)


def num(n):
    """1234 -> «1 234» (үзілмейтін бос орынмен)."""
    return f"{n:,}".replace(",", "&nbsp;")


def paint(t):
    """‹k сөз› белгісін терезенің түс кластарына айналдырады."""
    return re.sub(r"‹([kfse]) (.*?)›", lambda m: f'<span class="{m.group(1)}">{m.group(2)}</span>', E(t), flags=re.S)


def win(name, code, out):
    return (f'<div class="py-win wd-win" aria-hidden="true">\n          <div class="py-win-bar"><i></i><i></i><i></i><span>{name}</span></div>\n'
            f'<pre class="py-win-code" data-norun>{paint(code)}</pre>\n          <div class="wd-win-out">{out}</div>\n        </div>')


def hero(eyebrow, h1, lead, actions, stats, window, switch=""):
    b = "\n            ".join(f'<a class="btn {c}" href="{h}">{t}</a>' for c, h, t in actions)
    st = "".join(f"<div><b>{num(n)}</b><span>{t}</span></div>" for n, t in stats)
    return f"""      <section class="py-hero oc-hero" data-c="webdev" style="--hc:{P.COLOR};--hc2:{P.COLOR2};--hglow:rgb(163 230 53 / .28)">
        <div class="py-hero-text">
          {switch}<span class="cx-eyebrow">{eyebrow}</span>
          <h1>{h1}</h1>
          <p>{lead}</p>
          <div class="hero-actions">
            {b}
          </div>
          <div class="cx-stats">{st}</div>
        </div>
        {window}
      </section>"""


def total(ls):
    """Сабақтар тізімінің сандары."""
    return {"n": len(ls), "live": sum(len(L.live) for L in ls), "predict": sum(len(L.predict) for L in ls), "tasks": sum(len(L.tasks) for L in ls),
            "tests": sum(len(t.get("tests", [])) for L in ls for t in L.tasks), "quiz": sum(len(L.quiz) for L in ls), "min": sum(L.meta["time"] for L in ls)}


def hours(m):
    return f"{m} минут" if m < 90 else f"{num(round(m / 60))} сағат"


def row(L, full=False):
    """Сабақ жолы: курс бетінде қысқа, кезең бетінде сипаттамасымен. .status мәтінін main.js initCourseHome «Оқылды ✓» қылады."""
    _s, _slug, t, d = P.LESSONS[L.n]
    more = f"<small>{E(d)}</small>" if full else ""
    k = f"{len(L.tasks)} тапсырма · " if full else ""
    return f'<li data-id="week-{L.n}"><a href="lectures/week-{L.n}.html"><b>{P.place(L.n)}</b><span class="wd-lt">{E(t)}{more}</span><span class="status ready">{k}{L.meta["time"]} мин</span></a></li>'


def wait(st, k):
    left = len(st["lessons"]) - k
    return f'<p class="wd-wait">{f"Тағы {left}" if k else "Осы кезеңнің"} {"сабақ жазылып жатыр" if k else "сабақтары жазылып жатыр"}.</p>' if left else ""


# ---------------------------------------------------------------- курс беті
def stop(i, st, ls):
    """Жолдың бір аялдамасы: кезең, сабақтары, жобасының нобайы."""
    x, full = INFO[st["id"]], st["id"] == "full"
    head = f'<h3>{E(st["name"])}</h3>' if full else f'<h3><a href="{st["id"]}.html">{E(st["name"])}</a></h3>'
    cnt = f"{len(ls)} сабақ" if len(ls) == len(st["lessons"]) else f"{len(ls)}/{len(st['lessons'])} сабақ дайын"
    items = "".join(row(L) for L in ls)
    if full:
        body = f'<ol class="wd-ls">{items}</ol>' if ls else ""
    else:
        body = (f'<details class="wd-more"{" open" if i == 1 else ""}><summary><b>Сабақтары</b> <span class="wd-cnt">{cnt}</span></summary><ol class="wd-ls">{items}</ol></details>' if ls else "") + wait(st, len(ls))
    return f"""        <li class="wd-stop" id="{st['id']}">
          <span class="wd-no" aria-hidden="true">{FLAG if full else i}</span>
          <div class="wd-body">{head}<p class="wd-motto">{E(st["motto"])}</p><p>{E(x["lead"])}</p>{body}</div>
          <figure class="wd-pic">{ART[st["id"]]()}<figcaption><span>{"Нәтижесі" if full else "Жобасы"}</span> {E(x["project"][0])}</figcaption></figure>
        </li>"""


def hub(by, dbs):
    ls = [L for st in P.STAGES for L in by[st["id"]]]
    t, first = total(ls), ls[0] if ls else None
    sw = '<nav class="cx-switch" aria-label="Курсты таңдау"></nav>\n          '
    act = ([("gold", f"lectures/week-{first.n}.html", f'Бастау: {P.label(first.n)} <span aria-hidden="true">→</span>')] if first else []) + [
        ("ghost", "#try", "Қазір байқап көру"), ("ghost", "alan.html", "Код алаңы"), ("ghost", "../exam.html?course=webdev", "Қорытынды емтихан"), ("ghost", "../map.html?course=webdev", "Курс картасы")]
    way = "\n".join(stop(i, st, by[st["id"]]) for i, st in enumerate(P.STAGES, 1))
    files = "".join(f'<pre data-file="{f}" data-lang="{f.rsplit(".", 1)[1]}"><code class="language-{S.LANG[f.rsplit(".", 1)[1]]}">{E(c)}</code></pre>' for f, c in TRY)
    base = [d for k, d in dbs.items() if d["tables"] and not d["like"]]
    facts = [(num(t["n"]), "сабақ", f"барлығы шамамен {hours(t['min'])}: сабақтарда көрсетілген минуттардың қосындысы"),
             (num(t["live"] + t["predict"]), "жанды мысал", f"соның ішінде {num(t['predict'])} болжау: алдымен жауабыңды айтасың, сосын код орындалады"),
             (num(t["tasks"]), "тапсырма", f"{num(t['tests'])} талабы автоматты тексеріледі, әрқайсысының өз хабары бар"),
             (num(t["quiz"]), "тест сұрағы", "әр жауаптың түсіндірмесі бар"),
             (num(len(base) if by["sql"] else 0), "оқу дерекқоры", f"{sum(len(d['tables']) for d in base)} кесте, {num(sum(x['rows'] for d in base for x in d['tables']))} жол. Адамдар да, сандар да ойдан алынған")]
    dl = "".join(f"<div><dt>{n}</dt><dd><b>{w}</b> {d}</dd></div>" for n, w, d in facts if n != "0")
    main = f"""  <div class="layout single wide">
    <article class="content course-home own-course wd-home" id="main" role="main">
{hero("Авторлық курс · AO17 командасы", "Веб-<span>әзірлеу</span>", "Сайт пен қосымшаны нөлден жасап үйрен. Кодты браузердің өзінде жазасың, ештеңе орнатпайсың, әр тапсырманың талаптары бірден тексеріледі.",
      act, [(t["n"], "сабақ"), (t["tasks"], "тапсырма"), (t["quiz"], "тест сұрағы")], win(*WINDOW["css"]), sw)}
      <div class="course-progress" aria-live="polite"></div>

      <section class="oc-block wd-try" aria-labelledby="try">
        <h2 id="try">Қазір байқап көр</h2>
        <p>Мына карточка үш файлдан тұрады: <code>index.html</code> мазмұнын, <code>style.css</code> көрінісін, <code>script.js</code> қимылын береді. Үшеуін де өзгертіп көр.</p>
        <ol class="wd-tries">
          <li><code>index.html</code> ішінде «Тау жорығы» орнына өз жоспарыңды жаз.</li>
          <li><code>style.css</code> ішінде <code>#4d7c0f</code> түсі екі жерде тұр. Екеуін де <code>crimson</code> қыл.</li>
          <li><code>script.js</code> ішінде <code>+ 1</code> орнына <code>+ 10</code> жаз да, беттегі батырманы бас.</li>
        </ol>
        <figure class="wd-live" data-wd="hub-try" data-kind="web" data-view="page" data-h="300">
<div class="wd-src">{files}</div>
<figcaption>Өзгерткен соң «Іске қосу» батырмасын бас. Бірдеңе бұзылып қалса, «Бастапқы күй» бәрін қайтарады.</figcaption>
</figure>
      </section>

      <!-- build:route --><!-- /build:route -->

      <section class="oc-block" aria-labelledby="weeks">
        <h2 id="weeks">Алты кезең, бір жол</h2>
        <p>Әр кезең алдыңғысына сүйенеді, сондықтан ретімен жүрген тиімді. Тек SQL-ді бөлек бастай беруге болады. Әр кезең жобамен бітеді, нобайы қасында тұр.</p>
        <ol class="wd-way">
{way}
        </ol>
      </section>

      <section class="oc-block" aria-labelledby="how">
        <h2 id="how">Бір сабақ қалай өтеді</h2>
        <ol class="oc-steps">
          <li><b>Мысалды көресің.</b> Код пен оның нәтижесі қатар тұрады. Кодты сол жерде өзгертіп, бетте не өзгергенін бақылайсың.</li>
          <li><b>Алдымен болжайсың.</b> Код не береді? Жауабыңды таңдайсың, сосын код шынымен орындалып, дұрысын өзі көрсетеді.</li>
          <li><b>Тапсырма жазасың.</b> Оңайдан қиынға қарай. Әр талап бөлек тексеріледі, өтпей қалса, не жетпейтіні айтылады. Тұрып қалсаң, үш кеңес бар.</li>
          <li><b>Қатесін табасың.</b> Кей тапсырмада жұмыс істемейтін дайын код беріледі. Оны жөндеу - әзірлеушінің күнделікті ісі.</li>
          <li><b>Қайталайсың.</b> Соңында қысқа конспект, терминдер, карточка, ойын және тест.</li>
        </ol>
      </section>

      <section class="oc-block" aria-labelledby="facts">
        <h2 id="facts">Ішінде не бар, не жоқ</h2>
        <div class="wd-facts">
          <dl>{dl}</dl>
          <div>
            <h3>Бұл курста жоқ</h3>
            <ul>
              <li><b>Сервер бағдарламасы.</b> Node.js, Docker және бұлт кірмейді. Соңғы сабақта сұраудың жолын оқу серверінде көресің.</li>
              <li><b>Кодсыз құрастырғыш.</b> Дайын үлгіден сайт жинау үйретілмейді, бәрін кодпен жазасың.</li>
              <li><b>Талғамды бағалау.</b> Тексеру - дәл ереже: керек элемент бар ма, есеп дұрыс шықты ма. Дизайның әдемі ме, кодың оқуға жеңіл ме, оны бағаламайды.</li>
              <li><b>Жұмысқа кепілдік.</b> Курс негіз бен бірнеше жоба береді, әрі қарай тәжірибе керек.</li>
            </ul>
          </div>
        </div>
      </section>

      <section class="oc-block" aria-labelledby="teach">
        <h2 id="teach">Мұғалімге</h2>
        <div class="oc-cards">
          <div class="oc-card"><h3>Сыныпта</h3><p>Болжау сұрағын үлкен экранға шығарыңыз. Сынып жауабын айтады, сосын код орындалып, кімнің дұрыс екенін өзі көрсетеді.</p></div>
          <div class="oc-card"><h3>Қағазда</h3><p><a href="../komekshi.html">Мұғалімнің көмекшісі</a> сабақтың тест сұрақтарынан жұмыс парағын, шығу парағын және екі нұсқалы бақылау жұмысын құрады.</p></div>
          <div class="oc-card"><h3>Нәтижесі</h3><p>Сыныпқа қосылған оқушының оқыған сабағы, тесті және тапсырма саны <a href="../teacher.html">мұғалім кабинетінде</a> көрінеді. Оқушы жазған кодтың өзі жіберілмейді.</p></div>
        </div>
      </section>

      <section class="oc-block wd-faq" aria-labelledby="faq">
        <h2 id="faq">Қысқа жауаптар</h2>
        <details><summary>Телефонмен оқуға бола ма?</summary><div class="details-body"><p>Болады. Код пен нәтиже екі қойындыда тұрады, <code>&lt;</code>, <code>{{</code>, <code>;</code> сияқты белгілер бөлек қатарға шығарылған. Үлкен жобаны компьютерде жазған ыңғайлырақ.</p></div></details>
        <details><summary>Бірдеңе орнату керек пе?</summary><div class="details-body"><p>Жоқ, код браузерде орындалады. Өз компьютеріңде жазғың келсе, HTML кезеңінің бірінші сабағында файлды қалай жасап, қалай ашу керегі көрсетілген.</p></div></details>
        <details><summary>Жазған кодым қайда сақталады?</summary><div class="details-body"><p>Осы құрылғының браузерінде. Аккаунтпен кірсең, кабинетіңе қай тапсырманы өткенің ғана жазылады, кодтың өзі ешқайда кетпейді.</p></div></details>
        <details><summary>Кезеңді аттап кетуге бола ма?</summary><div class="details-body"><p>Болады. Білетініңе сенімді болсаң, сол кезеңнің емтиханын тапсырып көр. TypeScript пен React-ке JavaScript міндетті түрде керек.</p></div></details>
        <details><summary>CS50 Web курсынан айырмасы неде?</summary><div class="details-body"><p><a href="../web/index.html">CS50 Web</a> - Harvard курсының аудармасы, оның басты бөлігі Python мен Django. Бұл курс интерфейске тереңірек кіреді: CSS, TypeScript, React. Тапсырмалары да беттің өзінде тексеріледі. Екеуі бірін-бірі толықтырады.</p></div></details>
        <details><summary>Сертификат беріле ме?</summary><div class="details-body"><p>Иә, барлық сабақты оқып, емтихан тапсырған соң. Нақты шарттары <a href="../certificate.html?course=webdev">сертификат бетінде</a> тұр.</p></div></details>
      </section>

      <p class="translator-note">{OWN_NOTE.format(p="../", what="Бұл курс")}</p>
    </article>
  </div>"""
    return page("webdev/index.html", "Веб-әзірлеу: HTML, CSS, JavaScript, TypeScript, React, SQL",
                f"Сайт пен қосымша жасауды нөлден үйрететін авторлық қазақша курс: {t['n']} сабақ, {t['tasks']} тапсырма. Код браузерде жазылып, бірден тексеріледі.",
                main, ENGINE.format(p="../"), "index", ' data-course="webdev"')


# ---------------------------------------------------------------- кезең беті
def bases(dbs):
    """SQL кезеңінің оқу дерекқорлары: аты, не туралы, көлемі."""
    out = "".join(f'<div class="oc-card"><h3>{E(d["name"])}</h3><p>{E(d["about"])}</p><p class="oc-note">{len(d["tables"])} кесте, {num(sum(x["rows"] for x in d["tables"]))} жол</p></div>' for d in dbs.values() if d["tables"] and not d["like"])
    return f"""      <section class="oc-block" aria-labelledby="bases">
        <h2 id="bases">Үш оқу дерекқоры</h2>
        <p>Деректерін өзіміз құрадық: адамдардың аты да, сандар да ойдан алынған. Кей жазбада бос мән бар, өйткені нағыз дерекқор да сондай.</p>
        <div class="oc-cards">{out}</div>
      </section>
"""


def stage_page(sid, ls, dbs):
    st, x, i = P.BY_ID[sid], INFO[sid], P.PAGES.index(sid)
    t, low = total(ls), st["motto"][:1].lower() + st["motto"][1:]
    act = [("gold", f"lectures/week-{ls[0].n}.html", 'Бастау: 1-сабақ <span aria-hidden="true">→</span>'), ("ghost", f"../exam.html?course=webdev&amp;stage={sid}", "Кезең емтиханы")] if ls else []
    act.append(("ghost", "index.html", "Барлық кезең"))
    goals = "".join(f'<li><span class="oc-n" aria-hidden="true">{k}</span><div><b>{E(g)}</b></div></li>' for k, g in enumerate(x["goals"], 1))
    items = "".join(row(L, True) for L in ls)
    name, text = x["project"]
    last = P.minmax(sid)[1]
    go = f'<p><a class="btn gold" href="lectures/week-{last}.html">Жобаны ашу <span aria-hidden="true">→</span></a></p>' if ls and ls[-1].n == last else ""
    prev = f'<a href="{P.PAGES[i - 1]}.html"><small>Алдыңғы кезең</small>← {P.BY_ID[P.PAGES[i - 1]]["name"]}</a>' if i else '<a href="index.html"><small>Курс</small>← Веб-әзірлеу</a>'
    nxt = f'<a class="next" href="{P.PAGES[i + 1]}.html"><small>Келесі кезең</small>{P.BY_ID[P.PAGES[i + 1]]["name"]} →</a>' if i + 1 < len(P.PAGES) else '<a class="next" href="index.html#full"><small>Курстың соңы</small>Бәрін біріктіру →</a>'
    stats = [(t["n"], "сабақ"), (t["tasks"], "тапсырма"), (t["quiz"], "тест сұрағы")] if ls else [(len(st["lessons"]), "сабақ жоспарда")]
    exam = f'<p class="wd-exam">Өзіңді тексер: <a href="../exam.html?course=webdev&amp;stage={sid}">{E(st["name"])} емтиханы</a>. Сұрақтары осы кезеңнің сабақтарынан алынады: {x["exam"]}.</p>' if ls else ""
    main = f"""  <div class="layout single wide">
    <article class="content course-home own-course wd-home wd-stage" id="main" role="main">
{hero(f"Веб-әзірлеу · {i + 1}-кезең", f"{E(st['name'])}: <span>{E(low)}</span>", E(x["lead"]), act, stats, win(*WINDOW[sid]))}{chr(10) + '      <div class="course-progress" aria-live="polite"></div>' if ls else ""}
      <div class="callout tip">
        <span class="callout-title">Бастамас бұрын</span>
        <p>{E(x["before"])}</p>
      </div>

      <section class="oc-block" aria-labelledby="outcomes">
        <h2 id="outcomes">Кезең соңында қолыңнан келеді</h2>
        <ul class="oc-outcomes wd-aims">{goals}</ul>
      </section>

      <section class="oc-block" aria-labelledby="weeks">
        <h2 id="weeks">Сабақтар</h2>
        {f'<ol class="wd-ls wd-full wd-way">{items}</ol>' if ls else ""}{wait(st, len(ls))}{exam}
      </section>

{bases(dbs) if sid == "sql" else ""}      <section class="oc-block oc-project wd-proj" id="project" aria-labelledby="project-h">
        <div><p class="wd-motto">Қорытынды жоба</p><h2 id="project-h">{E(name)}</h2><p>{E(text)}</p>{go}</div>
        {ART[sid]()}
      </section>

      <nav class="pager" aria-label="Кезеңдер">
        {prev}
        {nxt}
      </nav>
      <p class="translator-note">{OWN_NOTE.format(p="../", what="Бұл курс")}</p>
    </article>
  </div>"""
    return page(f"webdev/{sid}.html", f"{st['name']}: {low}", f"{x['lead']} Веб-әзірлеу курсының {i + 1}-кезеңі, {len(st['lessons'])} сабақ.", main, STYLE.format(p="../"), "", ' data-course="webdev"')


# ---------------------------------------------------------------- «Код алаңы»
def alan():
    main = f"""  <div class="layout single wide">
    <article class="content wd-alan-page" id="main" role="main">
      <div class="lecture-head" style="--lc:{P.COLOR}">
        <div class="num">Веб-әзірлеу</div>
        <h1>Код алаңы</h1>
        <p>Мұнда тапсырма да, баға да жоқ. Үлгіні таңда, файлдарды қалағаныңша өзгерт, нәтижесін бірден көр. Жұмысың осы құрылғыда сақталады, оны бір файл не zip етіп жүктеп аласың.</p>
      </div>
      <div class="wd-alan" id="alan" data-wd-alan></div>
      <noscript><p class="wd-wait">Код алаңы JavaScript қосулы болғанда ғана жұмыс істейді.</p></noscript>
      <section class="oc-block" aria-labelledby="alan-how">
        <h2 id="alan-how">Білген жөн</h2>
        <ul>
          <li><b>Интернет жоқ.</b> Код оқшауланған терезеде орындалады, сыртқы сурет, қаріп не кітапхана жүктелмейді. React пен SQLite ішінде дайын тұр.</li>
          <li><b>Тоқтамайтын цикл.</b> Екі секундтан ұзақ айналған циклді алаң өзі тоқтатып, қай жолда екенін айтады.</li>
          <li><b>Жүктеп алу.</b> Файлды компьютерге сақтап, кез келген редакторда жалғастыра аласың. Браузер тарихын тазаласаң, осындағы көшірме өшеді, сондықтан керек жұмысты жүктеп қой.</li>
        </ul>
        <p>Ретімен үйренгің келсе, <a href="index.html">курстың бетіне</a> өт.</p>
      </section>
      <p class="translator-note">{OWN_NOTE.format(p="../", what="Бұл бет")}</p>
    </article>
  </div>"""
    return page("webdev/alan.html", "Код алаңы: HTML, CSS, JavaScript, TypeScript, React, SQL",
                "Веб-әзірлеу курсының еркін алаңы: HTML, CSS, JavaScript, TypeScript, React пен SQL кодын браузерде жазып, іске қосып, жүктеп ал.", main, ENGINE.format(p="../"))


def pages(lessons, dbs):
    by = {st["id"]: [L for L in lessons if P.LESSONS[L.n][0] == st["id"]] for st in P.STAGES}
    out = {"webdev/index.html": hub(by, dbs), "webdev/alan.html": alan()}
    out.update({f"webdev/{sid}.html": stage_page(sid, by[sid], dbs) for sid in P.PAGES})
    return out
