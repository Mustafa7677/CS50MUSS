# © 2026 AO17 командасы. All Rights Reserved.
"""AO17 University Exam Lab: academy/examlab/*.html (жария беттер, тегін).

Университеттің C++ және Java пәндері бойынша Midterm, Endterm және Final емтихандарына дайындайтын тренажердің сегіз беті:
басты бет (тіл мен емтихан, дайындық профилі, 7 деңгей, жоспар, диагностика мен қорытынды емтиханның салыстыруы, syllabus),
жаттығу (бейімделетін кезек және Boss Fight), Visual Debugger, паттерндер, емтихан тұзақтары, алгоритмдік есептер, емтихан
(экранда не қағазда) және Skill DNA (дәлелге негізделген дағдылар профилі мен алғышарттар картасы, xl-brain.js). Беттің мазмұнын браузерде генераторлар жасайды (assets/js/xl-*.js), интерфейс - assets/js/ao17-examlab.js.
Мазмұн көлемі ойдан жазылмайды: тексерілген шаблон мен нұсқа саны docs/examlab-verify.json файлынан алынады (tools/examlab_verify.js).
"""
import html
import json
import re
from pathlib import Path

E = lambda s: html.escape(str(s), quote=True)  # noqa: E731
N = lambda n: f"{n:,}".replace(",", "\u00a0")  # noqa: E731  мыңдықтар бос орынмен: 4 368
ROOT = Path(__file__).resolve().parents[2]
DIR = "academy/examlab"
REPORT = ROOT / "docs" / "examlab-verify.json"
CORE = ("assets/js/xl-interp.js", "assets/js/xl-gen.js", "assets/js/xl-traps.js", "assets/js/xl-problems.js", "assets/js/xl-core.js", "assets/js/xl-brain.js")
STYLES = ("assets/css/ao17-editor.css", "assets/css/ao17-examlab.css")

# (файл, мәзірдегі атауы, беттің тақырыбы, сипаттамасы)
VIEWS = [
    ("index", "Басты", "University Exam Lab: C++ және Java емтихандарына дайындық",
     "Университеттің Midterm, Endterm және Final емтихандарына C++ не Java бойынша дайындық: диагностика, 7 деңгей, жеке жоспар, емтихан симуляторы. Нәтиже бұрын көрмеген емтиханмен өлшенеді."),
    ("train", "Жаттығу", "Exam Lab: жаттығу және Boss Fight",
     "Әлсіз тақырыпқа бейімделетін жаттығу: код нәтижесі, қатені тап, тұзақтар, теория, паттерн. Әр деңгейдің соңында Boss Fight."),
    ("debugger", "Visual Debugger", "Exam Lab: Visual Debugger",
     "C++ не Java кодын қадаммен орында: шақыру стегі, айнымалылар, массивтер, көрсеткіштер, үйіндідегі нысандар, конструктор мен деструктор."),
    ("patterns", "Паттерндер", "Exam Lab: 8 алгоритмдік паттерн",
     "Жиілікті санау, екі көрсеткіш, жылжымалы терезе, префикс қосынды, екілік іздеу, стек, бэктрекинг, динамикалық бағдарламалау: әрқайсысы 5 көрнекі жағдаймен."),
    ("traps", "Тұзақтар", "Exam Lab: емтихан тұзақтары",
     "Емтиханда жиі кездесетін тұзақ сұрақтар: полиморфизм, static, String-ті салыстыру, көрсеткіштер, бүтін бөлу. Әр қате жауап - нақты қате түсінік."),
    ("problems", "Есептер", "Exam Lab: алгоритмдік есептер",
     "Жеңіл, орта және қиын алгоритмдік есептер C++ не Java-да: тесттер, уақыт шегі, кеңес баспалдағы және қатенің себебі."),
    ("exam", "Емтихан", "Exam Lab: емтихан симуляторы",
     "Midterm, Endterm не Final құрылымындағы емтихан: уақыт, бөлімдер, ұпай. Экранда не қағазда тапсыруға болады; әр билет жаңа нұсқа."),
    ("dna", "Skill DNA", "Exam Lab: Skill DNA және дағдылар картасы",
     "27 дағдының дәлелге негізделген картасы: әр пайыздың артында емтихан, Boss Fight не кеңессіз шығарылған есеп. Алғышарттар, келесі қадам, түп себеп және C++ мен Java дәрістері."),
]
TOOLS = [  # басты беттегі құралдар
    ("train", "Жаттығу", "Бейімделетін кезек: әлсіз дағдыға көбірек есеп. Кеңес баспалдағы: бағыт, паттерн, псевдокод, толық шешім."),
    ("debugger", "Visual Debugger", "Кодты қадаммен орында: стек, үйінді, көрсеткіштер, конструктор мен деструктордың реті."),
    ("patterns", "Паттерндер", "8 паттерн, әрқайсысы 5 көрнекі жағдаймен: белгілері, күрделілігі, үлгі коды, жиі қателер."),
    ("traps", "Тұзақтар", "4 нұсқалы тұзақ сұрақтар. Әр қате нұсқа - нақты қате түсініктің бағдарламасы."),
    ("problems", "Есептер", "Жеңіл, орта, қиын: тесттер, уақыт шегі және қатенің ықтимал себебі."),
    ("exam", "Емтихан", "Midterm, Endterm, Final: уақыт, бөлімдер, ұпай. Экранда не қағазда."),
    ("dna", "Skill DNA", "Әр дағды және оның дәлелі: алғышарттар картасы, келесі қадам, дәріс сілтемелері. JSON-ға жүктеуге болады."),
]
SKILL_GROUPS = [("basics", "Syntax & Basics"), ("loops", "Loops & Arrays"), ("algo", "Algorithms"), ("oop", "Object-Oriented Programming"), ("complex", "Complex Problem Solving")]


def report():
    return json.loads(REPORT.read_text(encoding="utf-8"))


def _template_count():
    """JS файлдарындағы тіркелген шаблон саны (T, TT, P және x-pattern): тексеріс есебімен сәйкес болуы керек."""
    n = 0
    for f in ("xl-gen.js", "xl-traps.js", "xl-problems.js"):
        s = (ROOT / "assets" / "js" / f).read_text(encoding="utf-8")
        n += len(re.findall(r"^\s*(?:T|TT|P|TB)\(\{\s*id:\s*\"", s, re.M))
    return n


def validate():
    errs = []
    if not REPORT.exists():
        return ["examlab: docs/examlab-verify.json жоқ: node tools/examlab_verify.js 30 іске қосылмаған"]
    r = report()
    if r.get("fail") or r.get("generatorErrors"):
        errs.append(f"examlab: тексеріс есебінде қате бар (fail {r.get('fail')}, генератор {r.get('generatorErrors')})")
    for k in ("templates", "variants", "checks", "wrongSolutions", "judgeChecks", "byKind", "compilers"):
        if k not in r:
            errs.append(f"examlab: тексеріс есебінде «{k}» өрісі жоқ")
    n = _template_count()
    if r.get("templates") != n:
        errs.append(f"examlab: JS-те {n} шаблон, ал тексеріс есебінде {r.get('templates')}: tools/examlab_verify.js-ті қайта іске қос")
    if not r.get("debuggerSamples"):
        errs.append("examlab: Visual Debugger мысалдары тексерілмеген (debuggerSamples)")
    for f in CORE + ("assets/js/xl-samples.js", "assets/js/ao17-examlab.js", "assets/css/ao17-examlab.css"):   # xl-brain.js-тің графы: tests/academy/xlbrain.test.js
        if not (ROOT / f).exists():
            errs.append(f"examlab: {f} жоқ")
    return errs


def _nav(cur):
    cur_attr = ' aria-current="page"'
    items = "".join(f'<li><a href="{v}.html"{cur_attr if v == cur else ""}>{E(lbl)}</a></li>' for v, lbl, _t, _d in VIEWS)
    return f'<nav class="xl-nav" aria-label="Exam Lab бөлімдері"><a class="xl-nav-brand" href="index.html">Exam Lab</a><ul>{items}</ul></nav>'


def _shell(view, inner, extra_cls=""):
    crumb = "" if view == "index" else ' / <a href="index.html">University Exam Lab</a>'
    here = "University Exam Lab" if view == "index" else dict((v, lbl) for v, lbl, _t, _d in VIEWS)[view]
    return f"""  <div class="layout single wide">
    <article class="content xl xl-{view}{(' ' + extra_cls) if extra_cls else ''}" id="main" data-xl-view="{view}">
      <p class="ac-crumb"><a href="../index.html">Академия</a>{crumb if view != "index" else ""} / {E(here)}</p>
      {_nav(view)}
{inner}
      <noscript><p class="xl-noscript">Exam Lab JavaScript арқылы жұмыс істейді: есептер браузерде жасалып, код браузерде орындалады.</p></noscript>
    </article>
  </div>"""


def _settings():
    return """<div class="xl-set" data-xl-settings>
          <fieldset class="xl-seg"><legend>Тіл</legend><label><input type="radio" name="xl-lang" value="cpp"> C++</label><label><input type="radio" name="xl-lang" value="java"> Java</label></fieldset>
          <fieldset class="xl-seg"><legend>Емтихан</legend><label><input type="radio" name="xl-exam" value="midterm"> Midterm</label><label><input type="radio" name="xl-exam" value="endterm"> Endterm</label><label><input type="radio" name="xl-exam" value="final"> Final</label></fieldset>
          <label class="xl-date"><span>Емтихан күні</span><input type="date" data-xl-date></label>
        </div>"""


def _film():
    """Exam Lab-тың фильмі (film/examlab/, tools/film_kit.py)."""
    import film_kit as FK
    return FK.link_html("examlab", "../../")


def hub_html():
    r = report()
    k = r["byKind"]
    kinds = [("trace", "Код нәтижесі"), ("bug", "Қатені тап"), ("trap", "Тұзақ"), ("theory", "Теория, Big-O"), ("pattern", "Паттернді таны"), ("problem", "Алгоритмдік есеп")]
    krows = "".join(f'<tr><th scope="row">{E(lbl)}</th><td>{N(k.get(kid, 0))}</td></tr>' for kid, lbl in kinds)
    wide = ' class="xl-tool-wide"'   # Skill DNA - барлық құралдың жиынтығы: тордың соңғы толық жолы
    tools = "".join(f'<li{wide if v == "dna" else ""}><a href="{v}.html"><b>{E(t)}</b><span>{E(d)}</span></a></li>' for v, t, d in TOOLS)
    groups = "".join(f'<li data-g="{g}"><span class="xl-pf-n" lang="en">{E(en)}</span><span class="xl-pf-bar"><i></i></span><b class="xl-pf-v">-</b></li>' for g, en in SKILL_GROUPS)
    inner = f"""      <header class="xl-hero">
        <div class="xl-hx">
          <h1>University Exam Lab</h1>
          <p class="xl-sub">C++ және Java: Midterm, Endterm, Final</p>
          <p class="xl-lede">Университет емтиханына дайындайтын тренажер. Алдымен диагностикалық емтихан тапсырасың, сосын жүйе әлсіз тақырыбыңа есеп береді, ал соңында бұрын көрмеген емтиханды тапсырасың. Өлшейтініміз шығарған есеп саны емес, екі емтиханның айырмасы.</p>
          {_settings()}
          <p class="xl-cta"><a class="btn gold" href="exam.html?mode=diagnostic" data-xl-start>Диагностикадан бастау</a> <a class="btn secondary" href="train.html">Жаттығу</a></p>
          {_film()}
        </div>
        <figure class="xl-ticket" aria-labelledby="xl-tk-h" data-xl-ticket>
          <div class="xl-tk-top"><h2 id="xl-tk-h">Емтихан билеті</h2><p class="xl-tk-no">№ <b data-tk-no>------</b></p></div>
          <dl class="xl-tk-meta"><div><dt>Емтихан</dt><dd data-tk-type>-</dd></div><div><dt>Тіл</dt><dd data-tk-lang>-</dd></div><div><dt>Уақыты</dt><dd data-tk-min>-</dd></div></dl>
          <ol class="xl-tk-sec" data-tk-sec></ol>
          <div class="xl-tk-q" data-tk-q><p class="xl-tk-ql">1-сұрақ</p><pre class="xl-pre" data-tk-code tabindex="0"></pre><p data-tk-prompt></p></div>
          <figcaption>Билет нөмірі - генератордың сиді: сол нөмір әрқашан сол билетті жинайды, басқа нөмір - басқа сұрақтар.</figcaption>
          <p class="xl-tk-act"><button type="button" class="btn secondary" data-tk-new>Басқа билет</button> <a class="btn secondary" href="exam.html" data-tk-take>Осы билетті тапсыру</a> <a class="btn secondary" href="exam.html?paper=1" data-tk-paper>Қағазға басу</a></p>
        </figure>
      </header>
      <section class="xl-sec xl-metric" aria-labelledby="h-metric">
        <h2 id="h-metric">Нәтиже: диагностика және бұрын көрмеген емтихан</h2>
        <ol class="xl-steps">
          <li><b>Диагностика.</b> Таңдалған емтихан құрылымында, кеңессіз. Бастапқы деңгейің.</li>
          <li><b>Дайындық.</b> Әлсіз тақырыптарға жаттығу, деңгейлер мен Boss Fight.</li>
          <li><b>Қорытынды емтихан.</b> Сол құрылым, бірақ бұрын көрмеген нұсқалар.</li>
        </ol>
        <div class="xl-cmp" data-xl-progress aria-live="polite"></div>
      </section>
      <div class="xl-two">
        <section class="xl-sec" aria-labelledby="h-prof">
          <h2 id="h-prof">Дайындық профилі</h2>
          <p class="xl-gi">Әр топ - оның дағдыларының меңгеру ықтималдығының орташасы (Bayesian Knowledge Tracing). Жаңа студентте бәрі 20%-дан басталады.</p>
          <ul class="xl-pf" data-xl-profile>{groups}</ul>
          <p class="xl-pf-more"><a href="dna.html">Skill DNA: әр дағды, оның дәлелі және алғышарттары</a></p>
        </section>
        <section class="xl-sec" aria-labelledby="h-plan">
          <h2 id="h-plan">Әлсіз тақырыптар және жоспар</h2>
          <div data-xl-plan aria-live="polite"></div>
        </section>
      </div>
{_method()}
      <section class="xl-sec" aria-labelledby="h-levels">
        <h2 id="h-levels">7 деңгей</h2>
        <p class="xl-gi">Келесі деңгей алдыңғы деңгейдің Boss Fight-ынан кемінде 80% алғанда ашылады: 5 тапсырма, кеңессіз.</p>
        <ol class="xl-lv" data-xl-levels></ol>
      </section>
      <section class="xl-sec" aria-labelledby="h-tools">
        <h2 id="h-tools">Құралдар</h2>
        <ul class="xl-tools">{tools}</ul>
      </section>
{_mission()}
      <section class="xl-sec xl-syl" aria-labelledby="h-syl">
        <h2 id="h-syl">Syllabus бойынша бейімдеу</h2>
        <p class="xl-gi">Пәніңнің syllabus-ын не тақырыптар тізімін қой (қазақша, орысша не ағылшынша). Тақырыптар, тіл және емтихан түрі анықталады: жаттығу мен емтихан сол тақырыптардан құралады. Мәтін құрылғыдан шықпайды.</p>
        <label class="sr-only" for="xl-syl-t">Syllabus мәтіні</label>
        <textarea id="xl-syl-t" rows="5" data-xl-syl-text placeholder="Мысалы: Week 5: Arrays and strings. Week 7: Recursion. Midterm. Week 9: Classes, constructors, inheritance..."></textarea>
        <p class="xl-syl-act"><button type="button" class="btn secondary" data-xl-syl-go>Тақырыптарды анықтау</button> <button type="button" class="btn secondary" data-xl-syl-clear>Syllabus-ты алып тастау</button></p>
        <div data-xl-syl-out aria-live="polite"></div>
      </section>
      <section class="xl-sec xl-proof" aria-labelledby="h-proof">
        <h2 id="h-proof">Мазмұн қалай тексерілген</h2>
        <p class="xl-gi">Әр тапсырма шаблон-генератордан жасалады: сид өзгерсе, сандар ғана емес, цикл шекарасы, шарттың түрі, шеткі жағдай және есептің шарты өзгереді. Сондықтан тапсырма саны «шаблон × сид» болып есептеледі. Генератор кез келген сидпен нұсқа жасай береді, ал төмендегі сандар - тексерілгені ғана ({r["date"]}).</p>
        <div class="xl-proof-g">
          <dl class="xl-nums">
            <div><dt>шаблон</dt><dd>{r["templates"]}</dd></div>
            <div><dt>тексерілген нұсқа</dt><dd>{N(r["variants"])}</dd></div>
            <div><dt>компилятор тексерісі</dt><dd>{N(r["checks"])}</dd></div>
            <div><dt>ұсталған қате шешім</dt><dd>{N(r["wrongSolutions"])}</dd></div>
          </dl>
          <table class="xl-kinds"><caption>Тексерілген нұсқалар түрі бойынша</caption><tbody>{krows}</tbody></table>
        </div>
        <ul class="xl-proof-l">
          <li>Әр нұсқа {E(r["compilers"]["cpp"].split(" (")[0])} {E(r["compilers"]["cpp"].split(") ")[-1])} және {E(r["compilers"]["java"])} арқылы компиляцияланып, нәтижесі браузердегі интерпретатордың нәтижесімен салыстырылды.</li>
          <li>Алгоритмдік есептің эталон шешімі тәуелсіз тексерушімен салыстырылады, ал әр қате шешім (қате жауап не тым баяу) кемінде бір тесттен құлайтыны тексеріледі.</li>
          <li>Эталон шешімнің нақты компилятордағы ең ұзақ уақыты: C++ {r["refMaxMs"]["cpp"]} мс, Java {r["refMaxMs"]["java"]} мс, ал уақыт шегі 1 секунд.</li>
          <li>Интерпретатор C++ пен Java-ның оқу ішкі жиынын ғана қолдайды. Қолдамайтын мүмкіндікті ол ашық айтады, қате деп бағаламайды. Жад шегі (256 MB) мәлімделеді, бірақ браузерде өлшенбейді.</li>
          <li>Бұл - ереже негізіндегі оқыту жүйесі, жасанды интеллект емес.</li>
        </ul>
      </section>
      <section class="xl-sec xl-data" aria-labelledby="h-data">
        <h2 id="h-data">Деректерің</h2>
        <p class="xl-gi">Прогресс тек осы құрылғыда сақталады: басқа құрылғыда көрінбейді, ешкімге жіберілмейді.</p>
        <p><button type="button" class="btn secondary" data-xl-reset>Барлық прогресті өшіру</button></p>
      </section>"""
    return inner


def train_html():
    return """      <header class="xl-ph"><h1>Жаттығу</h1><p class="xl-gi">Келесі тапсырма әлсіз дағдыңа қарай таңдалады. Әр тапсырма жаңа нұсқа: бұрын көрмегенің.</p></header>
      <div class="xl-bar" data-xl-filters>
        <fieldset class="xl-chips" data-xl-lvls><legend>Деңгей</legend></fieldset>
        <label class="xl-sel"><span>Түрі</span><select data-xl-kind>
          <option value="">Аралас</option><option value="trace">Код нәтижесі</option><option value="bug">Қатені тап</option><option value="trap">Емтихан тұзағы</option><option value="theory">Теория, Big-O</option><option value="pattern">Паттернді таны</option><option value="problem">Алгоритмдік есеп</option>
        </select></label>
        <p class="xl-tally" data-xl-tally aria-live="polite"></p>
      </div>
      <div class="xl-boss-cta" data-xl-boss-cta></div>
      <div class="xl-stage" data-xl-stage aria-live="polite"></div>"""


def debugger_html():
    return """      <header class="xl-ph"><h1>Visual Debugger</h1><p class="xl-gi">Кодты жол-жолымен орында: шақыру стегі, айнымалылар, массивтер, көрсеткіштер мен сілтемелер, үйіндідегі нысандар және конструктор, деструктор, виртуал шақыру сияқты оқиғалар.</p></header>
      <div class="xl-dbg">
        <section class="xl-dbg-l" aria-labelledby="h-dbg-code">
          <h2 id="h-dbg-code" class="sr-only">Код</h2>
          <div class="xl-bar">
            <label class="xl-sel"><span>Тіл</span><select data-dbg-lang><option value="cpp">C++</option><option value="java">Java</option></select></label>
            <label class="xl-sel"><span>Мысал</span><select data-dbg-sample></select></label>
          </div>
          <p class="xl-dbg-note" data-dbg-note></p>
          <label class="sr-only" for="xl-dbg-src">Бағдарлама коды</label>
          <textarea id="xl-dbg-src" data-dbg-src spellcheck="false" autocapitalize="off" autocomplete="off" rows="16"></textarea>
          <details class="xl-stdin"><summary>Кіріс (stdin)</summary><label class="sr-only" for="xl-dbg-in">Кіріс</label><textarea id="xl-dbg-in" data-dbg-in rows="3" spellcheck="false"></textarea></details>
          <p><button type="button" class="btn gold" data-dbg-run>Қадаммен орындау</button> <span class="xl-status" data-dbg-status role="status"></span></p>
        </section>
        <section class="xl-dbg-r" aria-labelledby="h-dbg-run">
          <h2 id="h-dbg-run" class="sr-only">Орындалуы</h2>
          <div class="xl-time" data-dbg-time hidden>
            <button type="button" data-go="first" aria-label="Басына">⏮</button>
            <button type="button" data-go="prev" aria-label="Артқа">◀</button>
            <button type="button" data-dbg-play aria-label="Ойнату">▶</button>
            <button type="button" data-go="next" aria-label="Алға">▶|</button>
            <button type="button" data-go="last" aria-label="Соңына">⏭</button>
            <label class="sr-only" for="xl-dbg-sl">Қадам</label>
            <input id="xl-dbg-sl" type="range" min="0" max="0" value="0" data-dbg-slider>
            <span class="xl-pos" data-dbg-pos aria-live="polite"></span>
          </div>
          <div class="xl-dbg-code" data-dbg-view tabindex="0" role="region" aria-label="Орындалып жатқан жол белгіленген код"><p class="xl-empty">«Қадаммен орындау» батырмасын бас.</p></div>
          <div class="xl-dbg-g">
            <section class="xl-dp"><h3>Шақыру стегі</h3><div data-dbg-stack><p class="xl-empty">Әр функция шақырылғанда стекке жаңа жақтау қосылады.</p></div></section>
            <section class="xl-dp"><h3>Үйінді (heap)</h3><div data-dbg-heap><p class="xl-empty">new арқылы жасалған нысандар мен массивтер.</p></div></section>
            <section class="xl-dp"><h3>Шығыс</h3><pre class="xl-out" data-dbg-out tabindex="0"></pre></section>
            <section class="xl-dp"><h3>Не болды</h3><ul class="xl-notes" data-dbg-notes></ul></section>
          </div>
        </section>
      </div>"""


def patterns_html():
    return """      <header class="xl-ph"><h1>8 алгоритмдік паттерн</h1><p class="xl-gi">Емтихандағы алгоритмдік есептердің көбі бірнеше тәсілдің біріне келеді. Әр паттерннің идеясы, есептегі белгілері, күрделілігі, үлгі коды және 5 көрнекі жағдайы. Көрнекі жағдайдағы массив, көрсеткіштер мен кесте генератордың өз есептеуі.</p></header>
      <div class="xl-ptabs" role="tablist" aria-label="Паттерндер" data-pt-tabs></div>
      <section class="xl-pt" data-pt-panel role="tabpanel" aria-live="polite"></section>"""


def traps_html():
    return """      <header class="xl-ph"><h1>Емтихан тұзақтары</h1><p class="xl-gi">Төрт нұсқалы сұрақтар. Дұрыс жауапты интерпретатор табады, ал әр қате нұсқа нақты бір қате түсініктің бағдарламасынан шығады: мысалы virtual жоқ деп есептеу, == мен equals-ті шатастыру. Қате таңдасаң, сол қате түсінік жоспарыңа жазылады.</p></header>
      <div class="xl-bar"><fieldset class="xl-chips" data-trap-skills><legend>Тақырып</legend></fieldset><p class="xl-tally" data-xl-tally aria-live="polite"></p></div>
      <div class="xl-stage" data-xl-stage aria-live="polite"></div>"""


def _method():
    import acadmethod
    return acadmethod.section_html("examlab", "../../")


def _mission():
    import bank_pages   # «Build a Bank» миссиясы: 5-6-деңгейдің жалғасы (academy/bank/)
    return bank_pages.mission_html("../../")


def problems_html():
    return """      <header class="xl-ph"><h1>Алгоритмдік есептер</h1><p class="xl-gi">Әр есеп - генератор: «Жаңа нұсқа» басқа шарт пен басқа тесттер береді. Шешімің браузерде мысалдарда, сосын барлық тестте (шеткі, тұзақ, кездейсоқ, үлкен) тексеріледі. Уақыт шегі интерпретатордың операция санымен өлшенеді.</p></header>
      <div data-pr-list></div>
      <div class="xl-stage" data-xl-stage aria-live="polite"></div>"""


def exam_html():
    return """      <div data-ex-setup>
        <header class="xl-ph"><h1>Емтихан</h1><p class="xl-gi">Таңдалған емтиханның құрылымы, уақыты және ұпайы. Емтихан ішінде кеңес пен дұрыс жауап көрсетілмейді, ал алгоритмдік есептердің барлық тесті соңында тексеріледі.</p></header>
        """ + _settings() + """
        <fieldset class="xl-modes" data-ex-modes><legend>Түрі</legend>
          <label><input type="radio" name="xl-mode" value="diagnostic"><span><b>Диагностика</b>Бастапқы деңгейің. Бір рет тапсырылады, нәтижесі қорытынды емтиханмен салыстырылады.</span></label>
          <label><input type="radio" name="xl-mode" value="practice"><span><b>Жаттығу емтиханы</b>Құрылымы сол, саны шексіз.</span></label>
          <label><input type="radio" name="xl-mode" value="post"><span><b>Қорытынды емтихан</b>Дайындықтан кейін. Бұрын көрмеген нұсқалар.</span></label>
        </fieldset>
        <div class="xl-ex-plan" data-ex-plan></div>
        <p class="xl-cta"><button type="button" class="btn gold" data-ex-go>Емтиханды бастау</button> <button type="button" class="btn secondary" data-ex-paper>Қағаз нұсқасы</button></p>
      </div>
      <div data-ex-run hidden></div>
      <div data-ex-result hidden></div>
      <div data-ex-paperview hidden></div>"""


def dna_html():
    return """      <header class="xl-ph xl-dna-h">
        <h1>Skill DNA</h1>
        <p class="xl-gi">Дағдыларыңның дәлелге негізделген картасы. Әр пайыздың артында нақты жауап тұр: емтихан, Boss Fight не кеңессіз шығарылған есеп. Толық шешімді ашып алған жауап дәлел болып саналмайды.</p>
        <div class="xl-set" data-xl-settings>
          <fieldset class="xl-seg"><legend>Тіл</legend><label><input type="radio" name="xl-lang" value="cpp"> C++</label><label><input type="radio" name="xl-lang" value="java"> Java</label></fieldset>
        </div>
      </header>
      <section class="xl-sec xl-dna-s" aria-labelledby="h-dna">
        <h2 id="h-dna">Дағдылар тізбегі</h2>
        <p class="xl-gi">Бір баған - бір дағды, биіктігі - меңгеру ықтималдығы. Тексерілмеген дағды бос, ал таңдалған тілде тапсырмасы жоқ дағды штрихталған.</p>
        <ol class="xl-strand" data-dna-strand></ol>
        <ul class="xl-dna-key" aria-label="Белгілер"><li class="is-proven">Дәлелденген: меңгеру кемінде 90%</li><li class="is-learning">Үйреніп жатыр</li><li class="is-untested">Тексерілмеген</li><li class="is-na">Бұл тілде тапсырма жоқ</li></ul>
        <dl class="xl-dna-sum" data-dna-sum></dl>
      </section>
      <div class="xl-two">
        <section class="xl-sec" aria-labelledby="h-dna-next">
          <h2 id="h-dna-next">Келесі қадам</h2>
          <p class="xl-gi">Алғышарттары бекіген (кемінде 60%), бірақ әлі дәлелденбеген дағдылар.</p>
          <div data-dna-next aria-live="polite"></div>
        </section>
        <section class="xl-sec" aria-labelledby="h-dna-roots">
          <h2 id="h-dna-roots">Түп себеп</h2>
          <p class="xl-gi">Әлсіз дағдының алғышарты да әлсіз болса, қате сол жерден басталуы мүмкін: алдымен соны бекіту ұсынылады.</p>
          <div data-dna-roots aria-live="polite"></div>
        </section>
      </div>
      <section class="xl-sec xl-dna-mapsec" aria-labelledby="h-dna-map">
        <h2 id="h-dna-map">Дағдылар картасы</h2>
        <p class="xl-gi">Әр дағды өз деңгейінің бағанында, сызықтар - алғышарттар. Дағдыны таңдасаң, оның алғышарттары, осыған сүйенетін дағдылар және AO17 дәрістеріндегі бөлімі шығады.</p>
        <div class="xl-map" data-dna-map></div>
        <div class="xl-nd" data-dna-detail aria-live="polite"></div>
      </section>
      <section class="xl-sec" aria-labelledby="h-dna-ev">
        <h2 id="h-dna-ev">Дәлелдер</h2>
        <p class="xl-gi">Емтихан билетінің нөмірі - генератордың сиді: сілтеме сол сұрақтарды қайта жинайды (syllabus қосулы болса, ол да сол күйінде болуы керек). Есеп те өз сидімен ашылады.</p>
        <div data-dna-ev></div>
      </section>
      <section class="xl-sec" aria-labelledby="h-dna-all">
        <h2 id="h-dna-all">Барлық дағды</h2>
        <div class="xl-tw" data-dna-table tabindex="0" role="region" aria-labelledby="h-dna-all"></div>
      </section>
      <section class="xl-sec xl-data" aria-labelledby="h-dna-out">
        <h2 id="h-dna-out">Экспорт және шектеулер</h2>
        <ul class="xl-proof-l">
          <li>Деректер тек осы құрылғыда сақталады және ешкімге жіберілмейді. Оны өзің ғана жүктеп не басып шығара аласың.</li>
          <li>Бұл сертификат емес: нәтижені сервер тексермеген. Тексеруге болатыны - билет пен есептің нөмірі бойынша сол сұрақтарды қайта ашу.</li>
          <li>Меңгеру - Bayesian Knowledge Tracing бағасы, ал карта - ереже негізіндегі граф. Жасанды интеллект қолданылмайды.</li>
          <li>Жауаптар журналы соңғы 600 жауапты, ал емтихандар тізімі соңғы 40 емтиханды сақтайды.</li>
        </ul>
        <p class="xl-cta"><button type="button" class="btn secondary" data-dna-json>JSON-ға жүктеу</button> <button type="button" class="btn secondary" data-dna-print>Басып шығару</button></p>
      </section>"""


BODIES = {"index": hub_html, "train": train_html, "debugger": debugger_html, "patterns": patterns_html, "traps": traps_html, "problems": problems_html, "exam": exam_html, "dna": dna_html}


def pages(page):
    out = []
    for v, _lbl, title, desc in VIEWS:
        rel = f"{DIR}/{v}.html"
        scripts = CORE + (("assets/js/xl-samples.js",) if v in ("debugger", "dna") else ()) + ("assets/js/ao17-editor.js", "assets/js/ao17-examlab.js")
        out.append((rel, page(rel, title, desc, _shell(v, BODIES[v]()), intro="examlab" if v == "index" else "", scripts=scripts,
                              styles=STYLES + (("assets/css/amt.css",) if v == "index" else ()))))
    return out
