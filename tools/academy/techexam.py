# © 2026 AO17 командасы. All Rights Reserved.
"""Технология академияларының емтиханы мен қайталауы: academy/<академия>/exam.html, review.html және bank.js.

Сұрақ жаңадан жазылмайды: академияның 3D зертханаларындағы сабақ сұрақтары (tools/academy/data/inside_lessons.json, lab3d.data()).
Жауабы тек модельдің экранынан көрінетін сұрақ (winglite.APART) қорға кірмейді: емтиханда ол шешілмейді.
Қозғалтқыш дағды академияларымен бір: assets/js/ao-wings-exam.js (дерек пішіні - wingkit.bank); карточка мен құралға сілтемені
зертхана бетіне assets/js/ao-wings-lab-exam.js бұрады. Нәтиже: localStorage["ao17:<академия>"].fmt.x, тек құрылғыда.
Қайталау: карточка - зертхана бетіндегі карточканың өзі (winglite.lab_lesson), кілті де бірдей: fmt.srs["<сабақ>-<кілт>"]. Сондықтан сабақта
басталған карточка осы бетте қайта келеді. Емтиханда қате кеткен сұрақ (fmt.m) та осында сұралады.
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


def qhash(t):
    """assets/js/ao-wings-exam.js hash(): сұрақтың кілті мәтініне байланады (36-лық жазуда)."""
    m, x = 0xffffffff, 2166136261
    for c in t:
        x = ((x ^ (ord(c) if ord(c) < 0x10000 else 0xd800 + (ord(c) - 0x10000 >> 10))) * 16777619) & m
    x = ((x ^ x >> 15) * 2246822507) & m
    x ^= x >> 13
    s = ""
    while x or not s:
        x, r = divmod(x, 36)
        s = "0123456789abcdefghijklmnopqrstuvwxyz"[r] + s
    return s


def exam_key(L, q):
    """Сабақ бетіндегі сұрақтың қордағы кілті (assets/js/lab3d.js қате жауапты осы кілтпен қайталауға жібереді); қорға кірмейтін сұрақта - бос."""
    t = plain(q["question"])
    return "" if WL.APART.search(t) else f"{L['id']}.b{qhash(t)}"


def lesson_id(lab, L):
    return f"../3d/{lab}/{L['id']}"


def bank(a):
    _labs, by, _ = L3.data()
    out, lite = [], WL.lab_lessons()
    for lab in a["labs"]:
        for L in by[lab]:
            qs = [[plain(q["question"]), [plain(o) for o in q["options"]], q["answer"], plain(q.get("explain", ""))]
                  for s in L.get("steps", []) for q in s.get("quiz", []) if not WL.APART.search(plain(q["question"]))]
            if qs:
                # карточка: [кілт, қордағы сұрақтың нөмірі]; қорда жоғы (жауабы 3D модельдің экранында) - [кілт, сұрақ, жауабы, түсіндірмесі]
                at = {WL.key("q:" + WL.text(q["question"])): plain(q["question"]) for s in L.get("steps", []) for q in s.get("quiz", [])}
                no = {q[0]: i for i, q in enumerate(qs)}
                cards = [[c[0], no[at[c[0]]]] if at.get(c[0]) in no else [c[0], c[1], c[3], c[4]] for c in (lite[lab][L["id"]] or {"cards": []})["cards"]]
                out.append({"id": lesson_id(lab, L), "sid": L["id"], "kk": L3.kk(L), "st": lab, "terms": [], "quiz": [], "base": qs, "facts": [], "num": [], "cards": cards})
    return {"id": a["id"], "kk": a["kk"], "a": a["a"], "a2": a["a2"], "stages": [[x, L3.LAB_KK.get(x, x)] for x in a["labs"]], "lessons": out}


def size(b):
    return sum(len(x["base"]) for x in b["lessons"])


def deck(b):
    """Жаңа болып ұсынылатын карточка саны: жауабы 3D модельдің экранында тұрғаны саналмайды (ол сабақтың өзінде басталса ғана келеді)."""
    return sum(len(c) == 2 for L in b["lessons"] for c in L["cards"])


def bank_js(a):
    return (f"/* © 2026 AO17 командасы. All Rights Reserved. {NOTE} */\n"
            f"(window.AO17Bank = window.AO17Bank || {{}})[{json.dumps(a['id'])}] = " + json.dumps(bank(a), ensure_ascii=False, separators=(",", ":")) + ";\n")


def article(a, b, kind, here, h1, lede, chips, nojs, anchor=""):
    """Екі беттің ортақ қаңқасы. JavaScript жоқ кезде де сабақ сілтемелері тұрады."""
    names = dict(b["stages"])
    chips = "".join(f"<li>{E(x)}</li>" for x in chips)
    links = "".join(f'<li><a href="{E(L["id"])}.html{anchor}"><b>{E(L["kk"])}</b><small>{E(names[L["st"]])}</small></a></li>' for L in b["lessons"])
    return f"""  <div class="layout single">
    <article class="content mk wx wx-lab" id="main" data-academy="{a['id']}" data-mk-key="ao17:{a['id']}" data-wx="{kind}" data-total="{len(b['lessons'])}" style="--a:{a['a']};--a2:{a['a2']}">
      <p class="ac-crumb"><a href="../../academies.html?g={RG.DIRECTION_OF_ID.get(a['id'], 'edu')}">Академиялар</a> / <a href="index.html">{E(a['kk'])}</a> / {E(here)}</p>
      <header class="wx-hero">
        <svg class="wx-ico" viewBox="0 0 48 48" aria-hidden="true" focusable="false">{a['icon']}</svg>
        <div><p class="wx-k">{E(a['kk'])}</p>
          <h1>{E(h1)}</h1>
          <p class="wx-lede">{E(lede)}</p>
          <ul class="wx-facts">{chips}</ul></div>
      </header>
      <section class="wx-app" data-wx-app aria-label="{E(here)}">
        <div class="wx-nojs"><h2>{E(nojs[0])}</h2><p>{E(nojs[1])}</p><ul>{links}</ul></div>
      </section>
    </article>
  </div>"""


def exam_html(a, page):
    b = bank(a)
    n, k, rel, many = size(b), len(b["lessons"]), f"academy/{a['id']}/exam.html", len(a["labs"]) > 1
    body = article(a, b, "exam", "Емтихан", "Академия емтиханы", "3D зертханада көргенің есіңде қалды ма? Соңында қай сабаққа қайта оралу керегін нақты көресің.",
                   [f"{n} сұрақтық қор", f"{k} сабақтың бәрінен"] + ([f"{len(a['labs'])} зертхана"] if many else []),
                   ("Емтихан браузердің JavaScript-імен жұмыс істейді", "Ол қосылмай тұрса, сабақтың мәтіні мен сұрақтарының түсіндірмесі бәрібір ашық. Сабақты таңда:"))
    desc = (f"{a['kk']}: академия емтиханы. {n} сұрақтық қор, жылдам және толық нұсқа, әр қатеге түсіндірме, "
            f"{'зертхана бойынша нәтиже, ' if many else ''}әлсіз сабаққа тура сілтеме.")
    return rel, page(rel, f"Емтихан · {a['kk']}", desc, body, scripts=(f"academy/{a['id']}/bank.js", *JS), styles=STYLES, lean=True)


def review_html(a, page):
    b, rel = bank(a), f"academy/{a['id']}/review.html"
    n = deck(b)
    body = article(a, b, "review", "Қайталау", "Карточкаларды қайталау", "Сұрақты оқы, жауабын өзің есіңе түсір, сосын аш. Қиыны жиірек, оңайы сирек оралады.",
                   [f"{n} карточка", f"{len(b['lessons'])} сабақтың бәрінен", "1, 3, 7, 14, 30 күн"],
                   ("Қайталау браузердің JavaScript-імен жұмыс істейді", "Ол қосылмай тұрса, сабақтың мәтіні мен сұрақтарының түсіндірмесі бәрібір ашық. Сабақты таңда:"), "#wl-play")
    desc = f"{a['kk']}: {n} карточканы аралықпен қайталау (1, 3, 7, 14, 30 күн). Емтиханда қате кеткен сұрақтар да осында қайта келеді."
    return rel, page(rel, f"Қайталау · {a['kk']}", desc, body, scripts=(f"academy/{a['id']}/bank.js", *JS), styles=STYLES, lean=True)


def pages(page):
    return [f(a, page) for a in AC.ACADEMIES for f in (exam_html, review_html)]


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
            if len({c[0] for c in L["cards"]}) != len(L["cards"]):
                errs.append(f"techexam {L['id']}: карточка кілті қайталанады")
        if deck(b) < 40:
            errs.append(f"techexam {a['id']}: қайталауға {deck(b)} карточка ғана")
    return errs
