# © 2026 AO17 командасы. All Rights Reserved.
"""AO17 Трейдинг академиясы (Trading Academy): academy/trading/index.html, 16 сабақ academy/trading/t01..t16.html және
academy/trading/game.html (Нарық ойыны, толық экран).

Трейдингті нөлден: нарық, стакан, ордер түрлері, шам, таймфрейм мен тренд, деңгейлер, индикаторлар (SMA, RSI, ATR), шығындар,
R:R мен күтім, позиция көлемі, құлдырау мен иін, психология, сауда жоспары, нарық ойыны (6 миссия) және журналдың талдауы.
Мазмұн - trading_content.py; беттерді ортақ қозғалтқыш жасайды (skillacad.py); құралдар - assets/js/trading.js.
Баға деректері жасанды (тұқымды модель), ақша - ойын ақшасы. Брокерге сілтеме, тіркелу және нақты сауда жоқ.
Дерек тек осы құрылғыда: localStorage «ao17:trading». Бұл - білім беру, қаржылық кеңес емес.
"""
import html
import json
import sys

import trading_content as CC
import skillacad as SA

E = lambda s: html.escape(str(s), quote=True)  # noqa: E731
ID, KK, EN = "trading", "Трейдинг академиясы", "Trading Academy"
A1, A2 = "#5eead4", "#0f766e"
ICON = ('<path d="M8 38h32"/><path d="M13 30v-8M13 26h0"/><rect x="10.5" y="22" width="5" height="8" rx="1"/>'
        '<path d="M22 32v-14"/><rect x="19.5" y="20" width="5" height="9" rx="1"/>'
        '<path d="M31 24V8"/><rect x="28.5" y="11" width="5" height="9" rx="1"/><path d="M36 14l4-4 2 2"/>')
CARD = "Трейдинг нөлден: стакан, ордерлер, шам, тренд, индикаторлар, тәуекел, позиция көлемі, психология және ойын ақшасымен 6 миссиялы нарық ойыны."
LEDE = ("Трейдингті «тез байыту» ретінде емес, тәуекелі өлшенетін қиын кәсіп ретінде үйрететін академия. Стаканды, ордерлерді және графикті оқисың, "
        "шығынды, позиция көлемін және құлдырауды есептейсің, жиі қателерді танисың. Практика - жасанды нарықтағы ойын: ақша - ойын ақшасы, "
        "баға - модельмен жасалған, нақты сауда және брокерге сілтеме жоқ. Бұл - білім беру, қаржылық кеңес емес.")
OUTCOME = ("Трейдердің дайындық паспорты: артықшылық пен шығынды түсіну, позиция көлемінің есебі, құлдыраудың симуляциясы, психологиялық қателерді тану, "
           "бір беттік сауда жоспары және нарық ойынының кемінде төрт миссиясы.")
KEY = "ao17:trading"
SCRIPTS = ("assets/js/trading.js",)
EXTRA_STYLES = ("assets/css/trading.css",)
HOME_ANCHOR = "market-academies"
TOOLS = ("edge", "book", "candle", "trend", "levels", "ind", "vol", "costs", "rr", "size", "ruin", "bias", "plan", "game", "review")
PACK = [
    ("edge", "Артықшылықсыз сауданың нәтижесі симуляторда көрілген", "t01"),
    ("size", "Позиция көлемі 1% ережесімен есептелген", "t11"),
    ("ruin", "1% және одан үлкен тәуекелдің құлдырауы салыстырылған", "t12"),
    ("bias", "Психологиялық қателердің 8 жағдайының кемінде 7-еуі танылған", "t13"),
    ("plan", "Ережелері нақты сауда жоспары", "t14"),
    ("game", "Нарық ойынының кемінде 4 миссиясы орындалған", "t15"),
]
PACK_TITLE = "Трейдердің дайындық паспорты"
PACK_DONE = "негізгі тәртіп меңгерілді, бірақ бұл нақты саудаға кепіл емес"
PACK_LEAD = "Академияның қорытындысы: «тез байыту» емес, тәуекелді өлшеу мен тәртіп. Тармақ құралда жұмыс жасалғанда өзі белгіленеді."
PLANNED = ["Нарық ойынының жаңа миссиялары (тренд пен жаңалық сценарийлері)", "Мұғалімге арналған сабақ жоспарлары", "Ағылшынша нұсқа"]
ROUTE_NOTE = ("Төрт кезең: нарық негіздері, график оқу, тәуекелді басқару, психология және практика. Барлық сабақта бір оқиға жүреді - Әлия, 1-курс студенті, "
              "трейдинг туралы видео көріп, «тез байыймын» деп ойлаған. Мысалдағы актив (SIM-1) мен бағалар жасанды. "
              "Құралдардың нәтижесі сақталып, «Трейдердің дайындық паспортына» жиналады.")


def tool_data(tool):
    if tool == "book":
        return {"bids": [list(x) for x in CC.BOOK["bids"]], "asks": [list(x) for x in CC.BOOK["asks"]]}
    if tool == "trend":
        return {"rounds": [list(x) for x in CC.TREND_ROUNDS]}
    if tool == "bias":
        return {"cases": [list(c) for c in CC.BIAS_CASES], "biases": CC.BIASES}
    if tool == "plan":
        return {"vague": CC.PLAN_VAGUE}
    if tool in ("game", "review"):
        return {"missions": CC.MISSIONS, "game": CC.GAME}
    return None


def extra_html(pre):
    return f"""      <section class="acx-more tr-safe" aria-labelledby="h-safe"><h2 id="h-safe">Адал ескерту</h2>
        <p class="acx-gi">Бұл - білім беру, қаржылық кеңес емес. Жеке трейдерлердің көбі ақша жоғалтады: Еуропалық одақтың реттеушісі ESMA-ның
        2018 жылғы дерегінше, CFD-мен (баға айырмасына келісімшарт) сауда жасайтын жеке клиент шоттарының 74-89%-ы шығында. Ойындағы нәтиже нақты нарықтағы нәтижені болжамайды:
        баға жасанды, ақша - ойын ақшасы. Академияда брокерге сілтеме, тіркелу және нақты ақшамен сауда жоқ. Нақты ақшамен сауда - тек кәмелетке толғаннан кейін,
        лицензиясы бар брокер арқылы және жоғалтуға дайын ақшамен.</p>
        <p class="acx-gi"><a class="btn gold" href="game.html">Нарық ойынын ашу</a></p></section>
      <section class="acx-more" aria-labelledby="h-next"><h2 id="h-next">Әрі қарай</h2>
        <p class="acx-gi">Ұзақ мерзімді инвестиция, акция мен дивиденд - <a href="{pre}academy/stocks/index.html">Акциялар академиясында (бонус)</a>.
        Бюджет, қаржы жастығы және алаяқтықтан қорғану - <a href="{pre}academy/finance/index.html">Қаржылық сауаттылық академиясында</a>,
        ықтималдық пен статистика - <a href="{pre}math/index.html">Математика</a> бөлімінде.</p></section>"""


def game_html(page):
    """academy/trading/game.html: нарық ойыны толық бетте (сабақтың құралымен бірдей, trading.js T.game)."""
    rel = f"academy/{ID}/game.html"
    pre = "../../"
    data = json.dumps(tool_data("game"), ensure_ascii=False).replace("</", "<\\/")
    body = f"""  <div class="layout single">
    <article class="content mk tr-gamepage" id="main" data-mk-key="{KEY}" style="--a:{A1};--a2:{A2}">
      <p class="ac-crumb"><a href="{pre}index.html#{HOME_ANCHOR}">Академиялар</a> / <a href="index.html">{E(KK)}</a> / Нарық ойыны</p>
      <header class="mk-hero">
        <h1>Нарық ойыны</h1>
        <p class="mk-en" lang="en">Market Game: Trading Simulator</p>
        <p class="mk-goal">Алты миссия: алғашқы мәміле, стоп-лосс, 1% ережесі, құлау нарығы, флэт тұзағы және толық сессия. Ақша - ойын ақшасы (1 000 000), баға - жасанды, иін жоқ.
        Ереженің түсіндірмесі - <a href="t15.html">15-сабақта</a>, журналдың талдауы - <a href="t16.html">16-сабақта</a>.</p>
        <p class="tr-honest">Бұл - білім беру, қаржылық кеңес емес. Ойындағы нәтиже нақты нарықтағы нәтижені болжамайды.</p>
      </header>
      <section class="mk-tool" id="tool" aria-labelledby="h-tool"><h2 id="h-tool" class="sr-only">Ойын</h2>
        <div class="mk-app" data-tool="game"><p class="mk-nojs">Ойын JavaScript қосулы болғанда жұмыс істейді.</p></div>
      </section>
    </article>
  </div>
  <script type="application/json" id="mk-data">{data}</script>"""
    desc = "AO17 Трейдинг академиясының нарық ойыны: ойын ақшасымен жасанды нарықта алты миссия, стоп-лосс, позиция көлемі және тәуекел ережелері. Нақты сауда жоқ."
    return rel, page(rel, f"Нарық ойыны · {KK}", desc, body, scripts=SA._scripts(SPEC), styles=SA._styles(SPEC))


SPEC = sys.modules[__name__]


def stats():
    return SA.stats(SPEC)


def validate():
    errs = SA.validate(SPEC)
    if len(CC.BIAS_CASES) != 8 or any(c[1] not in CC.BIASES for c in CC.BIAS_CASES):
        errs.append("trading: психологияның 8 жағдайы, жауабы BIASES-те болуы керек")
    if [m["id"] for m in CC.MISSIONS] != [f"m{i}" for i in range(1, 7)]:
        errs.append("trading: нарық ойынының 6 миссиясы m1..m6 (JS missionCheck-пен сәйкестендір)")
    if any(m["regime"] not in ("up", "down", "flat", "crash", "mixed") for m in CC.MISSIONS):
        errs.append("trading: миссияның режимі белгісіз")
    b, a = CC.BOOK["bids"], CC.BOOK["asks"]
    if [p for p, _ in b] != sorted((p for p, _ in b), reverse=True) or [p for p, _ in a] != sorted(p for p, _ in a) or b[0][0] >= a[0][0]:
        errs.append("trading: стакан ретсіз (bid кемиді, ask өседі, bid < ask)")
    if any(r not in ("up", "down", "flat") for _, r in CC.TREND_ROUNDS):
        errs.append("trading: тренд жаттығуының режимі белгісіз")
    return errs
