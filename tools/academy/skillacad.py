# © 2026 AO17 командасы. All Rights Reserved.
"""Дағды академияларының ортақ қозғалтқышы: академия беті, сабақтар, басты беттің карточкасы, schema.org Course, тексеру.

Академия - бір спецификация модулі (career.py, business.py): ID, KK, EN, түстер, мәтіндер, CC (мазмұн модулі: STAGES, LESSONS),
PACK (қорытынды пакет), PLANNED, TOOLS, KEY (localStorage кілті), SCRIPTS (құралдардың JS-і), tool_data(tool), extra_html(pre).
Сабақ беті әр академияда бірдей: мақсат, бөлімдер, мысал, интерактив құрал, 4 сұрақтық тест, тізім, келесі сабақ.
Браузердегі қозғалтқыш - assets/js/career.js (тест, тізім, прогресс, пакет); академияның өз құралдары SCRIPTS-те тіркеледі.
Жаңа академия қосу: мазмұн модулі + спецификация модулі + SKILL_ACADEMIES тізіміне бір жол (academies.py).
Кәсіби IT академиялары (automation.py, academies.pro_academies) де осы қозғалтқышпен жасалады: олардың сабағында «mission» өрісі
болса, бет 7 кезеңнен тұрады (programs.LESSON_FLOW): миссия, терең теория, визуал зертхана, қадамдық практика, дербес тапсырма,
debugging, бағалау. Спецификацияда EXTRA_STYLES (қосымша CSS) пен HOME_ANCHOR (басты беттегі блок) болуы мүмкін.
"""
import hashlib
import html
import json
import re

import academies as AC
import reels as RL  # noqa: E402  (дағды академияларының кино-скролы)
import wingkit as WK  # noqa: E402  («Бір сабақ - сегіз қанат»: сабақтың форматтары)

E = lambda s: html.escape(str(s), quote=True)  # noqa: E731
SITE = "https://mustafa7677.github.io/CS50MUSS/"
HOME_ANCHOR = "skill-academies"   # басты беттегі «Жұмыс, бизнес және әлемдік нарық» блогы


def lesson_no(S, L):
    return S.CC.LESSONS.index(L) + 1


def stats(S):
    ls = S.CC.LESSONS
    return {"lessons": len(ls), "quiz": sum(len(L["quiz"]) for L in ls),
            "tools": len({L["tool"] for L in ls}), "hours": round(sum(L["min"] for L in ls) / 60)}


def og_rel(S):
    return f"assets/img/og/academy-{S.ID}.jpg"


def course_ld(S):
    st = stats(S)
    ld = {"@context": "https://schema.org", "@type": "Course", "name": f"AO17 {S.KK}", "alternateName": S.EN, "inLanguage": "kk",
          "description": f"{S.LEDE} {S.OUTCOME}",
          "provider": {"@type": "Organization", "name": "AO17", "url": SITE},
          "isAccessibleForFree": True, "url": f"{SITE}academy/{S.ID}/index.html",
          "numberOfCredits": st["lessons"],
          "teaches": [L["kk"] for L in S.CC.LESSONS],
          "hasCourseInstance": {"@type": "CourseInstance", "courseMode": "online", "courseWorkload": f"PT{st['hours']}H"}}
    if (AC.ROOT / og_rel(S)).exists():
        ld["image"] = SITE + og_rel(S)
    return json.dumps(ld, ensure_ascii=False).replace("</", "<\\/")


def _scripts(S):
    return tuple(S.SCRIPTS) + ("assets/js/career.js",)   # академияның құралдары бірінші тіркеледі, қозғалтқыш соңынан іске қосылады


STYLES = ("assets/css/academies.css", "assets/css/career.css")


def _styles(S):
    return STYLES + tuple(getattr(S, "EXTRA_STYLES", ()))


def _catalog(S):
    """Каталогтағы академияның бағыты (academies.html?g=...): «Академиялар» жол сілтемесі сол бағытты ашады."""
    import registry as RG
    return f"academies.html?g={RG.DIRECTION_OF_ID.get(S.ID, 'edu')}"


def _anchor(S):
    return getattr(S, "HOME_ANCHOR", HOME_ANCHOR)


def _flow_html(S, L):
    """Кәсіби академияның сабағы: 7 кезең. Қайтарады (toc, бөлімдер, hero-дағы кезеңдер тізімі)."""
    import programs as PR
    fl = {en: (kk, m) for en, kk, _d, m in PR.LESSON_FLOW}
    ids = ["mission", "theory", "tool", "practice", "challenge", "debug", "quiz"]
    names = [en for en, *_ in PR.LESSON_FLOW]
    h2 = lambda k, x="": f'{k + 1}. {E(fl[names[k]][0])}{x} <small>{fl[names[k]][1]} мин</small>'  # noqa: E731
    steps = "".join(f'<li><a href="#{i}"><b>{k + 1}</b><span lang="en">{E(n)}</span><small>{fl[n][1]} мин</small></a></li>' for k, (i, n) in enumerate(zip(ids, names)))
    toc = "".join(f'<a href="#{i}">{E(fl[n][0])}</a>' for i, n in zip(ids, names))
    w = WK.of(S, L)
    theory = "\n".join(f'        <h3 id="h-s{i}">{E(h)}</h3>\n{b}{WK.fig_html(L, w, f"s{i}")}' for i, (h, b) in enumerate(L["body"], 1)) + WK.more_html(L, w, 3)
    task, crit = L["challenge"]
    d_intro, d_code, d_ans = L["debug"]
    practice = "".join(f"<li>{x}</li>" for x in L["practice"])
    crit_html = "".join(f"<li>{E(c)}</li>" for c in crit)
    before = f"""      <section class="mk-sec pro-mission" id="mission" aria-labelledby="h-mission"><h2 id="h-mission">{h2(0)}</h2>
{L['mission']}
      </section>
      <section class="mk-sec pro-theory" id="theory" aria-labelledby="h-theory"><h2 id="h-theory">{h2(1)}</h2>
{theory}
      </section>"""
    after = f"""
      <section class="mk-sec pro-practice" id="practice" aria-labelledby="h-practice"><h2 id="h-practice">{h2(3)}</h2>
        <ol class="pro-steps">{practice}</ol>
      </section>
      <section class="mk-sec pro-challenge" id="challenge" aria-labelledby="h-challenge"><h2 id="h-challenge">{h2(4)}</h2>
{task}
        <h3>Қабылдау критерийлері</h3><ul class="pro-crit">{crit_html}</ul>
        <p class="pro-own">Дайын шешім берілмейді: жұмысыңды критерийлер бойынша өзің тексер және оны біреуге түсіндіріп бер.</p>{WK.challenge_html(L, w)}
      </section>
      <section class="mk-sec pro-debug" id="debug" aria-labelledby="h-debug"><h2 id="h-debug">{h2(5)}</h2>
        <p>{E(d_intro)}</p>
        <pre class="pro-code"><code>{E(d_code)}</code></pre>{WK.debug_box(L, w)}
        <details class="pro-ans"><summary>Алдымен өзің тап, сосын жауабын аш</summary>{d_ans}</details>
      </section>"""
    return toc, before, after, f'<ol class="pro-lflow" aria-label="Сабақтың 7 кезеңі">{steps}</ol>', (h2(2, ": " + E(L["tool_title"])), h2(6, ": өзіңді тексер"))


def mixed(key, opts, ok):
    """Тест нұсқаларының реті: мазмұн файлындағы орнына байланбайды, әр құрастыруда бірдей. Бәрі сан болса, өз ретімен қалады."""
    if all(re.fullmatch(r"[\d\s\u00a0.,:%₸+−-]+", o) for o in opts):
        return opts, ok
    ix = sorted(range(len(opts)), key=lambda j: hashlib.md5(f"{key}.{j}".encode()).hexdigest())
    return [opts[j] for j in ix], ix.index(ok)


# ---------------------------------------------------------------- сабақ беті
def lesson_html(S, L, page):
    ls = S.CC.LESSONS
    stage = {s[0]: s for s in S.CC.STAGES}[L["stage"]]
    n = lesson_no(S, L)
    rel = f"academy/{S.ID}/{L['id']}.html"
    pre = "../../"
    prev = ls[n - 2] if n > 1 else None
    nxt = ls[n] if n < len(ls) else None
    toc = "".join(f'<a href="#s{i}">{E(h)}</a>' for i, (h, _) in enumerate(L["body"], 1)) + '<a href="#tool">Құрал</a><a href="#quiz">Тест</a>'
    w = WK.of(S, L)
    secs = "\n".join(f'      <section class="mk-sec" id="s{i}" aria-labelledby="h-s{i}"><h2 id="h-s{i}">{E(h)}</h2>\n{b}\n      </section>{WK.fig_html(L, w, f"s{i}")}'
                     for i, (h, b) in enumerate(L["body"], 1)) + WK.more_html(L, w)
    flow = "mission" in L
    after, lflow, kind = "", "", ""
    tool_h, quiz_h = f"Құрал: {E(L['tool_title'])}", "Өзіңді тексер"
    if flow:
        toc, secs, after, lflow, (tool_h, quiz_h) = _flow_html(S, L)
        kind = f"{E(S.CC.KINDS[L['kind']])} · {L.get('module', 1)}-модуль · "
    qs = []
    for k, (q, opts, ok, why) in enumerate(L["quiz"]):
        opts, ok = mixed(f"{S.ID}.{L['id']}.{k}", opts, ok)
        o = "".join(f'<label class="mk-opt"><input type="radio" name="q{k}" value="{j}"> <span>{E(t)}</span></label>' for j, t in enumerate(opts))
        qs.append(f'<fieldset class="mk-q" data-a="{ok}"><legend><span class="mk-qn">{k + 1}</span> {E(q)}</legend>{o}'
                  f'<p class="mk-why" hidden>{E(why)}</p></fieldset>')
    checks = "".join(f'<li><label><input type="checkbox" data-ck="{k}"> <span>{E(c)}</span></label></li>' for k, c in enumerate(L["check"]))
    links = "".join(f'<li><a href="{pre}{E(h)}">{E(t)}</a></li>' for h, t in L["links"])
    data = S.tool_data(L["tool"])
    data_js = ""
    if data:
        data_json = json.dumps(data, ensure_ascii=False).replace("</", "<\\/")
        data_js = f'\n  <script type="application/json" id="mk-data">{data_json}</script>'
    pn = (f'<a class="mk-prev" href="{prev["id"]}.html"><small>Алдыңғы сабақ</small><b>{E(prev["kk"])}</b></a>' if prev else
          f'<a class="mk-prev" href="index.html"><small>Академияға</small><b>{E(S.KK)}</b></a>')
    pn += (f'<a class="mk-next" href="{nxt["id"]}.html"><small>Келесі сабақ</small><b>{E(nxt["kk"])}</b></a>' if nxt else
           f'<a class="mk-next" href="index.html#pack"><small>Қорытынды</small><b>{E(S.PACK_TITLE)}</b></a>')
    body = f"""  <div class="layout single">
    <article class="content mk mk-lesson" id="main" data-mk-lesson="{L['id']}" data-mk-key="{S.KEY}" style="--a:{S.A1};--a2:{S.A2}">
      <p class="ac-crumb"><a href="{pre}{_catalog(S)}">Академиялар</a> / <a href="index.html">{E(S.KK)}</a> / {E(stage[1])}</p>
      <header class="mk-hero{" has-wg" if w else ""}">{WK.hero_html(w)}
        <p class="mk-k">{kind}{n}-сабақ, {len(ls)} сабақтың ішінде · {E(stage[1])}</p>
        <h1>{E(L['kk'])}</h1>
        <p class="mk-en" lang="en">{E(L['en'])}</p>
        <p class="mk-goal"><b>Мақсат:</b> {E(L['goal'])}</p>
        <ul class="mk-meta"><li>≈{L['min']} мин</li><li>{len(L['quiz'])} тест сұрағы</li><li>Құрал: {E(L['tool_title'])}</li></ul>
        <p class="mk-state" data-mk-state aria-live="polite"></p>{lflow}
      </header>{WK.stage_html(S, L, pre, "#theory" if flow else "#s1")}
      <nav class="mk-toc" aria-label="Сабақтың бөлімдері">{toc}</nav>
{secs}
      <aside class="mk-ex" aria-labelledby="h-ex"><h2 id="h-ex">{E(L['example'][0])}</h2>
{L['example'][1]}
      </aside>{WK.model_html(L, w)}{WK.bug_html(L, w)}
      <section class="mk-tool" id="tool" aria-labelledby="h-tool"><h2 id="h-tool">{tool_h}</h2>
        <p class="mk-ti">{E(L['tool_intro'])}</p>
        <div class="mk-app" data-tool="{L['tool']}"><p class="mk-nojs">Құрал JavaScript қосулы болғанда жұмыс істейді.</p></div>
      </section>{WK.lab_html(L, w)}{after}
      <section class="mk-quiz" id="quiz" aria-labelledby="h-quiz"><h2 id="h-quiz">{quiz_h}</h2>
        <form class="mk-qf" data-mk-quiz novalidate>{"".join(qs)}
          <p class="mk-qa"><button class="btn gold" type="submit">Тексеру</button> <span class="mk-qres" data-mk-qres aria-live="polite"></span></p>
        </form>
      </section>{WK.after_quiz_html(S, L)}
      <section class="mk-check" id="check" aria-labelledby="h-check"><h2 id="h-check">Сабақтан кейін</h2>
        <p class="mk-ti">Өзің белгіле: бұл тізім ешкімге жіберілмейді, тек өзіңе бағдар.</p>
        <ul class="mk-cl">{checks}</ul>
      </section>
      {f'<section class="mk-rel" aria-labelledby="h-rel"><h2 id="h-rel">AO17-де жалғасы</h2><ul>{links}</ul></section>' if links else ""}{WK.src_html(L, w)}
      <nav class="mk-pn" aria-label="Сабақтар">{pn}</nav>
    </article>
  </div>{data_js}{WK.data_json(S, L)}"""
    desc = f"{S.KK}, {n}-сабақ: {L['kk']}. {L['goal']}"[:300]
    return rel, page(rel, f"{L['kk']} · {S.KK}", desc, body, scripts=_scripts(S) + WK.scripts(w), styles=_styles(S) + WK.styles(w))


# ---------------------------------------------------------------- академияның беті
def index_html(S, page, siblings=()):
    ls = S.CC.LESSONS
    rel = f"academy/{S.ID}/index.html"
    pre = "../../"
    st = stats(S)
    stages = []
    for sid, name, desc in S.CC.STAGES:
        items = "".join(f'<li class="acx-item"><a href="{L["id"]}.html" data-mk-lid="{L["id"]}"><b>{lesson_no(S, L)}. {E(L["kk"])}</b>'
                        f'<small>{E(S.CC.KINDS[L["kind"]]) + " · " if "kind" in L else ""}≈{L["min"]} мин · Құрал: {E(L["tool_title"])}<span class="mk-done" aria-hidden="true"></span></small></a></li>'
                        for L in ls if L["stage"] == sid)
        stages.append(f'<li class="acx-stage" id="st-{sid}"><h3>{E(name)}</h3><p>{E(desc)}</p><ul class="acx-list">{items}</ul></li>')
    pack = "".join(f'<li data-pack="{k}"><a href="{lid}.html#tool"><span class="mk-pk" aria-hidden="true"></span>{E(t)}</a></li>' for k, t, lid in S.PACK)
    planned = "".join(f"<li>{E(p)}</li>" for p in S.PLANNED)
    sib = "".join(f'<li><a href="{pre}academy/{o.ID}/index.html" style="--a:{o.A1};--a2:{o.A2}">{E(o.KK)}</a></li>' for o in siblings if o is not S)
    others = sib + "".join(f'<li><a href="{pre}academy/{o["id"]}/index.html" style="--a:{o["a"]};--a2:{o["a2"]}">{E(o["kk"])}</a></li>' for o in AC.ACADEMIES)
    import structure as ST   # бірыңғай құрылым жолағы (tools/academy/structure.py): барлық академияда бір үлгі
    first = f"academy/{S.ID}/{ls[0]['id']}.html"
    path = ST.path_html({
        "course": (1, "курс", f"≈{st['hours']} сағаттық маршрут", "#route"),
        "module": (len(S.CC.STAGES), "модуль", ", ".join(name for _, name, _ in S.CC.STAGES), "#route"),
        "lesson": (st["lessons"], "сабақ", "бірінші сабақтан баста", first),
        "practice": (st["tools"], "интерактив құрал", "әр сабақта өз деректеріңмен", first + "#tool"),
        "test": (st["quiz"], "сұрақ", "әр сабақтың соңында тест", first + "#quiz"),
        "result": (len(S.PACK), "бөлімді пакет", S.PACK_TITLE, "#pack"),
    }, pre)
    body = f"""  <div class="layout single">
    <article class="content acx mk mk-home" id="main" data-academy="{S.ID}" data-mk-key="{S.KEY}" style="--a:{S.A1};--a2:{S.A2};--lc:{S.A2}">
      <p class="ac-crumb"><a href="{pre}{_catalog(S)}">Академиялар</a> / {E(S.KK)}</p>
      <header class="acx-hero">
        <div class="acx-hx">
          <svg class="acx-ico" viewBox="0 0 48 48" aria-hidden="true">{S.ICON}</svg>
          <h1>{E(S.KK)}</h1>
          <p class="acx-en" lang="en">{E(S.EN)}</p>
          <p class="acx-lede">{E(S.LEDE)}</p>
          <p class="acx-out"><b>Академияның соңында:</b> {E(S.OUTCOME)}</p>
          <ul class="acx-stats"><li><b>{st['lessons']}</b><span>сабақ</span></li><li><b>{st['quiz']}</b><span>тест сұрағы</span></li><li><b>{st['tools']}</b><span>интерактив құрал</span></li><li><b>≈{st['hours']}</b><span>сағат</span></li></ul>
          <p class="acx-cta"><a class="btn gold" href="{ls[0]['id']}.html">Бірінші сабақтан бастау</a> <a class="btn secondary" href="#route">Маршрутты көру</a></p>
          {AC._film(S.ID, pre)}
          <p class="acx-prog" data-mk-prog aria-live="polite"></p>
        </div>
        <section class="mk-pack" id="pack" aria-labelledby="h-pack">
          <h2 id="h-pack">{E(S.PACK_TITLE)}</h2>
          <p>{E(S.PACK_LEAD)}</p>
          <ol class="mk-pack-l">{pack}</ol>
          <p class="mk-pack-n" data-mk-pack data-done="{E(S.PACK_DONE)}" aria-live="polite">0 / {len(S.PACK)}</p>
        </section>
      </header>
{path}{AC._method(S.ID, pre)}
{RL.section_html(S)}      <section class="acx-route" id="route" aria-labelledby="h-route">
        <h2 id="h-route">Маршрут</h2>
        <p class="acx-gi">{E(S.ROUTE_NOTE)} Прогресс пен құралдардың деректері осы құрылғыда сақталады. Мектеп аккаунтымен кірсең, сынып мұғалімі тек қай сабақты бастағаныңды, қайсысының тестін өткеніңді және қашан өткеніңді көреді: құралдағы жазбаларың жіберілмейді.</p>
        <ol class="acx-stages">{"".join(stages)}</ol>
      </section>
{S.extra_html(pre)}
      <section class="acx-plan" aria-labelledby="h-plan"><h2 id="h-plan">Жоспарда</h2>
        <p>Бұл мүмкіндіктер академияға әлі қосылған жоқ. Дайын болмайынша сілтемесі де болмайды.</p><ul>{planned}</ul>
        <p><a href="{pre}programs.html#early">Ашылғанда хабар алу</a></p></section>
      <nav class="acx-others" aria-labelledby="h-others"><h2 id="h-others">Басқа академиялар</h2><ul>{others}</ul>
        <p><a href="{pre}academies.html">Барлық академиялар</a></p></nav>
    </article>
  </div>
  <script type="application/ld+json">{course_ld(S)}</script>"""
    desc = f"{S.KK} ({S.EN}): {st['lessons']} сабақ, {st['quiz']} тест сұрағы, {st['tools']} интерактив құрал. {S.OUTCOME}"[:300]
    reel = S.ID in RL.SCENES   # кино-скрол: assets/js/reel.js, assets/css/reel.css
    return rel, page(rel, S.KK, desc, body, intro=AC._intro(S.ID), scripts=_scripts(S) + (("assets/js/reel.js",) if reel else ()),
                     styles=_styles(S) + ("assets/css/amt.css",) + (("assets/css/reel.css",) if reel else ()))


# ---------------------------------------------------------------- басты беттің карточкасы
def card_html(S, prefix="", i=0):
    st = stats(S)
    return f'''      <a class="ac-card ac-card-x" id="{S.ID}-academy" href="{prefix}academy/{S.ID}/index.html" style="--a:{S.A1};--a2:{S.A2};--i:{i}" data-skill="{S.ID}">
        <span class="ac-world" aria-hidden="true"></span><span class="ac-door dl" aria-hidden="true"></span><span class="ac-door dr" aria-hidden="true"></span>
        <svg class="ac-ico" viewBox="0 0 48 48" aria-hidden="true">{S.ICON}</svg>
        <span class="ac-name">{E(S.KK)}</span>
        <span class="ac-en">{E(S.EN)}</span>
        <span class="ac-desc">{E(S.CARD)}</span>
        <span class="ac-facts"><b>{st["lessons"]}</b> сабақ <b>{st["tools"]}</b> интерактив құрал</span>
        <span class="ac-go">Академияға кіру</span>
      </a>'''


def pages(S, page, siblings=()):
    return [index_html(S, page, siblings)] + [lesson_html(S, L, page) for L in S.CC.LESSONS]


def validate(S):
    errs = []
    ls = S.CC.LESSONS
    p = S.ID[0]
    ids = [L["id"] for L in ls]
    w0 = f"{S.KK}"
    if ids != [f"{p}{i:02d}" for i in range(1, len(ids) + 1)]:
        errs.append(f"{w0}: сабақ id-лері ретсіз: {ids}")
    stages = {s[0] for s in S.CC.STAGES}
    for L in ls:
        w = f"{w0} {L['id']}"
        if L["stage"] not in stages:
            errs.append(f"{w}: белгісіз кезең {L['stage']}")
        if len(L["quiz"]) != 4 or len(L["check"]) != 3:
            errs.append(f"{w}: тест 4 сұрақ, тізім 3 тармақ болуы керек")
        for q, opts, ok, why in L["quiz"]:
            if not (0 <= ok < len(opts)) or len(set(opts)) != len(opts) or not why:
                errs.append(f"{w}: тест сұрағы қате: {q[:40]}")
        for h, _ in L["links"]:
            if not (AC.ROOT / h.split("#")[0]).exists():
                errs.append(f"{w}: сілтеме жоқ бетке: {h}")
        htmls = L["body"] + [L["example"]]
        if "mission" in L:
            if L.get("kind") not in S.CC.KINDS or len(L["practice"]) < 3 or len(L["challenge"][1]) < 3 or len(L["debug"]) != 3 or not L["debug"][1].strip():
                errs.append(f"{w}: 7 кезеңді сабақтың өрістері толық емес (kind, practice >= 3, challenge критерийі >= 3, debug)")
            htmls = htmls + [("mission", L["mission"]), ("challenge", L["challenge"][0]), ("debug", L["debug"][2])] + [("practice", x) for x in L["practice"]]
        for _, b in htmls:
            if re.search(r"<(script|iframe|img)\b", b) or any(b.count(f"<{t}>") != b.count(f"</{t}>") for t in ("p", "ul", "ol", "b", "pre")):
                errs.append(f"{w}: мәтіннің HTML-і тексеруден өтпеді")
            if re.search(r"INSIDE TECH|Ұстаз", b):
                errs.append(f"{w}: AO17 нұсқасында жоқ атау")
    errs += WK.validate(S)
    if {L["tool"] for L in ls} != set(S.TOOLS):
        errs.append(f"{w0}: құралдар жиыны өзгерді (JS-пен сәйкестендір)")
    for k, _, lid in S.PACK:
        if lid not in ids:
            errs.append(f"{w0}: пакет тармағы {k} жоқ сабаққа")
    for s in S.SCRIPTS:
        if not (AC.ROOT / s).exists():
            errs.append(f"{w0}: скрипт жоқ: {s}")
    return errs
