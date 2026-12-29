# © 2026 AO17 командасы. All Rights Reserved.
"""AO17 QA & Test Automation академиясы: academy/qa/index.html және 1-модульдің 10 сабағы academy/qa/q01..q10.html.

Жаңа кәсіби IT академиясы (programs.py, «qa» бағдарламасы, 3-кезең). Ашық модуль - «Software Quality Engineering»:
сапа сипаттамалары, ақаудың көзі мен талапты тексеру, эквиваленттік кластар мен шекаралық мәндер, шешім кестесі, тест пирамидасы,
Bug Arena (ақауы бар оқу стенді), тәуекелге негізделген релиз, тест жағдайлары мен талаптардың қадағалану матрицасы, мутациялық тапсырма және тест стратегиясы.
Сабақ беті 7 кезеңнен тұрады (skillacad.py, «mission» өрісі бар сабақ). Мазмұн - qa_content.py; құралдар - assets/js/qa.js.
Прогресс пен құралдардың деректері тек осы құрылғыда: localStorage «ao17:qa».
"""
import re
import sys

import programs as PR
import qa_content as CC
import skillacad as SA

ID, KK, EN = "qa", "QA және тестілеуді автоматтандыру академиясы", "QA & Test Automation Academy"
A1, A2 = "#facc15", "#3f3f46"
ICON = ('<path d="M24 6a8 8 0 0 1 8 8v2H16v-2a8 8 0 0 1 8-8z"/><rect x="14" y="16" width="20" height="22" rx="10"/>'
        '<path d="M24 20v16M14 24H7M14 32H8M34 24h7M34 32h6M18 8l-3-3M30 8l3-3"/>')
CARD = "Сапа сипаттамалары, шекаралық мәндер, шешім кестесі, тест пирамидасы, Bug Arena және тәуекелге негізделген релиз. Жаңа кәсіби академия: 1-модуль ашық."
LEDE = ("Өнімнің сапасына жауап беретін, тестті жобалайтын және кейін бағдарламалайтын инженерді дайындайтын академия. Автотесттен бұрын "
        "негізден бастаймыз: сапа деген не, ақау қайдан шығады, аз тестпен көп ақауды қалай ұстаймыз, тәуекелге қарай не тексереміз. "
        "Барлық сабақта бір өнім - «Шебер» кооперативінің «Себет» интернет-дүкені.")
OUTCOME = ("1-модульдің соңында: «Себет» 1.5-тің тест стратегиясы - тәуекел кестесі, тест жобалау техникалары, пирамида деңгейлері, "
           "талаптардың қадағалану матрицасы (RTM), Bug Arena-дағы баг-репорттар және өлшенетін шығу критерийлері.")
KEY = "ao17:qa"
SCRIPTS = ("assets/js/qa.js",)
EXTRA_STYLES = ("assets/css/pro.css",)
HOME_ANCHOR = "pro-academies"   # басты беттегі «Кәсіби IT академиялары» блогы
TOOLS = ("quality", "reqs", "bva", "dtable", "pyramid", "arena", "release", "cases", "promo", "plan")
PACK = [
    ("reqs", "Талап сүзгісі: 10 екі мағыналы бөліктің кемінде 8-і табылды, артық белгі 2-ден аспайды", "q02"),
    ("bva", "Шекара аңшысы: 6 мутант 8-ден аспайтын тестпен ұсталды, қате тест жоқ", "q03"),
    ("dtable", "Шешім кестесі: жеткізу ережесінің 8 бағаны дұрыс", "q04"),
    ("pyramid", "Тест пирамидасы: бәрі тексерілген, уақыты 90 с-тан, жалған қызылы 15%-дан аспайды", "q05"),
    ("arena", "Bug Arena: кемінде 6 толық баг-репорт қабылданды", "q06"),
    ("release", "Релиз бөлмесі: 120 минутта критикалық және жоғары ақаудың бәрі ұсталды", "q07"),
    ("cases", "Test Case Studio: 6 талаптың әрқайсысында позитив және негатив тест", "q08"),
    ("promo", "Промокод валидаторы: 8 мутант 12-ден аспайтын тестпен ұсталды", "q09"),
]
PACK_TITLE = "«Себет» 1.5-тің тест стратегиясы (модуль жобасы)"
PACK_DONE = "стратегияны қорғауға болады"
PACK_LEAD = "1-модульдің қорытындысы. Тармақ құралда жұмыс жасалғанда өзі белгіленеді, стратегия жинағы (10-сабақ) оларды бір құжатқа жинайды."
PLANNED = ["2-8 модульдер: тест стратегиясы, тест үшін Python мен TypeScript, API тестілеу, Playwright, өнімділік, CI/CD, кәсіпорын деңгейіндегі сапа",
           "Test Automation Studio: автотесттің браузерде орындалуын бақылау", "API Testing Lab", "Quality Dashboard: тұрақсыз тест пен ақау статистикасы"]
ROUTE_NOTE = ("1-модуль: 5 негізгі сабақ, 3 зертхана, 1 күрделі дербес тапсырма және 1 модуль жобасы. Әр сабақ шамамен 180 минут: миссия, терең теория, "
              "визуал зертхана, қадамдық практика, дербес тапсырма, қате іздеу (debugging) және бағалау. Bug Arena - тек браузерде жұмыс істейтін оқу стенді, "
              "ал құралдардағы сандар (уақыт, тұрақсыздық, жасырын ақаулар) - оқуға арналған шартты модель.")


def tool_data(tool):
    if tool == "quality":
        return {"opts": CC.QUALITY_OPTS, "items": [{"t": t, "a": a, "why": w} for t, a, w in CC.QUALITY]}
    if tool == "reqs":
        return {"reqs": CC.REQS}
    if tool == "bva":
        return {"kind": "qty", "mutants": CC.QTY_MUTANTS, "max": 8}
    if tool == "dtable":
        return {"rule": CC.DT_RULE, "conds": CC.DT_CONDS, "opts": CC.DT_OPTS, "cols": CC.DT_COLS}
    if tool == "pyramid":
        return {"levels": CC.PYR_LEVELS, "budget": CC.PYR_BUDGET, "checks": CC.PYR_CHECKS}
    if tool == "arena":
        return {"products": CC.ARENA_PRODUCTS, "reqs": CC.ARENA_REQS, "areas": CC.ARENA_AREAS, "sev": CC.SEVERITY}
    if tool == "release":
        return {"budget": CC.REL_BUDGET, "areas": CC.REL_AREAS, "tests": CC.REL_TESTS, "defects": CC.REL_DEFECTS, "sev": CC.SEVERITY}
    if tool == "cases":
        return {"reqs": CC.CASE_REQS, "tech": CC.CASE_TECH, "vague": CC.VAGUE}
    if tool == "promo":
        return {"kind": "promo", "mutants": CC.PROMO_MUTANTS, "max": 12}
    if tool == "plan":
        return {"areas": [a[:2] for a in CC.REL_AREAS], "checks": [c[:2] for c in CC.PYR_CHECKS], "levels": CC.PYR_LEVELS, "sev": CC.SEVERITY}
    return None


def extra_html(pre):
    return PR.program_section(PR.BY_ID["qa"], pre, here=f"academy/{ID}/")


SPEC = sys.modules[__name__]


def stats():
    return SA.stats(SPEC)


def _raw_text_ok(b):
    """Шикі HTML өрістерінде тегтен тыс < не > қалмауы керек (> орнына &gt;)."""
    rest = re.sub(r"</?(p|ul|ol|li|b|pre|code|small|a)( [^<>]*)?>", "", b)
    return "<" not in rest and ">" not in rest


def _pyramid_ok():
    """Әр тексерісті ең төменгі деңгейіне қойғанда шарттар орындалуы, ал кез келген бір тексерісті жоғарылатқанда бұзылуы керек."""
    lv = CC.PYR_LEVELS

    def m(levels):
        t = sum(lv[x][1] for x in levels)
        p = 1.0
        for x in levels:
            p *= 1 - lv[x][2]
        cnt = [levels.count(i) for i in range(3)]
        return t <= CC.PYR_BUDGET[0] and 1 - p <= CC.PYR_BUDGET[1] and cnt[0] >= cnt[1] >= cnt[2]
    base = [c[2] for c in CC.PYR_CHECKS]
    return m(base) and not any(m(base[:i] + [base[i] + 1] + base[i + 1:]) for i in range(len(base)) if base[i] < 2)


def validate():
    errs = SA.validate(SPEC)
    ls = CC.LESSONS
    if [L["kind"] for L in ls] != ["core"] * 5 + ["lab"] * 3 + ["challenge", "project"]:
        errs.append("qa: 1-модуль 5 негізгі, 3 зертхана, 1 тапсырма және 1 жоба болуы керек")
    for L in ls:
        raw = [b for _, b in L["body"]] + [L["example"][1], L["mission"], L["challenge"][0], L["debug"][2]] + list(L["practice"])
        if not all(_raw_text_ok(b) for b in raw):
            errs.append(f"qa {L['id']}: шикі HTML-де экрандалмаған < не > бар")
    if len(CC.QUALITY) != 12 or any(not 0 <= a < len(CC.QUALITY_OPTS) for _, a, _ in CC.QUALITY):
        errs.append("qa: «Сапа картасында» 12 шағым, жауабы 8 сипаттаманың бірі болуы керек")
    if sum(1 for r in CC.REQS for _, w in r["segs"] if w) != 10:
        errs.append("qa: «Талап сүзгісінде» дәл 10 екі мағыналы бөлік болуы керек (JS пен сабақ мәтінімен сәйкестендір)")
    if [c[3] for c in CC.DT_COLS] != [0, 0, 2, 0, 3, 0, 3, 1]:
        errs.append("qa: шешім кестесінің жауабы өзгерді (сабақтағы debugging мәтінімен сәйкестендір)")
    if not _pyramid_ok():
        errs.append("qa: тест пирамидасының моделі бірмәнді шешім бермейді")
    areas = {a[0] for a in CC.REL_AREAS} | {"all"}
    tests = {t[0]: t for t in CC.REL_TESTS}
    if sum(t[3] for t in CC.REL_TESTS) != 195 or any(t[1] not in areas for t in CC.REL_TESTS) or any(d[4] not in tests for d in CC.REL_DEFECTS):
        errs.append("qa: релиз бөлмесінің тесттері 195 минут, аймағы мен ақаудың тесті белгілі болуы керек")
    crit = sum(tests[d[4]][3] for d in CC.REL_DEFECTS if d[3] <= 1)
    if crit > CC.REL_BUDGET:
        errs.append("qa: критикалық және жоғары ақаулардың тесттері бюджетке сыюы керек")
    if len(CC.QTY_MUTANTS) != 6 or len(CC.PROMO_MUTANTS) != 8 or len(CC.ARENA_AREAS) != 8 or len(CC.CASE_REQS) != 6:
        errs.append("qa: мутант 6 және 8, Bug Arena-да 8 аймақ, Test Case Studio-да 6 талап болуы керек")
    return errs
