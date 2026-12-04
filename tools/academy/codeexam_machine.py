# © 2026 AO17 командасы. All Rights Reserved.
"""Code Exam Academy: «машина» - C++ пен Java-ға ортақ шағын тілдің интерпретаторы және екі тілге аудармашы.

Сабақтың бағдарламасы бір рет «бейтарап» түрде жазылады (бір жолда бір нұсқау) және екі тілге аударылады:
типтер int, double, char, bool, string (Java: boolean, String), print(...) / println(...) (C++: cout, Java: System.out),
if / else if / else, while, for. Интерпретатор әр орындалған жолдың қадамын жазады: айнымалылардың күйі, шығыс,
ағылшынша түсіндірме (қай ереже іске қосылды) және оқушы толтыратын трасса кестесінің жауабы.
Шығыс тілге қарай есептеледі: bool C++-та 1/0, Java-да true/false; double C++-та 6 мәнді цифр (%g), Java-да ең қысқа дәл түр.
Нәтиженің дұрыстығын tools/codeexam_verify.py нақты g++ және javac-пен тексереді (docs/codeexam-verify.json).
Интерпретатор Java-ның қатаң ережелерін де ұстанады (шарт тек bool, double-ды int-ке cast-сыз меншіктеуге болмайды),
себебі бейтарап бағдарлама екі тілде де компиляциялануы керек.
"""
import math
import re

TYPES = ("int", "double", "char", "bool", "string")
JAVA_T = {"bool": "boolean", "string": "String"}
INT_MIN, INT_MAX = -2**31, 2**31 - 1


class MachineError(Exception):
    pass


# ---------------------------------------------------------------- лексер
TOK = re.compile(r"""\s*(?:
    (?P<num>\d+\.\d+|\d+)
  | (?P<chr>'(?:\\.|[^'\\])')
  | (?P<str>"(?:\\.|[^"\\])*")
  | (?P<id>[A-Za-z_]\w*)
  | (?P<op>\+\+|--|\+=|-=|\*=|/=|%=|<=|>=|==|!=|&&|\|\||[-+*/%<>!=(),;{}?:\[\].])
)""", re.X)


def lex(s):
    out, i = [], 0
    s = s.rstrip()
    while i < len(s):
        if s[i:].strip() == "":
            break
        m = TOK.match(s, i)
        if not m or m.end() == i:
            raise MachineError(f"cannot read: {s[i:]!r}")
        i = m.end()
        k = m.lastgroup
        out.append((k, m.group(k)))
    return out


def unesc(body):
    return body.encode("latin-1", "backslashreplace").decode("unicode_escape") if "\\" in body else body


# ---------------------------------------------------------------- өрнек талдағышы (C/Java басымдығы)
class P:
    def __init__(self, toks):
        self.t, self.i = toks, 0

    def peek(self, k=0):
        return self.t[self.i + k] if self.i + k < len(self.t) else (None, None)

    def eat(self, v=None):
        tok = self.peek()
        if v is not None and tok[1] != v:
            raise MachineError(f"expected {v!r}, got {tok[1]!r}")
        self.i += 1
        return tok

    def expr(self):
        return self.lor()

    def bin(self, nxt, ops):
        a = nxt()
        while self.peek()[0] == "op" and self.peek()[1] in ops:
            op = self.eat()[1]
            a = ("bin", op, a, nxt())
        return a

    def lor(self):
        return self.bin(self.land, ("||",))

    def land(self):
        return self.bin(self.eq, ("&&",))

    def eq(self):
        return self.bin(self.rel, ("==", "!="))

    def rel(self):
        return self.bin(self.add, ("<", "<=", ">", ">="))

    def add(self):
        return self.bin(self.mul, ("+", "-"))

    def mul(self):
        return self.bin(self.unary, ("*", "/", "%"))

    def unary(self):
        k, v = self.peek()
        if k == "op" and v in ("-", "+", "!"):
            self.eat()
            return ("un", v, self.unary())
        if k == "op" and v in ("++", "--"):
            self.eat()
            k2, name = self.eat()
            if k2 != "id":
                raise MachineError("++/-- needs a variable")
            return ("pre", v, name)
        if k == "op" and v == "(" and self.peek(1)[0] == "id" and self.peek(1)[1] in TYPES and self.peek(2)[1] == ")":
            self.eat()
            t = self.eat()[1]
            self.eat(")")
            return ("cast", t, self.unary())
        return self.postfix()

    def postfix(self):
        k, v = self.peek()
        if k == "id" and self.peek(1)[0] == "op" and self.peek(1)[1] in ("++", "--"):
            self.eat()
            op = self.eat()[1]
            return ("post", op, v)
        return self.atom()

    def atom(self):
        k, v = self.eat()
        if k == "num":
            return ("lit", "double", float(v)) if "." in v else ("lit", "int", int(v))
        if k == "chr":
            return ("lit", "char", ord(unesc(v[1:-1])))
        if k == "str":
            return ("lit", "string", unesc(v[1:-1]))
        if k == "id":
            if v in ("true", "false"):
                return ("lit", "bool", v == "true")
            if self.peek()[1] == "[":
                self.eat("[")
                ix = self.expr()
                self.eat("]")
                return ("idx", v, ix)
            if self.peek()[1] == "." and self.peek(1)[1] == "length":
                self.eat(".")
                self.eat()
                return ("len", v)
            return ("var", v)
        if v == "(":
            e = self.expr()
            self.eat(")")
            return ("paren", e)
        raise MachineError(f"unexpected {v!r}")


def parse_expr(toks):
    p = P(toks)
    e = p.expr()
    if p.i != len(toks):
        raise MachineError(f"extra tokens: {' '.join(t[1] for t in toks[p.i:])}")
    return e


def split_args(toks):
    args, cur, depth = [], [], 0
    for t in toks:
        if t[1] == "(":
            depth += 1
        elif t[1] == ")":
            depth -= 1
        if t[1] == "," and depth == 0:
            args.append(cur)
            cur = []
        else:
            cur.append(t)
    if cur:
        args.append(cur)
    return args


def top_op(e):
    """Өрнектің жоғарғы деңгейдегі екілік амалы (жақшаға алу керек пе)."""
    return e[1] if e[0] == "bin" else None


# ---------------------------------------------------------------- жолдарды талдау
def strip_comment(line):
    out, q = [], None
    i = 0
    while i < len(line):
        c = line[i]
        if q:
            out.append(c)
            if c == "\\":
                out.append(line[i + 1])
                i += 2
                continue
            if c == q:
                q = None
        else:
            if c in "\"'":
                q = c
            elif line.startswith("//", i):
                break
            out.append(c)
        i += 1
    return "".join(out).strip()


def comment_of(line):
    code = strip_comment(line)
    rest = line.strip()[len(code):].strip()
    return rest[2:].strip() if rest.startswith("//") else ""


def parse_line(line):
    s = strip_comment(line)
    if not s:
        return ("blank",)
    t = lex(s)
    v = [x[1] for x in t]
    if v == ["}"]:
        return ("close",)
    if v[:4] == ["}", "else", "if", "("] and v[-1] == "{":
        return ("elseif", parse_expr(t[4:-2]))
    if v == ["}", "else", "{"]:
        return ("else",)
    if v[:2] == ["if", "("] and v[-1] == "{" and v[-2] == ")":
        return ("if", parse_expr(t[2:-2]))
    if v[:2] == ["while", "("] and v[-1] == "{" and v[-2] == ")":
        return ("while", parse_expr(t[2:-2]))
    if v[:2] == ["for", "("] and v[-1] == "{" and v[-2] == ")" and ":" in v:
        inner = t[2:-2]
        if len(inner) == 4 and inner[0][1] in TYPES and inner[1][0] == "id" and inner[2][1] == ":" and inner[3][0] == "id":
            return ("foreach", inner[0][1], inner[1][1], inner[3][1])
        raise MachineError("for-each is written for (type x : array) {")
    if v[:2] == ["for", "("] and v[-1] == "{" and v[-2] == ")":
        inner = t[2:-2]
        parts, cur = [], []
        for x in inner:
            if x[1] == ";":
                parts.append(cur)
                cur = []
            else:
                cur.append(x)
        parts.append(cur)
        if len(parts) != 3:
            raise MachineError("for needs three parts")
        return ("for", parse_simple(parts[0]), parse_expr(parts[1]), parse_simple(parts[2]))
    if v[-1] != ";":
        raise MachineError(f"missing ';': {s}")
    return parse_simple(t[:-1])


def _close_bracket(v, i):
    """v[i] == "[" болса, оған сәйкес "]"-тің орны."""
    depth = 0
    for j in range(i, len(v)):
        depth += {"[": 1, "]": -1}.get(v[j], 0)
        if depth == 0:
            return j
    raise MachineError("missing ']'")


def parse_simple(t):
    v = [x[1] for x in t]
    if v and v[0] in ("print", "println") and v[1] == "(" and v[-1] == ")":
        return ("print", v[0] == "println", [parse_expr(a) for a in split_args(t[2:-1])])
    if len(v) >= 4 and v[0] in TYPES and v[1:3] == ["[", "]"] and t[3][0] == "id":
        name, rest = v[3], t[5:]
        rv = [x[1] for x in rest]
        if len(v) < 6 or v[4] != "=":
            raise MachineError("an array needs '=' and then {values} or new type[size]")
        if rv[0] == "{" and rv[-1] == "}":
            return ("adecl", v[0], name, "list", [parse_expr(a) for a in split_args(rest[1:-1])] if len(rest) > 2 else [])
        if rv[:3] == ["new", v[0], "["] and rv[-1] == "]":
            return ("adecl", v[0], name, "new", parse_expr(rest[3:-1]))
        raise MachineError("an array is created with {values} or new type[size]; this module does not assign one array to another")
    if len(v) >= 4 and t[0][0] == "id" and v[1] == "[":
        j = _close_bracket(v, 1)
        ix = parse_expr(t[2:j])
        tail = v[j + 1:]
        if tail in (["++"], ["--"]):
            return ("ainc", v[0], ix, tail[0])
        if len(tail) >= 2 and tail[0] in ("=", "+=", "-=", "*=", "/=", "%="):
            return ("aset", v[0], ix, tail[0], parse_expr(t[j + 2:]))
        raise MachineError(f"cannot understand: {' '.join(v)}")
    if v and v[0] in TYPES and len(v) >= 2 and t[1][0] == "id":
        if len(v) == 2:
            return ("decl", v[0], v[1], None)
        if v[2] != "=":
            raise MachineError("declaration needs '='")
        return ("decl", v[0], v[1], parse_expr(t[3:]))
    if len(v) == 2 and t[0][0] == "id" and v[1] in ("++", "--"):
        return ("inc", v[0], v[1])
    if len(v) == 2 and v[0] in ("++", "--") and t[1][0] == "id":
        return ("inc", v[1], v[0])
    if len(v) >= 3 and t[0][0] == "id" and v[1] in ("=", "+=", "-=", "*=", "/=", "%="):
        return ("assign", v[0], v[1], parse_expr(t[2:]))
    raise MachineError(f"cannot understand: {' '.join(v)}")


def structure(lines):
    """Жолдар → блок ағашы. Әр түйінде жолдың нөмірі (0-ден) бар."""
    parsed = [parse_line(x) for x in lines]

    def block(i):
        nodes = []
        while i < len(parsed):
            p = parsed[i]
            k = p[0]
            if k in ("close", "elseif", "else"):
                return nodes, i
            if k == "blank":
                i += 1
                continue
            if k == "if":
                branches = []
                cond, ln = p[1], i
                body, j = block(i + 1)
                branches.append((cond, ln, body))
                else_body, else_ln = None, None
                while True:
                    q = parsed[j][0] if j < len(parsed) else None
                    if q == "elseif":
                        cond, ln = parsed[j][1], j
                        body, j = block(j + 1)
                        branches.append((cond, ln, body))
                    elif q == "else":
                        else_ln = j
                        else_body, j = block(j + 1)
                        if parsed[j][0] != "close":
                            raise MachineError("else must end with '}'")
                        break
                    elif q == "close":
                        break
                    else:
                        raise MachineError(f"unclosed if at line {ln + 1}")
                nodes.append(("if", branches, else_body, else_ln, i))
                i = j + 1
                continue
            if k in ("while", "for", "foreach"):
                body, j = block(i + 1)
                if j >= len(parsed) or parsed[j][0] != "close":
                    raise MachineError(f"unclosed {k} at line {i + 1}")
                nodes.append((k, p, body, i))
                i = j + 1
                continue
            nodes.append(("stmt", p, i))
            i += 1
        return nodes, i

    nodes, j = block(0)
    if j != len(parsed):
        raise MachineError(f"unexpected '}}' at line {j + 1}")
    return nodes


# ---------------------------------------------------------------- мәндер
def show(v):
    """Машинаның «жад терезесіндегі» мәні (тілге тәуелсіз). Массив: {3, 1, 4}."""
    t, x = v
    if t.endswith("[]"):
        return "{" + ", ".join(show(e) for e in x) + "}"
    if t == "double":
        return repr(float(x))
    if t == "char":
        return "'" + chr(x) + "'"
    if t == "bool":
        return "true" if x else "false"
    if t == "string":
        return '"' + x + '"'
    return str(x)


def out_text(v, lang):
    """Мәннің шығысқа басылған түрі (тілге тәуелді)."""
    t, x = v
    if t.endswith("[]"):
        raise MachineError("an array cannot be printed in one go: print its elements one at a time")
    if t == "double":
        if lang == "cpp":
            return "%g" % x
        if x != x or x in (float("inf"), float("-inf")) or (x != 0 and not (1e-3 <= abs(x) < 1e7)):
            raise MachineError("keep doubles between 0.001 and 10 000 000 so both languages print them simply")
        return repr(float(x))
    if t == "char":
        return chr(x)
    if t == "bool":
        return ("1" if x else "0") if lang == "cpp" else ("true" if x else "false")
    return str(x)


def num(v):
    t, x = v
    if t in ("int", "char"):
        return "int", x
    if t == "double":
        return "double", x
    raise MachineError(f"{t} is not a number here")


def chk_int(x):
    if not INT_MIN <= x <= INT_MAX:
        raise MachineError("int overflow")
    return x


def trunc_div(a, b):
    q = abs(a) // abs(b)
    return q if (a >= 0) == (b >= 0) else -q


def assignable(target, v, literal=False):
    t, x = v
    if target == t:
        return v
    if target == "double" and t in ("int", "char"):
        return ("double", float(x))
    if target == "int" and t == "char":
        return ("int", x)
    if target == "char" and t == "int" and literal and 0 <= x < 128:
        return ("char", x)
    raise MachineError(f"cannot store a {t} in a {target} without a cast")


def coerce_compound(target, v):
    """Java-ның x += e ережесі: нәтиже айнымалының типіне (жасырын cast)."""
    t, x = v
    if target == "int":
        return ("int", chk_int(int(math.trunc(x))) if t == "double" else chk_int(int(x)))
    if target == "char":
        return ("char", int(x) % 65536)
    if target == "double":
        return ("double", float(x))
    raise MachineError(f"{target} does not support this operator")


# ---------------------------------------------------------------- орындау
class Run:
    def __init__(self, lines, lang, max_steps=2000):
        self.lines, self.lang, self.max = lines, lang, max_steps
        self.env, self.types, self.order = {}, {}, []
        self.out, self.steps = "", []

    # ---- өрнек
    def ev(self, e):
        k = e[0]
        if k == "lit":
            return (e[1], e[2])
        if k == "paren":
            return self.ev(e[1])
        if k == "idx":
            arr, i = self.index(e[1], e[2])
            return arr[1][i]
        if k == "len":
            return ("int", len(self.array(e[1])[1]))
        if k == "var":
            if e[1] not in self.env:
                raise MachineError(f"{e[1]} is not declared")
            v = self.env[e[1]]
            if v is None:
                raise MachineError(f"{e[1]} is used before it has a value")
            return v
        if k in ("pre", "post"):
            name = e[2]
            old = self.ev(("var", name))
            if old[0] not in ("int", "char", "double"):
                raise MachineError("++/-- needs a number")
            d = 1 if e[1] == "++" else -1
            new = (old[0], chk_int(old[1] + d) if old[0] == "int" else old[1] + d)
            self.env[name] = new
            return new if k == "pre" else old
        if k == "un":
            v = self.ev(e[2])
            if e[1] == "!":
                if v[0] != "bool":
                    raise MachineError("! needs a bool")
                return ("bool", not v[1])
            t, x = num(v)
            return (t, chk_int(-x) if t == "int" else -x) if e[1] == "-" else (t, x)
        if k == "cast":
            v = self.ev(e[2])
            t, x = num(v) if v[0] != "bool" else (None, None)
            if t is None:
                raise MachineError("cannot cast a bool")
            if e[1] == "int":
                return ("int", chk_int(int(math.trunc(x))))
            if e[1] == "double":
                return ("double", float(x))
            if e[1] == "char":
                return ("char", int(math.trunc(x)) % 65536)
            raise MachineError(f"cannot cast to {e[1]}")
        if k == "bin":
            op = e[1]
            if op in ("&&", "||"):
                a = self.ev(e[2])
                if a[0] != "bool":
                    raise MachineError(f"{op} needs bool values")
                if (op == "&&" and not a[1]) or (op == "||" and a[1]):
                    return a
                b = self.ev(e[3])
                if b[0] != "bool":
                    raise MachineError(f"{op} needs bool values")
                return b
            a, b = self.ev(e[2]), self.ev(e[3])
            if op in ("==", "!="):
                if a[0] == "string" or b[0] == "string":
                    raise MachineError("compare strings with equals / compare later in the course")
                if (a[0] == "bool") != (b[0] == "bool"):
                    raise MachineError("cannot compare a bool with a number")
                r = a[1] == b[1]
                return ("bool", r if op == "==" else not r)
            if a[0] == "string" or b[0] == "string":
                raise MachineError("string arithmetic is not used in this module")
            (ta, x), (tb, y) = num(a), num(b)
            if op in ("<", "<=", ">", ">="):
                return ("bool", {"<": x < y, "<=": x <= y, ">": x > y, ">=": x >= y}[op])
            if ta == "int" and tb == "int":
                if op in ("/", "%") and y == 0:
                    raise MachineError("division by zero")
                if op == "/":
                    return ("int", chk_int(trunc_div(x, y)))
                if op == "%":
                    return ("int", chk_int(x - trunc_div(x, y) * y))
                return ("int", chk_int({"+": x + y, "-": x - y, "*": x * y}[op]))
            if op == "%":
                raise MachineError("% on doubles is not portable between C++ and Java")
            if op == "/" and y == 0:
                raise MachineError("division by zero")
            return ("double", {"+": x + y, "-": x - y, "*": x * y, "/": x / y if op == "/" else 0}[op])
        raise MachineError(f"unknown expression {k}")

    # ---- массив
    def array(self, name):
        if name not in self.env:
            raise MachineError(f"{name} is not declared")
        v = self.env[name]
        if not self.types[name].endswith("[]"):
            raise MachineError(f"{name} is not an array")
        return v

    def index(self, name, ix):
        arr = self.array(name)
        iv = self.ev(ix)
        if iv[0] != "int":
            raise MachineError("an index must be an int")
        if not 0 <= iv[1] < len(arr[1]):
            raise MachineError(f"index {iv[1]} is outside {name}: valid indexes are 0 to {len(arr[1]) - 1}")
        return arr, iv[1]

    # ---- қадамдар
    def snap(self):
        out = []
        for n in self.order:
            if n not in self.env:
                continue
            v = self.env[n]
            out.append([n, self.types[n], None if v is None else [show(x) for x in v[1]] if self.types[n].endswith("[]") else show(v)])
        return out

    def step(self, ln, kind, note, ans=None, ask=None, changed=None):
        if len(self.steps) >= self.max:
            raise MachineError("too many steps (infinite loop?)")
        self.steps.append({"ln": ln, "k": kind, "vars": self.snap(), "out": self.out, "note": note, "ans": ans, "ask": ask, "ch": changed})

    def sub(self, e):
        """Өрнектің мәтіні, айнымалылары мәндерімен ауыстырылған (a[i] - сол қораптың мәні, a.length - сан)."""
        def val(n):
            return show(self.env[n]) if self.env.get(n) is not None else n

        def item(name, ix):
            try:
                arr, i = self.index(name, ix)
            except MachineError:
                return None
            return show(arr[1][i])

        def length(name):
            v = self.env.get(name)
            return str(len(v[1])) if v is not None and self.types.get(name, "").endswith("[]") else None
        return render_expr(e, val, item, length, self.lang)

    def explain_eval(self, e, v):
        src = render_expr(e, lang=self.lang)
        s = self.sub(e)
        if e[0] == "lit":
            return show(v)
        if s == src:
            return f"{src} → {show(v)}"
        return f"{src} → {s} → {show(v)}"

    def exec_stmt(self, p, ln):
        k = p[0]
        if k == "decl":
            _, t, name, e = p
            if name in self.env:
                raise MachineError(f"{name} is declared twice")
            if e is None:
                self.env[name], self.types[name] = None, t
                self.order.append(name)
                self.step(ln, "decl", f"A box named {name} ({t}) is created. It has no value yet.", ask=None)
                return
            pre = self.sub(e)
            raw = self.ev(e)
            v = assignable(t, raw, literal=e[0] == "lit")
            self.env[name], self.types[name] = v, t
            self.order.append(name)
            conv = f", stored in the {t} box as {show(v)}" if raw[0] != t else ""
            src = render_expr(e, lang=self.lang)
            how = (f" The literal {show(raw)} is {conv[2:]}." if conv else "") if e[0] == "lit" else f" Evaluate {src}" + (f" → {pre}" if pre != src else "") + f" → {show(raw)}{conv}."
            self.step(ln, "decl", f"A box named {name} ({t}) is created and gets {show(v)}.{how}", ans=show(v), ask=name, changed=name)
            return
        if k == "assign":
            _, name, op, e = p
            if name not in self.env:
                raise MachineError(f"{name} is not declared")
            t = self.types[name]
            old = self.env[name]
            pre = self.sub(e)
            if op == "=":
                raw = self.ev(e)
                v = assignable(t, raw, literal=e[0] == "lit")
                conv = f", stored as {show(v)}" if raw[0] != t else ""
                src = render_expr(e, lang=self.lang)
                how = (f" ({show(raw)}{conv})" if conv else "") if e[0] == "lit" else f" ({src}" + (f" → {pre}" if pre != src else "") + f" → {show(raw)}{conv})"
            else:
                if old is None:
                    raise MachineError(f"{name} has no value yet")
                r = self.ev(("bin", op[0], ("var", name), ("paren", e)))
                v = coerce_compound(t, r)
                conv = f", stored as {show(v)}" if r[0] != t else ""
                how = f" ({name} {op[0]} {render_expr(e, lang=self.lang)} → {show(old)} {op[0]} {pre} → {show(r)}{conv})"
            self.env[name] = v
            was = "nothing" if old is None else show(old)
            self.step(ln, "set", f"{name} changes from {was} to {show(v)}{how}. The old value is gone.", ans=show(v), ask=name, changed=name)
            return
        if k == "inc":
            _, name, op = p
            old = self.ev(("var", name))
            v = self.ev(("pre", op, name))
            self.step(ln, "set", f"{name}{op}: {name} changes from {show(old)} to {show(v)}.", ans=show(v), ask=name, changed=name)
            return
        if k == "adecl":
            _, et, name, how, x = p
            if name in self.env:
                raise MachineError(f"{name} is declared twice")
            if how == "list":
                if not 1 <= len(x) <= 8:
                    raise MachineError("keep arrays between 1 and 8 elements so the machine can show them")
                items = [assignable(et, self.ev(e), literal=e[0] == "lit") for e in x]
                note = f"An array {name} of {len(items)} {et} boxes is created: {show((et + '[]', items))}. Indexes go from 0 to {len(items) - 1}."
            else:
                n = self.ev(x)
                if n[0] != "int" or not 1 <= n[1] <= 8:
                    raise MachineError("the size of a new array must be an int from 1 to 8 here")
                if et not in ("int", "double", "bool"):
                    raise MachineError(f"new {et}[...] starts with different values in C++ and Java; use {{values}}")
                zero = {"int": ("int", 0), "double": ("double", 0.0), "bool": ("bool", False)}[et]
                items = [zero] * n[1]
                src = render_expr(x, lang=self.lang)
                size = f"{src} → {n[1]}" if x[0] != "lit" else str(n[1])
                note = f"new {et}[{size}] creates {n[1]} {et} boxes, all {show(zero)}: a new array always starts with zeros (false for bool). Indexes go from 0 to {n[1] - 1}."
            v = (et + "[]", items)
            self.env[name], self.types[name] = v, et + "[]"
            self.order.append(name)
            self.step(ln, "decl", note, ans=show(v), ask=name, changed=name)
            return
        if k in ("aset", "ainc"):
            name, ix = p[1], p[2]
            arr, i = self.index(name, ix)
            et = arr[0][:-2]
            old = arr[1][i]
            cell = f"{name}[{i}]"
            src_ix = render_expr(ix, lang=self.lang)
            where = cell if ix[0] == "lit" else f"{name}[{src_ix}] → {cell}"
            if k == "ainc":
                if old[0] not in ("int", "double"):
                    raise MachineError("++/-- needs a number")
                d = 1 if p[3] == "++" else -1
                v = (old[0], chk_int(old[1] + d) if old[0] == "int" else old[1] + d)
                how = f"{p[3]}: {show(old)} → {show(v)}"
            else:
                op, e = p[3], p[4]
                pre = self.sub(e)
                if op == "=":
                    raw = self.ev(e)
                    v = assignable(et, raw, literal=e[0] == "lit")
                    src = render_expr(e, lang=self.lang)
                    how = show(v) if e[0] == "lit" else f"{src}" + (f" → {pre}" if pre not in (src, show(raw)) else "") + f" → {show(raw)}"
                else:
                    r = self.ev(("bin", op[0], ("idx", name, ("lit", "int", i)), ("paren", e)))
                    v = coerce_compound(et, r)
                    how = f"{cell} {op[0]} {render_expr(e, lang=self.lang)} → {show(old)} {op[0]} {pre} → {show(r)}"
            arr[1][i] = v
            self.step(ln, "set", f"{where}: the box at index {i} changes from {show(old)} to {show(v)} ({how}). The other boxes do not change.", ans=show(v), ask=cell, changed=cell)
            return
        if k == "print":
            _, nl, args = p
            parts = [out_text(self.ev(a), self.lang) for a in args]
            text = "".join(parts)
            self.out += text + ("\n" if nl else "")
            shown = text if text else ""
            if nl and not text:
                note = "A new line is added to the output."
            else:
                note = f'Prints "{shown}"' + (" and then a new line." if nl else " (no new line).")
            self.step(ln, "print", note, ans=text, ask="out")
            return
        raise MachineError(f"cannot run {k}")

    def cond(self, e, ln, what):
        v = self.ev(e)
        if v[0] != "bool":
            raise MachineError("a condition must be a bool (true/false)")
        s = self.sub(e)
        src = render_expr(e, lang=self.lang)
        expl = f"{src} → {s} → {show(v)}" if s != src else f"{src} → {show(v)}"
        verdict = {"if": ("run its block", "skip its block"), "while": ("run the body", "leave the loop"), "for": ("run the body", "leave the loop")}[what]
        self.step(ln, "cond", f"Check {expl}: {verdict[0] if v[1] else verdict[1]}.", ans=show(v), ask="cond")
        return v[1]

    def scoped(self, nodes):
        """Жақша ішіндегі блок: онда жарияланған айнымалы жабылатын } жақшада жойылады (C++ пен Java-дағыдай),
        сондықтан цикл денесіндегі int t = ...; әр айналымда жаңадан жасалады."""
        before = set(self.env)
        self.block(nodes)
        for name in [x for x in self.order if x not in before]:
            del self.env[name]
            self.order.remove(name)

    def block(self, nodes):
        for n in nodes:
            k = n[0]
            if k == "stmt":
                self.exec_stmt(n[1], n[2])
            elif k == "if":
                _, branches, else_body, else_ln, _ln = n
                for cond, ln, body in branches:
                    if self.cond(cond, ln, "if"):
                        self.scoped(body)
                        break
                else:
                    if else_body is not None:
                        self.step(else_ln, "else", "No condition above was true: run the else block.")
                        self.scoped(else_body)
            elif k == "while":
                _, p, body, ln = n
                while self.cond(p[1], ln, "while"):
                    self.scoped(body)
            elif k == "for":
                _, p, body, ln = n
                _, init, cond, upd = p
                scope = set(self.env)
                self.exec_stmt(init, ln)
                while self.cond(cond, ln, "for"):
                    self.scoped(body)
                    self.exec_stmt(upd, ln)
                for name in list(self.env):   # for-тың айнымалысы циклден кейін жойылады
                    if name not in scope:
                        del self.env[name]
                        self.order.remove(name)
            elif k == "foreach":
                _, p, body, ln = n
                _, et, var, name = p
                arr = self.array(name)
                if arr[0][:-2] != et:
                    raise MachineError(f"for-each over {name} needs the type {arr[0][:-2]}")
                if var in self.env:
                    raise MachineError(f"{var} is declared twice")
                for i in range(len(arr[1])):
                    self.env[var], self.types[var] = arr[1][i], et
                    if var not in self.order:
                        self.order.append(var)
                    self.step(ln, "each", f"{var} gets a copy of {name}[{i}]: {show(arr[1][i])}. Changing {var} will not change the array.", ans=show(arr[1][i]), ask=var, changed=var)
                    self.scoped(body)
                if var in self.env:
                    del self.env[var]
                    self.order.remove(var)
                self.step(ln, "done", f"No boxes left in {name}: leave the loop. {var} is gone.")
            else:
                raise MachineError(f"unknown node {k}")

    def go(self):
        self.block(structure(self.lines))
        return self


def run(lines, lang):
    r = Run(lines, lang).go()
    return {"out": r.out, "steps": r.steps}


def output(lines, lang):
    return Run(lines, lang).go().out


# ---------------------------------------------------------------- екі тілге аудару
PREC = {"||": 1, "&&": 2, "==": 3, "!=": 3, "<": 4, "<=": 4, ">": 4, ">=": 4, "+": 5, "-": 5, "*": 6, "/": 6, "%": 6}


def render_expr(e, val=None, item=None, length=None, lang=None):
    """Өрнектің мәтіні. val/item/length берілсе, айнымалы, a[i] және a.length мәнімен ауыстырылады.
    lang="cpp" болса a.length → a.size() (C++-та массив орнына vector)."""
    k = e[0]
    if k == "idx":
        if item:
            got = item(e[1], e[2])
            if got is not None:
                return got
        return f"{e[1]}[{render_expr(e[2], val, item, length, lang)}]"
    if k == "len":
        got = length(e[1]) if length else None
        return got if got is not None else (f"{e[1]}.size()" if lang == "cpp" else f"{e[1]}.length")
    if k == "lit":
        t, x = e[1], e[2]
        if t == "double":
            return repr(x)
        if t == "char":
            c = chr(x)
            return "'\\''" if c == "'" else "'\\n'" if c == "\n" else f"'{c}'"
        if t == "string":
            return '"' + x.replace("\\", "\\\\").replace('"', '\\"').replace("\n", "\\n") + '"'
        if t == "bool":
            return "true" if x else "false"
        return str(x)
    if k == "var":
        return val(e[1]) if val else e[1]
    if k == "paren":
        return "(" + render_expr(e[1], val, item, length, lang) + ")"
    if k == "un":
        return e[1] + render_expr(e[2], val, item, length, lang)
    if k == "pre":
        return e[1] + e[2]
    if k == "post":
        return e[2] + e[1]
    if k == "cast":
        return f"({e[1]}) " + render_expr(e[2], val, item, length, lang)
    if k == "bin":
        return render_expr(e[2], val, item, length, lang) + f" {e[1]} " + render_expr(e[3], val, item, length, lang)
    raise MachineError(k)


def _jtype(t, lang):
    return JAVA_T.get(t, t) if lang == "java" else t


def _types_in(lines):
    ty = {}
    for x in lines:
        try:
            p = parse_line(x)
        except MachineError:
            continue
        if p[0] == "decl":
            ty[p[2]] = p[1]
        if p[0] == "adecl":
            ty[p[2]] = p[1] + "[]"
        if p[0] == "foreach":
            ty[p[2]] = p[1]
        if p[0] == "for" and p[1][0] == "decl":
            ty[p[1][2]] = p[1][1]
    return ty


def _arg(e, lang, multi):
    s = render_expr(e, lang=lang)
    op = top_op(e)
    if op and (multi or (lang == "cpp" and PREC[op] < 5)):
        return f"({s})"
    return s


STRLIT = re.compile(r'("(?:\\.|[^"\\])*"|\'(?:\\.|[^\'\\])\')')


def _outside_strings(code, fn):
    parts = STRLIT.split(code)
    return "".join(x if i % 2 else fn(x) for i, x in enumerate(parts))


def _cpp_arrays(code):
    """Бейтарап массив → C++ vector: int[] a = {..} → vector<int> a = {..}; new int[n] → vector<int> a(n); a.length → a.size()."""
    code = re.sub(r"^(\w+)\[\]\s+(\w+)\s*=\s*new\s+\w+\[(.+)\];$", r"vector<\1> \2(\3);", code)
    code = re.sub(r"^(\w+)\[\]\s+(\w+)\s*=\s*\{", r"vector<\1> \2 = {", code)
    return _outside_strings(code, lambda x: re.sub(r"\b(\w+)\.length\b", r"\1.size()", x))


def render_line(line, lang, types):
    """Бір бейтарап жол → C++ не Java жолы (шегініс пен түсініктеме сақталады)."""
    ind = line[: len(line) - len(line.lstrip())]
    code = strip_comment(line)
    com = comment_of(line)
    tail = f"  // {com}" if com else ""
    if not code:
        return ind + (f"// {com}" if com else "")
    p = parse_line(line)
    if p[0] == "print":
        _, nl, args = p
        if lang == "cpp":
            if not args:
                body = "cout << endl;"
            else:
                body = "cout << " + " << ".join(_arg(a, lang, len(args) > 1) for a in args) + (" << endl;" if nl else ";")
        else:
            if not args:
                body = "System.out.println();" if nl else 'System.out.print("");'
            else:
                xs = [_arg(a, lang, len(args) > 1) for a in args]
                first = args[0]
                is_str = (first[0] == "lit" and first[1] == "string") or (first[0] == "var" and types.get(first[1]) == "string")
                if len(args) > 1 and not is_str:
                    xs = ['""'] + xs
                body = ("System.out.println(" if nl else "System.out.print(") + " + ".join(xs) + ");"
        return ind + body + tail
    out = code
    if lang == "java":
        out = re.sub(r"(?<![\w\"])(bool|string)(?=\s+\w|\)|\[)", lambda m: JAVA_T[m.group(1)], code)
    else:
        out = _cpp_arrays(code)
    return ind + out + tail


def snippet(lines, lang):
    types = _types_in(lines)
    return [render_line(x, lang, types) for x in lines]


def program(lines, lang):
    body = snippet(lines, lang)
    if lang == "cpp":
        inner = "\n".join(("    " + x) if x.strip() else "" for x in body)
        vec = "#include <vector>\n" if any("vector<" in x for x in body) else ""
        return f"#include <iostream>\n#include <string>\n{vec}using namespace std;\n\nint main() {{\n{inner}\n    return 0;\n}}\n"
    inner = "\n".join(("        " + x) if x.strip() else "" for x in body)
    return f"public class Main {{\n    public static void main(String[] args) {{\n{inner}\n    }}\n}}\n"


def norm_code(s):
    """Оқушы жазған жолды салыстыру үшін: жол литералынан тыс бос орындар алынады (тек екі сөздің арасындағы бір бос орын
    қалады: «int x» мен «intx» әр түрлі), соңғы ; алынады. assets/js/codeexam.js-тегі normCode-пен бірдей."""
    out, q, esc, gap = [], None, False, False
    word = lambda ch: (ch.isascii() and ch.isalnum()) or ch == "_"  # noqa: E731
    for c in s.strip():
        if q:
            out.append(c)
            if esc:
                esc = False
            elif c == "\\":
                esc = True
            elif c == q:
                q = None
        elif c.isspace():
            gap = True
        else:
            if gap and out and word(out[-1]) and word(c):
                out.append(" ")
            gap = False
            if c in "\"'":
                q = c
            out.append(c)
    return "".join(out).rstrip(";").rstrip()
