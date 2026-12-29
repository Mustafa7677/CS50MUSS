# © 2026 AO17 командасы. All Rights Reserved.
"""AO17 Бизнес мектебі (Business School): academy/business/index.html және 12 сабақ academy/business/b01..b12.html.

Идеядан іске қосуға дейін: мәселе, клиентпен сұхбат, құндылық, Lean Canvas, баға, бірлік экономикасы, MVP, воронка,
арналар, қаржы жоспары, питч, команда. Мазмұн - business_content.py; беттерді ортақ қозғалтқыш жасайды (skillacad.py);
құралдар - assets/js/business.js (қозғалтқыш assets/js/career.js оларды тіркеп, іске қосады).
Прогресс пен құралдардың деректері тек осы құрылғыда: localStorage «ao17:business».
"""
import html
import sys

import academies as AC
import business_content as CC
import skillacad as SA

E = lambda s: html.escape(str(s), quote=True)  # noqa: E731
ID, KK, EN = "business", "Бизнес мектебі", "Business School"
A1, A2 = "#fcd34d", "#b45309"
ICON = ('<path d="M8 38h32"/><rect x="11" y="26" width="6" height="12" rx="1"/><rect x="21" y="19" width="6" height="19" rx="1"/>'
        '<rect x="31" y="11" width="6" height="27" rx="1"/><path d="M10 20l9-7 7 4 12-9"/><path d="M33 8h5v5"/>')
CARD = "Идеядан іске қосуға дейін: клиентпен сұхбат, Lean Canvas, баға, бірлік экономикасы, MVP, қаржы жоспары және питч. Әр сабақта бір есептеуіш не құрастырушы."
LEDE = ("Өз ісіңді бастауға арналған практикалық мектеп. Мәселені табасың, клиентпен сөйлесіп тексересің, бизнес-модельді бір бетке сыйғызасың, "
        "бағаны және бір клиенттің экономикасын есептейсің, ең шағын өнімді жоспарлайсың, қаржы жоспары мен питчті дайындайсың.")
OUTCOME = ("Іске қосуға дайын пакет: мәселенің сипаттамасы, он клиентпен сұхбат журналы, толық Lean Canvas, бірлік экономикасы, "
           "24 айлық қаржы жоспары және он слайдтық питч.")
KEY = "ao17:business"
SCRIPTS = ("assets/js/business.js",)
TOOLS = ("problem", "cust", "vp", "canvas", "price", "unit", "mvp", "funnel", "channels", "runway", "pitch", "equity")
PACK = [
    ("problem", "Мәселенің сипаттамасы (кемінде 4 / 5)", "b01"),
    ("cust", "Он клиентпен сұхбат журналы", "b02"),
    ("canvas", "Толық Lean Canvas (9 / 9)", "b04"),
    ("unit", "Бірлік экономикасы есептелген", "b06"),
    ("runway", "24 айлық қаржы жоспары", "b10"),
    ("pitch", "Питчтің он слайды (кемінде 8 толық)", "b11"),
]
PACK_TITLE = "Іске қосуға дайын пакет"
PACK_DONE = "жобаны көрсетуге болады"
PACK_LEAD = "Мектептің қорытынды жобасы: инвесторға, жюриге не серіктеске көрсетуге болатын құжаттар. Тармақ құралда жұмыс жасалғанда өзі белгіленеді."
PLANNED = ["Тәжірибелі кәсіпкермен питч-сессия", "Командалардың демо-күні", "Бухгалтерия мен құжат айналымының негіздері", "Ағылшынша питч"]
ROUTE_NOTE = ("Төрт кезең, ретімен: әр сабақ алдыңғысының нәтижесіне сүйенеді. Барлық сабақта бір мысал жүреді - «Асхана-бот», "
              "оқушылар командасының мектеп асханасына алдын ала тапсырыс беру сервисі. Мысалдағы сандар шартты.")


def tool_data(tool):
    if tool == "cust":
        return {"script": CC.INTERVIEW}
    if tool == "canvas":
        return {"cells": CC.CANVAS}
    if tool == "channels":
        return {"ch": CC.CHANNELS}
    if tool == "pitch":
        return {"slides": CC.PITCH}
    return None


def extra_html(pre):
    return f"""      <section class="acx-more" aria-labelledby="h-next"><h2 id="h-next">Өнімді кім жасайды</h2>
        <p class="acx-gi">Идеяны өнімге айналдыру үшін технология академиялары көмектеседі: <a href="{pre}academy/software/index.html">бағдарламалық инженерия</a> (веб пен бот),
        <a href="{pre}academy/data/index.html">деректер</a> (метрика мен талдау), <a href="{pre}academy/ai/index.html">жасанды интеллект</a>. Жобаңды портфолиоға қосып, жұмыс іздегің келсе -
        <a href="{pre}academy/career/index.html">Мансап академиясы</a>.</p></section>"""


SPEC = sys.modules[__name__]


def stats():
    return SA.stats(SPEC)


def validate():
    errs = SA.validate(SPEC)
    keys = [k for k, _, _ in CC.CANVAS]
    if len(keys) != 9 or len(set(keys)) != 9:
        errs.append("бизнес: Lean Canvas тоғыз ұяшық болуы керек")
    if len(CC.PITCH) != 10:
        errs.append("бизнес: питч он слайд болуы керек")
    return errs
