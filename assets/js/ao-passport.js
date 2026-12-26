/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md.
   AO17 «Дағдылар паспорты» (academy/passport.html): оқушы шынымен не істей алатынын дәлелімен көрсетеді.
   Деректер көзі - сайттың өз прогресі, тек осы браузерде (тіркелу қажет емес):
     cs50kz:progress        - курс лекциялары: «оқылды» белгісі (өзі белгілейді) және лекция тесттері {best, total}
     cs50kz:exam[:<курс>]   - курстың қорытынды емтиханы {best: %}
     check:<бет>:<тапсырма> - тапсырмалардың чек-тізімі (өзі белгілейді)
     cs50kz:academy         - CS Universe сабақтары: mastered = сабақтың тексеру тапсырмасынан өтті (academy.js)
     ao17cs:exam            - AO17 CS сынақтары {режим: {best: %}}
     ao17:tutor:v1          - зертханалар мен IELTS/SAT жаттығулары (AO17Tutor.skills(): деңгей, әрекет, дәлдік)
     cs50kz:math:ex, cs50kz:en:ex - математика мен ағылшын жаттығулары {best, total, ok}
     академиялар            - AOAcad.fromLocal(): 3D зертханалар, дағды және кәсіби академиялар, Code Exam (бұлттағы жиынтықпен бірге)
   Деңгей тек автоматты тексерілген дәлелдің ұпайынан есептеледі; «оқыдым» деген белгі көрсетіледі, бірақ ұпай бермейді.
   Ереже бетте де жазылған (RULES). Таза функциялар (DOM жоқ): tests/academy/passport.test.js. */
(function (G) {
  "use strict";

  // ---------- Дағдылар ----------
  const SKILLS = [
    ["algo", "Алгоритмдік ойлау", "Есепті бөлшектеу, алгоритм құру, логика мен деректер құрылымдары"],
    ["prog", "Бағдарламалау", "Код жазу, оқу және тексеру: C, Python, C++, Java, веб"],
    ["math", "Математика", "Есептеу, дәлелдеу, модельдеу"],
    ["ai", "Жасанды интеллект және деректер", "Деректер, SQL, машиналық оқыту, автоматтандыру"],
    ["en", "Ағылшын тілі", "Оқу, тыңдау, грамматика, IELTS және SAT дағдылары"],
    ["tech", "Технология және инженерия", "Желілер, қауіпсіздік, бұлт, компьютер архитектурасы, робототехника"],
    ["pro", "Кәсіби дағдылар", "Мансап, бизнес, дизайн, зерттеу, қаржылық сауаттылық"],
  ];
  const SKILL_IDS = SKILLS.map((s) => s[0]);

  // Курстар: cs50kz:progress кілттеріндегі префикс («python:week-3»; CS50x - префикссіз «week-3»)
  const COURSES = {
    x: ["CS50x", "prog"], python: ["CS50P (Python)", "prog"], cpp: ["C++", "prog"], java: ["Java", "prog"], web: ["CS50 Web", "prog"],
    sql: ["CS50 SQL", "ai"], ai: ["CS50 AI", "ai"], en: ["English", "en"], math: ["Математика", "math"],
  };
  // Академиялар (assets/js/ao-catalog.js): қай дағдыға дәлел береді. Тізімде жоқ жаңа академия - тобы бойынша (GROUP).
  const ACADEMY = {
    ai: "ai", data: "ai", automation: "ai", agi: "ai", is: "ai", ailit: "ai",
    software: "prog", gamedev: "prog", mobile: "prog", qa: "prog", codeexam: "prog", se: "prog",
    waves: "math",
    security: "tech", cloud: "tech", engineering: "tech", robotics: "tech", quantum: "tech", future: "tech",
    career: "pro", business: "pro", global: "pro", design: "pro", research: "pro", finance: "pro", world: "pro",
    trading: "pro", stocks: "pro",
  };
  const GROUP = { tech: "tech", skill: "pro", pro: "tech", intl: "en", future: "tech", market: "pro", d8: "tech" };
  const tutorSkill = (id) => (/^ielts\./.test(id) || /^sat\.rw\./.test(id) ? "en" : /^sat\.math\./.test(id) ? "math" : /^sat\./.test(id) ? "en" : "algo");

  // ---------- Ережелер (бетте де көрсетіледі) ----------
  const PASS = 70;                 // курс емтиханы мен AO17 CS сынағының өту шегі, %
  const QUIZ_PASS = 0.7;           // лекция тесті: кемінде 70% дұрыс
  const PTS = { exam: 8, lesson: 3, tutorMastered: 3, academy: 2, quiz: 2, tutorLearning: 1, exercise: 1 };
  const LEVELS = [
    [0, "Дерек жоқ"], [1, "Бастама"], [10, "Негіз"], [30, "Сенімді"], [70, "Терең"],
  ];
  const THIN = 10;                 // барлық дағды бойынша тексерілген дәлел саны бұдан аз болса - «дерек аз» ескертуі
  const RULES = {
    pts: PTS, pass: PASS, quizPass: QUIZ_PASS, thin: THIN,
    levels: LEVELS.map(([min, name], i) => ({ n: i, min, name })),
  };

  const obj = (x) => (x && typeof x === "object" && !Array.isArray(x) ? x : {});
  const num = (v) => (typeof v === "number" && Number.isFinite(v) ? v : 0);
  const ms = (v) => { const n = typeof v === "number" ? v : typeof v === "string" ? Date.parse(v) : NaN; return Number.isFinite(n) && n > 0 ? n : 0; };
  const J = (get, k) => { try { return JSON.parse(get(k)); } catch (e) { return null; } };
  const weekName = (w) => { const m = /^week-(\d+)$/.exec(w); return m ? `${m[1]}-апта` : w === "ai" ? "AI апта" : w; };
  const courseOf = (id) => { const m = /^([a-z]+):(.+)$/.exec(id); return m ? (COURSES[m[1]] ? [m[1], m[2]] : null) : ["x", id]; };
  const pct = (a, b) => (b > 0 ? Math.round((100 * a) / b) : 0);
  // Сілтеме тек сайттың ішкі жолы болсын (localStorage-тағы мәтінге сенбейміз: «javascript:» т.б. өтпейді)
  const safeUrl = (u) => (typeof u === "string" && /^\/?[\w\-./]+(\?[\w\-=&%.]*)?(#[\w\-]*)?$/.test(u) && !/\.\.|\/\//.test(u) ? u : "");
  const tutorUrl = (u) => { u = safeUrl(u); return !u ? "" : u.startsWith("/") ? u : "academy/" + u; };

  function levelOf(points, exam) {
    let n = 0;
    LEVELS.forEach(([min], i) => { if (points >= min && min > 0) n = i; });
    const capped = n === 4 && !exam;   // ең жоғары деңгей тек қорытынды емтихан/сынақтан өткенде
    if (capped) n = 3;
    return { n, name: LEVELS[n][1], capped, next: n < 4 ? LEVELS[n + 1][0] : null };
  }

  // inp: {get: localStorage.getItem сияқты, keys: барлық кілттер, tutor: AO17Tutor.skills(), digest: AOAcad.fromLocal(),
  //       academies: каталогтың академиялары, lessonState, href: AOAcad функциялары, cs: {сабақ id: [атауы, url]}}
  function build(inp) {
    const get = inp.get || (() => null);
    const S = {};
    SKILL_IDS.forEach((id) => { S[id] = { id, items: [], self: [], points: 0, verified: 0, exam: false, last: 0, practice: 0 }; });
    const add = (sk, it) => {
      const s = S[sk];
      if (!s) return;
      s.items.push(it);
      s.points += it.pts;
      s.verified += 1;
      if (it.exam) s.exam = true;
      if (it.at > s.last) s.last = it.at;
    };
    const self = (sk, text) => { if (S[sk]) S[sk].self.push(text); };

    // 1. Курстар: лекция тесттері (автотексеру), «оқылды» белгісі (өзі белгілейді), қорытынды емтихан
    const P = obj(J(get, "cs50kz:progress"));
    const quiz = obj(P.quiz), read = obj(P.read);
    const tried = {};
    Object.keys(quiz).forEach((id) => {
      const c = courseOf(id), q = obj(quiz[id]);
      const best = num(q.best), total = num(q.total);
      if (!c || total <= 0) return;
      const [code, wk] = c, [cname, sk] = COURSES[code];
      if (best / total >= QUIZ_PASS) {
        add(sk, { kind: "quiz", pts: PTS.quiz, label: `${cname}: ${weekName(wk)} тесті`, detail: `${best} / ${total} дұрыс`, url: code === "x" ? `lectures/${wk}.html` : `${code}/lectures/${wk}.html`, at: 0 });
      } else {
        tried[sk] = (tried[sk] || 0) + 1;
      }
    });
    Object.keys(tried).forEach((sk) => { S[sk].practice += tried[sk]; });
    const readBy = {};
    Object.keys(read).forEach((id) => { const c = courseOf(id); if (c && read[id]) readBy[c[0]] = (readBy[c[0]] || 0) + 1; });
    Object.keys(readBy).forEach((code) => self(COURSES[code][1], `${COURSES[code][0]}: ${readBy[code]} лекция «оқылды» деп белгіленген`));
    // Тапсырмалардың чек-тізімі: оқушы өзі белгілейді, сондықтан ұпай бермейді
    const tasks = {};
    (inp.keys || []).forEach((k) => {
      if (typeof k !== "string" || !k.startsWith("check:")) return;
      const h = /\/(python|sql|ai|web|cpp|java|en|math)\/lectures\/[\w-]+\.html:/.exec(k);
      const code = h ? h[1] : /\/lectures\/[\w-]+\.html:/.test(k) ? "x" : null;
      const arr = J(get, k);
      if (code && Array.isArray(arr) && arr.length && arr.every(Boolean)) tasks[code] = (tasks[code] || 0) + 1;
    });
    Object.keys(tasks).forEach((code) => self(COURSES[code][1], `${COURSES[code][0]}: ${tasks[code]} тапсырманың чек-тізімі толық белгіленген`));
    Object.keys(COURSES).forEach((code) => {
      const ex = obj(J(get, code === "x" ? "cs50kz:exam" : "cs50kz:exam:" + code));
      const best = num(ex.best);
      if (!("best" in ex)) return;
      const [cname, sk] = COURSES[code];
      if (best >= PASS) add(sk, { kind: "exam", exam: true, pts: PTS.exam, label: `${cname}: қорытынды емтихан`, detail: `${best}%`, url: code === "x" ? "exam.html" : `exam.html?course=${code}`, at: 0 });
      else S[sk].practice += 1;
    });

    // 2. CS Universe: сабақтың тексеру тапсырмасынан өту (mastered)
    const cs = obj(inp.cs);
    const L = obj(obj(J(get, "cs50kz:academy")).lessons);
    let csStarted = 0;
    Object.keys(L).forEach((id) => {
      const r = obj(L[id]);
      const c = cs[id] || [id, ""];
      if (r.mastered) add("algo", { kind: "lesson", pts: PTS.lesson, label: `CS Universe: ${c[0]}`, detail: "сабақтың тексеру тапсырмасы орындалды", url: c[1] ? "academy/" + c[1] : "", at: ms(r.mastered) });
      else csStarted++;
    });
    if (csStarted) self("algo", `CS Universe: ${csStarted} сабақ ашылған, бірақ әлі меңгерілмеген`);
    const ax = obj(J(get, "ao17cs:exam"));
    Object.keys(ax).forEach((mode) => {
      const r = obj(ax[mode]), best = num(r.best);
      if (best >= PASS) add("algo", { kind: "exam", exam: true, pts: PTS.exam, label: `AO17 CS сынағы (${mode})`, detail: `${best}%`, url: "academy/exam.html", at: ms(r.bestAt) || ms(r.at) });
      else if (best > 0 || r.runs) S.algo.practice += 1;
    });

    // 3. Зертханалар, IELTS, SAT: AO17Tutor (меңгерілді = соңғы үш әрекет көмексіз дұрыс және дәлдік кемінде 80%)
    (Array.isArray(inp.tutor) ? inp.tutor : []).forEach((t) => {
      if (!t || typeof t.id !== "string") return;
      const sk = tutorSkill(t.id), n = num(t.n), acc = num(t.acc);
      const detail = `${n} әрекет, дәлдік ${Math.round(acc * 100)}%`;
      if (t.level === "меңгерілді") add(sk, { kind: "tutor", pts: PTS.tutorMastered, label: t.title || t.id, detail: "меңгерілді · " + detail, url: tutorUrl(t.url), at: 0 });
      else if (n >= 3 && acc >= 0.6) add(sk, { kind: "tutor", pts: PTS.tutorLearning, label: t.title || t.id, detail: "үйренуде · " + detail, url: tutorUrl(t.url), at: 0 });
      else if (n) S[sk].practice += 1;
    });

    // 4. Академиялар: сабақ аяқталды (3D зертхананың барлық сұрағы, дағды академиясының тесті, Code Exam бекеттері)
    const ACS = Array.isArray(inp.academies) ? inp.academies : [];
    if (inp.lessonState && inp.digest) {
      ACS.forEach((a) => {
        const sk = ACADEMY[a.id] || GROUP[a.g] || "tech";
        let started = 0;
        (a.lessons || []).forEach((Ls) => {
          const st = inp.lessonState(a, Ls, inp.digest);
          if (st.state === "done") {
            add(sk, { kind: "academy", pts: PTS.academy, label: `${a.kk}: ${Ls.t}`, detail: st.score != null ? `нәтиже ${st.score}%` : st.part ? st.part : "сабақ тесті тапсырылды", url: inp.href ? inp.href(a, Ls) : "", at: num(st.at) });
          } else if (st.state === "started") started++;
        });
        if (started) S[sk].practice += started;
      });
    }

    // 5. Математика мен ағылшын жаттығулары: тек кемінде 2 бөлігі бар, толық дұрыс тексерілгені
    //    (1 бөлікті жазбаны «шешімді қарау» да жасайды - оны дәлел деп санамаймыз)
    [["cs50kz:math:ex", "math", "Математика"], ["cs50kz:en:ex", "en", "English"]].forEach(([key, sk, name]) => {
      const all = obj(J(get, key));
      let ok = 0, one = 0, at = 0;
      Object.keys(all).forEach((k) => {
        const r = obj(all[k]);
        if (r.ok === true && num(r.total) >= 2) { ok++; at = Math.max(at, ms(r.t)); } else if (r.ok === true) one++;
      });
      if (ok) {
        const s = S[sk];
        s.items.push({ kind: "exercise", pts: PTS.exercise * ok, count: ok, label: `${name}: автотексерілген жаттығулар`, detail: `${ok} жаттығу толық дұрыс`, url: "", at });
        s.points += PTS.exercise * ok;
        s.verified += ok;
        if (at > s.last) s.last = at;
      }
      if (one) self(sk, `${name}: ${one} бір қадамдық жаттығу не қаралған шешім (дәлелге саналмайды)`);
    });

    const skills = SKILLS.map(([id, name, about]) => {
      const s = S[id];
      s.items.sort((a, b) => b.pts - a.pts || (b.at || 0) - (a.at || 0));
      return Object.assign(s, { name, about, level: levelOf(s.points, s.exam) });
    });
    const verified = skills.reduce((n, s) => n + s.verified, 0);
    const any = verified + skills.reduce((n, s) => n + s.self.length + s.practice, 0);
    return { skills, verified, empty: any === 0, thin: verified < THIN, rules: RULES };
  }

  // ---------- Бөлісу сілтемесі: тек атауы (қаласа), күні және әр дағдының деңгейі мен сандары ----------
  const b64e = (s) => { const b = typeof TextEncoder !== "undefined" ? new TextEncoder().encode(s) : Buffer.from(s, "utf8"); let t = ""; b.forEach((x) => (t += String.fromCharCode(x))); return (typeof btoa !== "undefined" ? btoa(t) : Buffer.from(t, "binary").toString("base64")).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
  const b64d = (s) => { s = s.replace(/-/g, "+").replace(/_/g, "/"); const bin = typeof atob !== "undefined" ? atob(s + "===".slice((s.length + 3) % 4)) : Buffer.from(s, "base64").toString("binary"); const u = Uint8Array.from(bin, (c) => c.charCodeAt(0)); return typeof TextDecoder !== "undefined" ? new TextDecoder().decode(u) : Buffer.from(u).toString("utf8"); };
  function encodeShare(res, name, date) {
    const s = res.skills.map((x) => [x.id, x.level.n, Math.min(9999, Math.round(x.points)), Math.min(9999, x.verified), x.exam ? 1 : 0]);
    return "v1." + b64e(JSON.stringify({ n: String(name || "").trim().slice(0, 60), d: String(date || "").slice(0, 10), s }));
  }
  function decodeShare(code) {
    const m = /^v1\.([A-Za-z0-9_-]{1,4000})$/.exec(String(code || "").trim());
    if (!m) return null;
    let d;
    try { d = JSON.parse(b64d(m[1])); } catch (e) { return null; }
    if (!d || !Array.isArray(d.s)) return null;
    const skills = [];
    d.s.forEach((r) => {
      if (!Array.isArray(r) || r.length !== 5) return;
      const meta = SKILLS.find((x) => x[0] === r[0]);
      const n = Math.floor(num(r[1]));
      if (!meta || n < 0 || n > 4 || skills.some((x) => x.id === r[0])) return;
      skills.push({ id: r[0], name: meta[1], about: meta[2], level: { n, name: LEVELS[n][1] }, points: Math.max(0, Math.floor(num(r[2]))), verified: Math.max(0, Math.floor(num(r[3]))), exam: r[4] === 1 });
    });
    if (!skills.length) return null;
    return { name: typeof d.n === "string" ? d.n.slice(0, 60) : "", date: /^\d{4}-\d{2}-\d{2}$/.test(d.d || "") ? d.d : "", skills };
  }

  const API = { SKILLS, COURSES, ACADEMY, RULES, build, levelOf, encodeShare, decodeShare, tutorSkill, safeUrl };
  if (typeof module !== "undefined" && module.exports) { module.exports = API; return; }
  G.AOPassport = API;

  // ---------- Бет (academy/passport.html) ----------
  const $ = (s, r = document) => r.querySelector(s);
  const root = $("[data-passport]");
  if (!root) return;
  const ROOT_URL = "../";
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
  const fmtDate = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ""); return m ? `${m[3]}.${m[2]}.${m[1]}` : ""; };
  const meter = (n) => `<span class="pp-meter" aria-hidden="true">${[1, 2, 3, 4].map((i) => `<i class="${i <= n ? "on" : ""}"></i>`).join("")}</span>`;

  function localInput() {
    const get = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
    const keys = []; try { for (let i = 0; i < localStorage.length; i++) keys.push(localStorage.key(i)); } catch (e) {}
    const A = G.AOAcad, T = G.AO17Tutor;
    let tutor = []; try { tutor = T ? T.skills() : []; } catch (e) { tutor = []; }
    let digest = null; try { digest = A ? A.fromLocal(localStorage) : null; } catch (e) { digest = null; }
    let cs = {}; try { cs = JSON.parse($("#passport-data").textContent).cs || {}; } catch (e) { cs = {}; }
    return { get, keys, tutor, digest, academies: A ? A.academies() : [], lessonState: A && A.lessonState, href: A && A.href, cs };
  }

  function card(s, full) {
    const lv = s.level;
    const items = full ? s.items.slice(0, 12) : [];
    const more = full && s.items.length > items.length ? `<li class="pp-more">тағы ${s.items.length - items.length} дәлел</li>` : "";
    const ev = !full ? "" : items.length
      ? `<ul class="pp-ev">${items.map((it) => `<li><span class="pp-tag pp-${it.kind}">${it.exam ? "емтихан" : it.kind === "tutor" ? "тренажер" : it.kind === "quiz" ? "тест" : it.kind === "exercise" ? "жаттығу" : "сабақ"}</span> ${safeUrl(it.url) ? `<a href="${esc(it.url.startsWith("/") ? it.url : ROOT_URL + it.url)}">${esc(it.label)}</a>` : esc(it.label)} <small>${esc(it.detail)}</small></li>`).join("")}${more}</ul>`
      : `<p class="pp-none">Тексерілген дәлел әзірге жоқ.</p>`;
    const self = full && s.self.length ? `<p class="pp-self"><b>Өзі белгілеген (ұпай бермейді):</b> ${s.self.map(esc).join("; ")}.</p>` : "";
    const prac = full && s.practice ? `<p class="pp-self">Тағы ${s.practice} әрекет басталған, бірақ әлі өту шегіне жетпеген.</p>` : "";
    const gap = full && lv.n > 0 && lv.n < 4 ? `<p class="pp-next">${lv.capped ? `Ұпай жеткілікті; «Терең» деңгейі үшін осы дағды бойынша қорытынды емтиханнан не AO17 CS сынағынан кемінде ${RULES.pass}% алу керек.` : `Келесі деңгейге дейін: ${Math.max(0, lv.next - s.points)} ұпай.`}</p>` : "";
    return `<article class="pp-skill pp-l${lv.n}" aria-labelledby="pp-h-${s.id}">
      <header><h3 id="pp-h-${s.id}">${esc(s.name)}</h3><p class="pp-about">${esc(s.about)}</p></header>
      <p class="pp-level">${meter(lv.n)}<b>${lv.n ? lv.n + "-деңгей · " : ""}${esc(lv.name)}</b><small>${s.points} ұпай · ${s.verified} тексерілген дәлел${s.exam ? " · емтихан ✓" : ""}</small></p>
      ${ev}${self}${prac}${gap}</article>`;
  }

  function renderOwn() {
    const res = build(localInput());
    const nameIn = $("#pp-name");
    if (nameIn && !nameIn.value) { try { nameIn.value = obj(JSON.parse(localStorage.getItem("cs50kz:progress") || "{}")).name || ""; } catch (e) {} }
    const lv = res.skills.filter((s) => s.level.n > 0).length;
    $("#pp-summary").innerHTML = `<ul class="st-kpi"><li><b>${lv}</b><span>дағдыда дәлел бар / ${res.skills.length}</span></li><li><b>${res.verified}</b><span>тексерілген дәлел</span></li><li><b>${res.skills.filter((s) => s.exam).length}</b><span>дағды емтиханмен расталған</span></li></ul>`;
    $("#pp-thin").innerHTML = res.empty
      ? `<p class="pp-warn">Бұл браузерде әзірге прогресс жоқ. Сабақ, тест не зертхананы орындаңыз, сонда паспорт өзі толады. Басқа құрылғыда оқыған болсаңыз, <a href="study.html">«Менің оқуым»</a> бетіндегі импортты не <a href="../profile.html">профильдегі</a> көшіруді қолданыңыз.</p>`
      : res.thin ? `<p class="pp-warn">Дәлел әзірге аз (${res.verified} тексерілген нәтиже). Паспорт тек бастапқы бейнені көрсетеді: деңгейлерге асығыс қорытынды жасамаңыз.</p>` : "";
    $("#pp-skills").innerHTML = res.skills.map((s) => card(s, true)).join("");
    $("#pp-date").textContent = fmtDate(today());
    const out = $("#pp-print-name");
    const syncName = () => { if (out) out.textContent = (nameIn && nameIn.value.trim()) || "AO17 оқушысы"; };
    syncName();
    if (nameIn && !nameIn.dataset.bound) { nameIn.dataset.bound = "1"; nameIn.addEventListener("input", syncName); }
    return res;
  }

  function renderShared(d) {
    root.classList.add("pp-shared");
    $("#pp-own").hidden = true;
    $("#pp-own-tools").hidden = true;
    const box = $("#pp-shared");
    box.hidden = false;
    box.innerHTML = `<p class="pp-warn">Бұл - оқушы өзі бөліскен паспорттың көшірмесі. Деңгейлер оқушының браузеріндегі прогрестен есептелген; AO17 серверінде тексерілмеген, сондықтан ресми құжат емес. Дәлелдің толық тізімі оқушының өз бетінде.</p>
      <p class="pp-who"><b>${esc(d.name || "AO17 оқушысы")}</b>${d.date ? ` · ${esc(fmtDate(d.date))}` : ""}</p>
      <div class="pp-grid">${d.skills.map((s) => card(Object.assign({ items: [], self: [], practice: 0 }, s), false)).join("")}</div>
      <p><a class="btn secondary" href="passport.html">Өз паспортымды ашу</a></p>`;
  }

  function share(res) {
    const code = encodeShare(res, ($("#pp-name") || {}).value || "", today());
    const url = location.href.split("#")[0] + "#" + code;
    const msg = $("#pp-msg");
    const done = () => { msg.textContent = "Сілтеме көшірілді. Онда тек атыңыз (жазсаңыз), күн және әр дағдының деңгейі мен сандары бар."; };
    $("#pp-link").value = url;
    $("#pp-link-row").hidden = false;
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, () => { msg.textContent = "Сілтемені төмендегі өрістен көшіріп алыңыз."; });
    else msg.textContent = "Сілтемені төмендегі өрістен көшіріп алыңыз.";
  }

  function start() {
    let h = location.hash.slice(1);
    try { h = decodeURIComponent(h); } catch (e) { /* бүлінген % */ }
    const shared = decodeShare(h);
    if (location.hash.length > 1 && shared) { renderShared(shared); return; }
    let res = renderOwn();
    $("#pp-print").addEventListener("click", () => window.print());
    $("#pp-share").addEventListener("click", () => share(res));
    if (G.AO17Tutor && G.AO17Tutor.onChange) G.AO17Tutor.onChange(() => { res = renderOwn(); });
    window.addEventListener("storage", () => { res = renderOwn(); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})(typeof window !== "undefined" ? window : globalThis);
