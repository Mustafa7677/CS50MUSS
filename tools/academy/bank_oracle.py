# © 2026 AO17 командасы. All Rights Reserved.
"""«Build a Bank» миссиясы: спецификацияның тәуелсіз үлгісі (оракул) және кезеңдердің тест генераторы.

Оракул эталон C++/Java кодынан бөлек, спецификацияның өзінен жазылған: тесттің күтілетін шығысын осы береді.
tools/bank_verify.py эталондарды g++ / javac-пен және браузер интерпретаторымен іске қосып, оракулмен салыстырады.
"""
import random
import re

MONEY = re.compile(r"^\d{1,10}\.\d\d$")
# Әр кезеңде қосылатын командалар
CMDS = {1: ["OPEN", "DEPOSIT", "BALANCE"], 2: ["WITHDRAW"], 3: ["TRANSFER", "REPORT"], 4: ["STATEMENT"],
        5: ["SAVINGS", "CREDIT", "MONTH"], 6: ["SAVE", "LOAD"]}


def commands(stage):
    return [c for s in range(1, stage + 1) for c in CMDS[s]]


def fmt(v):
    sign = "-" if v < 0 else ""
    v = abs(v)
    return f"{sign}{v // 100}.{v % 100:02d}"


class Err(Exception):
    pass


def parse(s):
    if not MONEY.match(s):
        raise Err("invalid amount")
    a, b = s.split(".")
    return int(a) * 100 + int(b)


def parse_signed(s):
    return -parse(s[1:]) if s.startswith("-") else parse(s)


class Acc:
    def __init__(self, aid, owner, bal, kind="CURRENT", limit=0, stage=1):
        self.id, self.owner, self.bal, self.kind, self.limit = aid, owner, bal, kind, limit
        self.w = 0
        self.hist = []
        self.stage = stage
        self.rec("OPEN", bal)

    def rec(self, kind, amount):
        if self.stage >= 4:
            self.hist.append((len(self.hist) + 1, kind, amount, self.bal))

    def check(self, amount):
        if self.kind == "SAVINGS" and self.w >= 2:
            raise Err("withdrawal limit")
        floor = -self.limit if self.kind == "CREDIT" else 0
        if self.bal - amount < floor:
            raise Err("insufficient funds")


class Oracle:
    def __init__(self, stage):
        self.stage = stage
        self.accs = []

    def find(self, aid):
        if aid < 1 or aid > len(self.accs):
            raise Err("no such account")
        return self.accs[aid - 1]

    def run(self, text):
        toks = text.split("\n")
        out = []
        i = 0
        while i < len(toks):
            line = toks[i].strip()
            i += 1
            if not line:
                continue
            p = line.split()
            cmd = p[0]
            try:
                if cmd not in commands(self.stage):
                    out.append("ERROR unknown command")
                    continue
                if cmd == "LOAD":
                    n = int(p[1])
                    rows = [toks[i + k].split() for k in range(n)]
                    i += n
                    self.accs = []
                    for r in rows:
                        a = Acc(int(r[0]), r[2], 0, r[1], parse(r[4]) if r[1] == "CREDIT" else 0, self.stage)
                        a.hist = []
                        a.bal = parse_signed(r[3])
                        a.rec("LOAD", a.bal)
                        self.accs.append(a)
                    out.append(f"OK {n}")
                    continue
                out.extend(self.one(cmd, p[1:]))
            except Err as e:
                out.append(f"ERROR {e}")
        return "\n".join(out) + ("\n" if out else "")

    def one(self, cmd, a):
        st = self.stage
        if cmd in ("OPEN", "SAVINGS"):
            v = parse(a[1])
            acc = Acc(len(self.accs) + 1, a[0], v, "SAVINGS" if cmd == "SAVINGS" else "CURRENT", 0, st)
            self.accs.append(acc)
            return [f"OK {acc.id}"]
        if cmd == "CREDIT":
            v, lim = parse(a[1]), parse(a[2])
            acc = Acc(len(self.accs) + 1, a[0], v, "CREDIT", lim, st)
            self.accs.append(acc)
            return [f"OK {acc.id}"]
        if cmd == "DEPOSIT":
            v = parse(a[1])
            if v <= 0:
                raise Err("invalid amount")
            acc = self.find(int(a[0]))
            acc.bal += v
            acc.rec("DEPOSIT", v)
            return [f"OK {fmt(acc.bal)}"]
        if cmd == "BALANCE":
            return [fmt(self.find(int(a[0])).bal)]
        if cmd == "WITHDRAW":
            v = parse(a[1])
            if v <= 0:
                raise Err("invalid amount")
            acc = self.find(int(a[0]))
            acc.check(v)
            acc.bal -= v
            acc.w += 1
            acc.rec("WITHDRAW", -v)
            return [f"OK {fmt(acc.bal)}"]
        if cmd == "TRANSFER":
            v = parse(a[2])
            if v <= 0:
                raise Err("invalid amount")
            f, t = int(a[0]), int(a[1])
            x, y = self.find(f), self.find(t)
            if f == t:
                raise Err("same account")
            x.check(v)
            x.bal -= v
            x.w += 1
            x.rec("TRANSFER_OUT", -v)
            y.bal += v
            y.rec("TRANSFER_IN", v)
            return [f"OK {fmt(x.bal)} {fmt(y.bal)}"]
        if cmd == "REPORT":
            return [f"ACCOUNTS {len(self.accs)} TOTAL {fmt(sum(x.bal for x in self.accs))}"]
        if cmd == "STATEMENT":
            acc = self.find(int(a[0]))
            rows = [f"STATEMENT {acc.id} {acc.owner} {len(acc.hist)}"]
            rows += [f"{s} {k} {'+' if m >= 0 else ''}{fmt(m)} {fmt(b)}" for s, k, m, b in acc.hist]
            return rows
        if cmd == "MONTH":
            for x in self.accs:
                if x.kind == "SAVINGS":
                    interest = x.bal // 100
                    if interest > 0:
                        x.bal += interest
                        x.rec("INTEREST", interest)
                    x.w = 0
                elif x.kind == "CREDIT" and x.bal < 0:
                    fee = (-x.bal) * 2 // 100
                    if fee > 0:
                        x.bal -= fee
                        x.rec("FEE", -fee)
            return ["OK"]
        if cmd == "SAVE":
            return [f"SNAPSHOT {len(self.accs)}"] + [f"{x.id} {x.kind} {x.owner} {fmt(x.bal)} {fmt(x.limit)}" for x in self.accs]
        raise AssertionError(cmd)


def expected(stage, text):
    return Oracle(stage).run(text)


# ---------------------------------------------------------------- тест генераторы
NAMES = ["Aru", "Bekzat", "Dana", "Erlan", "Gulnar", "Ilyas", "Kamila", "Madi", "Nurlan", "Saule", "Timur", "Zhanna"]
BAD = ["10", "10.5", "-5.00", "abc", "1.234", ".50", "12.", "1,50", "00000000000.00"]


def money(r, lo=1, hi=50000):
    return fmt(r.randint(lo, hi))


def scenario(r, stage, n):
    """Кездейсоқ, бірақ мағыналы команда тізбегі: көбі сәтті, бір бөлігі әдейі қате."""
    lines, kinds = [], {}
    count = 0

    def acc_id(bad=0.08):
        if count == 0 or r.random() < bad:
            return str(r.choice([0, count + 1, count + 7, 99]))
        return str(r.randint(1, count))

    def amt(bad=0.08, lo=1, hi=50000):
        return r.choice(BAD) if r.random() < bad else money(r, lo, hi)

    opens = ["OPEN"] + (["SAVINGS", "CREDIT"] if stage >= 5 else [])
    for _ in range(n):
        avail = commands(stage)
        if count < 2:
            cmd = r.choice(opens)
        else:
            w = {"OPEN": 2, "DEPOSIT": 4, "BALANCE": 2, "WITHDRAW": 5, "TRANSFER": 5, "REPORT": 1, "STATEMENT": 2,
                 "SAVINGS": 1, "CREDIT": 1, "MONTH": 1, "SAVE": 1, "LOAD": 0}
            pool = [c for c in avail for _ in range(w.get(c, 0))]
            cmd = r.choice(pool) if r.random() > 0.03 else r.choice(["HELLO", "CLOSE 1", "deposit 1 5.00"])
        if cmd in ("OPEN", "SAVINGS"):
            lines.append(f"{cmd} {r.choice(NAMES)} {amt(0.06, 0, 200000)}")
            if not lines[-1].split()[-1] in BAD:
                count += 1
                kinds[count] = cmd
        elif cmd == "CREDIT":
            lines.append(f"CREDIT {r.choice(NAMES)} {money(r, 0, 20000)} {money(r, 1000, 100000)}")
            count += 1
            kinds[count] = "CREDIT"
        elif cmd in ("DEPOSIT",):
            lines.append(f"DEPOSIT {acc_id()} {amt(0.1) if r.random() > 0.04 else '0.00'}")
        elif cmd == "WITHDRAW":
            lines.append(f"WITHDRAW {acc_id()} {amt(0.06, 1, 120000) if r.random() > 0.03 else '0.00'}")
        elif cmd == "TRANSFER":
            a = acc_id()
            b = a if r.random() < 0.08 else acc_id()
            lines.append(f"TRANSFER {a} {b} {amt(0.06, 1, 90000)}")
        elif cmd in ("BALANCE", "STATEMENT"):
            lines.append(f"{cmd} {acc_id(0.1)}")
        else:
            lines.append(cmd)
    return lines


def snapshot_lines(r, n):
    rows = []
    for i in range(1, n + 1):
        kind = r.choice(["CURRENT", "SAVINGS", "CREDIT"])
        lim = r.randint(1000, 50000) if kind == "CREDIT" else 0
        bal = r.randint(-lim, lim) if kind == "CREDIT" else r.randint(0, 300000)
        rows.append(f"{i} {kind} {r.choice(NAMES)} {fmt(bal)} {fmt(lim)}")
    return rows


# Әр кезеңнің қолмен жазылған шекаралық тесттері (оларды «әдеттегі қателер» құлатуы керек)
EDGE = {
    1: [("мысал", ["OPEN Aru 100.00", "DEPOSIT 1 25.50", "BALANCE 1", "OPEN Bekzat 0.00", "DEPOSIT 2 0.05", "DEPOSIT 3 10.00", "DEPOSIT 1 7.5", "HELLO"]),
        ("сома пішімі", ["OPEN Dana 10.00", "DEPOSIT 1 0.00", "DEPOSIT 1 -5.00", "DEPOSIT 1 5", "DEPOSIT 1 1.234", "DEPOSIT 1 abc", "DEPOSIT 1 0.01", "BALANCE 1", "OPEN Erlan 1.2", "OPEN Erlan 3.07", "BALANCE 2"]),
        ("тиын", ["OPEN Madi 0.00", "DEPOSIT 1 0.10", "DEPOSIT 1 0.20", "BALANCE 1", "DEPOSIT 1 0.70", "BALANCE 1", "DEPOSIT 1 99999999.99", "BALANCE 1"]),
        ("шот нөмірі", ["BALANCE 1", "OPEN Saule 5.00", "BALANCE 0", "BALANCE 2", "DEPOSIT 2 1.00", "DEPOSIT 5 1.5", "BALANCE 1", "OPEN Timur 6.00", "BALANCE 2"])],
    2: [("мысал", ["OPEN Aru 100.00", "WITHDRAW 1 30.25", "WITHDRAW 1 80.00", "WITHDRAW 1 69.75", "BALANCE 1", "WITHDRAW 2 1.00"]),
        ("шекара", ["OPEN Dana 50.00", "WITHDRAW 1 50.01", "WITHDRAW 1 50.00", "WITHDRAW 1 0.01", "DEPOSIT 1 0.01", "WITHDRAW 1 0.01", "WITHDRAW 1 0.00", "BALANCE 1"]),
        ("қате ретімен", ["OPEN Erlan 1.00", "WITHDRAW 5 abc", "WITHDRAW 5 2.00", "WITHDRAW 1 2.00", "WITHDRAW 1 1.5"])],
    3: [("мысал", ["OPEN Aru 100.00", "OPEN Bekzat 20.00", "TRANSFER 1 2 30.00", "TRANSFER 2 1 60.00", "TRANSFER 1 1 5.00", "REPORT"]),
        ("бәрі немесе ештеңе", ["OPEN Dana 10.00", "OPEN Erlan 0.00", "TRANSFER 1 2 10.01", "BALANCE 2", "TRANSFER 1 3 5.00", "BALANCE 1", "TRANSFER 3 1 5.00", "TRANSFER 1 2 10.00", "REPORT", "TRANSFER 2 2 1.00", "TRANSFER 7 7 1.00", "TRANSFER 2 9 0.00"]),
        ("ақша сақталады", ["OPEN Madi 500.00", "OPEN Saule 250.50", "OPEN Timur 0.00", "TRANSFER 1 3 100.00", "TRANSFER 2 3 250.50", "TRANSFER 3 1 350.50", "REPORT", "DEPOSIT 2 1.00", "REPORT"])],
    4: [("мысал", ["OPEN Aru 100.00", "OPEN Bekzat 0.00", "DEPOSIT 1 20.00", "WITHDRAW 1 500.00", "TRANSFER 1 2 45.50", "STATEMENT 1", "STATEMENT 2"]),
        ("сәтсіздер жазылмайды", ["OPEN Dana 10.00", "WITHDRAW 1 11.00", "TRANSFER 1 2 1.00", "DEPOSIT 1 0.00", "TRANSFER 1 1 1.00", "STATEMENT 1", "STATEMENT 3"]),
        ("ретпен", ["OPEN Erlan 0.00", "OPEN Gulnar 5.00", "TRANSFER 2 1 5.00", "TRANSFER 1 2 2.50", "WITHDRAW 1 2.50", "STATEMENT 1", "STATEMENT 2"])],
    5: [("мысал", ["SAVINGS Aru 1000.00", "CREDIT Bekzat 0.00 300.00", "OPEN Dana 50.00", "WITHDRAW 2 250.00", "WITHDRAW 2 60.00", "MONTH", "STATEMENT 1", "STATEMENT 2", "REPORT"]),
        ("жинақ шегі", ["SAVINGS Erlan 100.00", "OPEN Gulnar 0.00", "WITHDRAW 1 10.00", "TRANSFER 1 2 10.00", "WITHDRAW 1 1.00", "TRANSFER 1 2 1.00", "DEPOSIT 1 5.00", "MONTH", "WITHDRAW 1 1.00", "STATEMENT 1"]),
        ("пайыз бен комиссия", ["SAVINGS Ilyas 99.99", "SAVINGS Kamila 100.00", "CREDIT Madi 0.00 100.00", "CREDIT Nurlan 0.00 100.00", "WITHDRAW 3 100.00", "WITHDRAW 3 0.01", "WITHDRAW 4 0.49", "MONTH", "MONTH", "STATEMENT 1", "STATEMENT 2", "STATEMENT 3", "STATEMENT 4", "REPORT"])],
    6: [("мысал", ["OPEN Aru 100.00", "SAVINGS Bekzat 50.00", "CREDIT Dana 0.00 200.00", "WITHDRAW 3 20.00", "SAVE", "LOAD 2", "1 SAVINGS Erlan 10.00 0.00", "2 CREDIT Gulnar -5.00 50.00", "OPEN Ilyas 1.00", "STATEMENT 2", "SAVE"]),
        ("жүктеу тарихты тазалайды", ["OPEN Kamila 10.00", "DEPOSIT 1 5.00", "WITHDRAW 1 1.00", "LOAD 1", "1 CURRENT Kamila 14.00 0.00", "STATEMENT 1", "BALANCE 2", "OPEN Madi 2.00", "REPORT", "SAVE"]),
        ("жүктелген шот ережесі", ["LOAD 3", "1 SAVINGS Nurlan 100.00 0.00", "2 CREDIT Saule -99.00 100.00", "3 CURRENT Timur 0.00 0.00", "WITHDRAW 2 1.00", "WITHDRAW 2 0.01", "WITHDRAW 1 1.00", "WITHDRAW 1 1.00", "WITHDRAW 1 1.00", "MONTH", "SAVE", "LOAD 0", "REPORT", "OPEN Zhanna 3.00"])],
}


def tests(stage, seed="bank"):
    """Кезеңнің тесттері: шекаралық тесттер, кездейсоқ сценарийлер және бір ұзын сценарий."""
    r = random.Random(f"{seed}-{stage}")
    out = []
    for tag, lines in EDGE[stage]:
        out.append({"tag": tag, "lines": lines})
    for k in range(6):
        lines = scenario(r, stage, r.randint(14, 30))
        if stage >= 6 and k % 2 == 0:
            n = r.randint(0, 4)
            pos = r.randint(0, len(lines))
            lines[pos:pos] = [f"LOAD {n}"] + snapshot_lines(r, n)
            lines.append("SAVE")
        out.append({"tag": "кездейсоқ", "lines": lines})
    big = scenario(r, stage, 160)
    out.append({"tag": "ұзын", "lines": big})
    for t in out:
        t["input"] = "\n".join(t["lines"]) + "\n"
        t["output"] = expected(stage, t["input"])
        del t["lines"]
    return out
