# © 2026 AO17 командасы. All Rights Reserved.
"""AO17 Quantum Computing академиясы: academy/quantum/index.html және 8 сабақ: 1-модуль academy/quantum/q01..q04.html,
2-модуль q05..q06.html (quantum_m2.py: телепортация және Шор алгоритмі),
3-модуль q07..q08.html (quantum_m3.py: торлы криптография LWE және ретрансляторлы кванттық желі).

Болашақ академиялары тобы (academies.future_academies). Бір кубит, шатасу, Гровер алгоритмі және BB84 кванттық кілт таратуы.
Барлық симулятор браузерде күй векторымен есептейді. Мазмұн - quantum_content.py; құралдар - assets/js/quantum.js.
Прогресс тек осы құрылғыда: localStorage «ao17:quantum».
"""
import sys

import quantum_content as CC
import skillacad as SA
import quantum_m2 as M2
import quantum_m3 as M3

ID, KK, EN = "quantum", "Quantum Computing академиясы", "Quantum Computing Academy"
A1, A2 = "#93c5fd", "#1d4ed8"
ICON = ('<circle cx="24" cy="24" r="14"/><ellipse cx="24" cy="24" rx="14" ry="5"/><path d="M24 24l7-10"/><circle cx="31" cy="14" r="2.5"/>'
        '<path d="M24 8v4M24 36v4"/>')
CARD = "Кубит, шатасу, Гровер алгоритмі және BB84 кванттық кілті: браузердегі күй векторы симуляторымен. Кванттық компьютердің шегі туралы адал."
LEDE = ("Кванттық есептеуді формула мен симулятор арқылы үйрететін академия. Әр сабақта күй векторын өзің есептейсің: кубитті Блох сферасында "
        "бұрасың, тізбекпен Белл және GHZ күйін құрасың, Гровер іздеуінің амплитудасын күшейтесің және BB84 хаттамасымен тыңдаушыны "
        "қате деңгейінен байқайсың. Симулятор нақты кванттық компьютер емес, оның дәл математикалық моделі.")
OUTCOME = ("1-модульдің соңында: кубит күйі мен гейттерді есептейсің, шатасқан күйді тізбекпен құрасың, Гровер алгоритмінің итерация санын "
           "таңдайсың және BB84 сеансының қате деңгейі бойынша кілт туралы шешім шығарасың."
           " 2-модульдің соңында: телепортация хаттамасын күй векторымен орындайсың және Шор алгоритмінің кванттық пен классикалық бөлігін ажыратасың."
           " 3-модульдің соңында: LWE торлы шифрлауын қолмен орындап, шу шегін табасың және ретрансляторлы кванттық желінің жылдамдығы мен адалдығын есептейсің.")
KEY = "ao17:quantum"
SCRIPTS = ("assets/js/fsim.js", "assets/js/quantum.js",)
EXTRA_STYLES = ("assets/css/pro.css", "assets/css/future.css")
HOME_ANCHOR = "future-academies"
TOOLS = ("qubit", "circuit", "grover", "bb84") + M2.TOOLS + M3.TOOLS
PACK = [
    ("qubit", "Бір кубит: 4 мақсат күйге гейттермен жетті", "q01"),
    ("circuit", "Тізбек: екі Белл күйі және GHZ күйі құрылды", "q02"),
    ("grover", "Гровер: N = 8 және N = 16 үшін оптимал итерация табылды", "q03"),
    ("bb84", "BB84: тыңдаушысыз және тыңдаушымен сеанс дұрыс бағаланды", "q04"),
    ("teleport", "Телепортация: төрт түзету табылды, алты тапсырма дұрыс", "q05"),
    ("shor", "Шор алгоритмі: рет, тізбекті бөлшек және көбейткіштер табылды", "q06"),
    ("lwe", "Постквантық криптография: LWE-нің алты тапсырмасы дұрыс", "q07"),
    ("repeater", "Кванттық желі: ретранслятордың алты есебі дұрыс шешілді", "q08"),
]
PACK_TITLE = "Кванттық бағдарламашының бірінші портфолиосы"
PACK_DONE = "кванттық зертханаға қосылуға дайын"
PACK_LEAD = "1, 2 және 3-модульдің қорытындысы. Тармақ симуляторда тапсырма орындалғанда өзі белгіленеді."
PLANNED = ["2-модульдің жалғасы: кванттық Фурье түрлендіруінің тізбегі және фазаны бағалау", "3-модульдің жалғасы: кванттық интернет хаттамалары және кілт басқару",
           "4-модуль: шу, кванттық қатені түзету және нақты кванттық компьютерге тапсырма жіберу", "Кванттық химия және оңтайландыру (VQE, QAOA)"]
ROUTE_NOTE = ("1-модуль: 3 симулятор сабағы және 1 кванттық байланыс жобасы. Әр сабақ 150-180 минут: миссия, терең теория, браузердегі симулятор, "
              "қадамдық практика, дербес тапсырма, debugging және бағалау. Зертхана ойдан алынған, ал есептер нақты кванттық механиканың формуласымен."
              " 2-модуль: 1 симулятор сабағы (телепортация) және 1 жоба (Шор алгоритмі)."
              " 3-модуль: 1 симулятор сабағы (LWE торлы шифрлау) және 1 жоба (ретрансляторлы кванттық желі).")


def _c(z):
    z = complex(z)
    return [round(z.real, 12), round(z.imag, 12)]


def tool_data(tool):
    if tool in M2.TOOLS:
        return M2.tool_data(tool)
    if tool in M3.TOOLS:
        return M3.tool_data(tool)
    if tool == "qubit":
        return {"targets": [{"k": k, "t": t, "s": [_c(a) for a in s]} for k, t, s in CC.Q1_TARGETS], "shots": CC.Q1_SHOTS}
    if tool == "circuit":
        return {"targets": [{"k": k, "t": t, "n": n, "s": [_c(a) for a in s]} for k, t, n, s in CC.Q2_TARGETS], "cols": CC.Q2_COLS, "cells": CC.Q2_CELLS}
    if tool == "grover":
        return {"ns": CC.Q3_NS, "maxit": CC.Q3_MAXIT, "ask": [3, 4]}
    if tool == "bb84":
        return {"n": CC.Q4_N, "limit": CC.Q4_LIMIT}
    return None


def extra_html(pre):
    return f"""      <section class="wc-city" id="honest" aria-labelledby="h-honest">
        <h2 id="h-honest">Кванттық компьютер туралы адал сөз</h2>
        <p class="acx-gi">Бүгінгі кванттық компьютерлерде кубит саны шектеулі, ал әр гейт қате қосады: олар әлі «шулы» құрылғылар. Кванттық
        компьютер кез келген есепті жылдамдатпайды: пайда тек кейбір есептерде (кванттық жүйені модельдеу, факторлау, құрылымсыз іздеуде
        квадраттық жеделдету) күтіледі. Бұл академия сол шекті ашық айтады және болашақтағы жұмысқа керек негізді береді.</p>
        <p class="acx-gi">Негізді толықтыратын AO17 бөлімдері: <a href="{pre}academy/security/index.html">Киберқауіпсіздік академиясы</a>,
        <a href="{pre}academy/agi/index.html">AI Research және AGI академиясы</a>, <a href="{pre}academy/world/index.html">AO17 World Simulator</a>.</p>
      </section>"""


SPEC = sys.modules[__name__]


def stats():
    return SA.stats(SPEC)


def validate():
    errs = SA.validate(SPEC)
    errs += M2.validate()
    errs += M3.validate()
    for seq, (k, _, t) in zip((["X"], ["H", "Z"], ["H", "S"], ["H", "T"]), CC.Q1_TARGETS):
        if not CC.same_up_to_phase(CC.run1(seq), t):
            errs.append(f"quantum: {k} мақсатына {seq} тізбегі жетпейді")
    for k, _, n, t in CC.Q2_TARGETS:
        if not CC.same_up_to_phase(CC.run_circuit(CC.Q2_SOLUTIONS[k], n), t) or len(CC.Q2_SOLUTIONS[k]) > CC.Q2_COLS:
            errs.append(f"quantum: {k} тізбегінің белгілі шешімі қате")
    if [CC.grover_best(n) for n in CC.Q3_NS] != [1, 2, 3] or abs(CC.grover_p(2, 1) - 1) > 1e-9:
        errs.append("quantum: Гровердің оптимал итерациясы 1, 2, 3 болуы керек")
    clean = [CC.bb84(s, False) for s in range(1, 21)]
    eve = [CC.bb84(s, True) for s in range(1, 21)]
    if any(e for _, _, e, _ in clean) or sum(e / t for _, t, e, _ in eve) / len(eve) < 0.18 or eve[0][2] / eve[0][1] <= CC.Q4_LIMIT:
        errs.append("quantum: BB84: тыңдаушысыз QBER 0, тыңдаушымен орташа шамамен 25% және 1-сеанста шектен жоғары болуы керек")
    return errs
