# © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама (LICENSE-PROPRIETARY.md, COPYRIGHT.md).
"""SQL кезеңінің оқу дерекқорлары: tools/webdev/db/*.sql файлын оқып, іске қосып тексереді, кестелерінің сипаттамасын жинайды.

Файл басындағы белгілер: «-- @name», «-- @about», екінші нұсқада «-- @like негізгісі» (негізгі скрипттің соңына жалғанады).
Кесте мен бағанның түсіндірмесі - CREATE TABLE ішіндегі «--» пікірі. «bos» - бос дерекқор (кестені оқушының өзі құратын сабақтарға).
"""
import functools
import re
import sqlite3
from pathlib import Path

DIR = Path(__file__).resolve().parent / "db"
EMPTY = "bos"


def statements(script):
    """Скриптті сөйлемдерге бөледі: мәтін ішіндегі «;» пен триггер бөлінбейді."""
    out, buf = [], ""
    for part in re.split(r"(?<=;)", script):
        buf += part
        if sqlite3.complete_statement(buf):
            out.append(buf)
            buf = ""
    return [x for x in [*out, buf] if re.sub(r"--[^\n]*|/\*.*?\*/|[\s;]", "", x, flags=re.S)]


def connect(seed=""):
    c = sqlite3.connect(":memory:", isolation_level=None)   # BEGIN мен COMMIT оқушының өзінде
    c.executescript(seed)
    c.execute("PRAGMA foreign_keys = ON")
    return c


def rows(c, script):
    """Әр сұраудың нәтижесі: [[бағандар, жолдар], ...]. Нәтиже бермейтін сөйлемдер (INSERT, CREATE) тізімге кірмейді."""
    out = []
    for x in statements(script):
        cur = c.execute(x)
        if cur.description:
            out.append([[d[0] for d in cur.description], [list(r) for r in cur.fetchall()]])
    return out


def result(script, seed, probe=""):
    """Оқушы не үлгі скриптінің салыстырылатын нәтижесі: соңғы сұрау не probe-тың барлық сұрауы. Қатесі sqlite3.Error болып шығады."""
    c = connect(seed)
    try:
        got = rows(c, script)
        return rows(c, probe) if probe else got[-1:]
    finally:
        c.close()


@functools.lru_cache(maxsize=1)
def load():
    """{аты: {name, about, sql, tables: [{name, note, rows, cols: [{n, t, note, pk, fk, null}]}]}}"""
    raw = {f.stem: f.read_text(encoding="utf-8") for f in sorted(DIR.glob("*.sql"))}
    out = {}
    for k in sorted(raw, key=lambda k: "@like" in raw[k]):
        s = raw[k]
        tag = lambda t: (re.search(rf"^-- @{t} (.+)$", s, re.M) or [None, ""])[1].strip()  # noqa: E731, B023
        base = tag("like")
        own = "\n".join(x.rstrip() for x in re.sub(r"--[^\n]*", "", s).splitlines() if x.strip()) + "\n"
        sql = (out[base]["sql"] if base else "") + own
        c = connect(sql)
        bad = c.execute("PRAGMA foreign_key_check").fetchall()
        assert not bad, f"tools/webdev/db/{k}.sql: сыртқы кілті қате жолдар {bad}"
        tables = []
        for name, note, body in re.findall(r"CREATE TABLE (\w+) \(\s*-- ([^\n]+)\n(.*?)\n\);", raw[base or k], re.S):
            notes = dict(re.findall(r"^\s+(\w+) [A-Z][^\n]*?--\s*([^\n]+)$", body, re.M))
            fk = {r[3]: r[2] for r in c.execute(f"PRAGMA foreign_key_list({name})")}
            cols = [{"n": r[1], "t": r[2], "note": notes[r[1]], "pk": bool(r[5]), "fk": fk.get(r[1], ""), "null": not r[3] and not r[5]} for r in c.execute(f"PRAGMA table_info({name})")]
            tables.append({"name": name, "note": note.strip(), "rows": c.execute(f"SELECT count(*) FROM {name}").fetchone()[0], "cols": cols})
        assert tables and tag("name") and tag("about"), f"tools/webdev/db/{k}.sql: @name, @about не кестенің түсіндірмесі жоқ"
        out[k] = {"name": tag("name"), "about": tag("about"), "like": base, "sql": sql, "tables": tables}
        c.close()
    out[EMPTY] = {"name": "Бос дерекқор", "about": "Кестені өзің құрасың.", "like": "", "sql": "/* бос дерекқор */\n", "tables": []}
    return out
