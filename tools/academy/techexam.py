# © 2026 AO17 командасы. All Rights Reserved.
"""Технология академияларының емтиханы: academy/<академия>/exam.html және bank.js.

Сұрақ жаңадан жазылмайды: академияның 3D зертханаларындағы сабақ сұрақтары (tools/academy/data/inside_lessons.json, lab3d.data()).
Жауабы тек модельдің экранынан көрінетін сұрақ (winglite.APART) қорға кірмейді: емтиханда ол шешілмейді.
Қозғалтқыш дағды академияларымен бір: assets/js/ao-wings-exam.js (дерек пішіні - wingkit.bank); карточка мен құралға сілтемені
зертхана бетіне assets/js/ao-wings-lab-exam.js бұрады. Нәтиже: localStorage["ao17:<академия>"].fmt.x, тек құрылғыда.
Сабақтың id-і - academy/<академия>/ қалтасынан зертхана бетіне дейінгі жол: сонда қозғалтқыштың «<id>.html» сілтемесі дұрыс бетті ашады.
"""
import html
import json
import re

import academies as AC
import lab3d as L3
import registry as RG
import skillacad as SA
import winglite as WL

E = lambda s: html.escape(str(s), quote=True)  # noqa: E731
JS = ("assets/js/ao-wings-lab-exam.js", "assets/js/ao-wings-exam.js")
STYLES = (*SA.STYLES, "assets/css/ao-wings-exam.css")
QUICK, FULL = 10, 30   # ao-wings-exam.js-тегі SIZE-пен бірдей
NOTE = "tools/academy/techexam.py жасаған файл: қолмен түзетпеңіз."


def plain(t):
    """Markdown белгісіз мәтін: сұрақ пен нұсқа емтиханда жай мәтін болып шығады."""
    t = re.sub(r"```\w*\n?", " ", str(t).replace("\r", ""))
    t = re.sub(r"\*\*(.+?)\*\*", r"\1", t).replace("`", "")
    return re.sub(r"\s+", " ", t).strip()


def lesson_id(lab, L):
    return f"../3d/{lab}/{L['id']}"


def bank(a):
    _labs, by, _ = L3.data()
    out = []
    for lab in a["labs"]:
        for L in by[lab]:
            qs = [[plain(q["question"]), [plain(o) for o in q["options"]], q["answer"], plain(q.get("explain", ""))]
                  for s in L.get("steps", []) for q in s.get("quiz", []) if not WL.APART.search(plain(q["question"]))]
            if qs:
                out.append({"id": lesson_id(lab, L), "kk": L3.kk(L), "st": lab, "terms": [], "quiz": [], "base": qs, "facts": [], "num": []})
    return {"id": a["id"], "kk": a["kk"], "a": a["a"], "a2": a["a2"], "stages": [[x, L3.LAB_KK.get(x, x)] for x in a["labs"]], "lessons": out}


def size(b):
    return sum(len(x["base"]) for x in b["lessons"])


def bank_js(a):
    return (f"/* © 2026 AO17 командасы. All Rights Reserved. {NOTE} */\n"
            f"(window.AO17Bank = window.AO17Bank || {{}})[{json.dumps(a['id'])}] = " + json.dumps(bank(a), ensure_ascii=False, separators=(",", ":")) + ";\n")


def exam_html(a, page):
    b = bank(a)
    n, k, rel = size(b), len(b["lessons"]), f"academy/{a['id']}/exam.html"
    many = len(a["labs"]) > 1
    names = dict(b["stages"])
    chips = "".join(f"<li>{E(x)}</li>" for x in [f"{n} сұрақтық қор", f"{k} сабақтың бәрінен"] + ([f"{len(a['labs'])} зертхана"] if many else []))
    links = "".join(f'<li><a href="{E(L["id"])}.html"><b>{E(L["kk"])}</b><small>{E(names[L["st"]])}</small></a></li>' for L in b["lessons"])
    body = f"""  <div class="layout single">
    <article class="content mk wx wx-lab" id="main" data-academy="{a['id']}" data-mk-key="ao17:{a['id']}" data-wx="exam" data-total="{k}" style="--a:{a['a']};--a2:{a['a2']}">
      <p class="ac-crumb"><a href="../../academies.html?g={RG.DIRECTION_OF_ID.get(a['id'], 'edu')}">Академиялар</a> / <a href="index.html">{E(a['kk'])}</a> / Емтихан</p>
      <header class="wx-hero">
        <svg class="wx-ico" viewBox="0 0 48 48" aria-hidden="true" focusable="false">{a['icon']}</svg>
        <div><p class="wx-k">{E(a['kk'])}</p>
          <h1>Академия емтиханы</h1>
          <p class="wx-lede">3D зертханада көргенің есіңде қалды ма? Соңында қай сабаққа қайта оралу керегін нақты көресің.</p>
          <ul class="wx-facts">{chips}</ul></div>
      </header>
      <section class="wx-app" data-wx-app aria-label="Емтихан">
        <div class="wx-nojs"><h2>Емтихан браузердің JavaScript-імен жұмыс істейді</h2><p>Ол қосылмай тұрса, сабақтың мәтіні мен сұрақтарының түсіндірмесі бәрібір ашық. Сабақты таңда:</p><ul>{links}</ul></div>
      </section>
    </article>
  </div>"""
    desc = (f"{a['kk']}: академия емтиханы. {n} сұрақтық қор, жылдам және толық нұсқа, әр қатеге түсіндірме, "
            f"{'зертхана бойынша нәтиже, ' if many else ''}әлсіз сабаққа тура сілтеме.")
    return rel, page(rel, f"Емтихан · {a['kk']}", desc, body, scripts=(f"academy/{a['id']}/bank.js", *JS), styles=STYLES, lean=True)


def pages(page):
    return [exam_html(a, page) for a in AC.ACADEMIES]


def files():
    """{жолы: мәтіні}: бетпен бірге жазылатын дерек файлдары (academy_build.py)."""
    return {f"academy/{a['id']}/bank.js": bank_js(a) for a in AC.ACADEMIES}


def home_of(lab):
    """Зертхананың емтиханы бар академия (жоқ болса None): зертхана бетіндегі сілтемеге керек."""
    return next((a for a in AC.ACADEMIES if lab in a["labs"]), None)


def validate():
    errs = []
    for a in AC.ACADEMIES:
        b, seen = bank(a), set()
        if size(b) < FULL:
            errs.append(f"techexam {a['id']}: {size(b)} сұрақ, толық емтиханға кемінде {FULL} керек")
        for L in b["lessons"]:
            for q, o, r, w in L["base"]:
                at = f"techexam {L['id']}: «{q[:50]}»"
                if not (q and w and all(o)) or not 0 <= r < len(o):
                    errs.append(f"{at} толық емес")
                if len(set(o)) != len(o):
                    errs.append(f"{at} нұсқалары қайталанады")
                if (L["id"], q) in seen:
                    errs.append(f"{at} бір сабақта екі рет тұр")   # қозғалтқыштағы кілт сұрақтың мәтінінен
                seen.add((L["id"], q))
                if re.search(r"\*\*|`|\$\$", q + "".join(o) + w):
                    errs.append(f"{at} белгілеуі тазаланбаған")
    return errs
