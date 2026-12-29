# © 2026 AO17 командасы. All Rights Reserved.
"""AO17 Global IT Academy: 10 кәсіби IT бағдарламасы (academy/pro/index.html және academy/pro/<бағдарлама>.html).

Бағдарлама - мамандыққа апаратын толық оқу жоспары: модульдер (әрқайсысы 10 сабақ: 5 негізгі, 3 зертхана, 1 күрделі тапсырма,
1 модуль жобасы), технологиялар, ерекше зертханалар, портфолио жобалары. Үш бағдарлама жаңа академия болып ашылады
(AI & Business Automation, Mobile App Engineering, QA & Test Automation), қалған жетеуі бар технология академияларының
кәсіби бағдарламасы ретінде кіреді: бір тақырып бірнеше жерде қайта жазылмайды.

Адалдық ережесі (academies.py сияқты): бағдарламаның сабағы жазылып, сайтқа шықпайынша «ашық» деп саналмайды. Әр модульдің
жанындағы сілтемелер - AO17-де қазір бар, сол тақырыпқа сүйенетін материал (3D сабақ, AO17 CS модулі, математика сабағы,
құрал). Олар бағдарламаның сабағы ретінде есептелмейді. Сабақ саны мен сағат - ұсынылған оқу жоспары (1 сабақ ≈ 3 сағат:
теория, практика, дербес жұмыс), дайын платформаның нәтижесі емес.
"""
import html

import academies as AC

E = lambda s: html.escape(str(s), quote=True)  # noqa: E731
DIR = "academy/pro"
HOURS_PER_LESSON = 3
LESSONS_PER_MODULE = 10
MODULE_SHAPE = [("core", 5, "негізгі білім сабағы"), ("lab", 3, "терең практикалық зертхана"), ("challenge", 1, "күрделі дербес тапсырма"), ("project", 1, "модуль жобасы")]

# Ашылу кезегі: алдымен бірнеше бағдарламаны толық аяқтап, оқушылармен тексеру
PHASES = [
    (1, "Бірінші кезең", "Full-stack, AI Engineering және AI & Business Automation: ең көп сұралатын үш бағыт."),
    (2, "Инфрақұрылым және деректер", "Data Engineering, Cloud Engineering, Cybersecurity."),
    (3, "Қосымша кәсіби мамандықтар", "Mobile Engineering, QA Automation, Data Science & Analytics."),
    (4, "Физикалық технологиялар", "Embedded Systems & IoT."),
]


def P(pid, en, kk, home, phase, concept, roles, tech, modules, labs, how, portfolio, design, note=""):
    return {"id": pid, "en": en, "kk": kk, "home": home, "phase": phase, "concept": concept, "roles": roles, "tech": tech,
            "modules": modules, "labs": labs, "how": how, "portfolio": portfolio, "design": design, "note": note}


PROGRAMS = [
    P("ai-llm", "AI & LLM Engineering", "AI және LLM инженериясы", "ai", 1, "Neural Intelligence Laboratory",
      ["AI Engineer", "Applied AI Engineer", "LLM Engineer", "Junior ML Engineer"],
      ["Python", "NumPy", "PyTorch", "Scikit-learn", "Hugging Face", "FastAPI", "PostgreSQL", "Docker"],
      [("Python for Artificial Intelligence", "AI-ға арналған Python: NumPy, векторлау, деректі жүктеу", ["m06", "m09"]),
       ("Mathematics for AI", "Сызықтық алгебра, градиент және ықтималдық: модельдің математикасы", ["math:7", "math:10", "math:38", "math:81"]),
       ("Machine Learning", "Регрессия, жіктеу, шешім ағашы, кластерлеу және адал бағалау", ["math:90", "ai-1-data", "academy/models.html#v-dtree", "academy/models.html#v-kmeans", "ai-14-leakage"]),
       ("Deep Learning & PyTorch", "Нейрон, кері таралу, оңтайландырғыштар, конволюциялық желі", ["ai-2-neuron", "ai-3-network", "ai-4-training", "ai-10-optimizers", "ai-12-convolution", "academy/models.html#v-nn"]),
       ("NLP & Transformer Architecture", "Токен, эмбеддинг, attention және трансформер", ["ai-6-transformers"]),
       ("Large Language Models", "LLM жауапты қалай құрады, контекст терезесі, промпт және шектеулері", ["ai-7-llm"]),
       ("Embeddings & Vector Databases", "Векторлық іздеу, ұқсастық өлшемі, индекс", ["math:8"]),
       ("RAG Engineering", "Құжатты бөлу, іздеу және дереккөзге сүйенген жауап", []),
       ("AI Agents & Multi-agent Systems", "Агенттің құралдары, жады, жоспары және адамның рұқсаты", []),
       ("Fine-tuning & Model Optimization", "Модельді бейімдеу, артық бейімделу, кванттау, дистилляция", ["ai-5-overfitting", "math:108", "math:110"]),
       ("AI Evaluation, Safety & MLOps", "Метрика, калибрлеу, дрейф, сенімділік және MLOps", ["ai-11-metrics", "ai-13-drift", "ai-15-calibration", "s07", "s08"]),
       ("Production AI Engineering", "API, контейнер, бақылау және құн: модель серверде", ["ai-8-build", "ai-9-pset"])],
      [("Neural Network Builder", "Желінің қабаттарын өзің құрастырып, параметрлерін өзгертіп, оқыту нәтижесін бақылайсың.", "ai-3-network"),
       ("Transformer X-Ray", "Сөздің токенге, токеннің векторға айналуы және attention механизмі.", "ai-6-transformers"),
       ("RAG Studio", "Құжат жүктеп, тек сол құжаттарға сүйеніп жауап беретін жүйе жасайсың.", None),
       ("Agent Factory", "AI агентінің жадын, құралдарын, тапсырмаларын және рұқсаттарын басқарасың.", None),
       ("Model Arena", "Модельдерді дәлдігі, жылдамдығы және құны бойынша салыстырасың.", None),
       ("AI Debugger", "Жалған жауап, қате дерек, сенімсіз нәтиже және қауіпсіздік мәселелерін зерттейсің.", "ai-14-leakage")],
      "Алдымен AI-дың математикалық негізін түсінесің, сосын модельдерді өзің оқытасың, үшінші кезеңде дайын модельдерден қосымша жасайсың. "
      "Соңында модельді серверге орналастырып, сапасы мен тұрақтылығын тексересің.",
      ["Суретті жіктейтін модель", "Мағынасы бойынша іздейтін жүйе", "Құжаттармен жұмыс істейтін AI көмекші", "Адамның бақылауымен әрекет ететін AI агент"],
      "Қара-күлгін фон, индиго жарық, интерактив нейрондар, эксперименттер тарихы және модель графиктері: әдемі анимацияның қасында нақты эксперимент нәтижесі."),
    P("fullstack", "Full-stack Software Engineering", "Full-stack бағдарламалық инженерия", "software", 1, "Professional Developer Workspace",
      ["Frontend Engineer", "Backend Engineer", "Full-stack Developer", "Software Engineer"],
      ["TypeScript", "React", "Next.js", "Node.js", "PostgreSQL", "Redis", "Docker", "GitHub Actions"],
      [("Git, Linux & Engineering Workflow", "Git тармақтары, терминал, pull request және код шолу", []),
       ("JavaScript & TypeScript", "Тіл, асинхронды код, типтер", ["web-4-js", "web-15-waterfall"]),
       ("React & Frontend Architecture", "Компонент, күй, бет құрылымы", ["web-2-html", "web-3-css"]),
       ("Advanced UI & Accessibility", "Күрделі интерфейс және бәріне қолжетімділік (WCAG)", ["academy/design/index.html"]),
       ("Backend Engineering", "Сервер, бағыттау, бизнес-логика", ["web-5-backend", "flask.html"]),
       ("REST API & WebSockets", "API келісімшарты, идемпотенттік, CORS, шектеу, кэш", ["web-10-cache", "web-12-idempotency", "web-13-cors", "web-14-ratelimit"]),
       ("SQL & Database Design", "Кесте жобалау, қалыпқа келтіру, индекс", ["db-13-normalization", "db-4-index", "db-6-transactions"]),
       ("Authentication & Application Security", "Кіру, рөлдер, құпиясөз сақтау, веб қауіпсіздігі", ["web-11-roles", "sec-5-passwords", "s06"]),
       ("Testing & Clean Architecture", "Тест, қабаттар, рефакторинг", ["m08", "s01", "debug.html"]),
       ("System Design & Scalability", "Жүктеме, кэш, шардинг, таралған жүйе", ["s02", "cloud-3-scaling", "db-8-sharding"]),
       ("AI-assisted Software Engineering", "AI жазған кодты тексеру, тест пен шолу арқылы бақылау", []),
       ("Production SaaS Development", "Жариялау, бақылау және толық SaaS өнім", ["web-8-deploy", "web-9-pset", "projects.html"])],
      [("AO17 IDE", "Файлдар жүйесі, терминал, редактор, браузер және автотексеру бір терезеде.", "playground.html"),
       ("API Laboratory", "Сервер мен клиент арасындағы сұраныстарды бақылау.", "web-5-backend"),
       ("Bug Hunter", "Дайын жобадағы жасырын қатені табу.", "debug.html"),
       ("Code Review Studio", "Басқа адам не AI жазған кодты тексеру.", None),
       ("System Design Builder", "Серверлер мен дерекқорларды визуалды жобалау.", None),
       ("Legacy Code Challenge", "Ескі жобаны түсініп, жаңарту.", None)],
      "Тек жаңа жоба бастамайсың: саған бұрыннан жұмыс істеп тұрған виртуалды компанияның жобасы беріледі. Жаңа функция қосасың, "
      "қатені жөндейсің, тест жазасың және өзгерісіңді түсіндіресің: компаниядағы Software Engineer жұмысына ұқсас.",
      ["Интернет-дүкен", "Командалық жұмыс платформасы", "Толық SaaS сервис"],
      "VS Code, GitHub және кәсіби браузерлік әзірлеу ортасы: қою көк, графит, таза интерфейс. Назар код пен жұмыс нәтижесінде."),
    P("automation", "AI & Business Automation", "AI және бизнес процестерін автоматтандыру", "automation", 1, "Visual Automation Builder",
      ["AI Automation Developer", "Automation Engineer", "Integration Engineer", "Business Process Automation Specialist"],
      ["Python", "n8n", "REST API", "Webhooks", "PostgreSQL", "AI API", "CRM интеграциялары"],
      [("Business Process Analysis", "Процесті картаға түсіру, өлшеу, не автоматтандырылатынын шешу, ROI", ["academy/business/index.html"]),
       ("API, Webhooks & Integrations", "Жүйелерді байланыстыру: API, webhook, қайталау қауіпсіздігі", ["web-5-backend", "web-12-idempotency", "web-14-ratelimit"]),
       ("Python Automation", "Файл, кесте, хат және API-мен жұмысты Python-мен автоматтандыру", ["m06", "m07"]),
       ("n8n & Visual Workflow Engineering", "Визуалды жұмыс процесі: триггер, тармақ, қате өңдеу", []),
       ("Document Intelligence & OCR", "Шот пен келісімшарттан дерек алу, тексеру", []),
       ("AI Agents for Business", "Клиентке жауап, жіктеу және адамның растауы бар агент", ["ai-7-llm"]),
       ("Automation Security & Reliability", "Құпия кілттер, қайталау, тоқтап қалу, журнал", ["cloud-13-retries", "sec-11-hmac"]),
       ("Enterprise Automation Project", "Компания бөлімдерін байланыстыратын қорытынды жоба", [])],
      [("Workflow Factory", "Блоктарды байланыстырып, жұмыс процесін құрасың және өтінімдерде іске қосасың.", None),
       ("Virtual Company", "Виртуалды компанияның бухгалтерия, сату, қолдау және логистика бөлімдері.", None),
       ("Document Intelligence", "Жасанды шот пен келісімшарттан ақпарат алу.", None),
       ("CRM Simulator", "Клиенттер, өтінімдер және тапсырыстарды автоматтандыру.", None),
       ("ROI Calculator", "Автоматтандыру қанша уақыт пен қаражат үнемдейтінін есептеу.", None),
       ("Human Approval", "Маңызды әрекет адам растағаннан кейін ғана орындалады.", None)],
      "Саған компанияның нақты мәселесіне ұқсас тапсырма беріледі: мысалы, күніне жүздеген клиент өтінімін қолмен өңдейтін бөлімнің жұмысы. "
      "Мәселені зерттейсің, процесті жобалайсың, API мен AI қосасың, қате жағдайларын тексересің және нәтижені компанияға таныстырасың.",
      ["Клиенттерге қызмет көрсету жүйесі", "Құжатты автоматты өңдеу", "Есеп дайындайтын агент", "Компания бөлімдерін байланыстыратын интеграция"],
      "Шексіз жұмыс тақтасы, функционал блоктар, байланыс сызықтары, орындалу тарихы және бизнес көрсеткіштері.",
      "Фрилансқа, шағын бизнеске қызмет көрсетуге және халықаралық компаниялардың интеграциялық жобаларына пайдалы."),
    P("data-eng", "Data Engineering", "Деректер инженериясы", "data", 2, "Data Infrastructure Center",
      ["Data Engineer", "Analytics Engineer", "Data Platform Engineer"],
      ["Python", "SQL", "PostgreSQL", "DuckDB", "dbt", "Airflow", "Kafka", "Spark"],
      [("Advanced SQL Engineering", "Күрделі JOIN, ішкі сұрау, топтау, терезе функциялары", ["db-3-aggregate", "db-10-left-join", "db-11-subqueries"]),
       ("Python for Data Engineering", "Деректі оқу, түрлендіру, жазу", ["m06"]),
       ("Database Internals", "Индекс, жоспарлаушы, транзакция, бәсекелестік", ["db-4-index", "db-15-selectivity", "db-6-transactions", "db-7-concurrency", "academy/labs/database.html"]),
       ("Data Modeling & Data Warehouse", "Қалыпқа келтіру, кілттер, жұлдыз схемасы", ["db-13-normalization", "db-5-constraints"]),
       ("ETL & ELT Pipelines", "Деректі жинау, тазалау, жүктеу", []),
       ("Airflow & Workflow Orchestration", "Тапсырмалар графы, кесте, қайта іске қосу", []),
       ("Kafka & Real-time Streaming", "Кезек, ағын, кері қысым", ["cloud-11-queues"]),
       ("Apache Spark & Distributed Data", "Таралған өңдеу, бөліктеу", ["db-8-sharding", "s02", "academy/labs/distributed.html"]),
       ("Data Quality, Security & Governance", "Дерек сапасы, дрейф, қол жеткізу ережелері", ["ai-13-drift"]),
       ("Enterprise Data Platform", "Қабылдаудан аналитикалық панельге дейінгі платформа", ["db-9-pset"])],
      [("Data Pipeline Builder", "Дерек қайдан келіп, қалай өңделіп, қайда сақталатынын көрсететін конструктор.", None),
       ("Big Data Simulator", "Миллиондаған виртуалды жазбаны өңдеу архитектурасы.", None),
       ("SQL X-Ray", "Сұрау орындалғанда индекс, кэш, жад және дерекқордың жұмысы.", "academy/labs/database.html"),
       ("Data Failure Lab", "Қайталанған дерек, қате формат, жоғалған жазба, тоқтап қалған конвейер.", None)],
      "Саған виртуалды интернет-дүкеннің, банктің не логистика компаниясының жасанды деректері беріледі. Оларды жинап, тазалап, біріктіріп, "
      "аналитика мен AI жүйелеріне дайындайсың.",
      ["Нақты уақыттағы деректі қабылдап, өңдеп, аналитикалық панельге жеткізетін Data Platform"],
      "Қою изумруд, деректер ағындары, интерактив графиктер, SQL редакторы және конвейер картасы."),
    P("cloud", "Cloud & Platform Engineering", "Бұлт және платформа инженериясы", "cloud", 2, "Virtual Data Center",
      ["Cloud Engineer", "DevOps Engineer", "Platform Engineer", "SRE бағыты"],
      ["Linux", "Bash", "Docker", "Kubernetes", "Terraform", "AWS", "Prometheus", "Grafana", "GitHub Actions"],
      [("Linux System Administration", "Процестер, файлдар, рұқсаттар, жоспарлаушы", ["academy/labs/scheduler.html"]),
       ("Computer Networks & DNS", "Пакет, IP, маршрут, DNS", ["net-1-packets", "net-2-ip", "net-3-routing", "net-10-dns", "academy/labs/network.html"]),
       ("Docker & Containers", "Образ, контейнер, оқшаулау", ["cloud-1-containers"]),
       ("CI/CD Engineering", "Тест пен жариялауды автоматтандыру, шығару стратегиялары", ["cloud-5-cicd", "cloud-6-release"]),
       ("AWS Cloud Infrastructure", "Есептеу, желі, сақтау және олардың құны", []),
       ("Kubernetes Engineering", "Оркестрация, денсаулық тексерісі, автомасштаб", ["cloud-2-orchestration", "cloud-10-probes", "cloud-4-autoscale"]),
       ("Terraform & Infrastructure as Code", "Инфрақұрылымды кодпен сипаттау", []),
       ("Monitoring & Observability", "Метрика, журнал, трасса, ескерту", ["cloud-8-incident"]),
       ("SRE, Disaster Recovery & FinOps", "Қолжетімділік, қайта көтерілу, құн", ["s03", "cloud-7-availability", "cloud-13-retries", "cloud-15-shutdown"]),
       ("Production Cloud Infrastructure", "Өзі тестіленіп, жарияланып, бақыланатын бұлттық қосымша", ["cloud-9-pset", "s02"])],
      [("Virtual Data Center", "Серверлерді орналастырып, байланысын құрасың.", None),
       ("Kubernetes Playground", "Контейнерлерді басқару және масштабтау.", "cloud-2-orchestration"),
       ("Cloud Cost Calculator", "Инфрақұрылым шығынын есептеу.", None),
       ("Incident Simulator", "Ақау кезінде жүйені қалпына келтіру.", "cloud-9-pset"),
       ("CI/CD Factory", "Тесттен серверге жариялауға дейінгі процесс.", "cloud-5-cicd"),
       ("Traffic Simulator", "Виртуалды пайдаланушылар жүктемесін өзгертіп, жүйенің әрекетін зерттеу.", "cloud-3-scaling")],
      "Виртуалды компанияның инфрақұрылымына сен жауап бересің: пайдаланушылар көбейеді, серверде ақау шығады, шығын өседі. "
      "Жүйенің тұрақтылығын сақтап, шығынын азайтуың керек.",
      ["Өзі тестіленетін, жарияланатын, бақыланатын және ақаудан қалпына келетін бұлттық қосымша"],
      "Диспетчерлік орталық: қою көк, серверлер картасы, тірі графиктер, терминалдар мен мониторинг панельдері.",
      "Кәсіби SRE болу үшін бұл бағдарламадан бөлек нақты өндірістік тәжірибе қажет."),
    P("cyber", "Cybersecurity Engineering", "Киберқауіпсіздік инженериясы", "security", 2, "Virtual SOC Laboratory",
      ["SOC Analyst", "Cybersecurity Analyst", "Junior Security Engineer", "Application Security Engineer бағыты"],
      ["Linux", "Wireshark", "Wazuh", "Python", "SIEM құралдары", "OWASP стандарттары"],
      [("Security Foundations", "Құпиялық, тұтастық, қолжетімділік; қауіп моделі", ["sec-9-pset"]),
       ("Network & Operating System Security", "Пакеттер, порттар, NAT, TCP күйлері", ["academy/labs/network.html", "net-8-nat", "net-11-tcp-states"]),
       ("Cryptography", "Шифр, хэш, ашық кілт, кілт алмасу", ["sec-1-caesar", "sec-3-xor", "sec-4-hash", "sec-7-rsa", "sec-10-modes", "sec-12-dh", "math:130"]),
       ("Identity & Access Management", "Аутентификация, рөлдер, құпиясөз, сертификат", ["web-11-roles", "sec-5-passwords", "sec-6-strength", "sec-13-certs"]),
       ("Secure Web Applications", "Инъекция, XSS, CSP, CORS", ["sec-8-injection", "sec-14-csp", "web-13-cors", "s06"]),
       ("Cloud Security", "Бұлттағы рұқсаттар, құпиялар, желі шекарасы", []),
       ("SIEM & Threat Detection", "Журналдарды жинау, ереже, ескерту", []),
       ("Digital Forensics & Incident Response", "Цифрлық дәлел, уақыт шкаласы, есеп", []),
       ("DevSecOps & AI Security", "Конвейердегі қауіпсіздік тексерісі, AI жүйесінің тәуекелдері", ["sec-15-timing", "s08"]),
       ("Enterprise Security Operations", "Виртуалды компанияның қауіпсіздік архитектурасы", [])],
      [("Virtual SOC", "Қауіпсіздік қызметкерінің жұмыс орнының моделі.", None),
       ("Digital Forensics Lab", "Жасанды оқиға, журнал және цифрлық дәлел бойынша инцидентті зерттеу.", None),
       ("Cryptography Studio", "Шифрлау, хэштеу және цифрлық қолтаңбаның математикасы.", "sec-7-rsa"),
       ("Secure Code Review", "Әдейі қатесі бар оқу жобаларын қауіпсіздік тұрғысынан тексеру.", None),
       ("Security Operations Simulator", "Оқиғаларды маңыздылығына қарай жіктеу, тергеу, есеп.", None)],
      "Саған оқшауланған виртуалды компания беріледі: оның деректерін, серверлерін және пайдаланушыларын қорғайсың. "
      "Барлық тәжірибе тек рұқсат етілген оқу ортасында өтеді.",
      ["Виртуалды компанияның қауіпсіздік архитектурасы", "Инциденттерді анықтау жүйесі", "Кәсіби қауіпсіздік есебі"],
      "Қара-графит фон, жасыл жүйелік көрсеткіштер, сары ескертулер, желі картасы, оқиғалар шкаласы: кинодағы хакер емес, нағыз қауіпсіздік орталығы.",
      "Шабуыл техникалары тек өз жүйеңде не рұқсат етілген оқу ортасында үйретіледі."),
    P("mobile", "Mobile App Engineering", "Мобильді қосымша инженериясы", "mobile", 3, "Virtual Smartphone Studio",
      ["Mobile Developer", "Flutter Developer", "Android не iOS мамандануына дайындық"],
      ["Dart", "Flutter", "Firebase", "SQLite", "REST API"],
      [("Dart & Mobile Programming", "Dart тілі, класс, асинхронды код", ["java/index.html"]),
       ("Flutter UI Engineering", "Виджеттер ағашы, орналасу, тақырып", ["academy/design/index.html"]),
       ("State Management", "Күй, оқиға, қайта сызу", []),
       ("Mobile Architecture", "Қабаттар, тәуелділік, модуль", ["s01"]),
       ("APIs & Local Databases", "Сервермен байланыс, SQLite", ["web-5-backend", "db-1-select"]),
       ("Native Device Integration", "Камера, хабарландыру, геолокация, рұқсаттар", []),
       ("Offline-first Applications", "Интернетсіз жұмыс, кэш, синхрондау", ["web-10-cache"]),
       ("Security, Testing & Performance", "Тест, жад, батарея, деректі қорғау", ["m08"]),
       ("App Publishing & Final Project", "Дүкенге дайындау және қорытынды жоба", [])],
      [("Virtual Phone", "Жазған интерфейсің виртуалды телефон экранында бірден көрінеді.", None),
       ("Device Laboratory", "Әр түрлі экран өлшемі, жүйе және экран бағыты.", None),
       ("Offline Simulator", "Интернет өшкенде қосымша қалай жұмыс істейді.", None),
       ("Mobile Performance Lab", "Анимация, жад және батарея шығыны.", None),
       ("App Publishing Studio", "Сипаттама, скриншот, құпиялылық талаптары.", None)],
      "Бірінші сабақтан бастап өз қосымшаңды жасайсың. Әр модульде тіркелу, дерекқор, камера, хабарландыру, интернетсіз жұмыс сияқты жаңа функция қосылады.",
      ["Мобильді білім платформасы", "Қаржы есебін жүргізетін қосымша", "Толық интернет-дүкен"],
      "Минималистік ақ-көк интерфейс: ортасында смартфон, сол жақта редактор, оң жақта компоненттер мен құрылғы параметрлері.",
      "Kotlin мен Swift үшін жеке мамандану бағдарламалары кейін қосылады."),
    P("qa", "QA & Test Automation", "QA және тестілеуді автоматтандыру", "qa", 3, "Quality Engineering Lab",
      ["QA Automation Engineer", "Junior SDET", "Software Test Engineer"],
      ["Playwright", "Pytest", "Postman", "k6", "GitHub Actions", "Docker"],
      [("Software Quality Engineering", "Сапа деген не, қате қайдан шығады, тест пирамидасы", ["m08"]),
       ("Test Design & Test Strategy", "Шекаралық мәндер, эквиваленттік кластар, стратегия", []),
       ("Python & TypeScript for Testing", "Тест жазуға керек бағдарламалау", ["m06", "web-4-js"]),
       ("API Testing", "Қалыпты және қате сұраныстар, рөлдер, келісімшарт", ["web-5-backend", "web-11-roles", "web-12-idempotency"]),
       ("Playwright & Browser Automation", "Браузерді автоматтандыру, тұрақты селекторлар", []),
       ("Performance & Reliability Testing", "Жүктеме, кешігу, тұрақтылық", ["cloud-3-scaling"]),
       ("CI/CD & AI-assisted Testing", "Әр өзгерісте өзі іске қосылатын тесттер", ["cloud-5-cicd"]),
       ("Enterprise Quality Engineering", "Сапа көрсеткіштері, тұрақсыз тесттер, есеп", [])],
      [("Bug Arena", "Әдейі қатесі бар қосымшадан қатені тауып, қайталану жолын және әсерін құжаттайсың.", "debug.html"),
       ("Test Automation Studio", "Автотесттің браузерде орындалуын тікелей бақылау.", None),
       ("API Testing Lab", "Сервердің қалыпты және қате сұранысқа реакциясы.", None),
       ("Regression Laboratory", "Жаңа функция бұрынғысын бұзбағанын тексеру.", None),
       ("Quality Dashboard", "Тест нәтижесі, кодты қамту, тұрақсыз тест, қате статистикасы.", None)],
      "Әр модульде дайын өнімді тестілейсің, сосын оған автотесттер жүйесін құрасың. Соңында әзірлеуші кодты өзгерткен сайын "
      "тесттер өзі іске қосылатын жүйе жасайсың. Қолмен тестілеумен шектелмейміз: тестті бағдарламалайтын инженер дайындаймыз.",
      ["Толық автотест жүйесі бар интернет-дүкен не SaaS қосымшасы"],
      "Қара-графит пен сары: ортасында тестіленетін қосымша, жанында тест нәтижесі, төменде журнал мен қателер тізімі."),
    P("data-sci", "Data Science & Analytics", "Деректер ғылымы және аналитика", "data", 3, "Analytics Studio",
      ["Data Analyst", "BI Analyst", "Junior Data Scientist"],
      ["Python", "Pandas", "NumPy", "SQL", "Scikit-learn", "Power BI", "Plotly"],
      [("Python & SQL for Analytics", "Талдауға керек Python мен SQL", ["m06", "db-3-aggregate", "detective.html"]),
       ("Statistics & Probability", "Ықтималдық, кездейсоқ шама, таңдама", ["math:81", "math:82", "math:86", "academy/models.html#v-prob"]),
       ("Data Cleaning & Exploration", "Деректі тазалау және алғашқы зерттеу", ["ai-1-data"]),
       ("Data Visualization", "Дұрыс график таңдау, адал масштаб", []),
       ("Business Intelligence", "Көрсеткіштер, панель, есеп", []),
       ("A/B Testing & Experiments", "Гипотеза, сенімділік интервалы, эксперимент", ["math:88", "math:89"]),
       ("Predictive Analytics", "Регрессия, жіктеу, сапа метрикасы", ["math:90", "academy/models.html#v-linreg", "ai-11-metrics"]),
       ("Time-series Forecasting", "Уақыттық қатар, маусымдылық, болжам", []),
       ("Product Analytics & Decision Science", "Өнім көрсеткіштері және шешім қабылдау", ["academy/business/index.html"]),
       ("Business Data Science Project", "Толық аналитикалық есеп, панель және болжам моделі", ["s09"])],
      [("Data Explorer", "Деректі визуалды зерттеу.", None),
       ("Statistics Playground", "Ықтималдық пен статистиканы интерактив модельдеу.", "academy/models.html#v-prob"),
       ("A/B Experiment Lab", "Өнімнің екі нұсқасының нәтижесін салыстыру.", None),
       ("Business Dashboard Builder", "Компания көрсеткіштерінің панелі.", None),
       ("Forecasting Studio", "Сатылым, сұраныс және белсенділік болжамы.", None),
       ("Data Storytelling", "Графиктен басшылыққа түсінікті қорытынды.", None)],
      "Саған виртуалды компанияның деректері мен бизнес мәселесі беріледі: мысалы, клиенттер азайып жатыр. Себебін деректен табасың, "
      "ұсынған шешімнің тиімділігін тексересің. Data Engineering дерек инфрақұрылымын жасайды, бұл бағдарлама сол деректен шешім шығарады.",
      ["Компанияның толық аналитикалық есебі", "Интерактив dashboard", "Болжам жасайтын модель"],
      "Минималистік фон, үлкен графиктер, дерек кестесі және аналитикалық панельдер: Power BI мен Jupyter Notebook-тың үйлесімі."),
    P("embedded", "Embedded Systems & IoT", "Ендірілген жүйелер және IoT", "engineering", 4, "Virtual Electronics Workbench",
      ["Embedded Software Engineer", "Firmware Engineer", "IoT Developer"],
      ["C", "C++", "ESP32", "STM32", "FreeRTOS", "MQTT", "TinyML"],
      [("C & C++ for Embedded Systems", "Жад, көрсеткіш, бит амалдары", ["m10", "m11", "cpp/index.html"]),
       ("Electronics & Digital Logic", "Логикалық вентиль, қосындылағыш, схема", ["arch-3-gates", "arch-4-adder", "math:98", "academy/models.html#v-logic"]),
       ("Microcontroller Architecture", "Процессор, регистр, жад, ассемблер", ["arch-5-cpu", "arch-6-asm", "arch-7-memory", "academy/labs/cpu.html"]),
       ("ESP32 & STM32", "Нақты платалар және олардың шеткері құрылғылары", []),
       ("Sensors & Actuators", "АЦТ, дискреттеу, сүзгі, ШИМ", ["iot-1-adc", "iot-2-sampling", "iot-3-filter", "iot-10-pwm"]),
       ("Embedded Communication Protocols", "UART, I2C, SPI, MQTT", ["iot-11-buses", "iot-8-mqtt"]),
       ("FreeRTOS & Real-time Systems", "Нақты уақыт жоспарлауы, watchdog", ["iot-12-rtos", "iot-15-watchdog"]),
       ("IoT Networking & Cloud", "Құрылғыдан бұлтқа: пакет, хаттама, қуат", ["net-1-packets"]),
       ("Edge AI & Device Security", "Шағын құрылғыдағы модель және құрылғы қауіпсіздігі", []),
       ("Industrial IoT Engineering", "Басқару, PID, өндірістік жүйе", ["iot-5-pid", "iot-9-pset"])],
      [("Circuit Builder", "Виртуалды плата, микроконтроллер және компоненттер.", "academy/models.html#v-logic"),
       ("Microcontroller X-Ray", "Процессор, регистр, жад және порттардың ішкі жұмысы.", "academy/models.html#v-cpu"),
       ("Oscilloscope Laboratory", "Сигнал және оның уақыт бойынша өзгеруі.", "iot-2-sampling"),
       ("Digital Twin", "Жылыжай, өндірістік жабдық не ақылды ғимараттың виртуалды моделі.", None),
       ("Edge AI Laboratory", "Шағын құрылғыдағы AI моделінің тиімділігі.", None)],
      "Экрандағы бағдарламамен ғана емес, бағдарламаның физикалық құрылғыны қалай басқаратынымен танысасың: алдымен симуляцияда, кейін нақты құрылғымен.",
      ["Ақылды жылыжай", "Энергия тұтынуын бақылайтын құрылғы", "Өндірістік жабдықтың күйін бақылайтын IoT жүйесі"],
      "Шынайы электроника шеберханасы: 3D платалар, микрочиптер, өлшеу құралдары, сигнал графиктері және код редакторы.",
      "Нақты платамен жұмыс үшін құрылғы керек: симуляция оны толық алмастырмайды."),
]
BY_ID = {p["id"]: p for p in PROGRAMS}

# Foundation: барлық бағдарламаға ортақ 60 сабақтық дайындық. Сілтемелер - AO17-де бар материал.
FOUNDATION = [
    ("Programming Fundamentals", 15, "Бағдарламалау негіздері", ["m06", "m07", "m10", "python/index.html"]),
    ("Algorithms & Data Structures", 10, "Алгоритм және дерек құрылымы", ["m04", "m08", "m09", "academy/labs/bfs.html", "academy/examlab/index.html"]),
    ("Mathematics & Logic", 10, "Математика және логика", ["math:98", "math:96", "math:81", "math:7"]),
    ("Git, Linux & Terminal", 10, "Git, Linux және терминал", []),
    ("Technical English", 10, "Техникалық ағылшын", ["en/index.html", "en/skills.html"]),
    ("AI Literacy & Responsible AI", 5, "AI сауаттылығы және жауапты AI", ["ai-7-llm", "s08"]),
]

LEVELS = [("L1", "Foundation", "Негізгі ұғымдарды түсінеді"), ("L2", "Practitioner", "Нұсқаулықпен тапсырма орындайды"),
          ("L3", "Independent", "Өздігінен шешім табады"), ("L4", "Professional Ready", "Кешенді жобаны әзірлеп, қорғайды")]
SCORE = [("Практикалық жоба", 40), ("Код пен тест сапасы", 25), ("Теория", 15), ("Debugging", 10), ("Түсіндіру", 10)]
PASS = 80
LESSON_FLOW = [("Mission", "Миссия", "шешілуі тиіс нақты мәселе", 5), ("Deep Theory", "Терең теория", "технологияның ішкі жұмысы", 20),
               ("Visual Lab", "Визуал зертхана", "интерактив модель", 15), ("Guided Practice", "Қадамдық практика", "нұсқаулықпен тапсырма", 35),
               ("Independent Challenge", "Дербес тапсырма", "дайын шешімсіз", 60), ("Debugging", "Debugging", "қатені тауып, түзету", 30),
               ("Assessment", "Бағалау", "білімді дәлелдеу", 15)]
MODES = [("Learn", "Теория, мысал, түсіндірме және визуализация."), ("Practice", "Код жазу, эксперимент және тапсырма."),
         ("Professional", "Компаниядағы жұмысқа ұқсас міндет.")]
# GitHub Pages - статикалық хостинг: не браузерде жұмыс істейді, неге сервер керек
STATIC = [("3D зертханалар, симуляциялар", "Нақты серверлік Python ортасы"), ("Браузердегі код редакторы", "Docker контейнерлерін орындау"),
          ("Автотексерілетін тапсырмалар (браузерде)", "Қауіпсіз серверлік код тексеру"), ("Виртуалды сервер мен смартфонның моделі", "Нақты бұлт, Kubernetes, native iOS/Android құрастыру"),
          ("Прогресс осы құрылғыда", "Құрылғылар арасында синхрондау"), ("Интерактив тесттер", "Серверде тексерілетін сертификат"),
          ("Ережеге негізделген кеңес", "Толыққанды AI Mentor")]
COMPANY = [("Full-stack Engineer", "fullstack", "Сайт пен серверді әзірлейді"), ("AI Engineer", "ai-llm", "Интеллектуал көмекші жасайды"),
           ("Data Engineer", "data-eng", "Деректер инфрақұрылымын құрады"), ("Data Analyst", "data-sci", "Компания көрсеткіштерін зерттейді"),
           ("Cloud Engineer", "cloud", "Жобаны серверге орналастырады"), ("Security Engineer", "cyber", "Қауіпсіздікті қамтамасыз етеді"),
           ("Mobile Engineer", "mobile", "Мобильді қосымша жасайды"), ("Automation Engineer", "automation", "Қайталанатын жұмысты автоматтандырады"),
           ("QA Engineer", "qa", "Өнімнің сапасын тексереді"), ("Embedded Engineer", "embedded", "Қойма датчиктерін жүйеге қосады")]


# ---------------------------------------------------------------- есеп
def lessons(p):
    return len(p["modules"]) * LESSONS_PER_MODULE


def hours(p):
    return lessons(p) * HOURS_PER_LESSON


def _pro(home):
    """Бағдарламаның өз академиясы ашылған болса - оның спецификациясы (skillacad), әйтпесе None."""
    return next((S for S in AC.pro_academies() if S.ID == home), None)


def open_lessons(p, k=None):
    """Бағдарламаның сайтқа шыққан сабақтары (k - модуль нөмірі, 1-ден)."""
    S = _pro(p["home"])
    if not S:
        return []
    return [L for L in S.CC.LESSONS if k is None or L.get("module", 1) == k]


def home_of(p):
    """(href, атауы, түрі): бағдарлама қай академияда тұрады."""
    if p["home"] in AC.BY_ID:
        a = AC.BY_ID[p["home"]]
        return f"academy/{a['id']}/index.html", a["kk"], "технология академиясының кәсіби бағдарламасы"
    S = _pro(p["home"])
    if S:
        return f"academy/{S.ID}/index.html", S.KK, "жаңа академия"
    return None, None, "жаңа академия, келесі кезекте ашылады"


def totals():
    return {"programs": len(PROGRAMS), "modules": sum(len(p["modules"]) for p in PROGRAMS), "lessons": sum(lessons(p) for p in PROGRAMS),
            "hours": sum(hours(p) for p in PROGRAMS), "open": sum(len(open_lessons(p)) for p in PROGRAMS),
            "labs": sum(len(p["modules"]) * 3 for p in PROGRAMS), "projects": sum(len(p["modules"]) for p in PROGRAMS)}


# ---------------------------------------------------------------- HTML бөліктері
def _refs(refs, pre):
    out = []
    for r in refs:
        x = AC.resolve(r)
        out.append(f'<li><a href="{pre}{E(x["href"])}">{E(x["title"])}</a> <small>{E(x["kind"])}</small></li>')
    return "".join(out)


def modules_html(p, pre, here=""):
    """Бағдарлама картасы: модульдер, ашық сабақтар, AO17-дегі сүйенетін материал. here - академия бетінің өз жолы (ашық сабақ сілтемесі үшін)."""
    S = _pro(p["home"])
    rows = []
    for k, (en, kk, refs) in enumerate(p["modules"], 1):
        ol = open_lessons(p, k)
        base = "" if here == f"academy/{p['home']}/" else f"{pre}academy/{p['home']}/"
        if ol:
            st = f'<p class="pro-st is-open">Ашық: {len(ol)} / {LESSONS_PER_MODULE} сабақ</p><ol class="pro-ls">' + "".join(
                f'<li><a href="{base}{L["id"]}.html">{E(L["kk"])}</a></li>' for L in ol) + "</ol>"
        else:
            st = f'<p class="pro-st">Жоспарда: {LESSONS_PER_MODULE} сабақ</p>'
        rel = f'<details class="pro-rel"><summary>AO17-де сүйенетін материал ({len(refs)})</summary><ul class="acx-refs">{_refs(refs, pre)}</ul></details>' if refs else '<p class="pro-rel0">AO17-де бұл тақырыпқа әлі материал жоқ.</p>'
        rows.append(f'<li class="pro-mod{" is-open" if ol else ""}"><span class="pro-mn" aria-hidden="true">{k:02d}</span><div><h3 lang="en">{E(en)}</h3><p>{E(kk)}</p>{st}{rel}</div></li>')
    return f'<ol class="pro-mods">{"".join(rows)}</ol>'


def program_card(p, pre):
    href, name, kind = home_of(p)
    n_open = len(open_lessons(p))
    where = f'<a href="{pre}{href}">{E(name)}</a>' if href else "өз академиясы"
    return (f'<li class="pro-card" style="--ph:var(--ph{p["phase"]})"><a class="pro-cl" href="{pre}{DIR}/{p["id"]}.html"><b lang="en">{E(p["en"])}</b>'
            f'<span>{E(p["kk"])}</span></a><p class="pro-cm">{len(p["modules"])} модуль · {lessons(p)} сабақ · {hours(p)} сағат</p>'
            f'<p class="pro-ch">{where} <small>{E(kind)}</small></p>'
            f'<p class="pro-co">{"Ашық: " + str(n_open) + " сабақ" if n_open else "Сабақтары жазылуда"} · {p["phase"]}-кезең</p></li>')


def program_section(p, pre, here=""):
    """Бар академияның бетіне не жаңа академияның бетіне қойылатын бөлім: бағдарламаның қысқаша картасы."""
    n_open = len(open_lessons(p))
    roles = "".join(f'<li lang="en">{E(r)}</li>' for r in p["roles"])
    return f"""      <section class="acx-more pro-sec" id="pro-{p['id']}" aria-labelledby="h-pro-{p['id']}">
        <h2 id="h-pro-{p['id']}">Кәсіби бағдарлама: <span lang="en">{E(p['en'])}</span></h2>
        <p class="acx-gi">{len(p['modules'])} модуль · {lessons(p)} сабақ · {hours(p)} сағат (1 сабақ ≈ {HOURS_PER_LESSON} сағат: теория, практика, дербес жұмыс). {'Қазір ашық: ' + str(n_open) + ' сабақ.' if n_open else 'Бағдарламаның сабақтары әлі жазылуда: төменде әр модульге AO17-де бар, сүйенуге болатын материал.'}</p>
        <ul class="pro-roles">{roles}</ul>
{modules_html(p, pre, here)}
        <p><a class="btn secondary" href="{pre}{DIR}/{p['id']}.html">Бағдарламаның толық беті</a> <a href="{pre}{DIR}/index.html">Барлық 10 бағдарлама</a></p>
      </section>"""


def _shell(pre, crumb, inner, cls="pro"):
    return f"""  <div class="layout single">
    <article class="content acx {cls}" id="main">
      <p class="ac-crumb"><a href="{pre}index.html#academies">Академиялар</a> / {crumb}</p>
{inner}
    </article>
  </div>"""


def program_page(p, page):
    rel = f"{DIR}/{p['id']}.html"
    pre = "../../"
    href, name, kind = home_of(p)
    labs = "".join(
        f'<li><b lang="en">{E(n)}</b><p>{E(d)}</p>' + (f'<p class="pro-near">AO17-де қазір ұқсасы: <a href="{pre}{E(AC.resolve(r)["href"])}">{E(AC.resolve(r)["title"])}</a></p>' if r else '<p class="pro-near">Жоспарда</p>')
        + "</li>" for n, d, r in p["labs"])
    roles = "".join(f'<li lang="en">{E(r)}</li>' for r in p["roles"])
    tech = "".join(f"<li>{E(t)}</li>" for t in p["tech"])
    port = "".join(f"<li>{E(x)}</li>" for x in p["portfolio"])
    shape = " · ".join(f"{n} {t}" for _, n, t in MODULE_SHAPE)
    n_open = len(open_lessons(p))
    home = f'<a href="{pre}{href}">{E(name)}</a> <small>({E(kind)})</small>' if href else E(kind)
    note = f'<p class="pro-note">{E(p["note"])}</p>' if p["note"] else ""
    inner = f"""      <header class="pro-hero">
        <p class="pro-k">Кәсіби бағдарлама · {p['phase']}-кезең · <span lang="en">{E(p['concept'])}</span></p>
        <h1 lang="en">{E(p['en'])}</h1>
        <p class="pro-kk">{E(p['kk'])}</p>
        <ul class="acx-stats"><li><b>{len(p['modules'])}</b><span>модуль</span></li><li><b>{lessons(p)}</b><span>сабақ</span></li><li><b>{hours(p)}</b><span>сағат</span></li><li><b>{n_open}</b><span>ашық сабақ</span></li></ul>
        <p class="pro-home">Қай жерде оқылады: {home}</p>
        {note}
      </header>
      <section class="acx-more" aria-labelledby="h-roles"><h2 id="h-roles">Мамандықтар және технологиялар</h2>
        <ul class="pro-roles">{roles}</ul><ul class="pro-tech">{tech}</ul></section>
      <section class="acx-route" aria-labelledby="h-map"><h2 id="h-map">Бағдарлама картасы</h2>
        <p class="acx-gi">Әр модуль - {LESSONS_PER_MODULE} сабақ: {shape}. Сабақ жазылып, сайтқа шықпайынша «Жоспарда» тұрады. Ашылған жиегі бар сілтемелер - AO17-де қазір бар, сол тақырыпқа сүйенетін материал: олар бағдарламаның сабағы ретінде саналмайды.</p>
{modules_html(p, pre)}
      </section>
      <section class="acx-more" aria-labelledby="h-labs"><h2 id="h-labs">Ерекше зертханалар</h2><ul class="pro-labs">{labs}</ul></section>
      <section class="acx-more" aria-labelledby="h-how"><h2 id="h-how">Қалай оқытылады</h2><p>{E(p['how'])}</p>
        <h3>Портфолио жобалары</h3><ul>{port}</ul>
        <h3>Дизайн концепциясы</h3><p>{E(p['design'])}</p></section>
      <p class="pro-back"><a href="index.html">Барлық 10 кәсіби бағдарлама</a></p>"""
    desc = f"AO17 кәсіби бағдарламасы {p['en']} ({p['kk']}): {len(p['modules'])} модуль, {lessons(p)} сабақ, {hours(p)} сағат. Мамандықтар: {', '.join(p['roles'])}."[:300]
    return rel, page(rel, f"{p['en']}: кәсіби бағдарлама", desc, _shell(pre, f'<a href="index.html">Кәсіби бағдарламалар</a> / <span lang="en">{E(p["en"])}</span>', inner),
                     styles=("assets/css/academies.css", "assets/css/pro.css"))


def hub_page(page):
    rel = f"{DIR}/index.html"
    pre = "../../"
    t = totals()
    phases = "".join(f'<li class="pro-ph" style="--ph:var(--ph{n})"><b>{n}</b><div><h3>{E(name)}</h3><p>{E(d)}</p><p class="pro-phl">'
                     + ", ".join(f'<a href="{p["id"]}.html" lang="en">{E(p["en"])}</a>' for p in PROGRAMS if p["phase"] == n)
                     + f' <small>({sum(lessons(p) for p in PROGRAMS if p["phase"] == n)} сабақ)</small></p></div></li>' for n, name, d in PHASES)
    cards = "".join(program_card(p, pre) for p in PROGRAMS)
    found = "".join(f'<li><h3 lang="en">{E(en)}</h3><p>{E(kk)} · {n} сабақ</p>'
                    + (f'<ul class="acx-refs">{_refs(refs, pre)}</ul>' if refs else '<p class="pro-rel0">AO17-де әлі материал жоқ: жоспарда.</p>') + "</li>"
                    for en, n, kk, refs in FOUNDATION)
    flow = "".join(f'<li><b lang="en">{E(en)}</b><span>{E(kk)}: {E(d)}</span><small>{m} мин</small></li>' for en, kk, d, m in LESSON_FLOW)
    shape = "".join(f"<li><b>{n}</b> {E(x)}</li>" for _, n, x in MODULE_SHAPE)
    modes = "".join(f'<li><b lang="en">{E(n)}</b> {E(d)}</li>' for n, d in MODES)
    score = "".join(f'<li style="--w:{w}%"><span>{E(n)}</span><b>{w}%</b></li>' for n, w in SCORE)
    levels = "".join(f'<li><b>{E(c)}</b> <span lang="en">{E(n)}</span>: {E(d)}</li>' for c, n, d in LEVELS)
    static = "".join(f"<tr><td>{E(a)}</td><td>{E(b)}</td></tr>" for a, b in STATIC)
    company = "".join(f'<tr><td lang="en"><a href="{pid}.html">{E(r)}</a></td><td>{E(d)}</td></tr>' for r, pid, d in COMPANY)
    inner = f"""      <header class="pro-hero pro-hub">
        <p class="pro-k" lang="en">AO17 Global IT Academy</p>
        <h1>Нөлден халықаралық IT мансабына: 10 кәсіби бағдарлама</h1>
        <p class="pro-kk">Foundation → мамандық → виртуалды тағылымдама → портфолио → жұмысқа өтініш. AO17-дегі бүкіл материал сақталады, үстіне мамандыққа апаратын терең бағдарламалар қосылады.</p>
        <ul class="acx-stats"><li><b>{t['programs']}</b><span>бағдарлама</span></li><li><b>{t['lessons']}</b><span>сабақ (жоспар)</span></li><li><b>{t['hours']}</b><span>сағат (жоспар)</span></li><li><b>{t['open']}</b><span>ашық сабақ</span></li></ul>
        <p class="pro-note">Бұл сандар - ұсынылған даму жоспары, дайын платформаның нәтижесі емес. «Ашық сабақ» - бағдарламаның жазылып, сайтқа шыққан сабағы. Әр модульдің жанында AO17-де қазір бар, сүйенуге болатын материалдың сілтемесі тұр, бірақ ол бағдарламаның сабағы ретінде саналмайды.</p>
      </header>
      <section class="acx-more" aria-labelledby="h-path"><h2 id="h-path">Жол</h2>
        <ol class="pro-path"><li><b>Foundation</b><span>Бағдарламалау, математика, ағылшын: 60 сабақ</span></li><li><b>Career Specialization</b><span>10 мамандықтың бірі</span></li>
          <li><b>AO17 Virtual Internship</b><span>Виртуалды компаниядағы командалық жұмыс (жоспарда)</span></li><li><b>Professional Portfolio</b><span>Жобалар, GitHub, CV</span></li>
          <li><b>Global Career</b><span>Internship, Junior, Freelance, Remote</span></li></ol></section>
      <section class="acx-route" id="programs" aria-labelledby="h-progs"><h2 id="h-progs">10 бағдарлама</h2>
        <p class="acx-gi">Үшеуі жаңа академия болып ашылады: AI & Business Automation, Mobile App Engineering, QA & Test Automation. Қалған жетеуі - бар технология академияларының кәсіби бағдарламасы: бір тақырып екі жерде қайта жазылмайды.</p>
        <ul class="pro-cards">{cards}</ul></section>
      <section class="acx-more" id="foundation" aria-labelledby="h-found"><h2 id="h-found">Foundation: ортақ дайындық, 60 сабақ</h2>
        <p class="acx-gi">Барлық бағдарламаның алдында. Сілтемелер - AO17-де қазір бар сабақтар. Білімі бар оқушыға диагностикалық емтихан арқылы бұл кезеңді өткізіп жіберу мүмкіндігі жоспарда.</p>
        <ul class="pro-found">{found}</ul></section>
      <section class="acx-more" aria-labelledby="h-lesson"><h2 id="h-lesson">Сабақ қалай құрылады</h2>
        <p class="acx-gi">Әр сабақ - шағын кәсіби тәжірибе, шамамен 180 минут. Қарапайым лекция мен 10 тестпен шектелмейді: дайын шешімді көшіріп келесі сабаққа өту мүмкін болмауы керек, шешіміңді түсіндіре алуың қажет.</p>
        <ol class="pro-flow">{flow}</ol>
        <h3>10 сабақтық модульдің құрылымы</h3><ul class="pro-shape">{shape}</ul>
        <h3>Үш режим</h3><ul class="pro-modes">{modes}</ul></section>
      <section class="acx-more" aria-labelledby="h-score"><h2 id="h-score">Бағалау: AO17 Professional Mastery Score</h2>
        <p class="acx-gi">Қанша сабақ оқығаныңа емес, нені меңгергеніңе қарай. Өту шегі - {PASS} ұпай, бірақ міндетті практикалық тапсырмалар орындалмаса, тек теория мен тест арқылы сертификат алу мүмкін емес.</p>
        <ul class="pro-score">{score}</ul>
        <ul class="pro-levels">{levels}</ul>
        <p class="pro-note">Senior деңгейі сабақ санына қарап берілмейді: ол үшін нақты өндірістік тәжірибе, жауапкершілік және командамен жұмыс қажет. AO17 сертификаты - AO17-нің өз сертификаты: ресми аккредитация алынбайынша ол аккредиттелген диплом ретінде көрсетілмейді.</p></section>
      <section class="acx-more" aria-labelledby="h-co"><h2 id="h-co">AO17 Virtual Company (жоспарда)</h2>
        <p class="acx-gi">Барлық бағдарлама бір виртуалды компанияда тоғысады: AO17 Technologies интернет-дүкен мен AI клиенттерді қолдау жүйесін әзірлейді. Тапсырмалар тақтасы, код шолу, техникалық құжаттар мен спринттер болады. Портфолиода оны Virtual Internship не Simulated Industry Project деп көрсетуге болады, нақты компаниядағы жұмыс тәжірибесі ретінде емес.</p>
        <div class="pro-tw" tabindex="0" role="region" aria-label="Виртуалды компаниядағы рөлдер"><table class="pro-t"><thead><tr><th>Маман</th><th>Компаниядағы міндеті</th></tr></thead><tbody>{company}</tbody></table></div></section>
      <section class="acx-more" aria-labelledby="h-phase"><h2 id="h-phase">Ашылу кезегі</h2>
        <p class="acx-gi">Бәрін бір уақытта ашпаймыз: алдымен бірнеше бағдарламаны толық аяқтап, оқушылармен тексереміз.</p><ol class="pro-phases">{phases}</ol></section>
      <section class="acx-more" aria-labelledby="h-static"><h2 id="h-static">Не браузерде жұмыс істейді, неге сервер керек</h2>
        <p class="acx-gi">AO17 қазір GitHub Pages-та тұр: бұл статикалық хостинг, серверлік бағдарлама орындамайды. Симуляция нақты өндірістік ортаны толық алмастырмайды, айырмашылығы әр сабақта ашық жазылады.</p>
        <div class="pro-tw" tabindex="0" role="region" aria-label="Браузер мен сервердің шекарасы"><table class="pro-t"><thead><tr><th>Қазір браузерде</th><th>Бөлек сервер қажет</th></tr></thead><tbody>{static}</tbody></table></div></section>"""
    desc = f"AO17 Global IT Academy: {t['programs']} кәсіби IT бағдарламасы, {t['lessons']} сабақтық оқу жоспары, Foundation маршруты, сабақтың 7 кезеңі, Professional Mastery Score."[:300]
    return rel, page(rel, "AO17 Global IT Academy: 10 кәсіби бағдарлама", desc, _shell(pre, "Кәсіби бағдарламалар", inner), styles=("assets/css/academies.css", "assets/css/pro.css"))


def pages(page):
    return [hub_page(page)] + [program_page(p, page) for p in PROGRAMS]


def validate():
    errs = []
    if len(PROGRAMS) != 10 or len(BY_ID) != 10:
        errs.append("programs: 10 бірегей бағдарлама болуы керек")
    if sum(n for _, n, _ in MODULE_SHAPE) != LESSONS_PER_MODULE or sum(w for _, w in SCORE) != 100:
        errs.append("programs: модуль құрылымы 10 сабақ, бағалау салмағы 100% болуы керек")
    if sum(n for _, n, _, _ in FOUNDATION) != 60:
        errs.append("programs: Foundation 60 сабақ болуы керек")
    if sum(m for *_, m in LESSON_FLOW) != 180:
        errs.append("programs: сабақтың кезеңдері 180 минут болуы керек")
    for p in PROGRAMS:
        if p["home"] not in AC.BY_ID and p["home"] not in ("automation", "mobile", "qa"):
            errs.append(f"programs {p['id']}: белгісіз академия {p['home']}")
        if p["phase"] not in {n for n, *_ in PHASES}:
            errs.append(f"programs {p['id']}: белгісіз кезең")
        refs = [r for _, _, rs in p["modules"] for r in rs] + [r for *_, r in p["labs"] if r]
        for r in refs:
            try:
                x = AC.resolve(r)
            except (StopIteration, IndexError, KeyError):
                errs.append(f"programs {p['id']}: белгісіз сілтеме {r}")
                continue
            if not (AC.ROOT / x["href"].split("#")[0]).exists() or not x["title"]:
                errs.append(f"programs {p['id']}: файл не атау жоқ {r}")
    for _, _, _, refs in FOUNDATION:
        for r in refs:
            try:
                AC.resolve(r)
            except (StopIteration, IndexError, KeyError):
                errs.append(f"programs Foundation: белгісіз сілтеме {r}")
    if {pid for _, pid, _ in COMPANY} != set(BY_ID):
        errs.append("programs: виртуалды компанияда әр бағдарламаның бір рөлі болуы керек")
    if totals()["lessons"] != 990:
        errs.append(f"programs: жоспардағы сабақ саны {totals()['lessons']}, 990 болуы керек")
    return errs
