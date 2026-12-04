#!/usr/bin/env python3
# © 2026 AO17 командасы. All Rights Reserved.
"""Code Exam Academy: әр бағдарламаны нақты g++ және javac-пен компиляциялап, шығысы академия машинасының
(tools/academy/codeexam_machine.py) шығысымен дәл бірдей екенін тексереді. Нәтиже: docs/codeexam-verify.json.

    python3 tools/codeexam_verify.py

Тексерілетіні: машинаның әр бағдарламасы, трасса бағдарламалары, сөнетін мысалдың барлық раунды, бос жолдың әр
қабылданатын нұсқасы, Parsons-тың әр дұрыс реті, емтихандағы бағдарламалар (қате және түзетілген нұсқасы).
Есепте мазмұнның хэші бар: мазмұн өзгерсе, tools/academy_build.py --check осы тексерісті қайта іске қосуды талап етеді.
CI-да компилятор жоқ болуы мүмкін, сондықтан есеп репозиторийде сақталады (Exam Lab-тағыдай).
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
import codeexam as X  # noqa: E402
import codeexam_machine as M  # noqa: E402


def version(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    return (r.stdout or r.stderr).strip().splitlines()


def main():
    _, progs = X.data()
    tmp = Path(tempfile.mkdtemp(prefix="cev-"))
    jobs = []
    for i, lines in enumerate(progs):
        for lang in ("cpp", "java"):
            jobs.append((i, lang, lines, M.output(lines, lang)))

    def cpp(job):
        i, _lang, lines, want = job
        src, exe = tmp / f"p{i}.cpp", tmp / f"p{i}"
        src.write_text(M.program(lines, "cpp"), encoding="utf-8")
        c = subprocess.run(["g++", "-std=c++17", "-O0", "-o", str(exe), str(src)], capture_output=True, text=True)
        if c.returncode:
            return job, None, c.stderr[:400]
        r = subprocess.run([str(exe)], capture_output=True, text=True, timeout=10)
        return job, r.stdout, ""

    jdir = tmp / "java"
    jdir.mkdir()
    for i, lines in enumerate(progs):
        (jdir / f"P{i}.java").write_text(M.program(lines, "java").replace("public class Main", f"public class P{i}", 1), encoding="utf-8")
    jc = subprocess.run(["javac", "-d", str(jdir)] + [str(p) for p in sorted(jdir.glob("*.java"))], capture_output=True, text=True)
    env = dict(os.environ, JAVA_TOOL_OPTIONS="", _JAVA_OPTIONS="")

    def java(job):
        i, _lang, lines, want = job
        if not (jdir / f"P{i}.class").exists():
            return job, None, jc.stderr[:400]
        r = subprocess.run(["java", "-Xshare:auto", "-cp", str(jdir), f"P{i}"], capture_output=True, text=True, timeout=20, env=env)
        return job, r.stdout, r.stderr[:200] if r.returncode else ""

    with ThreadPoolExecutor(max_workers=8) as ex:
        results = list(ex.map(lambda j: cpp(j) if j[1] == "cpp" else java(j), jobs))
    fails = []
    for (i, lang, lines, want), got, err in results:
        if got != want:
            fails.append({"program": i, "lang": lang, "want": want, "got": got, "err": err, "code": M.program(lines, lang)})
    gpp = version(["g++", "--version"])[0]
    jv = [x for x in version(["javac", "-version"]) if x.startswith("javac")][0]
    rep = {
        "format": "ao17-codeexam-verify", "version": 1, "hash": X.content_hash(), "programs": len(progs), "runs": len(jobs),
        "fail": len(fails), "failures": fails[:20],
        "compilers": {"cpp": f"g++ {gpp.split()[-1]} (C++17)", "java": jv.replace("javac", "javac").split("-")[0].strip()},
    }
    X.REPORT.write_text(json.dumps(rep, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"codeexam verify: {len(progs)} programs, {len(jobs)} runs, fail {len(fails)}")
    for f in fails[:5]:
        print(f"  program {f['program']} {f['lang']}: want {f['want']!r} got {f['got']!r} {f['err']}")
    return 1 if fails else 0


if __name__ == "__main__":
    sys.exit(main())
