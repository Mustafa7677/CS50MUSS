# © 2026 AO17 командасы. All Rights Reserved.
"""AO17 Акциялар академиясы (бонус, Stock Market Basics): academy/stocks/index.html және 10 сабақ academy/stocks/s01..s10.html.

Акция деген не, IPO, биржа мен индекс, лицензиясы бар брокер арқылы сатып алудың жалпы жолы және алаяқтың белгілері, ордер мен шығын,
дивиденд, P/E, әртараптандыру, ұзақ және қысқа мерзім, инвестордың жоспары. Мазмұн - stocks_content.py; беттерді ортақ қозғалтқыш жасайды
(skillacad.py); құралдар - assets/js/stocks.js, стиль Трейдинг академиясымен ортақ (assets/css/trading.css). Компаниялар мен сандар шартты.
Брокерге сілтеме, тіркелу және нақты сауда жоқ. Дерек тек осы құрылғыда: localStorage «ao17:stocks». Бұл - білім беру, қаржылық кеңес емес.
"""
import html
import sys

import stocks_content as CC
import skillacad as SA

E = lambda s: html.escape(str(s), quote=True)  # noqa: E731
ID, KK, EN = "stocks", "Акциялар академиясы", "Stock Market Basics"
A1, A2 = "#93c5fd", "#1d4ed8"
ICON = ('<rect x="8" y="10" width="32" height="28" rx="3"/><path d="M8 18h32"/><path d="M14 32l6-6 5 4 9-9"/>'
        '<path d="M30 21h4v4"/>')
CARD = "Бонус: акция деген не, IPO, биржа мен индекс, брокер арқылы сатып алудың жалпы жолы, комиссия, дивиденд, P/E, әртараптандыру және ұзақ мерзімді инвестордың жоспары."
LEDE = ("Трейдинг академиясына бонус: ұзақ мерзімді инвестордың әліппесі. Акцияның не екенін, компаниялардың неге биржаға шығатынын, "
        "акцияның лицензиясы бар брокер арқылы қалай сатып алынатынын (жалпы түрде) және алаяқты қалай тану керегін білесің. Дивидендті, P/E-ді, "
        "әртараптандыру мен уақыттың әсерін құралдарда есептейсің. Компаниялар мен сандар шартты, брокерге сілтеме және нақты сауда жоқ. "
        "Бұл - білім беру, қаржылық кеңес емес.")
OUTCOME = ("Инвестордың бір беттік жоспары: мақсат пен мерзім, қаржы жастығы бөлек, акцияның үлесі, әртараптандыру, ай сайынғы тәртіп және "
           "нарық құлағандағы ереже; сонымен бірге брокердің лицензиясын тексеру мен алаяқты тану дағдысы.")
KEY = "ao17:stocks"
SCRIPTS = ("assets/js/stocks.js",)
EXTRA_STYLES = ("assets/css/trading.css",)
HOME_ANCHOR = "market-academies"
TOOLS = ("own", "market", "index", "broker", "fees", "div", "pe", "basket", "horizon", "iplan")
PACK = [
    ("own", "Үлес пен нарықтық құн есептелген", "s01"),
    ("broker", "8 ұсыныстың кемінде 7-еуінде алаяқ танылған", "s04"),
    ("div", "Дивидендті қайта салу мен жұмсау салыстырылған", "s06"),
    ("basket", "1 және 20 акциялы портфель салыстырылған", "s08"),
    ("horizon", "Мерзім мен шығын ықтималдығы модельде көрілген", "s09"),
    ("iplan", "Негізі дайын, ережесі нақты инвестор жоспары", "s10"),
]
PACK_TITLE = "Инвестордың бір беттік жоспары"
PACK_DONE = "отбасыңмен талқылауға болады; бұл қаржылық кеңес емес"
PACK_LEAD = "Бонус академияның қорытындысы: ұзақ мерзімге ойланған жоспар және алаяқтан қорғану. Тармақ құралда жұмыс жасалғанда өзі белгіленеді."
PLANNED = ["Облигация мен депозитке арналған бөлек сабақ", "Мұғалімге арналған сабақ жоспарлары", "Ағылшынша нұсқа"]
ROUTE_NOTE = ("Төрт кезең: акция деген не, қалай сатып алынады, қалай бағаланады, ұзақ мерзімді инвестор. Барлық сабақта бір оқиға жүреді - "
              "Дәурен, 18 жасқа толған студент, алғашқы жинағын ұзақ мерзімге қалай салу керегін біледі. Компаниялар («Дала Нан», «Көк Код») мен сандар шартты. "
              "Құралдардың нәтижесі сақталып, «Инвестордың бір беттік жоспарына» жиналады.")


def tool_data(tool):
    if tool == "market":
        return {"cases": [list(c) for c in CC.MARKET_CASES]}
    if tool == "index":
        return {"cos": [list(c) for c in CC.INDEX]}
    if tool == "broker":
        return {"cases": [[t, bad, flags, why] for t, bad, flags, why in CC.BROKER_CASES], "flags": CC.BROKER_FLAGS}
    if tool == "pe":
        return {"cos": [list(c) for c in CC.PE_EXAMPLE]}
    if tool == "iplan":
        return {"vague": CC.IPLAN_VAGUE}
    return None


def extra_html(pre):
    return f"""      <section class="acx-more tr-safe" aria-labelledby="h-safe"><h2 id="h-safe">Адал ескерту</h2>
        <p class="acx-gi">Бұл - білім беру, қаржылық кеңес емес. Акцияның бағасы түсуі мүмкін, өткен табыс болашаққа кепіл емес. Академияда брокерге сілтеме,
        тіркелу және нақты сауда жоқ. Нақты брокерлік шот - тек кәмелетке толғаннан кейін (не заң рұқсат еткен жолмен ата-анамен бірге), лицензиясы бар брокерде,
        лицензиясын реттеушінің ресми тізімінен тексергеннен кейін.</p></section>
      <section class="acx-more" aria-labelledby="h-next"><h2 id="h-next">Әрі қарай</h2>
        <p class="acx-gi">Тәуекелді өлшеу, позиция көлемі және трейдингтің психологиясы - <a href="{pre}academy/trading/index.html">Трейдинг академиясында</a>.
        Бюджет, қаржы жастығы және күрделі пайыз - <a href="{pre}academy/finance/index.html">Қаржылық сауаттылық академиясында</a>.</p></section>"""


SPEC = sys.modules[__name__]


def stats():
    return SA.stats(SPEC)


def validate():
    errs = SA.validate(SPEC)
    if len(CC.BROKER_CASES) != 8 or any(f not in CC.BROKER_FLAGS for c in CC.BROKER_CASES for f in c[2]):
        errs.append("stocks: брокердің 8 жағдайы, белгілері BROKER_FLAGS-та болуы керек")
    if any(bool(c[1]) != bool(c[2]) for c in CC.BROKER_CASES):
        errs.append("stocks: алаяқтық жағдайдың белгісі болуы керек, қалыптысында белгі жоқ")
    if len(CC.MARKET_CASES) != 6 or any(c[1] not in ("primary", "secondary") for c in CC.MARKET_CASES):
        errs.append("stocks: нарықтың 6 жағдайы, жауабы primary не secondary")
    if len(CC.INDEX) != 5 or len(CC.PE_EXAMPLE) != 3:
        errs.append("stocks: индекстің 5 компаниясы және P/E-дің 3 компаниясы керек")
    return errs
