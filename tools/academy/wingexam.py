# © 2026 AO17 командасы. All Rights Reserved.
"""Академия емтиханы мен карточкаларды қайталау: academy/<академия>/exam.html, review.html, bank.js.

Сұрақ пен карточка сабақтың форматтарынан алынады (wingkit.bank: tools/academy/wings/<академия>/*.py), мұнда жаңа мазмұн жазылмайды.
Мазмұны бар дағды академияларының әрқайсысына екі бет пен бір дерек файлы жасалады; мазмұны жоқ академияға ештеңе шықпайды.
Беттің логикасы - assets/js/ao-wings-exam.js, стилі - assets/css/ao-wings-exam.css. Прогресс: ao17:<академия>.fmt.x және .fmt.srs (тек құрылғыда).
"""
import academies as AC
import figs as FG
import skillacad as SA
import wingkit as WK

E = FG.E
JS = "assets/js/ao-wings-exam.js"
CSS = "assets/css/ao-wings-exam.css"
QUICK, FULL = 10, 30   # ao-wings-exam.js-тегі SIZE-пен бірдей (tests/academy/wings-exam.test.js тексереді)


def academies():
    """Формат мазмұны бола алатын барлық академия: дағды қозғалтқышының спецификациялары."""
    return [*AC.skill_academies(), *AC.pro_academies(), *AC.future_academies(), *AC.market_academies(), *AC.d8_academies()]


def pool(b):
    """Қордағы сұрақ саны түрі бойынша: q қолдану, f дұрыс-бұрыс, t ұғым, n есеп, b сабақ тесті."""
    ls = b["lessons"]
    return {"q": sum(len(x["quiz"]) for x in ls), "f": sum(len(x["facts"]) for x in ls), "t": sum(len(x["terms"]) for x in ls),
            "n": sum(len(x["num"]) for x in ls), "b": sum(len(x["base"]) for x in ls)}


def _article(S, b, kind, here, h1, lede, facts, nojs, anchor):
    pre = "../../"
    names = {s[0]: s[1] for s in S.CC.STAGES}
    chips = "".join(f"<li>{E(f)}</li>" for f in facts)
    links = "".join(f'<li><a href="{L["id"]}.html{anchor}"><b>{E(L["kk"])}</b><small>{E(names[L["st"]])}</small></a></li>' for L in b["lessons"])
    return f"""  <div class="layout single">
    <article class="content mk wx" id="main" data-academy="{S.ID}" data-mk-key="{S.KEY}" data-wx="{kind}" data-total="{len(S.CC.LESSONS)}" style="--a:{S.A1};--a2:{S.A2}">
      <p class="ac-crumb"><a href="{pre}{SA._catalog(S)}">Академиялар</a> / <a href="index.html">{E(S.KK)}</a> / {E(here)}</p>
      <header class="wx-hero">
        <svg class="wx-ico" viewBox="0 0 48 48" aria-hidden="true" focusable="false">{S.ICON}</svg>
        <div><p class="wx-k">{E(S.KK)}</p>
          <h1>{E(h1)}</h1>
          <p class="wx-lede">{E(lede)}</p>
          <ul class="wx-facts">{chips}</ul></div>
      </header>
      <section class="wx-app" data-wx-app aria-label="{E(here)}">
        <div class="wx-nojs"><h2>{E(nojs[0])}</h2><p>{E(nojs[1])}</p><ul>{links}</ul></div>
      </section>
    </article>
  </div>"""


def _covered(S, b):
    n, all_ = len(b["lessons"]), len(S.CC.LESSONS)
    return f"барлық {all_} сабақ" if n == all_ else f"{n} / {all_} сабақ қамтылған"


def exam_html(S, b, page):
    rel = f"academy/{S.ID}/exam.html"
    p = pool(b)
    n = sum(p.values())
    facts = [f"{n} сұрақтық қор", _covered(S, b)] + (["есепті өзің шығарасың"] if p["n"] else [])
    body = _article(S, b, "exam", "Емтихан", "Академия емтиханы", "Оқығаныңды жаңа жағдайда қолдана аласың ба? Соңында қай сабаққа қайта оралу керегін нақты көресің.",
                    facts, ("Емтихан браузердің JavaScript-імен жұмыс істейді", "Ол қосылмай тұрса, сабақтың мәтіні мен түсіндірмелері бәрібір ашық. Сабақты таңда:"), "")
    desc = f"{S.KK}: академия емтиханы. {n} сұрақтық қор, жылдам және толық нұсқа, әр қатеге түсіндірме, әлсіз сабаққа тура сілтеме."
    return rel, page(rel, f"Емтихан · {S.KK}", desc, body, scripts=(f"academy/{S.ID}/bank.js", JS), styles=(*SA.STYLES, CSS))


def review_html(S, b, page):
    rel = f"academy/{S.ID}/review.html"
    n = pool(b)["t"]
    body = _article(S, b, "review", "Қайталау", "Карточкаларды қайталау", "Анықтаманы оқы, ұғымын өзің есіңе түсір, сосын аш. Қиыны жиірек, оңайы сирек оралады.",
                    [f"{n} ұғым", _covered(S, b), "1, 3, 7, 14, 30 күн"],
                    ("Қайталау браузердің JavaScript-імен жұмыс істейді", "Ол қосылмай тұрса, әр сабақтың ұғымдар тізімі бәрібір ашық. Сабақты таңда:"), "#wp-k")
    desc = f"{S.KK}: {n} ұғымды аралықпен қайталау (1, 3, 7, 14, 30 күн). Бүгін қай карточканың кезегі екенін бет өзі көрсетеді."
    return rel, page(rel, f"Қайталау · {S.KK}", desc, body, scripts=(f"academy/{S.ID}/bank.js", JS), styles=(*SA.STYLES, CSS))


def pages(page):
    out = []
    for S in academies():
        b = WK.bank(S)
        if b:
            out += [exam_html(S, b, page), review_html(S, b, page)]
    return out


def banks():
    """{беттің жолы: мәтіні}; мазмұны жоқ академияда - None (ескі файл болса, ол артық)."""
    return {f"academy/{S.ID}/bank.js": WK.bank_js(S) for S in academies()}


def stale(root):
    """academy_build.py --check: мазмұнмен сәйкес емес bank.js файлдары."""
    out = []
    for rel, text in banks().items():
        fp = root / rel
        old = fp.read_text(encoding="utf-8") if fp.exists() else None
        if old != text:
            out.append(rel)
    return out


def write_banks(root):
    for rel, text in banks().items():
        fp = root / rel
        if text is None:   # форматы жоқ академия: сұрақсыз емтихан беті де қалмайды
            for name in ("bank.js", "exam.html", "review.html"):
                (fp.parent / name).unlink(missing_ok=True)
        elif not fp.exists() or fp.read_text(encoding="utf-8") != text:
            fp.write_text(text, encoding="utf-8")
