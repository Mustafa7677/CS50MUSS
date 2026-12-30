# © 2026 AO17 командасы. All Rights Reserved.
"""AO17 Мансап академиясы (Career Academy): academy/career/index.html және 12 сабақ academy/career/c01..c12.html.
Беттерді ортақ қозғалтқыш жасайды (skillacad.py); бұл модуль - академияның спецификациясы.

Барлық академияның соңғы қадамы: бағыт таңдау, портфолио, түйіндеме, өтінім, сұхбат, фриланс, командалық ағылшын.
Мазмұн - tools/academy/career_content.py (түпнұсқа мәтін, тест, өзін-өзі тексеру). Әр сабақта бір интерактив құрал
(assets/js/career.js): дағды бағасы, 12 апталық жоспар, жоба идеясы, README тексерушісі, кейс-стади, түйіндеме,
тармақ тексерушісі, хат пен өтінімдер кестесі, STAR, сұхбат тренажері, баға есептеуіші, командалық ағылшын.
Прогресс пен құралдардың деректері тек осы құрылғыда: localStorage «ao17:career».
Технология академияларымен байланыс: 12 апталық жоспар академияның нақты маршрутынан (academies.py) құралады,
ал портфолио жобасы - академияның «Жоба» кезеңі.
"""
import html

import academies as AC
import career_content as CC
import skillacad as SA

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
# Өтінімге дайын пакет: career.js әр тармақты құралдың сақталған дерегінен тексереді
PACK = [
    ("cv", "Бір беттік түйіндеме", "c06"),
    ("readme", "README-і бар жоба (кемінде 7/9)", "c04"),
    ("case", "Жобаның кейс-стадиі", "c05"),
    ("star", "Үш STAR жауабы", "c09"),
    ("iv", "Сұхбат тренажерінде бес сессия", "c10"),
    ("apps", "Кестеде бес өтінім", "c08"),
]
PLANNED = ["Ментордың түйіндемені тексеруі", "Тәжірибелі инженермен сынақ сұхбаты", "Серіктес компаниялардағы тағылымдама", "Ағылшынша сұхбат дайындығы (бейне)"]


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


KEY = "ao17:career"
SCRIPTS = ()   # мансап құралдары қозғалтқыштың өзінде (assets/js/career.js)
TOOLS = ("skills", "plan", "idea", "readme", "case", "cv", "bullet", "apps", "star", "interview", "rate", "phrases")
PACK_TITLE = "Өтінімге дайын пакет"
PACK_DONE = "өтінім беруге болады"
PACK_LEAD = "Академияның қорытынды жобасы. Тармақ құралда жұмыс жасалғанда өзі белгіленеді."
ROUTE_NOTE = "Төрт кезең, ретімен. Технология академиясымен қатар жүруге болады: аптасына бір мансап сабағын өтсең, 12 аптада академияны да, пакетті де аяқтай аласың."


def extra_html(pre):
    projects = "".join(f'<li><a href="{pre}academy/{a["id"]}/index.html#project" style="--a:{a["a"]};--a2:{a["a2"]}"><b>{E(a["project"][0])}</b>'
                       f'<small>{E(a["kk"])}</small></a></li>' for a in AC.ACADEMIES)
    return f"""      <section class="acx-more mk-projects" aria-labelledby="h-proj"><h2 id="h-proj">Портфолиоға жоба: технология академияларынан</h2>
        <p class="acx-gi">Әр технология академиясы нақты сабақтарға сүйенетін жобамен аяқталады. Соның бірін портфолиоңның негізгі жобасы ет: 3, 4 және 5-сабақта оны README мен кейс-стадиге айналдырасың.</p>
        <ul class="mk-pj">{projects}</ul></section>
      <section class="acx-more" aria-labelledby="h-career"><h2 id="h-career">Мамандық таңдау</h2>
        <p><a href="{pre}academy/careers.html">«Кім боламын?» тесті</a> мамандықтарды жауаптарыңа қарай салыстырады, ал 1-сабақтағы дағды бағасы оларды технология академияларымен байланыстырады.</p></section>"""


def stats():
    return SA.stats(CC_SPEC)


def validate():
    errs = SA.validate(CC_SPEC)
    for a, w in CC.SKILL_W.items():
        if a not in AC.BY_ID or not set(w) <= {s for s, _ in CC.SKILLS}:
            errs.append(f"мансап: дағды салмағы қате: {a}")
    return errs


import sys as _sys  # noqa: E402
CC_SPEC = _sys.modules[__name__]   # қозғалтқышқа берілетін спецификация - осы модульдің өзі
