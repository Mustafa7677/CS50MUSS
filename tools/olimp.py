# © 2026 AO17 командасы. All Rights Reserved.
"""AO17 «Олимпиадаға дайындық»: информатика олимпиадасының түпнұсқа есептері, эталон шешімдері және тесттері.

    python3 tools/olimp.py           # assets/data/olimp.js жасау (тесттердің жауабын эталон шешім шығарады)
    python3 tools/olimp.py --check   # файл осы деректерге сай ма және әр эталон AO17 Judge-тен (assets/py/ao_judge.py) өте ме

Есептер үш деңгейде (аудан, облыс, республика) - мектеп олимпиадасының тақырыптары: модельдеу, жолдар, сандар теориясы,
префикс қосынды, екілік іздеу, стек, динамикалық бағдарламалау, енінен іздеу (BFS), екі көрсеткіш, Дейкстра.
Барлық есеп - AO17-нің өз мәтіні. Тесттер тұқымды кездейсоқ санмен жасалады (бір жинау - бір нәтиже) және кіші: шешім
браузердегі Python-да (Pyodide) AO17 Judge-тің қадам шегіне сыяды. Эталон шешімдер бетке шықпайды: олар тек осы файлда.
"""
import json
import random
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "data" / "olimp.js"
sys.path.insert(0, str(ROOT / "assets" / "py"))

LEVELS = [("district", "Аудан"), ("region", "Облыс"), ("republic", "Республика")]


def _lines(*rows):
    return "\n".join(" ".join(map(str, r)) if isinstance(r, (list, tuple)) else str(r) for r in rows)


# ---------------------------------------------------------------- эталон шешімдер (оқушы көрмейді)
REF = {
"score": '''n = int(input())
a = list(map(int, input().split()))
s = sum(a)
print(sum(1 for x in a if x * n > s))
''',
"pal": '''s = input().strip().lower()
print("YES" if s == s[::-1] else "NO")
''',
"clock": '''t = int(input()) % 86400
print(f"{t // 3600:02d}:{t % 3600 // 60:02d}:{t % 60:02d}")
''',
"primes": '''n = int(input())
if n < 2:
    print(0)
else:
    p = [True] * (n + 1)
    p[0] = p[1] = False
    i = 2
    while i * i <= n:
        if p[i]:
            p[i * i::i] = [False] * len(range(i * i, n + 1, i))
        i += 1
    print(sum(p))
''',
"prefix": '''n, q = map(int, input().split())
a = list(map(int, input().split()))
pre = [0]
for x in a:
    pre.append(pre[-1] + x)
out = []
for _ in range(q):
    l, r = map(int, input().split())
    out.append(pre[r] - pre[l - 1])
print("\\n".join(map(str, out)))
''',
"shelf": '''from bisect import bisect_right
n, q = map(int, input().split())
a = sorted(map(int, input().split()))
xs = list(map(int, input().split()))
print(" ".join(str(bisect_right(a, x)) for x in xs))
''',
"brackets": '''s = input().strip()
pair = {")": "(", "]": "[", "}": "{"}
st = []
ok = True
for c in s:
    if c in "([{":
        st.append(c)
    elif not st or st.pop() != pair[c]:
        ok = False
        break
print("YES" if ok and not st else "NO")
''',
"coins": '''k, s = map(int, input().split())
c = list(map(int, input().split()))
INF = 10 ** 9
d = [0] + [INF] * s
for v in range(1, s + 1):
    for x in c:
        if x <= v and d[v - x] + 1 < d[v]:
            d[v] = d[v - x] + 1
print(d[s] if d[s] < INF else -1)
''',
"maze": '''from collections import deque
n, m = map(int, input().split())
g = [input() for _ in range(n)]
for i in range(n):
    for j in range(m):
        if g[i][j] == "S":
            s = (i, j)
dist = {s: 0}
q = deque([s])
ans = -1
while q:
    i, j = q.popleft()
    if g[i][j] == "F":
        ans = dist[(i, j)]
        break
    for di, dj in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        a, b = i + di, j + dj
        if 0 <= a < n and 0 <= b < m and g[a][b] != "#" and (a, b) not in dist:
            dist[(a, b)] = dist[(i, j)] + 1
            q.append((a, b))
print(ans)
''',
"lis": '''from bisect import bisect_left
n = int(input())
a = list(map(int, input().split()))
t = []
for x in a:
    k = bisect_left(t, x)
    if k == len(t):
        t.append(x)
    else:
        t[k] = x
print(len(t))
''',
"pairs": '''n, k = map(int, input().split())
a = sorted(map(int, input().split()))
i, j, cnt = 0, n - 1, 0
while i < j:
    if a[i] + a[j] <= k:
        cnt += j - i
        i += 1
    else:
        j -= 1
print(cnt)
''',
"roads": '''import heapq
n, m = map(int, input().split())
g = [[] for _ in range(n + 1)]
for _ in range(m):
    u, v, w = map(int, input().split())
    g[u].append((v, w))
    g[v].append((u, w))
INF = float("inf")
d = [INF] * (n + 1)
d[1] = 0
h = [(0, 1)]
while h:
    du, u = heapq.heappop(h)
    if du > d[u]:
        continue
    for v, w in g[u]:
        if du + w < d[v]:
            d[v] = du + w
            heapq.heappush(h, (d[v], v))
print(d[n] if d[n] < INF else -1)
''',
}


# ---------------------------------------------------------------- тесттердің кірісі (тұқымды)
def gen_inputs(pid, R):
    if pid == "score":
        out = [_lines(5, [7, 9, 4, 10, 5]), _lines(3, [5, 5, 5]), _lines(1, [100])]
        for n in (10, 60, 200):
            out.append(_lines(n, [R.randint(0, 100) for _ in range(n)]))
        return out
    if pid == "pal":
        return ["Abba", "kazak", "qazaq", "алма", "Шалаш", "x", "ab"] + ["".join(R.choice("ab") for _ in range(R.randint(2, 9))) for _ in range(3)]
    if pid == "clock":
        return ["3725", "0", "86399", "86400", "90061", str(R.randint(0, 10 ** 6)), str(R.randint(10 ** 6, 10 ** 9))]
    if pid == "primes":
        return ["10", "1", "2", "100", "997", "5000", "20000"]
    if pid == "prefix":
        out = [_lines((5, 3), [2, 7, 1, 8, 2], (1, 3), (2, 5), (4, 4))]
        out.append(_lines((1, 1), [-5], (1, 1)))
        for n, q in ((20, 10), (300, 200), (1000, 500)):
            a = [R.randint(-1000, 1000) for _ in range(n)]
            qs = []
            for _ in range(q):
                l = R.randint(1, n)
                qs.append((l, R.randint(l, n)))
            out.append(_lines((n, q), a, *qs))
        return out
    if pid == "shelf":
        out = [_lines((5, 3), [3, 1, 4, 1, 5], [0, 3, 10])]
        out.append(_lines((1, 2), [7], [6, 7]))
        out.append(_lines((4, 2), [2, 2, 2, 2], [1, 2]))
        for n, q in ((30, 10), (500, 200)):
            out.append(_lines((n, q), [R.randint(1, 1000) for _ in range(n)], [R.randint(0, 1001) for _ in range(q)]))
        return out
    if pid == "brackets":
        base = ["([]){}", "([)]", "((", "", "}", "{[()()]}"]
        for _ in range(4):
            s = "".join(R.choice("()[]{}") for _ in range(R.randint(2, 12)))
            base.append(s)
        good = "".join("([{"[i % 3] for i in range(30)) + "".join(")]}"[i % 3] for i in reversed(range(30)))
        return [b for b in base if b] + [good]
    if pid == "coins":
        out = [_lines((3, 11), [1, 5, 6]), _lines((2, 7), [2, 4]), _lines((1, 0), [3]), _lines((3, 6), [1, 3, 4])]
        for k, s in ((4, 300), (6, 1000)):
            out.append(_lines((k, s), sorted(R.sample(range(2, 60), k))))
        return out
    if pid == "maze":
        out = [_lines((3, 4), "S..#", ".#..", "...F"), _lines((2, 3), "S#F", "##."), _lines((1, 2), "SF")]
        for n, m in ((10, 12), (25, 30)):
            g = [["#" if R.random() < 0.25 else "." for _ in range(m)] for _ in range(n)]
            g[0][0], g[n - 1][m - 1] = "S", "F"
            out.append(_lines((n, m), *("".join(r) for r in g)))
        return out
    if pid == "lis":
        out = [_lines(6, [5, 1, 4, 2, 3, 6]), _lines(4, [4, 3, 2, 1]), _lines(5, [2, 2, 2, 2, 2])]
        for n in (50, 500):
            out.append(_lines(n, [R.randint(1, 1000) for _ in range(n)]))
        return out
    if pid == "pairs":
        out = [_lines((4, 6), [1, 2, 3, 4]), _lines((3, 1), [1, 1, 1]), _lines((2, 100), [50, 50])]
        for n in (40, 1000):
            out.append(_lines((n, R.randint(100, 1500)), [R.randint(1, 1000) for _ in range(n)]))
        return out
    if pid == "roads":
        out = [_lines((4, 4), (1, 2, 5), (2, 4, 3), (1, 3, 2), (3, 4, 9)), _lines((3, 1), (1, 2, 4)), _lines((2, 1), (1, 2, 7))]
        for n, m in ((20, 40), (100, 300)):
            es = [(R.randint(1, n), R.randint(1, n), R.randint(1, 100)) for _ in range(m)]
            out.append(_lines((n, m), *es))
        return out
    raise KeyError(pid)


# ---------------------------------------------------------------- есептердің мәтіні
P = [
    {"id": "score", "lvl": "district", "topic": "Модельдеу", "title": "Орташадан жоғары",
     "text": "<p>Сыныпта n оқушы тест тапсырды. Неше оқушының ұпайы сыныптың орташа ұпайынан <b>қатаң жоғары</b>?</p>",
     "input": "Бірінші жолда n (1 ≤ n ≤ 1000). Екінші жолда бос орынмен n бүтін сан - ұпайлар (0-ден 100-ге дейін).",
     "output": "Бір сан - орташадан жоғары ұпай алған оқушылар саны.",
     "hint": "Бөлшекпен жұмыс істемеу үшін a · n > сома шартын тексер.", "idea": "Сома S. Ұпай a орташадан жоғары, егер a > S / n, яғни a · n > S. Бөлу жоқ - дөңгелектеу қатесі де жоқ. O(n)."},
    {"id": "pal", "lvl": "district", "topic": "Жолдар", "title": "Палиндром",
     "text": "<p>Сөз солдан оңға да, оңнан солға да бірдей оқылса, оны палиндром дейміз. Бас және кіші әріп бірдей саналады.</p>",
     "input": "Бір жолда бір сөз (ұзындығы 100-ге дейін, латын не кирилл әріптері).", "output": "Палиндром болса YES, әйтпесе NO.",
     "hint": "Алдымен сөзді кіші әріпке айналдыр.", "idea": "s.lower() жолын оның кері жолымен s[::-1] салыстыру жеткілікті. O(n)."},
    {"id": "clock", "lvl": "district", "topic": "Модельдеу", "title": "Электрон сағат",
     "text": "<p>Түн ортасынан бастап t секунд өтті. Сағат 24 сағаттан кейін қайта 00:00:00-ден басталады. Сағат нені көрсетеді?</p>",
     "input": "Бір бүтін сан t (0 ≤ t ≤ 10⁹).", "output": "Уақыт ЧЧ:ММ:СС пішімінде, әр бөлігі екі цифрмен.",
     "hint": "Алдымен t-ны 86 400-ге бөлгендегі қалдықты ал.", "idea": "t mod 86400, сосын сағат = t // 3600, минут = t % 3600 // 60, секунд = t % 60. Екі цифр: f\"{x:02d}\"."},
    {"id": "primes", "lvl": "region", "topic": "Сандар теориясы", "title": "Жай сандар",
     "text": "<p>n-нен аспайтын неше жай сан бар? Жай сан - тек 1-ге және өзіне бөлінетін 1-ден үлкен сан.</p>",
     "input": "Бір бүтін сан n (1 ≤ n ≤ 20 000).", "output": "Бір сан - жай сандар саны.",
     "hint": "Әр санды жеке тексермей, Эратосфен елегін қолдан.", "idea": "Эратосфен елегі: i² ≤ n болатын әр жай i үшін i², i² + i, ... еселіктерін сыз. O(n log log n). Әр санды √n-ге дейін тексеру O(n√n) - үлкен n-де баяу."},
    {"id": "prefix", "lvl": "region", "topic": "Префикс қосынды", "title": "Кесіндінің қосындысы",
     "text": "<p>n саннан тұратын тізбек және q сұрақ берілген. Әр сұрақта l мен r: a<sub>l</sub> + ... + a<sub>r</sub> қосындысы қанша?</p>",
     "input": "Бірінші жолда n мен q (1 ≤ n, q ≤ 1000). Екінші жолда n бүтін сан (|a| ≤ 1000). Келесі q жолдың әрқайсысында l мен r (1 ≤ l ≤ r ≤ n).",
     "output": "q жол: әр сұрақтың жауабы.", "hint": "pre[i] = алғашқы i санның қосындысы болса, жауап pre[r] − pre[l − 1].",
     "idea": "Префикс қосынды бір рет O(n) есептеледі, әр сұрақ O(1). Әр сұрақта қайта қосу O(n · q) - үлкен шектеуде баяу."},
    {"id": "shelf", "lvl": "region", "topic": "Екілік іздеу", "title": "Кітап сөресі",
     "text": "<p>Сөреде n кітап, әрқайсының беті бар. q сұрақтың әрқайсында x: беті x-тен аспайтын неше кітап бар?</p>",
     "input": "Бірінші жолда n мен q (1 ≤ n, q ≤ 1000). Екінші жолда n сан - беттер. Үшінші жолда q сан - сұрақтар.",
     "output": "Бір жолда бос орынмен q сан - жауаптар.", "hint": "Беттерді бір рет сұрыпта, сосын екілік іздеу (bisect).",
     "idea": "Сұрыптау O(n log n), әр сұрақ bisect_right арқылы O(log n). Барлығы O((n + q) log n)."},
    {"id": "brackets", "lvl": "region", "topic": "Стек", "title": "Жақшалар",
     "text": "<p>Жол тек ( ) [ ] { } жақшаларынан тұрады. Әр ашылған жақша өз түріндегі жақшамен дұрыс ретпен жабылса, жол дұрыс.</p>",
     "input": "Бір жол (ұзындығы 1-ден 10⁴-ке дейін).", "output": "Дұрыс болса YES, әйтпесе NO.",
     "hint": "Ашылған жақшаларды стекке сал: жабылған жақша стектің үстіндегімен жұп болуы керек.",
     "idea": "Стек: ашылғанды push, жабылғанда стек бос емес және үстіңгісі жұбы болуы керек. Соңында стек бос. O(n)."},
    {"id": "coins", "lvl": "region", "topic": "Динамикалық бағдарламалау", "title": "Тиындар",
     "text": "<p>k түрлі тиын бар, әр түрі шексіз көп. S сомасын ең аз дегенде неше тиынмен жинауға болады? Жинау мүмкін болмаса, −1.</p>",
     "input": "Бірінші жолда k мен S (1 ≤ k ≤ 10, 0 ≤ S ≤ 1000). Екінші жолда k тиынның құны.",
     "output": "Бір сан - ең аз тиын саны не −1.", "hint": "Ашкөз әдіс («ең үлкенінен бастау») әрқашан дұрыс емес: 1, 3, 4 тиынымен 6-ны тексер.",
     "idea": "d[v] = v сомасының ең аз тиыны: d[0] = 0, d[v] = min(d[v − c] + 1). O(k · S). Ашкөз әдіс 6 = 4 + 1 + 1 береді, ал дұрысы 3 + 3."},
    {"id": "maze", "lvl": "republic", "topic": "Енінен іздеу (BFS)", "title": "Лабиринт",
     "text": "<p>n × m лабиринтте S - бастау, F - шығу, # - қабырға, . - бос тор. Бір қадамда көрші торға (жоғары, төмен, солға, оңға) өтуге болады. S-тен F-ке дейін ең аз неше қадам? Жол болмаса, −1.</p>",
     "input": "Бірінші жолда n мен m (1 ≤ n, m ≤ 30). Келесі n жолда m таңба.", "output": "Бір сан - ең аз қадам саны не −1.",
     "hint": "Кезекпен (deque) енінен іздеу: бірінші жеткен жол - ең қысқасы.",
     "idea": "BFS торды қашықтық ретімен ашады, сондықтан F-ке алғаш жеткен қашықтық - ең аз. Әр тор бір рет: O(n · m)."},
    {"id": "lis", "lvl": "republic", "topic": "Динамикалық бағдарламалау", "title": "Өсетін ішкі тізбек",
     "text": "<p>n сан берілген. Олардың ретін бұзбай, бірнешеуін өшіріп, қатаң өсетін тізбек қалдыр. Ең ұзын қатаң өсетін ішкі тізбектің ұзындығы қанша?</p>",
     "input": "Бірінші жолда n (1 ≤ n ≤ 500). Екінші жолда n бүтін сан.", "output": "Бір сан - ұзындық.",
     "hint": "O(n²) DP дұрыс, бірақ «әр ұзындықтың ең кіші соңы» тізімі мен bisect O(n log n) береді.",
     "idea": "t[k] - ұзындығы k + 1 өсетін тізбектің ең кіші соңғы мүшесі. Әр x үшін bisect_left(t, x) орнын ауыстыр не соңына қос. Жауап - len(t). O(n log n)."},
    {"id": "pairs", "lvl": "republic", "topic": "Екі көрсеткіш", "title": "Екі қалам",
     "text": "<p>Дүкенде n қалам, әрқайсының бағасы бар. Бағаларының қосындысы k-дан аспайтын неше жұп (i &lt; j) қалам таңдауға болады?</p>",
     "input": "Бірінші жолда n мен k (2 ≤ n ≤ 1000). Екінші жолда n баға.", "output": "Бір сан - жұптар саны.",
     "hint": "Сұрыпта да, екі шеттен бастап екі көрсеткішті жақындат.",
     "idea": "Сұрыпталған тізімде a[i] + a[j] ≤ k болса, i-мен j-ге дейінгі барлық (j − i) жұп жарайды: i-ді жылжыт. Әйтпесе j-ді кемейт. O(n log n)."},
    {"id": "roads", "lvl": "republic", "topic": "Графтар: Дейкстра", "title": "Ауылдар арасындағы жол",
     "text": "<p>n ауыл және m екі бағытты жол бар, әр жолдың ұзындығы белгілі. 1-ауылдан n-ауылға ең қысқа жолдың ұзындығы қанша? Жол болмаса, −1.</p>",
     "input": "Бірінші жолда n мен m (2 ≤ n ≤ 100, 1 ≤ m ≤ 300). Келесі m жолда u, v, w: u мен v ауылдары арасында ұзындығы w (1 ≤ w ≤ 100) жол.",
     "output": "Бір сан - ең қысқа жолдың ұзындығы не −1.", "hint": "Салмағы теріс емес графта - Дейкстра алгоритмі (heapq).",
     "idea": "Дейкстра: үймеден ең жақын төбені алып, көршілерінің қашықтығын жаңарт. Ескі жазбаны (du > d[u]) өткіз. O((n + m) log n)."},
]


def build_data():
    """Әр есептің мысалдары (алғашқы 2 тест, оқушы көреді) мен барлық тесті; жауапты эталон шешім береді."""
    import ao_judge as J
    out = []
    for k, p in enumerate(P):
        R = random.Random(2026 * 100 + k)
        tests = []
        for stdin in gen_inputs(p["id"], R):
            r = J._run(REF[p["id"]], stdin.split("\n"))
            if not r["ok"]:
                raise RuntimeError(f"{p['id']}: эталон шешім құлады: {r.get('error')} {r.get('detail')}")
            tests.append({"stdin": stdin, "stdout": r["out"].rstrip("\n")})
        out.append(dict(p, examples=tests[:2], tests=tests))
    return out


def render(data):
    return ("/* © 2026 AO17 командасы. All Rights Reserved. AO17 «Олимпиадаға дайындық» есептері (tools/olimp.py жасайды, қолмен өзгертпеңіз). */\n"
            "window.AO17_OLIMP = " + json.dumps({"levels": LEVELS, "problems": data}, ensure_ascii=False, separators=(",", ":")) + ";\n")


def validate(data):
    import ao_judge as J
    errs = []
    ids = [p["id"] for p in data]
    if len(set(ids)) != len(ids) or set(ids) != set(REF):
        errs.append("olimp: id-лер қайталанады не эталон шешімі жоқ")
    for p in data:
        if p["lvl"] not in dict(LEVELS):
            errs.append(f"olimp {p['id']}: белгісіз деңгей")
        if len(p["tests"]) < 5:
            errs.append(f"olimp {p['id']}: тест 5-тен аз")
        res = J.judge(REF[p["id"]], {"mode": "io", "tests": p["tests"]})
        if not res["ok"]:
            errs.append(f"olimp {p['id']}: эталон шешім AO17 Judge-тен өтпеді (қадам шегі?): {[r for r in res['results'] if not r['passed']][:1]}")
        if len({t["stdout"] for t in p["tests"]}) < 2:
            errs.append(f"olimp {p['id']}: тесттердің жауабы тым біркелкі")
    return errs


def main():
    data = build_data()
    errs = validate(data)
    if errs:
        print("olimp: ТЕКСЕРУДЕН ӨТПЕДІ:", *errs, sep="\n  ")
        sys.exit(1)
    text = render(data)
    if "--check" in sys.argv:
        if not OUT.exists() or OUT.read_text(encoding="utf-8") != text:
            print(f"olimp: {OUT.relative_to(ROOT)} ескірген: python3 tools/olimp.py")
            sys.exit(1)
        print(f"olimp check: OK ({len(data)} есеп, {sum(len(p['tests']) for p in data)} тест)")
        return
    OUT.write_text(text, encoding="utf-8")
    print(f"olimp: {len(data)} есеп, {sum(len(p['tests']) for p in data)} тест -> {OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
