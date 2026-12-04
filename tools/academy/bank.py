# © 2026 AO17 командасы. All Rights Reserved.
"""«Build a Bank» миссиясы: academy/bank/index.html және 6 кезең academy/bank/s1..s6.html (қазақша).

Exam Lab-тың 5-6-деңгейінің (класстар, ерекшеліктер, мұрагерлік, полиморфизм) жалғасы: студент шағын банктің бағдарламалық
моделін C++ не Java-да нөлден құрайды. Әр кезең - тапсырма билеті (командалар, шығыс пішімі, қателердің реті), теория,
кеңестер, браузердегі редактор және тесттер (assets/js/bank.js, интерпретатор - assets/js/xl-interp.js). Өткен соң AO17
эталоны, код шолуының тізімі және типтік қателер ашылады.

Дерек build кезінде есептеледі:
- эталон: bank_ref/bank.cpp | bank.java, кезеңге қарай кесіледі (bank_cut.py, //#if N ... //#end);
- тесттер: bank_oracle.py - спецификацияның эталоннан бөлек жазылған үлгісі (шекаралық, кездейсоқ және ұзын тесттер);
- типтік қателер: bank_content.py-дағы патчтар эталонға қолданылады.
Нақты тексеріс - tools/bank_verify.py: эталондар g++ / javac-пен және браузер интерпретаторымен (tools/bank_xli.js) оракулмен
дәл сәйкес келуі, әр типтік қатенің кемінде бір тестте құлауы, бастапқы кодтың компиляциялануы және теориядағы бағдарламалардың
шығысы. Есебі docs/bank-verify.json; мазмұн өзгерсе, хэш сәйкес келмей, тексеріс тоқтайды.
Прогресс тек осы құрылғыда: localStorage «ao17:bank».
"""
import hashlib
import html
import json
from pathlib import Path

import bank_content as BC
import bank_cut
import bank_oracle as O

E = lambda s: html.escape(str(s), quote=True)  # noqa: E731
ROOT = Path(__file__).resolve().parents[2]
DIR = "academy/bank"
REF = Path(__file__).resolve().parent / "bank_ref"
REPORT = ROOT / "docs" / "bank-verify.json"
NAME = "Build a Bank"
LANGS = ("cpp", "java")
LN = {"cpp": "C++", "java": "Java"}
STEPS = 400000   # бір тесттің операция шегі: эталонға шамамен 12 000 жеткілікті
SCRIPTS = ("assets/js/xl-interp.js", "assets/js/ao17-editor.js", "assets/js/bank.js")
STYLES = ("assets/css/ao17-editor.css", "assets/css/bank.css")


# ---------------------------------------------------------------- есептеу
def ref_source(lang):
    return (REF / f"bank.{lang}").read_text(encoding="utf-8")


def ref(stage, lang):
    return bank_cut.cut(ref_source(lang), stage)


def patch(src, pairs, label):
    for old, new in pairs:
        n = src.count(old)
        if n != 1:
            raise ValueError(f"bank {label}: патчтың ескі мәтіні {n} рет кездеседі (1 болуы керек): {old[:60]!r}")
        src = src.replace(old, new)
    return src


def wrong_langs(w):
    return [lang for lang in LANGS if "both" in w or lang in w]


def wrong_code(stage, w, lang):
    return patch(ref(stage, lang), list(w.get("both", [])) + list(w.get(lang, [])), f"{BC.STAGES[stage - 1]['id']}-{w['id']} {lang}")


def why(w, lang):
    return w["why"][lang] if isinstance(w["why"], dict) else w["why"]


_CACHE = {}


def data():
    """Әр кезеңнің браузерге баратын дерегі: эталон, бастапқы код, тесттер, типтік қателер."""
    if "d" in _CACHE:
        return _CACHE["d"]
    out = []
    for i, st in enumerate(BC.STAGES, 1):
        tests = O.tests(i)
        d = {
            "id": st["id"], "n": i, "title": st["title"],
            "ref": {lang: ref(i, lang) for lang in LANGS},
            "start": {lang: (BC.STARTER[lang] if i == 1 else ref(i - 1, lang)) for lang in LANGS},
            "tests": [{"tag": t["tag"], "input": t["input"], "output": t["output"]} for t in tests],
            "wrongs": [],
            "cmds": O.commands(i),
        }
        for w in st["wrongs"]:
            d["wrongs"].append({"id": f"{st['id']}-{w['id']}", "title": w["title"], "langs": wrong_langs(w),
                                "why": {lang: why(w, lang) for lang in wrong_langs(w)},
                                "code": {lang: wrong_code(i, w, lang) for lang in wrong_langs(w)}})
        out.append(d)
    _CACHE["d"] = out
    return out


def content_hash():
    blob = json.dumps({"stages": [{k: d[k] for k in ("ref", "start", "tests", "wrongs")} for d in data()],
                       "demos": BC.DEMOS, "steps": STEPS}, ensure_ascii=False, sort_keys=True)
    return hashlib.sha256(blob.encode("utf-8")).hexdigest()[:16]


def report():
    return json.loads(REPORT.read_text(encoding="utf-8")) if REPORT.exists() else None


def stats():
    st = data()
    return {"stages": len(st), "tests": sum(len(d["tests"]) for d in st), "commands": sum(t["input"].count("\n") for d in st for t in d["tests"]),
            "wrongs": sum(len(d["wrongs"]) for d in st)}


# ---------------------------------------------------------------- тексеріс
def validate():
    errs = []
    try:
        stages = data()
    except (ValueError, IndexError, KeyError) as e:
        return [f"bank: {e}"]
    if [d["id"] for d in stages] != [f"s{i}" for i in range(1, 7)]:
        errs.append("bank: миссия s1..s6 кезеңдерінен тұруы керек")
    for st, d in zip(BC.STAGES, stages):
        for k in ("ticket", "commands", "errors", "learn", "hints", "review", "wrongs"):
            if not st.get(k):
                errs.append(f"bank {st['id']}: «{k}» жоқ")
        if len(st["hints"]) != 3:
            errs.append(f"bank {st['id']}: 3 кеңес керек")
        if not 8 <= len(d["tests"]) <= 14:
            errs.append(f"bank {st['id']}: 8-14 тест керек")
        for t in d["tests"]:
            if O.expected(d["n"], t["input"]) != t["output"]:
                errs.append(f"bank {st['id']}: тесттің шығысы оракулмен сәйкес емес")
        for lang in LANGS:
            if d["ref"][lang] == d["start"][lang]:
                errs.append(f"bank {st['id']} {lang}: бастапқы код эталонмен бірдей")
        for _t, _txt, demo in st["learn"]:
            if demo and demo not in BC.DEMOS:
                errs.append(f"bank {st['id']}: «{demo}» бағдарламасы жоқ")
        for c, _o, _n in st["commands"]:
            if c.split()[0] not in O.CMDS[d["n"]]:
                errs.append(f"bank {st['id']}: {c.split()[0]} бұл кезеңнің командасы емес")
    r = report()
    if r is None:
        errs.append("bank: docs/bank-verify.json жоқ: python3 tools/bank_verify.py іске қосылмаған")
    else:
        if r.get("hash") != content_hash():
            errs.append("bank: мазмұн өзгерген, тексеріс ескірген: python3 tools/bank_verify.py іске қос")
        if r.get("fail"):
            errs.append(f"bank: тексерісте {r['fail']} қате бар")
        ids = {w["id"] for d in stages for w in d["wrongs"]}
        if set(r.get("wrongs", {})) != ids:
            errs.append("bank: есептегі типтік қателер тізімі мазмұнмен сәйкес емес")
    for f in SCRIPTS + STYLES:
        if not (ROOT / f).exists():
            errs.append(f"bank: {f} жоқ")
    return errs
