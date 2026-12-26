# © 2026 AO17 командасы. All Rights Reserved.
"""AO17 технология академиялары: 3D зертханалар негізінде құрылған жеті академия.

Әр академияның өзегі - AO17 3D зертханасы (academy/3d/<зертхана>/, tools/academy/lab3d.py): дәріс, тест, симуляция.
Айналасында AO17-нің бар материалы: AO17 CS модульдері, Математика академиясының сабақтары, интерактивті модельдер, CS зертханалары,
AO17 Senior модульдері. Бет academy/<академия>/index.html; басты беттің карточкалары (<!-- build:tech-academies -->) осы деректен.

Ереже (tools/academy/tracks.py сияқты): жоқ материалды бар деп көрсетпейміз. Әр сілтеме бар файлға апаруы керек (validate),
атауы сол беттің өзінен алынады; әзірге жоқ тақырып тек «Жоспарда» бөлімінде, сілтемесіз тұрады.
Сілтеменің жазылуы (сайт түбірінен):
  "ai-1-data"         - 3D зертхананың сабағы (атауы inside_lessons.json-нан)
  "m06"               - AO17 CS модулі (бірінші сабағына; атауы мен саны curriculum.py-дан)
  "s08" / "s08.8"     - AO17 Senior модулі / оның 8-сабағы
  "math:86"           - Математика академиясының сабағы (атауы беттің <title>-інен)
  "path.html[#id]"    - кез келген бет: атауы <title>-ден, models.html#v-* болса - бөлімнің <h2>-сінен
"""
import html
import json
import pathlib
import re

E = lambda s: html.escape(str(s), quote=True)  # noqa: E731
ROOT = pathlib.Path(__file__).resolve().parents[2]

# 3D зертхананың «үйі»: сабақ беттерінің жолы (crumb) мен 3D қолданбадағы «академияға оралу» сілтемесі осыдан
LAB_HOME = {"algo": ("academy/index.html", "CS Universe"), "math": ("math/index.html", "Математика академиясы")}

ACADEMIES = [
    {
        "id": "ai", "kk": "Жасанды интеллект академиясы", "en": "AI Academy", "a": "#c4b5fd", "a2": "#6d28d9",
        "icon": '<circle cx="12" cy="14" r="3"/><circle cx="12" cy="34" r="3"/><circle cx="36" cy="24" r="3"/><circle cx="24" cy="10" r="3"/><circle cx="24" cy="38" r="3"/><path d="M15 14l18 9M15 34l18-9M15 14l6-3M15 34l6 3M27 10l7 12M27 38l7-12"/>',
        "card": "Деректен нейрон желісіне, трансформерге және модельді өндірісте ұстауға дейін. Нейронды 3D-де өз қолыңмен баптайсың.",
        "lede": "Модель қалай үйренеді, неге қателеседі, оған қашан сенуге болады? Алдымен деректі, нейронды және оқыту циклын 3D симуляцияда өз қолыңмен баптайсың, сосын модельді адал бағалауды және өндірісте ұстауды үйренесің.",
        "outcome": "Өз шағын AI моделің: деректі дайындап, желіні оқытып, нәтижесін адал метрикамен бағалап, шектеулерін ашық жазған есеп.",
        "labs": ["ai"],
        "found": ["m06", "m09", "math:7", "math:10", "math:38", "math:81"],
        "deep": ["s07", "s08", "math:90", "math:108", "math:110", "academy/models.html#v-nn", "academy/models.html#v-gd", "academy/models.html#v-dtree", "academy/models.html#v-kmeans"],
        "project": ("Өз классификаторың: деректен адал есепке дейін", [
            ("Деректер жиынын таңда, оқыту мен тексеру бөліктеріне бөл. Тексеру бөлігі оқытуға кірмейтінін (ағу жоқтығын) дәлелде.", ["ai-1-data", "ai-14-leakage"]),
            ("Желіні оқыт: оқыту қисығын сал, артық бейімделуді тап, екі оңтайландырғышты салыстыр.", ["ai-4-training", "ai-5-overfitting", "ai-10-optimizers"]),
            ("Бағала: дәлдікпен шектелме, precision мен recall-ды есепте, модельдің сенімділігі шын ба - калибрлеуді тексер.", ["ai-11-metrics", "ai-15-calibration"]),
            ("Дүние өзгергенде не болатынын (дрейф) сына және бір беттік модель картасын жаз: не біледі, неде қателеседі.", ["ai-13-drift", "s08.8"]),
        ], "Нәтиже: код (дәптер), бір беттік модель картасы және 3 минуттық демо."),
        "careers": ["cr-data"],
        "tracks": ["academy/tracks/data-ai.html"],
        "planned": ["LLM қосымшалары: промпт, RAG және AI агенттері", "Компьютерлік көру практикумы", "Терең оқыту: PyTorch практикумы", "AI-мен күнделікті жұмысты автоматтандыру"],
    },
    {
        "id": "software", "kk": "Бағдарламалық инженерия академиясы", "en": "Software Engineering Academy", "a": "#7dd3fc", "a2": "#0369a1",
        "icon": '<rect x="6" y="9" width="36" height="30" rx="3"/><path d="M6 16h36M17 24l-5 4 5 4M31 24l5 4-5 4M26 22l-4 12"/>',
        "card": "Браузерден серверге дейінгі жол, тесттер, архитектура және команда. Сұраныстың жүрісін 3D-де бақылайсың.",
        "lede": "Код жазу - жұмыстың жартысы. Қалғаны: сұраныс браузерден серверге қалай жететінін түсіну, кодты тесттермен қорғау, жүйені өзгеруге дайын етіп құрастыру және командада шешім қабылдау.",
        "outcome": "Жұмыс істейтін веб-қосымша: сервері, дерекқоры, тесттері және архитектуралық шешімдер құжаты бар.",
        "labs": ["web"],
        "found": ["m04", "m07", "m08", "m12", "cpp/index.html", "java/index.html"],
        "deep": ["s01", "s04", "s05", "academy/xray.html", "academy/labs/python.html", "flask.html", "debug.html", "projects.html", "academy/models.html#v-compiler"],
        "project": ("Толық веб-қосымша: сұраныстан шешім құжатына дейін", [
            ("Бетті құрастыр: семантикалық HTML, бейімделгіш CSS, оқиғаға жауап беретін JavaScript.", ["web-2-html", "web-3-css", "web-4-js"]),
            ("API мен дерекқор қос: маршруттар, рөлдер (401 мен 403), қайталанса да зиянсыз сұраныстар.", ["web-5-backend", "web-6-db", "web-11-roles", "web-12-idempotency"]),
            ("Ақауды тап, кэштеуді баптап, жария ет.", ["web-7-debug", "web-10-cache", "web-8-deploy"]),
            ("Архитектуралық шешім құжатын жаз: таңдауың, баламалары және әрқайсысының бағасы.", ["s01.9"]),
        ], "Нәтиже: репозиторий (код пен тесттер), іске қосылған демо және бір беттік шешім құжаты (ADR)."),
        "careers": ["cr-frontend", "cr-backend"],
        "tracks": ["academy/tracks/software.html", "academy/tracks/web.html"],
        "planned": ["Фронтенд фреймворктары (React)", "Мобильді әзірлеу", "Git зертханасы: тармақтар мен қақтығыстар", "System Design тренажері", "Техникалық сұхбат тренажері"],
    },
    {
        "id": "security", "kk": "Киберқауіпсіздік академиясы", "en": "Cybersecurity Academy", "a": "#fca5a5", "a2": "#b91c1c",
        "icon": '<path d="M24 5l15 6v11c0 10-6 17-15 21C15 39 9 32 9 22V11z"/><rect x="18" y="22" width="12" height="9" rx="2"/><path d="M20 22v-3a4 4 0 0 1 8 0v3"/>',
        "card": "Шифрлау, хэш, кілттер, веб шабуылдары және желі. Шабуылшының көзімен қарап, қорғауды үйренесің.",
        "lede": "Қорғау үшін алдымен шабуылды түсіну керек. Цезарь шифрынан ашық кілтке, инъекциядан уақыт шабуылына дейін әр тақырыпты 3D зертханада өз қолыңмен бұзып, сосын жабасың. Желінің қабаттары мен пакеттері - қауіпсіздіктің екінші жартысы.",
        "outcome": "Қауіпсіздік портфолиосы: шифрлау мен хэшке есептер, веб-қосымшаның қауіп моделі және табылған осалдықтар туралы есеп.",
        "labs": ["sec", "net"],
        "found": ["m05", "m11", "math:98", "math:125", "math:127", "math:130"],
        "deep": ["s06", "academy/labs/network.html", "academy/models.html#v-tcp", "academy/3d/app/index.html#mission"],
        "project": ("Қорғалған кіру жүйесі: қауіп моделінен аудитке дейін", [
            ("Қауіп моделін құр: нені қорғаймыз, кімнен және қай жолмен.", ["s06.1"]),
            ("Құпиясөзді дұрыс сақта: хэш, тұз, баяу функция, беріктік.", ["sec-4-hash", "sec-5-passwords", "sec-6-strength"]),
            ("Байланысты қорға: HMAC, Диффи-Хеллман, сертификаттар тізбегі.", ["sec-11-hmac", "sec-12-dh", "sec-13-certs"]),
            ("Өз жүйеңді шабуылмен тексер: инъекция, XSS пен CSP, уақыт шабуылы. Табылғанын есепке жаз.", ["sec-8-injection", "sec-14-csp", "sec-15-timing"]),
        ], "Нәтиже: қауіп моделі, тексеру есебі және түзетулер тізімі. Тексеру тек өз жүйеңде не рұқсат берілген оқу ортасында жүреді."),
        "careers": ["cr-security", "cr-network"],
        "tracks": ["academy/tracks/systems.html"],
        "planned": ["Linux және командалық жол практикумы", "Цифрлық криминалистика (forensics)", "CTF алаңы: қорғалған жарыс ортасы", "Желіні бақылау: трафик талдау практикумы"],
    },
    {
        "id": "data", "kk": "Деректер академиясы", "en": "Data Academy", "a": "#93c5fd", "a2": "#1e40af",
        "icon": '<ellipse cx="24" cy="11" rx="14" ry="5"/><path d="M10 11v26c0 3 6 5 14 5s14-2 14-5V11M10 20c0 3 6 5 14 5s14-2 14-5M10 29c0 3 6 5 14 5s14-2 14-5"/>',
        "card": "SQL, индекстер, транзакциялар және статистика. Сұраныстың ішін және жоспарлаушының шешімін 3D-де көресің.",
        "lede": "Деректің құны - одан шығатын дұрыс шешімде. SQL-мен сұрақ қоюды, дерекқордың ішінде не болатынын (индекс, транзакция, жоспарлаушы) және нәтижеге статистикамен қаншалық сенуге болатынын бір маршрутта үйренесің.",
        "outcome": "Аналитикалық жоба: нақты деректер жиынына SQL сұраныстары, статистикалық қорытынды және шешім ұсынатын қысқа есеп.",
        "labs": ["db"],
        "found": ["m06", "m08", "math:82", "math:86"],
        "deep": ["s09", "math:88", "math:89", "math:90", "academy/labs/database.html", "detective.html", "academy/models.html#v-prob", "academy/models.html#v-linreg"],
        "project": ("Деректен шешімге: аналитикалық есеп", [
            ("Кестелерді жобала: кілттер, шектеулер, нормализация.", ["db-5-constraints", "db-13-normalization"]),
            ("Сұрақтарды SQL-ге айналдыр: JOIN, топтау, ішкі сұраныстар.", ["db-2-join", "db-3-aggregate", "db-11-subqueries"]),
            ("Жылдамдат: индекс қос, сұраныс жоспарын салыстыр.", ["db-4-index", "db-15-selectivity"]),
            ("Қорытындыға сенімділік бер: сенімділік интервалы, гипотеза, шектеулер.", ["math:88", "math:89"]),
        ], "Нәтиже: SQL сұраныстары, екі графигі бар есеп және «бұл деректен не шығаруға болмайды» деген адал бөлім."),
        "careers": ["cr-data"],
        "tracks": ["academy/tracks/data-ai.html"],
        "planned": ["Excel және кестелік талдау", "Дашборд құру (Power BI)", "pandas практикумы", "Data Engineering: деректер құбыры (ETL)"],
    },
    {
        "id": "cloud", "kk": "Бұлт және DevOps академиясы", "en": "Cloud & DevOps Academy", "a": "#a5f3fc", "a2": "#0e7490",
        "icon": '<path d="M14 34h21a8 8 0 0 0 1-16 11 11 0 0 0-21-2 9 9 0 0 0-1 18z"/><path d="M19 26l4 4 7-8"/>',
        "card": "Контейнер, оркестрлеу, CI/CD, бақылау және сенімділік. Жүктеме астындағы жүйені 3D-де басқарасың.",
        "lede": "Код жазылды - енді ол түнде де, жүктеме кезінде де, бір сервер құлағанда да жұмыс істеуі керек. Контейнерден автомасштабтауға, шығару стратегиясынан инцидентке дейін жүйені тірі күйінде ұстауды үйренесің.",
        "outcome": "Іске қосылған сервистің жоспары: контейнер, CI/CD құбыры, денсаулық тексерісі, SLO мен бақылау және бір инциденттің постмортемі.",
        "labs": ["cloud"],
        "found": ["m12", "math:149", "math:151", "academy/models.html#v-sched"],
        "deep": ["s02", "s03", "academy/labs/distributed.html", "academy/labs/scheduler.html"],
        "project": ("Тірі сервис: шығарудан постмортемге дейін", [
            ("Сервисті контейнерге сал, денсаулық тексерісін қос.", ["cloud-1-containers", "cloud-10-probes"]),
            ("CI/CD құбырын құр және шығару стратегиясын таңда.", ["cloud-5-cicd", "cloud-6-release"]),
            ("SLO белгіле, бақылау мен ескертуді қос.", ["s03.2", "cloud-8-incident"]),
            ("Жүктемемен сына: кезек, кері қысым, қайталау мен сақтандырғыш. Бір инциденттің кінәсіз постмортемін жаз.", ["cloud-11-queues", "cloud-13-retries", "s03.9"]),
        ], "Нәтиже: құбырдың сипаттамасы, SLO кестесі, бақылау тақтасының жоспары және постмортем."),
        "careers": ["cr-devops"],
        "tracks": ["academy/tracks/systems.html"],
        "planned": ["Linux және bash практикумы", "Docker пен Kubernetes-ті нақты кластерде іске қосу", "Инфрақұрылым код ретінде (Terraform)", "Бұлт провайдерлері: желі, сақтау және құны"],
    },
    {
        "id": "gamedev", "kk": "Ойын әзірлеу академиясы", "en": "Game Development Academy", "a": "#f9a8d4", "a2": "#be185d",
        "icon": '<path d="M15 16h18a9 9 0 0 1 9 9v3a6 6 0 0 1-11 3l-2-3H19l-2 3a6 6 0 0 1-11-3v-3a9 9 0 0 1 9-9z"/><path d="M15 21v6M12 24h6"/><circle cx="31" cy="22" r="1.5"/><circle cx="35" cy="26" r="1.5"/>',
        "card": "Ойын циклі, физика, камера, жол табу және жау логикасы. Ойынның ішін 3D-де бөлшектеп көресің.",
        "lede": "Ойын - секундына 60 рет қайталанатын шағын әлем: кіріс, физика, логика, сурет. Камера мен соқтығысудан A* жол табуға және жаудың күйлер машинасына дейін әр механиканы 3D зертханада бөлшектеп, өзің жинайсың.",
        "outcome": "Өз ойының ойнайтын прототипі: ойын циклі, физикасы, бір деңгейі және жау логикасы бар.",
        "labs": ["game"],
        "found": ["m04", "m09", "cpp/index.html", "math:4", "math:7", "math:8", "math:10"],
        "deep": ["math:96", "math:104", "academy/labs/bfs.html", "academy/labs/dijkstra.html", "academy/models.html#v-matrix", "academy/bota.html", "academy/morph.html"],
        "project": ("Өз ойының: прототиптен деңгейге дейін", [
            ("Ойын циклін құр: кіріс, жаңарту, сурет; физикаға тұрақты қадам.", ["game-3-loop", "game-14-timestep"]),
            ("Физика мен соқтығысу қос, жылдам объект қабырғадан өтіп кетпесін.", ["game-4-physics", "game-12-broadphase", "game-15-tunneling"]),
            ("Жауға ми бер: күйлер машинасы және A* жол табу.", ["game-11-fsm", "game-10-pathfinding"]),
            ("Деңгейді жобала, ойнатып сына, өнімділікті тексер.", ["game-8-create", "game-9-pset", "game-13-pooling"]),
        ], "Нәтиже: ойнайтын прототип, деңгейдің сызбасы және ойнатып сынаудан кейінгі түзетулер тізімі."),
        "careers": ["cr-gamedev"],
        "tracks": [],
        "planned": ["Godot қозғалтқышы", "Unity және C#", "Ойын дизайны құжаты", "2D/3D графика және шейдерлер"],
    },
    {
        "id": "engineering", "kk": "Инженерия академиясы", "en": "Engineering Academy", "a": "#fdba74", "a2": "#c2410c",
        "icon": '<rect x="13" y="13" width="22" height="22" rx="2"/><rect x="19" y="19" width="10" height="10"/><path d="M18 6v7M24 6v7M30 6v7M18 35v7M24 35v7M30 35v7M6 18h7M6 24h7M6 30h7M35 18h7M35 24h7M35 30h7"/>',
        "card": "Логикалық элементтен процессорға, датчиктен робот қолына дейін. Чиптің ішін және реттегіштің жұмысын 3D-де көресің.",
        "lede": "Бағдарлама ақыры физикалық әлемге тиеді: бит логикалық элементке, команда процессорға, датчиктің кернеуі санға, сан моторға айналады. Компьютер архитектурасы мен робототехниканы бір академияда, симуляция арқылы үйренесің.",
        "outcome": "Виртуалды инженерлік жоба: датчиктен моторға дейінгі басқару жүйесі (сүзгі, PID, watchdog) және оның уақыт пен жад бюджеті.",
        "labs": ["arch", "iot"],
        "found": ["m05", "m10", "m11", "math:98", "math:73"],
        "deep": ["math:61", "math:76", "math:78", "academy/labs/cpu.html", "academy/models.html#v-logic", "academy/models.html#v-cpu", "academy/models.html#v-mem"],
        "project": ("Ақылды жылыжай: датчиктен моторға дейін", [
            ("Датчикті оқы: АЦП, дискреттеу жиілігі, шуды сүзу.", ["iot-1-adc", "iot-2-sampling", "iot-3-filter"]),
            ("Реттегішті баптау: алдымен қосу/өшіру, сосын PID.", ["iot-4-thermostat", "iot-5-pid"]),
            ("Желдеткішті PWM-мен басқар, датчиктерге шина таңда.", ["iot-10-pwm", "iot-11-buses"]),
            ("Сенімділік пен бюджет: watchdog, нақты уақыт, жад пен кэш.", ["iot-15-watchdog", "iot-12-rtos", "arch-8-cache"]),
        ], "Нәтиже: басқару жүйесінің сызбасы, PID баптауының графигі және уақыт пен жад бюджетінің кестесі."),
        "careers": ["cr-embedded"],
        "tracks": ["academy/tracks/systems.html"],
        "planned": ["Arduino практикумы (нақты плата)", "Электроника: схема және өлшеу", "ROS және робот бағдарламалау", "FPGA және цифрлық схема жобалау"],
    },
]
BY_ID = {a["id"]: a for a in ACADEMIES}
for _a in ACADEMIES:
    for _lab in _a["labs"]:
        LAB_HOME[_lab] = (f"academy/{_a['id']}/index.html", _a["kk"])

# Әзірге ашылмаған академиялар (стратегиялық жоспардан): басты бетте тек атауы, сілтемесіз
PLANNED = []   # Жоспардағы бес дағды академиясы ашылды: tools/academy/career.py, business.py, global_.py, design.py, research.py


def kk_num(n):
    """Санның қазақша жазылуы (1-99): 13 -> «он үш»."""
    ones = ["", "бір", "екі", "үш", "төрт", "бес", "алты", "жеті", "сегіз", "тоғыз"]
    tens = ["", "он", "жиырма", "отыз", "қырық", "елу", "алпыс", "жетпіс", "сексен", "тоқсан"]
    assert 0 < n < 100, n
    return " ".join(w for w in (tens[n // 10], ones[n % 10]) if w)


# ---------- сілтемелер: атауы мен түрі беттің өзінен ----------
_TITLE = {}


def _page_title(rel):
    if rel not in _TITLE:
        p = ROOT / rel.split("#")[0]
        s = p.read_text(encoding="utf-8") if p.exists() else ""
        if "#v-" in rel:   # интерактивті модель: бөлімнің тақырыбы
            m = re.search(rf'id="{re.escape(rel.split("#")[1])}"><p class="ac-kicker">[^<]*</p><h2>([^<]+)</h2>', s)
        else:
            m = re.search(r"<title>([^<]+?)(?: - AO17)?</title>", s)
        t = html.unescape(m.group(1)).strip() if m else ""
        t = re.sub(r"^Math [^·]+ · \d+-сабақ: ", "", t)   # math/lectures: «Math Linear Algebra · 1-сабақ: Векторлар...»
        _TITLE[rel] = t
    return _TITLE[rel]


def _lab3d():
    import lab3d as L3   # циклдық импорттан сақтану: lab3d осы модульді импорттайды
    return L3


def _curriculum():
    import curriculum as C
    return C


def lesson_ids():
    L3 = _lab3d()
    labs, by_lab, _ = L3.data()
    return {L["id"]: (lab["id"], L) for lab in labs for L in by_lab[lab["id"]]}


def resolve(ref):
    """ref -> dict(title, href (сайт түбірінен), kind, note). Белгісіз ref - KeyError."""
    C = _curriculum()
    les = lesson_ids()
    if ref in les:
        lab, L = les[ref]
        return {"title": _lab3d().kk(L), "href": f"academy/3d/{lab}/{ref}.html", "kind": "3D зертхана", "note": ""}
    m = re.fullmatch(r"(m\d\d)", ref)
    if m:
        mod = next(x for x in C.MODULES if x[0] == ref)
        return {"title": mod[2], "href": f"academy/{ref}/l01.html", "kind": "AO17 CS", "note": f"{len(mod[3])} сабақ"}
    m = re.fullmatch(r"(s\d\d)(?:\.(\d+))?", ref)
    if m:
        mod = next(x for x in C.SENIOR_MODULES if x[0] == m.group(1))
        if m.group(2):
            k = int(m.group(2))
            return {"title": mod[4][k - 1][1], "href": f"academy/{mod[0]}/l{k:02d}.html", "kind": f"AO17 Senior · {mod[2]}", "note": ""}
        return {"title": mod[2], "href": f"academy/{mod[0]}/l01.html", "kind": "AO17 Senior", "note": f"{len(mod[4])} сабақ"}
    m = re.fullmatch(r"math:(\d+)", ref)
    if m:
        rel = f"math/lectures/week-{m.group(1)}.html"
        return {"title": _page_title(rel), "href": rel, "kind": "Математика академиясы", "note": ""}
    rel = ref
    kind = ("Интерактивті модель" if "models.html#" in rel else "CS зертханасы" if rel.startswith("academy/labs/")
            else "3D қолданба" if rel.startswith("academy/3d/app/") else "AO17 курсы" if re.match(r"(cpp|java)/", rel) else "AO17 құралы")
    title = _page_title(rel)
    if rel.startswith("academy/3d/app/"):
        L3 = _lab3d()
        route = rel.split("#")[1]
        title = next(t for r, _, t, _ in L3.IC.FEATURES if r == route)
    return {"title": title, "href": rel, "kind": kind, "note": ""}


def gated(href):
    import sys
    sys.path.insert(0, str(ROOT / "tools"))
    import gate
    return gate.page_rule(href.split("#")[0]) is not None


def stats(a):
    """Академияның сандары: 3D сабақ, тест сұрағы, ≈сағат (3D зертханалар бойынша), Senior модуль."""
    L3 = _lab3d()
    _, by_lab, _ = L3.data()
    ls = [L for lab in a["labs"] for L in by_lab[lab]]
    return {"lessons": len(ls), "quiz": sum(L3.quiz_total(L) for L in ls),
            "hours": round(sum(L.get("estimatedMinutes", 10) for L in ls) / 60),
            "senior": sum(1 for r in a["found"] + a["deep"] if re.fullmatch(r"s\d\d", r))}


# ---------- басты беттің карточкалары ----------
def cards_html(prefix=""):
    """<!-- build:tech-academies --> блогы: жеті академияның карточкасы (басты беттегі .ac-card үлгісімен) және Мансап академиясы."""
    cards = []
    for i, a in enumerate(ACADEMIES):
        st = stats(a)
        cards.append(f'''      <a class="ac-card" href="{prefix}academy/{a["id"]}/index.html" style="--a:{a["a"]};--a2:{a["a2"]};--i:{i}" data-tech="{a["id"]}">
        <span class="ac-world" aria-hidden="true"></span><span class="ac-door dl" aria-hidden="true"></span><span class="ac-door dr" aria-hidden="true"></span>
        <svg class="ac-ico" viewBox="0 0 48 48" aria-hidden="true">{a["icon"]}</svg>
        <span class="ac-name">{E(a["kk"])}</span>
        <span class="ac-en">{E(a["en"])}</span>
        <span class="ac-desc">{E(a["card"])}</span>
        <span class="ac-facts"><b>{st["lessons"]}</b> 3D сабақ <b>{st["quiz"]}</b> тест сұрағы</span>
        <span class="ac-go">Академияға кіру</span>
      </a>''')
    planned = "".join(f"<li>{E(p)}</li>" for p in PLANNED)
    soon = f'      <p class="ac-soon">Келесі кезекте (әзірге ашылмаған): </p><ul class="ac-soon-l">{planned}</ul>' if PLANNED else ""
    return f'''<!-- build:tech-academies -->
    <div class="ac-tech" id="tech-academies">
      <h3 class="ac-tech-h">Технология академиялары</h3>
      <p class="ac-tech-p">Әр академияның өзегі - 3D зертхана: процессордың, желінің, дерекқордың, нейрон желісінің ішін симуляцияда өз қолыңмен зерттейсің. Айналасында AO17 CS сабақтары, математика, модельдер және жоба.</p>
      <div class="ac-grid ac-grid-t">
{chr(10).join(cards)}
      </div>
{soon}
      <p class="ac-soon-f"><a href="{prefix}programs.html#early">{"Ашылғанда хабар алу" if PLANNED else "Келесі академияны ұсыну"}</a> · <a href="{prefix}academy/3d/index.html">Барлық 3D зертханалар</a></p>
    </div>
{skill_cards_html(prefix)}
{pro_cards_html(prefix)}
{intl_cards_html(prefix)}
{session_cards_html(prefix)}
{future_cards_html(prefix)}
{market_cards_html(prefix)}
{d8_cards_html(prefix)}
    <!-- /build:tech-academies -->'''


# ---------- академияның беті ----------
def _link(r, pre, cls="acx-item"):
    x = resolve(r)
    lock = ' <span class="acx-lock">доступпен</span>' if gated(x["href"]) else ""
    meta = " · ".join(t for t in (x["kind"], x["note"]) if t)
    return (f'<li class="{cls}"><a href="{pre}{E(x["href"])}"><b>{E(x["title"])}</b>'
            f'<small>{E(meta)}{lock}</small></a></li>')


def _lab_section(lab_id, pre, no):
    L3 = _lab3d()
    labs, by_lab, _ = L3.data()
    lab = next(x for x in labs if x["id"] == lab_id)
    ls = by_lab[lab_id]
    name, color = L3.LAB_KK.get(lab_id, lab["title"]), L3.LAB_COLOR.get(lab_id, "#0a4c7a")
    items = "".join(f'<li><a href="{pre}academy/3d/{lab_id}/{E(L["id"])}.html" data-lid="{E(L["id"])}" data-q="{L3.quiz_total(L)}"><b>{E(L3.kk(L))}</b>'
                    f'<span>{L3.inline(L.get("summary", ""))}</span><small>≈{L.get("estimatedMinutes", 10)} мин · {len(L["steps"])} қадам · {L3.quiz_total(L)} сұрақ</small></a></li>'
                    for L in ls)
    mins = sum(L.get("estimatedMinutes", 10) for L in ls)
    return (f'<section class="l3-lab acx-lab" id="lab-{lab_id}" style="--lc:{color}" aria-labelledby="h-lab-{lab_id}">'
            f'<h4 id="h-lab-{lab_id}">{E(name)} <small lang="en">{E(lab["title"])}</small></h4>'
            + (f'<p class="l3-tag">{E(lab["inside"])}</p>' if lab.get("inside") else "")
            + f'<p class="l3-labn">{len(ls)} сабақ · ≈{round(mins / 60, 1):g} сағат<span class="l3-labp" aria-live="polite"></span>'
            f' · <a href="{pre}academy/3d/app/index.html#{lab_id}">3D қолданбада ашу</a></p>'
            f'<ol class="l3-lessons">{items}</ol></section>')


def _covers(a, pre):
    L3 = _lab3d()
    imgs = [(lab, L3.cover(lab, pre)) for lab in a["labs"]]
    imgs = [(lab, src) for lab, src in imgs if src]
    if not imgs:
        return ""
    return ('<div class="acx-covers' + (" acx-two" if len(imgs) > 1 else "") + '">'
            + "".join(f'<a href="#lab-{lab}" aria-label="{E(L3.LAB_KK.get(lab, lab))}: зертхананың сабақтары"><img src="{src}" alt="" width="240" height="360"></a>'
                      for lab, src in imgs) + "</div>")


def _method(aid, pre):
    """«Әдіс пен техника»: постер, әдіс, техника (tools/academy/acadmethod.py - барлық академияға ортақ бөлім)."""
    import acadmethod
    return acadmethod.section_html(aid, pre) if aid in acadmethod.BY_ID else ""   # постері әлі жоқ академия (Трейдинг, Акциялар): бөлімсіз


def page_html(a, page):
    rel = f"academy/{a['id']}/index.html"
    pre = "../../"
    L3 = _lab3d()
    st = stats(a)
    first_l = L3.data()[1][a["labs"][0]][0]
    lab_names = " мен ".join(L3.LAB_KK.get(x, x).lower() if k else L3.LAB_KK.get(x, x) for k, x in enumerate(a["labs"]))
    found = "".join(_link(r, pre) for r in a["found"])
    deep = "".join(_link(r, pre) for r in a["deep"])
    labs = "".join(_lab_section(x, pre, k) for k, x in enumerate(a["labs"], 1))
    ptitle, steps, result = a["project"]
    psteps = "".join(f'<li><p>{E(t)}</p><ul class="acx-refs">' + "".join(
        f'<li><a href="{pre}{E(resolve(r)["href"])}">{E(resolve(r)["title"])}</a></li>' for r in refs) + "</ul></li>" for t, refs in steps)
    careers_html = _careers(a, pre)
    import programs as PR
    pro = "\n".join(PR.program_section(x, pre) for x in PR.PROGRAMS if x["home"] == a["id"])   # кәсіби бағдарламалар (AO17 Global IT Academy)
    tracks = "".join(f'<li><a href="{pre}{t}">{E(_page_title(t).replace(" - бағыт", ""))}</a> <small>бағыттың Негізден Senior-ға картасы</small></li>' for t in a["tracks"])
    others = "".join(f'<li><a href="{pre}academy/{o["id"]}/index.html" style="--a:{o["a"]};--a2:{o["a2"]}">{E(o["kk"])}</a></li>' for o in ACADEMIES if o is not a)
    planned = "".join(f"<li>{E(p)}</li>" for p in a["planned"])
    import structure as ST   # бірыңғай құрылым жолағы: курс, модуль, сабақ, практика, тест, нәтиже
    course_names = ", ".join(L3.LAB_KK.get(x, x) for x in a["labs"])
    path = ST.path_html({
        "course": (len(a["labs"]), "3D курс", course_names, f"#lab-{a['labs'][0]}"),
        "module": (4, "модуль", "Негіз, 3D зертхана, Тереңдету, Жоба", "#route"),
        "lesson": (st["lessons"], "сабақ", f"≈{st['hours']} сағат, бірінші сабақтан баста", f"academy/3d/{a['labs'][0]}/{first_l['id']}.html"),
        "practice": (st["lessons"], "3D симуляция", "әр сабақта өз қолыңмен баптайсың", f"academy/3d/app/index.html#{a['labs'][0]}"),
        "test": (st["quiz"], "сұрақ", "әр сабақтың соңында тест", "#lab"),
        "result": (len(steps), "қадамдық жоба", ptitle, "#project"),
    }, pre)
    body = f"""  <div class="layout single">
    <article class="content l3 acx" id="main" data-academy="{a['id']}" style="--a:{a['a']};--a2:{a['a2']};--lc:{a['a2']}">
      <p class="ac-crumb"><a href="{pre}academies.html?g=tech">Академиялар</a> / {E(a['kk'])}</p>
      <header class="acx-hero">
        <div class="acx-hx">
          <svg class="acx-ico" viewBox="0 0 48 48" aria-hidden="true">{a['icon']}</svg>
          <h1>{E(a['kk'])}</h1>
          <p class="acx-en" lang="en">{E(a['en'])}</p>
          <p class="acx-lede">{E(a['lede'])}</p>
          <p class="acx-out"><b>Академияның соңында:</b> {E(a['outcome'])}</p>
          <ul class="acx-stats"><li><b>{st['lessons']}</b><span>3D сабақ</span></li><li><b>{st['quiz']}</b><span>тест сұрағы</span></li><li><b>≈{st['hours']}</b><span>сағат 3D зертханада</span></li>{f"<li><b>{st['senior']}</b><span>Senior модуль</span></li>" if st['senior'] else ""}</ul>
          <p class="acx-cta"><a class="btn gold" href="{pre}academy/3d/{a['labs'][0]}/{E(first_l['id'])}.html">Бірінші сабақтан бастау</a> <a class="btn secondary" href="#route">Маршрутты көру</a></p>
          {_film(a['id'], pre)}
          <p class="acx-prog" data-acx-prog aria-live="polite"></p>
        </div>
        {_covers(a, pre)}
      </header>
{path}{_method(a['id'], pre)}
      <section class="acx-route" id="route" aria-labelledby="h-route">
        <h2 id="h-route">Маршрут</h2>
        <p class="acx-gi">Төрт кезең, ретімен. Әр сабақтың прогресі осы құрылғыда сақталады, 3D қолданбада да, «Менің шаңырағым» бетінде де көрінеді. Мектеп аккаунтымен кірсең, сынып мұғалімі әр сабақта шешілген сұрақ санын көреді.</p>
        <ol class="acx-stages">
          <li class="acx-stage" id="found"><h3>Негіз</h3><p>Бастамас бұрын: бағдарламалау мен математиканың осы академияға керек бөлігі. Білетін тақырыпты өткізіп жібер.</p><ul class="acx-list">{found}</ul></li>
          <li class="acx-stage" id="lab"><h3>3D зертхана</h3><p>Академияның өзегі: {E(lab_names)}. Әр сабақта кино-түсіндіру, дәріс, тест және 3D симуляция.</p>{labs}</li>
          <li class="acx-stage" id="deep"><h3>Тереңдету</h3><p>Зертханадан кейін: AO17 Senior модульдері, модельдер мен құралдар. «Доступпен» белгісі бар сабақ жабық платформада ашылады.</p><ul class="acx-list">{deep}</ul></li>
          <li class="acx-stage" id="project"><h3>Жоба: {E(ptitle)}</h3><p>Академияның қорытындысы - өз қолыңмен жасалған жұмыс. Әр қадамның жанында сүйенетін сабақтар.</p><ol class="acx-steps">{psteps}</ol><p class="acx-res">{E(result)}</p></li>
        </ol>
      </section>
{pro}
      <section class="acx-more" aria-labelledby="h-career"><h2 id="h-career">Қай мамандыққа апарады</h2><ul class="acx-careers">{careers_html}</ul>
        {f'<ul class="acx-tracks">{tracks}</ul>' if tracks else ""}</section>
      <section class="acx-plan" aria-labelledby="h-plan"><h2 id="h-plan">Жоспарда</h2>
        <p>Бұл тақырыптар академияға әлі қосылған жоқ. Дайын болмайынша сілтемесі де болмайды.</p><ul>{planned}</ul>
        <p><a href="{pre}programs.html#early">Ашылғанда хабар алу</a></p></section>
      <nav class="acx-others" aria-labelledby="h-others"><h2 id="h-others">Басқа технология академиялары</h2><ul>{others}</ul>
        <p><a href="{pre}academy/3d/index.html">Барлық 3D зертханалар бір бетте</a> · <a href="{pre}academies.html">Барлық академиялар</a></p></nav>
    </article>
  </div>"""
    desc = f"{a['kk']} ({a['en']}): {st['lessons']} 3D сабақ, {st['quiz']} тест сұрағы, AO17 CS, математика және жоба. {a['outcome']}"[:300]
    return rel, page(rel, a["kk"], desc, body, intro=_intro(a["id"]), scripts=("assets/js/lab3d.js",), styles=("assets/css/lab3d.css", "assets/css/academies.css", "assets/css/amt.css") + (("assets/css/pro.css",) if pro else ()))


def _film(aid, pre):
    """Академияның өз фильмі (film/<id>/, tools/film_kit.py): батырмалардың астындағы a.ac-film сілтемесі."""
    import film_kit as FK
    return FK.link_html(aid, pre) if aid in FK.BY_ID else ""


def _intro(aid):
    """Фильм-пролог: академияға сеанстағы алғашқы кіруде фильм ашылады (academy_build.page, intro=)."""
    import film_kit as FK
    return aid if aid in FK.BY_ID else ""


def _careers(a, pre):
    s = (ROOT / "academy/careers.html").read_text(encoding="utf-8")
    out = []
    for cid in a["careers"]:
        m = re.search(rf'<h2 id="{cid}-h">([^<]+)</h2>', s)
        out.append(f'<li><a href="{pre}academy/careers.html#{cid}">{E(html.unescape(m.group(1)) if m else cid)}</a></li>')
    return "".join(out)


# ---------- дағды академиялары (skillacad.py): Мансап академиясы, Бизнес мектебі ----------
def skill_academies():
    """Дағды академияларының спецификациялары. Модульдер осы модульді импорттайды, сондықтан импорт функцияның ішінде."""
    import ailit
    import business
    import career
    import design
    import finance
    import global_
    import research
    return [career, business, global_, design, research, finance, ailit]


def pro_academies():
    """Кәсіби IT академиялары (AO17 Global IT Academy, tools/academy/programs.py): skillacad қозғалтқышы, 7 кезеңді сабақ."""
    import automation
    import mobile
    import qa
    return [automation, mobile, qa]


def pro_cards_html(prefix=""):
    import programs as PR
    import skillacad as SA
    cards = "\n".join(SA.card_html(S, prefix, i) for i, S in enumerate(pro_academies()))
    t = PR.totals()
    return f'''    <div class="ac-skills ac-pro" id="pro-academies">
      <h3 class="ac-tech-h">Кәсіби IT академиялары</h3>
      <p class="ac-tech-p">AO17 Global IT Academy: нөлден халықаралық IT мансабына апаратын {t["programs"]} кәсіби бағдарлама. Үшеуі жаңа академия болып ашылады, қалғаны жоғарыдағы технология академияларының ішінде. Әр сабақ - 7 кезеңді шағын кәсіби тәжірибе.</p>
      <div class="ac-skill-grid">
{cards}
      </div>
      <p class="ac-soon-f"><a href="{prefix}academy/pro/index.html">10 кәсіби бағдарламаның картасы</a></p>
    </div>'''


def future_academies():
    """Болашақ академиялары: пәндерді бір миссияда біріктіретін World Simulator және болашақ технологиялары (skillacad қозғалтқышы, 7 кезеңді сабақ)."""
    import agi
    import futuresys
    import quantum
    import robotics
    import world
    return [world, agi, robotics, quantum, futuresys]


FUTURE_TOPICS = {"world": "кәсіби әлем симуляторы", "agi": "жасанды интеллектті зерттеу", "robotics": "робототехника",
                 "quantum": "кванттық есептеу", "future": "болашақ жүйелері"}


def future_cards_html(prefix=""):
    """Басты беттің #future-academies блогы: Болашақ академиялары."""
    import skillacad as SA
    fa = future_academies()
    topics = [FUTURE_TOPICS[S.ID] for S in fa]
    lst = topics[0] if len(topics) == 1 else f'{", ".join(topics[:-1])} және {topics[-1]}'
    cards = "\n".join(SA.card_html(S, prefix, i) for i, S in enumerate(fa))
    return f'''    <div class="ac-skills ac-future" id="future-academies">
      <h3 class="ac-tech-h">Болашақ академиялары</h3>
      <p class="ac-tech-p">Ертеңгі мамандықтарға бүгін дайындайтын {kk_num(len(fa))} академия: {lst}. Әр сабақ - 7 кезеңді миссия және браузерде жұмыс істейтін зертхана.</p>
      <div class="ac-skill-grid">
{cards}
      </div>
    </div>'''


def intl_cards_html(prefix=""):
    """Ағылшын тіліндегі жеке академия (Code Exam Academy): басты беттің #intl-academies блогы."""
    import codeexam as CE
    return f'''    <div class="ac-skills ac-intl" id="intl-academies">
      <h3 class="ac-tech-h">Ағылшын тіліндегі академия</h3>
      <p class="ac-tech-p">Халықаралық бағыт: шетелдегі не ағылшын тілінде оқытатын университеттің бағдарламалау емтиханына C++ және Java тілдерінде нөлден дайындайтын жеке академия. Мазмұны мен оқыту әдісі өзінікі, сабақтар ағылшынша.</p>
      <div class="ac-skill-grid">
{CE.card_html(prefix)}
      </div>
    </div>'''


def session_cards_html(prefix=""):
    """Университет студентіне арналған академия (Сессия академиясы): басты беттің #session-academies блогы."""
    import session as SS
    return f'''    <div class="ac-skills ac-intl" id="session-academies">
      <h3 class="ac-tech-h">Университет студентіне</h3>
      <p class="ac-tech-p">Аралық бақылау (1- және 2-рубежка) мен сессияға жоспармен дайындық: бағдарламалау мен математикадан уақытпен өтетін сынақ, 100 балдық баға, әлсіз тақырыптар және қорытынды баға калькуляторы.</p>
      <div class="ac-skill-grid">
{SS.card_html(prefix)}
      </div>
    </div>'''


def market_academies():
    """Нарық академиялары: Трейдинг академиясы және бонус Акциялар академиясы (skillacad қозғалтқышы, басты беттің #market-academies блогы)."""
    import stocks
    import trading
    return [trading, stocks]


def market_cards_html(prefix=""):
    import skillacad as SA
    cards = "\n".join(SA.card_html(S, prefix, i) for i, S in enumerate(market_academies()))
    return f'''    <div class="ac-skills ac-market" id="market-academies">
      <h3 class="ac-tech-h">Нарық: трейдинг және акциялар</h3>
      <p class="ac-tech-p">Трейдингті нөлден үйрену және ойын ақшасымен жасанды нарықта практика, бонус ретінде акция мен ұзақ мерзімді инвестицияның әліппесі. Бұл - білім беру, қаржылық кеңес емес: нақты сауда, брокерге сілтеме және тіркелу жоқ.</p>
      <div class="ac-skill-grid">
{cards}
      </div>
      <p class="ac-soon-f"><a href="{prefix}academy/trading/game.html">Нарық ойынын ашу</a></p>
    </div>'''


def d8_academies():
    """8D академиясы (skillacad қозғалтқышы, басты беттің #d8-academies блогы). 3D зертханадан кейінгі оқыту форматы:
    толқын мен дыбыс (мектеп физикасы) және 8D университетінің екі курсы - бағдарламалық инженерия (SE) мен ақпараттық жүйелер (IS)."""
    import waves
    import uni_se
    import uni_is
    return [waves, uni_se, uni_is]


def d8_cards_html(prefix=""):
    import skillacad as SA
    cards = "\n".join(SA.card_html(S, prefix, i) for i, S in enumerate(d8_academies()))
    return f'''    <div class="ac-skills ac-d8" id="d8-academies">
      <h3 class="ac-tech-h">8D академиясы</h3>
      <p class="ac-tech-p">3D зертханадан кейінгі қадам: әр ұғымды сегіз өлшеммен үйренесің - оқиға, болжам, қолмен басқарылатын симуляция, дыбыс, тірі формула, код, деңгейі өзіңе бейімделетін есептер және аралықты қайталау. Тақырыптары: толқын мен дыбыс, сондай-ақ 8D университетінің екі курсы - бағдарламалық инженерия (SE) және ақпараттық жүйелер (IS): терең дәріс, шешімі жасырын есептер жинағы және өзің айналдыратын 3D модель.</p>
      <div class="ac-skill-grid">
{cards}
      </div>
    </div>'''


# Басты беттегі «Дағды академиялары» абзацы: skill_academies() ретімен әр академияның тақырыбы
SKILL_TOPICS = {"career": "жұмысқа орналасу", "business": "өз ісің", "global": "әлемдік нарық", "design": "дизайн",
                "research": "ғылыми жоба", "finance": "қаржылық сауаттылық", "ailit": "ЖИ сауаттылығы"}


def skill_cards_html(prefix=""):
    import skillacad as SA
    sk = skill_academies()
    missing = [S.ID for S in sk if S.ID not in SKILL_TOPICS]
    assert not missing, f"SKILL_TOPICS-ке тақырып қосыңыз: {missing}"
    topics = [SKILL_TOPICS[S.ID] for S in sk]
    cards = "\n".join(SA.card_html(S, prefix, i) for i, S in enumerate(sk))
    return f'''    <div class="ac-skills" id="{SA.HOME_ANCHOR}">
      <h3 class="ac-tech-h">Дағды академиялары</h3>
      <p class="ac-tech-p">Үйренгеніңді іске асыратын {kk_num(len(sk))} академия: {", ".join(topics[:-1])} және {topics[-1]}. Әр сабақта бір интерактив құрал, соңында дайын құжаттар пакеті.</p>
      <div class="ac-skill-grid">
{cards}
      </div>
    </div>'''


def skill_pages(page):
    import skillacad as SA
    sk = skill_academies() + pro_academies() + future_academies()
    mk = market_academies()
    import trading
    d8 = d8_academies()
    return ([x for S in sk for x in SA.pages(S, page, sk)] + [x for S in mk for x in SA.pages(S, page, mk)] + [trading.game_html(page)]
            + [x for S in d8 for x in SA.pages(S, page, d8)])


def skill_validate():
    import programs as PR
    import reels as RL
    return [e for S in skill_academies() + pro_academies() + future_academies() + market_academies() + d8_academies() for e in S.validate()] + PR.validate() + [e for S in skill_academies() for e in RL.validate(S)]


def pages(page):
    import programs as PR
    return [page_html(a, page) for a in ACADEMIES] + PR.pages(page)


def home_marker(text):
    """Басты беттің академия саны: қолмен жазылған карточкалар + құрастырылатын блок (жеті технология академиясы және Мансап академиясы).
    Блок әлі енгізілмесе де дұрыс: оның карточкалары cards_html()-дің өзінен саналады."""
    rest = re.sub(r"<!-- build:tech-academies -->.*?<!-- /build:tech-academies -->", "", text, flags=re.S)
    return len(re.findall(r'<span class="ac-name">', rest)) + len(re.findall(r'<span class="ac-name">', cards_html()))


def validate():
    errs = []
    L3 = _lab3d()
    labs, by_lab, _ = L3.data()
    ids = {lab["id"] for lab in labs}
    homes = {}
    for a in ACADEMIES:
        for lab in a["labs"]:
            if lab not in ids:
                errs.append(f"академия {a['id']}: 3D зертхана жоқ: {lab}")
            if lab in homes:
                errs.append(f"3D зертхана {lab} екі академияда: {homes[lab]}, {a['id']}")
            homes[lab] = a["id"]
        refs = a["found"] + a["deep"] + [r for _, rs in a["project"][1] for r in rs]
        for r in refs:
            try:
                x = resolve(r)
            except (StopIteration, IndexError):
                errs.append(f"академия {a['id']}: белгісіз сілтеме {r}")
                continue
            if not (ROOT / x["href"].split("#")[0]).exists():
                errs.append(f"академия {a['id']}: файл жоқ {x['href']}")
            if not x["title"]:
                errs.append(f"академия {a['id']}: атауы табылмады {r}")
        for cid in a["careers"]:
            if f'id="{cid}"' not in (ROOT / "academy/careers.html").read_text(encoding="utf-8"):
                errs.append(f"академия {a['id']}: мамандық жоқ {cid}")
        for t in a["tracks"]:
            if not (ROOT / t).exists():
                errs.append(f"академия {a['id']}: бағыт жоқ {t}")
    missing = ids - set(homes) - {"algo", "math"}
    if missing:
        errs.append(f"3D зертханалардың академиясы жоқ: {sorted(missing)}")
    return errs


if __name__ == "__main__":
    print(json.dumps({a["id"]: stats(a) for a in ACADEMIES}, ensure_ascii=False))
    print("\n".join(validate()) or "ok")
