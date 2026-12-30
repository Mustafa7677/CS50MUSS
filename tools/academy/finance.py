# © 2026 AO17 командасы. All Rights Reserved.
"""AO17 Қаржылық сауаттылық академиясы (Financial Literacy Academy): academy/finance/index.html және 12 сабақ academy/finance/f01..f12.html.

Мектеп оқушысының жеке қаржысы: мақсат, бюджет, ағып кететін ақша, қаржы жастығы, күрделі пайыз, инфляция, несие кестесі,
жылдық тиімді мөлшерлеме, алаяқтық, тәуекел, жалақы парағы және жеке қаржы жоспары. Ерекшелігі: есептер нақты формулалармен
браузерде жасалады (аннуитет, сараланған төлем, күрделі пайыз, Фишер теңдеуі, ішкі табыс нормасы, тұқымды Монте-Карло моделі), ал соңғы сабақтағы
жоспар алдыңғы құралдардың нәтижесін жинайды. Мазмұн - finance_content.py; беттерді ортақ қозғалтқыш жасайды (skillacad.py);
құралдар - assets/js/finance.js. Дерек тек осы құрылғыда: localStorage «ao17:finance». Мысалдағы сандар мен мөлшерлемелер шартты.
"""
import html
import sys

import finance_content as CC
import skillacad as SA

E = lambda s: html.escape(str(s), quote=True)  # noqa: E731
ID, KK, EN = "finance", "Қаржылық сауаттылық академиясы", "Financial Literacy Academy"
A1, A2 = "#bef264", "#4d7c0f"
ICON = ('<circle cx="19" cy="24" r="13"/><path d="M13 18h12M13 22h12M19 22v10"/>'
        '<path d="M37 36V14M32 19l5-5 5 5"/>')
CARD = "Қаржылық мақсат, бюджет, ағып кететін ақша, қаржы жастығы, күрделі пайыз, инфляция, несие, тиімді мөлшерлеме, алаяқтық, тәуекел, жалақы парағы және жеке қаржы жоспары."
LEDE = ("Ақшаны санауды ғана емес, ол туралы шешім қабылдауды үйрететін академия. Тілекті мақсатқа, табысты бюджетке айналдырасың, ағып кететін ақшаны табасың, "
        "қаржы жастығын құрасың, несиенің нақты бағасын есептейсің және алаяқтың тәсілін танисың. "
        "Күрделі пайыз, несие кестесі, инфляция мен тиімді мөлшерлеме құралдарда нақты формулалармен есептеледі.")
OUTCOME = ("Жеке қаржы жоспары: сомасы мен мерзімі бар мақсат, теңгерілген бюджет, қаржы жастығының жоспары, тиімді мөлшерлемемен салыстырылған несие ұсыныстары, "
           "алаяқтықтың белгілерін тану және өзіңе берген үш ереже. Бір бетке сыяды, отбасыңмен талқылауға дайын.")
KEY = "ao17:finance"
SCRIPTS = ("assets/js/finance.js",)
EXTRA_STYLES = ("assets/css/finance.css",)
TOOLS = ("goal", "budget", "leak", "cushion", "compound", "inflation", "loan", "apr", "scam", "risk", "payslip", "plan")
PACK = [
    ("goal", "Сомасы мен мерзімі бар мақсат, айлық жарнасы есептелген", "f01"),
    ("budget", "Теңгерілген бюджет: кемінде 5 жол, жинақ бар", "f02"),
    ("cushion", "Қаржы жастығының сомасы мен мерзімі", "f04"),
    ("apr", "Екі несие ұсынысы тиімді мөлшерлемемен салыстырылған", "f08"),
    ("scam", "Алаяқтықтың 8 жағдайының кемінде 7-еуі дұрыс танылған", "f09"),
    ("plan", "Үш ережесі бар жеке қаржы жоспары", "f12"),
]
PACK_TITLE = "Жеке қаржы жоспары"
PACK_DONE = "отбасыңмен талқылауға болады"
PACK_LEAD = "Академияның қорытынды жобасы: өз ақшаңның бір беттік жоспары. Тармақ құралда жұмыс жасалғанда өзі белгіленеді."
PLANNED = ["Отбасылық бюджетке арналған бөлек нұсқа", "Мұғалімге арналған сабақ жоспарлары", "Қаржылық сауаттылық олимпиадасына дайындық жинағы", "Ағылшынша нұсқа"]
ROUTE_NOTE = ("Төрт кезең: бюджет, жинақ, несие және қауіпсіздік, болашақ. Барлық сабақта бір оқиға жүреді - Ержан, 11-сынып оқушысы, кафеде жұмыс істеп, "
              "ноутбукке жинайды (мысалдағы сандар мен мөлшерлемелер шартты). Мақсатың, бюджетің, жастығың мен несие салыстыруың сақталып, 12-сабақтағы жоспарға жиналады.")


def tool_data(tool):
    if tool == "budget":
        return {"baskets": [list(b) for b in CC.BASKETS], "example": [list(r) for r in CC.BUDGET_EXAMPLE]}
    if tool == "scam":
        return {"cases": [list(c) for c in CC.SCAMS], "flags": CC.SCAM_FLAGS, "words": CC.FLAG_WORDS}
    if tool == "risk":
        return {"assets": [list(a) for a in CC.ASSETS]}
    if tool == "payslip":
        return {"def": CC.PAYSLIP}
    if tool == "plan":
        return {"vague": CC.RULE_VAGUE}
    return None


def extra_html(pre):
    return f"""      <section class="acx-more" aria-labelledby="h-next"><h2 id="h-next">Қаржыны неге қолданасың</h2>
        <p class="acx-gi">Жеке бюджеттен кейін стартаптың бюджеті мен runway-і - <a href="{pre}academy/business/index.html">Бизнес мектебінде</a>,
        алғашқы табыс пен фриланс - <a href="{pre}academy/career/index.html">Мансап академиясында</a>. Пайыз бен ықтималдықтың математикасы - <a href="{pre}math/index.html">Математика</a> бөлімінде,
        ал алаяқтықтан цифрлық қорғаныс - <a href="{pre}academy/security/index.html">Киберқауіпсіздік академиясында</a>.</p></section>"""


SPEC = sys.modules[__name__]


def stats():
    return SA.stats(SPEC)


def validate():
    errs = SA.validate(SPEC)
    if [b[0] for b in CC.BASKETS] != ["need", "want", "save"] or sum(b[2] for b in CC.BASKETS) != 100:
        errs.append("finance: бюджеттің үш себеті 50/30/20 болуы керек")
    if any(r[2] not in ("need", "want", "save") for r in CC.BUDGET_EXAMPLE):
        errs.append("finance: бюджеттің мысалында белгісіз себет бар")
    if len(CC.SCAMS) != 8 or not any(not c[1] for c in CC.SCAMS) or any(f not in CC.SCAM_FLAGS for c in CC.SCAMS for f in c[2]):
        errs.append("finance: алаяқтықтың 8 жағдайы (қалыпты жағдай да бар) және белгілері сәйкес болуы керек")
    if any(c[1] and not c[2] for c in CC.SCAMS):
        errs.append("finance: алаяқтық жағдайында кемінде бір белгі болуы керек")
    if set(CC.FLAG_WORDS) - set(CC.SCAM_FLAGS):
        errs.append("finance: хабарламаны тексеретін сөздердің белгісі жоқ")
    if [a[0] for a in CC.ASSETS] != ["dep", "bond", "stock"] or any(a[3] < 0 for a in CC.ASSETS):
        errs.append("finance: портфель моделінің үш құралы өзгерді (JS-пен сәйкестендір)")
    return errs
