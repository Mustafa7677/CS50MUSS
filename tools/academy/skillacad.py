# © 2026 AO17 командасы. All Rights Reserved.
"""Дағды академияларының ортақ қозғалтқышы: академия беті, сабақтар, басты беттің карточкасы, schema.org Course, тексеру.

Академия - бір спецификация модулі (career.py, business.py): ID, KK, EN, түстер, мәтіндер, CC (мазмұн модулі: STAGES, LESSONS),
PACK (қорытынды пакет), PLANNED, TOOLS, KEY (localStorage кілті), SCRIPTS (құралдардың JS-і), tool_data(tool), extra_html(pre).
Сабақ беті әр академияда бірдей: мақсат, бөлімдер, мысал, интерактив құрал, 4 сұрақтық тест, тізім, келесі сабақ.
Браузердегі қозғалтқыш - assets/js/career.js (тест, тізім, прогресс, пакет); академияның өз құралдары SCRIPTS-те тіркеледі.
Жаңа академия қосу: мазмұн модулі + спецификация модулі + SKILL_ACADEMIES тізіміне бір жол (academies.py).
Кәсіби IT академиялары (automation.py, academies.pro_academies) де осы қозғалтқышпен жасалады: олардың сабағында «mission» өрісі
болса, бет 7 кезеңнен тұрады (programs.LESSON_FLOW): миссия, терең теория, визуал зертхана, қадамдық практика, дербес тапсырма,
debugging, бағалау. Спецификацияда EXTRA_STYLES (қосымша CSS) болуы мүмкін.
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


def lesson_no(S, L):
    return S.CC.LESSONS.index(L) + 1


def stats(S):
    ls = S.CC.LESSONS
    return {"lessons": len(ls), "quiz": sum(len(L["quiz"]) for L in ls),
            "tools": len({L["tool"] for L in ls}), "hours": round(sum(L["min"] for L in ls) / 60)}


def og_rel(S):
    return f"assets/img/og/academy-{S.ID}.jpg"


LT = "\\u003c"   # JSON-LD ішіндегі «<»: скрипт тегі ерте жабылмасын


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


# Кезеңдердің қосындысы сабақ бетіндегі ұзақтықпен тең: 150 минуттық сабақта практика, дербес тапсырма мен қате іздеу қысқарақ (180 - programs.LESSON_FLOW)
FLOW_MIN = {150: (5, 20, 15, 30, 45, 20, 15)}


def _flow_html(S, L):
    """Кәсіби академияның сабағы: 7 кезең. Қайтарады (toc, бөлімдер, hero-дағы кезеңдер тізімі)."""
    import programs as PR
    mins = FLOW_MIN.get(L["min"]) or [m for *_, m in PR.LESSON_FLOW]
    if sum(mins) != L["min"]:
        raise ValueError(f'{S.ID} {L["id"]}: кезеңдердің қосындысы {sum(mins)} мин, сабақ {L["min"]} мин')
    fl = {en: (kk, m) for (en, kk, _d, _m), m in zip(PR.LESSON_FLOW, mins)}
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
        <h3>Жұмысқа қойылатын талаптар</h3><ul class="pro-crit">{crit_html}</ul>
        <p class="pro-own">Дайын шешім берілмейді: жұмысыңды осы талаптар бойынша өзің тексер, сосын оны біреуге түсіндіріп бер.</p>{WK.challenge_html(L, w)}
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
    desc = AC.cut(f"{S.KK}, {n}-сабақ: {L['kk']}. {L['goal']}")
    return rel, page(rel, f"{L['kk']} · {S.KK}", desc, body, scripts=_scripts(S) + WK.scripts(w), styles=_styles(S) + WK.styles(w), lean=True)


# ---------------------------------------------------------------- академияның беті (ортақ бөліктері: structure.py)
FOLD = {"h-honest", "h-safety", "h-systems", "h-what8d"}   # академияның өз түсіндірмелері: «Толығырақ» бөліміне
TAIL = {"h-next", "h-proj", "h-career"}                     # басқа академияларға жол: соңғы бөлімге


def _extras(S, pre):
    """S.extra_html бөлімдерін орнына тарату: (бетте тұратыны, жиналатыны [(атауы, html)], соңғы бөлімге, кәсіби бағдарламалар)."""
    show, folded, tail, pro = [], [], [], []
    for sec in re.split(r"(?=<section\b)", S.extra_html(pre)):
        if not sec.strip():
            continue
        m = re.search(r'aria-labelledby="([^"]+)"', sec)
        h = m.group(1) if m else ""
        if h.startswith("h-pro-"):   # жоспарланған бағдарламаның ұзын тізімі бетте қайталанбайды: өз бетіне сілтеме
            pro.append(h[6:])
            continue
        # ашылмаған нәрсе көрсетілмейді (World Simulator картасындағы жоспардағы мекемелер)
        sec = re.sub(r'<li class="[^"]*\bwc-plan\b.*?</li>', "", sec, flags=re.S)
        sec = re.sub(r"\s*Қалған мекемелер жоспарда:[^.<]*\.", "", sec)
        if h in FOLD:
            t = re.search(rf'<h2 id="{h}">(.*?)</h2>', sec, re.S)
            folded.append((html.unescape(t.group(1)), sec))
        elif h in TAIL:
            tail.append(sec)
        else:
            show.append(sec)
    return "".join(show), folded, "".join(tail), pro


def _wall(S, ST, st, ws):
    """«Сегіз қанат» қатары: форматтардың саны дайын мазмұннан (wingkit.counts). Мазмұны жоқ академияда бос."""
    c = WK.counts(S)
    if not c:
        return ""
    first = lambda k: next(L for L in S.CC.LESSONS if k in ws[L["id"]])  # noqa: E731
    href = lambda k: first(k)["id"] + ".html" + {"r": "#theory" if "mission" in first(k) else "#s1", "t": "#tool"}.get(k, f"#wp-{k}")  # noqa: E731
    n = {"r": (c["fig"], "сызба"), "f": (c["film"], "фильм"), "a": (c["min"], "минут"), "c": (c["panels"], "кадр"), "t": (st["tools"], "құрал"),
         "s": (c["case"], "оқиға"), "g": (c["game"], "тапсырма"), "k": (c["cards"], "ұғым")}
    cells = [(k, ic, name, *n[k], href(k)) for k, name, ic, _ in WK.WINGS if k != "a" or c["aud"]]
    lead = "Бір тақырыпты оқып та, көріп те, тыңдап та, ойнап та үйренуге болады. Форматты таңда: ол кезекті сабағыңнан ашылады."
    if c["n"] < st["lessons"]:
        lead += f" Қазір {c['n']} сабақта дайын."
    return ST.wall_html("Бір сабақ - сегіз қанат" if len(cells) == 8 else "Бір сабақ, жеті формат", lead, cells)   # дауысы әлі жазылмаған академияда аудио саналмайды


def _wings_of(S, L):
    """Сабақтағы форматтардың кодтары: дауысы жоқ сабақта «a» болмайды."""
    w = WK.of(S, L)
    if not w:
        return ""
    au = WK.audio_of(S.ID, L["id"], w)
    return "".join(k for k, *_ in WK.WINGS if k != "a" or au["f"] or au["q"])


def _practice(S, ST, pre):
    """«Бекіту»: емтихан, қайталау және аудио тізім. Мазмұны жоқ академияда бөлім жоқ."""
    b = WK.bank(S)
    if not b:
        return ""
    pool = sum(len(x[k]) for x in b["lessons"] for k in ("quiz", "facts", "terms", "num", "base"))
    tracks = []
    for L in S.CC.LESSONS:
        w = WK.of(S, L)
        au = WK.audio_of(S.ID, L["id"], w) if w else {}
        tracks += [(f"{L['id']}.{k}", lesson_no(S, L), L["kk"], name, au[k]["d"], pre + au[k]["src"]) for k, name in (("f", "әңгіме"), ("q", "сұрақ-жауап")) if au.get(k)]
    return ST.practice_html(ST.bank_html(sum(len(x["terms"]) for x in b["lessons"]), pool), ST.player_html(tracks, WK.CREDIT))


def _class(S, ST, pre):
    """«Сыныпта қолдану»: бірінші дайын сабақтың 45 минуты. Қадамдары мен минуты тақта режимі мен басылған жоспардағымен бір есептен (ST.schedule)."""
    import wingplan as WP
    L = next((x for x in S.CC.LESSONS if WK.of(S, x)), None)
    if not L:
        return ""
    w = WK.of(S, L)
    p, d = L["id"] + ".html", WP.wings(S, L, w)
    do = {"start": ("Мақсатты оқып, бір даулы сөйлемге қол көтеріп дауыс береді." if any(not x[1] for x in d["x"]) else "Мақсатты бірге оқиды.", ""),
          "film": (f"«{d['f'][0]}», {ST.mmss(d['f'][1])}." + (" Ортасындағы сұраққа жауапты сынып болжайды." if len(d["f"]) > 3 else ""), "#wp-f"),
          "comic": (f"{d['c'][1]} кадр. Соңғысын ашпай тұрып, кейіпкердің не айтарын болжайды.", "#wp-c"),
          "fig": ("Басты сызбаны бір сөйлеммен оқиды, түсіндірмесі содан кейін ашылады.", "#" + min((x[0] for x in w.get("fig") or ()), default="wings")),
          "case": (f"4-5 адамнан топ құрып, {d['s'][2]} шешім қабылдайды, әрқайсысының салдарын көреді.", "#wp-s"),
          "model": (f"{re.sub(r"[^.?!]$", r"\g<0>.", d['m'][0][:1].upper() + d['m'][0][1:])} {d['m'][1]} үзіндінің әрқайсысы неге солай жазылғанын айтады.", "#model"),
          "tool": ("Өз дерегін айтып, нәтижесін болжайды.", "#tool"),
          "game": ("Екі топ кезекпен жауап беріп, арқан тартысады.", "#wp-g"),
          "exit": ("Үш сұраққа қол көтеріп жауап береді, себебі бірден шығады.", "#quiz"),
          "end": ("Бастапқы сөйлемге қайта оралып, үй тапсырмасының QR-кодын сканерлейді.", "#after")}
    plan = ST.schedule([k for k in do if (k != "fig" or d.get("fig")) and (k != "tool" or L.get("tool_title"))], d["f"][1], d["s"][2])
    return ST.class_html(f"Сабақтың форматтарынан құралған дайын жоспар. Мысал: {lesson_no(S, L)}-сабақ, «{E(L['kk'])}». Тақта режимі де, басып шығарылатын жоспар да осы қадамдармен жүреді, керегін өзіңіз таңдап, 45 не 20 минутқа бейімдейсіз.",
                         [(t, do[k][0], p + do[k][1]) for k, t, _ in plan], [m for *_, m in plan],
                         f'<a class="btn secondary" href="{p}?taqta=1">Тақта режимінде ашу</a> <a href="{pre}komekshi.html?lesson={S.ID}/{L["id"]}">Уақытын өзіңізге лайықтап, жоспарды басып шығару</a></p>'
                         f'<p class="hb-foot">Үйге: <a href="{p}#after">сабақтың бір беттік конспектісі</a>, оны басып шығаруға болады. Сыныптың прогресі <a href="{pre}teacher.html">мұғалім кабинетінде</a>.')


def _modules(S):
    """Маршруттың модульдері: [(зәкір, атауы, сипаттамасы, {кезеңдер})]. Кезеңдердің атауында «2-модуль: ...» деген белгі болса, модуль сол жерден
    басталады, арасындағы кезең алдыңғысына қосылады: академияның мәтіні мен жобасы да осы үш модульмен санайды."""
    if not any(re.match(r"\d+-модуль: ", name) for _, name, _ in S.CC.STAGES):
        return [(sid, name, desc, {sid}) for sid, name, desc in S.CC.STAGES]
    out = []
    for sid, name, desc in S.CC.STAGES:
        t = re.sub(r"^\d+-модуль: ", "", name)
        if not out or t != name:
            out.append((sid, t[:1].upper() + t[1:], desc, {sid}))
        else:
            a, n, d, ids = out[-1]
            d = re.sub(r"\d+ сабақ, әрқайсысында (.+)\.$", r"әр сабақта \1.", d)
            out[-1] = (a, n, f"{d} {desc}", ids | {sid})
    return out


def index_html(S, page, siblings=()):
    import structure as ST
    ls = S.CC.LESSONS
    rel = f"academy/{S.ID}/index.html"
    pre = "../../"
    st = stats(S)
    ws = {L["id"]: _wings_of(S, L) for L in ls}
    stages, groups, mods = [], [], _modules(S)
    for sid, name, desc, ids in mods:
        mine = [L for L in ls if L["stage"] in ids]
        items = "".join(f'<li class="acx-item"><a href="{L["id"]}.html" data-mk-lid="{L["id"]}" data-w="{ws[L["id"]]}"><span class="hb-no">{lesson_no(S, L)}</span><b>{E(L["kk"])}</b>'
                        f'<small>{E(S.CC.KINDS[L["kind"]]) + " · " if "kind" in L else ""}≈{L["min"]} мин · Құрал: {E(L["tool_title"])}<span class="mk-done"></span></small>{ST.ring_mini(ws[L["id"]])}</a></li>'
                        for L in mine)
        groups.append([(L["id"], ws[L["id"]]) for L in mine])
        stages.append(ST.stage_html(f"st-{sid}", name, re.sub(r"\s+\d+ сабақ\.$", "", desc), f"{len(mine)} сабақ", f'<ol class="acx-list">{items}</ol>'))
    pack = "".join(f'<li data-pack="{k}"><a href="{lid}.html#tool"><span class="mk-pk" aria-hidden="true"></span>{E(t)}</a></li>' for k, t, lid in S.PACK)
    first = f"academy/{S.ID}/{ls[0]['id']}.html"
    path = ST.path_html({
        "course": (1, "курс", f"≈{st['hours']} сағаттық маршрут", "#route"),
        "module": (len(mods), "модуль", ", ".join(m[1] for m in mods), "#route"),
        "lesson": (st["lessons"], "сабақ", "бірінші сабақтан баста", first),
        "practice": (st["tools"], "интерактив құрал", "әр сабақта өз деректеріңмен", first + "#tool"),
        "test": (st["quiz"], "сұрақ", "әр сабақтың соңында тест", first + "#quiz"),
        "result": (len(S.PACK), "бөлімді пакет", S.PACK_TITLE, "#pack"),
    }, pre)
    show, folded, tail, pro = _extras(S, pre)
    cells = sum(map(len, ws.values()))
    side = (f'        <figure class="hb-fig">{ST.rose_svg(groups)}<figcaption data-rose>{st["lessons"]} сабақ' + (f", {cells} қанат" if cells else "") + "</figcaption></figure>")
    hero = ST.hero_html(S.KK, S.EN, ST.lede(S.ID, S.LEDE), S.ICON, f"{ls[0]['id']}.html",
                        [(st["lessons"], "сабақ"), (st["quiz"], "тест сұрағы"), (st["tools"], "интерактив құрал"), (f"≈{st['hours']}", "сағат")], "data-mk-prog", AC._film(S.ID, pre), side)
    if pro:
        import programs as PR
        by = {p["id"]: p for p in PR.PROGRAMS}
        tail += "".join(f'<p class="acx-gi" id="pro-{x}">Осы бағыттың толық картасы: <a href="{pre}academy/pro/{x}.html"><span lang="en">{E(by[x]["en"])}</span> кәсіби бағдарламасы</a>.</p>' for x in pro)
    method = AC._method(S.ID, pre)
    reel = S.ID in RL.SCENES   # кино-скрол: assets/js/reel.js, assets/css/reel.css
    folds = [ST.fold("Академия не туралы", f"<p>{E(S.LEDE)}</p><p>{E(S.ROUTE_NOTE)}</p>", "about"),
             *[ST.fold(t, sec) for t, sec in folded],
             *([ST.fold("Қалай үйренеміз: әдіс пен техника", method)] if method else []),
             *([ST.fold("Академия бес тарауда: анимациялы қысқаша шолу", RL.section_html(S))] if reel else []),
             ST.fold("Құрылымы: курстан нәтижеге дейін", path),
             ST.fold("Не сақталады және қайда", "<p>Прогресс пен құралдардың деректері осы құрылғыда сақталады. Мектеп аккаунтымен кірсең, сынып мұғалімі тек қай сабақты бастағаныңды, "
                     "қайсысының тестін өткеніңді және қашан өткеніңді көреді: құралдағы жазбаларың жіберілмейді.</p>", "data")]
    sr = " sr-hb" if any(x.endswith("showroom.css") for x in _styles(S)) else ""   # палитрасы бөлек үш академия
    body = f"""  <div class="layout single">
    <article class="content acx mk mk-home hb{sr}" id="main" data-academy="{S.ID}" data-mk-key="{S.KEY}" style="--a:{S.A1};--a2:{S.A2};--lc:{S.A2}">
      <p class="ac-crumb"><a href="{pre}{_catalog(S)}">Академиялар</a> / {E(S.KK)}</p>
{ST.ring_defs()}
{hero}{_wall(S, ST, st, ws)}{ST.route_html(f"{len(mods)} модуль, {st['lessons']} сабақ, ≈{st['hours']} сағат", stages)}{show}{_practice(S, ST, pre)}      <section class="mk-pack" id="pack" aria-labelledby="h-pack">
        <div><p class="hb-k">Қорытынды жоба</p><h2 id="h-pack">{E(S.PACK_TITLE)}</h2>
          {"".join(f"<p>{E(x.strip())}</p>" for x in re.split(r"(?=\b\d-модульдің соңында)", S.OUTCOME) if x.strip())}
          <p class="mk-pack-n" data-mk-pack data-done="{E(S.PACK_DONE)}" aria-live="polite">0 / {len(S.PACK)} дайын</p></div>
        <div><ol class="mk-pack-l">{pack}</ol><p class="hb-foot">{E(S.PACK_LEAD)}</p></div>
      </section>
{_class(S, ST, pre)}{ST.folds_html(folds)}{ST.related_html(S.ID, pre, tail)}    </article>
  </div>
  <script type="application/ld+json">{course_ld(S).replace("<", LT)}</script>"""
    desc = AC.cut(f"{S.KK} ({S.EN}): {st['lessons']} сабақ, {st['quiz']} тест сұрағы, {st['tools']} интерактив құрал. {S.OUTCOME}")
    # showroom-motion.js (waves, se, is) сабақ бетінде ғана: басты бет барлық академияда бірдей әрі тыныш
    js = tuple(x for x in _scripts(S) if not x.endswith("showroom-motion.js"))
    return rel, page(rel, S.KK, desc, body, scripts=js + (("assets/js/reel.js",) if reel else ()) + (ST.HUB_JS,),
                     styles=_styles(S) + ("assets/css/amt.css",) + (("assets/css/reel.css",) if reel else ()) + (ST.HUB_CSS,), lean=True)


# ---------------------------------------------------------------- басты беттің карточкасы
def card(S):
    """Академияның картасы (registry.entries): атауы, сипаттамасы, нақты сандары."""
    st = stats(S)
    return {"id": S.ID, "href": f"academy/{S.ID}/index.html", "kk": S.KK, "en": S.EN, "desc": S.CARD,
            "facts": f'<b>{st["lessons"]}</b> сабақ <b>{st["tools"]}</b> интерактив құрал', "a": S.A1, "a2": S.A2, "icon": S.ICON}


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
            if not (AC.ROOT / re.split(r"[?#]", h)[0]).exists():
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
