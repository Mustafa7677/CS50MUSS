# © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама (LICENSE-PROPRIETARY.md, COPYRIGHT.md).
"""Математика глоссарийінің анықтамалары (assets/data/math-terms-<slug>.js ішіндегі «def»).

tools/math_lesson_gen.py анықтама ретінде терминнің сабақта алғаш кездескен абзацын алады. Көп жағдайда ол - дәлелдің басы не басқа
ұғымның анықтамасы. Сондықтан әр термин екі жолдың бірімен түзетіледі:
  1) tools/math_src/defs.json: қолмен жазылған әрі екінші адам тексерген анықтама («english|қазақша» кілтімен);
  2) қалғандары: сол абзацтың терминді шынымен анықтайтын сөйлемі ғана (winglite.term_text).
tools/build.py әр жинақта шақырады (math_pedagogy.main), идемпотентті. Екі жолдың біріне де түспеген термин болса, жинақ тоқтайды.
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path[:0] = [p for p in (str(ROOT / "tools"), str(ROOT / "tools" / "academy")) if p not in sys.path]
OWN = json.loads((ROOT / "tools" / "math_src" / "defs.json").read_text(encoding="utf-8"))


def own(slug, term):
    return OWN.get(slug, {}).get(f'{term["en"]}|{term["kz"]}')


def clean(slug, rows):
    """[(терминдер), (анықтамасы табылмаған терминдер)]: «def» - терминнің өз анықтамасы."""
    if slug not in OWN:   # бұрынғы пәндер: анықтамалары қолмен жазылған
        return rows, []
    import winglite as WL
    lost = []
    for r in rows:
        d = own(slug, r)
        if not d:
            two = WL.term_text(r, True)
            d = two and two[0]
        if d:
            r["def"] = d
        else:
            lost.append(f'{slug}: {r["kz"]} ({r["en"]})')
    return rows, lost


def sync():
    """Дерек файлдарын түзетеді. Қайтарады: қателер тізімі."""
    lost = []
    for slug in OWN:
        fp = ROOT / "assets" / "data" / f"math-terms-{slug}.js"
        s = fp.read_text(encoding="utf-8")
        i = s.index("= [", s.index(f".{slug} = [")) + 2
        rows, bad = clean(slug, json.loads(s[i:].strip().rstrip(";")))
        lost += bad
        new = s[:i] + "[\n" + ",\n".join(" " + json.dumps(r, ensure_ascii=False) for r in rows) + "\n];\n"
        if new != s:
            fp.write_text(new, encoding="utf-8")
    return lost


if __name__ == "__main__":
    e = sync()
    print("\n".join(e) if e else "math_defs: барлық терминнің анықтамасы бар")
    sys.exit(1 if e else 0)
