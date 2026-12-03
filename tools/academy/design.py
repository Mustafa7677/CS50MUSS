# © 2026 AO17 командасы. All Rights Reserved.
"""AO17 Дизайн академиясы (Design Academy): academy/design/index.html және 12 сабақ academy/design/d01..d12.html.

UI/UX дизайн: ою мен симметриядан бастап дизайн жүйесіне дейін. Ерекшелігі: палитра, шрифт шкаласы және тор сабақтан сабаққа
сақталып, соңғы сабақта CSS айнымалылары мен JSON токендеріне айналады. Мазмұн - design_content.py; беттерді ортақ қозғалтқыш
жасайды (skillacad.py); құралдар - assets/js/design.js. Прогресс пен құралдардың деректері тек осы құрылғыда: localStorage «ao17:design».
"""
import html
import sys

import design_content as CC
import skillacad as SA

E = lambda s: html.escape(str(s), quote=True)  # noqa: E731
ID, KK, EN = "design", "Дизайн академиясы", "Design Academy"
A1, A2 = "#f9a8d4", "#be185d"
ICON = ('<path d="M24 6l5 9.5L39 18l-7.5 7 1.8 10.5L24 30.5l-9.3 5 1.8-10.5L9 18l10-2.5z"/>'
        '<circle cx="24" cy="21.5" r="3.2"/><path d="M8 42h32"/>')
CARD = "Ою мен симметрия, түс пен контраст, шрифт шкаласы, тор, wireframe, пайдаланушы жолы, қолжетімділік, юзабилити-тест және өз дизайн жүйең."
LEDE = ("Интерфейсті әдемі ғана емес, түсінікті әрі бәріне қолжетімді етуді үйрететін академия. Ою мен симметриядан бастап, түс, типографика, тор және "
        "пайдаланушымен тест арқылы өз дизайн жүйеңе дейін барасың. Палитраң, шрифт шкалаң мен торың сабақтан сабаққа сақталып, соңында кодқа дайын токендерге айналады.")
OUTCOME = ("Портфолиоға дайын дизайн пакеті: контрасттан өткен палитра, шрифт шкаласы, эвристикалық бағалау, юзабилити-тесттің SUS нәтижесі "
           "және CSS айнымалылары мен JSON түріндегі дизайн жүйесі.")
KEY = "ao17:design"
SCRIPTS = ("assets/js/design.js",)
TOOLS = ("ornament", "contrast", "palette", "type", "grid", "wire", "jobs", "flow", "a11y", "heur", "sus", "tokens")
PACK = [
    ("contrast", "Мәтін мен фон AA-дан өтеді", "d02"),
    ("palette", "Бес рөлді палитра, жұптары AA", "d03"),
    ("type", "Шрифт шкаласы, жол 45-75 таңба", "d04"),
    ("heur", "Эвристикалық бағалауда кемінде 5 мәселе", "d10"),
    ("sus", "Юзабилити-тест: кемінде 3 адамның SUS-ы", "d11"),
    ("tokens", "Дизайн жүйесі токенге айналды", "d12"),
]
PACK_TITLE = "Портфолиоға дайын дизайн пакеті"
PACK_DONE = "портфолиоға қосуға болады"
PACK_LEAD = "Академияның қорытынды жобасы: дизайн жүйең және оның дәлелдері. Тармақ құралда жұмыс жасалғанда өзі белгіленеді."
PLANNED = ["Дизайнермен портфолио шолуы", "Мектеп пен ұйымдарға нақты тапсырыс", "Figma файлдарының үлгілері", "Командалық дизайн-спринт"]
ROUTE_NOTE = ("Төрт кезең: негіз, құрылым, пайдаланушы, сынау және жүйе. Барлық сабақта бір жоба жүреді - Дана мектеп кітапханасына «Кітап сөресі» қосымшасын жобалайды. "
              "Палитра, шрифт шкаласы және тор сақталады да, 12-сабақта бір дизайн жүйесіне жиналады.")


def tool_data(tool):
    if tool == "ornament":
        return {"shapes": CC.ORN_SHAPES}
    if tool == "wire":
        return {"blocks": CC.WIRE}
    if tool == "jobs":
        return {"sol": CC.SOLUTION_WORDS}
    if tool == "a11y":
        return {"items": CC.A11Y}
    if tool == "heur":
        return {"h": CC.HEURISTICS}
    if tool == "sus":
        return {"q": CC.SUS}
    return None


def extra_html(pre):
    return f"""      <section class="acx-more" aria-labelledby="h-next"><h2 id="h-next">Дизайнды неге қолданасың</h2>
        <p class="acx-gi">Дизайн жүйеңді <a href="{pre}academy/software/index.html">бағдарламалық инженерия</a> не <a href="{pre}academy/gamedev/index.html">ойын әзірлеу</a> академиясындағы жобаңа қос.
        Өнімнің бизнесін <a href="{pre}academy/business/index.html">Бизнес мектебінде</a>, портфолио мен кейсті <a href="{pre}academy/career/index.html">Мансап академиясында</a> дайында.
        Ою пішіндерін бағдарламамен салу - <a href="{pre}academy/oyu.html">Ою студиясында</a>.</p></section>"""


SPEC = sys.modules[__name__]


def stats():
    return SA.stats(SPEC)


def validate():
    errs = SA.validate(SPEC)
    if len(CC.HEURISTICS) != 10 or len({h[0] for h in CC.HEURISTICS}) != 10:
        errs.append("design: эвристика он бірегей болуы керек")
    if len(CC.SUS) != 10:
        errs.append("design: SUS сауалнамасында он сұрақ болуы керек")
    if len(CC.A11Y) != 10 or len({a[0] for a in CC.A11Y}) != 10:
        errs.append("design: қолжетімділік аудитінде он бірегей тармақ болуы керек")
    if any(k not in {"nav", "cta", "content"} for *_, k in CC.WIRE):
        errs.append("design: wireframe блогының түрі белгісіз")
    return errs
