# © 2026 AO17 командасы. All Rights Reserved.
"""AO17 8D академиясы: толқын мен дыбыс (8D Academy: Waves and Sound): academy/waves/index.html және 8 сабақ academy/waves/w01..w08.html.

3D зертханадан кейінгі қадам: әр сабақтың құралы - «8D студиясы», бір ұғымды сегіз өлшеммен ашады: 1D оқиға, 2D болжам, 3D көру
(қолмен басқарылатын симуляция), 4D есту (Web Audio), 5D формула, 6D код, 7D нақты әлем (бейімделетін есептер), 8D түсіндіру мен
жады (аралықты қайталау). Мазмұн - waves_content.py; беттерді ортақ қозғалтқыш жасайды (skillacad.py); студия - assets/js/waves.js,
стиль - assets/css/waves.css. Дерек тек осы құрылғыда: localStorage «ao17:waves». Модельдер мектеп деңгейінде оңайлатылған.
"""
import html
import json
import math
import sys

import waves_content as CC
import skillacad as SA

E = lambda s: html.escape(str(s), quote=True)  # noqa: E731
ID, KK, EN = "waves", "8D академиясы: толқын мен дыбыс", "8D Academy: Waves and Sound"
A1, A2 = "#c4b5fd", "#6d28d9"
ICON = ('<path d="M17 6h14l10 10v14L31 42H17L7 30V16z"/>'
        '<path d="M12 24c2-6 4-6 6 0s4 6 6 0 4-6 6 0 4 6 6 0"/>')
CARD = "3D-ден кейінгі қадам: әр ұғымды сегіз өлшеммен үйренесің - оқиға, болжам, симуляция, дыбыс, формула, код, бейімделетін есептер және аралықты қайталау. Тақырыбы - толқын мен дыбыс."
LEDE = ("3D зертханада ұғымды көресің. 8D академиясында оны сегіз жақтан ұстайсың: алдымен болжайсың, симуляцияны өзің басқарасың, "
        "құбылысты құлағыңмен естисің, формуланы тірі сандармен есептейсің, симуляцияның кодын түзейсің, деңгейі өзіңе бейімделетін есептер шешесің, "
        "соңында өз сөзіңмен түсіндіріп, ұғымды аралықты қайталау жүйесіне қосасың. Тақырыбы - толқын мен дыбыс: домбыраның ішегінен телефонның "
        "цифрлық жазбасына дейін.")
OUTCOME = ("Тербеліс, толқын, ішек, соғу, тембр, резонанс, Доплер эффектісі және цифрлық дыбыс бойынша сегіз ұғымның әрқайсысын сегіз өлшемде "
           "меңгерген «8D куәлігі»: болжам, симуляция, дыбыс, формула, код, бейімделетін есептер және өз сөзіңмен жазылған түсіндірмелер.")
KEY = "ao17:waves"
SCRIPTS = ("assets/js/waves.js", "assets/js/showroom-motion.js")
EXTRA_STYLES = ("assets/css/waves.css", "assets/css/showroom.css")
HOME_ANCHOR = "d8-academies"
TOOLS = ("tone", "wave", "string", "beats", "timbre", "resonance", "doppler", "sample")
PACK = [
    ("d8one", "Бір сабақтың сегіз өлшемі түгел орындалған", "w01"),
    ("d8half", "Төрт сабақ 8D толық", "w04"),
    ("srs3", "Кемінде үш ұғым аралықты қайталаудан өткен", "w08"),
    ("d8all", "Сегіз сабақтың бәрі 8D толық", "w08"),
]
PACK_TITLE = "8D куәлігі"
PACK_DONE = "толқын мен дыбыстың сегіз ұғымы сегіз өлшемде меңгерілді"
PACK_LEAD = "Академияның қорытындысы. Тармақ сабақтың 8D студиясында және академия бетіндегі қайталауда өзі белгіленеді."
PLANNED = ["Жарық пен оптика: 8D форматындағы келесі тақырып", "Сыныпқа арналған 8D сабақ жоспарлары", "Ағылшынша нұсқа"]
ROUTE_NOTE = ("Үш кезең: дыбыстың әліппесі, музыканың физикасы, әлем мен цифр. Барлық сабақта бір оқиға жүреді - домбырашы Аружан мен дыбыс инженері "
              "болғысы келетін Ерасыл ауылдағы киіз үйде концерт дайындайды. Әр сабақтың студиясында сегіз өлшем бар, орындалғаны сегіз бұрышта жанады.")

V_AIR = 343.0
MU = 0.0006


def tool_data(tool):
    if tool in CC.STUDIO:
        return CC.STUDIO[tool]
    return None


def extra_html(pre):
    rows = "".join(f"<tr><th scope=\"row\">{E(d)}</th><td>{E(n)}</td><td>{E(t)}</td></tr>" for d, n, t in CC.DIMS)
    titles = json.dumps({L["id"]: L["kk"] for L in CC.LESSONS}, ensure_ascii=False).replace("</", "<\\/")
    return f"""      <section class="acx-more w8-what" id="what8d" aria-labelledby="h-what8d"><h2 id="h-what8d">8D деген не?</h2>
        <p class="acx-gi">Бұл - кеңістіктің сегіз өлшемі емес, оқудың сегіз өлшемі. 3D зертханада ұғымды көресің және тест тапсырасың. Мұнда әр ұғымға
        сегіз түрлі жолмен келесің: әр жол мидың басқа бөлігін іске қосады, ал бәрі бірге ұғымды берік етеді.</p>
        <div class="w8-tw"><table class="mk-tab w8-dims"><caption>Әр сабақтың сегіз өлшемі</caption><thead><tr><th scope="col">Өлшем</th><th scope="col">Атауы</th><th scope="col">Не береді</th></tr></thead><tbody>{rows}</tbody></table></div>
      </section>
      <section class="acx-more" id="map8d" aria-labelledby="h-map8d"><h2 id="h-map8d">Сенің 8D картаң</h2>
        <p class="acx-gi">Әр сабақтың сегіз бұрышы: орындалған өлшем жанады. Сабақты басып, қалғанын жалғастыр.</p>
        <div class="mk-app" data-tool="map8d"><p class="mk-nojs">Карта JavaScript қосулы болғанда көрінеді.</p></div>
      </section>
      <section class="acx-more" id="review" aria-labelledby="h-review"><h2 id="h-review">8D жады: бүгінгі қайталау</h2>
        <p class="acx-gi">Сабақтың 8D өлшемінде түсіндірме жазсаң, ұғым осында түседі. Дұрыс жауап картаны келесі қорапқа көшіреді: қайталау арасы 1, 3, 7, 14, 30 күнге дейін өседі.
        Қате жауап картаны бірінші қорапқа қайтарады. Есептің сандары әр жолы жаңа.</p>
        <div class="mk-app" data-tool="review"><p class="mk-nojs">Қайталау JavaScript қосулы болғанда жұмыс істейді.</p></div>
      </section>
      <section class="acx-more w8-honest" aria-labelledby="h-honest"><h2 id="h-honest">Адал шекара</h2>
        <p class="acx-gi">Модельдер мектеп деңгейінде оңайлатылған: ішек идеал, ауадағы дыбыс 20 °C-та 343 м/с, шанақ пен бөлменің әсері ескерілмейді.
        Дыбыс тек өзің батырманы басқанда қосылады және қаттылығы шектеулі; құлаққаппен тыңдасаң, дыбысты төмен қойып баста. Құралдардағы
        жазбаларың тек осы құрылғыда сақталады, ешқайда жіберілмейді.</p>
        <p class="acx-gi">Тақырыпты тереңдету: <a href="{pre}math/lectures/week-73.html">Фурье қатарлары</a>, <a href="{pre}math/lectures/week-63.html">толқын теңдеуі</a>,
        <a href="{pre}academy/3d/index.html">AO17 3D зертханалары</a>.</p></section>
  <script type="application/json" id="w8-titles">{titles}</script>"""


SPEC = sys.modules[__name__]


def stats():
    return SA.stats(SPEC)


def _string_f(n, L, F):
    return n / (2 * L) * math.sqrt(F / MU)


def validate():
    errs = SA.validate(SPEC)
    if set(CC.STUDIO) != set(TOOLS):
        errs.append("waves: 8D студиясының дерегі әр құралға керек")
    for t, d in CC.STUDIO.items():
        miss = [k for k in ("story", "predict", "goal", "see", "hear", "real", "teach", "terms") if not d.get(k)]
        if miss:
            errs.append(f"waves {t}: өрістер жоқ {miss}")
            continue
        p = d["predict"]
        if not (0 <= p["ok"] < len(p["opts"])) or len(p["opts"]) < 3 or not p["why"]:
            errs.append(f"waves {t}: болжам қате")
        if len(d["terms"]) < 4 or any(len(x) < 2 for x in d["terms"]):
            errs.append(f"waves {t}: 8D-да кемінде 4 термин керек")
        if any(x in d["story"] for x in ("<script", "<iframe", "<img", "Ұстаз", "INSIDE TECH")) or d["story"].count("<p>") != d["story"].count("</p>"):
            errs.append(f"waves {t}: оқиғаның HTML-і тексеруден өтпеді")
    if len(CC.DIMS) != 8:
        errs.append("waves: сегіз өлшем керек")
    # мазмұндағы сандар физикамен сәйкес пе
    checks = [
        (abs(1 / 440 * 1000 - 2.27) < 0.01, "w01: 440 Гц периоды"),
        (abs(331.3 + 0.606 * 20 - 343.4) < 0.1, "w02: 20 °C-тағы дыбыс жылдамдығы"),
        (abs(_string_f(1, 0.7, 60) - 225.9) < 0.2, "w03: ішектің мысалы (226 Гц)"),
        (abs(_string_f(1, 0.7, 57) - 220) < 0.5, "w03: 57 Н-да 220 Гц"),
        (abs(2 * math.pi * math.sqrt(2.5 / 9.81) - 3.17) < 0.01, "w06: әткеншектің периоды"),
        (abs(700 * V_AIR / (V_AIR - 25) - 755.0) < 0.5 and abs(700 * V_AIR / (V_AIR + 25) - 652.4) < 0.5, "w07: сиренаның мысалы"),
        (abs(V_AIR * (1 - 2 ** (-1 / 12)) - 19.25) < 0.05, "w07: бір жарты тонға керек жылдамдық"),
        (44100 * 2 * 2 * 180 == 31752000, "w08: файлдың көлемі"),
        (abs(6.02 * 16 + 1.76 - 98.08) < 0.01, "w08: 16 биттің сигнал/шуы"),
    ]
    errs += [f"waves: сан қате: {m}" for ok, m in checks if not ok]
    return errs
