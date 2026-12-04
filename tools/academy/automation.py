# © 2026 AO17 командасы. All Rights Reserved.
"""AO17 AI & Business Automation академиясы: academy/automation/index.html және 1-модульдің 10 сабағы academy/automation/a01..a10.html.

Жаңа кәсіби IT академиясы (programs.py, «automation» бағдарламасы, 1-кезең). Ашық модуль - «Business Process Analysis»:
процесті сипаттау, картаға түсіру, өлшеу, не автоматтандырылатынын шешу, ROI, үш зертхана, дербес тапсырма және модуль жобасы.
Сабақ беті 7 кезеңнен тұрады (skillacad.py, «mission» өрісі бар сабақ). Мазмұн - automation_content.py; құралдар - assets/js/automation.js.
Прогресс пен құралдардың деректері тек осы құрылғыда: localStorage «ao17:automation».
"""
import html
import sys

import automation_content as CC
import programs as PR
import skillacad as SA

E = lambda s: html.escape(str(s), quote=True)  # noqa: E731
ID, KK, EN = "automation", "AI және бизнес автоматтандыру академиясы", "AI & Business Automation Academy"
A1, A2 = "#fcd34d", "#a16207"
ICON = ('<rect x="5" y="8" width="12" height="10" rx="2"/><rect x="31" y="8" width="12" height="10" rx="2"/><rect x="18" y="30" width="12" height="10" rx="2"/>'
        '<path d="M17 13h14M11 18v6h13v6M37 18v6H24"/><circle cx="24" cy="24" r="1.6"/>')
CARD = "Процесті картаға түсіру, тар жерді табу, не автоматтандырылатынын шешу, ROI, жұмыс процесі мен адамның растауы. Жаңа кәсіби академия: 1-модуль ашық."
LEDE = ("Компанияның қайталанатын жұмысын автоматтандыратын инженерді дайындайтын академия. Кодтан бұрын процесті түсінуден бастаймыз: "
        "оны картаға түсіріп, өлшеп, тар жерін тауып, не автоматтандырылатынын және не адамда қалатынын негіздейміз. "
        "Барлық сабақта бір виртуалды компания - «Сапар Логистика» жеткізу компаниясының қолдау бөлімі.")
OUTCOME = ("1-модульдің соңында: басшылыққа қорғауға дайын автоматтандыру ұсынысы - SIPOC, as-is картасы, тар жер, to-be процесі, "
           "сыналған жұмыс процесі, ROI және талаптар құжаты.")
KEY = "ao17:automation"
SCRIPTS = ("assets/js/automation.js",)
EXTRA_STYLES = ("assets/css/pro.css",)
HOME_ANCHOR = "pro-academies"   # басты беттегі «Кәсіби IT академиялары» блогы
TOOLS = ("sipoc", "swimlane", "bottleneck", "matrix", "roi", "workflow", "reqs", "proposal")
PACK = [
    ("sipoc", "SIPOC: триггер және бес баған толық", "a01"),
    ("asis", "As-is картасы: кемінде 6 қадам, шешім мен күту бар", "a06"),
    ("tobe", "To-be процесінің қабілеті as-is-тан жоғары", "a07"),
    ("matrix", "Кемінде 3 тапсырма бес белгімен бағаланған", "a04"),
    ("roi", "ROI есептелген: өтелу мерзімі бар", "a05"),
    ("flow", "Жұмыс процесі 12 өтінімде қатесіз іске қосылған", "a08"),
    ("reqs", "Кемінде 3 әңгіме: критерийлері мен қате жағдайы бар", "a09"),
]
PACK_TITLE = "Автоматтандыру ұсынысы (модуль жобасы)"
PACK_DONE = "ұсынысты қорғауға болады"
PACK_LEAD = "1-модульдің қорытындысы. Тармақ құралда жұмыс жасалғанда өзі белгіленеді, ұсыныс жинағы (10-сабақ) оларды бір бетке жинайды."
PLANNED = ["2-8 модульдер: API мен webhook, Python автоматтандыру, n8n, құжаттан дерек алу, AI агенттері, сенімділік, қорытынды жоба",
           "Virtual Company: компания бөлімдерінің толық моделі", "CRM симуляторы", "Құжаттан дерек алу (Document Intelligence) зертханасы"]
ROUTE_NOTE = ("1-модуль: 5 негізгі сабақ, 3 зертхана, 1 күрделі дербес тапсырма және 1 модуль жобасы. Әр сабақ шамамен 180 минут: миссия, терең теория, "
              "визуал зертхана, қадамдық практика, дербес тапсырма, debugging және бағалау.")


def tool_data(tool):
    if tool == "workflow":
        return {"requests": CC.REQUESTS, "cats": CC.CATEGORIES}
    if tool == "reqs":
        return {"roles": CC.REQS_ROLES}
    if tool == "swimlane":
        return {"roles": ["Клиент", "Қолдау маманы", "Менеджер", "Бухгалтерия", "Жүйе"]}
    return None


def extra_html(pre):
    return PR.program_section(PR.BY_ID["automation"], pre, here=f"academy/{ID}/")


SPEC = sys.modules[__name__]


def stats():
    return SA.stats(SPEC)


def validate():
    errs = SA.validate(SPEC)
    kinds = [L["kind"] for L in CC.LESSONS]
    if kinds != ["core"] * 5 + ["lab"] * 3 + ["challenge", "project"]:
        errs.append("automation: 1-модуль 5 негізгі, 3 зертхана, 1 тапсырма және 1 жоба болуы керек")
    cats = {c for c, *_ in CC.CATEGORIES} | {"other"}
    if len({r[0] for r in CC.REQUESTS}) != 12 or any(r[4] not in cats for r in CC.REQUESTS):
        errs.append("automation: Workflow Factory-де 12 бірегей өтінім, санаты белгілі болуы керек")
    return errs
