# © 2026 AO17 командасы. All Rights Reserved.
"""AO17 Әлемдік нарық академиясы (Global Academy): academy/global/index.html және 12 сабақ academy/global/g01..g12.html.

Әлемдік нарыққа шығудың төрт жолы: халықаралық компанияда қашықтан жұмыс, фриланс, өз өнімің және шетелде оқу.
Түсіндірме қазақша, үлгілер ағылшынша. Мазмұн - global_content.py; беттерді ортақ қозғалтқыш жасайды (skillacad.py);
құралдар - assets/js/global.js. Прогресс пен құралдардың деректері тек осы құрылғыда: localStorage «ao17:global».
Модуль атауындағы астын сызу Python-ның `global` кілт сөзімен қақтығыспау үшін.
"""
import html
import sys

import global_content as CC
import skillacad as SA

E = lambda s: html.escape(str(s), quote=True)  # noqa: E731
ID, KK, EN = "global", "Әлемдік нарық академиясы", "Global Academy"
A1, A2 = "#7dd3fc", "#0369a1"
ICON = ('<circle cx="24" cy="24" r="15"/><ellipse cx="24" cy="24" rx="6.5" ry="15"/><path d="M9.5 24h29M12 16h24M12 32h24"/>'
        '<path d="M36 6.5l4.5 1-1 4.5"/><path d="M40.3 7.6A21 21 0 0 0 31 4.2"/>')
CARD = "Халықаралық түйіндеме, ағылшынша хат, уақыт белдеулері, фриланс, доллармен баға, шарт, локализация, шетелде оқу және ағылшынша сұхбат."
LEDE = ("Үйренгеніңді әлемдік нарыққа шығаруға арналған академия. Төрт жолдың өзіңе лайығын таңдайсың: халықаралық компанияда қашықтан жұмыс, фриланс, "
        "өз өнімің не шетелде оқу. Түсіндірме қазақша, ал түйіндеме, хат, ұсыныс және сұхбат - ағылшынша.")
OUTCOME = ("Әлемдік нарыққа дайын пакет: ағылшынша түйіндеме, LinkedIn тақырыбы мен «About» мәтіні, фриланс ұсынысы, долларлық мөлшерлеме, "
           "шарттың тізімі және ағылшынша сұхбат жаттығулары.")
KEY = "ao17:global"
SCRIPTS = ("assets/js/global.js",)
TOOLS = ("route", "tz", "email", "resume", "headline", "culture", "proposal", "usd", "contract", "i18n", "sop", "iv")
PACK = [
    ("resume", "Ағылшынша түйіндеме (кемінде 7 / 8)", "g04"),
    ("headline", "LinkedIn тақырыбы мен «About» мәтіні", "g05"),
    ("proposal", "Фриланс ұсынысы (кемінде 5 / 6)", "g07"),
    ("usd", "Долларлық мөлшерлеме есептелген", "g08"),
    ("contract", "Шарттың тізімі (кемінде 8 / 10)", "g09"),
    ("iv", "Ағылшынша сұхбатта бес жаттығу", "g12"),
]
PACK_TITLE = "Әлемдік нарыққа дайын пакет"
PACK_DONE = "халықаралық өтінім беруге болады"
PACK_LEAD = "Академияның қорытынды жобасы: шетелдік жұмыс берушіге не клиентке шығар алдында керек құжаттар мен дайындық. Тармақ құралда жұмыс жасалғанда өзі белгіленеді."
PLANNED = ["Шетелдік маманмен сынақ сұхбаты", "Халықаралық жобада тағылымдама", "Ағылшынша түйіндемені ментордың тексеруі", "Шетелде оқуға өтінімнің кеңесі"]
ROUTE_NOTE = ("Төрт кезең: карта, профиль, табыс, әлемге шығу. Барлық сабақта бір кейіпкер жүреді - Айгерім, Python мен деректерді үйренген түлек. "
              "Мысалдағы сандар шартты; салық, төлем, виза мен стипендия талаптарын ресми дереккөзден тексер.")


def tool_data(tool):
    if tool == "route":
        return {"paths": CC.PATHS, "q": CC.ROUTE_Q, "titles": {L["id"]: L["kk"] for L in CC.LESSONS}}
    if tool == "tz":
        return {"tz": CC.TZ}
    if tool == "email":
        return {"types": CC.EMAILS}
    if tool == "resume":
        return {"verbs": CC.VERBS}
    if tool == "culture":
        return {"sc": CC.CULTURE}
    if tool == "contract":
        return {"cl": CC.CLAUSES}
    if tool == "sop":
        return {"sec": CC.SOP, "cliche": CC.CLICHES}
    if tool == "iv":
        return {"q": CC.IV}
    return None


def extra_html(pre):
    return f"""      <section class="acx-more" aria-labelledby="h-next"><h2 id="h-next">Әлемге не апарасың</h2>
        <p class="acx-gi">Халықаралық жұмыс берушіге көрінетін нәтиже керек: <a href="{pre}academy/software/index.html">бағдарламалық инженерия</a>, <a href="{pre}academy/data/index.html">деректер</a>
        не <a href="{pre}academy/ai/index.html">жасанды интеллект</a> академиясындағы жобаң. Ағылшын тілін <a href="{pre}en/index.html">English Academy</a> мен <a href="{pre}academy/ielts/index.html">IELTS</a> бөлімінде,
        түйіндемені <a href="{pre}academy/career/index.html">Мансап академиясында</a>, өз өнімің мен қаржыны <a href="{pre}academy/business/index.html">Бизнес мектебінде</a> дайында.</p></section>"""


SPEC = sys.modules[__name__]


def stats():
    return SA.stats(SPEC)


def validate():
    errs = SA.validate(SPEC)
    if len(CC.CLAUSES) != 10 or len({c[0] for c in CC.CLAUSES}) != 10:
        errs.append("global: шартта он бірегей тармақ болуы керек")
    if any(len(o) != len(CC.PATHS) for _, o in CC.ROUTE_Q):
        errs.append("global: жол сұрағының жауабы жол санына тең болуы керек")
    if any(not 0 <= a < len(o) for _, o, a, _ in CC.CULTURE):
        errs.append("global: жағдаяттың дұрыс жауабы тізімнен тыс")
    for _, _, ls in CC.PATHS:
        if any(x not in {L["id"] for L in CC.LESSONS} for x in ls):
            errs.append("global: жолдың сабағы жоқ")
    return errs
