# © 2026 AO17 командасы. All Rights Reserved.
"""AO17 Future Systems академиясы: academy/future/index.html және 8 сабақ: 1-модуль academy/future/f01..f04.html,
2-модуль f05..f06.html (future_m2.py: SIR эпидемия моделі және жол желісі),
3-модуль f07..f08.html (future_m3.py: энергия желісі мен батарея және электр көлігін зарядтау).

Болашақ академиялары тобы (academies.future_academies). Ақылды қала (бағдаршам және кезек), энергия (күн станциясы мен батарея),
ғарыш (орбита) және экология (Айдын көлінің қор-ағын моделі). Модуль python-future пакетімен шатаспасын деп futuresys деп аталды.
Мазмұн - future_content.py; құралдар - assets/js/future.js. Прогресс тек осы құрылғыда: localStorage «ao17:future».
"""
import sys

import future_content as CC
import skillacad as SA
import future_m2 as M2
import future_m3 as M3

ID, KK, EN = "future", "Future Systems академиясы: қала, энергия, ғарыш, экология", "Future Systems Academy"
A1, A2 = "#86efac", "#15803d"
ICON = ('<path d="M8 40h32M12 40V26h6v14M21 40V18h6v22M30 40V28h6v12"/><circle cx="36" cy="11" r="4"/><path d="M36 3v2M36 17v2M28 11h2M42 11h2"/>')
CARD = "Бағдаршам мен кезек, күн станциясы мен батарея, орбита мен спутник, көлдің 20 жылдық моделі: болашақ қаланың жүйелері."
LEDE = ("Болашақтың қаласын, энергиясын, ғарышын және табиғатын жүйе ретінде көретін инженер мен жоспарлаушыны дайындайтын академия. "
        "Сценарий: ойдан алынған «Жаңа Шаңырақ» қаласының болашақ жүйелері кеңсесі. Әр сабақта бір жүйенің моделін іске қосып, шектеулермен "
        "шешім таңдайсың: бағдаршамның циклі, мектептің күн станциясы, байланыс спутнигінің орбитасы және көлді сақтайтын саясат.")
OUTCOME = ("1-модульдің соңында: кезек пен сыйымдылықты есептейсің, энергия жобасын бюджетпен таңдайсың, орбитаның периоды мен жылдамдығын "
           "шығарасың және қор-ағын моделімен саясатты негіздеп, оның тәуекелін жазасың."
           " 2-модульдің соңында: SIR моделімен шараларды салыстырасың және жол желісінің ең осал көшесін Дейкстра алгоритмімен табасың."
           " 3-модульдің соңында: ауданның энергия балансын күн, жел және батареямен сағат бойынша есептейсің және электр көліктерінің зарядтауын трансформатордың шыңы мен құн бойынша жоспарлайсың.")
KEY = "ao17:future"
SCRIPTS = ("assets/js/fsim.js", "assets/js/future.js",)
EXTRA_STYLES = ("assets/css/pro.css", "assets/css/future.css")
HOME_ANCHOR = "future-academies"
TOOLS = ("traffic", "solar", "orbit", "lake") + M2.TOOLS + M3.TOOLS
PACK = [
    ("traffic", "Бағдаршам: орташа күту ≤ 20 с, кезек ≤ 10 көлік, әр жасыл ≥ 15 с", "f01"),
    ("solar", "Күн станциясы: желіден алу ≤ 15%, бюджет ≤ 39 млн ₸", "f02"),
    ("orbit", "Орбита: төрт есеп 1% дәлдікпен шешілді", "f03"),
    ("lake", "Айдын көлі: көлем ≥ 90%, бюджет ≤ 12 млрд ₸, жазба толық", "f04"),
    ("sir", "SIR моделі: шың, R0 және ең аз вакцинация үлесі табылды", "f05"),
    ("route", "Жол желісі: ең қысқа жол мен ең осал көше табылды", "f06"),
    ("grid", "Энергия желісі: күн, жел және батареяның алты есебі дұрыс", "f07"),
    ("ev", "Электр көлігі: зарядтаудың шыңы мен құнының алты есебі дұрыс", "f08"),
]
PACK_TITLE = "Болашақ жүйелері инженерінің бірінші портфолиосы"
PACK_DONE = "қаланың болашақ жүйелері кеңсесіне қосылуға дайын"
PACK_LEAD = "1, 2 және 3-модульдің қорытындысы. Тармақ модельде тапсырма орындалғанда өзі белгіленеді."
PLANNED = ["2-модульдің жалғасы: датчиктер желісі және қаланың цифрлық егізі", "3-модульдің жалғасы: сутегі, жылу желісі және V2G",
           "4-модуль: ғарыштан Жерді бақылау (спутник суреттері) және ауыл шаруашылығы", "Климат: көміртегі есебі және бейімделу жоспары"]
ROUTE_NOTE = ("1-модуль: 3 модель сабағы және 1 жүйе жобасы. Әр сабақ 150-180 минут: миссия, терең теория, браузердегі модель, қадамдық практика, "
              "дербес тапсырма, debugging және бағалау. Қала, мектеп, көл және сандар ойдан алынған, ал физика мен математика нақты."
              " 2-модуль: 1 модель сабағы (SIR) және 1 жүйе жобасы (жол желісі)."
              " 3-модуль: 1 модель сабағы (энергия желісі) және 1 жүйе жобасы (электр көлігін зарядтау).")


def tool_data(tool):
    if tool in M2.TOOLS:
        return M2.tool_data(tool)
    if tool in M3.TOOLS:
        return M3.tool_data(tool)
    if tool == "traffic":
        return {"lam": CC.TR_LAM, "sat": CC.TR_SAT, "lost": CC.TR_LOST, "ped": CC.TR_PED, "cycles": CC.TR_CYCLES, "t": CC.TR_T, "goal": CC.TR_GOAL}
    if tool == "solar":
        return {"load": CC.SOL_LOAD, "sun": CC.SOL_SUN, "week": CC.SOL_WEEK, "pv": CC.SOL_PV, "bat": CC.SOL_BAT, "save": CC.SOL_SAVE,
                "cost": CC.SOL_COST, "eff": CC.SOL_EFF, "goal": CC.SOL_GOAL}
    if tool == "orbit":
        return {"mu": CC.ORB_MU, "r": CC.ORB_R, "tasks": [{"t": t, "u": u, "a": round(a, 6), "tol": tol} for t, u, a, tol in CC.ORB_TASKS]}
    if tool == "lake":
        return {"v0": CC.LK_V0, "in0": CC.LK_IN0, "drop": CC.LK_DROP, "w0": CC.LK_W0, "farm": CC.LK_FARM, "e": CC.LK_E, "years": CC.LK_YEARS,
                "drip": CC.LK_DRIP, "reuse": CC.LK_REUSE, "grow": CC.LK_GROW, "costD": CC.LK_COST_D, "costR": CC.LK_COST_R, "budget": CC.LK_BUDGET,
                "goal": CC.LK_GOAL, "memo": CC.LK_MEMO, "min": CC.LK_MEMO_MIN}
    return None


def extra_html(pre):
    return f"""      <section class="wc-city" id="systems" aria-labelledby="h-systems">
        <h2 id="h-systems">Неге жүйелік ойлау</h2>
        <p class="acx-gi">Болашақтың үлкен мәселелері (кептеліс, энергия, климат, су) бір пәнге сыймайды: бір жерді жақсарту басқа жерде жаңа
        проблема тудыруы мүмкін. Бұл академияның әр сабағында модель бар, ал әр модельдің жорамалы мен шегі ашық айтылады. Модель шешімді
        өзі қабылдамайды: ол адамға таңдаудың салдарын алдын ала көруге көмектеседі.</p>
        <p class="acx-gi">Негізді толықтыратын AO17 бөлімдері: <a href="{pre}academy/engineering/index.html">Инженерия академиясы</a>,
        <a href="{pre}academy/research/index.html">Ғылыми зерттеу академиясы</a>, <a href="{pre}academy/world/index.html">AO17 World Simulator</a>.</p>
      </section>"""


SPEC = sys.modules[__name__]


def stats():
    return SA.stats(SPEC)


def validate():
    errs = SA.validate(SPEC)
    errs += M2.validate()
    errs += M3.validate()
    tr = [(c, g) for c in CC.TR_CYCLES for g in range(1, c) if CC.traffic_ok(c, g)]
    if not tr or any(c == min(CC.TR_CYCLES) for c, _ in tr) or len({c for c, _ in tr}) < 2:
        errs.append(f"future: бағдаршам: ең қысқа цикл өтпеуі, бірнеше цикл өтуі керек: {tr[:5]}")
    sol = [(p, b, s) for p in CC.SOL_PV for b in CC.SOL_BAT for s in (0, 1) if CC.solar_ok(p, b, s)]
    if not sol or any(s == 0 for *_, s in sol):
        errs.append(f"future: күн станциясы: бюджетке тек тиімділік шарасымен сыю керек: {sol}")
    a = [x for *_, x, _ in CC.ORB_TASKS]
    if not (92 < a[0] < 93.2 and 7.4 < a[1] < 7.6 and abs(a[2] - 35786) < 5 and 15 < a[3] < 15.2):
        errs.append(f"future: орбита есептерінің жауабы күтілгеннен басқа: {a}")
    lk = CC.lake_solutions()
    base = CC.lake(0, 0, CC.LK_GROW[0])[-1] / CC.LK_V0
    if len(lk) < 2 or base > 0.5:
        errs.append(f"future: Айдын көлі: базалық сценарийде көл жартысынан көбін жоғалтуы, бірнеше саясат өтуі керек ({base:.2f}, {lk})")
    return errs
