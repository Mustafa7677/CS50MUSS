# © 2026 AO17 командасы. All Rights Reserved.
"""«Мұғалімнің көмекшісі» (komekshi.html) мен үй тапсырмасының (auyl.html) академия дерегі.

Екі түрлі файл шығады, екеуі де сабақтың өз дерегінен алынады, қолмен ештеңе жазылмайды:
  * academy/<академия>/plan.js  - сабақ жоспарына керек мәлімет: мақсат, құрал, тест, ал сегіз қанаты дайын сабақта (tools/academy/wings/**)
    қосымша фильм, комикс, жағдаят, үлгі, ойын, ұғым, қолдану сұрақтары. Мұғалім академияны таңдағанда ғана жүктеледі;
  * academy/plan-index.js - әр сабақта қай формат бар: {"business": {"b01": "rfactsgk"}}. Дауысы жоқ сабақта «a» болмайды.
Форматы жоқ сабақта w өрісі жоқ: жоспар мақсаттан, құралдан және тесттен құралады.
Шақыру: tools/academy_build.py - write() не files(); қолмен: python3 tools/academy/wingplan.py [--check]
"""
import json
import re
import sys

import academies as AC
import codeexam as CE
import figs as FG
import platform_catalog as PC
import wingkit as WK
import winglib as WL

ROOT = AC.ROOT
INDEX = "academy/plan-index.js"
NOTE = "/* © 2026 AO17 командасы. All Rights Reserved. tools/academy/wingplan.py жасаған файл: қолмен түзетпеңіз. */\n"


def plain(h):
    """HTML не markdown-нан қарапайым мәтін."""
    t = re.sub(r"<[^>]+>", " ", str(h or ""))
    for a, b in (("&lt;", "<"), ("&gt;", ">"), ("&quot;", '"'), ("&nbsp;", " "), ("&amp;", "&"), ("**", ""), ("`", "")):
        t = t.replace(a, b)
    return re.sub(r"\s+", " ", t).replace(" ,", ",").replace(" .", ".").strip()


def quiz(rows):
    return [[plain(q[0]), [plain(o) for o in q[1]], q[2], plain(q[3])] for q in rows]


def wings(S, L, w):
    """Сегіз қанаттан жоспарға керегі ғана."""
    au, F, C, sh = WK.audio_of(S.ID, L["id"], w), w["film"], w["case"], WK.shown
    ask = next((s["ask"] for s in F["sc"] if s.get("ask")), None)
    sec = round(au["f"]["d"]) if au["f"] else round(WL.film_seconds(F))
    last = w["comic"]["panels"][-1]
    d = {"f": [F["t"], sec, 1 if au["f"] else 0] + ([sh(ask[0])] if ask else []),
         "c": [w["comic"]["t"], len(w["comic"]["panels"]), sh(last["say"][-1][1]) if last.get("say") else ""],
         "s": [C["t"], C["role"], len(C["steps"]), C["steps"][0]["q"], [o[0] for o in C["steps"][0]["o"]]],
         "m": [w["model"].get("t", ""), len(w["model"]["parts"])], "b": [w["bug"].get("t", ""), len(w["bug"]["bad"])],
         "o": [w["order"]["q"], w["order"]["s"]], "g": [w["sort"]["q"], w["sort"]["bins"]],
         "x": [[a, 1 if b else 0, c] for a, b, c in w["facts"]][:6], "k": [[sh(t[0]), t[1], sh(t[2])] for t in w["terms"]],
         "q": [[q[0], q[1], q[2], q[3][q[2]]] for q in w["quiz"]], "t": [w["teach"][0], list(w["teach"][1])],
         "n": [[q, FG.nb(str(v).replace(".", ",")), unit, why] for q, _e, v, _tol, unit, why in w.get("num", ())][:2]}
    if w.get("fig"):
        d["fig"] = 1
    if w.get("lab"):
        d["l"] = w["lab"]["lang"]
    return WK._deep(d, lambda k, v: v)


def codes(S, L, w):
    a = WK.audio_of(S.ID, L["id"], w)
    return "rf" + ("a" if a["f"] or a["q"] else "") + "ctsgk"


def skill(S):
    W, st = WK.load(S.ID), {s[0]: s[1] for s in S.CC.STAGES}
    for L in S.CC.LESSONS:
        w = W.get(L["id"])
        d = {"id": L["id"], "t": L["kk"], "en": L.get("en", ""), "st": plain(st.get(L["stage"], "")), "min": L.get("min", 25), "goal": plain(L["goal"]),
             "tool": [plain(L.get("tool_title", "")), plain(L.get("tool_intro", ""))], "ck": [plain(c) for c in L.get("check", ())], "q": quiz(L["quiz"])}
        if w:
            d["w"] = wings(S, L, w)
        yield d, codes(S, L, w) if w else "rt"


def lab(a):
    L3 = AC._lab3d()
    _, by, _ = L3.data()
    for k in a["labs"]:
        for L in by[k]:
            Q = [q for s in L["steps"] for q in (s.get("quiz") or [])]
            if L.get("quiz"):
                Q += [q for q in L["quiz"] if isinstance(q, dict)]
            rows = [[q["question"], q["options"], q["answer"], next((q[k] for k in ("explanation", "explain", "why") if q.get(k)), "")] for q in Q if isinstance(q.get("answer"), int) and len(q.get("options") or ()) > 1]
            yield {"id": L["id"], "t": L3.kk(L), "en": L.get("title", ""), "st": L3.LAB_KK.get(k, k), "min": L.get("estimatedMinutes", 15), "goal": plain(L["summary"]), "lab": k,
                   "tool": ["3D зертхана", ""], "ck": [plain(o["text"]) for s in L["steps"] for o in (s.get("objectives") or ())][:6], "q": quiz(rows)}, "rt"


def exam():
    """Code Exam Academy: сабақ ағылшынша, тест пен балл жүйесі емтихан бөлімінде."""
    for L in CE.LESSONS:
        yield {"id": L["id"], "t": L["title"], "en": "", "st": L.get("rule_name", ""), "min": 30, "goal": plain(L.get("big", "")), "tool": ["Memory machine" if L.get("machine") else "Exam practice", ""],
               "ck": [plain(p) for p in L.get("points", ())][:6], "q": []}, "rt"


def data():
    """[(академия id, атауы, [сабақтар], {сабақ: форматтар})] - каталогтың ретімен."""
    specs = {S.ID: S for g in (AC.skill_academies(), AC.pro_academies(), AC.future_academies(), AC.market_academies(), AC.d8_academies()) for S in g}
    labs = {a["id"]: a for a in AC.ACADEMIES}
    out = []
    for a in PC.catalog()["academies"]:
        rows = list(skill(specs[a["id"]]) if a["type"] == "skill" else lab(labs[a["id"]]) if a["type"] == "lab" else exam())
        if [r["id"] for r, _ in rows] != [x["id"] for x in a["lessons"]]:
            raise SystemExit(f"wingplan: {a['id']}: сабақтар каталогпен сәйкес емес")
        out.append((a["id"], a["kk"], [r for r, _ in rows], {r["id"]: c for r, c in rows}))
    return out


def files():
    """{жолы: мәтіні}: academy_build.py --check осымен салыстырады."""
    js = lambda x: json.dumps(x, ensure_ascii=False, separators=(",", ":"))  # noqa: E731
    D = data()
    out = {f"academy/{aid}/plan.js": NOTE + f"(window.AO17Plan = window.AO17Plan || {{}})[{js(aid)}] = " + js({"id": aid, "kk": kk, "lessons": ls}) + ";\n" for aid, kk, ls, _ in D}
    out[INDEX] = NOTE + "window.AO17Formats = " + js({aid: c for aid, _kk, _ls, c in D}) + ";\n"
    return out


def write():
    n = 0
    for rel, text in files().items():
        p = ROOT / rel
        if not p.exists() or p.read_text(encoding="utf-8") != text:
            p.write_text(text, encoding="utf-8")
            n += 1
    return n


def check():
    return [f"{rel}: ескірген, python3 tools/academy/wingplan.py іске қос" for rel, text in files().items() if not (ROOT / rel).exists() or (ROOT / rel).read_text(encoding="utf-8") != text]


if __name__ == "__main__":
    if "--check" in sys.argv:
        bad = check()
        print("\n".join(bad) or "wingplan: файлдар өзекті")
        sys.exit(bool(bad))
    print("wingplan:", write(), "файл жаңарды")
