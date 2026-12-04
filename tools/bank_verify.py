#!/usr/bin/env python3
# © 2026 AO17 командасы. All Rights Reserved.
"""«Build a Bank»: миссияның барлық кодын нақты компилятормен және браузер интерпретаторымен тексереді.
Нәтиже: docs/bank-verify.json (tools/academy/bank.py оның хэшін мазмұнмен салыстырады).

    python3 tools/bank_verify.py

1. Эталон: 6 кезең x 2 тіл. g++ (C++17, -Wall -Wextra -Werror) және javac (-Xlint:all -Werror) ескертусіз компиляциялайды;
   әр тестте шығыс оракулдың (tools/academy/bank_oracle.py) шығысымен дәл бірдей.
2. Браузер интерпретаторы (assets/js/xl-interp.js, tools/bank_xli.js): эталон әр тесттен өтеді, операция саны шектен төмен.
3. Типтік қателер: әрқайсысы компиляцияланады және g++/javac-та да, интерпретаторда да кемінде бір тестте құлайды.
4. Бастапқы код (1-кезең) g++, javac және интерпретаторда компиляцияланады.
5. Теориядағы толық бағдарламалар g++ / javac-пен іске қосылады, шығысы мазмұндағымен дәл бірдей.
"""
import json
import os
import subprocess
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools" / "academy"))
import bank as B  # noqa: E402
import bank_content as BC  # noqa: E402

ENV = dict(os.environ, JAVA_TOOL_OPTIONS="", _JAVA_OPTIONS="")


def norm(s):
    return "\n".join(ln.rstrip() for ln in s.replace("\r", "").split("\n")).rstrip("\n")


def version(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    return (r.stdout or r.stderr).strip().splitlines()


def build(tmp, key, lang, src, strict):
    """Бағдарламаны компиляциялайды: (іске қосу командасы, қате мәтіні)."""
    d = tmp / key
    d.mkdir(parents=True, exist_ok=True)
    if lang == "cpp":
        (d / "main.cpp").write_text(src, encoding="utf-8")
        flags = ["-Wall", "-Wextra", "-Werror"] if strict else ["-w"]
        c = subprocess.run(["g++", "-std=c++17", "-O1", *flags, "-o", str(d / "main"), str(d / "main.cpp")], capture_output=True, text=True)
        return ([str(d / "main")], c.stderr[:600]) if c.returncode == 0 else (None, c.stderr[:600])
    (d / "Main.java").write_text(src, encoding="utf-8")
    flags = ["-Xlint:all", "-Werror"] if strict else ["-nowarn"]
    c = subprocess.run(["javac", *flags, "-d", str(d), str(d / "Main.java")], capture_output=True, text=True, env=ENV)
    return (["java", "-Xshare:auto", "-cp", str(d), "Main"], c.stderr[:600]) if c.returncode == 0 else (None, c.stderr[:600])


def run(cmd, inp, cwd=None):
    r = subprocess.run(cmd, input=inp, capture_output=True, text=True, timeout=30, env=ENV, cwd=cwd)
    return r.stdout


def main():
    stages = B.data()
    tmp = Path(tempfile.mkdtemp(prefix="bank-"))
    fails = []

    def fail(kind, what, detail):
        fails.append({"kind": kind, "what": what, "detail": detail})

    # ---- 1. эталон + 3. типтік қателер (g++ / javac)
    jobs = []
    for d in stages:
        for lang in B.LANGS:
            jobs.append(("ref", f"{d['id']}-{lang}", lang, d["ref"][lang], d["tests"]))
        for w in d["wrongs"]:
            for lang in w["langs"]:
                jobs.append(("wrong", f"{w['id']}-{lang}", lang, w["code"][lang], d["tests"]))
    jobs.append(("start", "start-cpp", "cpp", BC.STARTER["cpp"], []))
    jobs.append(("start", "start-java", "java", BC.STARTER["java"], []))

    def native(job):
        kind, key, lang, src, tests = job
        cmd, err = build(tmp, key, lang, src, strict=(kind == "ref"))
        if cmd is None:
            return job, {"ce": err}
        first = None
        for i, t in enumerate(tests):
            got = run(cmd, t["input"])
            if norm(got) != norm(t["output"]):
                first = {"i": i, "got": got[-400:]}
                break
        return job, {"first": first}

    with ThreadPoolExecutor(max_workers=8) as ex:
        nat = list(ex.map(native, jobs))
    wrongs = {}
    runs = 0
    for (kind, key, lang, _src, tests), r in nat:
        runs += len(tests) if not r.get("first") else r["first"]["i"] + 1
        if "ce" in r:
            fail("compile", key, r["ce"])
            continue
        if kind == "ref" and r["first"]:
            fail("ref", key, f"тест {r['first']['i']}: {r['first']['got']}")
        if kind == "wrong":
            wid = key.rsplit("-", 1)[0]
            wrongs.setdefault(wid, {})[lang] = {"native": r["first"]["i"] if r["first"] else None}
            if not r["first"]:
                fail("wrong-native", key, "типтік қате барлық тесттен өтіп кетті")

    # ---- 2. браузер интерпретаторы
    xjobs = [{"id": key, "lang": lang, "src": src, "stop": kind != "ref",
              "tests": tests if kind != "start" else [{"input": "OPEN Aru 1.00\n", "output": ""}]}
             for (kind, key, lang, src, tests) in jobs]
    jf = tmp / "xli.json"
    jf.write_text(json.dumps(xjobs, ensure_ascii=False), encoding="utf-8")
    xr = subprocess.run(["node", str(ROOT / "tools" / "bank_xli.js"), str(jf), str(B.STEPS)], capture_output=True, text=True, timeout=600)
    if xr.returncode:
        print(xr.stderr[:2000])
        return 2
    xres = {x["id"]: x["results"] for x in json.loads(xr.stdout)}
    max_steps = 0
    for (kind, key, lang, _src, tests) in jobs:
        res = xres[key]
        if kind == "ref":
            bad = [i for i, x in enumerate(res) if not x["pass"]]
            max_steps = max([max_steps] + [x["steps"] for x in res])
            if bad or len(res) != len(tests):
                fail("ref-xli", key, res[bad[0]]["err"] if bad else "тесттер толық орындалмады")
        elif kind == "wrong":
            wid = key.rsplit("-", 1)[0]
            first = next((i for i, x in enumerate(res) if not x["pass"]), None)
            if first is not None and res[first]["err"].startswith(("syntax", "unsupported")):
                fail("wrong-xli", key, f"интерпретатор компиляцияламады: {res[first]['err']}")
            wrongs[wid][lang]["xli"] = first
            if first is None:
                fail("wrong-xli", key, "типтік қате интерпретаторда барлық тесттен өтіп кетті")
        else:
            if res[0]["err"].startswith(("syntax", "unsupported")):
                fail("start-xli", key, res[0]["err"])

    # ---- 5. теориядағы бағдарламалар
    demos = 0
    for name, demo in BC.DEMOS.items():
        for lang in B.LANGS:
            cmd, err = build(tmp, f"demo-{name}-{lang}", lang, demo[lang], strict=True)
            if cmd is None:
                fail("demo-compile", f"{name}-{lang}", err)
                continue
            wd = tmp / f"demo-{name}-{lang}-run"
            wd.mkdir()
            got = run(cmd, "", cwd=str(wd))
            demos += 1
            if got != demo["out"][lang]:
                fail("demo", f"{name}-{lang}", f"күтілген {demo['out'][lang]!r}, шыққаны {got!r}")

    gpp = version(["g++", "--version"])[0]
    jv = [x for x in version(["javac", "-version"]) if x.startswith("javac")][0]
    st = B.stats()
    rep = {
        "format": "ao17-bank-verify", "version": 1, "hash": B.content_hash(),
        "stages": st["stages"], "tests": st["tests"], "commands": st["commands"], "runs": runs, "demos": demos,
        "steps": {"limit": B.STEPS, "reference_max": max_steps},
        "wrongs": dict(sorted(wrongs.items())),
        "fail": len(fails), "failures": fails[:20],
        "compilers": {"cpp": f"g++ {gpp.split()[-1]} (C++17)", "java": jv.split("-")[0].strip()},
    }
    B.REPORT.write_text(json.dumps(rep, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"bank verify: {st['stages']} кезең, {st['tests']} тест, {len(jobs)} бағдарлама, {runs} іске қосу, {demos} мысал, "
          f"типтік қате {len(wrongs)}, эталонның ең көп операциясы {max_steps}, қате {len(fails)}")
    for f in fails[:8]:
        print(f"  {f['kind']} {f['what']}: {str(f['detail'])[:300]}")
    return 1 if fails else 0


if __name__ == "__main__":
    sys.exit(main())
