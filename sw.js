/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. Harvard CS50 материалдары мен үшінші тарап компоненттері өз лицензияларымен қалады. */
// AO17 — офлайн режим.
// Беттер желіден алынады; желі жоқ не тым баяу кезде кэштегі соңғы нұсқа, ал ол да болмаса - offline.html көрсетіледі.
const CACHE = "cs50kz-v160", OFFLINE = "offline.html", OLD_PACK = "__old-pack";
const CORE = [
  "./", "index.html", "lectures.html", "platform.html", "world.html", "programming.html", "about.html", "glossary.html", "certificate.html", "playground.html", "practice.html", "flashcards.html", "viz.html", "teacher.html", "debug.html", "detective.html", "flask.html", "projects.html", "assets/js/projects.js", "projects/model.js", "projects/checks/p1.js", "projects/checks/p2.js", "projects/checks/p3.js", "projects/checks/p4.js", "exam.html", "assets/js/exam.js", "profile.html", "yurt.html", "assets/js/yurt.js", "assets/css/yurt.css", "assets/js/profile.js", "assets/js/ao-shape.js", "assets/js/cabinet.js", "games.html", "copyright.html", "assets/js/games-core.js", "assets/js/games-a.js", "assets/js/games-b.js", "assets/css/games-ui.css", "assets/css/games-ui2.css", "assets/fonts/inter-cyrillic-4ee8fc.woff2", "assets/fonts/inter-cyrillic-ext-ec84a3.woff2", "assets/fonts/inter-latin-567244.woff2", "assets/fonts/inter-latin-ext-395290.woff2", "assets/fonts/jetbrains-mono-cyrillic-b1b041.woff2", "assets/fonts/jetbrains-mono-cyrillic-ext-27e1b5.woff2", "assets/fonts/jetbrains-mono-latin-480c06.woff2", "assets/fonts/jetbrains-mono-latin-ext-ba1653.woff2", "assets/fonts/unbounded-cyrillic-c86556.woff2", "assets/fonts/unbounded-cyrillic-ext-67e1db.woff2", "assets/fonts/unbounded-latin-06f2e4.woff2", "assets/fonts/logo-ao17.woff2", "assets/fonts/pt-serif-700-cyrillic.woff2", "assets/fonts/pt-serif-700-latin.woff2", "assets/fonts/fonts.css", "assets/js/cloud.js", "assets/js/feedback.js", "assets/js/flask.js", "assets/data/mystery.js", "assets/data/mystery2.js", "assets/data/quotes.js", "assets/data/portraits.js", "alash.html", "partners.html", "metrics.html", "assets/js/metrics.js", "courses.html", "python/index.html", "sql/index.html", "ai/index.html", "web/index.html", "sql/data/lectures.js", "ai/data/lectures.js", "web/data/lectures.js", "sql/lectures/week-0.html", "ai/lectures/week-0.html", "web/lectures/week-0.html", "python/lectures/week-0.html", "python/lectures/week-1.html", "python/lectures/week-2.html", "python/lectures/week-3.html", "python/lectures/week-4.html", "python/lectures/week-5.html", "python/lectures/week-6.html", "python/lectures/week-7.html", "python/lectures/week-8.html", "python/lectures/week-9.html", "python/checks/week-0.js", "python/checks/week-1.js", "python/checks/week-2.js", "python/checks/week-3.js", "python/checks/week-4.js", "python/checks/week-5.js", "python/checks/week-6.js", "python/checks/week-7.js", "python/checks/week-8.js", "python/checks/week-9.js", "python/data/lectures.js", "map.html", "cheatsheet.html", "assets/data/bugs.js", "assets/data/trace.js", "assets/data/checks.js", "assets/data/sqlchecks.js", "assets/img/seal.svg", "assets/img/bota.svg", "assets/img/bota-happy.svg", "assets/img/bota-think.svg", "assets/img/bota-wow.svg", "assets/vendor/qrcode/qrcode.js",
  "assets/css/style.css", "assets/js/main.js", "academies.html", "formats.html", "assets/css/ao-wings-home.css", "assets/css/ao-wings.css", "assets/css/comic.css", "assets/css/ao-wings-me.css", "assets/css/ao-wings-auyl.css", "assets/js/home-hub.js", "assets/js/ao17-motion.js", "assets/js/ao-acad.js", "assets/js/academies.js", "assets/js/ao-catalog.js", "assets/js/ao-wings-me.js", "assets/img/wings/bg-class.svg", "assets/js/labs.js", "assets/js/ao-bota-coach.js", "assets/js/ao-next.js", "auyl.html", "assets/js/ao-auyl.js", "kodpen.html", "assets/js/ao-kodpen.js", "assets/data/kodpen-terms.js",
  "assets/data/lectures.js", "assets/data/search-index.js", "assets/data/db.js", "assets/data/quiz.js", "assets/data/glossary.js",
  "assets/vendor/sqljs/sql-wasm.js", "assets/vendor/sqljs/sql-wasm.wasm",
  "assets/img/icon.svg", "manifest.webmanifest",
  "lectures/week-0.html", "lectures/week-1.html", "lectures/week-2.html", "lectures/week-3.html",
  "lectures/week-4.html", "lectures/week-5.html", "lectures/week-6.html", "lectures/week-7.html",
  "lectures/ai.html", "lectures/week-8.html", "lectures/week-9.html", "lectures/week-10.html",
];
// Дербес курстар (cpp, java): тізімді tools/build.py тек бар файлдармен толтырады (жоқ файл addAll-ды құлатпасын)
CORE.push(.../*own-courses:begin*/["cpp/index.html", "cpp/data/lectures.js", "cpp/lectures/week-0.html", "cpp/lectures/week-1.html", "cpp/lectures/week-2.html", "cpp/lectures/week-3.html", "cpp/lectures/week-4.html", "cpp/lectures/week-5.html", "cpp/lectures/week-6.html", "cpp/lectures/week-7.html", "java/index.html", "java/data/lectures.js", "java/lectures/week-0.html", "java/lectures/week-1.html", "java/lectures/week-2.html", "java/lectures/week-3.html", "java/lectures/week-4.html", "java/lectures/week-5.html", "java/lectures/week-6.html", "java/lectures/week-7.html", "en/index.html", "en/data/lectures.js", "en/lectures/week-0.html", "en/lectures/week-1.html", "en/lectures/week-10.html", "en/lectures/week-11.html", "en/lectures/week-12.html", "en/lectures/week-13.html", "en/lectures/week-14.html", "en/lectures/week-15.html", "en/lectures/week-16.html", "en/lectures/week-17.html", "en/lectures/week-18.html", "en/lectures/week-19.html", "en/lectures/week-2.html", "en/lectures/week-20.html", "en/lectures/week-21.html", "en/lectures/week-22.html", "en/lectures/week-23.html", "en/lectures/week-24.html", "en/lectures/week-25.html", "en/lectures/week-26.html", "en/lectures/week-27.html", "en/lectures/week-28.html", "en/lectures/week-29.html", "en/lectures/week-3.html", "en/lectures/week-30.html", "en/lectures/week-31.html", "en/lectures/week-32.html", "en/lectures/week-33.html", "en/lectures/week-34.html", "en/lectures/week-35.html", "en/lectures/week-36.html", "en/lectures/week-37.html", "en/lectures/week-38.html", "en/lectures/week-39.html", "en/lectures/week-4.html", "en/lectures/week-40.html", "en/lectures/week-41.html", "en/lectures/week-42.html", "en/lectures/week-43.html", "en/lectures/week-44.html", "en/lectures/week-45.html", "en/lectures/week-46.html", "en/lectures/week-47.html", "en/lectures/week-5.html", "en/lectures/week-6.html", "en/lectures/week-7.html", "en/lectures/week-8.html", "en/lectures/week-9.html", "en/grammar.html", "en/phrasebank.html", "en/placement.html", "en/skills.html", "en/vocab.html", "math/index.html", "math/data/lectures.js", "math/lectures/week-0.html", "math/lectures/week-1.html", "math/lectures/week-10.html", "math/lectures/week-100.html", "math/lectures/week-101.html", "math/lectures/week-102.html", "math/lectures/week-103.html", "math/lectures/week-104.html", "math/lectures/week-105.html", "math/lectures/week-106.html", "math/lectures/week-107.html", "math/lectures/week-108.html", "math/lectures/week-109.html", "math/lectures/week-11.html", "math/lectures/week-110.html", "math/lectures/week-111.html", "math/lectures/week-112.html", "math/lectures/week-113.html", "math/lectures/week-114.html", "math/lectures/week-115.html", "math/lectures/week-116.html", "math/lectures/week-117.html", "math/lectures/week-118.html", "math/lectures/week-119.html", "math/lectures/week-12.html", "math/lectures/week-120.html", "math/lectures/week-121.html", "math/lectures/week-122.html", "math/lectures/week-123.html", "math/lectures/week-124.html", "math/lectures/week-125.html", "math/lectures/week-126.html", "math/lectures/week-127.html", "math/lectures/week-128.html", "math/lectures/week-129.html", "math/lectures/week-13.html", "math/lectures/week-130.html", "math/lectures/week-131.html", "math/lectures/week-132.html", "math/lectures/week-133.html", "math/lectures/week-134.html", "math/lectures/week-135.html", "math/lectures/week-136.html", "math/lectures/week-137.html", "math/lectures/week-138.html", "math/lectures/week-139.html", "math/lectures/week-14.html", "math/lectures/week-140.html", "math/lectures/week-141.html", "math/lectures/week-142.html", "math/lectures/week-143.html", "math/lectures/week-144.html", "math/lectures/week-145.html", "math/lectures/week-146.html", "math/lectures/week-147.html", "math/lectures/week-148.html", "math/lectures/week-149.html", "math/lectures/week-15.html", "math/lectures/week-150.html", "math/lectures/week-151.html", "math/lectures/week-152.html", "math/lectures/week-153.html", "math/lectures/week-154.html", "math/lectures/week-155.html", "math/lectures/week-156.html", "math/lectures/week-157.html", "math/lectures/week-158.html", "math/lectures/week-159.html", "math/lectures/week-16.html", "math/lectures/week-160.html", "math/lectures/week-161.html", "math/lectures/week-17.html", "math/lectures/week-18.html", "math/lectures/week-19.html", "math/lectures/week-2.html", "math/lectures/week-20.html", "math/lectures/week-21.html", "math/lectures/week-22.html", "math/lectures/week-23.html", "math/lectures/week-24.html", "math/lectures/week-25.html", "math/lectures/week-26.html", "math/lectures/week-27.html", "math/lectures/week-28.html", "math/lectures/week-29.html", "math/lectures/week-3.html", "math/lectures/week-30.html", "math/lectures/week-31.html", "math/lectures/week-32.html", "math/lectures/week-33.html", "math/lectures/week-34.html", "math/lectures/week-35.html", "math/lectures/week-36.html", "math/lectures/week-37.html", "math/lectures/week-38.html", "math/lectures/week-39.html", "math/lectures/week-4.html", "math/lectures/week-40.html", "math/lectures/week-41.html", "math/lectures/week-42.html", "math/lectures/week-43.html", "math/lectures/week-44.html", "math/lectures/week-45.html", "math/lectures/week-46.html", "math/lectures/week-47.html", "math/lectures/week-48.html", "math/lectures/week-49.html", "math/lectures/week-5.html", "math/lectures/week-50.html", "math/lectures/week-51.html", "math/lectures/week-52.html", "math/lectures/week-53.html", "math/lectures/week-54.html", "math/lectures/week-55.html", "math/lectures/week-56.html", "math/lectures/week-57.html", "math/lectures/week-58.html", "math/lectures/week-59.html", "math/lectures/week-6.html", "math/lectures/week-60.html", "math/lectures/week-61.html", "math/lectures/week-62.html", "math/lectures/week-63.html", "math/lectures/week-64.html", "math/lectures/week-65.html", "math/lectures/week-66.html", "math/lectures/week-67.html", "math/lectures/week-68.html", "math/lectures/week-69.html", "math/lectures/week-7.html", "math/lectures/week-70.html", "math/lectures/week-71.html", "math/lectures/week-72.html", "math/lectures/week-73.html", "math/lectures/week-74.html", "math/lectures/week-75.html", "math/lectures/week-76.html", "math/lectures/week-77.html", "math/lectures/week-78.html", "math/lectures/week-79.html", "math/lectures/week-8.html", "math/lectures/week-80.html", "math/lectures/week-81.html", "math/lectures/week-82.html", "math/lectures/week-83.html", "math/lectures/week-84.html", "math/lectures/week-85.html", "math/lectures/week-86.html", "math/lectures/week-87.html", "math/lectures/week-88.html", "math/lectures/week-89.html", "math/lectures/week-9.html", "math/lectures/week-90.html", "math/lectures/week-91.html", "math/lectures/week-92.html", "math/lectures/week-93.html", "math/lectures/week-94.html", "math/lectures/week-95.html", "math/lectures/week-96.html", "math/lectures/week-97.html", "math/lectures/week-98.html", "math/lectures/week-99.html", "math/exam.html", "math/formulas.html", "math/glossary.html", "math/practice.html", "math/route.html", "math/ubt.html", "assets/js/own-viz.js", "assets/css/own-viz.css", "assets/js/en-course.js", "assets/js/en-tools.js", "assets/css/en-course.css", "assets/js/games-en.js", "assets/css/en-games.css", "assets/js/en-trainer.js", "assets/js/en-home.js", "assets/js/en-skills.js", "assets/data/en-grammar-a0.js", "assets/data/en-grammar-a1.js", "assets/data/en-grammar-a2.js", "assets/data/en-grammar-b1.js", "assets/data/en-grammar-b2.js", "assets/data/en-grammar-c1.js", "assets/data/en-phrases.js", "assets/data/en-placement.js", "assets/data/en-skills.js", "assets/data/en-vocab-a0.js", "assets/data/en-vocab-a1.js", "assets/data/en-vocab-a2.js", "assets/data/en-vocab-b1.js", "assets/data/en-vocab-b2.js", "assets/data/en-vocab-c1.js", "assets/js/math-course.js", "assets/js/ao-miscon.js", "assets/js/math-viz.js", "assets/css/math-course.css", "math/data/plan.js", "assets/vendor/katex/katex.min.js", "assets/vendor/katex/auto-render.min.js", "assets/vendor/katex/katex.min.css", "assets/vendor/katex/fonts/KaTeX_AMS-Regular.woff2", "assets/vendor/katex/fonts/KaTeX_Caligraphic-Bold.woff2", "assets/vendor/katex/fonts/KaTeX_Caligraphic-Regular.woff2", "assets/vendor/katex/fonts/KaTeX_Fraktur-Bold.woff2", "assets/vendor/katex/fonts/KaTeX_Fraktur-Regular.woff2", "assets/vendor/katex/fonts/KaTeX_Main-Bold.woff2", "assets/vendor/katex/fonts/KaTeX_Main-BoldItalic.woff2", "assets/vendor/katex/fonts/KaTeX_Main-Italic.woff2", "assets/vendor/katex/fonts/KaTeX_Main-Regular.woff2", "assets/vendor/katex/fonts/KaTeX_Math-BoldItalic.woff2", "assets/vendor/katex/fonts/KaTeX_Math-Italic.woff2", "assets/vendor/katex/fonts/KaTeX_SansSerif-Bold.woff2", "assets/vendor/katex/fonts/KaTeX_SansSerif-Italic.woff2", "assets/vendor/katex/fonts/KaTeX_SansSerif-Regular.woff2", "assets/vendor/katex/fonts/KaTeX_Script-Regular.woff2", "assets/vendor/katex/fonts/KaTeX_Size1-Regular.woff2", "assets/vendor/katex/fonts/KaTeX_Size2-Regular.woff2", "assets/vendor/katex/fonts/KaTeX_Size3-Regular.woff2", "assets/vendor/katex/fonts/KaTeX_Size4-Regular.woff2", "assets/vendor/katex/fonts/KaTeX_Typewriter-Regular.woff2", "assets/data/math-exam-abstract.js", "assets/data/math-exam-analgeo.js", "assets/data/math-exam-arith.js", "assets/data/math-exam-complex.js", "assets/data/math-exam-diffcalc.js", "assets/data/math-exam-diffgeom.js", "assets/data/math-exam-discrete.js", "assets/data/math-exam-funcanal.js", "assets/data/math-exam-intcalc.js", "assets/data/math-exam-linalg.js", "assets/data/math-exam-multivar.js", "assets/data/math-exam-numerical.js", "assets/data/math-exam-numtheory.js", "assets/data/math-exam-ode.js", "assets/data/math-exam-optim.js", "assets/data/math-exam-pde.js", "assets/data/math-exam-precalc.js", "assets/data/math-exam-prob.js", "assets/data/math-exam-real.js", "assets/data/math-exam-series.js", "assets/data/math-exam-stats.js", "assets/data/math-exam-stochastic.js", "assets/data/math-exam-topology.js", "assets/data/math-exam-transforms.js", "assets/data/math-exam-veccalc.js", "assets/data/math-formulas-abstract.js", "assets/data/math-formulas-analgeo.js", "assets/data/math-formulas-arith.js", "assets/data/math-formulas-complex.js", "assets/data/math-formulas-diffcalc.js", "assets/data/math-formulas-diffgeom.js", "assets/data/math-formulas-discrete.js", "assets/data/math-formulas-funcanal.js", "assets/data/math-formulas-intcalc.js", "assets/data/math-formulas-linalg.js", "assets/data/math-formulas-multivar.js", "assets/data/math-formulas-numerical.js", "assets/data/math-formulas-numtheory.js", "assets/data/math-formulas-ode.js", "assets/data/math-formulas-optim.js", "assets/data/math-formulas-pde.js", "assets/data/math-formulas-precalc.js", "assets/data/math-formulas-prob.js", "assets/data/math-formulas-real.js", "assets/data/math-formulas-series.js", "assets/data/math-formulas-stats.js", "assets/data/math-formulas-stochastic.js", "assets/data/math-formulas-topology.js", "assets/data/math-formulas-transforms.js", "assets/data/math-formulas-veccalc.js", "assets/data/math-problems-abstract.js", "assets/data/math-problems-analgeo.js", "assets/data/math-problems-arith.js", "assets/data/math-problems-complex.js", "assets/data/math-problems-diffcalc.js", "assets/data/math-problems-diffgeom.js", "assets/data/math-problems-discrete.js", "assets/data/math-problems-funcanal.js", "assets/data/math-problems-intcalc.js", "assets/data/math-problems-linalg.js", "assets/data/math-problems-multivar.js", "assets/data/math-problems-numerical.js", "assets/data/math-problems-numtheory.js", "assets/data/math-problems-ode.js", "assets/data/math-problems-optim.js", "assets/data/math-problems-pde.js", "assets/data/math-problems-precalc.js", "assets/data/math-problems-prob.js", "assets/data/math-problems-real.js", "assets/data/math-problems-series.js", "assets/data/math-problems-stats.js", "assets/data/math-problems-stochastic.js", "assets/data/math-problems-topology.js", "assets/data/math-problems-transforms.js", "assets/data/math-problems-veccalc.js", "assets/data/math-terms-abstract.js", "assets/data/math-terms-analgeo.js", "assets/data/math-terms-arith.js", "assets/data/math-terms-complex.js", "assets/data/math-terms-diffcalc.js", "assets/data/math-terms-diffgeom.js", "assets/data/math-terms-discrete.js", "assets/data/math-terms-funcanal.js", "assets/data/math-terms-intcalc.js", "assets/data/math-terms-linalg.js", "assets/data/math-terms-multivar.js", "assets/data/math-terms-numerical.js", "assets/data/math-terms-numtheory.js", "assets/data/math-terms-ode.js", "assets/data/math-terms-optim.js", "assets/data/math-terms-pde.js", "assets/data/math-terms-precalc.js", "assets/data/math-terms-prob.js", "assets/data/math-terms-real.js", "assets/data/math-terms-series.js", "assets/data/math-terms-stats.js", "assets/data/math-terms-stochastic.js", "assets/data/math-terms-topology.js", "assets/data/math-terms-transforms.js", "assets/data/math-terms-veccalc.js", "assets/img/wings/b-calm.svg", "assets/img/wings/b-happy.svg", "assets/img/wings/b-laugh.svg", "assets/img/wings/b-think.svg", "assets/img/wings/b-worried.svg", "assets/img/wings/b-wow.svg", "assets/img/wings/bg-city.svg", "assets/img/wings/bg-class.svg", "assets/img/wings/bg-lab.svg", "assets/img/wings/bg-market.svg", "assets/img/wings/bg-night.svg", "assets/img/wings/bg-office.svg", "assets/img/wings/bg-sea.svg", "assets/img/wings/bg-space.svg", "assets/img/wings/bg-steppe.svg", "assets/img/wings/bg-yurt.svg", "assets/img/wings/m-calm.svg", "assets/img/wings/m-happy.svg", "assets/img/wings/m-laugh.svg", "assets/img/wings/m-think.svg", "assets/img/wings/m-worried.svg", "assets/img/wings/m-wow.svg", "assets/img/wings/ml-calm.svg", "assets/img/wings/ml-happy.svg", "assets/img/wings/ml-laugh.svg", "assets/img/wings/ml-think.svg", "assets/img/wings/ml-worried.svg", "assets/img/wings/ml-wow.svg", "assets/img/wings/n-calm.svg", "assets/img/wings/n-happy.svg", "assets/img/wings/n-laugh.svg", "assets/img/wings/n-think.svg", "assets/img/wings/n-worried.svg", "assets/img/wings/n-wow.svg", "assets/fonts/pt-serif-400-cyrillic-ext.woff2", "assets/fonts/pt-serif-400-cyrillic.woff2", "assets/fonts/pt-serif-400-latin-ext.woff2", "assets/fonts/pt-serif-400-latin.woff2", "assets/fonts/pt-serif-400i-cyrillic-ext.woff2", "assets/fonts/pt-serif-400i-cyrillic.woff2", "assets/fonts/pt-serif-400i-latin-ext.woff2", "assets/fonts/pt-serif-400i-latin.woff2", "assets/fonts/pt-serif-700-cyrillic-ext.woff2", "assets/fonts/pt-serif-700-cyrillic.woff2", "assets/fonts/pt-serif-700-latin-ext.woff2", "assets/fonts/pt-serif-700-latin.woff2", "assets/js/ao-a11y.js", "academy/plan-index.js", "assets/css/ao-lens.css", "assets/css/ao-viz.css", "assets/css/ao-wings-lib.css", "assets/css/ao-wings-lite.css", "assets/js/ao-lens.js", "assets/js/ao-viz.js", "assets/js/ao-viz2.js", "assets/js/ao-wings-lib.js", "assets/js/ao-wings-lite.js"]/*own-courses:end*/);

// Офлайн беті алдымен; бірде-бір жауап келмесе, орнату тоқтайды да, ескі нұсқа қалады (келесі жолы браузер қайта бастайды).
// Ал тізімдегі бір файл сайтта жоқ болса (404), бүкіл жаңару тоқтамайды. no-cache: 10 минуттық HTTP кэштен ескі нұсқа алынбасын.
self.addEventListener("install", (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE), list = [...new Set([OFFLINE, ...CORE])];
    await Promise.all(Array.from({ length: 8 }, async () => {
      while (list.length) {
        const u = list.shift(), r = await fetch(new Request(u, { cache: "no-cache" }));
        if (r.ok && !r.redirected) await c.put(u, r);
      }
    }));
    await self.skipWaiting();
  })());
});

// «Ауыл режимінің» бумалары (auyl.html, assets/js/ao-auyl.js) сайт жаңарғанда сақталады: академия, дауысы, ортақ файлдары, бүкіл сайт.
// Бұрынғы шығарылымның «ao17-pack-v1» бумасын да өшірмейміз: интернеті жоқ ауылда оқушының жалғыз сабағы сол болуы мүмкін. Ол ең соңында ғана
// қаралады, ал auyl.html оны жаңартуды ұсынады (__old-pack белгісі): жаңасы сақталған соң ескісі өшеді.
const PACK_OK = /^ao17-pack-(a-|au-|audio$|base$|v1$|v2$)/;
self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    if (keys.includes("ao17-pack-v1")) await (await caches.open(CACHE)).put(OLD_PACK, new Response("1"));
    await Promise.all(keys.filter((k) => k !== CACHE && !PACK_OK.test(k)).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

const SCOPE = self.registration.scope;
// Кіру мен басқару беттері ешқашан сақталмайды; бөгде сайттан тек қаріп пен кітапхана сақталады (Supabase сұрауларына тимейміз)
const PRIVATE = /\/(login|admin|control)\.html$/, CDN = /^(fonts\.googleapis\.com|fonts\.gstatic\.com|cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net)$/;
const ANY = { ignoreSearch: true };
let lag = 0; // байланыстың соңғы рет кешіккен уақыты
const stuck = new Map(); // жауабын күтпей, көшірмесі не офлайн беті көрсетілген беттер: мекенжай -> сұрауды тоқтатқыш

self.addEventListener("fetch", (e) => {
  const req = e.request, url = new URL(req.url), own = url.origin === location.origin;
  if (req.method !== "GET" || !(own || CDN.test(url.hostname))) return;
  // Бумаға жүктеу (ao-auyl.js) желіден тікелей алынады: көшірмесі екі рет сақталмайды, баяу желіде ескісі жаңа болып жазылмайды
  if (req.headers.get("x-ao17-pack")) return;
  // Бейнені (промо-ролик) браузер бөліп сұрайды (Range): оны кэштемей, тікелей желіге жібереміз
  if (/\.mp4$/.test(url.pathname)) return;
  // Дыбыс та бөліп сұралады. «Жолда тыңда» үшін сақталған файл болса, соның керек бөлігін береміз (интернет те, трафик те керек емес); болмаса желіден
  if (/\.mp3$/.test(url.pathname)) { e.respondWith(savedAudio(req).then((r) => r || fetch(req))); return; }
  // Желі бірінші, сосын кэш: сайт жаңарғанда оқушы бірден жаңа нұсқаны көреді
  // Сайттың өз файлдары (JS, деректер, суреттер) серверден тексеріліп алынады: браузердің 10 минуттық
  // HTTP кэші ескі нұсқаны бермесін. Бет навигациясын өзгертпейміз (redirect-пен қате бермесін).
  // Бет навигациясы да серверде тексеріледі (GitHub Pages HTML-ді 10 минут кэштейді - жаңа нұсқа кешікпесін).
  // Navigate сұрауын көшіруге болмайды, сондықтан URL бойынша жаңа сұрау; бағыттау болса - браузердің өз сұрауы.
  // Тұрып қалған сұрау сол мекенжайдың HTTP кэшін 20 секунд бұғаттайды: бет қайта ашылса, ескі сұрауды тоқтатамыз.
  const nav = own && req.mode === "navigate", ctl = nav ? new AbortController() : null;
  if (nav && stuck.has(req.url)) { stuck.get(req.url).abort(); stuck.delete(req.url); }
  const net = (nav
    ? fetch(req.url, { cache: "no-cache", credentials: "same-origin", signal: ctl.signal }).then((r) => (r.redirected || !r.ok ? fetch(req) : r)).catch((err) => { if (ctl.signal.aborted) throw err; return fetch(req); })
    : fetch(own ? new Request(req, { cache: "no-cache" }) : req)
  ).then((res) => { if (res.status === 200 && !PRIVATE.test(url.pathname)) e.waitUntil(keep(req, res.clone(), nav)); return res; });
  const done = () => { if (stuck.get(req.url) === ctl) stuck.delete(req.url); };
  e.waitUntil(net.then(done, done)); // сақталғаны беріліп қойса да, кешіккен жауап кэшті жаңартады
  e.respondWith(answer(e, net, nav, () => { if (nav) stuck.set(req.url, ctl); }));
});

// Әлсіз байланыс: сақталған көшірме болса, бетті 2,5 с, файлды 1,5 с қана күтеміз. Бір рет кешіксе, жарты минут бойы
// қалғанын ұзақ күтпейміз: әйтпесе бет бірнеше рет тұрып қалады, жаңа мен ескі файл араласады.
// Сақталмаған бет те шексіз күттірмейді: 20 секундта жауап келмесе, офлайн беті шығады, ал кешіккен жауап кэшке түсіп, бет өзі ашылады.
async function answer(e, net, nav, leave) {
  if (nav && e.resultingClientId) came.set(e.resultingClientId, "");
  // Бумадан ашылған бет файлын да алдымен сол бумадан алады: байланыс оралып қалса да, ескі бетке жаңа скрипт қосылмайды
  if (!nav && came.get(e.clientId)) { const own = await saved(e).catch(() => null); if (own) return own; }
  const late = Date.now() - lag < 30000, wait = late ? 300 : nav ? 2500 : 1500;
  let t;
  const first = await Promise.race([net.catch(() => null), new Promise((ok) => { t = setTimeout(ok, wait, "slow"); })]);
  clearTimeout(t);
  if (first && first !== "slow" && first.status < 500) return first;
  const hit = await saved(e, nav).catch(() => null);
  if (hit) { if (first === "slow") { leave(); if (!late) lag = Date.now(); } return hit; }
  // Басқа бетті мұнда бермейміз: бөгде мекенжайда оның стилі де, сілтемелері де бұзылады
  if (!nav) return net.catch(() => Response.error());
  return Promise.race([net.catch(offline).finally(() => clearTimeout(t)), new Promise((ok) => { t = setTimeout(() => { leave(); ok(offline()); }, 20000 - wait); })]);
}

/** Жабық беттің қабығы (tools/gate.py): интернетсіз бәрібір ашылмайды, оның орнына офлайн беті шыққаны дұрыс. */
const shell = async (r) => { const t = await r.clone().text(); return t.length < 3000 && t.includes("ao-gate.js"); };

/** Желіден келген жауапты сақтау. Бет сұрақ белгісінен кейінгі бөлігінсіз сақталады (бір бет - бір көшірме). */
async function keep(req, res, nav) {
  try {
    if (nav && (await shell(res))) return;
    await (await caches.open(CACHE)).put(nav ? req.url.split(/[?#]/)[0] : req, res);
  } catch (err) { /* орын жетпесе, сайт желімен жұмыс істей береді */ }
}

/** Сақталған көшірме: алдымен осы нұсқаның кэші, сосын бумалар. Бумадан ашылған бет стилі мен скриптін де алдымен
    сол бумадан алады, ал бұрынғы шығарылымның v1 бумасы жаңа бетке файл бермейді: ескі мен жаңа араласпайды. */
const came = new Map(); // беттің клиенті -> ашылған бумасы («» - желіден не осы нұсқаның кэшінен)
async function saved(e, nav) {
  const u = e.request.url, page = nav ? u.replace(/\/(?=[?#]|$)/, "/index.html") : u;
  const packs = (await caches.keys()).filter((k) => /^ao17-pack-(a-|base$|v1$|v2$)/.test(k)).sort((a, b) => /v1$/.test(a) - /v1$/.test(b) || (a < b ? -1 : 1)); // a-<академия>, base, v2, ең соңында ескі v1
  const look = async (names) => {
    for (const k of names) {
      const c = await caches.open(k), r = (await c.match(u)) || (await c.match(u, ANY)) || (page !== u && (await c.match(page, ANY)));
      if (!r || (nav && (await shell(r)))) continue;
      if (nav && e.resultingClientId) came.set(e.resultingClientId, k === CACHE ? "" : k);
      return r;
    }
    return null;
  };
  if (nav) return look([CACHE, ...packs]);
  let k = came.get(e.clientId);
  if (k === undefined && e.clientId) { // браузер worker-ді тоқтатып, қайта қосқан: бумасын беттің мекенжайынан табамыз
    const cl = await self.clients.get(e.clientId), from = cl && cl.url.split("#")[0].replace(/\/(?=\?|$)/, "/index.html");
    if (from) for (const x of [CACHE, ...packs]) if (await (await caches.open(x)).match(from, ANY)) { k = x === CACHE ? "" : x; came.set(e.clientId, k); break; }
  }
  return k ? look([k, ...(/v[12]$/.test(k) ? [] : ["ao17-pack-base"]), CACHE, ...packs]) : look([CACHE, ...packs.filter((x) => !/v1$/.test(x))]);
}

/** Сақталмаған бет: offline.html өз мекенжайында емес, сұралған беттің орнында шығады, сондықтан сілтемелері сайттың түбірінен есептеледі. */
async function offline() {
  const r = await (await caches.open(CACHE)).match(OFFLINE);
  if (!r) return Response.error();
  return new Response((await r.text()).replace('<base href="./">', `<base href="${SCOPE}">`), { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } });
}

// Сақталған дыбыс (ao17-pack-audio): мекенжайындағы ?нұсқа да сәйкес келуі керек, сондықтан мәтіні жаңарған сабақтың ескі дауысы берілмейді
async function savedAudio(req) {
  const hit = await caches.match(req.url).catch(() => null);
  if (!hit) return null;
  const m = /bytes=(\d+)-(\d*)/.exec(req.headers.get("range") || "");
  if (!m) return hit;
  const b = await hit.arrayBuffer(), n = b.byteLength, from = +m[1], to = m[2] ? Math.min(+m[2], n - 1) : n - 1;
  if (from >= n) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${n}` } });
  return new Response(b.slice(from, to + 1), { status: 206, headers: { "Content-Type": "audio/mpeg", "Accept-Ranges": "bytes", "Content-Range": `bytes ${from}-${to}/${n}`, "Content-Length": String(to - from + 1) } });
}
