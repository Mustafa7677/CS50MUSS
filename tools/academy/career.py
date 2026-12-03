# © 2026 AO17 командасы. All Rights Reserved.
"""AO17 Мансап академиясы (Career Academy): academy/career/index.html және 12 сабақ academy/career/c01..c12.html.

Барлық академияның соңғы қадамы: бағыт таңдау, портфолио, түйіндеме, өтінім, сұхбат, фриланс, командалық ағылшын.
Мазмұн - tools/academy/career_content.py (түпнұсқа мәтін, тест, өзін-өзі тексеру). Әр сабақта бір интерактив құрал
(assets/js/career.js): дағды бағасы, 12 апталық жоспар, жоба идеясы, README тексерушісі, кейс-стади, түйіндеме,
тармақ тексерушісі, хат пен өтінімдер кестесі, STAR, сұхбат тренажері, баға есептеуіші, командалық ағылшын.
Прогресс пен құралдардың деректері тек осы құрылғыда: localStorage «ao17:career».
Технология академияларымен байланыс: 12 апталық жоспар академияның нақты маршрутынан (academies.py) құралады,
ал портфолио жобасы - академияның «Жоба» кезеңі.
"""
import html
import json
import re

import academies as AC
import career_content as CC

E = lambda s: html.escape(str(s), quote=True)  # noqa: E731
ID, KK, EN = "career", "Мансап академиясы", "Career Academy"
A1, A2 = "#6ee7b7", "#047857"
ICON = ('<rect x="8" y="16" width="32" height="24" rx="3"/><path d="M18 16v-4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v4M8 26h32"/>'
        '<path d="M21 26v4h6v-4"/>')
CARD = "Түйіндеме, GitHub, портфолио, сұхбат және фриланс. Әр сабақта бір интерактив құрал: CV құрастырушы, README тексерушісі, сұхбат тренажері."
LEDE = ("Технология академиясында үйренгеніңді жұмысқа айналдыратын жол. Бағыт таңдайсың, портфолиоға жарайтын жоба жасайсың, "
        "түйіндеме мен ілеспе хат жазасың, сұхбатқа дайындаласың. Әр сабақтың өз құралы бар, нәтижесі - қолыңдағы дайын құжат.")
OUTCOME = ("Өтінімге дайын пакет: бір беттік түйіндеме, README-і бар жоба мен кейс-стади, үш STAR жауабы, "
           "сұхбат тренажеріндегі сессиялар және өтінімдер кестесі.")
STAGE = {s[0]: s for s in CC.STAGES}
TOOLS_KK = {L["tool"]: L["tool_title"] for L in CC.LESSONS}
# Өтінімге дайын пакет: career.js әр тармақты құралдың сақталған дерегінен тексереді
PACK = [
    ("cv", "Бір беттік түйіндеме", "c06"),
    ("readme", "README-і бар жоба (кемінде 7/9)", "c04"),
    ("case", "Жобаның кейс-стадиі", "c05"),
    ("star", "Үш STAR жауабы", "c09"),
    ("iv", "Сұхбат тренажерінде бес сессия", "c10"),
    ("apps", "Кестеде бес өтінім", "c08"),
]
PLANNED = ["Ментордың түйіндемені тексеруі", "Тәжірибелі инженермен сынақ сұхбаты", "Серіктес компаниялардағы тәжірибеден өту", "Ағылшынша сұхбат дайындығы (бейне)"]


def lesson_no(L):
    return CC.LESSONS.index(L) + 1


def stats():
    return {"lessons": len(CC.LESSONS), "quiz": sum(len(L["quiz"]) for L in CC.LESSONS),
            "tools": len({L["tool"] for L in CC.LESSONS}), "hours": round(sum(L["min"] for L in CC.LESSONS) / 60)}


def tool_data(tool):
    """Құралға керек дерек (беттегі <script type="application/json" id="mk-data">)."""
    if tool == "skills":
        return {"skills": CC.SKILLS, "w": CC.SKILL_W,
                "ac": {a["id"]: [a["kk"], f"academy/{a['id']}/index.html"] for a in AC.ACADEMIES}}
    if tool == "plan":
        out = []
        for a in AC.ACADEMIES:
            L3 = AC._lab3d()
            _, by_lab, _ = L3.data()
            ls = [L for lab in a["labs"] for L in by_lab[lab]]
            out.append({"id": a["id"], "kk": a["kk"], "href": f"academy/{a['id']}/index.html",
                        "found": [AC.resolve(r)["title"] for r in a["found"]],
                        "lab": [L3.kk(L) for L in ls], "labHref": f"academy/3d/{a['labs'][0]}/{ls[0]['id']}.html",
                        "deep": [AC.resolve(r)["title"] for r in a["deep"]], "project": a["project"][0]})
        return {"ac": out, "career": [[L["id"], L["kk"]] for L in CC.LESSONS]}
    if tool == "star":
        return {"q": [q for q, _ in CC.BEHAVIORAL]}
    if tool == "interview":
        return {"cats": {"Мінез-құлық": CC.BEHAVIORAL, **CC.TECHNICAL}}
    if tool == "phrases":
        return {"ph": CC.PHRASES}
    return None


# ---------------------------------------------------------------- сабақ беті
def lesson_html(L, page):
    n = lesson_no(L)
    rel = f"academy/{ID}/{L['id']}.html"
    pre = "../../"
    st = STAGE[L["stage"]]
    prev = CC.LESSONS[n - 2] if n > 1 else None
    nxt = CC.LESSONS[n] if n < len(CC.LESSONS) else None
    toc = "".join(f'<a href="#s{i}">{E(h)}</a>' for i, (h, _) in enumerate(L["body"], 1)) + '<a href="#tool">Құрал</a><a href="#quiz">Тест</a>'
    secs = "\n".join(f'      <section class="mk-sec" id="s{i}" aria-labelledby="h-s{i}"><h2 id="h-s{i}">{E(h)}</h2>\n{b}\n      </section>'
                     for i, (h, b) in enumerate(L["body"], 1))
    qs = []
    for k, (q, opts, ok, why) in enumerate(L["quiz"]):
        o = "".join(f'<label class="mk-opt"><input type="radio" name="q{k}" value="{j}"> <span>{E(t)}</span></label>' for j, t in enumerate(opts))
        qs.append(f'<fieldset class="mk-q" data-a="{ok}"><legend><span class="mk-qn">{k + 1}</span> {E(q)}</legend>{o}'
                  f'<p class="mk-why" hidden>{E(why)}</p></fieldset>')
    checks = "".join(f'<li><label><input type="checkbox" data-ck="{k}"> <span>{E(c)}</span></label></li>' for k, c in enumerate(L["check"]))
    links = "".join(f'<li><a href="{pre}{E(h)}">{E(t)}</a></li>' for h, t in L["links"])
    data = tool_data(L["tool"])
    data_json = json.dumps(data, ensure_ascii=False).replace("</", "<\\/") if data else ""
    data_js = f'\n  <script type="application/json" id="mk-data">{data_json}</script>' if data else ""
    pn = (f'<a class="mk-prev" href="{prev["id"]}.html"><small>Алдыңғы сабақ</small><b>{E(prev["kk"])}</b></a>' if prev else
          '<a class="mk-prev" href="index.html"><small>Академияға</small><b>Мансап академиясы</b></a>')
    pn += (f'<a class="mk-next" href="{nxt["id"]}.html"><small>Келесі сабақ</small><b>{E(nxt["kk"])}</b></a>' if nxt else
           '<a class="mk-next" href="index.html#pack"><small>Қорытынды</small><b>Өтінімге дайын пакет</b></a>')
    body = f"""  <div class="layout single">
    <article class="content mk mk-lesson" id="main" data-mk-lesson="{L['id']}" style="--a:{A1};--a2:{A2}">
      <p class="ac-crumb"><a href="{pre}index.html#career-academy">Академиялар</a> / <a href="index.html">{KK}</a> / {E(st[1])}</p>
      <header class="mk-hero">
        <p class="mk-k">{n}-сабақ, {len(CC.LESSONS)} сабақтың ішінде · {E(st[1])}</p>
        <h1>{E(L['kk'])}</h1>
        <p class="mk-en" lang="en">{E(L['en'])}</p>
        <p class="mk-goal"><b>Мақсат:</b> {E(L['goal'])}</p>
        <ul class="mk-meta"><li>≈{L['min']} мин</li><li>{len(L['quiz'])} тест сұрағы</li><li>Құрал: {E(L['tool_title'])}</li></ul>
        <p class="mk-state" data-mk-state aria-live="polite"></p>
      </header>
      <nav class="mk-toc" aria-label="Сабақтың бөлімдері">{toc}</nav>
{secs}
      <aside class="mk-ex" aria-labelledby="h-ex"><h2 id="h-ex">{E(L['example'][0])}</h2>
{L['example'][1]}
      </aside>
      <section class="mk-tool" id="tool" aria-labelledby="h-tool"><h2 id="h-tool">Құрал: {E(L['tool_title'])}</h2>
        <p class="mk-ti">{E(L['tool_intro'])}</p>
        <div class="mk-app" data-tool="{L['tool']}"><p class="mk-nojs">Құрал JavaScript қосулы болғанда жұмыс істейді.</p></div>
      </section>
      <section class="mk-quiz" id="quiz" aria-labelledby="h-quiz"><h2 id="h-quiz">Өзіңді тексер</h2>
        <form class="mk-qf" data-mk-quiz novalidate>{"".join(qs)}
          <p class="mk-qa"><button class="btn gold" type="submit">Тексеру</button> <span class="mk-qres" data-mk-qres aria-live="polite"></span></p>
        </form>
      </section>
      <section class="mk-check" id="check" aria-labelledby="h-check"><h2 id="h-check">Сабақтан кейін</h2>
        <p class="mk-ti">Өзің белгіле: бұл тізім ешкімге жіберілмейді, тек өзіңе бағдар.</p>
        <ul class="mk-cl">{checks}</ul>
      </section>
      {f'<section class="mk-rel" aria-labelledby="h-rel"><h2 id="h-rel">AO17-де жалғасы</h2><ul>{links}</ul></section>' if links else ""}
      <nav class="mk-pn" aria-label="Сабақтар">{pn}</nav>
    </article>
  </div>{data_js}"""
    desc = f"{KK}, {n}-сабақ: {L['kk']}. {L['goal']}"[:300]
    return rel, page(rel, f"{L['kk']} · {KK}", desc, body, scripts=("assets/js/career.js",), styles=("assets/css/academies.css", "assets/css/career.css"))


# ---------------------------------------------------------------- академияның беті
def index_html(page):
    rel = f"academy/{ID}/index.html"
    pre = "../../"
    st = stats()
    stages = []
    for sid, name, desc in CC.STAGES:
        items = "".join(f'<li class="acx-item"><a href="{L["id"]}.html" data-mk-lid="{L["id"]}"><b>{lesson_no(L)}. {E(L["kk"])}</b>'
                        f'<small>≈{L["min"]} мин · Құрал: {E(L["tool_title"])}<span class="mk-done" aria-hidden="true"></span></small></a></li>'
                        for L in CC.LESSONS if L["stage"] == sid)
        stages.append(f'<li class="acx-stage" id="st-{sid}"><h3>{E(name)}</h3><p>{E(desc)}</p><ul class="acx-list">{items}</ul></li>')
    pack = "".join(f'<li data-pack="{k}"><a href="{lid}.html#tool"><span class="mk-pk" aria-hidden="true"></span>{E(t)}</a></li>' for k, t, lid in PACK)
    projects = "".join(f'<li><a href="{pre}academy/{a["id"]}/index.html#project" style="--a:{a["a"]};--a2:{a["a2"]}"><b>{E(a["project"][0])}</b>'
                       f'<small>{E(a["kk"])}</small></a></li>' for a in AC.ACADEMIES)
    planned = "".join(f"<li>{E(p)}</li>" for p in PLANNED)
    others = "".join(f'<li><a href="{pre}academy/{o["id"]}/index.html" style="--a:{o["a"]};--a2:{o["a2"]}">{E(o["kk"])}</a></li>' for o in AC.ACADEMIES)
    body = f"""  <div class="layout single">
    <article class="content acx mk mk-home" id="main" data-academy="{ID}" style="--a:{A1};--a2:{A2};--lc:{A2}">
      <p class="ac-crumb"><a href="{pre}index.html#career-academy">Академиялар</a> / {KK}</p>
      <header class="acx-hero">
        <div class="acx-hx">
          <svg class="acx-ico" viewBox="0 0 48 48" aria-hidden="true">{ICON}</svg>
          <h1>{KK}</h1>
          <p class="acx-en" lang="en">{EN}</p>
          <p class="acx-lede">{E(LEDE)}</p>
          <p class="acx-out"><b>Академияның соңында:</b> {E(OUTCOME)}</p>
          <ul class="acx-stats"><li><b>{st['lessons']}</b><span>сабақ</span></li><li><b>{st['quiz']}</b><span>тест сұрағы</span></li><li><b>{st['tools']}</b><span>интерактив құрал</span></li><li><b>≈{st['hours']}</b><span>сағат</span></li></ul>
          <p class="acx-cta"><a class="btn gold" href="{CC.LESSONS[0]['id']}.html">Бірінші сабақтан бастау</a> <a class="btn secondary" href="#route">Маршрутты көру</a></p>
          <p class="acx-prog" data-mk-prog aria-live="polite"></p>
        </div>
        <section class="mk-pack" id="pack" aria-labelledby="h-pack">
          <h2 id="h-pack">Өтінімге дайын пакет</h2>
          <p>Академияның қорытынды жобасы. Тармақ құралда жұмыс жасалғанда өзі белгіленеді.</p>
          <ol class="mk-pack-l">{pack}</ol>
          <p class="mk-pack-n" data-mk-pack aria-live="polite">0 / {len(PACK)}</p>
        </section>
      </header>
      <section class="acx-route" id="route" aria-labelledby="h-route">
        <h2 id="h-route">Маршрут</h2>
        <p class="acx-gi">Төрт кезең, ретімен. Технология академиясымен қатар жүруге болады: аптасына бір мансап сабағы - 12 аптада академия да, пакет те бітеді. Прогресс пен құралдардың деректері осы құрылғыда ғана сақталады.</p>
        <ol class="acx-stages">{"".join(stages)}</ol>
      </section>
      <section class="acx-more mk-projects" aria-labelledby="h-proj"><h2 id="h-proj">Портфолиоға жоба: технология академияларынан</h2>
        <p class="acx-gi">Әр технология академиясы нақты сабақтарға сүйенетін жобамен аяқталады. Соның бірін портфолиоңның негізгі жобасы ет: 3-5 сабақтар оны README мен кейс-стадиге айналдырады.</p>
        <ul class="mk-pj">{projects}</ul></section>
      <section class="acx-more" aria-labelledby="h-career"><h2 id="h-career">Мамандық таңдау</h2>
        <p><a href="{pre}academy/careers.html">«Кім боламын?» тесті</a> мамандықтарды жауаптарыңа қарай салыстырады, ал 1-сабақтағы дағды бағасы оларды технология академияларымен байланыстырады.</p></section>
      <section class="acx-plan" aria-labelledby="h-plan"><h2 id="h-plan">Жоспарда</h2>
        <p>Бұл мүмкіндіктер академияға әлі қосылған жоқ. Дайын болмайынша сілтемесі де болмайды.</p><ul>{planned}</ul>
        <p><a href="{pre}programs.html#waitlist">Ашылғанда хабар алу</a></p></section>
      <nav class="acx-others" aria-labelledby="h-others"><h2 id="h-others">Технология академиялары</h2><ul>{others}</ul>
        <p><a href="{pre}index.html#academies">Барлық академиялар</a></p></nav>
    </article>
  </div>"""
    desc = f"{KK} ({EN}): {st['lessons']} сабақ, {st['quiz']} тест сұрағы, {st['tools']} интерактив құрал. {OUTCOME}"[:300]
    return rel, page(rel, KK, desc, body, scripts=("assets/js/career.js",), styles=("assets/css/academies.css", "assets/css/career.css"))


# ---------------------------------------------------------------- басты беттің карточкасы
def card_html(prefix=""):
    st = stats()
    return f'''    <div class="ac-career" id="career-academy">
      <h3 class="ac-tech-h">Барлық академияның соңғы қадамы</h3>
      <a class="ac-card ac-card-x" href="{prefix}academy/{ID}/index.html" style="--a:{A1};--a2:{A2};--i:0" data-career>
        <span class="ac-world" aria-hidden="true"></span><span class="ac-door dl" aria-hidden="true"></span><span class="ac-door dr" aria-hidden="true"></span>
        <svg class="ac-ico" viewBox="0 0 48 48" aria-hidden="true">{ICON}</svg>
        <span class="ac-name">{KK}</span>
        <span class="ac-en">{EN}</span>
        <span class="ac-desc">{E(CARD)}</span>
        <span class="ac-facts"><b>{st["lessons"]}</b> сабақ <b>{st["tools"]}</b> интерактив құрал</span>
        <span class="ac-go">Академияға кіру</span>
      </a>
    </div>'''


def pages(page):
    return [index_html(page)] + [lesson_html(L, page) for L in CC.LESSONS]


def validate():
    errs = []
    ids = [L["id"] for L in CC.LESSONS]
    if ids != [f"c{i:02d}" for i in range(1, len(ids) + 1)]:
        errs.append(f"мансап: сабақ id-лері ретсіз: {ids}")
    for L in CC.LESSONS:
        w = f"мансап {L['id']}"
        if L["stage"] not in STAGE:
            errs.append(f"{w}: белгісіз кезең {L['stage']}")
        if len(L["quiz"]) != 4:
            errs.append(f"{w}: тест 4 сұрақ емес")
        for q, opts, ok, why in L["quiz"]:
            if not (0 <= ok < len(opts)) or len(set(opts)) != len(opts) or not why:
                errs.append(f"{w}: тест сұрағы қате: {q[:40]}")
        for h, _ in L["links"]:
            if not (AC.ROOT / h.split("#")[0]).exists():
                errs.append(f"{w}: сілтеме жоқ бетке: {h}")
        for _, b in L["body"] + [L["example"]]:
            if re.search(r"<(script|iframe|img)\b", b) or b.count("<p>") != b.count("</p>") or b.count("<ul>") != b.count("</ul>") or b.count("<ol>") != b.count("</ol>"):
                errs.append(f"{w}: мәтіннің HTML-і тексеруден өтпеді")
            if re.search(r"INSIDE TECH|Ұстаз", b):
                errs.append(f"{w}: AO17 нұсқасында жоқ атау")
    if {L["tool"] for L in CC.LESSONS} != {"skills", "plan", "idea", "readme", "case", "cv", "bullet", "apps", "star", "interview", "rate", "phrases"}:
        errs.append("мансап: құралдар жиыны өзгерді (assets/js/career.js-пен сәйкестендір)")
    for k, _, lid in PACK:
        if lid not in ids:
            errs.append(f"мансап: пакет тармағы {k} жоқ сабаққа")
    for a, w in CC.SKILL_W.items():
        if a not in AC.BY_ID or not set(w) <= {s for s, _ in CC.SKILLS}:
            errs.append(f"мансап: дағды салмағы қате: {a}")
    return errs
