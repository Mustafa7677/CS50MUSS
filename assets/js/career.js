/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* Дағды академияларының қозғалтқышы (tools/academy/skillacad.py): Мансап академиясы, Бизнес мектебі. Тест, тізім, прогресс, пакет;
   Мансап академиясының 12 құралы осында, басқа академиялардың құралдары өз файлында (business.js) window.AO17SkillTools-қа тіркеледі,
   ал пакет ережелері window.AO17SkillPack-қа. Кілт беттің data-mk-key атрибутынан (әдепкі «ao17:career»).
   Мансап академиясы (tools/academy/career.py): сабақтың тесті мен тізімі, 12 интерактив құрал, академия бетіндегі прогресс
   және «Өтінімге дайын пакет». Барлық дерек осы құрылғыда: localStorage «ao17:career» = {lessons: {c01: {quiz, ck, at}}, skills, plan,
   idea, readme, case, cv, bullet, letter, apps, star, iv, rate}. Ешқандай мәтін ешқайда жіберілмейді: жабық платформаға кірген
   оқушының мұғаліміне тек сабақтың тесті тапсырылғаны мен уақыты көрінеді (assets/js/ao-acad.js). */
(function () {
  "use strict";
  const KEY = ((document.querySelector("[data-mk-key]") || {}).dataset || {}).mkKey || "ao17:career";
  const load = () => { try { const v = JSON.parse(localStorage.getItem(KEY) || "{}"); return v && typeof v === "object" && !Array.isArray(v) ? v : {}; } catch (e) { return {}; } };
  const unsaved = () => { const K = window.CS50KZ; if (K && K.unsaved) K.unsaved(); };   // құрал жұмыс істей береді, бірақ нәтижесі сақталмағанын оқушы білсін
  const store = (s) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { unsaved(); } };
  // Құрал бет ашылғанда өзін бос өрістермен сызып, put шақырады. Оқушы құралға тимей тұрып ештеңе сақталмайды: мәндер жадта (held) күтеді
  let held = {};
  const get = (k, d) => { const v = held && k in held ? held[k] : load()[k]; return v === undefined ? d : v; };
  const save = (k, v) => { const s = load(); s[k] = v; store(s); };
  const put = (k, v) => { if (held) held[k] = v; else save(k, v); };
  const touch = (e) => {
    if (!held || !e.target.closest || !e.target.closest(".mk-app[data-tool]")) return;
    const s = Object.assign(load(), held); held = null; store(s);
  };
  ["pointerdown", "keydown", "click", "input", "change"].forEach((t) => document.addEventListener(t, touch, true));
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const today = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
  const words = (t) => (String(t || "").match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) || []).length;
  const fmt = (n) => new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 0 }).format(Math.round(n));
  const me = document.currentScript && document.currentScript.src;
  const ROOT = me ? me.replace(/assets\/js\/career\.js(\?.*)?$/, "") : "../../";
  const DATA = (() => { const d = document.getElementById("mk-data"); try { return d ? JSON.parse(d.textContent) : {}; } catch (e) { return {}; } })();

  function copyBtn(btn, getText) {
    btn.addEventListener("click", () => {
      const t = getText();
      const done = () => { btn.textContent = "Көшірілді ✓"; const app = btn.closest(".mk-app"), say = app && app.nextElementSibling; if (say && say.matches("[data-say]")) say.textContent = "Көшірілді"; setTimeout(() => { btn.textContent = "Көшіру"; }, 1600); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, () => {});
      else {
        const ta = document.createElement("textarea"); ta.value = t; document.body.appendChild(ta); ta.select();
        try { document.execCommand("copy"); done(); } catch (e) { /* көшіру мүмкін емес: мәтінді қолмен белгілеуге болады */ }
        ta.remove();
      }
    });
  }
  // Басып шығару: тек берілген бөлік (CSS: body.mk-printing)
  function printOnly(node) {
    node.classList.add("mk-print-target");
    document.body.classList.add("mk-printing");
    const off = () => { document.body.classList.remove("mk-printing"); node.classList.remove("mk-print-target"); removeEventListener("afterprint", off); };
    addEventListener("afterprint", off);
    window.print();
    setTimeout(off, 1000);
  }
  // Пішіннің өрістері <-> объект (name атрибуты бойынша)
  function readForm(root) {
    const o = {};
    root.querySelectorAll("[name]").forEach((f) => { o[f.name] = f.type === "checkbox" ? f.checked : f.value; });
    return o;
  }
  function fillForm(root, o) {
    if (!o) return;
    root.querySelectorAll("[name]").forEach((f) => {
      if (!(f.name in o)) return;
      if (f.type === "checkbox") f.checked = !!o[f.name]; else f.value = o[f.name];
    });
  }
  const field = (name, label, ph, type) => type === "area"
    ? `<label class="mk-f"><span>${esc(label)}</span><textarea name="${name}" rows="3" placeholder="${esc(ph || "")}"></textarea></label>`
    // сан өрісі type="number" емес: ағылшынша интерфейсте браузер «2,2»-ні «22» деп оқиды. Үтірді де, нүктені де num() түсінеді
    : `<label class="mk-f"><span>${esc(label)}</span><input name="${name}" ${type === "number" ? 'type="text" inputmode="decimal"' : `type="${type || "text"}"`} placeholder="${esc(ph || "")}" autocomplete="off"></label>`;

  const num = (v, d) => { const x = parseFloat(String(v == null ? "" : v).replace(",", ".").replace(/[\s\u00a0₸$%]/g, "")); return isFinite(x) ? x : d; };
  const dec = (x, d) => new Intl.NumberFormat("ru-RU", { maximumFractionDigits: d === undefined ? 1 : d }).format(x);   // 1234.56 -> «1 234,6»
  const whole = (t) => t.replace(/(\d) (?=\d{3}(?!\d)|[₸%$])/g, "$1\u00a0");   // «400 000 ₸» жол соңында бөлінбейді
  const el = (h) => { const t = document.createElement("template"); t.innerHTML = h.trim(); return t.content.firstElementChild; };

  /* «Сынап көр»: құралдың шағын сынақтары. list = [[тапсырма, (күй) => орындалды ма, түйіні], ...]. Қайтарған функцияны құрал әр есептен кейін
     өз күйімен шақырады. Оқушы құралға тимейінше ештеңе белгіленбейді; орындалғаны «tries» өрісінде тек 1/0 болып сақталады. */
  function tries(root, id, list) {
    const old = (get("tries", {}) || {})[id], done = list.map((_, i) => (Array.isArray(old) && old[i] ? 1 : 0));
    const nb = (t) => whole(esc(t));
    const box = el(`<section class="mk-try" aria-label="Сынап көр"><p class="mk-try-h"><b>Сынап көр</b> <span></span></p>
      <ol>${list.map(([t, , why]) => `<li><span>${nb(t)}</span><small hidden>${nb(why)}</small></li>`).join("")}</ol><p class="mk-try-s" role="status"></p></section>`);
    const li = [...box.querySelectorAll("li")];
    let touched = false;
    const paint = () => {
      li.forEach((x, i) => { x.classList.toggle("is-ok", !!done[i]); x.querySelector("small").hidden = !done[i]; });
      box.querySelector(".mk-try-h span").textContent = `${done.filter(Boolean).length} / ${list.length}`;
    };
    ["input", "change", "click", "keydown", "pointerdown"].forEach((t) => root.addEventListener(t, () => { touched = true; }, true));
    paint();
    root.after(box);
    return (state) => {
      if (!touched) return;
      const now = [];
      list.forEach(([, f], i) => { let ok = false; if (!done[i]) try { ok = !!f(state); } catch (e) { ok = false; } if (ok) { done[i] = 1; now.push(i); } });
      if (!now.length) return;
      put("tries", { ...(get("tries", {}) || {}), [id]: done });
      paint();
      box.querySelector(".mk-try-s").textContent = done.every(Boolean) ? "Барлық сынақ орындалды ✓" : `${now[0] + 1}-сынақ орындалды ✓`;
    };
  }

  // ================================================================ 1. Дағдылар
  function toolSkills(root) {
    const sk = DATA.skills || [], W = DATA.w || {}, AC = DATA.ac || {};
    const old = get("skills", {}) || {}, saved = Object.fromEntries(sk.map(([k]) => [k, Math.min(5, Math.max(1, +old[k] || 3))]));
    root.innerHTML = `<div class="mk-grid2"><div class="mk-sk">${sk.map(([k, t]) => `<label class="mk-rng"><span>${esc(t)}</span>
      <input type="range" min="1" max="5" step="1" name="${k}" value="${saved[k] || 3}" aria-valuetext="${saved[k] || 3} / 5"><output>${saved[k] || 3}</output></label>`).join("")}</div>
      <div class="mk-out" aria-live="polite"><h3>Саған жақын академиялар</h3><ol class="mk-bars" data-o></ol><p class="mk-note" data-n></p></div></div>`;
    const draw = () => {
      const v = {};
      root.querySelectorAll("input[type=range]").forEach((r) => { v[r.name] = +r.value; r.nextElementSibling.textContent = r.value; r.setAttribute("aria-valuetext", r.value + " / 5"); });
      const rank = Object.keys(W).map((a) => {
        let s = 0, m = 0;
        for (const k in W[a]) { s += W[a][k] * (v[k] || 0); m += W[a][k] * 5; }
        return [a, Math.round(100 * s / m)];
      }).sort((x, y) => y[1] - x[1]).slice(0, 3);
      root.querySelector("[data-o]").innerHTML = rank.map(([a, p]) => `<li><a href="${ROOT}${AC[a][1]}">${esc(AC[a][0])}</a><span class="mk-bar"><i style="width:${p}%"></i></span><b>${p}%</b></li>`).join("");
      const notes = [];
      if ((v.en || 0) <= 2) notes.push(`Ағылшынды қатар күшейт: техникалық құжаттың көбі ағылшынша. <a href="${ROOT}en/index.html">English Academy</a>`);
      if ((v.team || 0) <= 2) notes.push(`Түсіндіру мен командада жұмыс та үйретіледі: <a href="c12.html">12-сабақ</a>`);
      root.querySelector("[data-n]").innerHTML = notes.join("<br>") || "Пайыз - дағдыларың академияның өзегіне қаншалықты сай екені. Бұл бағыт, үкім емес: кез келген академияны негізінен бастауға болады.";
      put("skills", v);
    };
    root.addEventListener("input", draw);
    draw();
  }

  // ================================================================ 2. 12 апталық жоспар
  function chunks(arr, n) {
    const out = [];
    for (let i = 0; i < n; i++) out.push(arr.slice(Math.floor(i * arr.length / n), Math.floor((i + 1) * arr.length / n)));
    return out;
  }
  const brief = (xs) => xs.length > 3 ? xs.slice(0, 3).join(", ") + ` және тағы ${xs.length - 3}` : xs.join(", ");
  function toolPlan(root) {
    const ac = DATA.ac || [], car = DATA.career || [];
    const saved = get("plan", {});
    root.innerHTML = `<div class="mk-row">
      <label class="mk-f"><span>Академия</span><select name="ac">${ac.map((a) => `<option value="${a.id}">${esc(a.kk)}</option>`).join("")}</select></label>
      <label class="mk-f mk-f-s"><span>Аптасына сағат</span><input name="h" type="number" min="1" max="40" value="${saved.h || 5}"></label>
      <p class="mk-f mk-f-b"><button type="button" class="btn secondary" data-print>Басып шығару</button></p></div>
      <div class="mk-plan" data-o aria-live="polite"></div>`;
    if (saved.ac) root.querySelector("[name=ac]").value = saved.ac;
    const draw = () => {
      const a = ac.find((x) => x.id === root.querySelector("[name=ac]").value) || ac[0];
      const h = Math.max(1, Math.min(40, +root.querySelector("[name=h]").value || 5));
      const slow = h < 4, span = slow ? 2 : 1;
      const steps = [];
      chunks(a.found, 3).forEach((c) => steps.push(["Негіз", brief(c)]));
      chunks(a.lab, 5).forEach((c) => steps.push(["3D зертхана", brief(c)]));
      chunks(a.deep, 2).forEach((c) => steps.push(["Тереңдету", brief(c)]));
      steps.push(["Жоба", `${a.project}: алғашқы екі қадам`]);
      steps.push(["Жоба", "соңғы екі қадам, README мен жобаның сипаттамасы (кейс-стади)"]);
      const rows = steps.map(([k, t], i) => {
        const w = span === 1 ? `${i + 1}` : `${i * 2 + 1}-${i * 2 + 2}`;
        const c = car[i] || ["", ""];
        return `<tr><th scope="row">${w}</th><td><b>${esc(k)}:</b> ${esc(t)}</td><td><a href="${c[0]}.html">${i + 1}. ${esc(c[1])}</a></td></tr>`;
      }).join("");
      root.querySelector("[data-o]").innerHTML = `<p class="mk-plan-h"><b>${esc(a.kk)}</b> · аптасына ${h} сағат · ${12 * span} апта</p>
        ${slow ? '<p class="mk-note">Аптасына 4 сағаттан аз болғанда әр кезең екі аптаға созылады: асықпай, бірақ тоқтамай.</p>' : ""}
        <div class="mk-tw" tabindex="0" role="region" aria-label="Апталық жоспар кестесі"><table class="mk-tab"><thead><tr><th scope="col">Апта</th><th scope="col">Академия</th><th scope="col">Мансап сабағы</th></tr></thead><tbody>${rows}</tbody></table></div>
        <p class="mk-note">Бастау: <a href="${ROOT}${a.href}">${esc(a.kk)}</a> · 3D зертхананың <a href="${ROOT}${a.labHref}">бірінші сабағы</a>. Әр апта өз қолыңмен жасалған бір нәрсемен аяқталсын.</p>`;
      put("plan", { ac: a.id, h });
    };
    root.addEventListener("input", draw);
    root.addEventListener("change", draw);
    root.querySelector("[data-print]").addEventListener("click", () => printOnly(root.querySelector("[data-o]")));
    draw();
  }

  // ================================================================ 3. Жоба идеясы
  const IDEA = [
    ["user", "Нақты пайдаланушысы бар", "Пайдаланушыны ата: өзің, отбасың, сыныбың да жарайды."],
    ["problem", "Мәселесі бір сөйлеммен айтылады", "Мәселені бір сөйлемге сыйғыз: кімге не қиын?"],
    ["demo", "Екі минутта көрсетуге болады", "Демоның сценарийін жаз: аштым, бастым, нәтиже көрінді."],
    ["core", "Бағытымның негізгі дағдысын қолданады", "Жобаға бағытыңның өзегін қос: backend болса - API мен дерекқор, деректер болса - талдау мен график."],
    ["mvp", "Ең шағын нұсқасы 2-4 аптада бітеді", "Мүмкіндіктерді қысқарт: MVP-ге тек үшеуі кірсін, қалғаны кейін."],
    ["own", "Коды өзімдікі, сабақтан көшірілмеген", "Сабақтағы жобаны өзгерт: өз дерегің, өз мүмкіндігің, интернеттегі сілтеме."],
  ];
  function toolIdea(root) {
    root.innerHTML = `<div class="mk-grid2"><div>${field("name", "Жобаның атауы", "Ауылдағы ауа райы")}${field("user", "Кімге", "ата-анама")}${field("problem", "Қандай мәселені шешеді", "егін суаруға ыңғайлы күнді көрсетеді")}
      <fieldset class="mk-cks"><legend>Алты белгі</legend>${IDEA.map(([k, t]) => `<label><input type="checkbox" name="ck_${k}"> ${esc(t)}</label>`).join("")}</fieldset></div>
      <div class="mk-out" aria-live="polite"><p class="mk-score" data-s></p><p class="mk-pitch" data-p></p><ul class="mk-tips" data-t></ul></div></div>`;
    fillForm(root, get("idea", null));
    const draw = () => {
      const v = readForm(root);
      const n = IDEA.filter(([k]) => v["ck_" + k]).length;   // белгілердің атауы «ck_»: «user», «problem» мәтін өрістері де бар
      const msg = n === 6 ? "Күшті идея: бастай бер." : n === 5 ? "Жақсы идея. Белгіленбеген тармақты түзетуге бола ма?" : n >= 3 ? "Әлсіз жері бар: төмендегіні түзетсең, жоба күшейеді." : "Бұл идеямен портфолио қиын болады: басқа идея ізде не төмендегіні түзет.";
      root.querySelector("[data-s]").innerHTML = `<b>${n} / 6</b> ${esc(msg)}`;
      root.querySelector("[data-p]").textContent = v.name && v.user && v.problem ? `«${v.name.trim()}» - ${v.user.trim()} үшін: ${v.problem.trim().replace(/\.$/, "")}.` : "Үш өрісті толтырсаң, мұнда жобаның бір сөйлемдік сипаттамасы шығады.";
      root.querySelector("[data-t]").innerHTML = IDEA.filter(([k]) => !v["ck_" + k]).map(([, , tip]) => `<li>${esc(tip)}</li>`).join("");
      put("idea", { ...v, score: n });
    };
    root.addEventListener("input", draw);
    draw();
  }

  // ================================================================ 4. README тексерушісі
  const README = [
    ["Атауы (# тақырып)", (t) => /^#\s+\S/m.test(t), "Бірінші жолға «# Жобаның атауы» жаз."],
    ["Бір жолдық сипаттама", (t) => t.split("\n").slice(0, 12).some((l) => l.trim().length >= 30 && !/^\s*([#!\-*>|`]|\d+\.)/.test(l)), "Атауының астына жобаның не істейтінін және кімге екенін бір сөйлеммен жаз."],
    ["Скриншот не GIF", (t) => /!\[[^\]]*\]\([^)]+\)/.test(t), "![Screenshot](docs/screenshot.png) - суретті репозиторийге қос."],
    ["Демо сілтемесі", (t) => /https?:\/\/[^\s)]+/.test(t.replace(/!\[[^\]]*\]\([^)]+\)/g, "")), "Іске қосылған нұсқаның сілтемесі: GitHub Pages, Render, т.б."],
    ["Мүмкіндіктер тізімі", (t) => /^#+.*(feature|мүмкінд|функц)/im.test(t) || (t.match(/^\s*[-*]\s+\S/gm) || []).length >= 3, "«## Features» бөлімінде 3-5 тармақ."],
    ["Қалай іске қосу (командалар)", (t) => /```/.test(t) && /(pip|npm|pnpm|yarn|python|node|docker|make|go run|cargo|gradle|mvn|flask|uvicorn)/i.test(t), "```bash блогында нақты командалар: pip install -r requirements.txt, python app.py."],
    ["Технологиялар", (t) => /(built with|tech stack|stack|technolog|технолог|құрал)/i.test(t), "«## Built with» - тіл, фреймворк, дерекқор."],
    ["Лицензия", (t) => /(licen[cs]e|лицензия)/i.test(t), "«## License» - мысалы, MIT. Лицензиясыз кодты басқалар заң жүзінде қолдана алмайды."],
    ["Автор не байланыс", (t) => /(author|contact|автор|байланыс|linkedin|@[\w-]+|[\w.+-]+@[\w-]+\.\w+)/i.test(t), "Аты-жөнің және email не профиль сілтемесі."],
  ];
  const README_BAD = "# my project\n\nthis is my project i made it for school\n\n## how to use\njust run it";
  function toolReadme(root) {
    const saved = get("readme", {});
    root.innerHTML = `<div class="mk-grid2"><div><label class="mk-f"><span>README.md мәтіні</span><textarea name="t" rows="14" spellcheck="false" placeholder="# Project name&#10;One sentence: what it does and for whom."></textarea></label>
      <p><button type="button" class="btn secondary" data-ex>Әлсіз мысалды қою</button></p></div>
      <div class="mk-out" aria-live="polite"><p class="mk-score" data-s></p><ul class="mk-res" data-r></ul></div></div>`;
    const ta = root.querySelector("textarea");
    ta.value = saved.text || "";
    const draw = () => {
      const t = ta.value;
      const res = README.map(([n, f, tip]) => [n, !!f(t), tip]);
      const k = res.filter((r) => r[1]).length;
      root.querySelector("[data-s]").innerHTML = t.trim() ? `<b>${k} / ${README.length}</b> ${k >= 7 ? "Жақсы README: бөтен адам жобаны түсінеді." : "Жетіспейтін бөлімдерді қос."}` : "Мәтінді қойсаң, тексеру бірден басталады.";
      root.querySelector("[data-r]").innerHTML = t.trim() ? res.map(([n, ok, tip]) => `<li class="${ok ? "is-ok" : "is-no"}"><b>${ok ? "✓" : "✗"} ${esc(n)}</b>${ok ? "" : `<small>${esc(tip)}</small>`}</li>`).join("") : "";
      const best = Math.max(get("readme", {}).best || 0, t.trim() ? k : 0);
      put("readme", { text: t.slice(0, 20000), last: k, best });
    };
    ta.addEventListener("input", draw);
    root.querySelector("[data-ex]").addEventListener("click", () => { ta.value = README_BAD; draw(); ta.focus(); });
    draw();
  }

  // ================================================================ 5. Кейс-стади
  const CASE = [["title", "Жобаның атауы", "Кезекшілік кестесі"], ["problem", "Мәселе: кімге не қиын болды", "Сыныпта кім қай күні кезекші екенін ешкім есте сақтамайды"],
    ["role", "Менің рөлім", "Жобаны жалғыз жасадым: бет, сервер, бот"], ["solution", "Шешім және таңдау: неге X, Y емес", "Еске салу керек болғандықтан кестенің орнына Flask пен Telegram-бот таңдадым"],
    ["result", "Нәтиже (өлшенген)", "Екі аптада кезекшілікті ұмыту 9 реттен 1 ретке түсті"], ["learned", "Не үйрендім", "Уақытты әрдайым UTC-де сақтаймын"]];
  function toolCase(root) {
    root.innerHTML = `<div class="mk-grid2"><div>${CASE.map(([k, l, ph]) => field(k, l, ph, k === "title" ? "" : "area")).join("")}${field("link", "Жобаның сілтемесі (міндетті емес)", "https://github.com/...")}</div>
      <div class="mk-out" aria-live="polite"><p class="mk-score" data-s></p><pre class="mk-pre" data-o></pre><p><button type="button" class="btn secondary" data-copy>Көшіру</button></p></div></div>`;
    fillForm(root, get("case", null));
    const md = (v) => [`## ${v.title || "Жобаның атауы"}`, "", `**Мәселе.** ${v.problem || "..."}`, "", `**Менің рөлім.** ${v.role || "..."}`, "", `**Шешім.** ${v.solution || "..."}`, "",
      `**Нәтиже.** ${v.result || "..."}`, "", `**Не үйрендім.** ${v.learned || "..."}`, ...(v.link ? ["", `Жоба: ${v.link}`] : [])].join("\n");
    const draw = () => {
      const v = readForm(root);
      const filled = CASE.filter(([k]) => (v[k] || "").trim().length >= (k === "title" ? 3 : 15)).length;   // атауы қысқа бола береді
      const notes = [];
      if (v.result && !/\d/.test(v.result)) notes.push("Нәтижеде сан жоқ: уақыт, саны не көлемі - тек өлшегеніңді жаз.");
      root.querySelector("[data-s]").innerHTML = `<b>${filled} / ${CASE.length}</b> бөлім толтырылды. ${esc(notes.join(" "))}`;
      root.querySelector("[data-o]").textContent = md(v);
      put("case", { ...v, filled });
    };
    root.addEventListener("input", draw);
    copyBtn(root.querySelector("[data-copy]"), () => md(readForm(root)));
    draw();
  }

  // ================================================================ 6. Түйіндеме
  const CVH = {
    kk: { sum: "Қысқаша", skills: "Дағдылар", lang: "Бағдарламалау тілдері", fw: "Фреймворктар", tools: "Құралдар", proj: "Жобалар", exp: "Тәжірибе", edu: "Білім", spoken: "Тілдер" },
    en: { sum: "Summary", skills: "Skills", lang: "Programming", fw: "Frameworks", tools: "Tools", proj: "Projects", exp: "Experience", edu: "Education", spoken: "Languages" },
  };
  function toolCv(root) {
    const pr = (i) => `<fieldset class="mk-pj-f"><legend>${i}-жоба</legend>${field(`p${i}n`, "Атауы", i === 1 ? "Village Weather" : "")}${field(`p${i}l`, "Сілтеме", "https://...")}${field(`p${i}b`, "Тармақтар (әр жолға біреу)", i === 1 ? "Built a Flask app that marks watering days from a 7-day forecast" : "", "area")}</fieldset>`;
    root.innerHTML = `<div class="mk-cvw"><div class="mk-cvf">
      <label class="mk-f mk-f-s"><span>Тақырыптар тілі</span><select name="hl"><option value="kk">Қазақша</option><option value="en">English</option></select></label>
      ${field("name", "Аты-жөні", "Айгерім Сейтқали")}${field("role", "Қалаған лауазым", "Junior Frontend Developer")}
      <div class="mk-row">${field("email", "Email", "name@example.com", "email")}${field("phone", "Телефон", "+7 ...")}${field("city", "Қала", "Алматы")}</div>
      <div class="mk-row">${field("gh", "GitHub", "github.com/...")}${field("li", "LinkedIn", "linkedin.com/in/...")}${field("web", "Портфолио", "")}</div>
      ${field("sum", "Қысқаша (2 сөйлем)", "", "area")}
      <div class="mk-row">${field("sl", "Бағдарламалау тілдері", "Python, JavaScript")}${field("sf", "Фреймворктар", "Flask, React")}${field("st", "Құралдар", "Git, SQL, Docker")}</div>
      ${pr(1)}${pr(2)}${pr(3)}
      ${field("exp", "Тәжірибе (міндетті емес, әр жолға біреу)", "", "area")}${field("edu", "Білім", "", "area")}${field("spk", "Тілдер", "Қазақ (ана тілі), орыс (еркін), ағылшын (B1)")}
      <p><button type="button" class="btn gold" data-print>Басып шығару / PDF</button></p></div>
      <div class="mk-cvp"><div class="mk-cv-sheet" data-o></div><ul class="mk-tips" data-w aria-live="polite"></ul></div></div>`;
    fillForm(root, get("cv", null));
    const lines = (t) => String(t || "").split("\n").map((x) => x.trim()).filter(Boolean);
    const draw = () => {
      const v = readForm(root), H = CVH[v.hl] || CVH.kk;
      const contacts = [v.email, v.phone, v.city, v.gh, v.li, v.web].filter((x) => x && x.trim()).map(esc).join(" · ");
      const projs = [1, 2, 3].filter((i) => (v[`p${i}n`] || "").trim()).map((i) => `<div class="cv-p"><p><b>${esc(v[`p${i}n`])}</b>${v[`p${i}l`] ? ` · ${esc(v[`p${i}l`])}` : ""}</p><ul>${lines(v[`p${i}b`]).map((b) => `<li>${esc(b)}</li>`).join("")}</ul></div>`).join("");
      const skills = [[H.lang, v.sl], [H.fw, v.sf], [H.tools, v.st]].filter(([, x]) => x && x.trim()).map(([k, x]) => `<p><b>${esc(k)}:</b> ${esc(x)}</p>`).join("");
      const sec = (h, body) => body ? `<h4>${esc(h)}</h4>${body}` : "";
      root.querySelector("[data-o]").innerHTML = `<h3>${esc(v.name || (v.hl === "en" ? "Your Name" : "Аты-жөні"))}</h3><p class="cv-role">${esc(v.role || "")}</p><p class="cv-c">${contacts}</p>
        ${sec(H.sum, v.sum ? `<p>${esc(v.sum)}</p>` : "")}${sec(H.skills, skills)}${sec(H.proj, projs)}
        ${sec(H.exp, lines(v.exp).length ? `<ul>${lines(v.exp).map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : "")}
        ${sec(H.edu, lines(v.edu).map((x) => `<p>${esc(x)}</p>`).join(""))}${sec(H.spoken, v.spk ? `<p>${esc(v.spk)}</p>` : "")}`;
      const warn = [];
      if (!v.name || !v.email) warn.push("Аты-жөні мен email - міндетті.");
      const np = [1, 2, 3].filter((i) => (v[`p${i}n`] || "").trim());
      if (np.length < 2) warn.push("Кемінде екі жоба қос.");
      if (np.some((i) => !(v[`p${i}l`] || "").trim())) warn.push("Әр жобаның жанында сілтеме болсын.");
      const bl = np.flatMap((i) => lines(v[`p${i}b`]));
      if (bl.length && bl.filter((b) => /\d/.test(b)).length === 0) warn.push("Тармақтардың ешқайсысында сан жоқ: 7-сабақтың формуласын қолдан.");
      if ((v.sum || "").length > 350) warn.push("«Қысқаша» 350 таңбадан ұзын: екі сөйлемге қысқарт.");
      const size = Object.values(v).join("").length;
      if (size > 3200) warn.push("Мәтін бір бетке сыймауы мүмкін: ең әлсіз тармақтарды алып таста.");
      root.querySelector("[data-w]").innerHTML = (warn.length ? warn : ["Түйіндеме толық: басып шығарып, бір бетке сыйғанын тексер."]).map((w) => `<li>${esc(w)}</li>`).join("");
      put("cv", { ...v, ok: !!(v.name && v.email && np.length >= 2) });
    };
    root.addEventListener("input", draw);
    root.addEventListener("change", draw);
    root.querySelector("[data-print]").addEventListener("click", () => printOnly(root.querySelector("[data-o]")));
    draw();
  }

  // ================================================================ 7. Тармақ тексерушісі
  const EN_STRONG = /^(built|designed|implemented|automated|reduced|improved|migrated|tested|led|created|developed|optimi[sz]ed|wrote|deployed|refactored|integrated|analy[sz]ed|cut|increased|launched|fixed|added|shipped|scaled|rebuilt|replaced|trained|taught|organi[sz]ed|configured|containeri[sz]ed)\b/i;
  const EN_WEAK = /^(responsible|helped|worked|participated|assisted|involved|was|were|i\b|my\b|tasks?\b|duties)/i;
  const KK_WEAK = /(қатыст|жауапты бол|көмектест|айналыст|жұмыс істед|міндетім)/i;
  const KK_VERB = /[а-яәғқңөұүһі]+(дым|дім|тым|тім)(?!\p{L})/iu;   // 1-жақ, өткен шақ: жасадым, жаздым, қысқарттым (\b кириллицаны әріп деп санамайды)
  function checkBullet(line) {
    const cyr = /[а-яәғқңөұүһі]/i.test(line);
    const verb = cyr ? KK_VERB.test(line) && !KK_WEAK.test(line) : EN_STRONG.test(line.trim()) && !EN_WEAK.test(line.trim());
    const num = /\d/.test(line), len = line.length >= 40 && line.length <= 200;
    const tip = !verb ? (cyr ? (KK_WEAK.test(line) ? "Әлсіз етістік: «қатыстым, жауапты болдым» орнына не істегеніңді айт: жаздым, жасадым, қысқарттым." : "Нақты әрекетті 1-жақпен аяқта: «...жаздым», «...қысқарттым».")
      : "Күшті етістіктен баста: Built, Automated, Reduced...") : !num ? "Нәтижені санмен көрсет: уақыт, саны, көлемі." : !len ? (line.length < 40 ? "Тым қысқа: не жасағаныңды және құралын қос." : "Тым ұзын: бір тармақ - бір жетістік.") : "Күшті тармақ.";
    return { verb, num, len, tip, ok: verb && num && len };
  }
  function toolBullet(root) {
    const saved = get("bullet", {});
    root.innerHTML = `<label class="mk-f"><span>Тармақтар (әр жолға біреу)</span><textarea name="t" rows="6" placeholder="Сайттың бэкендіне жауапты болдым&#10;Automated the weekly report with Python, cutting it from 2 hours to 5 minutes"></textarea></label>
      <div class="mk-out" aria-live="polite"><p class="mk-score" data-s></p><div class="mk-tw" tabindex="0" role="region" aria-label="Тармақтар кестесі"><table class="mk-tab mk-bt"><thead><tr><th scope="col">Тармақ</th><th scope="col">Етістік</th><th scope="col">Сан</th><th scope="col">Ұзындық</th><th scope="col">Кеңес</th></tr></thead><tbody data-o></tbody></table></div></div>`;
    const ta = root.querySelector("textarea");
    ta.value = saved.text || "";
    const mark = (b) => b ? '<td class="is-ok">✓</td>' : '<td class="is-no">✗</td>';
    const draw = () => {
      const ls = ta.value.split("\n").map((x) => x.trim()).filter(Boolean).slice(0, 30);
      const rs = ls.map((l) => [l, checkBullet(l)]);
      const ok = rs.filter(([, r]) => r.ok).length;
      root.querySelector("[data-s]").innerHTML = ls.length ? `<b>${ok} / ${ls.length}</b> тармақ күшті.` : "Тармақтарыңды жаз: тексеру бірден басталады.";
      root.querySelector("[data-o]").innerHTML = rs.map(([l, r]) => `<tr><td>${esc(l)}</td>${mark(r.verb)}${mark(r.num)}${mark(r.len)}<td>${esc(r.tip)}</td></tr>`).join("");
      put("bullet", { text: ta.value.slice(0, 6000), strong: ok, total: ls.length });
    };
    ta.addEventListener("input", draw);
    draw();
  }

  // ================================================================ 8. Ілеспе хат және өтінімдер кестесі
  const STATUS = ["Жіберілді", "Сұхбатқа шақырды", "Ұсыныс алдым", "Бас тартты"];
  function toolApps(root) {
    root.innerHTML = `<h3>Ілеспе хат</h3><div class="mk-grid2"><div>
      <label class="mk-f mk-f-s"><span>Тілі</span><select name="lg"><option value="kk">Қазақша</option><option value="en">English</option></select></label>
      ${field("co", "Компания", "Дала Логистика")}${field("ro", "Лауазым", "Junior Data Analyst")}${field("fact", "Неге осы компания: нақты дерек", "Маршрут дерегін ашық API-мен беретініңізді блогтарыңыздан оқыдым.", "area")}
      ${field("proj", "Не әкелесің: жоба және нәтиже", "Деректер академиясында 12 000 жазбалық журналдан апталық есеп жасадым: екі сағаттық жұмыс бес минутқа қысқарды.", "area")}${field("nm", "Атың", "Дәулет")}</div>
      <div class="mk-out" aria-live="polite"><p class="mk-score" data-s></p><pre class="mk-pre" data-o></pre><p><button type="button" class="btn secondary" data-copy>Көшіру</button></p></div></div>
      <h3>Өтінімдер кестесі</h3>
      <form class="mk-row mk-appf" data-add><label class="mk-f"><span>Компания</span><input name="c" required autocomplete="off"></label><label class="mk-f"><span>Лауазым</span><input name="r" autocomplete="off"></label>
        <label class="mk-f mk-f-s"><span>Күні</span><input name="d" type="date"></label><p class="mk-f mk-f-b"><button class="btn gold" type="submit">Қосу</button></p></form>
      <p class="mk-score" data-sum aria-live="polite"></p><div class="mk-tw" tabindex="0" role="region" aria-label="Өтінімдер кестесі"><table class="mk-tab"><thead><tr><th scope="col">Компания</th><th scope="col">Лауазым</th><th scope="col">Күні</th><th scope="col">Кезең</th><th scope="col"><span class="mk-sr">Әрекет</span></th></tr></thead><tbody data-apps></tbody></table></div>`;
    const lf = root.querySelector(".mk-grid2");
    fillForm(lf, get("letter", null));
    const letter = (v) => v.lg === "en"
      ? `Hello,\n\nI'm applying for the ${v.ro || "[role]"} position at ${v.co || "[company]"}. ${v.fact || ""}\n\n${v.proj || ""}\n\nI'd be glad to talk in a short interview at any time.\n\nBest regards,\n${v.nm || ""}`.replace(/\n{3,}/g, "\n\n")
      : `Сәлеметсіз бе!\n\n${v.co || "[компания]"} компаниясындағы ${v.ro || "[лауазым]"} лауазымына өтінім беріп отырмын. ${v.fact || ""}\n\n${v.proj || ""}\n\nҚысқа сұхбатқа кез келген уақытта дайынмын.\n\nҚұрметпен,\n${v.nm || ""}`.replace(/\n{3,}/g, "\n\n");
    const drawL = () => {
      const v = readForm(lf), t = letter(v), n = words(t);
      root.querySelector("[data-o]").textContent = t;
      root.querySelector("[data-s]").innerHTML = `<b>${n}</b> сөз. ${n > 200 ? "200 сөзден ұзын: қысқарт." : "Ұзындығы жақсы."}${v.fact && v.fact.trim().length < 25 ? " Компания туралы дерек нақтырақ болсын." : ""}`;
      put("letter", v);
    };
    lf.addEventListener("input", drawL);
    lf.addEventListener("change", drawL);
    copyBtn(root.querySelector("[data-copy]"), () => letter(readForm(lf)));
    const form = root.querySelector("[data-add]");
    form.querySelector("[name=d]").value = today();
    const drawA = () => {
      const apps = get("apps", []);
      const old = (d) => (Date.now() - new Date(d).getTime()) / 864e5 > 7;
      root.querySelector("[data-apps]").innerHTML = apps.map((a, i) => `<tr><td>${esc(a.c)}${a.s === STATUS[0] && old(a.d) ? ' <span class="mk-badge">еске салу уақыты</span>' : ""}</td><td>${esc(a.r)}</td><td>${esc(a.d)}</td>
        <td><select data-st="${i}" aria-label="${esc(a.c)}: кезең">${STATUS.map((s) => `<option${s === a.s ? " selected" : ""}>${s}</option>`).join("")}</select></td><td><button type="button" class="mk-x" data-del="${i}" aria-label="${esc(a.c)}: өшіру">×</button></td></tr>`).join("");
      const cnt = STATUS.map((s) => [s, apps.filter((a) => a.s === s).length]).filter(([, n]) => n);
      root.querySelector("[data-sum]").textContent = apps.length ? `Барлығы ${apps.length}: ` + cnt.map(([s, n]) => `${s.toLowerCase()} - ${n}`).join(", ") + "." : "Әзірге өтінім жоқ. Біріншісін қос.";
    };
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const v = readForm(form);
      if (!v.c.trim()) return;
      const apps = get("apps", []);
      apps.unshift({ c: v.c.trim().slice(0, 80), r: v.r.trim().slice(0, 80), d: v.d || today(), s: STATUS[0] });
      put("apps", apps.slice(0, 200));
      form.querySelector("[name=c]").value = ""; form.querySelector("[name=r]").value = "";
      drawA();
      form.querySelector("[name=c]").focus();
    });
    root.querySelector("[data-apps]").addEventListener("change", (e) => {
      const i = e.target.getAttribute("data-st"); if (i == null) return;
      const apps = get("apps", []); if (apps[i]) { apps[i].s = e.target.value; put("apps", apps); drawA(); }
    });
    root.querySelector("[data-apps]").addEventListener("click", (e) => {
      const i = e.target.getAttribute("data-del"); if (i == null) return;
      const apps = get("apps", []); apps.splice(+i, 1); put("apps", apps); drawA();
    });
    drawL(); drawA();
  }

  // ================================================================ 9. STAR
  const KK_I = /[а-яәғқңөұүһі]+(дым|дім|тым|тім|мын|мін|пын|пін)(?!\p{L})/giu, KK_WE = /[а-яәғқңөұүһі]+(дық|дік|тық|тік|мыз|міз|пыз|піз)(?!\p{L})/giu;
  function toolStar(root) {
    const qs = DATA.q || [];
    root.innerHTML = `<div class="mk-grid2"><div><label class="mk-f"><span>Сұрақ</span><select name="q">${qs.map((q) => `<option>${esc(q)}</option>`).join("")}</select></label>
      ${field("s", "S - Жағдай (1-2 сөйлем)", "", "area")}${field("t", "T - Менің міндетім", "", "area")}${field("a", "A - Не істедім (ең ұзын бөлік)", "", "area")}${field("r", "R - Нәтиже және сабақ", "", "area")}
      <p><button type="button" class="btn gold" data-save>Жауапты сақтау</button> <span class="mk-msg" data-m aria-live="polite"></span></p></div>
      <div class="mk-out" aria-live="polite"><div class="mk-star" data-bar aria-hidden="true"><i class="s"></i><i class="t"></i><i class="a"></i><i class="r"></i></div><p class="mk-score" data-s></p><ul class="mk-tips" data-t></ul>
      <h3>Сақталған жауаптар</h3><ol class="mk-saved" data-l></ol></div></div>`;
    const f = root.querySelector(".mk-grid2 > div");
    const draw = () => {
      const v = readForm(f), w = { s: words(v.s), t: words(v.t), a: words(v.a), r: words(v.r) }, tot = w.s + w.t + w.a + w.r;
      root.querySelectorAll("[data-bar] i").forEach((i) => { i.style.flexGrow = tot ? w[i.className] : 1; });
      const tips = [];
      if (tot) {
        if (tot < 80) tips.push("Жауап әлі қысқа: сұхбатта бір әңгіме шамамен 1,5-2 минут (150-250 сөз) болады.");
        if (w.a < tot * 0.4) tips.push("Әрекет бөлігі қысқа: жауаптың жартысынан көбі сенің не істегенің болсын.");
        if (w.s + w.t > tot * 0.35) tips.push("Жағдай мен міндет ұзын: 1-2 сөйлемге қысқарт.");
        if (v.r && !/\d/.test(v.r)) tips.push("Нәтижеде сан жоқ: не өзгергенін өлше.");
        if (!v.r.trim()) tips.push("Нәтижесіз жауап толық емес.");
        const iN = ((v.a || "").match(KK_I) || []).length + ((v.a || "").match(/\bI\b/g) || []).length;
        const weN = ((v.a || "").match(KK_WE) || []).length + ((v.a || "").match(/\bwe\b/gi) || []).length;
        if (weN > iN) tips.push("Әрекетте «біз» көп: өз үлесіңді «мен» деп айт.");
      }
      const sec = Math.round(tot / 130 * 60);
      root.querySelector("[data-s]").innerHTML = tot ? `<b>${tot}</b> сөз, айтуға шамамен ${Math.floor(sec / 60)} мин ${sec % 60} с. Әрекеттің үлесі: ${Math.round(100 * w.a / tot)}%.` : "Төрт бөлікті жаз: жолақ әр бөліктің үлесін көрсетеді.";
      root.querySelector("[data-t]").innerHTML = (tot && !tips.length ? ["Құрылымы жақсы: енді дауыстап, уақыт өлшеп айтып көр."] : tips).map((x) => `<li>${esc(x)}</li>`).join("");
    };
    const list = () => {
      const st = get("star", []);
      root.querySelector("[data-l]").innerHTML = st.length ? st.map((x, i) => `<li><b>${esc(x.q)}</b> <small>${esc(x.at)}</small> <button type="button" class="mk-link" data-open="${i}">Ашу</button> <button type="button" class="mk-x" data-del="${i}" aria-label="Өшіру">×</button></li>`).join("") : "<li class=\"mk-empty\">Әзірге жоқ. Сұхбатқа 5-6 әңгіме дайындаған дұрыс.</li>";
    };
    f.addEventListener("input", draw);
    root.querySelector("[data-save]").addEventListener("click", () => {
      const v = readForm(f);
      const m = root.querySelector("[data-m]");
      if (!v.a.trim() || !v.r.trim()) { m.textContent = "Әрекет пен нәтижені толтыр."; return; }
      const st = get("star", []);
      st.unshift({ q: v.q, s: v.s, t: v.t, a: v.a, r: v.r, at: today() });
      put("star", st.slice(0, 12));
      m.textContent = "Сақталды ✓";
      list();
    });
    root.querySelector("[data-l]").addEventListener("click", (e) => {
      const st = get("star", []);
      const o = e.target.getAttribute("data-open"), d = e.target.getAttribute("data-del");
      if (o != null && st[o]) { fillForm(f, st[o]); draw(); f.querySelector("[name=a]").focus(); }
      if (d != null) { st.splice(+d, 1); put("star", st); list(); }
    });
    draw(); list();
  }

  // ================================================================ 10. Сұхбат тренажері
  function toolInterview(root) {
    const cats = DATA.cats || {};
    const all = Object.keys(cats).flatMap((c) => cats[c].map(([q, pts]) => ({ c, q, pts })));
    root.innerHTML = `<div class="mk-row"><label class="mk-f"><span>Санат</span><select name="c"><option value="">Барлық санат</option>${Object.keys(cats).map((c) => `<option>${esc(c)}</option>`).join("")}</select></label>
      <p class="mk-f mk-f-b"><button type="button" class="btn gold" data-next>Сұрақ алу</button></p></div>
      <div class="mk-iv" data-card hidden><p class="mk-iv-c" data-cat></p><p class="mk-iv-q" data-q></p>
        <p class="mk-timer"><span data-tm>2:00</span> <button type="button" class="btn secondary" data-done>Жауап бердім</button></p>
        <div data-eval hidden><h3>Жақсы жауапта</h3><ul class="mk-tips" data-pts></ul>
          <fieldset class="mk-rate"><legend>Өзіңді бағала (1 - әлсіз, 4 - күшті)</legend>${["Құрылым", "Дәлдік және мысал", "Түсініктілік"].map((k, i) => `<p><span>${k}</span>${[1, 2, 3, 4].map((n) => `<label><input type="radio" name="r${i}" value="${n}"> ${n}</label>`).join("")}</p>`).join("")}</fieldset>
          <p><button type="button" class="btn gold" data-save>Сақтау</button> <span class="mk-msg" data-m aria-live="polite"></span></p></div></div>
      <p class="mk-score" data-st aria-live="polite"></p><ul class="mk-tips" data-weak></ul>`;
    let cur = null, timer = null, left = 120;
    const tm = root.querySelector("[data-tm]");
    const stop = () => { if (timer) clearInterval(timer); timer = null; };
    const stats = () => {
      const iv = get("iv", []);
      if (!iv.length) { root.querySelector("[data-st]").textContent = "Әзірге жаттығу жоқ. Бес жаттығудан кейін өтінімге дайын пакеттің тармағы белгіленеді."; root.querySelector("[data-weak]").innerHTML = ""; return; }
      const avg = iv.reduce((s, x) => s + x.sc, 0) / iv.length;
      root.querySelector("[data-st]").innerHTML = `<b>${iv.length}</b> жаттығу, орташа баға <b>${avg.toFixed(1).replace(".", ",")} / 12</b>.`;
      const last = {};
      iv.forEach((x) => { if (!(x.q in last)) last[x.q] = x.sc; });
      const weak = Object.keys(last).filter((q) => last[q] <= 6).slice(0, 3);
      root.querySelector("[data-weak]").innerHTML = weak.map((q) => `<li>Қайталау керек: ${esc(q)}</li>`).join("");
    };
    root.querySelector("[data-next]").addEventListener("click", () => {
      const c = root.querySelector("[name=c]").value;
      const pool = all.filter((x) => !c || x.c === c);
      const iv = get("iv", []), last = {};
      iv.forEach((x) => { if (!(x.q in last)) last[x.q] = x.sc; });
      // алдымен соңғы бағасы төмен сұрақ, сосын әлі берілмегені, сосын кез келгені
      const weak = pool.filter((x) => x.q in last && last[x.q] <= 6 && (!cur || x.q !== cur.q));
      const fresh = pool.filter((x) => !(x.q in last));
      const from = weak.length ? weak : fresh.length ? fresh : pool;
      cur = from[Math.floor(Math.random() * from.length)];
      root.querySelector("[data-card]").hidden = false;
      root.querySelector("[data-cat]").textContent = cur.c;
      root.querySelector("[data-q]").textContent = cur.q;
      root.querySelector("[data-eval]").hidden = true;
      root.querySelector("[data-pts]").innerHTML = cur.pts.map((p) => `<li>${esc(p)}</li>`).join("");
      root.querySelectorAll(".mk-rate input").forEach((i) => { i.checked = false; });
      root.querySelector("[data-m]").textContent = "";
      stop(); left = 120; tm.textContent = "2:00"; tm.classList.remove("is-over");
      timer = setInterval(() => {
        left--;
        tm.textContent = `${left < 0 ? "-" : ""}${Math.floor(Math.abs(left) / 60)}:${String(Math.abs(left) % 60).padStart(2, "0")}`;
        if (left === 0) tm.classList.add("is-over");
      }, 1000);
      root.querySelector("[data-q]").focus && root.querySelector("[data-q]").setAttribute("tabindex", "-1");
      root.querySelector("[data-q]").focus();
    });
    root.querySelector("[data-done]").addEventListener("click", () => { stop(); root.querySelector("[data-eval]").hidden = false; });
    root.querySelector("[data-save]").addEventListener("click", () => {
      const r = [0, 1, 2].map((i) => +((root.querySelector(`.mk-rate input[name=r${i}]:checked`) || {}).value || 0));
      const m = root.querySelector("[data-m]");
      if (r.some((x) => !x)) { m.textContent = "Үш өлшемнің бәрін бағала."; return; }
      const iv = get("iv", []);
      iv.unshift({ q: cur.q, c: cur.c, sc: r[0] + r[1] + r[2], at: today() });
      put("iv", iv.slice(0, 300));
      m.textContent = "Сақталды ✓ Келесі сұраққа өт.";
      stats();
    });
    stats();
  }

  // ================================================================ 11. Баға мен мерзім
  function toolRate(root) {
    const saved = get("rate", {});
    root.innerHTML = `<div class="mk-grid2"><div><h3>Сағаттық мөлшерлеме</h3>
      <div class="mk-row">${field("inc", "Айлық қалаған табыс, ₸", "", "number")}${field("exp", "Айлық шығын, ₸ (интернет, құрал)", "", "number")}</div>
      <div class="mk-row">${field("hw", "Ақы төленетін сағат аптасына", "20", "number")}${field("tax", "Салық және төлемдер, %", "өз режиміңе сай", "number")}</div>
      <h3>Жобаны бағалау</h3><div data-rows></div><p><button type="button" class="btn secondary" data-add>Тапсырма қосу</button></p>
      <div class="mk-row">${field("buf", "Қор, %", "25", "number")}${field("pre", "Алдын ала төлем, %", "50", "number")}</div></div>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-h></p><p class="mk-note" data-hn></p><p class="mk-big" data-p></p><pre class="mk-pre" data-o></pre><p><button type="button" class="btn secondary" data-copy>Көшіру</button></p></div></div>`;
    const rows = root.querySelector("[data-rows]");
    const addRow = (t, h) => {
      const d = document.createElement("div"); d.className = "mk-row mk-task";
      d.innerHTML = `<label class="mk-f"><span>Тапсырма</span><input data-tt value="${esc(t || "")}" autocomplete="off"></label><label class="mk-f mk-f-s"><span>Сағат</span><input data-th type="number" min="0" step="0.5" value="${esc(h || "")}"></label><button type="button" class="mk-x" aria-label="Тапсырманы өшіру">×</button>`;
      rows.appendChild(d);
    };
    (saved.tasks && saved.tasks.length ? saved.tasks : [["Құрылым мен мәтінді келісу", 3], ["Бет жасау", 6], ["Телефонға бейімдеу", 4]]).forEach(([t, h]) => addRow(t, h));
    fillForm(root.querySelector(".mk-grid2 > div"), saved);
    const val = (n, d) => { const v = num(root.querySelector(`[name=${n}]`).value, d); return v >= 0 ? v : d; };
    let summary = "";
    const draw = () => {
      const inc = val("inc", 0), exp = val("exp", 0), hw = val("hw", 20) || 20, tax = Math.min(val("tax", 0), 90), buf = val("buf", 25), pre = Math.min(val("pre", 50), 100);
      const monthH = hw * 52 / 12;
      const rate = inc > 0 ? (inc + exp) / (1 - tax / 100) / monthH : 0;
      const tasks = [...rows.querySelectorAll(".mk-task")].map((r) => [r.querySelector("[data-tt]").value.trim(), parseFloat(r.querySelector("[data-th]").value) || 0]).filter(([t, h]) => t || h);
      const base = tasks.reduce((s, [, h]) => s + h, 0), total = base * (1 + buf / 100), price = total * rate;
      root.querySelector("[data-h]").innerHTML = rate ? `<b>${fmt(rate)} ₸</b> / сағат` : "Айлық табысты енгіз";
      root.querySelector("[data-hn]").textContent = rate ? `Айына шамамен ${fmt(monthH)} ақылы сағат. Салық пайызын тіркеу түріңе сай ресми дереккөзден тексер.` : "";
      root.querySelector("[data-p]").innerHTML = base ? `<b>${fmt(total)} сағ</b> (${fmt(base)} + ${buf}% қор)${rate ? ` · <b>${fmt(price)} ₸</b>` : ""}` : "";
      summary = base ? ["Жұмыс:", ...tasks.map(([t, h]) => `- ${t || "тапсырма"}: ${h} сағ`), `Барлығы, қормен: ≈${fmt(total)} сағ.`,
        ...(rate ? [`Бағасы: ${fmt(price)} ₸.`, `Төлем: ${pre}% алдын ала (${fmt(price * pre / 100)} ₸), қалғаны тапсырғанда.`] : []),
        "Шартқа кірмейтін қосымша тілек бөлек бағаланады."].join("\n") : "";
      root.querySelector("[data-o]").textContent = summary;
      put("rate", { ...readForm(root.querySelector(".mk-grid2 > div")), tasks });
    };
    root.addEventListener("input", draw);
    root.querySelector("[data-add]").addEventListener("click", () => { addRow("", ""); rows.lastChild.querySelector("input").focus(); });
    rows.addEventListener("click", (e) => { if (e.target.classList.contains("mk-x")) { e.target.parentNode.remove(); draw(); } });
    copyBtn(root.querySelector("[data-copy]"), () => summary);
    draw();
  }

  // ================================================================ 12. Командалық ағылшын
  // Үлгі: {k} - өрістің мәні; {k?иә|жоқ} - өріс толтырылса «иә» бөлігі (ішінде {k} болуы мүмкін), әйтпесе «жоқ»
  function fill(t, v) {
    let out = "", i = 0;
    while (i < t.length) {
      if (t[i] !== "{") { out += t[i++]; continue; }
      let j = i + 1, depth = 1;
      while (j < t.length && depth) { if (t[j] === "{") depth++; else if (t[j] === "}") depth--; j++; }
      const inner = t.slice(i + 1, j - 1), q = inner.indexOf("?");
      if (q < 0) out += (v[inner] || "").trim();
      else {
        const key = inner.slice(0, q), rest = inner.slice(q + 1);
        let d = 0, bar = -1;
        for (let k = 0; k < rest.length; k++) { if (rest[k] === "{") d++; else if (rest[k] === "}") d--; else if (rest[k] === "|" && !d) { bar = k; break; } }
        const yes = bar < 0 ? rest : rest.slice(0, bar), no = bar < 0 ? "" : rest.slice(bar + 1);
        out += fill((v[key] || "").trim() ? yes : no, v);
      }
      i = j;
    }
    return out.replace(/\.\./g, ".").replace(/ +\n/g, "\n").trim();
  }
  function toolPhrases(root) {
    const ph = DATA.ph || [];
    root.innerHTML = `<label class="mk-f mk-f-s"><span>Жағдай</span><select name="k">${ph.map(([k, n]) => `<option value="${k}">${esc(n)}</option>`).join("")}</select></label>
      <div class="mk-grid2"><div data-f></div><div class="mk-out" aria-live="polite"><pre class="mk-pre" lang="en" data-o></pre><p class="mk-note" data-x></p><p><button type="button" class="btn secondary" data-copy>Көшіру</button></p></div></div>`;
    const sel = root.querySelector("[name=k]"), box = root.querySelector("[data-f]");
    const cur = () => ph.find((p) => p[0] === sel.value) || ph[0];
    const form = () => {
      const p = cur();
      box.innerHTML = p[2].map(([k, l, ex]) => `<label class="mk-f"><span>${esc(l)}</span><input name="${k}" lang="en" placeholder="${esc(ex)}" autocomplete="off"></label>`).join("");
      draw();
    };
    const vals = () => {
      const p = cur(), v = {};
      p[2].forEach(([k, , ex]) => { const f = box.querySelector(`[name=${k}]`); v[k] = f && f.value.trim() ? f.value.trim() : ex; });
      return v;
    };
    const draw = () => {
      const p = cur();
      root.querySelector("[data-o]").textContent = fill(p[3], vals());
      root.querySelector("[data-x]").textContent = p[4];
    };
    sel.addEventListener("change", form);
    box.addEventListener("input", draw);
    copyBtn(root.querySelector("[data-copy]"), () => fill(cur()[3], vals()));
    form();
  }

  const TOOLS = { skills: toolSkills, plan: toolPlan, idea: toolIdea, readme: toolReadme, case: toolCase, cv: toolCv, bullet: toolBullet,
    apps: toolApps, star: toolStar, interview: toolInterview, rate: toolRate, phrases: toolPhrases };

  // ================================================================ қате кеткен сұрақ: fmt.m[кілт] = {box, due, n}
  // Кілт - bank.js-тегі сұрақтың кілті (ao-wings-exam.js pool()), сондықтан ол review.html-де нақты сұрақ болып қайта келеді. Мәтін де, таңдаған жауап та жазылмайды.
  const isObj = (v) => !!v && typeof v === "object" && !Array.isArray(v);
  const hash = (t) => { let x = 2166136261; for (const c of t) x = Math.imul(x ^ c.charCodeAt(0), 16777619); x ^= x >>> 15; x = Math.imul(x, 2246822507); return (x ^ x >>> 13) >>> 0; };
  const qkey = (lid, t, s) => `${lid}.${t}${hash(String(s).replace(/\u00a0/g, " ")).toString(36)}`;
  const day = (n) => { const d = new Date(Date.now() + n * 864e5); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
  /** ao-wings-exam.js missed()-пен бірдей: қате - ертең, мерзімінде дұрыс - 3 күннен кейін, екінші дұрыс - жабылды (box 3 қалады: екі құрылғы біріккенде қате қайта тірілмейді). */
  function missed(m, k, good) {
    const c = isObj(m[k]) ? m[k] : {}, box = +c.box || 0, n = (+c.n || 0) + 1;
    if (!good) m[k] = { box: 1, due: day(1), n };
    else if (box && box < 3 && !(c.due > day(0))) m[k] = { box: box + 1, due: day(box > 1 ? 0 : 3), n };
    else return false;
    return true;
  }
  const seen = new Set();   // осы бетте жауабы ашылған сұрақтар: орнына қайта берілмейді
  /** Жауапты есепке алу: t - сұрақтың түрі (b тест, q қолдану, f тұжырым, t ұғым), s - мәтіні (ұғымда - id-і). */
  function note(t, s, good) {
    const art = document.querySelector("[data-mk-lesson]");
    if (!art) return;
    const k = qkey(art.getAttribute("data-mk-lesson"), t, s), all = load();
    seen.add(k);
    if (!isObj(all.fmt)) all.fmt = {};
    const m = isObj(all.fmt.m) ? all.fmt.m : {};
    if (missed(m, k, good)) { all.fmt.m = m; store(all); }
  }
  const mix = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  /** Қате кеткен сұрақтың орнына берілетін сұрақтар: беттегі wg-data-дан, сол сабақ туралы. [{t, s, q, o: [[мәтін, дұрыс па, түсіндірме]]}].
      Алдымен қолдану сұрақтары, сосын тұжырымдар мен ұғымдар кезектесіп. Тұжырымда дұрысы біреу ғана екені facts-тегі белгіден шығады, ұғымда - анықтамасынан. */
  function spares(D) {
    const yes = mix(D.facts.filter((f) => f[1])), no = mix(D.facts.filter((f) => !f[1])), F = [], T = [];
    for (let odd = 1; ; odd ^= 1) {   // «қайсысы рас?» пен «қайсысы жалған?» кезектеседі
      const one = odd ? yes : no, two = odd ? no : yes;
      if (!one.length || two.length < 2) break;
      const x = one.pop();
      F.push({ t: "f", s: x[0], q: odd ? "Қай тұжырым рас?" : "Қай тұжырым жалған?", o: mix([x, two.pop(), two.pop()]).map((f) => [f[0], f === x, f[2]]) });
    }
    mix(D.terms).forEach((x) => {
      const o = mix(D.terms.filter((y) => y[4] !== x[4] && y[2] !== x[2])).slice(0, 3);
      if (o.length > 1) T.push({ t: "t", s: `${D.id}-${x[4]}`, q: `«${x[0]}» нені білдіреді?`, o: mix([x, ...o]).map((y) => [y[2], y === x, y === x ? (x[3] ? `Мысалы: ${x[3]}` : "") : `Бұл - «${y[0]}» ұғымының анықтамасы.`]) });
    });
    const Q = mix(D.quiz).map(([q, o, r, w]) => { const l = o.map((x, i) => [x, i === r, w[i]]); return { t: "q", s: q, q, o: o.every((x) => /^[\d\s\u00a0.,:%₸+−-]+$/.test(x)) ? l : mix(l) }; });
    const rest = [];
    while (F.length || T.length) rest.push(...[F.shift(), T.shift()].filter(Boolean));
    return [...Q, ...rest];
  }

  // ================================================================ сабақ: тест пен тізім
  const lessons = () => { const l = get("lessons"); return isObj(l) ? l : {}; };   // бүлінген жазба бетті тоқтатпайды
  function lessonState(id) { const s = lessons()[id]; return isObj(s) ? { ...s, ck: Array.isArray(s.ck) ? s.ck : [] } : {}; }
  function setLesson(id, patch) {
    const ls = lessons();
    ls[id] = { ...(isObj(ls[id]) ? ls[id] : {}), ...patch }; save("lessons", ls);
    document.dispatchEvent(new CustomEvent("ao17:lesson", { detail: { id } }));   // сабақ жолағы (main.js) мен киіз үй сақинасы (ao-wings.js) жаңарады
  }
  function initLesson(art) {
    const id = art.getAttribute("data-mk-lesson");
    const stEl = art.querySelector("[data-mk-state]");
    const ck = [...art.querySelectorAll(".mk-cl input[data-ck]")];
    const showState = () => {
      const s = lessonState(id), n = (s.ck || []).length;
      stEl.textContent = (s.quiz ? "Сабақтың тесті тапсырылды ✓" : "Тест әлі тапсырылмаған") + ` · Тізім: ${n} / ${ck.length}`;
      stEl.classList.toggle("is-done", !!s.quiz);
    };
    const s0 = lessonState(id);
    ck.forEach((c) => { c.checked = (s0.ck || []).includes(+c.getAttribute("data-ck")); });
    art.querySelector(".mk-cl") && art.querySelector(".mk-cl").addEventListener("change", () => {
      setLesson(id, { ck: ck.filter((c) => c.checked).map((c) => +c.getAttribute("data-ck")) });
      showState();
    });
    const form = art.querySelector("[data-mk-quiz]");
    if (form) initTest(form, id, showState);
    showState();
  }

  /** Сабақ тесті. Бірінші толық әрекет - төрт сұрақ: бәрі дұрыс болса, сабақ аяқталды. Қате кетсе, дұрысы түсіндірмесімен ашылады, бірақ жауабы көрінген
      сұрақ енді есептелмейді: орнына сол сабақтың басқа сұрағы шығады, соның бәрі дұрыс болғанда сабақ аяқталады. wg-data жоқ бетте сол төрт сұрақ қайта шешіледі. */
  function initTest(form, id, showState) {
    let D = null;
    try { D = JSON.parse(document.getElementById("wg-data").textContent); } catch (e) { /* форматы жоқ сабақ */ }
    const base = [...form.querySelectorAll(".mk-q")], res = form.querySelector("[data-mk-qres]"), N = base.length, ask = new Map(), next = D && [D.quiz, D.facts, D.terms, D.base].every(Array.isArray) ? spares(D) : null;
    const tell = el('<p class="mk-again" tabindex="-1"></p>');
    let live = base, tries = 0, passed = false;
    if (next) base.forEach((q, i) => ask.set(q, { t: "b", s: (D.base[i] || [""])[0] }));
    const picked = (q) => q.querySelector("input:checked"), right = (q) => q.querySelector(`input[value="${q.getAttribute("data-a")}"]`).closest(".mk-opt");
    const dot = (s) => (/[.!?]$/.test(s) ? s : s + ".");

    function mark(q) {
      const pick = picked(q), good = !!pick && pick.value === q.getAttribute("data-a"), why = q.querySelector(".mk-why"), x = ask.get(q);
      q.classList.toggle("is-ok", good);
      q.classList.toggle("is-bad", !!pick && !good);
      why.hidden = !pick;
      // wg-data жоқ бетте дұрыс нұсқа бірінші қатеде ашылмайды: түсіндірмені оқып, өзің табасың; екінші толық әрекеттен кейін көрсетіледі
      q.querySelectorAll(".mk-opt").forEach((o) => o.classList.toggle("is-right", !!pick && (good || !!x || tries > 1) && o === right(q)));
      if (x) {
        const r = +q.getAttribute("data-a"), w = x.o ? x.o[r][2] : why.textContent, mine = x.o && !good ? ` ${esc(x.o[+pick.value][2])}` : "";
        why.innerHTML = good ? `<b>Дұрыс.</b> ${esc(w)}` : `${mine ? `<b>Бұл нұсқа емес.</b>${mine} <br>` : ""}<b>Дұрысы: ${esc(dot(right(q).textContent.trim()))}</b> ${esc(w)}`;
        note(x.t, x.s, good);
      }
      return good;
    }
    // Жаңа сұрақ сол қалыпта, қате кеткен сұрақтың дәл астында; одан бұрынғысы жиналады
    function swap(q) {
      let i = next.findIndex((x) => !seen.has(qkey(D.id, x.t, x.s)));
      if (i < 0) {   // қор түгел өтілді: қайта басталады, бірақ қазір ғана көргені бірден келмейді
        const now = live.map((p) => ask.get(p)).map((x) => qkey(D.id, x.t, x.s));
        seen.clear(); next.push(...spares(D).filter((x) => !now.includes(qkey(D.id, x.t, x.s)))); i = 0;
      }
      const x = next.splice(i, 1)[0], no = q.querySelector(".mk-qn").textContent, name = `q${no}-${tries}`;
      const f = el(`<fieldset class="mk-q is-new" data-a="${x.o.findIndex((o) => o[1])}"><legend><span class="mk-qn">${no}</span> <span><small>Жаңа сұрақ</small>${esc(x.q)}</span></legend>${x.o.map((o, j) => `<label class="mk-opt"><input type="radio" name="${name}" value="${j}"> <span>${esc(o[0])}</span></label>`).join("")}<p class="mk-why" hidden></p></fieldset>`);
      ask.set(f, x); ask.get(q).f = f;
      if (q.matches(".is-new")) q.querySelector("legend small").textContent = "Қате кеткен сұрақ";
      base.concat([...form.querySelectorAll(".is-new")]).forEach((p) => { if ((ask.get(p) || {}).f === q) p.hidden = true; });
      q.after(f);
      return f;
    }
    // Бетті жаңартса не ертең қайтып келсе де, жауабы ашылған сұрақ (fmt.m-де әлі түзетілмегені) есептелмейді: орнында бірден жаңасы тұрады
    const M = (load().fmt || {}).m, open = (k) => isObj(M) && isObj(M[k]) && [1, 2].includes(M[k].box);
    if (next && !lessonState(id).quiz) {
      Object.keys(isObj(M) ? M : {}).filter((k) => k.startsWith(id + ".") && open(k)).forEach((k) => seen.add(k));
      live = base.map((q) => { if (!open(qkey(id, "b", ask.get(q).s))) return q; const f = swap(q); q.disabled = q.hidden = true; return f; });
      const was = live.filter((q) => !base.includes(q));
      if (was.length) { tell.textContent = `Өткен жолы қате кеткен ${was.length > 1 ? "сұрақтардың" : "сұрақтың"} орнына жаңа сұрақ берілді.`; was[0].before(tell); }
    }

    // Жауапсыз сұрақ туралы хабар ескірмейді: әр жауаптан кейін саны азаяды, бәрі белгіленсе - батырмаға шақырады
    const left = (n) => { res.textContent = tell.textContent = n ? `Жауапсыз сұрақ: ${n}. Бәріне жауап берсең, бірге тексереміз.` : "Бәріне жауап бердің. Енді «Тексеру» батырмасын бас."; };
    form.addEventListener("change", () => { if (/^Жауапсыз/.test(tell.textContent)) left(live.filter((q) => !picked(q)).length); });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (passed) return;
      const empty = live.filter((q) => !picked(q));
      if (next && empty.length) {   // толық емес жауап тексерілмейді: әйтпесе дұрысын бір-бірлеп байқап табуға болады
        left(empty.length);   // нәтиже жолы телефонда төменгі мәзірдің астында қалады: себебі сұрақтың үстінде де тұрады
        empty[0].before(tell);
        tell.scrollIntoView({ block: "start" });
        empty[0].querySelector("input").focus({ preventScroll: true });
        return;
      }
      if (!empty.length) tries++;
      const bad = live.filter((q) => !mark(q)), ok = N - bad.length;
      if (!bad.length) {
        const s = lessonState(id), K = window.CS50KZ;
        setLesson(id, { quiz: true, at: today(), t: s.t || Date.now() });   // t - алғаш тапсырылған уақыты (мұғалім журналы, assets/js/ao-acad.js)
        if (!s.quiz && K && K.bump) K.bump("trainer", 1);   // бүгінгі әрекет: сабақ тесті алғаш тапсырылғанда бір рет
        res.textContent = tries > 1 && next ? `${live.length > 1 ? "Жаңа сұрақтардың бәрі дұрыс" : "Жаңа сұрақтың жауабы дұрыс"}. Сабақ аяқталды ✓` : `${ok} / ${N} дұрыс. Сабақ аяқталды ✓`;
        if (next) {
          passed = true; tell.remove();
          form.querySelectorAll(".mk-q").forEach((q) => { q.disabled = true; });
          const qa = res.closest(".mk-qa"), top = document.querySelector(".wg-ring .wg-top");
          if (tries > 1) qa.after(el('<p class="mk-later">Қате кеткен сұрақтар ертең <a href="review.html">карточкаларды қайталау</a> бетінде қайта келеді.</p>'));
          qa.classList.add("is-won");
          qa.querySelector("button").hidden = true;
          qa.prepend(el(`<b tabindex="-1">${top ? `<svg viewBox="36 36 48 48" aria-hidden="true">${top.outerHTML}</svg>` : ""}Шаңырақ ${s.quiz ? "орнында" : "көтерілді"}!</b>`));
          qa.firstChild.focus({ preventScroll: true });
          qa.scrollIntoView({ block: "start" });   // астындағы «Келесі сабақ» та экранға сыяды
        }
      } else if (next) {
        bad.forEach((q) => { q.disabled = true; });
        live.filter((q) => !bad.includes(q)).forEach((q) => { q.disabled = true; });
        live = bad.map(swap);
        res.textContent = `${ok} / ${N} дұрыс. Жаңа сұрақ: ${bad.length}.`;
        tell.textContent = `${ok} / ${N} дұрыс. ` + (bad.length > 1 ? `Қате кеткен ${bad.length} сұрақтың дұрыс жауабы ашылды. Түсіндірмесін оқы да, әрқайсысының астындағы жаңа сұраққа жауап бер: бәрі дұрыс болса, тест өтеді.`
          : "Қате кеткен сұрақтың дұрыс жауабы ашылды. Түсіндірмесін оқы да, астындағы жаңа сұраққа жауап бер: дұрыс болса, тест өтеді.");
        bad[0].before(tell);
        tell.scrollIntoView({ block: "start" });
        tell.focus({ preventScroll: true });
      } else res.textContent = `${ok} / ${N} дұрыс.` + (empty.length ? ` Жауапсыз сұрақ: ${empty.length}.` : " Түсіндірмені оқып, қайта байқап көр.");
      showState();
    });
  }

  // ================================================================ академия беті: прогресс және пакет
  const PACK = Object.assign({}, window.AO17SkillPack || {}, {
    cv: (s) => !!(s.cv && s.cv.ok),
    readme: (s) => ((s.readme || {}).best || 0) >= 7,
    case: (s) => ((s.case || {}).filled || 0) >= 6,
    star: (s) => (s.star || []).length >= 3,
    iv: (s) => (s.iv || []).length >= 5,
    apps: (s) => (s.apps || []).length >= 5,
  });
  function initHome(art) {
    const s = load(), ls = s.lessons || {};
    const items = [...art.querySelectorAll("[data-mk-lid]")];
    let done = 0, started = 0;
    items.forEach((a) => {
      const st = ls[a.getAttribute("data-mk-lid")] || {};
      if (st.quiz) { done++; a.classList.add("is-done"); a.querySelector(".mk-done").textContent = " · аяқталды ✓"; }
      else if ((st.ck || []).length) { started++; a.classList.add("is-started"); }
    });
    const pr = art.querySelector("[data-mk-prog]");
    if (pr && (done || started)) pr.textContent = `Сенің прогресің: ${done} / ${items.length} сабақ аяқталды` + (started ? `, ${started} басталды.` : ".");
    const pk = [...art.querySelectorAll("[data-pack]")];
    let n = 0;
    pk.forEach((li) => {
      const ok = PACK[li.getAttribute("data-pack")] && PACK[li.getAttribute("data-pack")](s);
      li.classList.toggle("is-done", !!ok);
      if (ok) n++;
    });
    const pn = art.querySelector("[data-mk-pack]");
    if (pn) pn.textContent = `${n} / ${pk.length} дайын` + (n === pk.length ? `: ${pn.dataset.done || "өтінім беруге болады"} ✓` : "");
  }

  // Басқа академиялардың құралдарына ортақ көмекшілер (business.js: (root, h) => ...)
  const H = { get, put, esc, field, readForm, fillForm, copyBtn, printOnly, words, fmt, num, dec, tries, today, ROOT, DATA, KEY };
  /* Пернетақта мен экран оқығышына ортақ көмек: 20 академияның әр құралы оны init()-те өзі алады, құралдың өз кодында ештеңе керек емес.
     1. Фокус. Құрал тізімін қайта сызғанда басылған батырма жоғалады да, фокус бет басына түсіп қалады. Сонда ол өз орнына қайтады: жылжыған
        жолдың сол батырмасына, өшірілсе - келесі жолдың батырмасына, тізім бос болса - «қосу» батырмасына. Фокусты құрал өзі берсе, тиіспейміз.
     2. Нәтиже. Панель әр таңбадан кейін түгел оқылмайды: aria-live оның өзінен алынады, ал өзгеріс басылған соң 0,7 секундтан кейін
        тек өзгерген жолдар (алдымен негізгі сан мен хабар) бір қысқа role="status" жолымен айтылады. */
  const FOC = "button,select,textarea,input,summary,a[href],[tabindex]", can = (e) => !e.disabled && e.tabIndex >= 0 && !!e.getClientRects().length;
  function assist(root) {
    const say = el('<p class="sr-only" role="status" data-say></p>'), LIVE = "[data-live]", KEYS = ".mk-big,.mk-score,.mk-msg,.mk-qres,[data-msg]";
    let last = null, base = null, timer = 0, click = false, hot = null, ptr = false;
    root.after(say);
    // ---- фокус
    const kind = (c) => { const t = c.textContent.trim(); return [c.tagName, c.type, [...c.attributes].map((a) => a.name).filter((n) => n.startsWith("data-")), c.classList.contains("mk-x"), t.length < 3 ? t.replace(/\d/g, "") : ""].join("|"); };
    const peers = (k) => [...root.querySelectorAll(FOC)].filter((c) => kind(c) === k);
    const rowOf = (c, all) => { let r = c; while (all.length > 1 && r.parentElement !== root && all.filter((x) => r.parentElement.contains(x)).length === 1) r = r.parentElement; return r; };
    const sig = (r) => r.textContent.trim().replace(/^\d+/, "") + [...r.querySelectorAll("input,select,textarea")].map((f) => "|" + f.value).join("");
    const mark = (e) => {
      const c = e.target.closest && e.target.closest(FOC);
      if (!c || !root.contains(c)) { last = null; return; }
      const k = kind(c), all = peers(k), up = [];
      for (let p = c.parentElement; p && root.contains(p); p = p.parentElement) up.push(p);
      last = { c, k, n: all.length, i: all.indexOf(c), s: c.tagName === "BUTTON" ? sig(rowOf(c, all)) : "", up, del: /өшір|алып таста/i.test((c.getAttribute("aria-label") || "") + c.textContent) };
    };
    const refocus = () => {
      const a = document.activeElement;
      if (!last || (last.c.isConnected && can(last.c)) || (a && a !== document.body && a !== last.c)) return;
      const { k, n, s, up, del } = last, all = peers(k);
      let i = Math.min(last.i, all.length - 1);
      if (s && all.length === n) all.map((x, j) => [Math.abs(j - last.i), j]).sort((x, y) => x[0] - y[0]).some(([, j]) => sig(rowOf(all[j], all)) === s && ((i = j), true));
      let t = all[i];
      if (t && !can(t)) t = [...t.parentElement.querySelectorAll("button")].find((b) => can(b) && s) || all.slice(i).find(can) || all.find(can);   // шеткі жолда «жоғары» өшулі: қасындағы «төмен»
      if (!t && del) t = [...root.querySelectorAll("button")].find((b) => can(b) && /қосу|^\s*\+/i.test(b.textContent));
      if (ptr && !(t && t.tagName === "BUTTON")) return;   // тінтуір мен саусақ: экран пернетақтасы өзі ашылмайды, бет секірмейді
      if (!t) { const p = up.find((x) => x.isConnected && x.textContent.trim()) || root; t = [...p.querySelectorAll(FOC)].find(can) || p; if (t === p) p.tabIndex = -1; }
      t.focus({ preventScroll: true });
      const r = t.getBoundingClientRect();
      if (!ptr && (r.top < 70 || r.bottom > innerHeight - 90)) t.scrollIntoView({ block: "center" });
      if (document.activeElement === t) mark({ target: t });
    };
    // ---- сан: құрал шығарған сома мен пайыз тар экранда ортасынан бөлінбейді
    const glue = (n) => {
      if (n.nodeType === 3) { const p = n.parentElement; if (p && /\d /.test(n.data) && !p.closest("pre,code,option,textarea,style")) { const t = whole(n.data); if (t !== n.data) n.data = t; } } else n.childNodes.forEach(glue);
    };
    // ---- нәтиже
    const strip = () => root.querySelectorAll('[aria-live="polite"]').forEach((x) => { x.removeAttribute("aria-live"); x.setAttribute("data-live", ""); });
    const lines = () => {
      const out = [];
      root.querySelectorAll(LIVE).forEach((x) => {
        if (x.parentElement.closest(LIVE) && root.contains(x.parentElement.closest(LIVE))) return;
        const L = [...x.querySelectorAll("p,li,tr,pre,h3,h4,dt,dd")].filter((q) => !q.querySelector("p,li,tr,pre"));
        (L.length ? L : [x]).forEach((q) => {
          if (!q.getClientRects().length) return;
          const c = q.cloneNode(true);
          c.querySelectorAll("button,svg,canvas,[aria-hidden=true]").forEach((b) => b.remove());
          c.querySelectorAll("td,th,b,br,small,span").forEach((b) => b.after(" "));
          (q.tagName === "PRE" ? c.textContent.split("\n") : [c.textContent]).forEach((t) => { t = t.replace(/\s+/g, " ").replace(/ ([,.;:!?])/g, "$1").replace(/(\d) %/g, "$1%").trim(); if (t) out.push([t, q.matches(KEYS) ? 0 : q.tagName === "TR" ? 2 : 1, q]); });
        });
      });
      return out;
    };
    const tell = () => {
      timer = 0;
      const now = lines(), old = new Set(base.map((x) => x[0]));
      let ch = now.filter((x) => !old.has(x[0]));
      if (!ch.length && hot) ch = now.filter((x) => x[2] === hot || hot.contains(x[2])).slice(0, 1);   // сол жауап қайта берілді: хабарын қайталаймыз
      base = now; click = false; hot = null;
      if (!ch.length) return;
      let t = "";
      ch.sort((x, y) => x[1] - y[1]).some((x) => { if (t && t.length + x[0].length > 160) return true; t += (t ? (/[.,!?:;]$/.test(t) ? " " : ". ") : "") + x[0]; return false; });
      if (t.length > 220) t = t.slice(0, 220).replace(/\s\S*$/, "") + "...";
      say.textContent = ""; say.textContent = t;
    };
    const later = () => { clearTimeout(timer); timer = setTimeout(tell, 700); };
    const act = (e) => { if (!base) base = lines(); if (e.type === "pointerdown") ptr = true; else if (e.type === "keydown") ptr = false; if (e.type !== "pointerdown") mark(e); if (e.type === "input" && timer) later(); if (e.type === "click") { click = true; hot = null; } else if (e.type === "input") click = false; };
    strip();
    glue(root);
    root.querySelectorAll("output").forEach((o) => o.setAttribute("aria-live", "off"));   // жүгірткі мәнін өзі айтады
    root.querySelectorAll("pre.mk-pre:not([tabindex])").forEach((x) => { x.tabIndex = 0; x.setAttribute("role", "group"); x.setAttribute("aria-label", "Дайын мәтін"); });   // биік мәтін өз ішінде жылжиды: пернетақтамен де оқылсын
    ["focusin", "pointerdown", "keydown", "click", "change", "input"].forEach((t) => root.addEventListener(t, act, true));
    ["focusin", "pointerdown"].forEach((t) => document.addEventListener(t, (e) => { if (!root.contains(e.target)) last = null; }, true));
    const mo = new MutationObserver((ms) => {
      strip();
      ms.forEach((m) => { if (m.type === "characterData") glue(m.target); else m.addedNodes.forEach(glue); });
      mo.takeRecords();
      refocus();
      if (!base) return;   // оқушы құралға әлі тимеді
      const m = ms.filter((x) => x.attributeName !== "disabled").map((x) => (x.target.closest ? x.target : x.target.parentElement)).find((x) => x && x.closest(LIVE));
      if (!m) return;
      if (click && m.matches(KEYS)) hot = m;
      later();
    });
    mo.observe(root, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["disabled", "hidden"] });
  }

  function init() {
    Object.assign(TOOLS, window.AO17SkillTools || {});
    document.querySelectorAll(".mk-app[data-tool]").forEach((root) => {
      const f = TOOLS[root.getAttribute("data-tool")];
      if (f) { try { f(root, H); setTimeout(() => assist(root)); } catch (e) { root.innerHTML = '<p class="mk-nojs">Құрал ашылмады: бетті жаңартып көр.</p>'; if (window.console) console.error(e); } }
    });
    const art = document.querySelector("[data-mk-lesson]");
    if (art) initLesson(art);
    const home = document.querySelector(".mk-home");
    if (home) initHome(home);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
  window.AO17Career = { checkBullet, fill, note, missed, qkey, spares, PACK };   // тесттер мен басқа беттер үшін (PACK - ao-wings.js: «Құрал» қанаты)
})();
