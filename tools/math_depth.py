#!/usr/bin/env python3
# © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама (LICENSE-PROPRIETARY.md, COPYRIGHT.md).
"""Математика: тереңдік қабаты - AO17 түсіндіру стандартының 10 деңгейі (docs/EXPLANATION-STANDARD.md, docs/MATH-COURSE-GUIDE.md §4.5).

Сабақ бетіне төрт нәрсе қосылады (бар бөлімдер өзгермейді):
  1) «Тереңдікті таңдаңыз» навигаторы: 10 деңгей, әрқайсысы сабақтың нақты бөліміне сілтеме; үш жол (жылдам, толық, университет).
  2) h2#origin «Шығу тегі»: ұғым қандай сұрақтан туды (уақыт сызығы).
  3) h2#lab «Зертхана»: алдымен болжа, сосын өлше, бақыла, түсіндір (айырымдық қатынас кестесі).
  4) h2#apply «Қолданыс» және h2#mastery «Шеберлік»: ойлау қатесін табу (әр қате жауап - нақты қате ой) және «шын ба, жалған ба».

Дерек: tools/math_depth/<slug>/d<k>.py, ішінде DEPTH = dict(levels, origin, lab, apply, diagnose, claims).
Мәтінде TeX $...$ және **қалың**; HTML-ді генератор экрандайды (< белгісін қалыпты жазыңыз).
Есептелетін әр нәтиже sympy-мен тексеріледі: lab.answer (туынды), lab.wrong кілттері (жауапқа тең емес), apply[].v.

  python3 tools/math_depth.py            # беттерге енгізу (тексерістермен)
  python3 tools/math_depth.py --check    # беттер сәйкес пе және тексерістер өте ме (өзгертпейді)

Әр бөлік <!--depth-->…<!--/depth--> ішінде, қайта іске қосу қауіпсіз. Орындары басқа қабаттармен (math_easy_inject, math_explain,
math_pedagogy) қақтығыспайды: навигатор «Бір сөйлеммен» алдында, «Шығу тегі» «Қысқаша еске салу» алдында, зертхана
«Интерактивті есептер» алдында (есептер аймағынан тыс), қолданыс пен шеберлік «Қорытынды формулалар» алдында.
"""
import html
import importlib.util
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
import math_plan as P  # noqa: E402

SRC = ROOT / "tools" / "math_depth"
LECT = ROOT / "math" / "lectures"
OPEN, CLOSE = "<!--depth-->", "<!--/depth-->"
STRIP = re.compile(re.escape(OPEN) + r".*?" + re.escape(CLOSE) + r"\n?[ \t]*", re.S)

# AO17 түсіндіру стандарты: 10 деңгей (атаулары барлық академияда бірдей)
LEVELS = ["Интуиция", "Неге керек", "Шығу тегі", "Көрнекі бейне", "Механизм",
          "Формаль теория", "Қорытып шығару", "Тәжірибе", "Қолданыс", "Шеберлік"]
PATHS = [("quick", "Жылдам түсіну", [1, 2, 4, 9]),
         ("full", "Толық жол", list(range(1, 11))),
         ("uni", "Университет деңгейі", [5, 6, 7, 8, 10])]
NEW_IDS = ("origin", "lab", "apply", "mastery")


def md(t):
    return re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", html.escape(t, quote=False))


def _load(path):
    spec = importlib.util.spec_from_file_location(f"math_depth_{path.parent.name}_{path.stem}", path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod.DEPTH


def _strings(x):
    if isinstance(x, str):
        yield x
    elif isinstance(x, dict):
        for v in x.values():
            yield from _strings(v)
    elif isinstance(x, (list, tuple)):
        for v in x:
            yield from _strings(v)


def check(D, name):
    errs = []
    lv = D.get("levels") or []
    if len(lv) != 10:
        errs.append(f"деңгей саны {len(lv)}: дәл 10 керек")
    ids = [a for a, _ in lv]
    for need in NEW_IDS:
        if need not in ids:
            errs.append(f"деңгейлер ішінде «{need}» бөлімі жоқ")
    if len(set(ids)) != len(ids):
        errs.append("деңгейлер бір бөлімге қайталанып сілтейді")
    o = D.get("origin") or {}
    if not o.get("lead") or len(o.get("events") or []) < 3:
        errs.append("origin: lead және кемінде 3 оқиға керек")
    lab = D.get("lab") or {}
    for k in ("f", "tex", "a", "hs", "predict", "answer", "observe", "explain"):
        if k not in lab:
            errs.append(f"lab: «{k}» жоқ")
    hs = lab.get("hs") or []
    if not any(float(h) > 0 for h in hs) or not any(float(h) < 0 for h in hs) or any(float(h) == 0 for h in hs):
        errs.append("lab.hs: оң және теріс h керек, h = 0 болмайды")
    if len(D.get("apply") or []) < 3:
        errs.append("apply: кемінде 3 сала керек")
    dg = D.get("diagnose") or []
    if len(dg) < 3:
        errs.append("diagnose: кемінде 3 сұрақ керек")
    for i, q in enumerate(dg, 1):
        oks = [x for x in q["opts"] if x[1] is None]
        if len(oks) != 1:
            errs.append(f"diagnose {i}: дұрыс жауап дәл біреу болуы керек")
        if any(x[1] is not None and not (x[1] and x[2]) for x in q["opts"]) or len(q["opts"]) < 3:
            errs.append(f"diagnose {i}: әр қате жауапқа қате ойдың атауы мен түсіндірмесі керек (кемінде 3 нұсқа)")
        if not (q.get("follow") and all(q["follow"])):
            errs.append(f"diagnose {i}: тексеру сұрағы (follow) керек")
    cl = D.get("claims") or []
    if len(cl) < 3 or not any(c["true"] for c in cl) or all(c["true"] for c in cl):
        errs.append("claims: кемінде 3 тұжырым, шыны да, жалғаны да болсын")
    for s in _strings(D):
        if s.replace(r"\$", "").count("$") % 2:
            errs.append(f"жұп емес $: {s[:60]}")
        if "&lt;" in s or "&gt;" in s or "&amp;" in s:
            errs.append(f"HTML мнемоникасы жазылмайды (генератор өзі экрандайды): {s[:60]}")
        for m in re.finditer(r"\$([^$]+)\$", s):
            if re.search(r"[әғқңөұүһіА-Яа-яЁё]", m.group(1)):
                errs.append(f"TeX ішінде кирилл әрпі: ${m.group(1)[:40]}$")
    if errs:
        raise SystemExit(f"{name}: " + "; ".join(errs))
    return D


def verify(D, name):
    try:
        import sympy as sp
    except ImportError:
        raise SystemExit("math_depth: sympy орнатылмаған (pip install sympy)")
    ns = {k: getattr(sp, k) for k in dir(sp) if not k.startswith("_")}
    for s in "x t q w".split():
        ns[s] = sp.Symbol(s, real=True)
    safe = {"__builtins__": {}}
    bad = []

    def ev(src):
        return sp.sympify(eval(src, safe, ns))

    lab = D["lab"]
    x = ns["x"]
    f = sp.sympify(lab["f"].replace("^", "**").replace("abs(", "Abs("), locals={"x": x})
    a = sp.Rational(str(lab["a"]))
    d = sp.diff(f, x).subs(x, a)
    if sp.simplify(d - sp.Rational(str(lab["answer"]))) != 0:
        bad.append(f"{name} lab: f'({lab['a']}) = {d}, ал answer = {lab['answer']}")
    for k in lab.get("wrong", {}):
        if sp.Rational(str(k)) == d:
            bad.append(f"{name} lab.wrong: {k} - дұрыс жауап, қате болжам емес")
    tw = lab.get("twin")
    if tw:  # туындысы жоқ нүкте: оң және теріс жақты қатынастың шегі әртүрлі
        g = sp.sympify(tw["f"].replace("^", "**").replace("abs(", "Abs("), locals={"x": x})
        b, h = sp.Rational(str(tw["a"])), sp.Symbol("h", positive=True)
        r = sp.limit((g.subs(x, b + h) - g.subs(x, b)) / h, h, 0)
        L = sp.limit((g.subs(x, b - h) - g.subs(x, b)) / (-h), h, 0)
        if r == L:
            bad.append(f"{name} lab.twin: {tw['f']} функциясының {tw['a']}-дегі туындысы бар ({r}), «туындысы жоқ» мысал емес")
    for i, ap in enumerate(D["apply"], 1):
        for lhs, rhs in ap.get("v", []):
            try:
                ok = sp.simplify(ev(lhs) - ev(rhs)) == 0
            except Exception as e:  # noqa: BLE001
                ok, lhs = False, f"{lhs} (қате: {e})"
            if not ok:
                bad.append(f"{name} apply {i}: {lhs} ≠ {rhs}")
    return bad


def nav(D, key):
    lv = D["levels"]
    paths = "".join(f'<button type="button" data-path="{p}" aria-pressed="{"true" if p == "full" else "false"}">{html.escape(t)} <small>{len(ns)} деңгей</small></button>'
                    for p, t, ns in PATHS)
    items = "\n".join(f'          <li data-lv="{i}"><a href="#{aid}"><span class="mx-depth-n">{i:02d}</span><span class="mx-depth-name">{LEVELS[i - 1]}</span>'
                      f'<span class="mx-depth-d">{md(desc)}</span></a></li>' for i, (aid, desc) in enumerate(lv, 1))
    data = html.escape(json.dumps({p: ns for p, _, ns in PATHS}, separators=(",", ":")), quote=True)
    return f'''{OPEN}<nav class="mx-depth" aria-labelledby="depth-t" data-key="{key}" data-paths="{data}">
        <p class="mx-depth-t" id="depth-t">Тереңдікті таңдаңыз</p>
        <p class="mx-depth-lead">Сабақ 10 деңгейден тұрады: қарапайым суреттен университеттік дәлелге дейін. Деңгейді бассаңыз, сабақтың сол бөліміне өтесіз.</p>
        <div class="mx-depth-paths" role="group" aria-label="Оқу жолы" hidden>{paths}</div>
        <ol class="mx-depth-list">
{items}
        </ol>
        <p class="mx-depth-prog" aria-live="polite"></p>
      </nav>{CLOSE}
      '''


def origin(D):
    o = D["origin"]
    ev = "\n".join(f'        <li><span class="mx-t-when">{md(w)}</span> <b class="mx-t-who">{md(who)}</b><p>{md(t)}</p></li>' for w, who, t in o["events"])
    out = f'<p class="mx-o-outro"><b>Сабаққа байланысы.</b> {md(o["outro"])}</p>\n' if o.get("outro") else ""
    return f'''{OPEN}<h2 id="origin">Шығу тегі: ұғым қандай сұрақтан туды</h2>
      <p>{md(o["lead"])}</p>
      <ol class="mx-timeline">
{ev}
      </ol>
      {out}      {CLOSE}
      '''


def lab(D):
    L = D["lab"]
    cfg = {"f": L["f"], "a": L["a"], "hs": L["hs"], "answer": L["answer"]}
    if L.get("twin"):
        cfg["twin"] = {"f": L["twin"]["f"], "a": L["twin"]["a"]}
    a = L["a"]
    wrong = "".join(f'<p class="mx-lab-why" data-wrong="{html.escape(str(k))}" hidden>{md(t)}</p>' for k, t in L.get("wrong", {}).items())
    hs = "".join(f'<button type="button" data-h="{html.escape(h)}">h = {html.escape(h.replace(".", ","))}</button>' for h in L["hs"])
    twin = ""
    if L.get("twin"):
        T = L["twin"]
        twin = f'''
          <li class="mx-lab-step" data-step="twin"><h3>Тексер: туындысы жоқ нүкте</h3>
            <p>{md(T["note"])}</p>
            <p><button type="button" class="btn secondary" data-lab-twin>${md(T["tex"])}$ үшін өлшеу</button></p>
            <table class="math-table mx-lab-table" data-twin-table hidden><caption class="sr-only">Екінші функция үшін айырымдық қатынастар</caption>
              <thead><tr><th scope="col">$h$</th><th scope="col">Қатынас</th></tr></thead><tbody></tbody></table>
          </li>'''
    return f'''{OPEN}<h2 id="lab">Зертхана: алдымен болжа, сосын өлше</h2>
      <p>Ғалым алдымен болжайды, сосын өлшейді, соңында болжамы неге дұрыс не бұрыс болғанын түсіндіреді. Сіз де солай істейсіз: функция ${md(L["tex"])}$, нүкте $x={a}$.</p>
      <div class="mx-lab" data-lab="{html.escape(json.dumps(cfg, separators=(",", ":")), quote=True)}">
        <ol class="mx-lab-steps">
          <li class="mx-lab-step" data-step="predict"><h3>Болжа</h3>
            <p>{md(L["predict"])}</p>
            <form class="mx-lab-pred"><label>Болжамыңыз <input name="p" inputmode="decimal" autocomplete="off" required></label> <button class="btn" type="submit">Болжамды бекіту</button></form>
            <p class="mx-lab-fb" aria-live="polite"></p>
          </li>
          <li class="mx-lab-step" data-step="measure"><h3>Өлше</h3>
            <p>$h$ мәнін таңдаңыз: кестеге $\\frac{{f({a}+h)-f({a})}}{{h}}$ қатынасы қосылады. Оң да, теріс те $h$ алыңыз.</p>
            <div class="mx-lab-hs" role="group" aria-label="h мәні">{hs}</div>
            <table class="math-table mx-lab-table"><caption class="sr-only">Айырымдық қатынастар кестесі</caption>
              <thead><tr><th scope="col">$h$</th><th scope="col">$f({a}+h)$</th><th scope="col">Қатынас</th></tr></thead><tbody></tbody></table>
          </li>
          <li class="mx-lab-step" data-step="observe"><h3>Бақыла</h3>
            <p>{md(L["observe"])}</p>
            <p><button type="button" class="btn secondary" data-lab-reveal disabled>Өлшеуді болжаммен салыстыру</button> <small class="mx-lab-need">Алдымен болжаңыз және кемінде үш $h$ өлшеңіз (оң да, теріс те).</small></p>
            <p class="mx-lab-res" aria-live="polite"></p>{wrong}
          </li>
          <li class="mx-lab-step" data-step="explain"><h3>Түсіндір</h3>
            <p class="mx-lab-explain">{md(L["explain"])}</p>
          </li>{twin}
        </ol>
      </div>
      {CLOSE}
      '''


def apply_(D):
    items = "\n".join(f'''        <div class="mx-apply-i"><h3>{md(ap["area"])}</h3><p>{md(ap["what"])}</p><p>{md(ap["meaning"])}</p></div>''' for ap in D["apply"])
    return f'''<h2 id="apply">Қолданыс: бір ұғым, әртүрлі сала</h2>
      <p>Салалар әртүрлі, сұрақ біреу: бір шама сәл өзгергенде екіншісі қаншалықты тез өзгереді? Сол сұрақтың жауабы - туынды.</p>
      <div class="mx-apply">
{items}
      </div>
'''


SUP = str.maketrans("0123456789n", "⁰¹²³⁴⁵⁶⁷⁸⁹ⁿ")


def say(t):
    """Тек формуладан тұратын батырманың атауы (aria-label): KaTeX-тің MathML бөлігінен батырма атауы шықпайды (axe: button-name)."""
    if re.sub(r"\$[^$]*\$", "", t).strip():
        return ""
    s = re.sub(r"\^\{?([0-9n]+)\}?", lambda m: m.group(1).translate(SUP), t.replace("$", ""))
    s = s.replace(r"\infty", "∞").replace(r"\cdot", "·").replace("\\", "").replace("{", "").replace("}", "")
    return s.strip()


def mastery(D):
    o = []
    for i, q in enumerate(D["diagnose"], 1):
        btn = "".join(f'<button type="button" data-o="{j}"{" data-ok" if mis is None else ""}'
                      + (f' aria-label="{html.escape(say(t))}"' if say(t) else "") + f'>{md(t)}</button>' for j, (t, mis, _) in enumerate(q["opts"]))
        fb = "".join((f'<div class="mx-diag-fb ok" data-fb="{j}" hidden><p><b>Дұрыс.</b> Енді өзіңізді тексеріңіз.</p></div>' if mis is None
                      else f'<div class="mx-diag-fb bad" data-fb="{j}" hidden><p><b>Ойлау қатесі: {md(mis)}.</b> {md(ex)}</p><p class="mx-diag-again">Қайта таңдап көріңіз.</p></div>')
                     for j, (t, mis, ex) in enumerate(q["opts"]))
        fq, fa = q["follow"]
        o.append(f'''        <div class="mx-diag">
          <p class="mx-diag-q"><b>{i}.</b> {md(q["q"])}</p>
          <div class="mx-diag-opts" role="group" aria-label="{i}-сұрақтың жауап нұсқалары">{btn}</div>
          <div class="mx-diag-out" aria-live="polite">{fb}</div>
          <details class="mx-diag-follow" hidden><summary>Тексеру сұрағы: {md(fq)}</summary><p>{md(fa)}</p></details>
        </div>''')
    cl = []
    for c in D["claims"]:
        v = "1" if c["true"] else "0"
        cl.append(f'''        <div class="mx-claim" data-v="{v}">
          <p class="mx-claim-t">{md(c["claim"])}</p>
          <div class="mx-claim-btns" role="group" aria-label="Тұжырым шын ба, жалған ба"><button type="button" data-v="1">Шын</button><button type="button" data-v="0">Жалған</button></div>
          <div class="mx-claim-fb" aria-live="polite"><p hidden><b class="mx-claim-r"></b> Бұл тұжырым {"шын" if c["true"] else "жалған"}. {md(c["why"])}</p></div>
        </div>''')
    return f'''<h2 id="mastery">Шеберлік: ойлау қатесін тап</h2>
      <p>Қате жауаптың артында әдетте нақты бір қате ой тұрады. Төмендегі сұрақтарда әр қате нұсқа сондай бір ойдан шығады: таңдасаңыз, қай ой екенін және оны қалай түзетуге болатынын көресіз.</p>
{chr(10).join(o)}
      <h3>Шын ба, жалған ба?</h3>
      <p>Математик тұжырымды не дәлелдейді, не оған қарсы мысал табады. Алдымен өзіңіз шешіңіз, сосын түсіндірмені оқыңыз.</p>
{chr(10).join(cl)}
'''


def inject(page, D, key, name):
    page = STRIP.sub("", page)

    def before(p, marks, block):
        for m in marks:
            i = p.find(m)
            if i >= 0:
                return p[:i] + block + p[i:]
        raise SystemExit(f"{name}: орын табылмады: {marks}")

    # «Бір сөйлеммен» (math_easy_inject) <h2 id="goals"> алдында тұрады; навигатор одан бұрын
    page = before(page, ['<!--easy--><div class="mx-big">', '<h2 id="goals"'], nav(D, key))
    # Шығу тегі - стандарттағыдай интуициядан кейін (3-деңгей), ұқсастықтар мен белгілерден бұрын: белгілер кестесі
    # Лейбниц жазуын тарихтан кейін түсіндіреді. Басқа инъекторлардың блогы мен оның зәкірінің арасына кірмейміз.
    page = before(page, ['<!--easy--><div class="mx-analogy">', '<!--easy--><h2 id="symbols"', '<!--explain-->', '<h2 id="theory"'], origin(D))
    page = before(page, ['<h2 id="exercises"'], lab(D))
    page = before(page, ['<h2 id="summary"'], f"{OPEN}{apply_(D)}\n{mastery(D)}      {CLOSE}\n      ")
    for aid, _ in D["levels"]:
        if f'id="{aid}"' not in page:
            raise SystemExit(f"{name}: деңгейдің бөлімі бетте жоқ: #{aid}")
    return page


def main():
    chk = "--check" in sys.argv
    stale, bad, n = [], [], 0
    for si, sb in enumerate(P.SUBJECTS):
        slug = sb[1]
        if not (SRC / slug).is_dir():
            continue
        for k in range(1, len(sb[7]) + 1):
            f = SRC / slug / f"d{k}.py"
            if not f.exists():
                continue
            name = f"{slug}/d{k}.py"
            D = check(_load(f), name)
            bad += verify(D, name)
            p = LECT / f"week-{P.STARTS[si] + k - 1}.html"
            old = p.read_text(encoding="utf-8")
            new = inject(old, D, p.stem, name)
            n += 1
            if new != old:
                if chk:
                    stale.append(p.name)
                else:
                    p.write_text(new, encoding="utf-8")
    if bad:
        raise SystemExit("math_depth: тексеріс құлады:\n  " + "\n  ".join(bad))
    if chk and stale:
        raise SystemExit(f"math_depth: беттер ескірген {stale} - python3 tools/math_depth.py іске қосыңыз")
    print(f"math_depth: {n} сабақ" + (" сәйкес" if chk else ""))


if __name__ == "__main__":
    main()
