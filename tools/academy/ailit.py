# © 2026 AO17 командасы. All Rights Reserved.
"""AO17 ЖИ сауаттылығы академиясы (AI Literacy Academy, 1-11 сынып): academy/ailit/index.html және 9 сабақ academy/ailit/a01..a09.html.

Мектептің үш жас кезеңіне сай: 1-4 сынып (ЖИ айналамызда, цифрлық қауіпсіздік, машинаның мысалдан үйренуі), 5-9 сынып (промпт,
ЖИ жауабын тексеру, академиялық адалдық), 10-11 сынып (нейрон, жақын көршімен жіктеу, қолданбалы криптография). Әр сабақта
мұғалімге 45 минуттық сабақтың жоспары бар. Мазмұн - ailit_content.py; беттерді ортақ қозғалтқыш жасайды (skillacad.py);
құралдар - assets/js/ailit.js. Құралдар ешбір ЖИ қызметіне жүгінбейді: ереже мен формула браузерде. Дерек тек осы құрылғыда: localStorage «ao17:ailit».
"""
import html
import sys

import ailit_content as CC
import skillacad as SA

E = lambda s: html.escape(str(s), quote=True)  # noqa: E731
ID, KK, EN = "ailit", "ЖИ сауаттылығы академиясы", "AI Literacy Academy"
A1, A2 = "#5eead4", "#0f766e"
ICON = ('<rect x="10" y="12" width="28" height="22" rx="5"/><circle cx="19" cy="23" r="2.5"/><circle cx="29" cy="23" r="2.5"/>'
        '<path d="M24 12V6M20 40h8M24 34v6"/>')
CARD = "1-11 сыныпқа: ЖИ деген не, цифрлық қауіпсіздік, машинаның үйренуі, промпт, ЖИ жауабын тексеру, академиялық адалдық, нейрон, жақын көрші және криптография."
LEDE = ("1-11 сыныпқа арналған жасанды интеллект сауаттылығы: бастауыштағы «ЖИ ме, жоқ па?» ойынынан 11-сыныптағы нейрон мен шифрға дейін үш кезең. "
        "Оқушы ЖИ-ді қауіпсіз әрі адал пайдалануды, жауабын тексеруді үйренеді және оның іштей қалай жұмыс істейтінін құралдан көреді. "
        "Әр сабақта мұғалімге 45 минуттық дайын жоспар бар, ал құралдар ешқандай ЖИ қызметіне жүгінбейді.")
OUTCOME = ("ЖИ сауаттылығының паспорты: ЖИ-ді жай бағдарламадан ажырату, жеке деректі қорғау, нақты промпт жазу, деректі тексеру, ЖИ-дің көмегін ашық көрсету, "
           "нейронды үйрету және хабарды шифрлау. Нәтижені оқушы да, мұғалім де бір парақтан көреді.")
KEY = "ao17:ailit"
SCRIPTS = ("assets/js/ailit.js",)
EXTRA_STYLES = ("assets/css/ailit.css",)
TOOLS = ("spot", "safe", "teach", "prompt", "verify", "honest", "neuron", "knn", "cipher")
PACK = [
    ("spot", "«ЖИ ме, жоқ па?»: 8 жағдайдың кемінде 7-еуі дұрыс", "a01"),
    ("safe", "«Қауіпсіз бе?»: 8 жағдайдың кемінде 7-еуі дұрыс", "a02"),
    ("prompt", "Бес бөлігі бар промпт", "a04"),
    ("verify", "8 деректің кемінде 7-еуі дұрыс тексерілген", "a05"),
    ("honest", "Ашықтық жазбасы бар адалдық тесті", "a06"),
    ("neuron", "Нейрон ЖӘНЕ не НЕМЕСЕ амалына үйретілген", "a07"),
    ("cipher", "Хабар шифрланған және кілтсіз бұзылған", "a09"),
]
PACK_TITLE = "ЖИ сауаттылығының паспорты"
PACK_DONE = "мұғаліміңе көрсетуге болады"
PACK_LEAD = "Академияның қорытындысы: ЖИ-ді қауіпсіз, адал әрі түсініп пайдаланатыныңның дәлелі. Құралда жұмысты бітірсең, тармақ өзі белгіленеді."
PLANNED = ["Әр сыныпқа бөлек сабақ кестесі (1-ден 11-ге дейін)", "Ата-анаға арналған қысқа нұсқа", "Орысша және ағылшынша нұсқа", "Мұғалімге арналған бағалау рубрикасы"]
ROUTE_NOTE = ("Үш кезең мектептің жасына сай: 1-4, 5-9 және 10-11 сынып. Кез келген кезеңнен бастауға болады. Әр сабақтың соңында мұғалімге "
              "45 минуттық жоспар бар, сондықтан сабақты компьютер сыныбында да, бір проектормен де өткізуге болады.")


def tool_data(tool):
    if tool == "spot":
        return {"cases": [list(c) for c in CC.SPOT], "yes": "ЖИ бар", "no": "ЖИ жоқ"}
    if tool == "safe":
        return {"cases": [list(c) for c in CC.SAFE], "yes": "Қауіпсіз", "no": "Қауіпті"}
    if tool == "verify":
        return {"cases": [list(c) for c in CC.VERIFY], "yes": "Рас", "no": "Қате"}
    if tool == "honest":
        return {"cases": [list(c) for c in CC.HONEST], "yes": "Адал", "no": "Адал емес"}
    if tool == "teach":
        return {"items": [list(f) for f in CC.FRUITS]}
    if tool == "prompt":
        return {"parts": [list(p) for p in CC.PROMPT_PARTS]}
    if tool == "knn":
        return {"points": [list(p) for p in CC.KNN_POINTS]}
    if tool == "cipher":
        return {"abc": CC.KZ_ABC}
    return None


def extra_html(pre):
    return f"""      <section class="acx-more" aria-labelledby="h-next"><h2 id="h-next">Әрі қарай</h2>
        <p class="acx-gi">Нейрондық желі мен модельдер тереңірек - <a href="{pre}academy/ai/index.html">ЖИ академиясында</a>, деректі қорғау -
        <a href="{pre}academy/security/index.html">Киберқауіпсіздік академиясында</a>. Сыныппен өткізгің келсе, оқушылардың прогресі
        <a href="{pre}teacher.html">Мұғалім кабинетінде</a> көрінеді.</p></section>"""


SPEC = sys.modules[__name__]


def stats():
    return SA.stats(SPEC)


def validate():
    errs = SA.validate(SPEC)
    for name in ("SPOT", "SAFE", "VERIFY", "HONEST"):
        cs = getattr(CC, name)
        if len(cs) != 8 or all(c[1] for c in cs) or not any(c[1] for c in cs):
            errs.append(f"ailit: {name} - 8 жағдай, екі жауап та кездесуі керек")
    if len(CC.KZ_ABC) != 42 or len(set(CC.KZ_ABC)) != 42:
        errs.append("ailit: қазақ әліпбиі 42 әріп болуы керек")
    if {f[3] for f in CC.FRUITS} != {"жеміс", "көкөніс"} or any(not (1 <= f[1] <= 10 and 1 <= f[2] <= 10) for f in CC.FRUITS):
        errs.append("ailit: «Машинаны үйрет» дерегі қате")
    if [p[0] for p in CC.PROMPT_PARTS] != ["role", "task", "context", "format", "check"]:
        errs.append("ailit: промпттың бес бөлігі өзгерді (JS-пен сәйкестендір)")
    for L in CC.LESSONS:
        if not L["body"][-1][0].startswith("Мұғалімге"):
            errs.append(f"ailit {L['id']}: соңғы бөлім мұғалімнің сабақ жоспары болуы керек")
    return errs
