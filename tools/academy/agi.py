# © 2026 AO17 командасы. All Rights Reserved.
"""AO17 AI Research & AGI академиясы: academy/agi/index.html және 8 сабақ: 1-модуль academy/agi/a01..a04.html,
2-модуль a05..a06.html (agi_m2.py: биграмма тілдік моделі, артық үйрену және адал бағалау),
3-модуль a07..a08.html (agi_m3.py: күшейтпелі оқыту, мәнді итерациялау және көп қолды бандит).

Болашақ академиялары тобы (academies.future_academies). Модельді қолданушыны емес, зерттеушіні дайындайды: градиенттік түсу,
нейрон желісінің шешім шекарасы мен жалпылауы, attention механизмі және зерттеушінің тәртібі (seed, дерек ағуы, адал талап, AGI).
Барлық зертхана браузерде есептейді: нейрон желісі де, attention да. Мазмұн - agi_content.py; құралдар - assets/js/agi.js.
Прогресс пен құралдардың деректері тек осы құрылғыда: localStorage «ao17:agi».
"""
import sys

import agi_content as CC
import skillacad as SA
import agi_m2 as M2
import agi_m3 as M3

ID, KK, EN = "agi", "AI Research және AGI академиясы", "AI Research & AGI Academy"
A1, A2 = "#c4b5fd", "#5b21b6"
ICON = ('<circle cx="12" cy="14" r="3"/><circle cx="12" cy="34" r="3"/><circle cx="24" cy="10" r="3"/><circle cx="24" cy="24" r="3"/>'
        '<circle cx="24" cy="38" r="3"/><circle cx="36" cy="24" r="4"/><path d="M15 14l6-3M15 14l6 9M15 34l6-9M15 34l6 3M27 10l6 12M27 24h5M27 38l6-12"/>')
CARD = "Модель қалай үйренеді: градиенттік түсу, браузерде үйренетін нейрон желісі, attention механизмі және зерттеушінің тәртібі. AGI туралы адал."
LEDE = ("Жасанды интеллектті қолданып қана қоймай, оның ішін түсінетін және жаңа әдісті тексеретін зерттеушіні дайындайтын академия. "
        "Әр сабақта модельді өз қолыңмен үйретесің не есептейсің: градиенттік түсу, шешім шекарасы, attention. Соңында зерттеушінің "
        "басты дағдысы: тәжірибе нәтижесінен деректер қолдайтын қорытындыны ғана шығару. AGI - әлі жасалмаған зерттеу мақсаты, сабақта солай айтылады.")
OUTCOME = ("1-модульдің соңында: оқу жылдамдығы мен масштабтың әсерін түсінесің, нейрон желісінің сыйымдылығы мен жалпылауын бағалайсың, attention-ды "
           "қолмен есептейсің және тәжірибе туралы адал ғылыми жазба жазасың."
           " 2-модульдің соңында: биграмма тілдік моделін қолмен құрып, перплексиямен бағалайсың және артық үйренуді оқу, тексеру және тест қателерін салыстырып танисың."
           " 3-модульдің соңында: Беллман теңдеуімен робот саясатын есептейсің және зерттеу мен пайдалану стратегияларын өкінішпен салыстырасың.")
KEY = "ao17:agi"
SCRIPTS = ("assets/js/fsim.js", "assets/js/agi.js",)
EXTRA_STYLES = ("assets/css/pro.css", "assets/css/future.css")
HOME_ANCHOR = "future-academies"
TOOLS = ("gd", "mlp", "attn", "claims") + M2.TOOLS + M3.TOOLS
PACK = [
    ("gd", "Градиенттік түсу: 60 қадамда MSE ≤ 0,0002", "a01"),
    ("mlp", "Нейрон желісі: оқу дәлдігі ≥ 95%, тест дәлдігі ≥ 90%", "a02"),
    ("attn", "Attention: «ол» үшін 4 ұпай мен 4 салмақ қолмен есептелді", "a03"),
    ("claims", "Зерттеу жобасы: кемінде 5 талап дұрыс бағаланды, ғылыми жазба толық", "a04"),
    ("bigram", "Тілдік модель: биграмманың бес тапсырмасы дұрыс", "a05"),
    ("fit", "Адал бағалау: дәреже тексерумен таңдалды, тест бір рет өлшенді", "a06"),
    ("value", "Күшейтпелі оқыту: мәнді итерациялаудың алты тапсырмасы дұрыс", "a07"),
    ("bandit", "Бандит: өкініштің алты есебі дұрыс шешілді", "a08"),
]
PACK_TITLE = "Зерттеушінің бірінші портфолиосы"
PACK_DONE = "зерттеу жұмысыңды көрсетуге болады"
PACK_LEAD = "1, 2 және 3-модульдің қорытындысы. Тармақ зертханада тапсырма орындалғанда өзі белгіленеді."
PLANNED = ["2-модульдің жалғасы: трансформерді нөлден жазу және токенизация", "3-модульдің жалғасы: Q-оқыту, саясат градиенті және LLM агенттері",
           "4-модуль: түсіндірмелі ЖИ (interpretability) және ЖИ қауіпсіздігі", "Мақала оқу клубы: бір ғылыми мақаланы қадаммен талдау"]
ROUTE_NOTE = ("1-модуль: 3 зертханалық сабақ және 1 зерттеу жобасы. Әр сабақ 150-180 минут: миссия, терең теория, браузердегі зертхана, қадамдық "
              "практика, дербес тапсырма, debugging және бағалау. Деректер мен тәжірибе нәтижелері ойдан алынған, оқуға арналған."
              " 2-модуль: 1 зертханалық сабақ (тілдік модель) және 1 жоба (адал бағалау)."
              " 3-модуль: 1 зертханалық сабақ (мәнді итерациялау) және 1 жоба (көп қолды бандит).")


def tool_data(tool):
    if tool in M2.TOOLS:
        return M2.tool_data(tool)
    if tool in M3.TOOLS:
        return M3.tool_data(tool)
    if tool == "gd":
        return {"x": CC.GD_X, "y": CC.GD_Y, "lrs": CC.GD_LRS, "steps": CC.GD_STEPS, "target": CC.GD_TARGET}
    if tool == "mlp":
        return {"train": CC.MLP_TRAIN, "test": CC.MLP_TEST, "h": CC.MLP_H, "lrs": CC.MLP_LRS, "epochs": CC.MLP_EPOCHS, "seed": CC.MLP_SEED, "goal": CC.MLP_GOAL}
    if tool == "attn":
        return {"tokens": CC.ATT_TOKENS, "q": CC.ATT_Q, "k": CC.ATT_K, "v": CC.ATT_V, "temps": CC.ATT_TEMPS, "query": CC.ATT_QUERY}
    if tool == "claims":
        return {"models": CC.CLAIM_MODELS, "opts": CC.CLAIM_OPTS, "claims": [{"t": t, "a": a, "why": w} for t, a, w in CC.CLAIMS],
                "note": CC.NOTE_FIELDS, "min": CC.NOTE_MIN}
    return None


def extra_html(pre):
    return f"""      <section class="wc-city" id="honest" aria-labelledby="h-honest">
        <h2 id="h-honest">AGI туралы адал сөз</h2>
        <p class="acx-gi">AGI (жалпы жасанды интеллект) - адам сияқты көптеген әртүрлі міндетті үйреніп, шеше алатын жүйе туралы идея. Бүгін мұндай
        жүйе жоқ, ал оның анықтамасы мен оған жету жолы туралы ғалымдар дауласады. Бұл академия болжам айтпайды: ол зерттеушіге керек
        негізді береді - модель қалай үйренеді, қалай бағаланады және нәтижеден қандай қорытынды шығаруға болады.</p>
        <p class="acx-gi">Негізді толықтыратын AO17 бөлімдері: <a href="{pre}academy/ai/index.html">Жасанды интеллект академиясы</a> (3D нейрон желісі),
        <a href="{pre}academy/research/index.html">Ғылыми зерттеу академиясы</a>, <a href="{pre}academy/world/index.html">AO17 World Simulator</a>.</p>
      </section>"""


SPEC = sys.modules[__name__]


def stats():
    return SA.stats(SPEC)


def validate():
    errs = SA.validate(SPEC)
    errs += M2.validate()
    errs += M3.validate()
    ok_lrs = []
    for lr in CC.GD_LRS:
        m = CC.gd_run(lr)
        if min(m) <= CC.GD_TARGET:
            ok_lrs.append(lr)
    if not ok_lrs or ok_lrs[0] == CC.GD_LRS[0] or ok_lrs[-1] == CC.GD_LRS[-1]:
        errs.append(f"agi: градиенттік түсуде мақсатқа жететін аралық ортада болуы керек (тым кіші де, тым үлкен де өтпейді): {ok_lrs}")
    tr1, te1 = CC.mlp_run(1, 1.0)
    tr4, te4 = CC.mlp_run(4, 1.0)
    if tr1 >= CC.MLP_GOAL[0] or not (tr4 >= CC.MLP_GOAL[0] and te4 >= CC.MLP_GOAL[1]):
        errs.append(f"agi: нейрон желісі: 1 нейрон өтпеуі, 4 нейрон өтуі керек ({tr1:.2f}, {tr4:.2f}/{te4:.2f})")
    if sum(t for *_, t in CC.MLP_TRAIN) != 30:
        errs.append("agi: оқу жиынында 30 оң нүкте болуы керек (сабақтағы «шамамен 70%» мәтінімен сәйкестендір)")
    _, w = CC.attn_row(CC.ATT_QUERY)
    if max(range(4), key=lambda j: w[j]) != 0 or abs(sum(w) - 1) > 1e-9:
        errs.append("agi: «ол» сұранысы «Айгерім»-ге ең көп қарауы керек")
    if sorted(a for _, a, _ in CC.CLAIMS) != sorted(["yes", "yes", "no", "no", "more", "more"]):
        errs.append("agi: алты талаптың жауабы 2 дәлелденген, 2 дәлелденбеген, 2 анықталмаған болуы керек")
    return errs
