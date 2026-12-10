# © 2026 AO17 командасы. All Rights Reserved.
"""Code Exam Academy: academy/codeexam/index.html және екі модульдің 20 сабағы academy/codeexam/c01..c20.html (ағылшынша).
1-модуль «The Machine» (c01..c10, codeexam_content.py), 2-модуль «Rows of boxes» - массивтер (c11..c20, codeexam_content2.py);
әр модульдің соңғы сабағы - модуль емтиханы.

Халықаралық бағыттағы жеке академия: университеттің C++ / Java бағдарламалау емтиханына нөлден дайындайды. Сайттағы басқа
курстар мен Exam Lab-қа сүйенбейді: өз әдісі (Machine Method: Rule → Trace → Fade → Exam → Recall), өз «машинасы»
(codeexam_machine.py) және өз браузер қозғалтқышы (assets/js/codeexam.js). Мазмұн - codeexam_content.py, codeexam_content2.py.
Build кезінде әр бағдарлама екі тілге аударылып, машинада орындалады: трасса, шығыс, бос жолдың қабылданатын нұсқалары
(әрқайсысы орындалып, күтілген шығысты беруі керек), Parsons-тың дұрыс реттері (барлық ауыстыру тексеріледі) және
«қатені тап» сұрағының дұрыс емес нұсқалары (күтілген шығысты бермеуі керек) есептеледі. Нақты g++ / javac тексерісі -
tools/codeexam_verify.py, есебі docs/codeexam-verify.json; мазмұн өзгерсе, хэш сәйкес келмей, тексеріс тоқтайды.
Прогресс пен қайталау карталары тек осы құрылғыда: localStorage «ao17:codeexam».
"""
import hashlib
import html
import itertools
import json
import random
from pathlib import Path

import codeexam_content as CC
import codeexam_content2 as CC2
import codeexam_machine as M

E = lambda s: html.escape(str(s), quote=True)  # noqa: E731
ROOT = Path(__file__).resolve().parents[2]
DIR = "academy/codeexam"
REPORT = ROOT / "docs" / "codeexam-verify.json"
NAME, KK_DESC = "Code Exam Academy", "C++ және Java нөлден, ағылшын тілінде"
A1, A2 = "#a5b4fc", "#4338ca"
ICON = ('<rect x="7" y="9" width="34" height="24" rx="3"/><path d="M14 18l4 3-4 3M22 25h8"/><path d="M17 39h14M24 33v6"/>')
CARD = ("Университеттің бағдарламалау емтиханына нөлден дайындайтын жеке академия. Өз әдісі - Machine Method: кодты машина сияқты "
        "ойда орындау, трасса кестесі, сөнетін мысал, балмен бағаланатын емтихан сұрағы, аралықты қайталау.")
LANGS = ("cpp", "java")
LN = {"cpp": "C++", "java": "Java"}
STATIONS = [("rule", "Rule", "One rule of the machine, then watch it run step by step."),
            ("trace", "Trace", "Predict every step in a trace table; the first place your model splits from the machine is marked."),
            ("fade", "Fade", "A worked example, then the same idea with blanks, then the lines in your own order."),
            ("exam", "Exam", "Exam-style questions with marks and a mark scheme: output, find the bug, missing line."),
            ("recall", "Recall", "Spaced review cards from this and earlier lessons, scheduled on this device.")]
PASS = 0.6
MODULES = [(1, CC.MODULE, CC.LESSONS), (2, CC2.MODULE, CC2.LESSONS)]   # (нөмірі, (атауы, сипаттамасы), сабақтары)
LESSONS = [L for _m, _t, ls in MODULES for L in ls]
MOD_OF = {L["id"]: (m, t) for m, t, ls in MODULES for L in ls}
SCRIPTS = ("assets/js/codeexam.js",)
STYLES = ("assets/css/codeexam.css",)


# ---------------------------------------------------------------- есептеу
def _indent(line):
    return line[: len(line) - len(line.lstrip())]


def _render(lines, lang):
    return M.snippet(lines, lang)


def _types(lines):
    return M._types_in(lines)


def _outs(lines):
    return {lang: M.output(lines, lang) for lang in LANGS}


def _safe_outs(lines):
    try:
        return _outs(lines)
    except M.MachineError:
        return None


def program(lines):
    """Бағдарламаның екі тілдегі коды, қадамдары мен шығысы."""
    res = {"code": {}, "steps": {}, "out": {}}
    for lang in LANGS:
        r = M.run(lines, lang)
        res["code"][lang] = _render(lines, lang)
        res["steps"][lang] = [{"ln": s["ln"], "k": s["k"], "vars": s["vars"], "out": s["out"], "note": s["note"], "ans": s["ans"], "ask": s["ask"], "ch": s["ch"]} for s in r["steps"]]
        res["out"][lang] = r["out"]
    return res


def _with_notes(lines, notes):
    """Авторлық ескерту жолдың бірінші қадамына ғана қосылады (цикл жолы бірнеше рет орындалса да)."""
    p = program(lines)
    if not notes:
        return p
    for lang in LANGS:
        seen = set()
        for s in p["steps"][lang]:
            if s["ln"] in notes and s["ln"] not in seen:
                s["note"] += " " + notes[s["ln"]]
                seen.add(s["ln"])
    return p


def _accept(lines, idx, variants, ref):
    """Бос жолдың қабылданатын нұсқалары: әр нұсқа орындалып, екі тілде де эталон шығысын беруі керек."""
    ty = _types(lines)
    out = {lang: [] for lang in LANGS}
    progs = []
    for v in dict.fromkeys(variants):
        trial = lines[:idx] + [_indent(lines[idx]) + v.strip()] + lines[idx + 1:]
        got = _safe_outs(trial)
        if got != ref:
            raise ValueError(f"accepted answer does not reproduce the output: {v!r} → {got!r}, expected {ref!r}")
        progs.append(trial)
        for lang in LANGS:
            n = M.norm_code(M.render_line(v.strip(), lang, {**ty, **_types([v])}))
            if n not in out[lang]:
                out[lang].append(n)
    return out, progs


def _parsons(L, pz):
    """Parsons: дұрыс рет - машина эталон бағдарламамен бірдей шығыс беретін кез келген рет. Бастапқы мәндердің
    бірнеше нұсқасында («vary») да бірдей болуы керек, сонда кездейсоқ дұрыс шыққан қате логика өтпейді.
    Мәтіні бірдей жолдар (мысалы екі «}») бір рет саналады: браузер ретті мәтін бойынша салыстырады."""
    lines, k = pz["lines"], pz.get("fixed", 0)
    mov = lines[k:]
    variants = [lines] + [[v.get(i, x) for i, x in enumerate(lines)] for v in pz.get("vary", [])]
    refs = [_outs(v) for v in variants]
    ok, progs, seen = [], [], set()
    for perm in itertools.permutations(range(len(mov))):
        key = tuple(mov[i].strip() for i in perm)
        if key in seen:
            continue
        seen.add(key)
        if all(_safe_outs(v[:k] + [v[k + i] for i in perm]) == ref for v, ref in zip(variants, refs)):
            ok.append(list(perm))
            progs.append(lines[:k] + [mov[i] for i in perm])
    if list(range(len(mov))) not in ok:
        raise ValueError(f"{L['id']}: parsons reference order is not accepted")
    rnd = random.Random("ce-" + L["id"])
    order = list(range(len(mov)))
    oks = {tuple(mov[i].strip() for i in p) for p in ok}
    for _ in range(50):
        rnd.shuffle(order)
        if tuple(mov[i].strip() for i in order) not in oks:
            break
    return {"task": pz["task"], "fixed": {lang: [x.strip() for x in _render(lines, lang)[:k]] for lang in LANGS},
            "items": {lang: [x.strip() for x in _render(lines, lang)[k:]] for lang in LANGS},
            "start": order, "ok": ok, "out": refs[0]}, progs


def _shuffle(L, tag, xs):
    rnd = random.Random(f"ce-{L['id']}-{tag}")
    idx = list(range(len(xs)))
    rnd.shuffle(idx)
    return idx


def compute(L):
    """Сабақтың браузерге баратын дерегі және тексерілетін бағдарламалар тізімі."""
    progs = []
    d = {"id": L["id"], "n": int(L["id"][1:]), "title": L["title"], "kind": L.get("kind", "lesson")}
    if "machine" in L:
        d["machine"] = _with_notes(L["machine"]["lines"], L["machine"].get("notes"))
        progs.append(L["machine"]["lines"])
    if "trace" in L:
        d["trace"] = program(L["trace"]["lines"])
        progs.append(L["trace"]["lines"])
    if "fade" in L:
        F = L["fade"]
        w = F["worked"]
        d["worked"] = {"code": {lang: _render(w["lines"], lang) for lang in LANGS}, "out": _outs(w["lines"]), "explain": {str(k): v for k, v in w["explain"].items()}}
        progs.append(w["lines"])
        b = F["blanks"]
        ref = _outs(b["lines"])
        holes = {}
        for i, vs in b["holes"].items():
            acc, ps = _accept(b["lines"], i, vs, ref)
            holes[str(i)] = acc
            progs.extend(ps)
        d["blanks"] = {"task": b["task"], "code": {lang: _render(b["lines"], lang) for lang in LANGS}, "holes": holes, "out": ref}
        pz, ps = _parsons(L, F["parsons"])
        d["parsons"] = pz
        progs.extend(ps)
    if "exam" in L:
        qs = []
        for qi, q in enumerate(L["exam"]):
            t = q["type"]
            item = {"type": t, "marks": q["marks"], "scheme": q["scheme"]}
            if t == "output":
                item["code"] = {lang: _render(q["lines"], lang) for lang in LANGS}
                item["out"] = _outs(q["lines"])
                progs.append(q["lines"])
            elif t == "bug":
                lines, bi = q["lines"], q["bug"]
                ind = _indent(lines[bi])
                fixed = lines[:bi] + [ind + q["fixes"][0].strip()] + lines[bi + 1:]
                want = _outs(fixed)
                have = _outs(lines)
                if any(have[lang] == want[lang] for lang in LANGS):
                    raise ValueError(f"{L['id']} q{qi + 1}: the buggy program already prints the expected output")
                for f in q["fixes"][1:]:
                    trial = lines[:bi] + [ind + f.strip()] + lines[bi + 1:]
                    got = _safe_outs(trial)
                    if got is not None and any(got[lang] == want[lang] for lang in LANGS):
                        raise ValueError(f"{L['id']} q{qi + 1}: a wrong fix also produces the expected output: {f}")
                order = _shuffle(L, f"q{qi}", q["fixes"])
                ty = _types(lines)
                item["code"] = {lang: _render(lines, lang) for lang in LANGS}
                item["want"] = want
                item["have"] = have
                item["bug"] = bi
                item["fixes"] = {lang: [M.render_line(q["fixes"][j].strip(), lang, ty) for j in order] for lang in LANGS}
                item["fix"] = order.index(0)
                progs.extend([lines, fixed])
            elif t == "fill":
                lines, hi = q["lines"], q["hole"]
                ref = _outs(lines)
                acc, ps = _accept(lines, hi, q["accept"], ref)
                item["task"] = q["task"]
                item["code"] = {lang: _render(lines, lang) for lang in LANGS}
                item["hole"] = hi
                item["accept"] = acc
                item["out"] = ref
                progs.extend(ps)
            else:
                raise ValueError(f"unknown question type {t}")
            qs.append(item)
        d["exam"] = qs
    d["cards"] = [{"id": f"{L['id']}-{i + 1}", "q": q, "a": a} for i, (q, a) in enumerate(L["cards"])]
    return d, progs


_CACHE = {}


def data():
    if "d" not in _CACHE:
        lessons, progs = [], []
        for L in LESSONS:
            d, ps = compute(L)
            lessons.append(d)
            progs.extend(ps)
        uniq = list({json.dumps(p, ensure_ascii=False): p for p in progs}.values())
        _CACHE["d"] = (lessons, uniq)
    return _CACHE["d"]


def content_hash():
    _, progs = data()
    blob = json.dumps(sorted(json.dumps(p, ensure_ascii=False) for p in progs), ensure_ascii=False)
    return hashlib.sha256(blob.encode("utf-8")).hexdigest()[:16]


def report():
    return json.loads(REPORT.read_text(encoding="utf-8")) if REPORT.exists() else None


def stats():
    lessons, progs = data()
    marks = sum(q["marks"] for d in lessons for q in d.get("exam", []))
    return {"lessons": len(lessons), "programs": len(progs), "cards": sum(len(d["cards"]) for d in lessons), "questions": sum(len(d.get("exam", [])) for d in lessons), "marks": marks}


# ---------------------------------------------------------------- тексеріс
def validate():
    errs = []
    try:
        lessons, progs = data()
    except (M.MachineError, ValueError) as e:
        return [f"codeexam: {e}"]
    ids = [L["id"] for L in LESSONS]
    if ids != [f"c{i:02d}" for i in range(1, 10 * len(MODULES) + 1)]:
        errs.append("codeexam: модульдер c01..c10, c11..c20 ... сабақтарынан тұруы керек")
    for m, _t, ls in MODULES:
        if len(ls) != 10 or [L.get("kind") == "exam" for L in ls] != [False] * 9 + [True]:
            errs.append(f"codeexam: {m}-модульде 9 сабақ және соңында модуль емтиханы болуы керек")
    for L in LESSONS:
        exam = L.get("kind") == "exam"
        need = ("rule", "exam", "cards") if exam else ("rule", "machine", "trace", "fade", "exam", "cards")
        for k in need:
            if k not in L:
                errs.append(f"codeexam {L['id']}: «{k}» жоқ")
        if not exam and [q["type"] for q in L["exam"]] != ["output", "bug", "fill"]:
            errs.append(f"codeexam {L['id']}: емтихан бөлімі output, bug, fill сұрақтарынан тұруы керек")
        if not 2 <= len(L["cards"]) <= 4:
            errs.append(f"codeexam {L['id']}: 2-4 қайталау картасы керек")
        for q in L["exam"]:
            if q["type"] == "bug" and len(q["fixes"]) != 3:
                errs.append(f"codeexam {L['id']}: «қатені тап» сұрағында 3 түзету нұсқасы болуы керек")
        if "<script" in L["rule"] or "<img" in L["rule"]:
            errs.append(f"codeexam {L['id']}: ереже мәтінінде script/img болмауы керек")
        for k, v in (("trace", L.get("trace")), ("machine", L.get("machine"))):
            if v and len(M.run(v["lines"], "cpp")["steps"]) > 40:
                errs.append(f"codeexam {L['id']} {k}: тым көп қадам (40-тан аспауы керек)")
    r = report()
    if r is None:
        errs.append("codeexam: docs/codeexam-verify.json жоқ: python3 tools/codeexam_verify.py іске қосылмаған")
    else:
        if r.get("hash") != content_hash():
            errs.append("codeexam: мазмұн өзгерген, компилятор тексерісі ескірген: python3 tools/codeexam_verify.py іске қос")
        if r.get("fail"):
            errs.append(f"codeexam: компилятор тексерісінде {r['fail']} қате бар")
        if r.get("programs") != len(progs):
            errs.append("codeexam: тексерілген бағдарлама саны сәйкес емес")
    for f in SCRIPTS + STYLES:
        if not (ROOT / f).exists():
            errs.append(f"codeexam: {f} жоқ")
    return errs


# ---------------------------------------------------------------- беттер
def _json_script(obj):
    js = json.dumps(obj, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
    return f'<script type="application/json" id="ce-data">{js}</script>'


def _code_pre(lines, cls="ce-pre"):
    return f'<pre class="{cls}" tabindex="0"><code>{E(chr(10).join(lines))}</code></pre>'


def _shell(inner, lid=None):
    attr = f' data-ce-lesson="{lid}"' if lid else ' data-ce-home'
    return f"""  <div class="layout single wide">
    <article class="content ce" id="main" lang="en"{attr}>
{inner}
      <noscript><p class="ce-noscript">The interactive stations need JavaScript. The rules, code and questions above can still be read.</p></noscript>
    </article>
  </div>"""


def _langsw():
    return ('<div class="ce-langsw" role="group" aria-label="Exam language"><span class="ce-langsw-l">Exam language</span>'
            '<button type="button" data-ce-lang="cpp" aria-pressed="true">C++</button><button type="button" data-ce-lang="java" aria-pressed="false">Java</button></div>')


def _crumb(here):
    return (f'      <p class="ac-crumb"><a href="../../index.html#intl-academies" lang="kk">Басты бет</a> / '
            + (f'<a href="index.html">{NAME}</a> / {E(here)}' if here else NAME) + "</p>")


def lesson_html(L, d, prev_l, next_l, all_cards):
    n = d["n"]
    exam_only = d["kind"] == "exam"
    sts = [s for s in STATIONS if not exam_only or s[0] in ("rule", "exam", "recall")]
    nav = "".join(f'<li><a href="#{sid}" data-ce-st="{sid}"><span class="ce-sn">{i + 1}</span>{E(lbl)}<span class="ce-ss" data-ce-ss="{sid}"></span></a></li>' for i, (sid, lbl, _d) in enumerate(sts))
    num = {sid: i + 1 for i, (sid, _l, _d) in enumerate(sts)}
    pts = "".join(f"<li>{E(p)}</li>" for p in L["points"])
    full = ""
    if L.get("full_program"):
        demo = L["full_program"] if isinstance(L["full_program"], list) else ['println("Hello, exam!");']
        full = (f'<figure class="ce-full"><figcaption>A complete program. Every snippet in this academy is the inside of <code>main()</code>.</figcaption>'
                f'<div class="ce-full-g"><div><p class="ce-full-l">C++</p>{_code_pre(M.program(demo, "cpp").rstrip().split(chr(10)))}</div>'
                f'<div><p class="ce-full-l">Java</p>{_code_pre(M.program(demo, "java").rstrip().split(chr(10)))}</div></div></figure>')
    parts = [f"""      <header class="ce-head">
        <p class="ce-kicker">Module {MOD_OF[d["id"]][0]} · {E(MOD_OF[d["id"]][1][0])} · {"Module exam" if exam_only else f"Lesson {n}"}</p>
        <h1>{E(L["title"])}</h1>
        <p class="ce-big">{E(L["big"])}</p>
        {_langsw()}
        <ol class="ce-stations" aria-label="Stations of this lesson">{nav}</ol>
      </header>"""]
    machine = ""
    if not exam_only:
        machine = (f'<h3>Watch the machine</h3><p class="ce-intro">{E(L["machine"]["intro"])}</p>'
                   f'<div class="ce-machine" data-ce-machine>{_code_pre(d["machine"]["code"]["cpp"])}</div>')
    parts.append(f"""      <section class="ce-st" id="rule" aria-labelledby="h-rule">
        <h2 id="h-rule"><span class="ce-n">{num["rule"]}</span>Rule</h2>
        <div class="ce-rule"><p class="ce-rule-name">{E(L["rule_name"])}</p>{L["rule"]}<ul class="ce-points">{pts}</ul></div>
        {full}{machine}
      </section>""")
    if not exam_only:
        parts.append(f"""      <section class="ce-st" id="trace" aria-labelledby="h-trace">
        <h2 id="h-trace"><span class="ce-n">{num["trace"]}</span>Trace</h2>
        <p class="ce-intro">{E(L["trace"]["intro"])} Then type the whole output. Check as often as you like: the first row where your model splits from the machine is marked and explained.</p>
        <div class="ce-trace" data-ce-trace>{_code_pre(d["trace"]["code"]["cpp"])}</div>
      </section>""")
        F = L["fade"]
        parts.append(f"""      <section class="ce-st" id="fade" aria-labelledby="h-fade">
        <h2 id="h-fade"><span class="ce-n">{num["fade"]}</span>Fade</h2>
        <p class="ce-intro">Pattern: <b>{E(F["pattern"])}</b>. Three rounds, each with less help: read a worked example, fill two blank lines, then put the lines in order yourself.</p>
        <div class="ce-fade" data-ce-fade>{_code_pre(d["worked"]["code"]["cpp"])}</div>
      </section>""")
    marks = sum(q["marks"] for q in d["exam"])
    qs_static = "".join(f'<li><p><b>[{q["marks"]} marks]</b> {E({"output": "What does the program print?", "bug": "Find and fix the bug.", "fill": q.get("task", "")}[q["type"]])}</p>{_code_pre(q["code"]["cpp"])}</li>' for q in d["exam"])
    parts.append(f"""      <section class="ce-st" id="exam" aria-labelledby="h-exam">
        <h2 id="h-exam"><span class="ce-n">{num["exam"]}</span>{"Exam paper" if exam_only else "Exam"}</h2>
        <p class="ce-intro">{len(d["exam"])} questions, {marks} marks. Answer all of them, then hand in: each answer is marked against a mark scheme. Pass mark: {round(PASS * 100)}%. You can sit the paper again; your best mark is kept.</p>
        <div class="ce-exam" data-ce-exam><ol class="ce-qs-static">{qs_static}</ol></div>
      </section>""")
    parts.append(f"""      <section class="ce-st" id="recall" aria-labelledby="h-recall">
        <h2 id="h-recall"><span class="ce-n">{num["recall"]}</span>Recall</h2>
        <p class="ce-intro">Answer each card in your head, then reveal. Cards you know come back after longer and longer gaps (1, 3, 7, 14 and 30 days); cards you miss come back tomorrow.</p>
        <div class="ce-recall" data-ce-recall></div>
      </section>""")
    pv = f'<a class="ce-prev" href="{prev_l["id"]}.html">← {E(prev_l["title"])}</a>' if prev_l else '<a class="ce-prev" href="index.html">← Academy home</a>'
    nx = f'<a class="ce-next" href="{next_l["id"]}.html">{E(next_l["title"])} →</a>' if next_l else '<a class="ce-next" href="index.html">Academy home →</a>'
    parts.append(f'      <nav class="ce-pager" aria-label="Lessons">{pv}{nx}</nav>')
    payload = dict(d, cards_all=all_cards, pass_=PASS)
    body = _shell(_crumb("Module exam" if exam_only else f"Lesson {n}") + "\n" + "\n".join(parts), d["id"])
    body += "\n  " + _json_script(payload)
    return body


def _method():
    """Method and technique: the poster and the Machine Method (tools/academy/acadmethod.py, shared by all AO17 academies)."""
    import acadmethod
    return acadmethod.section_html("codeexam", "../../")


def _film():
    """The academy's own film (film/codeexam/, tools/film_kit.py)."""
    import film_kit as FK
    return FK.link_html("codeexam", "../../")


def index_html(lessons):
    st = stats()
    r = report() or {}
    by_id = {d["id"]: d for d in lessons}

    def rows(ls):
        return "".join(
            f'<li data-ce-row="{L["id"]}"><a href="{L["id"]}.html"><span class="ce-ln">{"Exam" if L.get("kind") == "exam" else by_id[L["id"]]["n"]}</span>'
            f'<span class="ce-lt"><b>{E(L["title"])}</b><small>{E(L["rule_name"])}</small></span><span class="ce-lp" data-ce-lp="{L["id"]}">Not started</span></a></li>'
            for L in ls)
    need = {1: "No programming experience needed.", 2: "Builds on module 1: loops, if and int division come back with every array."}
    maps = "\n".join(f"""      <section class="ce-sec" aria-labelledby="h-map{m}">
        <h2 id="h-map{m}">Module {m} · {E(t[0])}</h2>
        <p class="ce-gi">{E(t[1])}. Nine lessons and a module exam. {need.get(m, "")}</p>
        <ol class="ce-map">{rows(ls)}</ol>
      </section>""" for m, t, ls in MODULES)
    comp = r.get("compilers", {})
    proof = (f'<dl class="ce-nums"><div><dt>programs checked</dt><dd>{r.get("programs", "-")}</dd></div><div><dt>compiler runs</dt><dd>{r.get("runs", "-")}</dd></div>'
             f'<div><dt>exam questions</dt><dd>{st["questions"]}</dd></div><div><dt>recall cards</dt><dd>{st["cards"]}</dd></div></dl>')
    cards = [c for d in lessons for c in d["cards"]]
    inner = f"""{_crumb(None)}
      <header class="ce-hero">
        <div class="ce-hx">
          <p class="ce-kicker">AO17 International · taught in English</p>
          <h1>{NAME}</h1>
          <p class="ce-sub">C++ and Java from zero, for university programming exams.</p>
          <p class="ce-lede">Most first-year programming exams ask one thing in many forms: can you run code in your head exactly as the machine does? This academy teaches that skill from the very first line, with its own method and its own exercises.</p>
          {_langsw()}
          <p class="ce-cta"><a class="btn gold" href="c01.html" data-ce-continue>Start lesson 1</a> <a class="btn secondary" href="#recall">Today's recall <span data-ce-due>0</span></a></p>
          {_film()}
        </div>
        <figure class="ce-hero-m" aria-label="The machine: memory boxes and the output strip">
          <div class="ce-hm-boxes"><div class="ce-box"><span class="ce-bt">int</span><span class="ce-bn">a</span><span class="ce-bv">7</span></div><div class="ce-box"><span class="ce-bt">int</span><span class="ce-bn">b</span><span class="ce-bv">2</span></div><div class="ce-box is-ch"><span class="ce-bt">double</span><span class="ce-bn">d</span><span class="ce-bv">3.0</span></div></div>
          <pre class="ce-pre ce-hm-code" tabindex="0"><code>int a = 7;
int b = 2;
double d = a / b;</code></pre>
          <figcaption>Line 3: <code>a / b</code> → <code>7 / 2</code> → 3 (int division), stored in the double box as 3.0. C++ prints 3, Java prints 3.0.</figcaption>
        </figure>
      </header>
{_method()}
{maps}
      <section class="ce-sec" id="recall" aria-labelledby="h-rc">
        <h2 id="h-rc">Today's recall</h2>
        <p class="ce-gi">Cards from the lessons you have opened, due today on this device.</p>
        <div class="ce-recall" data-ce-recall></div>
      </section>
      <section class="ce-sec ce-proof" aria-labelledby="h-proof">
        <h2 id="h-proof">How the content is checked</h2>
        {proof}
        <ul class="ce-list">
          <li>Every program is written once in a small neutral form and translated to C++ and Java. The academy's own machine runs it to produce each trace step, each output and each explanation.</li>
          <li>Each program is then compiled and run with {E(comp.get("cpp", "g++"))} and {E(comp.get("java", "javac"))}; the real output must match the machine's output exactly, in both languages.</li>
          <li>Accepted answers for blank lines, every accepted order of a Parsons exercise and the correct fix of each bug are run the same way. Wrong fixes are checked to give a different output.</li>
          <li>Feedback is rule-based: it compares your answer with the machine's. No AI is used.</li>
        </ul>
      </section>
      <section class="ce-sec" aria-labelledby="h-limits">
        <h2 id="h-limits">Good to know</h2>
        <ul class="ce-list">
          <li>Modules 1 and 2 of the planned course are open. Later modules (functions, strings, classes, memory) are not written yet.</li>
          <li>Snippets cover the shared part of C++ and Java taught in first-year courses. Where the two languages print differently, the academy shows both.</li>
          <li>Progress and recall cards are stored on this device. If you sign in with an AO17 school account, your class teacher sees only which stations you finished, your exam score and when you finished a lesson: your answers and cards are not sent. This is not a certificate and is not affiliated with any university.</li>
        </ul>
        <p><button type="button" class="btn secondary" data-ce-reset>Delete my progress</button></p>
      </section>"""
    body = _shell(inner)
    body += "\n  " + _json_script({"home": True, "lessons": [{"id": d["id"], "kind": d["kind"], "title": d["title"]} for d in lessons], "cards_all": cards, "pass_": PASS})
    return body


def pages(page):
    lessons, _ = data()
    all_cards = []
    out = []
    desc = "Code Exam Academy: C++ and Java from zero for university programming exams, taught in English with the Machine Method."
    out.append((f"{DIR}/index.html", page(f"{DIR}/index.html", f"{NAME}: C++ and Java from zero", desc, index_html(lessons), intro="codeexam", scripts=SCRIPTS, styles=STYLES + ("assets/css/amt.css",))))
    for i, (L, d) in enumerate(zip(LESSONS, lessons)):
        all_cards = all_cards + [dict(c, lesson=d["n"]) for c in d["cards"]]
        prev_l = lessons[i - 1] if i else None
        next_l = lessons[i + 1] if i + 1 < len(lessons) else None
        rel = f"{DIR}/{d['id']}.html"
        title = f"{L['title']} - {NAME}"
        out.append((rel, page(rel, title, L["big"], lesson_html(L, d, prev_l, next_l, all_cards), scripts=SCRIPTS, styles=STYLES)))
    return out


def card_html(prefix=""):
    st = stats()
    return f'''      <a class="ac-card ac-card-x" id="codeexam-academy" href="{prefix}{DIR}/index.html" style="--a:{A1};--a2:{A2};--i:0" data-skill="codeexam">
        <span class="ac-world" aria-hidden="true"></span><span class="ac-door dl" aria-hidden="true"></span><span class="ac-door dr" aria-hidden="true"></span>
        <svg class="ac-ico" viewBox="0 0 48 48" aria-hidden="true">{ICON}</svg>
        <span class="ac-name">{NAME}</span>
        <span class="ac-en">{KK_DESC}</span>
        <span class="ac-desc">{E(CARD)}</span>
        <span class="ac-facts"><b>{st["lessons"]}</b> сабақ <b>{st["programs"]}</b> тексерілген бағдарлама</span>
        <span class="ac-go">Академияға кіру</span>
      </a>'''
