"""Лекциялардағы «Іске қосу» батырмасы жеке өзі жүретін кодқа ғана шығады.

Батырма main.js-тегі initPythonRunner сүзгісінен өткен әр <pre data-lang="python"> блогына қойылады. Үзіндіні
(маршрут, басқа файлдың функциясы, қолтаңба) оқушы басса, NameError не ModuleNotFoundError көреді: ондай блокқа data-norun керек.
Бір беттегі блоктардың айнымалысы ортақ: жоғарыдағы мысалда анықталған ат пен модуль бар деп саналады (runner соны айтып береді).
Қатені әдейі көрсететін мысалдар EXPECT тізімінде тұрады. Іске қосу: python3 tests/academy/runblocks_test.py
"""
import ast
import builtins
import html
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
# бет: код үзіндісі -> неге батырма қалады
EXPECT = {
    "python/lectures/week-0.html": {"hello": "анықталмаған функцияны шақырғанда шығатын NameError-ді лекция осы жерде түсіндіреді"},
    "python/lectures/week-3.html": {"SyntaxError: unterminated string literal (detected at line 1)": "лекцияның бірінші мысалы: жабылмаған тырнақша"},
}
NOT_IN_BROWSER = {"tkinter", "curses", "multiprocessing", "ssl", "lzma", "turtle", "dbm", "termios", "readline", "msvcrt", "winreg", "pytest"}

main = (ROOT / "assets/js/main.js").read_text(encoding="utf-8")
body = main[main.index("function initPythonRunner()"):]
skip = re.compile(re.search(r"return !/(.+?)/m\.test\(code\)", body)[1], re.M)   # сүзгінің өзі: көшірмесі ескіріп қалмасын
TAG = re.compile(r"</?[a-zA-Z][^>]*>")   # «if n < 0» мен «{n:<10d}» тег емес
PRE = re.compile(r'<pre\b([^>]*\bdata-lang="python"[^>]*)>(.*?)</pre>', re.S)


def names(tree):
    """Блокта анықталған және қолданылған аттар (көріну аймағын ажыратпайды: үзіндіні тануға осы жетеді)."""
    have, used, mods = {"__name__", "__file__", "__annotations__"} | set(dir(builtins)), set(), set()
    for n in ast.walk(tree):
        if isinstance(n, ast.Name):
            (used if isinstance(n.ctx, ast.Load) else have).add(n.id)
        elif isinstance(n, (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef)):
            have.add(n.name)
        elif isinstance(n, ast.arg):
            have.add(n.arg)
        elif isinstance(n, ast.ExceptHandler) and n.name:
            have.add(n.name)
        elif isinstance(n, (ast.MatchAs, ast.MatchStar)) and n.name:
            have.add(n.name)
        elif isinstance(n, (ast.Import, ast.ImportFrom)):
            have |= {(a.asname or a.name).split(".")[0] for a in n.names}
            mods |= {n.module.split(".")[0]} if isinstance(n, ast.ImportFrom) else {a.name.split(".")[0] for a in n.names}
    return used - have, mods, have


bad, total, pages, met = [], 0, 0, set()
for p in sorted(ROOT.rglob("*.html")):
    u = p.relative_to(ROOT).as_posix()
    if u.split("/")[0] in ("dist", "dist-private", "tests", "node_modules"):
        continue
    s = p.read_text(encoding="utf-8")
    if 'data-lang="python"' not in s:
        continue
    pages += 1
    above, before = set(), ""
    for m in PRE.finditer(s):
        code = html.unescape(TAG.sub("", m[2]))
        if "data-norun" in m[1] or skip.search(code):
            continue
        total += 1
        try:
            tree = compile(code, u, "exec", ast.PyCF_ONLY_AST | ast.PyCF_ALLOW_TOP_LEVEL_AWAIT)
        except SyntaxError as e:
            free = {f"SyntaxError: {e.msg}"}
        else:
            free, mods, have = names(tree)
            free = free - above | {f"import {x}" for x in mods if x != "cs50" and f'"{x}"' not in before and (x not in sys.stdlib_module_names or x in NOT_IN_BROWSER)}
            above |= have
            before += code
        for x in sorted(free):
            if x in EXPECT.get(u, {}):
                met.add((u, x))
            else:
                bad.append(f"{u}: {x}: {' ⏎ '.join(code.strip().splitlines()[:3])[:110]}")

stale = [f"{u}: {x}" for u, d in EXPECT.items() for x in d if (u, x) not in met]
print(f"{pages} бет, «Іске қосу» батырмасы бар блок: {total}, жеке өзі жүрмейтіні: {len(bad)}")
for x in bad:
    print("  data-norun керек:", x)
for x in stale:
    print("  EXPECT ескірді:", x)
sys.exit(1 if bad or stale or total < 500 else 0)
