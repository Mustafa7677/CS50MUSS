# © 2026 AO17 командасы. All Rights Reserved.
"""Жабық платформаның академия каталогы: assets/js/ao-catalog.js (window.AO_CATALOG).

Мұғалім панелі (admin.html) мен оқушы кабинеті (student.html) академия сабағын тапсырма етіп береді және журналда
оқушылардың прогресін көрсетеді. Каталог - сабақтардың тізімі мен атаулары, басқа дерек жоқ:
  * технология академиялары (7): 3D зертхана сабақтары; «q» - сабақтың тест сұрақтарының саны (бәрі шешілсе - аяқталды);
  * дағды (6), кәсіби IT (3), болашақ (5), нарық (2) және 8D (3) академиялары: сабақ тесті толық тапсырылса - аяқталды;
  * Code Exam Academy: бекеттер (rule, trace, fade, exam, recall); «x» - модуль емтиханы (rule, exam, recall), «pass» - емтиханның өту үлесі.
Exam Lab пен Сессия академиясы каталогқа кірмейді: олардың прогресі сабақпен емес, дағды мен емтихан режимімен өлшенеді (docs/PLATFORM.md).

Сол файлда сайт іздеуіне, курс мәзіріне, компасқа және academies.html-ге керек қосымша үш өріс бар (tools/academy/registry.py):
  * dirs - алты бағыт: [кілт, атауы, мысалдар, белгіше]; * site - 35 академияның бәрі: атауы, сипаттамасы, бағыты, беті, түсі, сандары;
  * more - жабық каталогқа кірмейтін жеті академияның сабақтары: {id: [[атауы, беті], ...]}. Тапсырма беруге (academies) олар қосылмайды.

Оқушы жағындағы жиынтық (assets/js/ao-acad.js) тек сабақ id-лері мен сандарды жібереді. Осы модуль ao-acad.js-тегі
дағды академияларының тізімі каталогпен бірдей екенін де тексереді. Файлды tools/academy_build.py жасайды, --check салыстырады.
"""
import json
import re

import academies as AC
import codeexam as CE
import registry as RG

REL = "assets/js/ao-catalog.js"
ACAD_JS = "assets/js/ao-acad.js"
AID = re.compile(r"^[a-z0-9-]{1,32}$")    # supabase/platform.sql: ao_assignments (kind 'acad') target = академия/сабақ
LID = re.compile(r"^[a-z0-9-]{1,48}$")
GROUPS = [("tech", "Технология академиялары"), ("skill", "Дағды академиялары"), ("pro", "Кәсіби IT академиялары"),
          ("intl", "Ағылшын тіліндегі академия"), ("future", "Болашақ академиялары"), ("market", "Нарық академиялары"),
          ("d8", "8D академиясы")]


def catalog():
    L3 = AC._lab3d()
    _, by_lab, _ = L3.data()
    out = []
    for a in AC.ACADEMIES:
        out.append({"id": a["id"], "kk": a["kk"], "g": "tech", "type": "lab", "labs": [[lab, L3.LAB_KK.get(lab, lab)] for lab in a["labs"]],
                    "lessons": [{"id": L["id"], "t": L3.kk(L), "lab": lab, "q": L3.quiz_total(L)} for lab in a["labs"] for L in by_lab[lab]]})
    for g, specs in (("skill", AC.skill_academies()), ("pro", AC.pro_academies())):
        for S in specs:
            out.append({"id": S.ID, "kk": S.KK, "g": g, "type": "skill", "key": S.KEY,
                        "lessons": [{"id": L["id"], "t": L["kk"]} for L in S.CC.LESSONS]})
    out.append({"id": "codeexam", "kk": CE.NAME, "g": "intl", "type": "ce",
                "lessons": [dict({"id": L["id"], "t": L["title"]}, **({"x": 1} if L.get("kind") == "exam" else {})) for L in CE.LESSONS]})
    for g, specs in (("future", AC.future_academies()), ("market", AC.market_academies()), ("d8", AC.d8_academies())):
        for S in specs:
            out.append({"id": S.ID, "kk": S.KK, "g": g, "type": "skill", "key": S.KEY,
                        "lessons": [{"id": L["id"], "t": L["kk"]} for L in S.CC.LESSONS]})
    index = (AC.ROOT / RG.SOURCE).read_text(encoding="utf-8")
    return {"v": 1, "pass": CE.PASS, "groups": [list(g) for g in GROUPS], "academies": out,
            "dirs": [[k, n, ex, RG.ICONS[RG.DIRECTION_ICON[k]]] for k, n, ex in RG.DIRECTIONS], "site": RG.site(index), "more": RG.more()}


def js_text(cat=None):
    cat = cat or catalog()
    return ("/* © 2026 AO17 командасы. All Rights Reserved. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */\n"
            "// Жасаған: tools/academy_build.py (tools/academy/platform_catalog.py) - қолмен өңдемеңіз.\n"
            "// Жабық платформаның академия каталогы: мұғалім панелі мен оқушы кабинеті (assets/js/ao-acad.js, docs/PLATFORM.md).\n"
            "window.AO_CATALOG = " + json.dumps(cat, ensure_ascii=False, separators=(",", ":")) + ";\n")


def skill_ids_in_js():
    m = re.search(r"const SKILL = \[([^\]]*)\]", (AC.ROOT / ACAD_JS).read_text(encoding="utf-8"))
    return re.findall(r'"([a-z0-9-]+)"', m.group(1)) if m else None


def validate():
    errs = []
    cat = catalog()
    seen = set()
    for a in cat["academies"]:
        w = f"ao-catalog: {a['id']}"
        if not AID.match(a["id"]) or a["id"] in seen:
            errs.append(f"{w}: академия id жарамсыз не қайталанады")
        seen.add(a["id"])
        ids = [L["id"] for L in a["lessons"]]
        if not ids or len(ids) != len(set(ids)):
            errs.append(f"{w}: сабақ тізімі бос не id қайталанады")
        for L in a["lessons"]:
            if not LID.match(L["id"]) or not L["t"].strip():
                errs.append(f"{w}/{L['id']}: id не атауы жарамсыз")
            if a["type"] == "lab" and not L["q"] > 0:
                errs.append(f"{w}/{L['id']}: тест сұрағы жоқ, сабақтың аяқталғанын өлшеу мүмкін емес")
            if not (AC.ROOT / href(a, L)).exists():
                errs.append(f"{w}/{L['id']}: бет жоқ ({href(a, L)})")
    own, ids = {a["id"] for a in cat["academies"]}, [s["id"] for s in cat["site"]]
    if own | set(cat["more"]) != set(ids) or own & set(cat["more"]) or len(ids) != len(set(ids)):
        errs.append(f"ao-catalog: site, academies және more тізімдері сәйкес емес: {sorted(set(ids) ^ (own | set(cat['more'])))}")
    for aid, ls in cat["more"].items():
        if not ls:
            errs.append(f"ao-catalog: {aid}: сабақ тізімі бос")
    skills = [a["id"] for a in cat["academies"] if a["type"] == "skill"]
    if skill_ids_in_js() != skills:
        errs.append(f"{ACAD_JS}: SKILL тізімі каталогпен бірдей емес: {skill_ids_in_js()} != {skills}")
    return errs


def href(a, L):
    """Сабақ беті (сайт түбірінен): ao-acad.js-тегі href() дәл осылай есептейді."""
    if a["type"] == "lab":
        return f"academy/3d/{L['lab']}/{L['id']}.html"
    return f"academy/{a['id']}/{L['id']}.html"
