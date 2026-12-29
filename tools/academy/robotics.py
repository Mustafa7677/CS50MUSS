# © 2026 AO17 командасы. All Rights Reserved.
"""AO17 Robotics & Autonomous Systems академиясы: academy/robotics/index.html және 8 сабақ: 1-модуль academy/robotics/r01..r04.html,
2-модуль r05..r06.html (robotics_m2.py: одометрия және Калман сүзгісі),
3-модуль r07..r08.html (robotics_m3.py: конволюция мен Собель жиектері, объектіні табу: IoU, NMS, дәлдік пен толықтық).

Болашақ академиялары тобы (academies.future_academies). Робот әлемді сезеді (сенсор сүзгісі), қозғалысын басқарады (PID), манипулятормен
затқа жетеді (кері кинематика) және қоймада жол табады (BFS, A*, ашкөз іздеу). Барлық симулятор браузерде есептейді.
Мазмұн - robotics_content.py; құралдар - assets/js/robotics.js. Прогресс тек осы құрылғыда: localStorage «ao17:robotics».
"""
import math
import sys

import robotics_content as CC
import skillacad as SA
import robotics_m2 as M2
import robotics_m3 as M3

ID, KK, EN = "robotics", "Robotics және автономды жүйелер академиясы", "Robotics & Autonomous Systems Academy"
A1, A2 = "#fdba74", "#c2410c"
ICON = ('<rect x="12" y="30" width="24" height="10" rx="2"/><circle cx="17" cy="42" r="3"/><circle cx="31" cy="42" r="3"/>'
        '<path d="M24 30V20l8-8M32 12l5 1M32 12l1 5"/><circle cx="24" cy="20" r="2"/>')
CARD = "Сенсор сүзгісі, PID реттегіш, манипулятордың кинематикасы және қоймадағы жол табу: бәрі браузердегі симулятормен."
LEDE = ("Робот жасайтын және оны автономды ететін инженерді дайындайтын академия. Сценарий: «Шаңырақ Логистика» қоймасының тасымал роботы. "
        "Әр сабақта роботтың бір жүйесін симуляторда өзің баптайсың: шулы сенсорды сүзесің, моторды PID реттегішпен басқарасың, "
        "қолды керекті нүктеге жеткізесің және картада жол табасың. Модельдер шартты, бірақ сандары нақты есептеледі.")
OUTCOME = ("1-модульдің соңында: сенсор қатесіне сай сүзгі таңдайсың, PID коэффициенттерін сапа өлшемдері бойынша баптайсың, екі буынды қолдың "
           "кері кинематикасын шешесің және жол табу алгоритмдерін салыстырып, олардың шегін дәлелдейсің."
           " 2-модульдің соңында: дифференциалды жетектің позасын есептейсің, одометрия дрейфін дәлелдейсің және Калман сүзгісін баптайсың."
           " 3-модульдің соңында: конволюция мен Собель ядросын қолданып, суреттен жиек табасың және детектордың рамкаларын IoU, NMS, дәлдік пен толықтықпен бағалайсың.")
KEY = "ao17:robotics"
SCRIPTS = ("assets/js/fsim.js", "assets/js/robotics.js",)
EXTRA_STYLES = ("assets/css/pro.css", "assets/css/future.css")
HOME_ANCHOR = "future-academies"
TOOLS = ("sensor", "pid", "arm", "plan") + M2.TOOLS + M3.TOOLS
PACK = [
    ("sensor", "Сенсор: RMSE ≤ 5 см және ең үлкен қате ≤ 10 см", "r01"),
    ("pid", "PID: асып кету ≤ 10%, орнығу ≤ 4 с, соңғы қате ≤ 2 см", "r02"),
    ("arm", "Манипулятор: 3 қорапқа жетті, 2 мүмкін емес тапсырма табылды", "r03"),
    ("plan", "Жол табу: ең қысқа жол табылды, ашкөз іздеудің қарсы мысалы жасалды", "r04"),
    ("odo", "Одометрия: алты тапсырма дұрыс, дрейф санмен түсіндірілді", "r05"),
    ("kalman", "Калман сүзгісі: RMSE ≤ 1,0 м және алты тапсырма дұрыс", "r06"),
    ("conv", "Компьютерлік көру: конволюцияның алты тапсырмасы дұрыс", "r07"),
    ("detect", "Объектіні табу: IoU, NMS, дәлдік пен толықтық дұрыс есептелді", "r08"),
]
PACK_TITLE = "Робот инженерінің бірінші портфолиосы"
PACK_DONE = "робот командасына қосылуға дайын"
PACK_LEAD = "1, 2 және 3-модульдің қорытындысы. Тармақ симуляторда тапсырма орындалғанда өзі белгіленеді."
PLANNED = ["2-модульдің жалғасы: 2D локализация, кеңейтілген Калман сүзгісі (EKF) және карта құру (SLAM)", "3-модульдің жалғасы: стереокамера, тереңдік және объектіні бақылау (tracking)",
           "4-модуль: ROS 2, нақты робот платформасы және қауіпсіздік стандарттары", "Дрондар: ұшу динамикасы мен басқару"]
ROUTE_NOTE = ("1-модуль: 3 симулятор сабағы және 1 автономия жобасы. Әр сабақ 150-180 минут: миссия, терең теория, браузердегі симулятор, "
              "қадамдық практика, дербес тапсырма, debugging және бағалау. Қойма, робот және өлшемдер ойдан алынған, оқуға арналған."
              " 2-модуль: 1 симулятор сабағы (одометрия) және 1 жоба (Калман сүзгісі)."
              " 3-модуль: 1 симулятор сабағы (конволюция) және 1 жоба (объектіні табу).")


def tool_data(tool):
    if tool in M2.TOOLS:
        return M2.tool_data(tool)
    if tool in M3.TOOLS:
        return M3.tool_data(tool)
    if tool == "sensor":
        return {"true": CC.SENS_TRUE, "meas": CC.SENS_MEAS, "filters": [{"k": k, "t": t, "p": p} for k, t, p in CC.SENS_FILTERS],
                "warm": CC.SENS_WARM, "goal": CC.SENS_GOAL}
    if tool == "pid":
        return {"p": CC.PID, "kp": CC.PID_KP, "ki": CC.PID_KI, "kd": CC.PID_KD, "goal": CC.PID_GOAL}
    if tool == "arm":
        return {"l": CC.ARM_L, "tol": CC.ARM_TOL, "targets": [{"x": x, "y": y, "r": r} for x, y, r in CC.ARM_TARGETS]}
    if tool == "plan":
        return {"grid": CC.PLAN_GRID}
    return None


def extra_html(pre):
    return f"""      <section class="wc-city" id="safety" aria-labelledby="h-safety">
        <h2 id="h-safety">Робот және адам қауіпсіздігі</h2>
        <p class="acx-gi">Робот адамның қасында жұмыс істейді, сондықтан әр шешімнің бағасы бар: сүзгінің кешігуі тежеу қашықтығын ұзартады, PID-тің
        асып кетуі қолды сөреге соқтыруы мүмкін, жол табудағы қате батарея мен уақытты жейді. Нақты өнеркәсіптік роботта апаттық тоқтату
        батырмасы мен қорғаныс шаралары болады, ал адаммен қатар жұмыс істейтін роботтың жылдамдығы мен күші шектеледі. Симуляторда үйренген әдіс нақты роботқа тек сынақтан кейін көшеді.</p>
        <p class="acx-gi">Негізді толықтыратын AO17 бөлімдері: <a href="{pre}academy/engineering/index.html">Инженерия академиясы</a>,
        <a href="{pre}academy/agi/index.html">AI Research және AGI академиясы</a>, <a href="{pre}academy/world/index.html">AO17 World Simulator</a>.</p>
      </section>"""


SPEC = sys.modules[__name__]


def stats():
    return SA.stats(SPEC)


def validate():
    errs = SA.validate(SPEC)
    errs += M2.validate()
    errs += M3.validate()
    ok = [(k, p) for k, _, ps in CC.SENS_FILTERS for p in ps
          if (lambda s: s[0] <= CC.SENS_GOAL[0] and s[1] <= CC.SENS_GOAL[1])(CC.sens_score(k, p))]
    if not ok or any(k in ("avg", "none") for k, _ in ok):
        errs.append(f"robotics: сенсор мақсатына медиана жетуі, жылжымалы орташа жетпеуі керек: {ok}")
    sols = [(a, b, c) for a in CC.PID_KP for b in CC.PID_KI for c in CC.PID_KD if CC.pid_ok(a, b, c)]
    if not sols or any(b == 0 for _, b, _ in sols):
        errs.append(f"robotics: PID мақсатына I бөлігімен ғана жетуге болуы керек: {sols}")
    for x, y, r in CC.ARM_TARGETS:
        s = CC.arm_ik(x, y)
        if bool(s) != bool(r):
            errs.append(f"robotics: қорап ({x}; {y}) жету белгісі қате")
        elif s:
            fx, fy = CC.arm_fk(round(s[0]), round(s[1]))
            if math.hypot(fx - x, fy - y) > CC.ARM_TOL:
                errs.append(f"robotics: қорап ({x}; {y}) бүтін градуспен жетпейді")
    nb, lb = CC.plan_search("bfs")
    na, la = CC.plan_search("astar")
    if not (lb == la and na < nb):
        errs.append("robotics: A* BFS-пен бірдей ұзындықты аз түйінмен табуы керек")
    if not any(CC.plan_search("greedy", CC.PLAN_WALLS | {(x, 7)})[1] > CC.plan_search("bfs", CC.PLAN_WALLS | {(x, 7)})[1] for x in range(5, 12)):
        errs.append("robotics: ашкөз іздеудің қарсы мысалын бір қораппен жасауға болуы керек")
    return errs
