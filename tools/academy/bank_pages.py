# © 2026 AO17 командасы. All Rights Reserved.
"""«Build a Bank» миссиясының беттері: academy/bank/index.html және s1..s6.html. Дерек - bank.py (data, stats, report)."""
import html
import json

import bank as B
import bank_content as BC
import bank_oracle as O

E = lambda s: html.escape(str(s), quote=True)  # noqa: E731
LN = B.LN
LANGS = B.LANGS
NAME = B.NAME


def _json_script(obj):
    js = json.dumps(obj, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
    return f'<script type="application/json" id="bnk-data">{js}</script>'


def _pre(text, cls="bnk-pre"):
    return f'<pre class="{cls}" tabindex="0"><code>{E(text.rstrip(chr(10)))}</code></pre>'


def _shell(inner, attr):
    return f"""  <div class="layout single wide">
    <article class="content bnk" id="main" {attr}>
{inner}
      <noscript><p class="bnk-noscript">Редактор мен тесттер үшін JavaScript керек. Тапсырма, хаттама және теория JavaScript-сіз де оқылады.</p></noscript>
    </article>
  </div>"""


def _langsw():
    return ('<div class="bnk-langsw" role="group" aria-label="Бағдарламалау тілі"><span class="bnk-langsw-l">Тіл</span>'
            '<button type="button" data-bk-lang="cpp" aria-pressed="true">C++</button><button type="button" data-bk-lang="java" aria-pressed="false">Java</button></div>')


def _crumb(here):
    tail = f'<a href="index.html">{NAME}</a> / {E(here)}' if here else NAME
    return f'      <p class="ac-crumb"><a href="../../index.html">Басты бет</a> / <a href="../examlab/index.html">Exam Lab</a> / {tail}</p>'


def _strip(cur):
    items = []
    for d in B.data():
        here = ' aria-current="page"' if d["id"] == cur else ""
        items.append(f'<li><a href="{d["id"]}.html"{here}><span class="bnk-sn">{d["n"]}</span><span class="bnk-stt">{E(d["title"])}</span>'
                     f'<span class="bnk-ss" data-bk-ss="{d["id"]}"></span></a></li>')
    return f'<ol class="bnk-strip" aria-label="Миссияның кезеңдері">{"".join(items)}</ol>'


def _table(label, head, rows):
    th = "".join(f'<th scope="col">{E(h)}</th>' for h in head)
    body = "".join(f'<tr><th scope="row"><code>{E(a)}</code></th><td><code>{E(b)}</code></td><td>{E(c)}</td></tr>' for a, b, c in rows)
    return (f'<div class="bnk-tw" tabindex="0" role="region" aria-label="{E(label)}"><table class="bnk-tab">'
            f'<thead><tr>{th}</tr></thead><tbody>{body}</tbody></table></div>')


def _demo(name):
    dm = BC.DEMOS[name]
    cols = "".join(f'<div class="bnk-demo-c" data-bk-only="{lang}"><p class="bnk-io-l">{LN[lang]}</p>{_pre(dm[lang])}'
                   f'<p class="bnk-io-l">Шығысы</p>{_pre(dm["out"][lang], "bnk-pre bnk-outp")}</div>' for lang in LANGS)
    return f'<figure class="bnk-demo"><figcaption>Толық бағдарлама: g++ және javac-пен іске қосылып тексерілген.</figcaption><div class="bnk-demo-g">{cols}</div></figure>'


def _caught(wid, lang, tests):
    r = B.report() or {}
    i = r.get("wrongs", {}).get(wid, {}).get(lang, {}).get("xli")
    if i is None:
        return ""
    return f"Ұстайтын тест: {i + 1}-тест, «{tests[i]['tag']}»."


def _wrongs(d):
    out = []
    for w in d["wrongs"]:
        langs = w["langs"]
        same = len(langs) == 2 and w["why"]["cpp"] == w["why"]["java"] and _caught(w["id"], "cpp", d["tests"]) == _caught(w["id"], "java", d["tests"])
        if same:
            body = f'<p>{E(w["why"]["cpp"])}</p><p class="bnk-catch">{E(_caught(w["id"], "cpp", d["tests"]))}</p>'
        else:
            body = "".join(f'<div data-bk-only="{lang}"><p>{E(w["why"][lang])}</p><p class="bnk-catch">{E(_caught(w["id"], lang, d["tests"]))}</p></div>' for lang in langs)
        only = "" if len(langs) == 2 else f' data-bk-only="{langs[0]}"'
        tag = "" if len(langs) == 2 else f' <span class="bnk-tag">тек {LN[langs[0]]}</span>'
        out.append(f'<li{only}><h4>{E(w["title"])}{tag}</h4>{body}</li>')
    return f'<ul class="bnk-wrongs">{"".join(out)}</ul>'


def stage_html(st, d, prev_d, next_d):
    n = d["n"]
    ex = d["tests"][0]
    learn = "".join(f'<h3>{E(t)}</h3><p>{E(txt)}</p>{_demo(demo) if demo else ""}' for t, txt, demo in st["learn"])
    errs = "".join(f"<li>{E(x)}</li>" for x in st["errors"])
    hints = "".join(f'<details class="bnk-hint"><summary>{i + 1}-кеңес</summary><p>{E(h)}</p></details>' for i, h in enumerate(st["hints"]))
    review = "".join(f'<li><label><input type="checkbox" data-bk-rv="{i}"> {E(x)}</label></li>' for i, x in enumerate(st["review"]))
    prev_link = f'<a class="btn secondary" href="{prev_d["id"]}.html">{prev_d["n"]}-кезең: {E(prev_d["title"])}</a>' if prev_d else '<a class="btn secondary" href="index.html">Миссияның басты беті</a>'
    next_link = f'<a class="btn secondary" href="{next_d["id"]}.html">{next_d["n"]}-кезең: {E(next_d["title"])}</a>' if next_d else '<a class="btn secondary" href="index.html">Миссияның басты беті</a>'
    if n == 1:
        starts = '<button type="button" class="btn secondary" data-bk-start="start">Бастапқы үлгіні қайта жүктеу</button>'
    else:
        starts = (f'<button type="button" class="btn secondary" data-bk-start="start">{n - 1}-кезеңнің AO17 эталонынан бастау</button>'
                  f'<button type="button" class="btn secondary" data-bk-start="own" hidden>{n - 1}-кезеңдегі өз кодымнан бастау</button>')
    lock = ""
    if prev_d:
        lock = (f'<div class="bnk-lock" data-bk-lock hidden><p>Бұл кезең {prev_d["n"]}-кезеңнің кодын жалғастырады. Алдымен «{E(prev_d["title"])}» кезеңінің тесттерінен өт: '
                f'сонда өз кодыңнан бастайсың.</p><p class="bnk-act"><a class="btn gold" href="{prev_d["id"]}.html">{prev_d["n"]}-кезеңге өту</a>'
                f'<button type="button" class="btn secondary" data-bk-unlock>Бәрібір ашу: {prev_d["n"]}-кезеңнің AO17 эталонынан бастаймын</button></p>'
                f'<p class="bnk-note">Ескерту: алдыңғы кезеңнің эталоны оның шешімін көрсетеді.</p></div>')
    kinds = ("<h3>Операция түрлері</h3>" + _table("Операция түрлері", ("KIND", "Таңбасы", "Қашан"), st["kinds"])) if st.get("kinds") else ""
    inner = f"""{_crumb(f"{n}-кезең")}
      <header class="bnk-head">
        <p class="bnk-kick">{n}-кезең, барлығы 6</p>
        <h1>{E(st["title"])}</h1>
        <p class="bnk-big">{E(st["big"])}</p>
        {_langsw()}
        {_strip(d["id"])}
      </header>
      <section class="bnk-ticket" aria-labelledby="h-ticket">
        <h2 id="h-ticket">Банктің тапсырмасы</h2>
        <p class="bnk-lede">{E(st["ticket"])}</p>
        {_table("Жаңа командалар", ("Команда", "Сәтті болса", "Не істейді"), st["commands"])}
        {kinds}
        <h3>Қателер және олардың реті</h3>
        <ol class="bnk-errs">{errs}</ol>
        <p class="bnk-note">Бұрынғы кезеңдердің командалары өзгеріссіз жұмыс істей береді. Жалпы ережелер: <a href="index.html#protocol">миссияның хаттамасы</a>.</p>
        <h3>Мысал</h3>
        <div class="bnk-io"><div><p class="bnk-io-l">Кіріс</p>{_pre(ex["input"])}</div><div><p class="bnk-io-l">Шығыс</p>{_pre(ex["output"], "bnk-pre bnk-outp")}</div></div>
      </section>
      <section class="bnk-sec" id="learn" aria-labelledby="h-learn">
        <h2 id="h-learn">Не үйренеміз</h2>
        {learn}
      </section>
      <section class="bnk-sec bnk-work" id="code" aria-labelledby="h-code">
        <h2 id="h-code">Код</h2>
        {lock}
        <div class="bnk-ide" data-bk-ide>
          <p class="bnk-gi">Бағдарлама командаларды кірістен (cin / Scanner) оқып, жауапты шығысқа басады. Кодың осы құрылғыда сақталады. Ctrl+Enter - іске қосу.</p>
          <div class="bnk-act bnk-starts">{starts}</div>
          <label class="sr-only" for="bnk-src">Бағдарлама коды</label>
          <textarea id="bnk-src" data-bk-src spellcheck="false" autocapitalize="off" autocomplete="off" rows="22"></textarea>
          <details class="bnk-stdin"><summary>Кіріс: өз тексеруің үшін</summary><label class="sr-only" for="bnk-in">Кіріс</label><textarea id="bnk-in" data-bk-in rows="6" spellcheck="false">{E(ex["input"])}</textarea></details>
          <p class="bnk-act"><button type="button" class="btn secondary" data-bk-run>Іске қосу</button><button type="button" class="btn gold" data-bk-check>Тесттерден өткізу</button><span class="bnk-status" data-bk-status role="status"></span></p>
          <div class="bnk-run" data-bk-runout hidden><p class="bnk-io-l">Шығыс</p><pre class="bnk-pre bnk-outp" tabindex="0" data-bk-out></pre></div>
          <div class="bnk-res" data-bk-res></div>
        </div>
      </section>
      <section class="bnk-sec" id="hints" aria-labelledby="h-hints">
        <h2 id="h-hints">Кеңестер</h2>
        <p class="bnk-gi">Кеңес бірте-бірте ашылады: алдымен өзің ойлан.</p>
        {hints}
      </section>
      <section class="bnk-sec" id="after" aria-labelledby="h-after">
        <h2 id="h-after">Өткен соң</h2>
        <p class="bnk-gi" data-bk-after-lock>Барлық тест өткенде ашылады: код шолуының тізімі, осы кезеңнің типтік қателері және AO17 эталоны.</p>
        <div data-bk-after hidden>
          <h3>Код шолуы</h3>
          <p class="bnk-gi">Тесттер шығысты тексереді, ал мына сұрақтар кодтың өзін. Өз кодыңды осы тізіммен қарап шық.</p>
          <ul class="bnk-review">{review}</ul>
          <h3>Типтік қателер</h3>
          <p class="bnk-gi">Әрқайсысы - эталонға әдейі енгізілген бір қате. Әр қатенің кемінде бір тестте құлайтыны тексерілген.</p>
          {_wrongs(d)}
          <h3>AO17 эталоны</h3>
          <p class="bnk-gi">Бір дұрыс шешім, жалғыз дұрысы емес. Келесі кезең осы кодтан не өз кодыңнан басталады.</p>
          <pre class="bnk-pre" tabindex="0" data-bk-ref><code></code></pre>
        </div>
      </section>
      <nav class="bnk-nav" aria-label="Кезеңдер">{prev_link}{next_link}</nav>"""
    payload = {"stage": d["id"], "n": n, "prev": prev_d["id"] if prev_d else None, "next": next_d["id"] if next_d else None,
               "start": d["start"], "ref": d["ref"], "tests": d["tests"], "steps": B.STEPS, "ids": [x["id"] for x in B.data()]}
    return _shell(inner, f'data-bk-stage="{d["id"]}"') + "\n  " + _json_script(payload)


METHOD = [
    ("Тапсырма", "Банктің талабы командалар кестесімен, шығыстың пішімімен және қателердің ретімен беріледі: нақты жұмыстағы техникалық тапсырмадай."),
    ("Теория", "Кезеңге керек тақырып қана: класс, ерекшелік, атомарлық, тарих, полиморфизм, сериализация. Әр мысал - компилятормен тексерілген толық бағдарлама."),
    ("Код және тест", "Кодыңды өзің жазасың. Тест құласа, қай тест, қай жол және не күтілгені көрсетіледі. Кеңестер бірте-бірте ашылады."),
    ("Шолу", "Өткен соң код шолуының тізімі, кезеңнің типтік қателері (әрқайсысын қай тест ұстайтыны) және AO17 эталоны. Келесі кезең өз кодыңнан басталады: жоба өседі, қайта басталмайды."),
]


def index_html():
    stages = B.data()
    st = B.stats()
    comp = (B.report() or {}).get("compilers", {})
    rows = "".join(
        f'<li><a href="{d["id"]}.html"><span class="bnk-seq">{d["n"]}</span><span class="bnk-rt"><b>{E(s["title"])}</b>'
        f'<span>{E(s["big"])}</span></span><span class="bnk-cmd">{" ".join("+" + c for c in O.CMDS[d["n"]])}</span>'
        f'<span class="bnk-ss" data-bk-ss="{d["id"]}"></span></a></li>' for s, d in zip(BC.STAGES, stages))
    proto = "".join(f"<li>{E(x)}</li>" for x in BC.PROTOCOL)
    method = "".join(f"<li><b>{E(t)}.</b> {E(x)}</li>" for t, x in METHOD)
    inner = f"""{_crumb("")}
      <header class="bnk-hero">
        <div class="bnk-hx">
          <p class="bnk-kick">AO17 миссиясы</p>
          <h1>{NAME}</h1>
          <p class="bnk-sub">Банк жүйесінің бағдарламалық моделі: C++ не Java, 6 кезең</p>
          <p class="bnk-lede">Шағын банктің есеп жүйесін нөлден құрасың. Бағдарлама командаларды кірістен жол-жолымен оқиды да, әрқайсысына дәл жауап береді. Әр кезең - банктің бір тапсырмасы: жаңа командалар, шығыстың пішімі және қателердің ережесі. Кодыңды осы беттерде жазасың, тесттерден өткізесің, ал өткен соң код шолуының тізімін, типтік қателерді және AO17 эталонын көресің.</p>
          {_langsw()}
          <p class="bnk-act"><a class="btn gold" href="s1.html" data-bk-go>1-кезеңнен бастау</a></p>
        </div>
        <figure class="bnk-stmt" aria-labelledby="bnk-stmt-h">
          <p class="bnk-stmt-top" id="bnk-stmt-h"><span class="bnk-mono">STATEMENT</span> миссияның 6 кезеңі</p>
          <ol class="bnk-rows">{rows}</ol>
          <p class="bnk-stmt-foot"><span class="bnk-mono">REPORT</span> <span data-bk-total>өткен кезең: 0, барлығы 6</span></p>
        </figure>
      </header>
      <section class="bnk-sec" id="protocol" aria-labelledby="h-proto">
        <h2 id="h-proto">Хаттама: барлық кезеңге ортақ</h2>
        <ul class="bnk-list">{proto}</ul>
      </section>
      <section class="bnk-sec" aria-labelledby="h-method">
        <h2 id="h-method">Әдіс: тапсырма, теория, код, шолу</h2>
        <ol class="bnk-method">{method}</ol>
      </section>
      <section class="bnk-sec" aria-labelledby="h-need">
        <h2 id="h-need">Миссияға не керек</h2>
        <p>Миссия - Exam Lab-тың 5-6-деңгейінің жалғасы. Керегі: класс пен нысан, ерекшеліктер (throw, try, catch), vector не ArrayList, мұрагерлік және виртуал әдістер, cin / Scanner арқылы кіріс. Бұлар әлі таныс болмаса, алдымен <a href="../examlab/train.html">Exam Lab жаттығуы</a> мен <a href="../examlab/debugger.html">Visual Debugger</a>.</p>
      </section>
      <section class="bnk-sec" aria-labelledby="h-check">
        <h2 id="h-check">Қалай тексеріледі</h2>
        <ul class="bnk-list">
          <li>Кодың браузердегі C++ / Java интерпретаторында (Exam Lab-тағы) іске қосылады: 6 кезеңде барлығы {st["tests"]} тест, {st["commands"]} команда. Шығыс жолма-жол салыстырылады; жол соңындағы бос орындар ескерілмейді.</li>
          <li>Тесттердің күтілген шығысын спецификацияның эталон кодынан бөлек жазылған үлгісі береді. Әр кезеңде қолмен жазылған шекаралық тесттер, кездейсоқ сценарийлер және бір ұзын сценарий бар.</li>
          <li>AO17 эталоны {E(comp.get("cpp", "g++"))} және {E(comp.get("java", "javac"))} арқылы ескертусіз компиляцияланып, әр тесттен өтеді; интерпретатор да дәл сол шығысты береді.</li>
          <li>{st["wrongs"]} типтік қатенің әрқайсысы (мысалы, «жарты аударым» не «нөл сома қабылданады») нақты компиляторда да, интерпретаторда да кемінде бір тестте құлайды. Теориядағы толық бағдарламалар да компилятормен тексерілген.</li>
          <li>Кері байланыс ережеге негізделген: тест пен шығыс. Жасанды интеллект қолданылмайды.</li>
        </ul>
      </section>
      <section class="bnk-sec" aria-labelledby="h-limits">
        <h2 id="h-limits">Шектеулері</h2>
        <ul class="bnk-list">
          <li>Интерпретатор - оқу құралы: C++ пен Java-ның бірінші курста оқытылатын бөлігін орындайды. Ол қолдамайтын мүмкіндікті қолдансаң, соны айтады; онда кодыңды өз компиляторыңда тексер.</li>
          <li>Браузердегі бағдарламаның файлы жоқ: 6-кезеңде күй кіріс пен шығыс арқылы сақталады. Файлмен жұмыс істейтін нұсқасы сол кезеңде көрсетілген.</li>
          <li>Тест кодтың сапасын толық бағаламайды. Сондықтан әр кезеңнен кейін код шолуының тізімі бар; оны өзің тексересің.</li>
          <li>Прогресс пен код тек осы құрылғыда сақталады, ешқайда жіберілмейді. Бұл сертификат емес.</li>
        </ul>
        <p><button type="button" class="btn secondary" data-bk-reset>Прогресс пен кодты өшіру</button></p>
      </section>"""
    return _shell(inner, "data-bk-home") + "\n  " + _json_script({"home": True, "ids": [d["id"] for d in stages]})


def pages(page):
    stages = B.data()
    desc = "Build a Bank: банк жүйесінің бағдарламалық моделін C++ не Java-да нөлден құратын 6 кезеңдік миссия. Класс, ерекшеліктер, аударым, тарих, мұрагерлік, сақтау."
    out = [(f"{B.DIR}/index.html", page(f"{B.DIR}/index.html", f"{NAME}: банк жүйесінің моделі, C++ және Java", desc, index_html(), scripts=B.SCRIPTS, styles=B.STYLES))]
    for i, (st, d) in enumerate(zip(BC.STAGES, stages)):
        prev_d = stages[i - 1] if i else None
        next_d = stages[i + 1] if i + 1 < len(stages) else None
        rel = f"{B.DIR}/{d['id']}.html"
        out.append((rel, page(rel, f"{d['n']}-кезең. {st['title']} - {NAME}", st["big"], stage_html(st, d, prev_d, next_d), scripts=B.SCRIPTS, styles=B.STYLES)))
    return out


def mission_html(prefix=""):
    """Exam Lab-тың басты бетіндегі миссия блогы."""
    st = B.stats()
    rows = "".join(f"<li><b>{E(d['title'])}.</b> {E(s['big'])}</li>" for s, d in zip(BC.STAGES, B.data()))
    return f'''      <section class="xl-sec" aria-labelledby="h-mission">
        <h2 id="h-mission">Миссия: {NAME}</h2>
        <p class="xl-gi">5-6-деңгейдің жалғасы: шағын банктің бағдарламалық моделін C++ не Java-да нөлден құрасың. 6 кезең, {st["tests"]} тест; әр кезеңнен кейін код шолуы, типтік қателер және AO17 эталоны.</p>
        <ol class="xl-steps">{rows}</ol>
        <p><a class="btn secondary" href="{prefix}{B.DIR}/index.html">Миссияға кіру</a></p>
      </section>'''
