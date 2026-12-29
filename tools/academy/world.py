# © 2026 AO17 командасы. All Rights Reserved.
"""AO17 World Simulator: academy/world/index.html, «Миссия 001 - Build a Global Bank» миссиясының 4 сабағы academy/world/w01..w04.html
және «Миссия 002: IT компания» миссиясының 2 сабағы w05..w06.html (world_m2.py: юнит-экономика, A/B тест),
«Миссия 003: аурухана» миссиясының 2 сабағы w07..w08.html (world_m3.py: скрининг тесті және Байес, қабылдау бөлімінің кезегі).

Болашақ академиялары тобының бірінші академиясы (academies.future_academies). World Simulator - пәндер бөлек оқытылмайтын, бір кәсіби
миссияда бірге қолданылатын виртуалды әлем: қаладағы әр мекеме - бір миссия. Алғашқы ашық миссия - Global Bank: валюта мен пайыз
(математика), кітап пен инварианттар (бағдарламалау), фрод ережелері (деректер мен қауіпсіздік), іске қосу кеңесі (бизнес және ағылшын тілі).
Сабақ беті 7 кезеңнен тұрады (skillacad.py, «mission» өрісі бар сабақ). Мазмұн - world_content.py; құралдар - assets/js/world.js.
Прогресс пен құралдардың деректері тек осы құрылғыда: localStorage «ao17:world».
"""
import html
import itertools
import sys

import skillacad as SA
import world_m2 as M2
import world_m3 as M3
import world_content as CC

E = html.escape

ID, KK, EN = "world", "AO17 World Simulator: кәсіби әлем симуляторы", "AO17 World Simulator"
A1, A2 = "#5eead4", "#0f766e"
ICON = ('<circle cx="24" cy="24" r="17"/><path d="M7 24h34M24 7c-6 5-6 29 0 34M24 7c6 5 6 29 0 34"/>'
        '<path d="M14 36v-6h4v6M30 36v-9h4v9M21 36v-4h6v4"/>')
CARD = "Пәндер бір миссияда: валюта мен пайыз, банк кітабы, фрод ережелері, іске қосу кеңесі және ағылшынша хабарлама. Миссия 001: Build a Global Bank, Миссия 002: IT компания, Миссия 003: аурухана."
LEDE = ("Математика, бағдарламалау, деректер, қауіпсіздік, бизнес және ағылшын тілі бөлек пән болып емес, бір кәсіби миссияда бірге қолданылатын "
        "виртуалды әлем. Қаладағы әр мекеме - бір миссия. Алғашқы миссия: ойдан алынған «Global Bank» цифрлық банкін Қазақстаннан "
        "әлемге шығару. Банктің C++/Java ядросын Build a Bank миссиясында жазасың, мұнда сол банк нарыққа шығады.")
OUTCOME = ("Миссия 001-дің соңында: тиынға дейін дәл валюта үстелі, сегіз сұраныстан өткен кітап және оның инварианттары, мақсатқа жеткен фрод "
           "ережелері, бюджетке сыйған тәуекел жоспары және серіктестерге ағылшынша іске қосу хабарламасы."
           " Миссия 002-де: өнімнің юнит-экономикасын есептейсің және A/B тестпен релиз шешімін шығарасың."
           " Миссия 003-те: скрининг тестінің нәтижесін Байес ережесімен оқисың және қабылдау бөлімінің кезекшілігін кезек теориясымен негіздейсің.")
KEY = "ao17:world"
SCRIPTS = ("assets/js/fsim.js", "assets/js/world.js",)
EXTRA_STYLES = ("assets/css/pro.css", "assets/css/future.css")
HOME_ANCHOR = "future-academies"   # басты беттегі «Болашақ академиялары» блогы
TOOLS = ("fx", "ledger", "fraud", "launch") + M2.TOOLS + M3.TOOLS
PACK = [
    ("fx", "Валюта үстелі: алты өтінімнің бәрі тиынға дейін дұрыс", "w01"),
    ("ledger", "Кітап: сегіз сұраныстың шешімі дұрыс, үш инвариант сақталды", "w02"),
    ("fraud", "Фрод ережелері: толықтық ≥ 80%, дәлдік ≥ 70%", "w03"),
    ("launch", "Іске қосу кеңесі: бюджетке сыйды, тәуекел ≤ 35, хабарлама дайын", "w04"),
    ("unit", "Миссия 002: юнит-экономиканың алты жауабы дұрыс", "w05"),
    ("abtest", "Миссия 002: z, p мәні және үш релиз шешімі дұрыс", "w06"),
    ("bayes", "Миссия 003: скрининг тестінің алты жауабы дұрыс", "w07"),
    ("queue", "Миссия 003: кезек моделі және кезекшілік ұсынысы дұрыс", "w08"),
]
PACK_TITLE = "Миссия 001-003: банк, өнім және аурухана"
PACK_DONE = "үш мекеменің миссиясы орындалды"
PACK_LEAD = "Миссия 001, 002 және 003-тің кезеңдері. Тармақ құралда тапсырма орындалғанда өзі белгіленеді."
PLANNED = ["Миссия 002-нің жалғасы: өнімнің алғашқы нұсқасы (MVP), пайдаланушымен сұхбат және баға моделі",
           "Миссия 003-тің жалғасы: аурухана деректерінің құпиялығы және жасанды деректер генераторы",
           "Миссия 004: деректер орталығы, серверлер мен ақауды түзету", "Әр миссияда түсіндіру режимі: әр қадамның неге солай екенін көрсететін көмекші"]
ROUTE_NOTE = ("Миссия 001: 3 кезең және 1 миссия жобасы. Әр сабақ 150-180 минут: миссия, терең теория, интерактив құрал, қадамдық практика, дербес "
              "тапсырма, debugging және бағалау. Банк, адамдар, бағамдар мен сандар ойдан алынған: бұл - оқуға арналған модель, нақты банктің "
              "деректері не қаржылық кеңес емес."
              " Миссия 002 (2-модуль): 1 кезең және 1 жоба, IT компанияның өнімі мен релиз шешімі."
              " Миссия 003 (3-модуль): 1 кезең және 1 жоба, аурухананың синтетикалық деректері: медициналық кеңес емес.")


def tool_data(tool):
    if tool in M2.TOOLS:
        return M2.tool_data(tool)
    if tool in M3.TOOLS:
        return M3.tool_data(tool)
    if tool == "fx":
        return {"rates": [list(r) for r in CC.FX_RATES], "tasks": [{"q": q, "u": u, "a": a} for (q, u), a in zip(CC.FX_TASKS, CC.FX_ANSWERS)]}
    if tool == "ledger":
        out, _bal, _fee, _cash = CC.ledger_run()
        return {"accounts": CC.LEDGER_ACCOUNTS, "fee": CC.LEDGER_FEE, "limit": CC.LEDGER_LIMIT, "opts": CC.LEDGER_OPTS,
                "reqs": [{"key": k, "kind": t, "src": s, "dst": d, "amt": a} for k, t, s, d, a in CC.LEDGER_REQS], "ans": out}
    if tool == "fraud":
        return {"tx": [list(t) for t in CC.FRAUD_TX], "amounts": CC.FRAUD_AMOUNTS, "vel": CC.FRAUD_VEL, "night": CC.FRAUD_NIGHT, "goal": CC.FRAUD_GOAL}
    if tool == "launch":
        return {"base": CC.LAUNCH_BASE, "budget": CC.LAUNCH_BUDGET, "target": CC.LAUNCH_TARGET,
                "ctrl": [list(c) for c in CC.LAUNCH_CTRL], "en": CC.LAUNCH_EN, "min": CC.LAUNCH_EN_MIN}
    return None


def extra_html(pre):
    """Виртуалды қаланың картасы: ашық миссия, бөлек академия болып ашылған мекемелер және жоспардағы миссиялар."""
    state = {"open": "Миссия ашық", "academy": "Академия ашық", "plan": "Жоспарда"}
    items = []
    for mark, name, task, st, href in CC.CITY:
        inner = f'<span class="fx-pin" aria-hidden="true">{E(mark[:2].upper())}</span><b>{E(name)}</b><span>{E(task)}</span><small>{state[st]}</small>'
        items.append(f'<li class="wc-b wc-{st}">' + (f'<a href="{pre}{href}">{inner}</a>' if href else f"<div>{inner}</div>") + "</li>")
    return f"""      <section class="wc-city" id="city" aria-labelledby="h-city">
        <h2 id="h-city">Виртуалды қала</h2>
        <p class="acx-gi">Әр мекеме - бір кәсіби миссия. Global Bank пен IT компанияның миссиялары осы академияда ашық. Ғылыми орталық, зауыт, кванттық зертхана және
        қала әкімдігі бөлек болашақ академиялары болып ашылды. Қалған мекемелер жоспарда: дайын болғанда осы картада ашылады.</p>
        <ul class="wc-map">{"".join(items)}</ul>
        <p class="acx-gi">Банктің ядросын бағдарламалау тілімен жазғың келсе: <a href="{pre}academy/bank/index.html">Build a Bank, C++ және Java миссиясы</a>.</p>
      </section>"""


SPEC = sys.modules[__name__]


def stats():
    return SA.stats(SPEC)


def _fraud_ok():
    """Мақсатқа жететін ереже жиынтығы бар, ал бір ереженің өзі жетпейді (әйтпесе тапсырма тым оңай)."""
    win = single = 0
    for a_on, g_on, n_on, v_on in itertools.product((0, 1), repeat=4):
        for amt in CC.FRAUD_AMOUNTS:
            for vel in CC.FRAUD_VEL:
                *_, prec, rec = CC.fraud_eval(a_on, amt, g_on, n_on, v_on, vel)
                ok = rec >= CC.FRAUD_GOAL[0] and prec >= CC.FRAUD_GOAL[1]
                win += ok
                single += ok and (a_on + g_on + n_on + v_on) == 1
    return win > 0 and single == 0


def _launch_ok():
    """Шарттарға сай жиынтық бар; ал бюджетсіз «бәрін ал» не міндетті шарасыз жиынтық өтпейді."""
    ids = [c[0] for c in CC.LAUNCH_CTRL]
    good = 0
    for r in range(len(ids) + 1):
        for comb in itertools.combinations(ids, r):
            cost, risk, mand = CC.launch_eval(set(comb))
            good += cost <= CC.LAUNCH_BUDGET and risk <= CC.LAUNCH_TARGET and mand
    cost_all, _, _ = CC.launch_eval(set(ids))
    return good > 0 and cost_all > CC.LAUNCH_BUDGET


def validate():
    errs = SA.validate(SPEC)
    errs += M2.validate()
    errs += M3.validate()
    if CC.FX_ANSWERS != ["117500.00", "61560.00", "210.08", "40200.00", "530.46", "1149342.03"]:
        errs.append("world: валюта үстелінің жауабы өзгерді (сабақ мәтінімен сәйкестендір)")
    out, bal, fee, cash = CC.ledger_run()
    if out != ["ok", "ok", "dup", "funds", "hold", "bad", "ok", "funds"]:
        errs.append(f"world: кітаптың эталон шешімі өзгерді: {out}")
    if sum(bal.values()) + fee != cash or min(bal.values()) < 0 or bal["aig"] != 500:
        errs.append("world: кітаптың инварианттары бұзылды (сабақтағы мысалдағы 5 ₸ қалдықпен сәйкестендір)")
    if not _fraud_ok():
        errs.append("world: фрод зертханасында мақсатқа жететін жиынтық жоқ не бір ереже жетіп қалады")
    if not _launch_ok():
        errs.append("world: іске қосу кеңесінің шарттарына сай жиынтық жоқ не тапсырма тым оңай")
    if len(CC.FRAUD_TX) != 24 or len(CC.LAUNCH_CTRL) != 10:
        errs.append("world: фрод зертханасында 24 операция, іске қосу кеңесінде 10 шара болуы керек")
    return errs
