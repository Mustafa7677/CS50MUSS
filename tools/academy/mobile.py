# © 2026 AO17 командасы. All Rights Reserved.
"""AO17 Mobile App Engineering академиясы: academy/mobile/index.html және 1-модульдің 10 сабағы academy/mobile/m01..m10.html.

Жаңа кәсіби IT академиясы (programs.py, «mobile» бағдарламасы, 3-кезең). Ашық модуль - «Dart & Mobile Programming»:
экран мен dp, Dart типтері мен null safety, коллекциялар, класс, асинхронды код, бірінші Flutter экраны, сервердің JSON-ы,
нашар желі, тестпен қате ұстау және модуль жобасы. Сабақ беті 7 кезеңнен тұрады (skillacad.py, «mission» өрісі бар сабақ).
Мазмұн - mobile_content.py; құралдар - assets/js/mobile.js. Прогресс пен құралдардың деректері тек осы құрылғыда: localStorage «ao17:mobile».
"""
import re
import sys

import mobile_content as CC
import programs as PR
import skillacad as SA

ID, KK, EN = "mobile", "Мобильді қосымша инженериясы академиясы", "Mobile App Engineering Academy"
A1, A2 = "#a5b4fc", "#4338ca"
ICON = ('<rect x="14" y="4" width="20" height="40" rx="4"/><path d="M21 9h6"/><circle cx="24" cy="38" r="1.6"/>'
        '<path d="M19 17h10M19 22h10M19 27h6"/>')
CARD = "Dart, Flutter виджеттері, серверден келген JSON, нашар желі және тест: виртуалды телефонда өз қосымшаңды құрасың. Жаңа кәсіби академия: 1-модуль ашық."
LEDE = ("Android мен iOS-қа бір кодтан қосымша жасайтын мобильді инженерді дайындайтын академия. Тіл - Dart, интерфейс - Flutter. "
        "Әдемі экраннан бұрын сенімді негізден бастаймыз: типтер мен null safety, асинхронды код, сервердің нақты жауабы, нашар желі және тест. "
        "Барлық сабақта бір жоба - «Тұлпар» спорт мектебіне арналған «Әдет» әдет-трекері.")
OUTCOME = ("1-модульдің соңында: «Әдет» қосымшасының 1-нұсқасының техникалық паспорты - тексерілген басты экран, JSON моделі, желі саясаты, "
           "streak функциясының тесттері және ашық жазылған шектеулер.")
KEY = "ao17:mobile"
SCRIPTS = ("assets/js/mobile.js",)
EXTRA_STYLES = ("assets/css/pro.css",)
HOME_ANCHOR = "pro-academies"   # басты беттегі «Кәсіби IT академиялары» блогы
TOOLS = ("device", "nulls", "pipeline", "model", "loop", "phone", "net", "streak", "passport")
PACK = [
    ("device", "Батырмалар қатары 4 құрылғыда және 1.3 есе үлкейген мәтінмен сыяды", "m01"),
    ("nulls", "Null safety: 12 кодтың кемінде 10-ы дұрыс болжанды", "m02"),
    ("pipeline", "Коллекция конвейері: үш тапсырма шешілді", "m03"),
    ("loop", "Event loop: төрт бағдарламаның шығу реті дұрыс болжанды", "m05"),
    ("phone", "Басты экран Virtual Phone-да барлық талаптан өтті", "m06"),
    ("api", "Сервердің 5 жазбасы Habit моделіне қатесіз оқылды", "m07"),
    ("net", "Желі саясаты: төрт желіде жаман нәтиже жоқ, баяу және тұрақсыз желіде жаңа дерек кемінде 8 / 10", "m08"),
    ("streak", "Тесттер streak функциясының 5 қате нұсқасын да ұстады", "m09"),
]
PACK_TITLE = "«Әдет» 1-нұсқасының техникалық паспорты (модуль жобасы)"
PACK_DONE = "паспортты қорғауға болады"
PACK_LEAD = "1-модульдің қорытындысы. Тармақ құралда жұмыс жасалғанда өзі белгіленеді, паспорт жинағы (10-сабақ) оларды бір құжатқа жинайды."
PLANNED = ["2-9 модульдер: Flutter UI, күйді басқару, архитектура, API және жергілікті дерекқор, құрылғы мүмкіндіктері, офлайн режим, қауіпсіздік мен өнімділік, дүкенге шығару",
           "Offline Simulator: синхрондау қақтығыстары", "Mobile Performance Lab: кадр жиілігі, жад, батарея", "App Publishing Studio: дүкен беті мен құпиялылық талаптары"]
ROUTE_NOTE = ("1-модуль: 5 негізгі сабақ, 3 зертхана, 1 күрделі дербес тапсырма және 1 модуль жобасы. Әр сабақ шамамен 180 минут: миссия, терең теория, "
              "визуал зертхана, қадамдық практика, дербес тапсырма, debugging және бағалау. Dart коды браузерде орындалмайды: құралдардағы нәтижелер "
              "Dart 3 ережесі бойынша алдын ала тексерілген, Virtual Phone - Flutter-дің шағын ішкі жиынының үлгісі.")


def tool_data(tool):
    if tool == "device":
        return {"devices": CC.DEVICES}
    if tool == "nulls":
        return {"opts": CC.NULL_OPTS, "items": [{"code": c, "a": a, "res": r, "why": w} for c, a, r, w in CC.NULLS]}
    if tool == "pipeline":
        return {"habits": CC.HABITS, "tasks": CC.PIPE_TASKS}
    if tool == "model":
        return {"m04": CC.MODEL_JSON, "m07": CC.API_JSON, "keys": CC.API_KEYS}
    if tool == "loop":
        return {"programs": CC.LOOP}
    if tool == "phone":
        return {"start": CC.PHONE_START, "checks": CC.PHONE_CHECKS}
    if tool == "net":
        return {"profiles": CC.NET}
    if tool == "streak":
        return {"mutants": CC.MUTANTS}
    return None


def extra_html(pre):
    return PR.program_section(PR.BY_ID["mobile"], pre, here=f"academy/{ID}/")


SPEC = sys.modules[__name__]


def stats():
    return SA.stats(SPEC)


def _raw_text_ok(b):
    """Шикі HTML өрістерінде тегтен тыс < не > қалмауы керек (=> орнына =&gt;)."""
    rest = re.sub(r"</?(p|ul|ol|li|b|pre|code|small|a)( [^<>]*)?>", "", b)
    return "<" not in rest and ">" not in rest


def validate():
    errs = SA.validate(SPEC)
    ls = CC.LESSONS
    if [L["kind"] for L in ls] != ["core"] * 5 + ["lab"] * 3 + ["challenge", "project"]:
        errs.append("mobile: 1-модуль 5 негізгі, 3 зертхана, 1 тапсырма және 1 жоба болуы керек")
    for L in ls:
        raw = [b for _, b in L["body"]] + [L["example"][1], L["mission"], L["challenge"][0], L["debug"][2]] + list(L["practice"])
        if not all(_raw_text_ok(b) for b in raw):
            errs.append(f"mobile {L['id']}: шикі HTML-де экрандалмаған < не > бар")
    if len(CC.NULLS) != 12 or any(a not in (0, 1, 2) for _, a, _, _ in CC.NULLS):
        errs.append("mobile: «Компилятор сияқты ойла» құралында 12 код, жауабы 0-2 болуы керек")
    for P in CC.LOOP:
        if P["steps"][-1][4] != P["out"]:
            errs.append(f"mobile loop {P['id']}: соңғы қадамның шығысы бағдарламаның шығысымен сәйкес емес")
        for st in P["steps"]:
            if len(st) != 5 or any(a != b for a, b in zip(st[4], P["out"])):
                errs.append(f"mobile loop {P['id']}: қадамның шығысы бағдарлама шығысының басы болуы керек")
                break
    if [t[0] for t in CC.PIPE_TASKS] != ["goal", "health", "top3"] or CC.PIPE_TASKS[1][2] != 13:
        errs.append("mobile: коллекция конвейерінің тапсырмалары өзгерді (JS-пен сәйкестендір)")
    if len(CC.MUTANTS) != 5 or len(CC.NET) != 4 or len(CC.DEVICES) != 4:
        errs.append("mobile: мутант 5, желі профилі 4, құрылғы 4 болуы керек")
    return errs
