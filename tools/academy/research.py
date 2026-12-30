# © 2026 AO17 командасы. All Rights Reserved.
"""AO17 Ғылыми зерттеу академиясы (Research Academy): academy/research/index.html және 12 сабақ academy/research/r01..r12.html.

Мектеп оқушысының ғылыми жобасы: сұрақ, әдебиет, гипотеза, эксперимент пен этика, іріктеме, сауалнама, статистика, t-тест,
график, APA 7 сілтеме және аннотация. Ерекшелігі: есептер нақты формулалармен браузерде жасалады (Кокрен, сипаттамалық статистика,
Уэлч t-тесті мен Коэннің d-сы), ал соңғы сабақтағы аннотация алдыңғы сабақтардың нәтижесін пайдаланады. Мазмұн - research_content.py;
беттерді ортақ қозғалтқыш жасайды (skillacad.py); құралдар - assets/js/research.js. Дерек тек осы құрылғыда: localStorage «ao17:research».
"""
import html
import sys

import research_content as CC
import skillacad as SA

E = lambda s: html.escape(str(s), quote=True)  # noqa: E731
ID, KK, EN = "research", "Ғылыми зерттеу академиясы", "Research Academy"
A1, A2 = "#c4b5fd", "#6d28d9"
ICON = ('<circle cx="20" cy="20" r="11"/><path d="M28 28l12 12"/>'
        '<path d="M14 24l4-5 4 3 5-7"/>')
CARD = "Зерттеу сұрағы, әдебиет іздеу, дереккөзді бағалау, гипотеза, эксперимент пен этика, іріктеме, сауалнама, статистика, t-тест, график, APA 7 және аннотация."
LEDE = ("Ғылыми жобаны басынан аяғына дейін өзің жасауға үйрететін академия. Қызығушылықты зерттеу сұрағына айналдырасың, әдебиетті логикалық (Boolean) сұраумен іздейсің, "
        "гипотеза мен экспериментті жоспарлайсың, деректі жинап, статистикамен талдайсың және нәтижені график, сілтеме мен аннотация түрінде ұсынасың. "
        "Іріктеме көлемі, стандартты ауытқу, p-мән мен әсердің көлемі құралдарда нақты формулалармен есептеледі.")
OUTCOME = ("Зерттеу паспорты: тексерілген зерттеу сұрағы, гипотеза мен айнымалылар, есептелген іріктеме, сипаттамалық статистика, "
           "APA 7 бойынша кемінде үш дереккөз және 250 сөзге дейінгі IMRaD аннотация. Мектептің ғылыми конференциясына не жобалар байқауына дайындықтың негізі.")
KEY = "ao17:research"
SCRIPTS = ("assets/js/research.js",)
TOOLS = ("rq", "search", "craap", "hypo", "groups", "sample", "survey", "stats", "ttest", "chart", "cite", "abstract")
PACK = [
    ("rq", "Зерттеу сұрағы FINER-дің кемінде 4 шартына сай", "r01"),
    ("hypo", "Гипотеза, айнымалылар және нөлдік гипотеза", "r04"),
    ("sample", "Іріктеме көлемі есептелген", "r06"),
    ("stats", "Кемінде 5 мәннің сипаттамалық статистикасы", "r08"),
    ("cite", "APA 7 бойынша кемінде 3 дереккөз", "r11"),
    ("abstract", "250 сөзге дейінгі IMRaD аннотация", "r12"),
]
PACK_TITLE = "Зерттеу паспорты"
PACK_DONE = "енді ғылыми жетекшіңе көрсетіп, пікір сұра"
PACK_LEAD = "Академияның қорытынды жобасы: өз зерттеуіңнің паспорты. Тармақ құралда жұмыс жасалғанда өзі белгіленеді."
PLANNED = ["Ғылыми жетекшімен онлайн кеңес", "Мектептің ғылыми конференциясына ұсыну", "Ашық деректер жиынтығының каталогы", "Командалық зерттеу жобасы"]
ROUTE_NOTE = ("Төрт кезең: сұрақ, жоспар, дерек және ұсыну. Барлық сабақта бір жоба жүреді - Әсем, 10-сынып оқушысы, үзілісте желдетудің зейін тестіне әсерін зерттейді "
              "(мысалдағы сандар шартты). Сұрағың, гипотезаң, статистикаң мен сілтемелерің сақталып, 12-сабақтағы аннотацияға жиналады.")


def tool_data(tool):
    if tool == "rq":
        return {"vague": CC.VAGUE, "types": [[k, t, w] for k, t, w in CC.QTYPES], "finer": CC.FINER}
    if tool == "craap":
        return {"c": CC.CRAAP}
    if tool == "groups":
        return {"ethics": CC.ETHICS}
    if tool == "survey":
        return {"flags": CC.SURVEY, "likert": CC.LIKERT}
    if tool == "abstract":
        return {"over": CC.OVERCLAIM}
    return None


def extra_html(pre):
    return f"""      <section class="acx-more" aria-labelledby="h-next"><h2 id="h-next">Зерттеуді қайда қолданасың</h2>
        <p class="acx-gi">Үлкен деректі <a href="{pre}academy/data/index.html">Деректер академиясында</a> Python-мен талда, ықтималдық пен статистиканың негізі - <a href="{pre}math/index.html">Математика</a> бөлімінде.
        Сауалнама мен сұхбатты өнімге <a href="{pre}academy/business/index.html">Бизнес мектебінде</a>, юзабилити-тестке <a href="{pre}academy/design/index.html">Дизайн академиясында</a> қолдан.
        Зерттеу жобаң - портфолиоңның күшті бөлігі: оны <a href="{pre}academy/career/index.html">Мансап академиясында</a> кейс етіп жаз.</p></section>"""


SPEC = sys.modules[__name__]


def stats():
    return SA.stats(SPEC)


def validate():
    errs = SA.validate(SPEC)
    if len(CC.FINER) != 5 or len(CC.CRAAP) != 5:
        errs.append("research: FINER мен CRAAP-та бес тармақтан болуы керек")
    if len(CC.ETHICS) != 6 or len({e[0] for e in CC.ETHICS}) != 6:
        errs.append("research: этикада алты бірегей талап болуы керек")
    if set(CC.SURVEY) != {"leading", "absolute", "neg", "double"}:
        errs.append("research: сауалнама белгілері толық емес")
    if any(len(v) not in (5, 7) for v in CC.LIKERT.values()):
        errs.append("research: Лайкерт шкаласы 5 не 7 баллдық болуы керек")
    return errs
