# © 2026 AO17 командасы. All Rights Reserved.
"""Кәсіби IT және емтихан академияларының фильмдері: AI және бизнес автоматтандыру, мобильді қосымша, QA,
University Exam Lab және Code Exam Academy (ағылшынша).

Әр мысал академияның өз сабағынан: «ақшаны қайтару» процесінің SIPOC-ы (a01), Сапар Логистиканың төрт қадамы (a03),
«Әдет» қосымшасының құрылғылары мен streak спецификациясы (m09), «Себеттегі» тауар саны 1-20 (q03), промокод
валидаторының 8 мутанты (q09), Exam Lab-тың тексерілген нұсқа саны (docs/examlab-verify.json), Code Exam Academy-дің
басты бетіндегі бүтін бөлу және 15-сабақтағы «best so far». Кәсіби академияларда әзірге 1-модуль ашық, маршрут соны көрсетеді.
"""
import importlib
import json
from pathlib import Path

from film_kit import T_, TL, R, C, P, L, G, arrow, wrap, FOCUS, route_art

ROOT = Path(__file__).resolve().parents[1]
RED = ' style="fill:#3a1714;stroke:#f08a7e"'
CODE_BG = ' style="fill:#0f0c09"'
NB = " "


def _spec(mod):
    import skillacad as SA
    S = importlib.import_module(mod)
    return S, SA.stats(S)


def pro_route(mod, goal, mission, h, lead):
    """1-модуль: негізгі сабақтар, зертханалар, дербес тапсырма және ту - модуль жобасы (PACK_TITLE-дің қысқа атауы)."""
    S, st = _spec(mod)
    words = goal.lower().replace("«", "").replace("»", "").split()
    assert all(w in S.PACK_TITLE.lower() for w in words), f"{mod}: «{goal}» модуль жобасының атауынан алынбаған"
    n = {sid: sum(1 for L_ in S.CC.LESSONS if L_["stage"] == sid) for sid, _, _ in S.CC.STAGES}
    stops = [("Негізгі білім", f'{n["core"]} сабақ'), ("Терең зертханалар", f'{n["lab"]} зертхана'), ("Дербес тапсырма", mission)]
    return dict(title="Маршрут", src=f"AO17 {S.KK}: 1-модульдің кезеңдері (академияның өз дерегі)", lay="c", cam="1 1.05 0 0 6 -6",
                kicker="1-модуль", h=h, lead=lead.format(**st), art=route_art(stops, "road", (goal, f"{len(S.PACK)} тармақ")))


def pro_fin(mod, lead):
    S, _ = _spec(mod)
    return dict(lead=lead, src=S.EN, second=("Бірінші сабақ", f"../../academy/{S.ID}/{S.CC.LESSONS[0]['id']}.html"))


# ======================================================================== AI және бизнес автоматтандыру: «Тар жерді тап»
def automation():
    # 0 · SIPOC: «ақшаны қайтару» процесі (a01-дің мысалы); академияның кеңесімен оңнан солға толтырылады
    cols = [("S", "Жеткізуші", ["клиент", "қойма", "курьер"]), ("I", "Кіріс", ["хат", "тапсырыс нөмірі", "фото"]), ("P", "Процесс", None),
            ("O", "Шығыс", ["ақша 3 жұмыс", "күні ішінде", "қайтарылды,", "клиентке хат", "кетті"]), ("C", "Тұтынушы", ["клиент", "бухгалтерия"])]
    steps = ["өтінімді жікте", "тапсырысты тап", "себебін тексер", "шешім қабылда", "қайтар, хабарла"]
    s0 = [T_(500, 26, "Триггер: клиент тауар келмегенін не бүлінгенін хабарлады", "k-ts", "middle", a="in .02 .1")]
    for i, (k, name, items) in enumerate(cols):
        x, t0 = 20 + i * 194, .08 + (4 - i) * .1
        s0.append(R(x, 50, 180, 470, "k-box", 12, a=f"in {t0:.2f} {t0 + .08:.2f}" + (f"; lit {t0 + .06:.2f}" if k == "P" else "")))
        s0.append(T_(x + 90, 128, k, "k-big", "middle", a=f"in {t0:.2f} {t0 + .1:.2f}; move {t0:.2f} {t0 + .12:.2f} 0 20", extra=FOCUS if k == "P" else ""))
        s0.append(T_(x + 90, 162, name, "k-ts", "middle", a=f"in {t0 + .02:.2f} {t0 + .1:.2f}"))
        if items:
            s0.append(TL(x + 90, 222, items, "k-t", 36, "middle", a=f"in {t0 + .04:.2f} {t0 + .12:.2f}", extra=' style="font-size:22px"'))
            continue
        for j, st in enumerate(steps):
            y = 196 + j * 62
            s0.append(G(R(x + 6, y, 168, 44, "k-gbox", 8) + T_(x + 90, y + 28, st, "k-ts", "middle", extra=' style="font-size:18px"'), a=f"in {t0 + .03 + j * .025:.2f} {t0 + .08 + j * .025:.2f}"))
            if j < 4:
                s0.append(L(x + 90, y + 44, x + 90, y + 62, "k-ln", a=f"in {t0 + .05 + j * .025:.2f} {t0 + .09 + j * .025:.2f}"))
    # 1 · Тар жер: Сапар Логистиканың төрт қадамы (a03), өтінім сағатына 37,5 келеді
    st = [("Жіктеу", 40), ("Іздеу", 15), ("Шешім", 30), ("Жауап", 30)]
    s1 = [TL(8, 186, ["келеді:", "37,5/сағ"], "k-ts", 26, a="in .04 .12"), arrow(8, 305, 64, 305, "k-ln", a="draw .04 .12", head=9)]
    for i, (name, cap) in enumerate(st):
        x, t0 = 70 + i * 235, .06 + i * .05
        s1.append(R(x, 240, 190, 130, "k-box", 14, a=f"in {t0:.2f} {t0 + .06:.2f}" + ("; lit .5" if i == 1 else "")))
        s1.append(T_(x + 95, 292, name, "k-tb", "middle", a=f"in {t0:.2f} {t0 + .08:.2f}"))
        s1.append(f'<text class="k-mb" x="{x + 95}" y="342" text-anchor="middle"{FOCUS if i == 1 else ""}>'
                  f'<tspan data-a="count {t0:.2f} {t0 + .22:.2f} 0 {cap}">{cap}</tspan>/сағ</text>')
        if i < 3:
            s1.append(arrow(x + 194, 305, x + 231, 305, "k-ln", a=f"draw {t0 + .04:.2f} {t0 + .1:.2f}", head=9))
    for k in range(10):   # кезек іздеудің алдында өседі
        t0 = .22 + k * .036
        s1.append(C(272 + (k % 2) * 22, 226 - (k // 2) * 26, 9, "k-gold", a=f"in {t0:.2f} {t0 + .03:.2f}; move {t0:.2f} {t0 + .07:.2f} -40 60"))
    s1 += [T_(400, 150, "тар жер", "k-ta", "middle", a="in .5 .58"), arrow(400, 162, 400, 232, "k-ac", a="draw .52 .6", head=9),
           TL(500, 440, ["Өткізу қабілеті - ең баяу қадам: 15/сағ.", "Келетіні 37,5/сағ, сондықтан кезек өседі."], "k-ti", 34, "middle", a="in .6 .72")]
    # 2 · Автоматтандыру түрі (a04): қатенің бағасы жоғары болса, маңызды әрекетті адам растайды
    human = (R(700, 60, 270, 120, "k-box", 14, a="lit .62") + C(750, 105, 18, "k-paper", extra=' style="fill-opacity:.85"')
             + P("M722 160 Q722 132 750 132 Q778 132 778 160", "k-ln", extra=' style="stroke:var(--paper-hi)"')
             + T_(800, 112, "Адам", "k-tb") + T_(800, 146, "растайды", "k-ts") + P("M926 100 l10 12 l20 -24", "k-okl", a="draw .62 .68"))
    s2 = [G(R(30, 230, 190, 90, "k-box", 12) + T_(125, 268, "Өтінім", "k-tb", "middle") + T_(125, 300, "келді", "k-ts", "middle"), a="in .02 .08"),
          P("M220 275 H290", "k-ln", a="draw .08 .14"),
          P("M400 175 L510 275 L400 375 L290 275 Z", "k-gbox", a="in .12 .2"),
          TL(400, 248, ["Қатенің", "бағасы", "жоғары ма?"], "k-ts", 27, "middle", a="in .14 .22"),
          P("M510 275 C570 275 590 120 660 120 H700", "k-ac", a="draw .2 .3", extra=' id="k-yes"'),
          P("M510 275 C570 275 590 430 660 430 H700", "k-ln", a="draw .2 .3", extra=' id="k-no"'),
          T_(588, 172, "иә", "k-ts", a="in .24 .3"), T_(588, 398, "жоқ", "k-ts", a="in .24 .3"),
          G(human, a="in .16 .24", extra=FOCUS),
          G(R(700, 380, 270, 100, "k-box", 14, a="lit .5") + T_(835, 424, "Автомат", "k-tb", "middle") + T_(835, 456, "орындайды", "k-ts", "middle"), a="in .16 .24"),
          C(0, 0, 10, "k-gold", a="in .3 .32; along .3 .48 k-no; out .5 .54"),
          C(0, 0, 10, "k-gold", a="in .46 .48; along .46 .62 k-yes")]
    return dict(
        id="automation", drone=[55, 82.4, 110],
        desc="AO17 AI және бизнес автоматтандыру академиясының фильмі: «ақшаны қайтару» процесінің SIPOC-ы, Сапар Логистиканың тар жері, автомат пен адамның растауы және 1-модульдің маршруты.",
        scenes=[
            dict(title="SIPOC", src="Мысал: «ақшаны қайтару» процесінің SIPOC-ы (академияның 1-сабағы)", lay="c", cam="1 1.05 0 0 4 -4", art="".join(s0),
                 kicker="AI және бизнес автоматтандыру академиясы", h="Кодтан бұрын - процесс",
                 lead="SIPOC процесті бір параққа сыйғызады: жеткізуші, кіріс, қадамдар, шығыс, тұтынушы. Оңнан солға толтырған ыңғайлы: алдымен клиент пен оған керек нәтиже."),
            dict(title="Тар жер", src="Мысал: Сапар Логистиканың төрт қадамы (академияның 3-сабағы)", lay="r", cam="1 1.06 -8 8 0 0", art="".join(s1),
                 kicker="Өлшеу", h="Тар жерді тап",
                 lead="Процестің өткізу қабілеті - ең баяу қадамының қабілеті. Сапар Логистикада ол - іздеу, сағатына 15 өтінім. Басқа қадамды жылдамдату нәтижені өзгертпейді."),
            dict(title="Растау", src="Сызба: автоматтандыру түрін таңдау (академияның 4-сабағы)", lay="l", cam="1.02 1.06 8 -8 0 0", art="".join(s2),
                 kicker="Не автоматтандырылады", h="Автомат пен адамның шекарасы",
                 lead="Ережесі анық, қатесі арзан тапсырманы бағдарлама өзі орындайды. Қатесі қымбатқа түсетін жерде бағдарлама тек дайындайды, ал маңызды әрекетті адам растайды."),
            pro_route("automation", "Автоматтандыру ұсынысы", "талаптар мен қателер", "Процестен ұсынысқа",
                      "{lessons} сабақ, шамамен {hours} сағат, {tools} құрал, {quiz} тест сұрағы. Қазір 1-модуль ашық; 2-8 модульдер жоспарда: API, Python, n8n және AI агенттері."),
        ],
        fin=pro_fin("automation", "Компанияның қайталанатын жұмысын автоматтандыратын маманға апаратын жол. Кодтан бұрын процесс: карта, өлшеу, тар жер және ROI."),
    )


# ======================================================================== Мобильді қосымша: «Тізбек үзілмесін»
def mobile():
    import mobile_content as MC
    # 0 · Бір қосымша, академияның төрт құрылғысы (dp)
    k, x, s0 = .36, 80, []
    for i, (_id, name, w, h, _dpr) in enumerate(MC.DEVICES):
        W, H = w * k, h * k
        y, t0 = 470 - H, .06 + i * .1
        rows = 3 if i < 3 else 5
        g = R(x, y, W, H, "k-box", 16 if i < 3 else 20) + R(x + 8, y + 14, W - 16, 26, "k-fill", 6, extra=' style="fill-opacity:.55"')
        for r in range(rows):
            yy = y + 56 + r * 40
            g += R(x + 10, yy, W - 20, 30, "k-dim", 6) + C(x + W - 26, yy + 15, 8, "k-gold")
        bw = (W - 32) / 3
        g += "".join(R(x + 10 + j * (bw + 6), y + H - 44, bw, 30, "k-gbox", 8, a=f"in {t0 + .3:.2f} {t0 + .36:.2f}") for j in range(3))
        s0.append(G(g, a=f"in {t0:.2f} {t0 + .08:.2f}; move {t0:.2f} {t0 + .12:.2f} 0 30", extra=FOCUS if i == 3 else ""))
        s0.append(T_(x + W / 2, 502, name, "k-ts", "middle", a=f"in {t0 + .04:.2f} {t0 + .12:.2f}"))
        s0.append(T_(x + W / 2, 528, f"{w} × {h} dp", "k-ms", "middle", a=f"in {t0 + .04:.2f} {t0 + .12:.2f}"))
        x += W + 44
    # 1 · «Әдет» басты экранының виджеттер ағашы (m06): шектеу төмен, өлшем жоғары
    nodes = {"Scaffold": (560, 50), "Column": (330, 160), "AppBar": (800, 160), "Expanded": (330, 270), "Row": (580, 270),
             "Text('Әдет')": (800, 270), "ListView": (330, 380), "ListTile": (330, 490)}
    edges = [("Scaffold", "Column"), ("Scaffold", "AppBar"), ("AppBar", "Text('Әдет')"), ("Column", "Expanded"), ("Column", "Row"),
             ("Expanded", "ListView"), ("ListView", "ListTile")]
    s1 = []
    for j, (a_, b_) in enumerate(edges):
        (x1, y1), (x2, y2) = nodes[a_], nodes[b_]
        s1.append(P(f"M{x1} {y1 + 22} C{x1} {(y1 + y2) / 2:g} {x2} {(y1 + y2) / 2:g} {x2} {y2 - 22}", "k-ln", a=f"draw {.08 + j * .06:.2f} {.16 + j * .06:.2f}",
                    extra=' style="stroke-width:2"'))
    for j, n in enumerate(nodes):
        x0, y0 = nodes[n]
        w, t0 = 26 + len(n) * 14, .04 + j * .06
        s1.append(G(R(x0 - w / 2, y0 - 22, w, 44, "k-box", 10, a="lit .56" if n in ("Expanded", "ListView", "ListTile") else None)
                    + T_(x0, y0 + 8, n, "k-m", "middle", extra=' style="font-size:21px"'),
                    a=f"in {t0:.2f} {t0 + .06:.2f}; move {t0:.2f} {t0 + .1:.2f} 0 -16", extra=FOCUS if n == "ListTile" else ""))
    s1 += [T_(120, 150, "шектеу", "k-ta", "middle", a="in .52 .6"), arrow(120, 168, 120, 470, "k-ac", a="draw .52 .64", head=10),
           T_(200, 512, "өлшем", "k-tb", "middle", a="in .64 .72"), arrow(200, 486, 200, 184, "k-ln", a="draw .62 .74", head=10)]
    # 2 · Streak: спецификация мен тесттер (m09)
    days = [("Дс", 1), ("Сс", 1), ("Ср", 0), ("Бс", 1), ("Жм", 1), ("Сн", 1), ("Жс", 1)]
    s2 = []
    for i, (d, ok) in enumerate(days):
        x, t0 = 70 + i * 124, .06 + i * .05
        s2.append(R(x, 50, 104, 120, "k-box", 14, a=f"in {t0:.2f} {t0 + .06:.2f}" + ("; lit .42" if i >= 3 else "")))
        s2.append(T_(x + 52, 88, d, "k-t", "middle", a=f"in {t0:.2f} {t0 + .06:.2f}"))
        s2.append(P(f"M{x + 34} 128 l12 14 l24 -28", "k-okl", a=f"draw {t0 + .04:.2f} {t0 + .1:.2f}") if ok else
                  P(f"M{x + 38} 116 l28 28 M{x + 66} 116 l-28 28", "k-badl", a=f"draw {t0 + .04:.2f} {t0 + .1:.2f}"))
    s2.append(T_(70 + 6 * 124 + 52, 198, "бүгін", "k-ts", "middle", a="in .4 .46"))
    s2.append('<text class="k-big" x="500" y="290" text-anchor="middle"><tspan data-a="count .42 .56 0 4">4</tspan> күн қатарынан</text>')
    tests = [("кеше ғана белгіленген", "1"), ("бүгін, кеше, алдыңғы күн", "3"), ("бір күнде екі белгі", "1")]
    for i, (t, v) in enumerate(tests):
        y, t0 = 372 + i * 56, .58 + i * .06
        s2.append(G(P(f"M110 {y - 8} l10 12 l20 -24", "k-okl") + T_(154, y, f"test('{t}')", "k-m", extra=' style="font-size:21px"')
                    + T_(900, y, f"→ {v}", "k-mb", "end", extra=' style="font-size:24px"'), a=f"in {t0:.2f} {t0 + .06:.2f}", extra=FOCUS if i == 2 else ""))
    return dict(
        id="mobile", drone=[51.9, 77.8, 103.8],
        desc="AO17 Мобильді қосымша инженериясы академиясының фильмі: төрт құрылғыдағы бір экран, «Әдет» экранының виджеттер ағашы, streak спецификациясы мен тесттері және 1-модульдің маршруты.",
        scenes=[
            dict(title="Құрылғылар", src="Дерек: академияның төрт құрылғысы, ені мен биіктігі dp-мен", lay="c", cam="1 1.05 0 0 4 -4", art="".join(s0),
                 kicker="Мобильді қосымша инженериясы академиясы", h="Бір экран, төрт құрылғы",
                 lead="Экран пиксельмен емес, dp-мен өлшенеді. «Әдет» қосымшасы төрт құрылғыда тексеріледі: 360 dp шағын телефоннан 800 dp планшетке дейін."),
            dict(title="Виджеттер", src="Сызба: «Әдет» басты экранының виджеттер ағашы (академияның 6-сабағы бойынша)", lay="r", cam="1 1.06 -8 8 0 0", art="".join(s1),
                 kicker="Flutter", h="Экран - виджеттер ағашы",
                 lead="Scaffold, Column, Row, ListTile: экранның әр бөлігі - виджет. Ата-ана балаға шектеу береді, бала өз өлшемін таңдайды. Ереже бұзылса, экранда сары-қара жолақ шығады."),
            dict(title="Тізбек", src="Мысал: streak функциясының спецификациясы мен тесттері (академияның 9-сабағы)", lay="l", cam="1.02 1.06 6 -6 0 0", art="".join(s2),
                 kicker="Тест", h="Тізбекті тест қорғайды",
                 lead="«5 күн қатарынан!» - қосымшаның басты мотивациясы. Тест күтілетін нәтижені кодтан емес, спецификациядан алады: бір күнгі екі белгі - бір ғана күн."),
            pro_route("mobile", "«Әдет» паспорты", "streak-тің 5 мутанты", "Dart-тан паспортқа",
                      "{lessons} сабақ, шамамен {hours} сағат, {tools} құрал, {quiz} тест сұрағы. Қазір 1-модуль ашық; 2-9 модульдер жоспарда: Flutter UI, күй, офлайн режим және дүкенге шығару."),
        ],
        fin=pro_fin("mobile", "Android мен iOS-қа бір кодтан қосымша жасайтын инженерге апаратын жол. Әдемі экраннан бұрын сенімді негіз: типтер, асинхронды код, желі және тест."),
    )


# ======================================================================== QA: «Шекарадан ізде»
def qa():
    import qa_content as QC
    # 0 · «Себеттегі» тауар саны 1-20: эквиваленттік кластар және шекаралық мәндер (q03)
    X = lambda v: 110 + (v + 2) * 31   # noqa: E731  -2..24 -> 110..916
    s0 = [L(X(-2), 300, X(24), 300, "k-thin", extra=' style="stroke-width:2.5"'),
          R(X(-2), 262, X(.5) - X(-2), 76, "k-box", 8, a="in .08 .16", extra=RED),
          R(X(.5), 262, X(20.5) - X(.5), 76, "k-box", 8, a="in .12 .2; lit .16"),
          R(X(20.5), 262, X(24) - X(20.5), 76, "k-box", 8, a="in .16 .24", extra=RED),
          T_(X(10.5), 240, "жарамды: 1-20", "k-ta", "middle", a="in .16 .26"), T_(X(-1), 240, "қате", "k-ts", "middle", a="in .1 .2"),
          T_(X(22), 240, "қате", "k-ts", "middle", a="in .2 .3")]
    s0 += [L(X(v), 292, X(v), 308, "k-thin") for v in range(-2, 25)]
    for i, (v, ok) in enumerate(((0, 0), (1, 1), (20, 1), (21, 0))):
        t0 = .34 + i * .09
        s0.append(C(X(v), 300, 13, "k-ok" if ok else "k-bad", a=f"in {t0:.2f} {t0 + .05:.2f}; grow {t0:.2f} {t0 + .08:.2f} .3", extra=FOCUS if v == 21 else ""))
        s0.append(T_(X(v), 384 if i % 2 == 0 else 428, str(v), "k-big", "middle", a=f"in {t0:.2f} {t0 + .08:.2f}", extra=' style="font-size:44px"'))
    s0.append(T_(X(10.5), 506, "төрт тест жеткілікті: 0, 1, 20, 21", "k-ti", "middle", a="in .7 .8"))
    # 1 · Тест пирамидасы: бір тесттің уақыты (q05 құралының дерегі, PYR_LEVELS)
    lv = {n: t for n, t, _ in QC.PYR_LEVELS}
    layers = [("Unit", 700, 420), ("Интеграция", 480, 300), ("E2E", 260, 180)]
    s1 = []
    for i, (n, w, y) in enumerate(layers):
        t0, top_w = .08 + i * .14, layers[i + 1][1] if i < 2 else 100
        s1.append(P(f"M{500 - w / 2:g} {y + 100} L{500 + w / 2:g} {y + 100} L{500 + top_w / 2:g} {y} L{500 - top_w / 2:g} {y} Z", "k-box",
                    a=f"in {t0:.2f} {t0 + .08:.2f}; grow {t0:.2f} {t0 + .12:.2f} .6; lit {t0 + .1:.2f}", extra=' style="transform-origin:50% 100%"'))
        s1.append(T_(500, y + 50, n, "k-tb", "middle", a=f"in {t0 + .04:.2f} {t0 + .12:.2f}", extra=FOCUS if n == "E2E" else ""))
        s1.append(T_(500, y + 82, f"бір тест ≈ {lv[n]:g} с".replace(".", ","), "k-ms", "middle", a=f"in {t0 + .06:.2f} {t0 + .14:.2f}"))
    s1 += [arrow(950, 520, 950, 200, "k-ln", a="draw .5 .62"), TL(930, 236, ["баяу,", "әрі аз"], "k-ts", 26, "end", a="in .58 .68"),
           TL(930, 470, ["жылдам,", "әрі көп"], "k-ts", 26, "end", a="in .54 .64")]
    # 2 · Промокод валидаторының 8 мутанты (q09, PROMO_MUTANTS-тің қысқа атауы)
    short = {"m1": "12 таңба өтпейді", "m2": "6 таңба өтпейді", "m3": "кіші әріп өтеді", "m4": f"дәл 5{NB}000{NB}₸ өтпейді",
             "m5": "шегі 500 ₸, бір нөл жоқ", "m6": "соңғы күні өтпейді", "m7": "мерзім тексерілмейді", "m8": "ЖӘНЕ орнына НЕМЕСЕ"}
    s2 = []
    for i, (mid, _txt) in enumerate(QC.PROMO_MUTANTS):
        x, y = 30 + (i % 4) * 240, 70 + (i // 4) * 220
        t0, k0 = .04 + i * .03, .36 + i * .05
        s2.append(R(x, y, 216, 180, "k-box", 14, a=f"in {t0:.2f} {t0 + .06:.2f}; move {t0:.2f} {t0 + .1:.2f} 0 30"))
        s2.append(T_(x + 20, y + 48, f"M{i + 1}", "k-tb", a=f"in {t0:.2f} {t0 + .08:.2f}"))
        s2.append(TL(x + 20, y + 92, wrap(short[mid], 14), "k-ts", 27, a=f"in {t0 + .02:.2f} {t0 + .1:.2f}"))
        s2.append(G(P(f"M{x + 150} {y + 26} l36 36 M{x + 186} {y + 26} l-36 36", "k-badl", extra=' style="stroke-width:5"')
                    + T_(x + 196, y + 162, "ұсталды", "k-ts", "end", extra=' style="fill:#f08a7e"'),
                    a=f"in {k0:.2f} {k0 + .04:.2f}; grow {k0:.2f} {k0 + .06:.2f} 1.6", extra=FOCUS if i == 7 else ""))
    return dict(
        id="qa", drone=[58.3, 87.3, 116.5],
        desc="AO17 QA және тестілеуді автоматтандыру академиясының фильмі: тауар санының шекаралық мәндері, тест пирамидасы, промокод валидаторының 8 мутанты және 1-модульдің маршруты.",
        scenes=[
            dict(title="Шекара", src="Мысал: «Себеттегі» тауар саны 1-20 (академияның 3-сабағы)", lay="r", cam="1 1.06 -8 8 0 0", art="".join(s0),
                 kicker="QA және тестілеуді автоматтандыру академиясы", h="Қате шекарада жасырынады",
                 lead="Тауар саны 1-ден 20-ға дейін. Шекараның өзі және оның сыртындағы ең жақын мән: 0, 1, 20 және 21. Әзірлеуші ≥ орнына > жазса, қате дәл осында ұсталады."),
            dict(title="Пирамида", src="Дерек: бір тесттің уақыты, академияның тест пирамидасы құралынан (5-сабақ)", lay="l", cam="1 1.06 8 -8 4 -4", art="".join(s1),
                 kicker="Тест деңгейлері", h="Тест пирамидасы",
                 lead="Unit-тест жылдам әрі тұрақты, сондықтан көп. E2E-тест баяу әрі кейде себепсіз құлайды, сондықтан аз. Пирамида тестілеудің уақыты мен күшін бөледі."),
            dict(title="Мутанттар", src="Мысал: промокод валидаторының 8 мутанты (академияның 9-сабағы)", lay="r", cam="1.02 1.06 -6 6 0 0", art="".join(s2),
                 kicker="Дербес тапсырма", h="Сегіз мутант",
                 lead="Промокод валидаторының сегіз қате нұсқасы. Әрқайсысын ұстайтын тест жазасың: тест жинағының күші ұсталған мутанттың санымен өлшенеді."),
            pro_route("qa", "Тест стратегиясы", "промокодтың 8 мутанты", "Сападан стратегияға",
                      "{lessons} сабақ, шамамен {hours} сағат, {tools} құрал, {quiz} тест сұрағы. Қазір 1-модуль ашық; 2-8 модульдер жоспарда: Python, API тестілеу, Playwright және CI/CD."),
        ],
        fin=pro_fin("qa", "Өнімнің сапасына жауап беретін, тестті жобалайтын және кейін бағдарламалайтын инженерге апаратын жол. Автотесттен бұрын - аз тестпен көп ақау ұстау."),
    )


# ======================================================================== University Exam Lab: «Екі емтиханның айырмасы»
def examlab():
    ver = json.loads((ROOT / "docs/examlab-verify.json").read_text(encoding="utf8"))
    num = lambda n: f"{n:,}".replace(",", NB)   # noqa: E731

    # 0 · Әр билет жаңа сидпен жиналады: циклдің шекарасы мен бағыты ауысады
    def ticket(seed, code, ans, focus=False):
        g = R(250, 30, 500, 490, "k-box", 16) + T_(290, 84, "Емтихан билеті", "k-tb") + T_(710, 84, f"сид {seed}", "k-ms", "end")
        g += L(250, 106, 750, 106, "k-thin") + T_(290, 146, "Midterm, C++: «Код не басады?»", "k-ts")
        g += R(290, 170, 420, 30 + 36 * len(code), "k-box", 10, extra=CODE_BG) + TL(312, 206, code, "k-m", 36, extra=' style="font-size:21px"')
        y = 170 + 30 + 36 * len(code) + 56
        return g + T_(290, y, "Жауап:", "k-t") + T_(390, y, ans, "k-ta", extra=FOCUS if focus else "")
    t1 = ticket("271828", ["int s = 0;", "for (int i = 1; i < 4; i++)", f"{NB * 4}s += i;", "cout << s;"], "6")
    t2 = ticket("314159", ["int s = 0;", "for (int i = 6; i > 0; i -= 2)", f"{NB * 4}s += i;", "cout << s;"], "12", focus=True)
    s0 = [G(t1, a="in .04 .12; out .44 .5"), G(t2, a="in .5 .58; move .5 .62 160 0"),
          T_(500, 552, "басқа сид - басқа шекара мен бағыт", "k-ti", "middle", a="in .6 .7")]
    # 1 · Visual Debugger: fact(3)-тің шақыру стегі
    code = ["int fact(int n) {", f"{NB * 2}if (n <= 1) return 1;", f"{NB * 2}return n * fact(n - 1);", "}"]
    s1 = [R(30, 90, 430, 220, "k-box", 12, extra=CODE_BG), TL(56, 140, code, "k-m", 40, extra=' style="font-size:21px"'),
          T_(56, 360, "fact(3)", "k-mb"), T_(56, 400, "шақыру стегі", "k-ts")]
    for i, (f, ret) in enumerate([("main", None), ("fact(3)", "6"), ("fact(2)", "2"), ("fact(1)", "1")]):
        y, t0 = 470 - i * 100, .08 + i * .1
        s1.append(R(540, y - 70, 300, 80, "k-box", 10, a=f"in {t0:.2f} {t0 + .06:.2f}; move {t0:.2f} {t0 + .1:.2f} 0 -60; lit {t0 + .06:.2f}"))
        s1.append(T_(570, y - 20, f, "k-m", a=f"in {t0:.2f} {t0 + .08:.2f}"))
        if ret:
            r0 = .5 + (3 - i) * .08
            s1.append(T_(860, y - 20, f"→ {ret}", "k-mb", a=f"in {r0:.2f} {r0 + .06:.2f}; move {r0:.2f} {r0 + .08:.2f} -30 0", extra=FOCUS if f == "fact(3)" else ""))
    # 2 · Skill DNA: 27 дағды бес топта, әр пайыздың артында дәлел (саны - мысал)
    groups = [("Синтаксис және негіздер", 5), ("Циклдар мен массивтер", 4), ("Алгоритмдер", 3), ("Объектіге бағытталған бағдарламалау", 2), ("Күрделі есеп шығару", 1)]
    s2 = [T_(940, 34, "мысал: дәлел саны", "k-ts", "end", a="in .02 .1")]
    for i, (g, n) in enumerate(groups):
        y, t0 = 64 + i * 96, .06 + i * .06
        s2.append(T_(60, y + 22, g, "k-t", a=f"in {t0:.2f} {t0 + .06:.2f}", extra=' style="font-size:24px"'))
        s2.append(R(60, y + 34, 880, 40, "k-box", 20, a=f"in {t0:.2f} {t0 + .06:.2f}"))
        for j in range(n):
            d0 = .2 + i * .05 + j * .06
            s2.append(P(f"M{92 + j * 50} {y + 54} l14 -14 l14 14 l-14 14 z", "k-gold", a=f"in {d0:.2f} {d0 + .04:.2f}; move {d0:.2f} {d0 + .1:.2f} 0 -60",
                        extra=FOCUS if (i == 4 and j == 0) else ""))
    s2.append(T_(500, 552, "дәлел - емтихан, Boss Fight не кеңессіз шығарылған есеп", "k-ti", "middle", a="in .6 .7"))
    stops = [("Диагностика", "бастапқы емтихан"), ("Жаттығу", "7 деңгей, әлсіз тақырыпқа бейімделеді"), ("Boss Fight", "әр деңгейдің соңында: 5 тапсырма, кеңессіз")]
    route = dict(title="Маршрут", src="AO17 University Exam Lab: диагностика, 7 деңгей, емтихан симуляторы (академияның өз дерегі)", lay="c", cam="1 1.05 0 0 6 -6",
                 kicker="Маршрут", h="Диагностикадан емтиханға", art=route_art(stops, "road", ("Бұрын көрмеген емтихан", "нәтиже осымен өлшенеді")),
                 lead="Диагностика әлсіз тақырыпты табады, жаттығу соған бейімделеді, әр деңгей Boss Fight-пен аяқталады. Нәтиже - диагностика мен бұрын көрмеген емтиханның айырмасы.")
    return dict(
        id="examlab", name="University Exam Lab", colors=("#e2b979", "#8a6634"), drone=[49, 73.4, 98],
        desc="AO17 University Exam Lab фильмі: әр билет - жаңа нұсқа, fact(3)-тің шақыру стегі, Skill DNA және диагностикадан бұрын көрмеген емтиханға дейінгі маршрут.",
        scenes=[
            dict(title="Билет", src=f"Дерек: {ver['templates']} шаблон, {num(ver['variants'])} нұсқа g++ және javac-пен тексерілген (docs/examlab-verify.json)",
                 lay="r", cam="1 1.06 -8 8 0 0", art="".join(s0),
                 kicker="University Exam Lab", h="Әр билет - жаңа нұсқа",
                 lead="Генератор әр билетті жаңа сидпен жинайды: сандар ғана емес, циклдің шекарасы мен бағыты да ауысады. Жаттап алатын жауап жоқ, кодты ойда орындау керек."),
            dict(title="Стек", src="Сызба: fact(3) шақыруларының стегі, Visual Debugger секілді", lay="l", cam="1.02 1.06 6 -6 0 0", art="".join(s1),
                 kicker="Visual Debugger", h="Кодты қадаммен көр",
                 lead="fact(3) fact(2)-ні, ол fact(1)-ді шақырады: стекке үш қабат жиналады. Сосын жауаптар жоғары қайтады: 1, 2, 6. Емтиханда дәл осыны ойда орындайсың."),
            dict(title="Skill DNA", src="Сызба: дағдылар картасының бес тобы, дәлел саны - мысал", lay="r", cam="1 1.06 -6 6 0 0", art="".join(s2),
                 kicker="Skill DNA", h="Әр пайыздың артында дәлел",
                 lead="Skill DNA 27 дағдыны бес топқа жинайды. Әр пайыз дәлелден құралады: емтихан, Boss Fight не кеңессіз шығарылған есеп. Дәлел жоқ дағды тексерілмеген болып қалады."),
            route,
        ],
        fin=dict(lead="Университеттің Midterm, Endterm және Final емтихандарына C++ не Java бойынша дайындық: диагностика, 7 деңгей, жеке жоспар, емтихан симуляторы.",
                 src="University Exam Lab", second=("Диагностикадан бастау", "../../academy/examlab/exam.html?mode=diagnostic")),
    )


# ======================================================================== Code Exam Academy (ағылшынша): «Think Like the Machine»
def codeexam():
    import codeexam as CE
    # 0 · One statement at a time (академияның басты бетіндегі мысал)
    code = ["int a = 7;", "int b = 2;", "double d = a / b;"]
    s0 = [R(20, 60, 470, 214, "k-box", 12, extra=CODE_BG)]
    for i, ln in enumerate(code):
        t0 = .1 + i * .16
        s0.append(R(30, 84 + i * 60, 450, 46, "k-fill", 6, a=f"in {t0:.2f} {t0 + .03:.2f}" + (f"; out {t0 + .15:.2f} {t0 + .17:.2f}" if i < 2 else ""),
                    extra=' style="fill-opacity:.22"'))
        s0.append(T_(50, 116 + i * 60, ln, "k-m"))
    for j, (ty, nm, v, t0) in enumerate([("int", "a", "7", .14), ("int", "b", "2", .3), ("double", "d", "3.0", .46)]):
        x = 560 + j * 140
        s0.append(G(R(x, 70, 124, 130, "k-box", 10, a=f"lit {t0 + .04:.2f}") + T_(x + 62, 98, ty, "k-ms", "middle")
                    + T_(x + 62, 176, v, "k-mb", "middle", extra=' style="font-size:34px"') + T_(x + 62, 232, nm, "k-t", "middle"),
                    a=f"in {t0:.2f} {t0 + .06:.2f}; move {t0:.2f} {t0 + .1:.2f} 0 24", extra=FOCUS if nm == "d" else ""))
    s0 += [TL(560, 290, ["7 / 2 → 3 (int division),", "stored in d as 3.0"], "k-ts", 28, a="in .5 .6"),
           R(20, 390, 960, 110, "k-box", 10, a="in .54 .6"), T_(48, 454, "output", "k-ts", a="in .54 .6"),
           T_(200, 456, "C++ prints 3", "k-mb", a="type .58 .66"), T_(560, 456, "Java prints 3.0", "k-mb", a="type .66 .74")]
    # 1 · Trace table: the first row where the guess splits from the machine is marked
    code1 = ["int sum = 0;", "for (int i = 1; i <= 4; i++)", f"{NB * 4}sum += i;"]
    s1 = [R(20, 30, 960, 150, "k-box", 12, extra=CODE_BG), TL(46, 80, code1, "k-m", 40)]
    hx = [120, 330, 540, 770]
    s1 += [T_(x, 232, h, "k-ts", "middle") for x, h in zip(hx, ("step", "i", "sum", "your guess"))]
    s1.append(L(40, 248, 960, 248, "k-thin"))
    for r, (i, sm, guess) in enumerate([(1, 1, 1), (2, 3, 3), (3, 6, 5), (4, 10, 9)]):
        y, t0 = 292 + r * 62, .12 + r * .12
        first = r == 2
        if first:
            s1.append(R(40, y - 40, 920, 56, "k-box", 8, a=f"in {t0 + .08:.2f} {t0 + .12:.2f}", extra=RED))
        s1 += [T_(hx[0], y, str(r + 1), "k-m", "middle", a=f"in {t0:.2f} {t0 + .05:.2f}"), T_(hx[1], y, str(i), "k-m", "middle", a=f"in {t0:.2f} {t0 + .05:.2f}"),
               T_(hx[2], y, str(sm), "k-mb", "middle", a=f"in {t0 + .03:.2f} {t0 + .08:.2f}"),
               T_(hx[3], y, str(guess), "k-m", "middle", a=f"in {t0 + .05:.2f} {t0 + .1:.2f}",
                  extra=(' style="fill:#f08a7e"' if guess != sm else "") + (FOCUS if first else ""))]
    s1.append(T_(830, 418, "← splits here", "k-ts", a="in .46 .56", extra=' style="fill:#f08a7e"'))
    # 2 · Lesson 15: the best-so-far box starts as a[0]
    arr = [4, 9, 2, 15, 11]
    s2 = [T_(500, 60, "int[] a = {4, 9, 2, 15, 11};", "k-m", "middle", a="in .02 .1")]
    for i, v in enumerate(arr):
        x = 90 + i * 168
        s2 += [R(x, 110, 140, 140, "k-box", 12, a=f"in {.04 + i * .02:.2f} {.1 + i * .02:.2f}"), T_(x + 70, 202, str(v), "k-big", "middle"),
               T_(x + 70, 290, f"[{i}]", "k-ms", "middle")]
    # рамка a[0]-ден a[4]-ке қадаммен жүреді: соңғы орнында салынып, әр move бір қорапшаға кері ығыстырады
    s2.append(R(84 + 4 * 168, 104, 152, 152, "k-gbox", 16, a="in .12 .16; move .26 .3 -168 0; move .38 .42 -168 0; move .5 .54 -168 0; move .62 .66 -168 0",
                extra=' style="fill:none;stroke-width:4"'))
    s2 += [R(410, 360, 180, 150, "k-box", 14, a="in .14 .2; lit .52"), T_(500, 394, "int max", "k-ms", "middle", a="in .14 .2"),
           T_(500, 478, "4", "k-big", "middle", a="in .16 .2; out .28 .3"), T_(500, 478, "9", "k-big", "middle", a="in .28 .32; out .52 .54"),
           T_(500, 478, "15", "k-big", "middle", a="in .52 .56", extra=FOCUS),
           TL(80, 400, ["max = a[0]", "if (a[i] > max)", f"{NB * 2}max = a[i];"], "k-m", 34, a="in .2 .3", extra=' style="font-size:20px"')]
    subs = {"rule": "one rule, step by step", "trace": "predict every step", "fade": "worked, blanks, yours", "exam": "marks and mark scheme", "recall": "spaced review"}
    stops = [(t, subs[sid]) for sid, t, _d in CE.STATIONS]
    (m1, (t1, _), ls1), (m2, (t2, _), ls2) = CE.MODULES
    route = dict(title="Five stations", src="AO17 Code Exam Academy: the five stations of every lesson (the academy's own data)", lay="c", cam="1 1.05 0 0 6 -6",
                 kicker="Every lesson", h="Five stations, two modules", art=route_art(stops, "road"),
                 lead=f"Module {m1}, {t1}: {len(ls1) - 1} lessons and an exam. Module {m2}, {t2}: {len(ls2) - 1} lessons and an exam. Every lesson walks the same five stations, from one rule to spaced review.")
    return dict(
        id="codeexam", name="Code Exam Academy", drone=[55, 82.4, 110],
        desc="AO17 Code Exam Academy film: one statement at a time, a trace table that marks where your model splits from the machine, the best-so-far box and the five stations of every lesson.",
        scenes=[
            dict(title="One statement", src="Example from the academy home page: int division", lay="r", cam="1 1.06 -8 8 0 0", art="".join(s0),
                 kicker="Code Exam Academy", h="One statement at a time",
                 lead="The machine runs one line, then the next. Line 3 divides two ints, so 7 / 2 is 3, and only then is it stored in the double box as 3.0. C++ prints 3, Java prints 3.0."),
            dict(title="Trace", src="Example: a trace table for a for loop (the Trace station)", lay="l", cam="1.02 1.06 6 -6 0 0", art="".join(s1),
                 kicker="Trace table", h="Predict every row",
                 lead="Write your guess before the machine runs each row. The first row where your guess and the machine differ is marked: that is where your model of the code splits."),
            dict(title="Best so far", src="Example: lesson 15, best so far (maximum)", lay="r", cam="1 1.06 -6 6 0 0", art="".join(s2),
                 kicker="Module 2", h="The champion starts as box 0",
                 lead="A best-so-far box starts as a[0]. The loop compares every later box with it, and only a larger value takes its place. Start at 0 instead, and an all-negative array returns 0."),
            route,
        ],
        fin=dict(lead="C++ and Java from zero for university programming exams, taught in English with its own method: run the code in your head exactly as the machine does.",
                 src="Code Exam Academy", second=("Start lesson 1", "../../academy/codeexam/c01.html")),
    )


def FILMS():
    return [automation(), mobile(), qa(), examlab(), codeexam()]
