/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* Дағды академияларының қозғалтқышы (tools/academy/skillacad.py): Мансап академиясы, Бизнес мектебі. Тест, тізім, прогресс, пакет;
   Мансап академиясының 12 құралы осында, басқа академиялардың құралдары өз файлында (business.js) window.AO17SkillTools-қа тіркеледі,
   ал пакет ережелері window.AO17SkillPack-қа. Кілт беттің data-mk-key атрибутынан (әдепкі «ao17:career»).
   Мансап академиясы (tools/academy/career.py): сабақтың тесті мен тізімі, 12 интерактив құрал, академия бетіндегі прогресс
   және «Өтінімге дайын пакет». Барлық дерек осы құрылғыда: localStorage «ao17:career» = {lessons: {c01: {quiz, ck, at}}, skills, plan,
   idea, readme, case, cv, bullet, letter, apps, star, star_now, iv, rate, phrases, tries}. Ешқандай мәтін ешқайда жіберілмейді: жабық платформаға кірген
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
  const minus = (s) => s.replace(/^-(?=0(?:,0+)?$)/, "").replace(/^-/, "−");   // нағыз минус: «-5» емес, «−5»; «-0» жоқ
  const fmt = (n) => minus(new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 0 }).format(Math.round(n)));
  const me = document.currentScript && document.currentScript.src;
  const ROOT = me ? me.replace(/assets\/js\/career\.js(\?.*)?$/, "") : "../../";
  const DATA = (() => { const d = document.getElementById("mk-data"); try { return d ? JSON.parse(d.textContent) : {}; } catch (e) { return {}; } })();

  function copyBtn(btn, getText) {
    const own = btn.textContent;
    btn.addEventListener("click", () => {
      const t = getText();
      const done = () => { btn.textContent = "Көшірілді ✓"; const app = btn.closest(".mk-app"), say = app && app.nextElementSibling; if (say && say.matches("[data-say]")) say.textContent = "Көшірілді"; setTimeout(() => { btn.textContent = own; }, 1600); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, () => {});
      else {
        const ta = document.createElement("textarea"); ta.value = t; document.body.appendChild(ta); ta.select();
        try { document.execCommand("copy"); done(); } catch (e) { /* көшіру мүмкін емес: мәтінді қолмен белгілеуге болады */ }
        ta.remove();
      }
    });
  }
  /* Басып шығару: тек берілген бөліктің көшірмесі басылады, беттің қалғаны орын алмайды (CSS: body.mk-printing). Қалғанын көрінбейтін етіп қана
     қойса, оның орны сақталып, PDF соңына бос беттер қосылады. */
  function printOnly(node) {
    const art = node.closest(".mk"), box = document.createElement("div"), copy = node.cloneNode(true), old = node.querySelectorAll("input,select,textarea");
    copy.querySelectorAll("input,select,textarea").forEach((f, i) => { f.removeAttribute("name"); if (f.type === "checkbox" || f.type === "radio") f.checked = old[i].checked; else f.value = old[i].value; });
    document.querySelectorAll(".mk-solo").forEach((x) => x.remove());
    box.className = "mk mk-solo";
    box.style.cssText = (art && art.style.cssText) || "";
    copy.classList.add("mk-print-target");
    box.append(copy);
    document.body.append(box);
    document.body.classList.add("mk-printing");
    const off = () => { removeEventListener("afterprint", off); document.body.classList.remove("mk-printing"); box.remove(); };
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
    if (!o || typeof o !== "object") return;   // бүлінген жазба құралды тоқтатпайды
    root.querySelectorAll("[name]").forEach((f) => {
      if (!(f.name in o)) return;
      if (f.type === "checkbox") f.checked = !!o[f.name]; else f.value = o[f.name];
    });
  }
  const field = (name, label, ph, type) => type === "area"
    ? `<label class="mk-f"><span>${esc(label)}</span><textarea name="${name}" rows="3" placeholder="${esc(ph || "")}"></textarea></label>`
    // сан өрісі type="number" емес: ағылшынша интерфейсте браузер «2,2»-ні «22» деп оқиды. Үтірді де, нүктені де num() түсінеді
    : `<label class="mk-f"><span>${esc(label)}</span><input name="${name}" ${type === "number" ? 'type="text" inputmode="decimal"' : `type="${type || "text"}"`} placeholder="${esc(ph || "")}" autocomplete="off"></label>`;

  const num = (v, d) => { const x = parseFloat(String(v == null ? "" : v).replace("−", "-").replace(",", ".").replace(/[\s\u00a0₸$%]/g, "")); return isFinite(x) ? x : d; };
  const dec = (x, d) => minus(new Intl.NumberFormat("ru-RU", { maximumFractionDigits: d === undefined ? 1 : d }).format(x));   // 1234.56 -> «1 234,6»
  const whole = (t) => t.replace(/(\d) (?=\d{3}(?!\d)|[₸%$]|(?:мс|с|мин|px|мм|см|км|м|кг|г|Гц|кГц|МГц|КБ|МБ|ГБ|ТБ)(?![\p{L}\d]))/gu, "$1\u00a0");   // «400 000 ₸» пен «15 с» жол соңында бөлінбейді
  const el = (h) => { const t = document.createElement("template"); t.innerHTML = h.trim(); return t.content.firstElementChild; };

  /* «Сынап көр»: құралдың шағын сынақтары. list = [[тапсырма, (күй) => орындалды ма, түйіні], ...]. Қайтарған функцияны құрал әр есептен кейін
     өз күйімен шақырады. Оқушы құралға тимейінше ештеңе белгіленбейді; орындалғаны «tries» өрісінде тек 1/0 болып сақталады.
     Аралық күй саналмайды: «2000» жолындағы «2» не сырғып бара жатқан жүгірткі 0,9 секунд тоқтағанда не өрістен шыққанда ғана қаралады; қате сан тұрған өріс те. */
  function tries(root, id, list) {
    const old = (get("tries", {}) || {})[id], done = list.map((_, i) => (Array.isArray(old) && old[i] ? 1 : 0));
    const nb = (t) => whole(esc(t)).replace(/\d[\d\u00a0,.]*[₸%$]?-\p{L}+/gu, '<span class="mk-nb">$&</span>');   // «150 000 ₸-ден», «15%-дан» сызықшасынан бөлінбейді
    const box = el(`<section class="mk-try" aria-label="Сынап көр"><p class="mk-try-h"><b>Сынап көр</b> <span></span></p>
      <ol>${list.map(([t, , why]) => `<li><span>${nb(t)}</span><small hidden>${nb(why)}</small></li>`).join("")}</ol><p class="mk-try-s" role="status"></p></section>`);
    const li = [...box.querySelectorAll("li")];
    let touched = false, moving = false, keyed = false, at = 0, wait = null, timer = 0, from = null;
    const paint = () => {
      li.forEach((x, i) => { x.classList.toggle("is-ok", !!done[i]); x.querySelector("small").hidden = !done[i]; });
      box.querySelector(".mk-try-h span").textContent = `${done.filter(Boolean).length} / ${list.length}`;
    };
    ["input", "change", "click", "keydown", "pointerdown"].forEach((t) => root.addEventListener(t, () => { touched = true; if (t === "keydown") keyed = true; else if (t === "pointerdown") keyed = false; }, true));
    root.addEventListener("input", (e) => {
      const f = e.target, k = e.inputType || "";
      if (f !== from) flush();   // басқа өріске көшті: алдыңғысы біткен
      from = f;
      moving = f.type === "range" || f.type === "color" || /^(insertCompositionText|deleteContent)/.test(k) || (k === "insertText" && (e.data || "").length < 2);
      at = performance.now();
    }, true);
    const flush = () => { clearTimeout(timer); const w = wait; wait = null; if (w) check(w[0]); };
    ["change", "click"].forEach((t) => root.addEventListener(t, (e) => {
      if (keyed && t === "change" && e.target.type === "range") return;   // бағыттауышпен әр қадам «change» береді: ол да аралық күй
      moving = false; if (wait) setTimeout(flush, 0);
    }, true));
    addEventListener("pagehide", flush);
    paint();
    root.after(box);
    return (state) => {
      if (!touched) return;
      clearTimeout(timer); wait = [state];
      if (moving) timer = setTimeout(flush, Math.max(0, 900 - (performance.now() - at))); else queueMicrotask(flush);   // құрал сызып болған соң: қате өрістің белгісі де жаңарған
    };
    function check(state) {
      if ([...root.querySelectorAll('input[inputmode][aria-invalid="true"]')].some((f) => f.value.trim())) return;
      const now = [];
      list.forEach(([, f], i) => { let ok = false; if (!done[i]) try { ok = !!f(state); } catch (e) { ok = false; } if (ok) { done[i] = 1; now.push(i); } });
      if (!now.length) return;
      put("tries", { ...(get("tries", {}) || {}), [id]: done });
      paint();
      document.dispatchEvent(new CustomEvent("ao17:tried"));   // «Құрал» қанаты (ao-wings.js)
      box.querySelector(".mk-try-s").textContent = done.every(Boolean) ? "Барлық сынақ орындалды ✓" : `${now.map((i) => i + 1).join(", ")}-сынақ орындалды ✓`;
    }
  }

  // ================================================================ 12 құралдың ортақ бөліктері
  const LI = (xs) => xs.map((x) => `<li>${esc(x)}</li>`).join("");
  const CYR = /[а-яәғқңөұүһі]/i;
  // Құрылғыдағы жазба бүлінсе де (басқа түрдегі мән), құрал ашылады: мәтін, сан не белгі емес өріс пен жол алынып тасталады
  const obj = (k) => { const v = get(k, null); return isObj(v) ? v : {}; };
  const flat = (k) => Object.fromEntries(Object.entries(obj(k)).filter(([, v]) => ["string", "number", "boolean"].includes(typeof v)));
  const arr = (k) => { const v = get(k, []); return Array.isArray(v) ? v.filter(isObj) : []; };
  // «Өз мәтінің бе?»: сөздерінің кемінде жартысы мысалда жоқ. Мысалдың бір әрпін өзгерту сынақты орындамайды
  const novel = (t, ...ex) => { const W = (x) => x.toLowerCase().match(/[\p{L}\p{N}]+/gu) || [], w = W(t), o = new Set(W(ex.join(" "))); return w.length > 0 && w.filter((x) => !o.has(x)).length * 2 >= w.length; };
  const clock = (n) => { const x = Math.round(n), m = Math.floor(x / 60); return (m ? `${m}\u00a0мин ` : "") + (x % 60 || !m ? `${x % 60}\u00a0с` : ""); };   // 50 -> «50 с», 75 -> «1 мин 15 с»
  const dmy = (d) => /^\d{4}-\d\d-\d\d$/.test(d || "") ? d.split("-").reverse().join(".") : String(d || "");
  // «Python 3», «HTML5», «UTF-8», «11-сынып» пен «2024 жылы» нәтиже емес: өлшенген сан іздегенде олар саналмайды
  const bare = (t) => String(t || "").replace(/(^|[^\p{L}\d])(?:Python|HTML|CSS|ES|Java|PHP|C\+\+|Vue|Angular|Django|Bootstrap|Node(?:\.js)?|Windows|Android|iOS)\s?\d+(?:\.\d+)*/giu, "$1 ")
    .replace(/(^|\D)(?:19|20)\d\d(?:\s*[-–]\s*(?:19|20)\d\d)?(?=\s*(?:оқу\s+)?(?:ж\.|жыл))/giu, "$1 ").replace(/\d+(?:-\s?сынып|(?:st|nd|rd|th)[\s-]grade)/giu, " ").replace(/\b(in|since) (?:19|20)\d\d(?!\d)/gi, "$1");
  const nums = (t) => [...bare(t).matchAll(/(?:^|[^\p{L}\d-]|[^\p{L}]-)(\d+(?:[.,]\d+|[\s\u00a0]\d{3}(?!\d))*)/gu)].map((m) => m[1].replace(/\s/g, ""));
  const hasNum = (t) => nums(t).length > 0;
  // «сайтым», «ботым» - зат есім, етістік емес: -тым/-тім жалғауын іздегенде алып тасталады
  const noNouns = (t) => String(t || "").replace(/(^|[^\p{L}])(?:бот|сайт|скрипт|чат|макет|клиент|проект|аккаунт|пакет|документ|формат|сертификат|эксперимент|студент|контакт|мақсат|міндет|уақыт|қабілет|құжат|сұхбат|хат|бет|сурет|қызмет|ақпарат|интернет|элемент|объект|агент|талант|байт|код|метод|жад|слайд)(?:ым|ім)(?=$|[^\p{L}])/giu, "$1 ");
  // Өрістің өзін тексеру: қатесі экран оқығышына да белгіленеді, ондай сан тұрғанда «Сынап көр» есептелмейді (h.tries)
  function limF(f, ...a) {
    const out = a[5], n = out.length, x = lim(f.value, ...a);
    if (out.length > n) f.setAttribute("aria-invalid", "true"); else f.removeAttribute("aria-invalid");
    return x;
  }
  // Сан өрісі: қате не шектен тыс мән үнсіз ауыстырылмайды, out тізіміне хабар түседі. money - «400.000» пен «400,000» мыңдық деп оқылады
  function lim(raw, lo, hi, def, name, unit, out, money) {
    let t = String(raw == null ? "" : raw).trim();
    if (!t) return def;
    if (money) t = t.replace(/[.,](?=\d{3}(?:\D|$))/g, "");
    t = t.replace(/\s*(?:₸|тг|теңге|%|сағат|сағ)\.?$/iu, "").replace(/\s/g, "").replace("−", "-").replace(",", ".");
    const x = /^-?(?:\d+\.?\d*|\.\d+)$/.test(t) ? +t : NaN;   // «5-6» мен «1e5» үнсіз 5 пен 1 болып оқылмайды
    if (!isFinite(x)) { out.push(`${name}: тек санмен жаз. Әзірге есепте ${dec(def)}${unit}.`); return def; }
    if (x < lo || x > hi) { const y = x < lo ? lo : hi; out.push(`${name}: ${dec(lo)}-${dec(hi)} аралығында болсын. Әзірге есепте ${dec(y)}${unit}.`); return y; }
    return x;
  }
  /* Мысал батырмасы. Мысал оқушының мәтінін өшірмейді: қайта басса, өз мәтіні оралады. Тиіспеген мысал оқушының жұмысы болып
     сақталмайды; оқушының бұрынғы мәтіні тұрса, мысалдың өзгергені де сақталмайды. */
  const EX_BTN = (t) => `<p><button type="button" class="btn secondary" data-ex>${t}</button> <span class="mk-msg" data-exm></span></p>`;
  function sample(root, form, ex, label) {
    const btn = root.querySelector("[data-ex]"), msg = root.querySelector("[data-exm]"), off = btn.textContent;
    const blank = {};
    form.querySelectorAll("[name]").forEach((f) => { if (f.tagName !== "SELECT") blank[f.name] = f.type === "checkbox" ? false : f.type === "range" ? "3" : ""; });
    const has = (v) => Object.keys(blank).some((k) => typeof v[k] === "string" ? v[k].trim() !== blank[k] : v[k] !== blank[k]);
    let other = { ...blank, ...ex }, on = false;
    const pure = () => { const v = readForm(form); return on && Object.keys(ex).every((k) => v[k] === ex[k]); };
    btn.addEventListener("click", () => {
      const cur = readForm(form);
      fillForm(form, other); other = cur; on = !on;
      btn.textContent = !on ? off : has(cur) ? label || "Өз мәтініме қайту" : "Мысалды алып тастау";
      msg.textContent = on && has(cur) ? "Бұл мысал сақталмайды, өз мәтінің орнында." : "";
      form.dispatchEvent(new Event("input", { bubbles: true }));
    });
    return { on: () => on, pure, keep: () => !on || (!pure() && !has(other)) };
  }

  // ================================================================ 1. Дағдылар
  const SK_EX = { code: "4", algo: "3", math: "3", data: "3", sys: "1", visual: "5", en: "3", team: "5" };   // сабақтағы Әйгерім
  function toolSkills(root) {
    const sk = DATA.skills || [], W = DATA.w || {}, AC = DATA.ac || {};
    const old = get("skills", {}) || {}, saved = Object.fromEntries(sk.map(([k]) => [k, Math.min(5, Math.max(1, Math.round(+old[k]) || 3))]));
    const short = Object.fromEntries(sk.map(([k, t]) => [k, t.split(":")[0]]));
    root.innerHTML = `<div class="mk-grid2"><div><div class="mk-sk">${sk.map(([k, t]) => `<label class="mk-rng"><span>${esc(t)}</span>
      <input type="range" min="1" max="5" step="1" name="${k}" value="${saved[k]}" aria-valuetext="${saved[k]} / 5"><output>${saved[k]}</output></label>`).join("")}</div>${EX_BTN("Әйгерімнің мысалы")}</div>
      <div class="mk-out" aria-live="polite"><h3>Саған жақын академиялар</h3><ol class="mk-bars" data-o></ol><p class="mk-note" data-n></p></div></div>`;
    const smp = sample(root, root.querySelector(".mk-sk"), SK_EX, "Өз бағалауыма қайту");
    const tried = tries(root, "skills", [
      ["Бағдарламалауды 2-ден асырмай, Деректер академиясын бірінші орынға шығар.", (x) => x.v.code <= 2 && x.top === "data", "Академияны бір дағды емес, оның өзек дағдылары анықтайды: бағдарламалаудан әлсіз адамға да жақын бағыт бар."],
      ["Бәрін 3-те қалдырып, бір ғана дағдыны көтер: екі академия қатар 80%-ға жетсін.", (x) => x.vals.filter((n) => n !== 3).length === 1 && Object.values(x.p).filter((n) => n >= 79.99).length >= 2, "Бір дағды бірнеше рөлдің өзегі бола алады, сондықтан көрші бағытқа ауысу оңай."],
      ["Екі дағдыны 5-ке, қалған алтауын 1-ге қойып, бір академияны 80%-дан асыр.", (x) => x.vals.filter((n) => n === 5).length === 2 && x.vals.filter((n) => n === 1).length === 6 && Object.values(x.p).some((n) => n > 80.01), "Бәрі орташа болғанда әр академия 50% алған еді. Терең екі дағды бір бағытты алға шығарды."],
    ]);
    const draw = () => {
      const v = {};
      root.querySelectorAll("input[type=range]").forEach((r) => { v[r.name] = +r.value; r.nextElementSibling.textContent = r.value; r.setAttribute("aria-valuetext", r.value + " / 5"); });
      const p = {};   // 1 - «мүлде жоқ», сондықтан 0%, ал 5 - 100%
      for (const a in W) { let s = 0, m = 0; for (const k in W[a]) { s += W[a][k] * ((v[k] || 1) - 1); m += W[a][k] * 4; } p[a] = 100 * s / m; }
      const rank = Object.keys(W).sort((x, y) => p[y] - p[x]), a = rank[0], alone = p[a] - p[rank[1]] > 0.01;
      root.querySelector("[data-o]").innerHTML = rank.slice(0, 3).map((x) => `<li><a href="${ROOT}${AC[x][1]}">${esc(AC[x][0])}</a><span class="mk-bar"><i style="width:${Math.round(p[x])}%"></i></span><b>${Math.round(p[x])}%</b></li>`).join("");
      const vals = Object.values(v), notes = [];
      if (vals.every((x) => x === vals[0])) notes.push("Барлық баға бірдей, сондықтан тізім әлі ештеңе айтпайды. Күшті жағыңды 4-5-ке, әлсізін 1-2-ге жылжыт не Әйгерімнің мысалын аш.");
      else if (!alone) notes.push("Бірінші орынды бірнеше академия тең бөлісіп тұр. Қай жұмыс қызығырақ болса, соның дағдыларын қайтадан адал бағала.");
      else {
        const ks = Object.keys(W[a]), by = (f) => ks.slice().sort((x, y) => f(y) - f(x))[0], up = by((k) => W[a][k] * (v[k] - 1)), gap = by((k) => W[a][k] * (5 - v[k]));
        notes.push(`${esc(AC[a][0])} алда. Оған ең көп үлес қосқан дағды: «${esc(short[up])}».${v[gap] >= 5 ? "" : gap === up ? " Оны 5-ке жеткізсең, пайызың бұдан да өседі." : ` Пайызын ең көп өсіретіні: «${esc(short[gap])}».`}`);
      }
      if ((v.en || 0) <= 2) notes.push(`Ағылшынды қатар күшейт: техникалық құжаттың көбі ағылшынша. <a href="${ROOT}en/index.html">English Academy</a>`);
      if ((v.team || 0) <= 2) notes.push(`Түсіндіру мен командада жұмыс та үйретіледі: <a href="c12.html">12-сабақ</a>`);
      notes.push("Пайыз дағдыларыңның академия өзегіне қаншалықты сай екенін көрсетеді. Бұл - бағыт қана: кез келген академияны негізінен бастауға болады.");
      root.querySelector("[data-n]").innerHTML = notes.join("<br>");
      if (smp.keep()) put("skills", v);
      tried({ v, vals, p, top: alone ? a : "" });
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
    const saved = get("plan", {}) || {};
    root.innerHTML = `<div class="mk-row">
      <label class="mk-f"><span>Академия</span><select name="ac">${ac.map((a) => `<option value="${a.id}">${esc(a.kk)}</option>`).join("")}</select></label>
      <label class="mk-f mk-f-s"><span>Аптасына сағат</span><input name="h" type="text" inputmode="decimal" autocomplete="off" value="${esc(String(["string", "number"].includes(typeof saved.h) && saved.h ? saved.h : 5).replace(".", ","))}"></label>
      <p class="mk-f mk-f-b"><button type="button" class="btn secondary" data-print>Басып шығару</button></p></div>
      <div class="mk-plan" data-o aria-live="polite"></div>`;
    if (ac.some((a) => a.id === saved.ac)) root.querySelector("[name=ac]").value = saved.ac;
    const tried = tries(root, "plan", [
      ["Аптасына 4 сағаттан аз бөліп, жалпы сағаты 70-тен асатын жоспар құр.", (x) => x.h < 4 && x.total > 70, "Баяу жоспар екі есе ұзаққа созылады, сондықтан жалпы уақыты 5 сағаттық 12 апталық жоспардан да көп шығады."],
      ["Аптасына дәл 5 сағат қалсын, ал бір зертхана сабағына тиетін уақыт 60 минуттан азайсын.", (x) => x.h === 5 && x.each < 60, "Зертхана сабағы екі есе көп академияда сол бес сағат әлдеқайда тығыз жоспарға айналады."],
      ["12 апталық жоспарға кемінде 100 сағат сыйғыз, бірақ күніне 75 минуттан асырма.", (x) => x.weeks === 12 && Math.round(x.total * 10) >= 1000 && Math.round(x.day) <= 75, "Күнделікті шағын үлестен үш айда жүз сағат жиналады: шешетіні - бір күннің көлемі емес, үзбеу."],
    ]);
    const draw = () => {
      const a = ac.find((x) => x.id === root.querySelector("[name=ac]").value) || ac[0], out = [];
      const h = limF(root.querySelector("[name=h]"), 1, 40, 5, "Аптасына сағат", " сағат", out);
      if (!root.querySelector("[name=h]").value.trim()) out.push("Аптасына неше сағат бөлетініңді жаз: әзірге есепте 5 сағат.");
      const slow = h < 4, span = slow ? 2 : 1, weeks = 12 * span, total = weeks * h, day = h * 60 / 7, each = Math.round(5 * span * h * 60 / a.lab.length);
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
      root.querySelector("[data-o]").innerHTML = `${out.length ? `<ul class="mk-tips">${LI(out)}</ul>` : ""}<p class="mk-plan-h"><b>${esc(a.kk)}</b> · аптасына ${dec(h, 2)} сағат · ${weeks} апта</p>
        <p class="mk-note">Барлығы ${dec(total)} сағат, күніне шамамен ${fmt(day)} минут. 3D зертхана: ${a.lab.length} сабақ, біреуіне шамамен ${fmt(each)} минут тиеді.${each < 60 ? " Бұл тығыз: күрделі тақырыпқа қосымша уақыт қалдыр." : ""}${h > 14 ? " Күніне екі сағаттан асады: мектептегі оқумен қатар үш ай бойы осы қарқынға шыдайсың ба?" : ""}</p>
        ${slow ? '<p class="mk-note">Аптасына 4 сағаттан аз болғанда әр кезең екі аптаға созылады: асықпай, бірақ тоқтамай.</p>' : ""}
        <div class="mk-tw" tabindex="0" role="region" aria-label="Апталық жоспар кестесі"><table class="mk-tab"><thead><tr><th scope="col">Апта</th><th scope="col">Академия</th><th scope="col">Мансап сабағы</th></tr></thead><tbody>${rows}</tbody></table></div>
        <p class="mk-note">Бастау: <a href="${ROOT}${a.href}">${esc(a.kk)}</a> · 3D зертхананың <a href="${ROOT}${a.labHref}">бірінші сабағы</a>. Әр апта өз қолыңмен жасалған бір нәрсемен аяқталсын.</p>`;
      put("plan", { ac: a.id, h });
      tried({ h, weeks, total, day, each });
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
  const IDEA_EX = { name: "Ауа райы қосымшасы", user: "барлық адам", problem: "ауа райын көрсетеді", ck_user: false, ck_problem: false, ck_demo: true, ck_core: false, ck_mvp: true, ck_own: false };
  const ANYONE = /^(?:бәрі|бәріне|барлығы|барша|баршаға|әркім|көпшілік|кез келген|адамдар(?:ға)?|халық|жұрт|пайдаланушы|пайдаланушылар|everyone|anyone|users|(?:барлық|бүкіл|all)(?:\s+(?:адам|кісі|халық|жұрт|пайдаланушы|ел|әлем|қазақ|people|users)\p{L}*)?\s*$)(?=$|[^\p{L}])/iu;   // «барлық сыныптастарым» - нақты топ
  const DATIVE = /(?:(?:[лдт]ар|[лдт]ер)(?:ға|ге)|(?:[лдт]ары|[лдт]ері)[мң]?[ае]|ыма|іме|анама|әкеме|ағама|апама|әжеме|өзіме)$/iu;   // «ата-анама үшін» болмасын
  function toolIdea(root) {
    root.innerHTML = `<div class="mk-grid2"><div>${field("name", "Жобаның атауы", "Ауылдағы ауа райы")}${field("user", "Кім үшін", "ата-анам")}${field("problem", "Қандай мәселені шешеді", "егін суаруға ыңғайлы күнді көрсетеді")}
      <fieldset class="mk-cks"><legend>Алты белгі</legend>${IDEA.map(([k, t]) => `<label><input type="checkbox" name="ck_${k}"> ${esc(t)}</label>`).join("")}</fieldset>${EX_BTN("Әлсіз мысалды қою")}</div>
      <div class="mk-out" aria-live="polite"><p class="mk-score" data-s></p><p class="mk-pitch" data-p></p><p class="mk-note" data-w></p><ul class="mk-tips" data-t></ul></div></div>`;
    fillForm(root, flat("idea"));
    const smp = sample(root, root, IDEA_EX);
    const tried = tries(root, "idea", [
      ["Әлсіз мысалдың атауына тимей, кім үшін екені мен мәселесін нақтыла. Сол екі белгіні қой, ескерту шықпасын.", (x) => x.full && !x.bad && x.name === IDEA_EX.name && x.user !== IDEA_EX.user && x.problem !== IDEA_EX.problem && x.ck.ck_user && x.ck.ck_problem, "Атауы сол, ал жоба басқа: айырмашылықты нақты пайдаланушы мен оның мәселесі жасайды."],
      ["Өз идеяңды жазып, кемінде 5 белгіні адал қой. Жазғаның мен белгілерің қайшы келмесін.", (x) => x.full && !x.bad && x.n >= 5 && x.name !== IDEA_EX.name, "Белгі қойылмаған тармақ - дайын жұмыс жоспары. Әлсіз жерді код жазбай тұрып байқасаң, уақытың үнемделеді."],
      ["Сипаттаманы 12 сөзге сыйғыз: жобаның аты да, кімге керегі де, не істейтіні де көрінсін.", (x) => x.full && !x.bad && x.len <= 12 && x.name !== IDEA_EX.name, "Осындай бір сөйлем README-ге де, профильге де, сұхбаттағы таныстыруға да жарайды."],
    ]);
    const draw = () => {
      const v = readForm(root), name = v.name.trim(), user = v.user.trim().replace(/\s+үшін[.\s]*$/iu, ""), problem = v.problem.trim().replace(/[.\s]+$/, "");
      const n = IDEA.filter(([k]) => v["ck_" + k]).length;   // белгілердің атауы «ck_»: «user», «problem» мәтін өрістері де бар
      const bad = [], wp = words(problem), any = ANYONE.test(user), off = problem && (wp < 4 || wp > 25 || /[.!?]\s+\S/.test(problem));   // жазғаны белгісіне қайшы ма
      if (any) bad.push("Пайдаланушы тым жалпы: жобаны бірінші болып қолданатын адамды не топты ата.");
      else if (DATIVE.test(user)) bad.push("«Кім үшін» өрісін «үшін» сөзіне жалғанатындай етіп жаз: ата-анам, әжем, сыныптастарым.");
      if (v.ck_user && !user) bad.push("«Нақты пайдаланушысы бар» белгісі тұр, бірақ оның өрісі бос.");
      if (v.ck_problem && !problem) bad.push("«Мәселесі бір сөйлеммен айтылады» белгісі тұр, бірақ оның өрісі бос.");
      if (off) bad.push(wp < 4 ? "Мәселе тым қысқа жазылған: пайдаланушыға не қиын, жоба соны қалай жеңілдетеді?" : "Мәселе бір сөйлемге сыймай тұр: ең негізгісін қалдыр.");
      const full = !!(name && user && problem), empty = !name && !user && !problem && !n;
      const msg = empty ? "Идеяңды үш өріске жаз да, алты белгіні адал қой." : bad.length && n >= 5 ? "Белгілер көп, бірақ жазғаның оларға әлі сай емес." : n === 6 ? "Күшті идея: бастай бер." : n === 5 ? "Жақсы идея. Белгіленбеген тармақты түзетуге бола ма?" : n >= 3 ? "Әлсіз жері бар: төмендегіні түзетсең, жоба күшейеді." : "Бұл идея портфолиоға әлі әлсіз: төмендегіні түзет не басқа идея ізде.";
      const pitch = full ? `«${name}» - ${user} үшін: ${problem}.` : "";
      root.querySelector("[data-s]").innerHTML = `<b>${n} / 6</b> ${esc(msg)}`;
      root.querySelector("[data-p]").textContent = pitch || "Үш өрісті толтырсаң, мұнда жобаның бір сөйлемдік сипаттамасы шығады.";
      root.querySelector("[data-w]").textContent = pitch ? `Сипаттаманың ұзындығы: ${words(pitch)} сөз.` : "";
      root.querySelector("[data-t]").innerHTML = LI([...bad, ...IDEA.filter(([k]) => !v["ck_" + k] && !(k === "user" && any) && !(k === "problem" && off)).map(([, , tip]) => tip)]);
      if (smp.keep()) put("idea", { ...v, score: n });
      tried({ n, full, ck: v, bad: bad.length, name, user, problem, len: words(pitch) });
    };
    root.addEventListener("input", draw);
    draw();
  }

  // ================================================================ 4. README тексерушісі
  // p - код блоктары алынған мәтін (кодтағы «# comment» пен «@app» тақырып не автор болып саналмайды), c - тек код блоктары
  const CODE = /```[\s\S]*?(?:```|$)/g;
  const README = [
    ["Атауы (# тақырып)", (p) => /^#\s+\S/m.test(p), "Бірінші жолға «# Жобаның атауы» жаз."],
    ["Бір жолдық сипаттама", (p) => p.split("\n").slice(0, 12).some((l) => !/^\s*([#!\-*>|`]|\d+\.)/.test(l) && l.replace(/\[([^\]]*)\]\([^)]*\)|https?:\/\/\S+/g, "").trim().length >= 30), "Атауының астына жобаның не істейтінін және кімге екенін бір сөйлеммен жаз."],
    ["Скриншот не GIF", (p) => /!\[[^\]]*\]\([^)]+\)/.test(p), "![Screenshot](docs/screenshot.png) - суретті репозиторийге қос."],
    ["Демо сілтемесі", (p) => (p.replace(/!\[[^\]]*\]\([^)]+\)/g, "").match(/https?:\/\/[^\s)]+/g) || []).some((u) => !/^https?:\/\/(?:localhost|127\.|0\.0\.0\.0|(?:www\.)?(?:github|gitlab|linkedin)\.com)/i.test(u)), "Іске қосылған нұсқаның сілтемесі: GitHub Pages, Render, т.б. (localhost тек өз компьютеріңде ашылады)."],
    ["Мүмкіндіктер тізімі", (p) => /^#+.*(feature|мүмкінд|функц)/im.test(p) || (p.match(/^\s*[-*]\s+\S/gm) || []).length >= 3, "«## Features» бөлімінде 3-5 тармақ."],
    ["Қалай іске қосу (командалар)", (p, c) => /(?:^|[\n;&$>])[ \t]*(?:sudo |\.\/|\.venv\/bin\/)?(?:pip3?|npm|npx|pnpm|yarn|bun|python3?|py|node|deno|docker|docker-compose|make|go run|cargo|gradlew?|mvnw?|java|flask|uvicorn|streamlit|poetry|uv|php|composer|ruby|bundle|dotnet|flutter)(?=[ \n]|$)/i.test(c.replace(/```[^\n]*/g, "")), "```bash блогында нақты командалар: pip install -r requirements.txt, python app.py."],
    ["Технологиялар", (p) => /(built with|tech(?:nical)? stack|(?:^|[^\p{L}])stack(?=$|[^\p{L}])|technolog|технолог|^#+.*құрал)/imu.test(p), "«## Built with» - тіл, фреймворк, дерекқор."],
    ["Лицензия", (p) => /(licen[cs]e|лицензия)/i.test(p), "«## License» - мысалы, MIT. Лицензиясыз кодты басқалар заң жүзінде қолдана алмайды."],
    ["Автор не байланыс", (p) => /(\bauthors?\b|\bcontact\b|автор(?!и)|байланыс(?!т)|linkedin|(?:^|\s)@[\w-]{2,}|[\w.+-]+@[\w-]+\.\w+)/im.test(p), "Аты-жөнің және email не профиль сілтемесі."],
  ];
  const readmeCheck = (t) => { const p = t.replace(CODE, "\n"), c = (t.match(CODE) || []).join("\n"); return README.map(([n, f, tip]) => [n, !!f(p, c), tip]); };
  const README_BAD = "# my project\n\nthis is my project i made it for school\n\n## how to use\njust run it";
  function toolReadme(root) {
    const saved = flat("readme"), MAX = 20000;
    let was = false, from = !!saved.from;   // мәтін әлсіз мысалдан басталды ма: бет жаңарса да, бірінші сынақ жалғаса береді
    root.innerHTML = `<div class="mk-grid2"><div><label class="mk-f"><span>README.md мәтіні</span><textarea name="t" rows="14" spellcheck="false" placeholder="# Project name&#10;One sentence: what it does and for whom."></textarea></label>
      ${EX_BTN("Әлсіз мысалды қою")}</div>
      <div class="mk-out" aria-live="polite"><p class="mk-score" data-s></p><p class="mk-note" data-w></p><ul class="mk-res" data-r></ul></div></div>`;
    const ta = root.querySelector("textarea");
    ta.value = saved.text || "";
    const smp = sample(root, root, { t: README_BAD }), base = readmeCheck(README_BAD).filter((r) => r[1]).length;
    const tried = tries(root, "readme", [
      ["Әлсіз мысалды түзетіп, бағасын кемінде екі есе өсір.", (x) => x.from && x.k >= 2 * base, "Бірнеше жаңа жол бағаны екі еселеді: алдымен бір-екі минут алатын бөлімдерді қос."],
      ["60 сөзден аспайтын, бірақ кемінде 7 / 9 алатын README жаз.", (x) => x.n && x.n <= 60 && x.k >= 7, "Жақсы README ұзын болуы міндетті емес: бөтен адамға керегі - бөлімдер, ұзақ абзац емес."],
      ["Атауы не бір жолдық сипаттамасы жоқ README-ге кемінде 7 / 9 алғыз. Бөтен адам жобаның не екенін түсіне ме?", (x) => x.k >= 7 && (!x.ok[0] || !x.ok[1]), "Баға жоғары, ал «бұл не және кімге?» деген сұрақ жауапсыз. Құрал бөлімді санайды, мағынасын өзің тексересің."],
    ]);
    const draw = () => {
      const t = ta.value, on = !!t.trim(), res = readmeCheck(t), k = on ? res.filter((r) => r[1]).length : 0, miss = res.find((r) => !r[1]), n = words(t);
      const say = !miss ? "Тоғыз бөлімнің бәрі орнында: енді досыңа жібер, жобаны өзі іске қоса ала ма?" : !res[0][1] || !res[1][1] ? "Жобаның не екені бірден көрінбейді: атауы мен сипаттамасынан баста."
        : k >= 7 ? "Жақсы README: бөтен адам жобаны түсінеді." : "Жетіспейтін бөлімдерді қос.";
      root.querySelector("[data-s]").innerHTML = on ? `<b>${k} / ${README.length}</b> ${say}` : "Мәтінді қойсаң, тексеру бірден басталады. Қоятын мәтін болмаса, әлсіз мысалды ашып, түзетіп көр.";
      root.querySelector("[data-w]").textContent = on ? `Ұзындығы: ${fmt(n)} сөз.${miss ? ` Келесі қадам: «${miss[0]}».` : ""}${t.length > MAX ? ` Мәтін тым ұзын: құрылғыда алғашқы ${fmt(MAX)} таңбасы ғана сақталады.` : ""}` : "";
      root.querySelector("[data-r]").innerHTML = on ? res.map(([x, ok, tip]) => `<li class="${ok ? "is-ok" : "is-no"}"><b>${ok ? "✓" : "✗"} ${esc(x)}</b>${ok ? "" : `<small>${esc(tip)}</small>`}</li>`).join("") : "";
      if (smp.on() !== was) { was = smp.on(); from = was; }   // мысал алынса, орнына оқушының өз мәтіні келеді
      from = from && on;
      if (smp.keep()) put("readme", { text: t.slice(0, MAX), last: k, best: Math.max(+obj("readme").best || 0, k), from: from ? 1 : 0 });
      tried({ k, n, ok: res.map((r) => r[1]), from });
    };
    root.addEventListener("input", draw);
    draw();
  }

  // ================================================================ 5. Кейс-стади
  const CASE = [["title", "Жобаның атауы", "Кезекшілік кестесі"], ["problem", "Мәселе: кімге не қиын болды", "Сыныпта кім қай күні кезекші екенін ешкім есте сақтамайды"],
    ["role", "Менің рөлім", "Жобаны жалғыз жасадым: бет, сервер, бот"], ["solution", "Шешім және таңдау: неге X, Y емес", "Еске салу керек болғандықтан кестенің орнына Flask пен Telegram-бот таңдадым"],
    ["result", "Нәтиже (өлшенген)", "Екі аптада кезекшілікті ұмыту 9 реттен 1 ретке түсті"], ["learned", "Не үйрендім", "Уақытты әрдайым UTC-де сақтаймын"]];
  const CASE_EX = { title: "Кезекшілік кестесі", problem: "Сыныпта кім қай күні кезекші екенін ешкім есте сақтамайды, мұғалім күнде қайта айтады.", role: "Жобаны жалғыз жасадым: бет, сервер, бот.",
    solution: "Алдымен Google кестесін жасамақ болдым, бірақ еске салу керек еді, сондықтан Flask сервері мен Telegram-бот жасадым. Дерекқоры SQLite: 30 оқушыға жеткілікті, бөлек сервер керек емес.",
    result: "Мұғалімнің белгісі бойынша, кезекшілік бұрын екі аптада 9 рет ұмытылса, енді 1 рет қана ұмытылды.", learned: "Уақыт белдеуін ескермеппін, бот бір күні түнде жазды. Енді уақытты UTC-де сақтаймын." };
  const WHY = /өйткені|себебі|сондықтан|болғандықтан|орнына|қарағанда|болмақ|емес|because|instead|rather than|\bso\b/iu;
  function toolCase(root) {
    root.innerHTML = `<div class="mk-grid2"><div>${EX_BTN("Мысалды толтыру")}${CASE.map(([k, l, ph]) => field(k, l, ph, k === "title" ? "" : "area")).join("")}${field("link", "Жобаның сілтемесі (міндетті емес)", "https://github.com/...")}</div>
      <div class="mk-out" aria-live="polite"><p class="mk-score" data-s></p><ul class="mk-tips" data-t></ul><p class="mk-note" data-w></p><pre class="mk-pre" data-o></pre><p><button type="button" class="btn secondary" data-copy>Көшіру</button></p></div></div>`;
    fillForm(root, flat("case"));
    const smp = sample(root, root, CASE_EX);
    const md = (v) => [`## ${v.title.trim() || "Жобаның атауы"}`, "", `**Мәселе.** ${v.problem.trim() || "..."}`, "", `**Менің рөлім.** ${v.role.trim() || "..."}`, "", `**Шешім.** ${v.solution.trim() || "..."}`, "",
      `**Нәтиже.** ${v.result.trim() || "..."}`, "", `**Не үйрендім.** ${v.learned.trim() || "..."}`, ...(v.link.trim() ? ["", `Жоба: ${v.link.trim()}`] : [])].join("\n");
    const own = (x, k) => x.done[k] && novel(x.v[k], CASE_EX[k]);
    const tried = tries(root, "case", [
      ["Шешім бөлімін өз жобаңа жаз: құрал ол бойынша бірде-бір кеңес бермесін.", (x) => own(x, "solution") && !x.tip.solution, "Таңдау себебімен бірге жазылса, оқырманда «неге?» деген сұрақ қалмайды. Сұхбатта да дәл осыны сұрауы мүмкін."],
      ["Өз жобаңның нәтижесін 15 сөзге сыйғыз, бірақ ішінде салыстыруға болатын екі сан тұрсын.", (x) => own(x, "result") && nums(x.v.result).length >= 2 && words(x.v.result) <= 15, "Екі сан қатар тұрса, өзгерісті оқырман өзі есептейді: мақтау сөздің керегі болмайды."],
      ["Алты өрісті де өз жобаңмен толтыр: дайын мәтін 90 сөзден аспасын, құрал кеңес бермесін.", (x) => CASE.every(([k]) => own(x, k)) && !Object.keys(x.tip).length && x.n <= 90, "Әр бөлімге бір-екі сөйлем жетеді. Қысқа кейсті соңына дейін оқиды, толығын сұхбатта өзің айтасың."],
    ]);
    const draw = () => {
      const v = readForm(root), done = Object.fromEntries(CASE.map(([k]) => [k, v[k].trim().length >= (k === "title" ? 3 : 15)]));   // атауы қысқа бола береді
      const filled = CASE.filter(([k]) => done[k]).length, tip = {}, text = md(v), n = words(text), any = CASE.some(([k]) => v[k].trim());
      if (v.result.trim() && !hasNum(v.result)) tip.result = "Нәтижеде сан жоқ: уақыт, саны не көлемі - тек өлшегеніңді цифрмен жаз.";
      else if (done.result && nums(v.result).length === 1) tip.result = "Нәтижеде бір ғана сан бар: бұрын қанша болғаны белгілі болса, оны да қос.";
      if (done.solution && !WHY.test(v.solution)) tip.solution = "Шешімде таңдау көрінбейді: тағы қандай нұсқа болды, неге оны алмадың?";
      if (v.role.trim() && (noTraits(v.role).match(KK_WE) || []).length > (noNouns(v.role).match(KK_I) || []).length) tip.role = "Рөл бөлімі «біз» деп тұр: дәл өзің не істедің?";
      const part = CASE.filter(([k]) => v[k].trim() && !done[k]).map(([, l]) => `«${l.split(":")[0].split(" (")[0]}»`);
      root.querySelector("[data-s]").innerHTML = `<b>${filled} / ${CASE.length}</b> өріс толтырылды. ${tip.result && !hasNum(v.result) ? esc(tip.result) : !any ? "Өз жобаңнан баста не мысалды аш." : filled === 6 && !Object.keys(tip).length ? "Оқиға толық: мәтінді көшіріп, README-ге қой." : ""}`;
      root.querySelector("[data-t]").innerHTML = LI([...(part.length ? [`Әлі тым қысқа: ${part.join(", ")}.`] : []), ...[tip.role, tip.solution, hasNum(v.result) ? tip.result : ""].filter(Boolean)]);
      root.querySelector("[data-w]").textContent = any ? `Дайын мәтін: ${n} сөз.` : "";
      root.querySelector("[data-o]").textContent = text;
      if (smp.keep()) put("case", { ...v, filled });
      tried({ v, done, tip, n });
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
  const CV_EX = { hl: "kk", name: "Айгерім Сейтқали", role: "Junior Backend Developer", email: "aigerim@example.com", city: "Алматы", gh: "github.com/example", sum: "Python мен Flask-та жұмыс істеп тұрған екі жобам бар. Backend бағытында тағылымдама іздеймін.",
    sl: "Python, JavaScript", sf: "Flask", st: "Git, SQLite", p1n: "Village Weather", p1l: "github.com/example/village-weather", p1b: "Ашық API-ден 7 күндік болжам алып, суаруға жарайтын күндерді белгілейтін бет жасадым\nБеттің ашылуын 3 секундтан 1 секундқа қысқарттым",
    p2n: "Duty Bot", p2l: "github.com/example/duty-bot", p2b: "28 оқушыға кезекшілікті еске салуды Telegram-бот арқылы автоматтандырдым\nPytest-пен 20 автотест жаздым", edu: "Мектеп, 11-сынып", spk: "Қазақ (ана тілі), орыс (еркін), ағылшын (B1)" };
  // Басқандағы A4 беттің неше пайызы толады: көшірмесі дәл басылатын өлшеммен (career.css, @media print: 10,5pt; style.css, @page: шеті 14 мм) көзге көрінбей өлшенеді
  function pageShare(sheet) {
    const box = el('<div class="mk" aria-hidden="true" style="position:absolute;left:0;top:0;width:182mm;height:269mm;overflow:hidden;visibility:hidden"></div>'), c = sheet.cloneNode(true);
    c.style.cssText = "aspect-ratio:auto;max-height:none;overflow:visible;padding:0;width:100%;font-size:10.5pt";
    c.querySelector("h3").style.fontSize = "18pt";
    box.append(c); document.body.append(box);
    const x = Math.ceil(100 * c.scrollHeight / box.clientHeight);
    box.remove();
    return x;
  }
  function toolCv(root) {
    const pr = (i) => `<fieldset class="mk-pj-f"><legend>${i}-жоба</legend>${field(`p${i}n`, "Атауы", i === 1 ? "Village Weather" : "")}${field(`p${i}l`, "Сілтеме", "https://...")}${field(`p${i}b`, "Тармақтар (әр жолға біреу)", i === 1 ? "Built a Flask app that marks watering days from a 7-day forecast" : "", "area")}</fieldset>`;
    root.innerHTML = `<div class="mk-cvw"><div class="mk-cvf">${EX_BTN("Мысалды толтыру")}
      <label class="mk-f mk-f-s"><span>Тақырыптар тілі</span><select name="hl"><option value="kk">Қазақша</option><option value="en">English</option></select></label>
      ${field("name", "Аты-жөні", "Айгерім Сейтқали")}${field("role", "Қалаған лауазым", "Junior Frontend Developer")}
      <div class="mk-row">${field("email", "Email", "name@example.com", "email")}${field("phone", "Телефон", "+7 ...")}${field("city", "Қала", "Алматы")}</div>
      <div class="mk-row">${field("gh", "GitHub", "github.com/...")}${field("li", "LinkedIn", "linkedin.com/in/...")}${field("web", "Портфолио", "")}</div>
      ${field("sum", "Қысқаша (2 сөйлем)", "", "area")}
      <div class="mk-row">${field("sl", "Бағдарламалау тілдері", "Python, JavaScript")}${field("sf", "Фреймворктар", "Flask, React")}${field("st", "Құралдар", "Git, SQL, Docker")}</div>
      ${pr(1)}${pr(2)}${pr(3)}
      ${field("exp", "Тәжірибе (міндетті емес, әр жолға біреу)", "", "area")}${field("edu", "Білім", "", "area")}${field("spk", "Тілдер", "Қазақ (ана тілі), орыс (еркін), ағылшын (B1)")}
      <p><button type="button" class="btn gold" data-print>Басып шығару / PDF</button></p></div>
      <div class="mk-cvp"><div class="mk-cv-sheet" data-o tabindex="0" role="group" aria-label="Түйіндеменің көрінісі"></div><p class="mk-note" data-z></p><ul class="mk-tips" data-w aria-live="polite"></ul></div></div>`;
    fillForm(root, flat("cv"));
    const smp = sample(root, root, CV_EX), lines = (t) => String(t || "").split("\n").map((x) => x.trim()).filter(Boolean);
    let mixed = false;   // ағылшынша тақырып пен қазақша мәтін қатар тұрып көрді ме
    const tried = tries(root, "cv", [
      ["Өзіңнің екі жобаңды қос: әрқайсысында сілтеме мен кемінде екі тармақ болсын.", (x) => x.pj.filter((p) => p.own && p.link && p.b.length >= 2).length >= 2, "Екі-үш тармақ оқырманға не жасағаныңды айтады, ал сілтеме соны өзі тексеруге мүмкіндік береді."],
      ["Қазақша мысалдың тек тақырыптарын ағылшыншаға ауыстыр. Сосын мәтінін аударып, шыққан ескертуді кетір.", (x) => x.fixed && x.pj.filter((p) => p.b.length).length >= 2, "Тақырыбы бір тілде, мәтіні басқа тілде түйіндеме шала көшірілгендей көрінеді: екі тілге екі бөлек құжат керек."],
      ["Үш жобаны 1 000 таңбаға сыйғыз: құрал бірде-бір ескерту бермесін.", (x) => x.pj.filter((p) => p.b.length).length === 3 && x.size <= 1000 && !x.warn, "Үш жоба да, байланыс та, дағды да мың таңбаға сыйды: бір бетке жеткізетін - таңдау, ұсақ қаріп емес."],
    ]);
    const draw = () => {
      const raw = readForm(root), v = Object.fromEntries(Object.entries(raw).map(([k, x]) => [k, x.trim()])), H = CVH[v.hl] || CVH.kk;
      const contacts = [v.email, v.phone, v.city, v.gh, v.li, v.web].filter(Boolean).map(esc).join(" · ");
      const pj = [1, 2, 3].map((i) => ({ name: v[`p${i}n`], link: v[`p${i}l`], b: lines(v[`p${i}b`]), own: ![CV_EX.p1n, CV_EX.p2n].includes(v[`p${i}n`]) && novel(v[`p${i}b`], CV_EX.p1b, CV_EX.p2b) }));
      const np = pj.filter((p) => p.name), bl = np.flatMap((p) => p.b);
      const projs = np.map((p) => `<div class="cv-p"><p><b>${esc(p.name)}</b>${p.link ? ` · ${esc(p.link)}` : ""}</p><ul>${LI(p.b)}</ul></div>`).join("");
      const skills = [[H.lang, v.sl], [H.fw, v.sf], [H.tools, v.st]].filter(([, x]) => x).map(([k, x]) => `<p><b>${esc(k)}:</b> ${esc(x)}</p>`).join("");
      const sec = (h, body) => body ? `<h4>${esc(h)}</h4>${body}` : "";
      root.querySelector("[data-o]").innerHTML = `<h3>${esc(v.name || (v.hl === "en" ? "Your Name" : "Аты-жөні"))}</h3><p class="cv-role">${esc(v.role || "")}</p><p class="cv-c">${contacts}</p>
        ${sec(H.sum, v.sum ? `<p>${esc(v.sum)}</p>` : "")}${sec(H.skills, skills)}${sec(H.proj, projs)}
        ${sec(H.exp, lines(v.exp).length ? `<ul>${LI(lines(v.exp))}</ul>` : "")}
        ${sec(H.edu, lines(v.edu).map((x) => `<p>${esc(x)}</p>`).join(""))}${sec(H.spoken, v.spk ? `<p>${esc(v.spk)}</p>` : "")}`;
      const warn = [], { hl, ...texts } = v, size = Object.values(texts).join("").length, page = size ? pageShare(root.querySelector("[data-o]")) : 0;
      if (!v.name || !v.email) warn.push("Аты-жөні мен email - міндетті.");
      if (v.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email)) warn.push("Email қате жазылған сияқты: name@example.com үлгісімен салыстыр.");
      if (!v.role) warn.push("Қалаған лауазымды жаз: оқыған адам сені қай рөлге қарастыратынын бірден көрсін.");
      if (!skills) warn.push("Дағдыларды топпен жаз: тілдер, фреймворктар, құралдар.");
      if (np.length < 2) warn.push("Кемінде екі жоба қос.");
      if (pj.some((p) => !p.name && (p.link || p.b.length))) warn.push("Атауы жазылмаған жоба бетке шықпайды: атауын қос.");
      if (np.some((p) => !p.link)) warn.push("Әр жобаның жанында сілтеме болсын.");
      if (np.some((p) => !p.b.length)) warn.push("Әр жобаға 2-3 тармақ жаз: не жасадың, немен, не өзгерді?");
      if (bl.length && !bl.some(hasNum)) warn.push("Тармақтардың ешқайсысында сан жоқ: 7-сабақтың формуласын қолдан.");
      if (/\d\s?%/.test([v.sl, v.sf, v.st].join(" "))) warn.push("Дағдының жанындағы пайызды алып таста: оның орнына сол дағдымен не жасағаныңды жобаға жаз.");
      const mix = hl === "en" && [v.role, v.sum, v.exp, v.edu, v.spk, ...pj.flatMap((p) => p.b)].some((x) => CYR.test(x));
      if (mix) warn.push("Тақырыптар ағылшынша, ал мәтінде қазақша сөз бар: бәрін бір тілде жаз.");
      if (v.sum.length > 350) warn.push("«Қысқаша» 350 таңбадан ұзын: екі сөйлемге қысқарт.");
      if (size && page > 97) warn.push(page > 103 ? "Мәтін бір беттен асып тұр: ең әлсіз тармақтарды алып таста." : "Мәтін бір бетке сыймауы мүмкін: ең әлсіз тармақты алып таста.");
      root.querySelector("[data-z]").textContent = size ? `Мәтіні: ${fmt(size)} таңба. Басып шығарғанда бір А4 беттің шамамен ${page}%-ын алады.` : "Өрістерді толтыр не мысалды аш: түйіндеме осы бетте бірден құралады.";
      root.querySelector("[data-w]").innerHTML = LI(warn.length ? warn : ["Түйіндеме толық: басып шығарып, бір бетке сыйғанын тексер."]);
      if (smp.keep()) put("cv", { ...raw, ok: !!(v.name && v.email && np.length >= 2) });
      mixed = mixed || mix;
      tried({ pj, size, warn: warn.length, fixed: mixed && hl === "en" && !mix });
    };
    root.addEventListener("input", draw);
    root.addEventListener("change", draw);
    root.querySelector("[data-print]").addEventListener("click", () => printOnly(root.querySelector("[data-o]")));
    draw();
  }

  // ================================================================ 7. Тармақ тексерушісі
  // Ағылшынша: басындағы өткен шақтағы етістік (-ed не бұрыс етістік). «Experienced», «Motivated» - сын есім, етістік емес
  const EN_STRONG = /^(?!\w*eed\b)(?:[a-z]{2,}ed|built|rebuilt|led|wrote|rewrote|cut|made|won|taught|ran|sped|grew|set up|found|drew|split|gave|brought|sent|sold|put|drove|kept|spoke|oversaw|beat|hit)\b/i;
  const EN_WEAK = /^(?:responsible|helped|worked|participated|assisted|involved|used|tasked|attended|learned|studied|tried|wanted|needed|experienced|motivated|dedicated|skilled|interested|talented|advanced|detailed|related|unlimited|qualified|certified|was|were|i|my|tasks?|duty|duties)\b/i;
  const KK_WEAK = /(?:қатысты[мқ]|қатысқанмын|көмектесті[мк]|айналысты[мқ]|айналысқанмын|жұмыс істеді[мк])(?!\p{L})|жауапты бол|жауаптымын|міндетім/iu;   // «жобаға қатысты», «көмектесетін бот» - әлсіз етістік емес
  const KK_VERB = /[а-яәғқңөұүһі]+(дым|дім|тым|тім)(?!\p{L})/iu;   // 1-жақ, өткен шақ: жасадым, жаздым, қысқарттым (\b кириллицаны әріп деп санамайды)
  function checkBullet(raw) {
    const line = String(raw).trim().replace(/^(?:[•·*▪–—-]|\d{1,2}[.)])\s+/, "");   // түйіндемеден көшірілген тізім белгісі
    const cyr = /[а-яәғқңөұүһі]/i.test(line);
    const verb = cyr ? KK_VERB.test(noNouns(line)) && !KK_WEAK.test(line) : EN_STRONG.test(line) && !EN_WEAK.test(line);
    const num = hasNum(line), len = line.length >= 40 && line.length <= 200;
    const tip = !verb ? (cyr ? (KK_WEAK.test(line) ? "Әлсіз етістік: «қатыстым, жауапты болдым» орнына не істегеніңді айт: жаздым, жасадым, қысқарттым." : "Нақты әрекетті 1-жақпен аяқта: «...жаздым», «...қысқарттым».")
      : "Күшті етістіктен баста: Built, Automated, Reduced...") : !num ? "Нәтижені санмен көрсет: уақыт, саны, көлемі." : !len ? (line.length < 40 ? "Тым қысқа: не жасағаныңды және құралын қос." : "Тым ұзын: бір тармақ - бір жетістік.") : "Күшті тармақ.";
    return { verb, num, len, tip, ok: verb && num && len };
  }
  const BUL_EX = "Мектеп сайтын жасауға қатыстым.\nДеректермен жұмыс істедім.\nResponsible for testing.";
  function toolBullet(root) {
    const saved = flat("bullet"), MAX = 6000, ROWS = 30;
    root.innerHTML = `<label class="mk-f"><span>Тармақтар (әр жолға біреу)</span><textarea name="t" rows="6" placeholder="Сайттың бэкендіне жауапты болдым&#10;Automated the weekly report with Python, cutting it from 2 hours to 5 minutes"></textarea></label>${EX_BTN("Әлсіз мысалды қою")}
      <div class="mk-out" aria-live="polite"><p class="mk-score" data-s></p><p class="mk-note" data-w></p><ul class="mk-res" data-o></ul></div>`;
    const ta = root.querySelector("textarea");
    ta.value = saved.text || "";
    const smp = sample(root, root, { t: BUL_EX });
    // «12 000», «12,000» және «1,2», «1.2» - бірдей сан
    const same = (x, y) => { const k = (t) => [t.replace(",", "."), t.replace(/[.,](?=\d{3}(?!\d))/g, "")]; return k(x).some((a) => k(y).some((b) => +a === +b)); };
    const tried = tries(root, "bullet", [
      ["Әлсіз мысалдың үш тармағын да күшейт: үшеуі де үш ✓ алсын.", (x) => x.rs.length === 3 && x.ok.length === 3, "Іс сол, тек сөйлем басқа: әрекет, құрал және сан қосылғанда үлесің көрінеді."],
      ["Етістігі ✓, саны ✓ болса да, құрал күшті демейтін тармақ жаз.", (x) => x.rs.some(([, r]) => r.verb && r.num && !r.len), "Етістік пен сан жеткіліксіз: тым қысқа тармақ нені, немен жасағаныңды жасырады, тым ұзынын оқымай өтеді."],
      ["Бір жетістікті екі тілде жаз: қазақшасы да, ағылшыншасы да үш ✓ алсын, саны бірдей болсын.", (x) => x.ok.some(([a]) => CYR.test(a) && x.ok.some(([b]) => !CYR.test(b) && nums(b).some((n) => nums(a).some((y) => same(n, y))))), "Тіл ауысса, етістіктің орны ауысады: қазақшада сөйлем соңы, ағылшыншада басы. Ал сан екеуінде де сол."],
    ]);
    const mark = (b, t) => `<span style="margin-right:14px;white-space:nowrap;font-weight:700;color:var(--${b ? "ok" : "bad"})">${b ? "✓" : "✗"} ${t}</span>`;   // тізім: кесте телефонда экранға сыймайды
    const draw = () => {
      const all = ta.value.split("\n").map((x) => x.trim()).filter(Boolean), ls = all.slice(0, ROWS), rs = ls.map((l) => [l, checkBullet(l)]), ok = rs.filter(([, r]) => r.ok), notes = [];
      root.querySelector("[data-s]").innerHTML = ls.length ? `<b>${ok.length} / ${ls.length}</b> тармақ күшті.` : "Тармақтарыңды жаз не әлсіз мысалды аш: тексеру бірден басталады.";
      const lack = [["етістік", "verb"], ["сан", "num"], ["ұзындық", "len"]].map(([t, k]) => [t, rs.filter(([, r]) => !r[k]).length]).sort((a, b) => b[1] - a[1])[0];
      if (ls.length) notes.push(lack[1] ? `Ең жиі ✗ алған белгі: ${lack[0]} (${lack[1]} / ${ls.length}). Алдымен соны түзет.` : "Үш белгі де орнында. Енді әр санды қалай өлшегеніңді айтып бере аласың ба?");
      if (all.length > ROWS) notes.push(`Алғашқы ${ROWS} тармақ тексерілді.`);
      if (ta.value.length > MAX) notes.push(`Мәтін тым ұзын: құрылғыда алғашқы ${fmt(MAX)} таңбасы ғана сақталады.`);
      root.querySelector("[data-w]").textContent = notes.join(" ");
      root.querySelector("[data-o]").innerHTML = rs.map(([l, r]) => `<li>${esc(l)}<br>${mark(r.verb, "етістік")} ${mark(r.num, "сан")} ${mark(r.len, "ұзындық")}<small>${esc(r.tip)}</small></li>`).join("");
      if (smp.keep()) put("bullet", { text: ta.value.slice(0, MAX), strong: ok.length, total: ls.length });
      tried({ rs, ok });
    };
    root.addEventListener("input", draw);
    draw();
  }

  // ================================================================ 8. Ілеспе хат және өтінімдер кестесі
  const STATUS = ["Жіберілді", "Сұхбатқа шақырды", "Ұсыныс алдым", "Бас тартты"];
  const LET_EX = { lg: "kk", co: "Дала Логистика", ro: "Junior дерек талдаушысы", fact: "Блогтарыңыздан жүк тасымалын жоспарлау қосымшасын ашық API-мен жасайтыныңызды оқыдым: маршрут дерегін ашық беретін компания аз.",
    proj: "Деректер академиясында Python және SQL-мен 12 000 жазбаны тазалап, апталық есепті екі сағаттан 5 минутқа қысқарттым. Жоба: github.com/example/attendance-report.", nm: "Дәулет" };
  function toolApps(root) {
    root.innerHTML = `<h3>Ілеспе хат</h3><div class="mk-grid2"><div>${EX_BTN("Мысалды толтыру")}
      <label class="mk-f mk-f-s"><span>Тілі</span><select name="lg"><option value="kk">Қазақша</option><option value="en">English</option></select></label>
      ${field("co", "Компания", "Дала Логистика")}${field("ro", "Лауазым", "Junior Data Analyst")}${field("fact", "Неге осы компания: нақты дерек", "Маршрут дерегін ашық API-мен беретініңізді блогтарыңыздан оқыдым.", "area")}
      ${field("proj", "Не әкелесің: жоба және нәтиже", "Деректер академиясында 12 000 жазбалық журналдан апталық есеп жасадым: екі сағаттық жұмыс бес минутқа қысқарды.", "area")}${field("nm", "Атың", "Дәулет")}</div>
      <div class="mk-out" aria-live="polite"><p class="mk-score" data-s></p><ul class="mk-tips" data-t></ul><pre class="mk-pre" data-o></pre><p><button type="button" class="btn secondary" data-copy>Көшіру</button></p></div></div>
      <h3>Өтінімдер кестесі</h3>
      <form class="mk-row mk-appf" data-add><label class="mk-f"><span>Компания</span><input name="c" required maxlength="80" autocomplete="off"></label><label class="mk-f"><span>Лауазым</span><input name="r" maxlength="80" autocomplete="off"></label>
        <label class="mk-f mk-f-s"><span>Күні</span><input name="d" type="date"></label><p class="mk-f mk-f-b"><button class="btn gold" type="submit">Қосу</button></p></form>
      <p class="mk-score" data-sum aria-live="polite"></p><p class="mk-note" data-rate></p><div class="mk-tw" tabindex="0" role="region" aria-label="Өтінімдер кестесі"><table class="mk-tab mk-cards"><thead><tr><th scope="col">Компания</th><th scope="col">Лауазым</th><th scope="col">Күні</th><th scope="col">Кезең</th><th scope="col"><span class="mk-sr">Әрекет</span></th></tr></thead><tbody data-apps></tbody></table></div>`;
    const lf = root.querySelector(".mk-grid2");
    fillForm(lf, flat("letter"));
    const smp = sample(lf, lf, LET_EX);
    const letter = (v) => v.lg === "en"
      ? `Hello,\n\nI'm applying for the ${v.ro || "[role]"} position at ${v.co || "[company]"}. ${v.fact || ""}\n\n${v.proj || ""}\n\nI'd be glad to talk in a short interview at any time.\n\nBest regards,\n${v.nm || ""}`.replace(/\n{3,}/g, "\n\n")
      : `Сәлеметсіз бе!\n\n${v.co || "[компания]"} компаниясындағы ${v.ro || "[лауазым]"} лауазымына өтінім беріп отырмын. ${v.fact || ""}\n\n${v.proj || ""}\n\nҚысқа сұхбатқа кез келген уақытта дайынмын.\n\nҚұрметпен,\n${v.nm || ""}`.replace(/\n{3,}/g, "\n\n");
    const trim = () => Object.fromEntries(Object.entries(readForm(lf)).map(([k, x]) => [k, x.trim()]));
    const before = [];   // осы бетте толық жазылған хаттар: екінші компанияға бейімделгенін көру үшін
    const alike = (a, b) => { a = a.toLowerCase(); b = b.toLowerCase(); return a.startsWith(b) || b.startsWith(a); };
    const tried = tries(root, "apps", [
      ["Өз жобаң мен нәтижесін 25 сөзге сыйғыз: нәтижесі санмен көрінсін.", (x) => x.v.proj.length >= 25 && novel(x.v.proj, LET_EX.proj) && words(x.v.proj) <= 25 && hasNum(x.v.proj), "Бір жоба, бір өзгеріс, бір сан. Қалғанын түйіндеме мен сұхбат айтады."],
      ["Толық хатты 90 сөзден асырма: өріс бос қалмасын, мәтіні өзіңдікі болсын, құрал кеңес бермесін.", (x) => x.full && x.n <= 90 && !x.tips && novel(x.v.proj, LET_EX.proj) && novel(x.v.fact, LET_EX.fact), "Тоқсан сөзді бір минутқа жетпей оқып шығады. Ұзақ хат мұнан көп айтпайды, тек баяу айтады."],
      ["Енді сол жобаңмен екінші компанияға жаз: хат тек соған арналғаны көрініп тұрсын.", (x) => x.full && x.before.some((b) => b.proj === x.v.proj && !alike(b.co, x.v.co) && novel(x.v.fact, b.fact)), "Өзің туралы бөлім ортақ, компания туралы бөлім әр жолы жаңа: бейімдеу бір-екі сөйлемнен аспайды."],
    ]);
    const drawL = () => {
      const v = trim(), t = letter(v), n = words(t), tips = [];
      const gap = [["co", "компания"], ["ro", "лауазым"], ["fact", "компания туралы дерек"], ["proj", "жобаң мен нәтижесі"], ["nm", "атың"]].filter(([k]) => !v[k]).map(([, x]) => x);
      if (v.fact && v.fact.length < 25) tips.push("Компания туралы дерек нақтырақ болсын.");
      if (v.proj && !hasNum(v.proj)) tips.push("Жобаның нәтижесін санмен көрсет.");
      if (v.lg === "en" && [v.ro, v.fact, v.proj].some((x) => CYR.test(x))) tips.push("Хаттың үлгісі ағылшынша, ал жазғаныңда қазақша сөз бар: бәрін бір тілде жаз.");
      root.querySelector("[data-o]").textContent = t;
      root.querySelector("[data-s]").innerHTML = `<b>${n}</b> сөз. ${n > 200 ? "200 сөзден ұзын: қысқарт." : gap.length ? `Әлі бос: ${gap.join(", ")}.` : "Ұзындығы жақсы."}`;
      root.querySelector("[data-t]").innerHTML = LI(tips);
      if (smp.keep()) put("letter", readForm(lf));
      const full = !gap.length && v.fact.length >= 25 && v.proj.length >= 25;
      tried({ v, n, full, tips: tips.length, before });
      if (full && !smp.pure()) { const i = before.findIndex((b) => b.proj === v.proj && alike(b.co, v.co)); if (i < 0) before.push(v); }
    };
    lf.addEventListener("input", drawL);
    lf.addEventListener("change", drawL);
    copyBtn(root.querySelector("[data-copy]"), () => letter(trim()));
    const form = root.querySelector("[data-add]"), list = () => arr("apps");
    let gone = null;   // соңғы өшірілген жол: қайтаруға болады
    form.querySelector("[name=d]").value = today();
    const drawA = () => {
      const apps = list();
      const old = (d) => (new Date(today()) - new Date(d)) / 864e5 >= 7;   // бір аптадан кейін бір рет еске салуға болады
      root.querySelector("[data-apps]").innerHTML = apps.map((a, i) => `<tr><td>${esc(a.c)}${a.s === STATUS[0] && old(a.d) ? ' <span class="mk-badge" style="display:inline-block;margin-left:0;white-space:nowrap">еске сал</span>' : ""}</td><td>${esc(a.r)}</td><td>${esc(dmy(a.d))}</td>
        <td><select data-st="${i}" aria-label="${esc(a.c)}: кезең">${STATUS.map((s) => `<option${s === a.s ? " selected" : ""}>${s}</option>`).join("")}</select></td><td><button type="button" class="mk-x" data-del="${i}" aria-label="${esc(a.c)}: өшіру">×</button></td></tr>`).join("")
        + (gone ? `<tr><td colspan="5">${esc(gone[1].c)} өшірілді. <button type="button" class="mk-link" data-undo>Қайтару</button></td></tr>` : "");
      const cnt = STATUS.map((s) => [s, apps.filter((a) => a.s === s).length]).filter(([, n]) => n);
      root.querySelector("[data-sum]").textContent = apps.length ? `Барлығы ${apps.length}: ` + cnt.map(([s, n]) => `${s.toLowerCase()} - ${n}`).join(", ") + "." : "Әзірге өтінім жоқ. Біріншісін қос.";
      const wait = apps.filter((a) => a.s === STATUS[0]), late = wait.filter((a) => old(a.d)).length;
      root.querySelector("[data-rate]").textContent = apps.length ? `Жауап келгені: ${apps.length - wait.length} / ${apps.length}.${late ? ` Бір апта өткен, жауапсыз өтінім: ${late}. Бір рет сыпайы еске сал.` : ""}${apps.length >= 200 ? " Кестеге ең көбі 200 өтінім сыяды: жаңасы қосылса, ең ескісі өшеді." : ""}` : "";
    };
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const v = readForm(form);
      if (!v.c.trim()) return;
      const apps = list(); gone = null;
      apps.unshift({ c: v.c.trim().slice(0, 80), r: v.r.trim().slice(0, 80), d: v.d || today(), s: STATUS[0] });
      put("apps", apps.slice(0, 200));
      form.querySelector("[name=c]").value = ""; form.querySelector("[name=r]").value = "";
      drawA();
      form.querySelector("[name=c]").focus();
    });
    root.querySelector("[data-apps]").addEventListener("change", (e) => {
      const i = e.target.getAttribute("data-st"); if (i == null) return;
      const apps = list(); if (apps[i]) { apps[i].s = e.target.value; put("apps", apps); drawA(); }
    });
    root.querySelector("[data-apps]").addEventListener("click", (e) => {
      const i = e.target.getAttribute("data-del"), apps = list();
      if (e.target.hasAttribute("data-undo") && gone) { apps.splice(gone[0], 0, gone[1]); gone = null; }
      else if (i != null && apps[i]) gone = [+i, apps.splice(+i, 1)[0]];
      else return;
      put("apps", apps); drawA();
    });
    drawL(); drawA();
  }

  // ================================================================ 9. STAR
  // «біз»: есімдік, -мыз/-міз және сөйлем не тізбек соңындағы етістік (-дық/-тік). «Екі сағаттық жұмыс» сияқты сын есім саналмайды
  // -мын/-мін: «жазамын», «жасағанмын»; «шешімін», «бөлімін», «көлемін» - зат есім
  const KK_I = /(?:^|[^\p{L}])(?!(?:көл|әл|сәл|мек)емін(?!\p{L}))[а-яәғқңөұүһі]+(?:дым|дім|тым|тім|[аәейн]м[ыі]н|п[ыі]н)(?!\p{L})/giu;
  // «қауіпсіздік», «мүмкіндік» та -дік-ке бітеді, бірақ «біз» емес
  const noTraits = (t) => String(t || "").replace(/[\p{L}-]*(?:с[ыі]з|мүмкін|жылдам|дәл|дос|берік|сәйкес|тең|кең|ұзын|терең|әділ|шыдам|сан|мәтін|сағат|минут|апта|ақпарат|интернет|кәсіп|басым|қарқын|дайын|жақын|қиын|тығыз)[дт][ыі][қк](?!\p{L})/giu, " ");
  const KK_WE = /[а-яәғқңөұүһі]+(?:дық|дік|тық|тік)(?=\s*(?:$|[.,;:!?»)]|(?:және|бірақ|сосын|әрі|ал|да|де|та|те)(?!\p{L})))|[а-яәғқңөұүһі]+(?:мыз|міз|пыз|піз)(?!\p{L})|(?:^|[^\p{L}])біз(?:дің|ге|ді|бен)?(?!\p{L})/giu;
  const WPM = 130;   // сұхбаттағы асықпай сөйлеу: минутына шамамен 130 сөз. 1,5-2 минут = 195-260 сөз
  const mmss = (n) => clock(n / WPM * 60);
  const STAR_EX = { q: "Ең қиын қатеңіз туралы айтыңыз.", s: "Мектептің жобалар көрмесіне бір күн қалғанда менің кезекшілік ботым тоқтап қалды.", t: "Ботты жалғыз жасағанмын, сондықтан демоны ертеңгі түске дейін өзім қалпына келтіруім керек еді.",
    a: "Алдымен қате журналын аштым. Дерекқор файлы құлыпталған екен, өйткені оған екі процесс бір уақытта жазған. Осы болжамды тексеру үшін екеуін қатар іске қосып, қатені қайталадым. Сосын бір процесті алып тастап, жазуды бір ғана жерге жинадым. Мұндай жағдай қайталанбауы үшін екі процесс бір уақытта жазатын тест жаздым және таңертең демоны үш рет басынан аяғына дейін тексердім.",
    r: "Көрмеде ботты 12 рет көрсеттім, бірде-бір қате шықпады. Қатем - жазуды екі жерде қатар қалдырғаным. Содан бері әр өзгерістен кейін тестті іске қосамын, ал демоны кемінде 3 күн бұрын дайындаймын." };
  const LESSON = /үйрен|түсіндім|ұқтым|содан бері|бұдан былай|келесі жолы|келесіде|бұдан кейін|(?:^|[^\p{L}])енді(?!\p{L})|сабақ/iu;
  function toolStar(root) {
    const qs = DATA.q || [], P = ["s", "t", "a", "r"], EXN = P.reduce((n, k) => n + words(STAR_EX[k]), 0);
    root.innerHTML = `<div class="mk-grid2"><div>${EX_BTN("Сабақтың мысалын ашу")}<label class="mk-f"><span>Сұрақ</span><select name="q">${qs.map((q) => `<option>${esc(q)}</option>`).join("")}</select></label>
      ${field("s", "S - Жағдай (1-2 сөйлем)", "", "area")}${field("t", "T - Менің міндетім", "", "area")}${field("a", "A - Не істедім (ең ұзын бөлік)", "", "area")}${field("r", "R - Нәтиже және сабақ", "", "area")}
      <p><button type="button" class="btn gold" data-save>Жауапты сақтау</button> <span class="mk-msg" data-m aria-live="polite"></span></p></div>
      <div class="mk-out" aria-live="polite"><div class="mk-star" data-bar aria-hidden="true"><i class="s"></i><i class="t"></i><i class="a"></i><i class="r"></i></div><p class="mk-score" data-s></p><p class="mk-note" data-w></p><ul class="mk-tips" data-t></ul>
      <h3>Сақталған жауаптар</h3><ol class="mk-saved" data-l></ol></div></div>`;
    const f = root.querySelector(".mk-grid2 > div"), m = root.querySelector("[data-m]");
    f.querySelector("[name=t]").style.cssText = "font-family:inherit;font-size:1rem";   // «name=t» өрісіне CSS код қарпін береді, мұнда ол - кәдімгі мәтін
    fillForm(f, flat("star_now"));   // сақтау батырмасына дейін жазылған мәтін: бет жаңарса да жоғалмайды
    if (!f.querySelector("[name=q]").value && qs.length) f.querySelector("[name=q]").selectedIndex = 0;
    const smp = sample(root, f, STAR_EX), saved = () => arr("star");
    const same = (x, v) => ["q", ...P].every((k) => String(x[k] || "").trim() === v[k].trim());
    const tried = tries(root, "star", [
      ["Сабақтың мысалын аш. Жағдай мен міндеттің бір сөзіне де тимей, екеуінің үлесін 22%-дан 17%-ға түсір.", (x) => x.v.s.trim() === STAR_EX.s && x.v.t.trim() === STAR_EX.t && x.w.a >= 5 && x.w.r >= 5 && x.share <= 17, "Жалпы мәтін ұзарса, өзгермеген бөліктің үлесі азаяды: кіріспені қысқартпай-ақ, әрекетті нақты қадаммен толықтырсаң жетеді."],
      ["Нәтижені 15 сөзге сыйғыз: ішінде өлшенген сан да, осыдан алған сабағың да тұрсын.", (x) => x.w.r >= 5 && x.w.r <= 15 && hasNum(x.v.r) && LESSON.test(x.v.r) && x.v.r.trim() !== STAR_EX.r, "Қысқа аяқталған әңгіме есте қалады: не өзгерді және енді нені басқаша істейсің."],
      ["Сабақтағы мысалды бір жарым есе ұзарт, бірақ құрал бірде-бір ескерту бермесін.", (x) => x.tot >= 1.5 * EXN && !x.tips, "Бөліктердің үлесі сақталып ұзарды: жақсы толықтыру - жаңа қадам не дерек, айтылғанды қайталау емес."],
    ]);
    const draw = () => {
      const v = readForm(f), w = { s: words(v.s), t: words(v.t), a: words(v.a), r: words(v.r) }, tot = w.s + w.t + w.a + w.r;
      root.querySelectorAll("[data-bar] i").forEach((i) => { i.style.flexGrow = tot ? w[i.className] : 1; });
      const tips = [], iN = (noNouns(v.a).match(KK_I) || []).length + (v.a.match(/\bI\b/g) || []).length, weN = (noTraits(v.a).match(KK_WE) || []).length + (v.a.match(/\bwe\b/gi) || []).length;
      if (tot) {
        if (tot < 80) tips.push("Жауап әлі қысқа: сұхбатта бір әңгіме 1,5-2 минут болады, бұл шамамен 200-260 сөз.");
        if (tot > 280) tips.push("Жауап екі минуттан асып кетті: жағдайды қысқартып, бір ғана желі қалдыр.");
        if (w.a < tot * 0.5) tips.push("Әрекет бөлігі қысқа: жауаптың жартысынан көбі сенің не істегенің болсын.");
        if (w.s + w.t > tot * 0.35) tips.push("Жағдай мен міндет ұзын: 1-2 сөйлемге қысқарт.");
        if (v.r.trim() && !hasNum(v.r)) tips.push("Нәтижеде сан жоқ: не өзгергенін өлшеп, цифрмен жаз.");
        if (!v.r.trim()) tips.push("Нәтижесіз жауап толық емес.");
        const sen = P.flatMap((k) => v[k].split(/[.!?\n]+/)).map((x) => x.trim().toLowerCase()).filter((x) => words(x) >= 4);
        if (new Set(sen).size < sen.length) tips.push("Бір сөйлем екі рет тұр: қайталауды алып таста.");
        if (weN > iN) tips.push("Әрекетте «біз» көп: өз үлесіңді «мен» деп айт.");
        else if (!iN && w.a >= 8) tips.push("Әрекетте кім істегені көрінбейді: етістікті 1-жақпен жаз.");
      }
      const share = tot ? Math.round(100 * (w.s + w.t) / tot) : 0;
      root.querySelector("[data-s]").innerHTML = tot ? `<b>${fmt(tot)}</b> сөз, айтуға шамамен ${mmss(tot)}. Әрекеттің үлесі: ${Math.round(100 * w.a / tot)}%.` : "Төрт бөлікті жаз не сабақтың мысалын аш: жолақ әр бөліктің үлесін көрсетеді.";
      root.querySelector("[data-w]").textContent = tot ? `Сөз саны: S ${w.s}, T ${w.t}, A ${w.a}, R ${w.r}. Жағдай мен міндеттің үлесі: ${share}%. Әрекетте «мен» түріндегі етістік: ${iN}, «біз» түріндегі сөз: ${weN}.` : "";
      root.querySelector("[data-t]").innerHTML = LI(tot && !tips.length ? [tot < 1.5 * WPM ? "Құрылымы жақсы, қысқа жазбаға жетеді. Дауыстап айтқанда әрекетті толықтырып, 1,5-2 минутқа жеткіз." : "Құрылымы жақсы: енді дауыстап, уақыт өлшеп айтып көр."] : tips);
      if (smp.keep()) put("star_now", v);
      tried({ v, w, tot, tips: tips.length, share });
    };
    let gone = null, sure = -1;
    const list = () => {
      const st = saved();
      root.querySelector("[data-l]").innerHTML = (st.length ? st.map((x, i) => `<li><b>${esc(x.q)}</b> <small>${esc(dmy(x.at))}</small> <button type="button" class="mk-link" data-open="${i}" aria-label="Ашу: ${esc(x.q)}">Ашу</button> <button type="button" class="mk-x" data-del="${i}" aria-label="${esc(x.q)}: өшіру">×</button></li>`).join("") : "<li class=\"mk-empty\">Әзірге жоқ. Сұхбатқа 5-6 әңгіме дайындаған дұрыс.</li>")
        + (gone ? '<li class="mk-empty">Жауап өшірілді. <button type="button" class="mk-link" data-undo>Қайтару</button></li>' : "");
    };
    f.addEventListener("input", () => { sure = -1; m.textContent = ""; draw(); });
    f.addEventListener("change", draw);
    root.querySelector("[data-save]").addEventListener("click", () => {
      const v = readForm(f), st = saved();
      if (!v.a.trim() || !v.r.trim()) { m.textContent = "Әрекет пен нәтижені толтыр."; return; }
      if (smp.pure()) { m.textContent = "Бұл - сабақтың мысалы: өз әңгімеңді жаз."; return; }
      if (st.some((x) => same(x, v))) { m.textContent = "Бұл жауап сақталып тұр."; return; }
      if (st.length >= 12) { m.textContent = "Тізімде 12 жауап бар: алдымен ескісін өшір."; return; }
      st.unshift({ q: v.q, s: v.s, t: v.t, a: v.a, r: v.r, at: today() });
      put("star", st);
      m.textContent = "Сақталды ✓";
      gone = null;
      list();
    });
    root.querySelector("[data-l]").addEventListener("click", (e) => {
      const st = saved(), b = e.target, o = b.getAttribute("data-open"), d = b.getAttribute("data-del");
      if (o != null && st[o]) {
        const v = readForm(f);
        if (sure !== +o && P.some((k) => v[k].trim()) && !smp.pure() && !st.some((x) => same(x, v))) { sure = +o; m.textContent = "Жазып отырған жауабың сақталмаған. Алдымен сақта не «Ашу» батырмасын тағы бас."; m.scrollIntoView({ block: "nearest" }); return; }
        sure = -1; m.textContent = ""; fillForm(f, st[o]); draw(); f.querySelector("[name=a]").focus();
      }
      if (d != null) { gone = [+d, st.splice(+d, 1)[0]]; put("star", st); list(); }
      if (b.hasAttribute("data-undo") && gone) { st.splice(gone[0], 0, gone[1]); gone = null; put("star", st); list(); }
    });
    draw(); list();
  }

  // ================================================================ 10. Сұхбат тренажері
  const RATE = ["Құрылым", "Дәлдік және мысал", "Түсініктілік"];
  function toolInterview(root) {
    const cats = DATA.cats || {}, LIMIT = 120;
    const all = Object.keys(cats).flatMap((c) => cats[c].map(([q, pts]) => ({ c, q, pts })));
    root.innerHTML = `<div class="mk-row"><label class="mk-f"><span>Санат</span><select name="c"><option value="">Барлық санат</option>${Object.keys(cats).map((c) => `<option>${esc(c)}</option>`).join("")}</select></label>
      <p class="mk-f mk-f-b"><button type="button" class="btn gold" data-next>Сұрақ алу</button></p></div>
      <div class="mk-iv" data-card hidden><p class="mk-iv-c" data-cat></p><p class="mk-iv-q" data-q tabindex="-1"></p>
        <p class="mk-timer"><span data-tm>2:00</span> <button type="button" class="btn secondary" data-done>Жауап бердім</button></p>
        <div data-eval hidden><p class="mk-note" data-used></p><h3>Жақсы жауапта</h3><ul class="mk-tips" data-pts></ul>
          <fieldset class="mk-rate"><legend>Өзіңді бағала (1 - әлсіз, 4 - күшті)</legend>${RATE.map((k, i) => `<p><span>${k}</span>${[1, 2, 3, 4].map((n) => `<label><input type="radio" name="r${i}" value="${n}" aria-label="${k}: ${n}"> ${n}</label>`).join("")}</p>`).join("")}</fieldset>
          <p><button type="button" class="btn gold" data-save>Сақтау</button> <span class="mk-msg" data-m aria-live="polite"></span></p></div></div>
      <p class="mk-score" data-st aria-live="polite"></p><p class="mk-note" data-low></p><ul class="mk-tips" data-weak></ul>`;
    let cur = null, timer = null, t0 = 0, used = 0, kept = false;
    const tm = root.querySelector("[data-tm]"), log = () => arr("iv").filter((x) => typeof x.q === "string" && isFinite(x.sc));
    const lastOf = (iv) => { const o = {}; iv.forEach((x) => { if (!(x.q in o)) o[x.q] = x.sc; }); return o; };   // жазба жаңасынан ескісіне қарай тұр
    const tried = tries(root, "interview", [
      ["Екі түрлі санаттан бір-бір сұраққа дауыстап жауап беріп, өзіңді бағала.", (x) => new Set(x.iv.map((r) => r.c).filter(Boolean)).size >= 2, "Санат ауысса, жауаптың түрі де ауысады: бірінде оқиға айтасың, екіншісінде ұғымды түсіндіресің."],
      ["Бір жауапқа бір минуттан артық сөйле, бірақ таймер нөлге жетпей аяқта да, бағасын сақта.", (x) => x.used > 60 && x.used < LIMIT, "Осы аралыққа негізгі ой, бір мысал және қорытынды сыяды. Уақытты сезу жаттығумен ғана келеді."],
      ["Өзіңді 6 не одан төмен бағалаған сұраққа қайта оралып, бағасын кемінде 2 ұпайға көтер.", (x) => x.iv.some((r, i) => x.iv.slice(i + 1).some((p) => p.q === r.q && p.sc <= 6 && r.sc >= p.sc + 2)), "Екінші жолы сөз іздемейсің: негізгі тармақтар есіңде, күшің мысал мен ретке жұмсалады."],
    ]);
    const stop = () => { if (timer) clearInterval(timer); timer = null; };
    const secs = () => Math.floor((Date.now() - t0) / 1000);
    const tick = () => { const left = LIMIT - secs(), a = Math.abs(left); tm.textContent = `${left < 0 ? "−" : ""}${Math.floor(a / 60)}:${String(a % 60).padStart(2, "0")}`; tm.classList.toggle("is-over", left <= 0); };
    const stats = () => {
      const iv = log(), low = root.querySelector("[data-low]"), st = root.querySelector("[data-st]"), weakBox = root.querySelector("[data-weak]");
      if (!iv.length) { st.textContent = "Әзірге жаттығу жоқ. Бес жаттығудан кейін өтінімге дайын пакеттің тармағы белгіленеді."; low.textContent = weakBox.innerHTML = ""; return; }
      const avg = iv.reduce((s, x) => s + x.sc, 0) / iv.length;
      st.innerHTML = `<b>${iv.length}</b> жаттығу, орташа баға <b>${avg.toFixed(1).replace(".", ",")} / 12</b>.`;
      const rs = iv.filter((x) => Array.isArray(x.r) && x.r.length === 3), m = RATE.map((k, i) => [k, rs.reduce((s, x) => s + x.r[i], 0) / (rs.length || 1)]).sort((a, b) => a[1] - b[1]);
      low.textContent = rs.length && m[2][1] - m[0][1] > 0.05 ? `Ең төмен өлшемің: «${m[0][0]}», орташа ${dec(m[0][1])} / 4. Келесі жауапта алдымен соған көңіл бөл.` : "";
      const last = lastOf(iv);
      weakBox.innerHTML = LI(Object.keys(last).filter((q) => last[q] <= 6).slice(0, 3).map((q) => `Қайталау керек: ${q}`));
    };
    root.querySelector("[data-next]").addEventListener("click", () => {
      const c = root.querySelector("[name=c]").value, pool = all.filter((x) => !c || x.c === c), last = lastOf(log());
      // алдымен соңғы бағасы төмен сұрақ, сосын әлі берілмегені, сосын кез келгені; бір сұрақ қатарынан екі рет түспейді
      const next = pool.filter((x) => !cur || x.q !== cur.q), weak = next.filter((x) => last[x.q] <= 6), fresh = next.filter((x) => !(x.q in last));
      const from = weak.length ? weak : fresh.length ? fresh : next.length ? next : pool;
      cur = from[Math.floor(Math.random() * from.length)];
      root.querySelector("[data-card]").hidden = false;
      root.querySelector("[data-cat]").textContent = cur.c;
      root.querySelector("[data-q]").textContent = cur.q;
      root.querySelector("[data-eval]").hidden = true;
      root.querySelector("[data-done]").hidden = false;
      root.querySelector("[data-pts]").innerHTML = LI(cur.pts);
      root.querySelectorAll(".mk-rate input").forEach((i) => { i.checked = false; });
      root.querySelector("[data-m]").textContent = "";
      stop(); kept = false; used = 0; t0 = Date.now(); tick();
      timer = setInterval(tick, 250);   // сағатқа қарайды: бет артта тұрса да, уақыт қалып қоймайды
      root.querySelector("[data-q]").focus();
    });
    root.querySelector("[data-done]").addEventListener("click", (e) => {
      if (timer) used = secs();
      tick(); stop();
      e.target.hidden = true;
      root.querySelector("[data-used]").textContent = `Жауап уақыты: ${clock(used)}. ` + (used < 30 ? "Бұл өте қысқа: келесіде бір мысал қос." : used > LIMIT ? "Екі минуттан асты: келесіде негізгі ойдан баста." : "Енді жауабыңды тармақтармен салыстыр.");
      root.querySelector("[data-eval]").hidden = false;
      root.querySelector(".mk-rate input").focus({ preventScroll: true });
    });
    root.querySelector("[data-save]").addEventListener("click", () => {
      const r = [0, 1, 2].map((i) => +((root.querySelector(`.mk-rate input[name=r${i}]:checked`) || {}).value || 0));
      const m = root.querySelector("[data-m]");
      if (r.some((x) => !x)) { m.textContent = "Үш өлшемнің бәрін бағала."; return; }
      const iv = log(), rec = { q: cur.q, c: cur.c, sc: r[0] + r[1] + r[2], at: today(), r };
      if (kept) iv[0] = rec; else iv.unshift(rec);   // бір жауап екі рет басылса, екі жаттығу болып саналмайды
      m.textContent = kept ? "Бағасы жаңарды ✓" : "Сақталды ✓ Келесі сұраққа өт.";
      kept = true;
      put("iv", iv.slice(0, 300));
      stats();
      tried({ iv, used });
    });
    stats();
  }

  // ================================================================ 11. Баға мен мерзім
  // Ашылғанда сабақтағы мысал тұрады: 440 000 × 12 ÷ (20 × 52) ≈ 5 077 ₸/сағ, 20 сағ + 25% = 25 сағ, бағасы ≈ 126 900 ₸
  const RATE_EX = { inc: "400 000", exp: "40 000", hw: "20", tax: "", buf: "25", pre: "50", tasks: [["Беттің құрылымы мен мәтінін келісу", 3], ["Макет", 6], ["Телефон мен компьютерге бейімдеу", 6], ["Байланыс формасы", 3], ["Хостинг пен домен", 2]] };
  function toolRate(root) {
    const old = obj("rate"), saved = Object.keys(old).length ? { ...flat("rate"), tasks: old.tasks } : RATE_EX;
    root.innerHTML = `<div class="mk-grid2"><div><h3>Сағаттық мөлшерлеме</h3>
      <div class="mk-row">${field("inc", "Айлық қалаған табыс, ₸", "400 000", "number")}${field("exp", "Айлық шығын, ₸ (интернет, құрал)", "0", "number")}</div>
      <div class="mk-row">${field("hw", "Ақы төленетін сағат аптасына", "20", "number")}${field("tax", "Салық және төлемдер, %", "өз режиміңе сай", "number")}</div>
      <h3>Жобаны бағалау</h3><div data-rows></div><p><button type="button" class="btn secondary" data-add>Тапсырма қосу</button></p>
      <div class="mk-row">${field("buf", "Қор, %", "25", "number")}${field("pre", "Алдын ала төлем, %", "50", "number")}</div></div>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-h></p><p class="mk-note" data-hn></p><p class="mk-big" data-p></p><p class="mk-note" data-d></p><ul class="mk-tips" data-t></ul><pre class="mk-pre" data-o></pre><p><button type="button" class="btn secondary" data-copy>Көшіру</button></p></div></div>`;
    const rows = root.querySelector("[data-rows]"), form = root.querySelector(".mk-grid2 > div");
    const addRow = (t, h) => {
      const d = document.createElement("div"); d.className = "mk-row mk-task";
      d.innerHTML = `<label class="mk-f" style="flex:1 1 130px"><span>Тапсырма</span><input data-tt value="${esc(t || "")}" autocomplete="off"></label><label class="mk-f mk-f-s" style="flex:0 1 84px"><span>Сағат</span><input data-th type="text" inputmode="decimal" autocomplete="off" value="${esc(h ? String(h).replace(".", ",") : "")}"></label><button type="button" class="mk-x" aria-label="Тапсырманы өшіру">×</button>`;
      rows.appendChild(d);
    };
    (Array.isArray(saved.tasks) ? saved.tasks.filter(Array.isArray) : RATE_EX.tasks).forEach(([t, h]) => addRow(t, h));
    fillForm(form, saved);
    const tried = tries(root, "rate", [
      ["Қалаған табысты 400 000 ₸ күйінде қалдырып, мөлшерлемені 7 000 ₸-ден асыр.", (x) => x.inc === 400000 && x.rate > 7000, "Табыс өскен жоқ, ал сағатың қымбаттады: ақылы сағат азайса не шығын мен салық көбейсе, әр сағатқа түсетін жүк артады."],
      ["Жобаны 80 000 ₸-ге сыйғыз: кемінде екі тапсырма қалсын, мөлшерлеме 5 000 ₸-ден, қор 25%-дан төмен болмасын.", (x) => x.price > 0 && x.price <= 80000 && x.rate >= 5000 && x.buf >= 25 && x.n >= 2, "Бағаны жұмыс көлемімен түсірдің. Мөлшерлемені не қорды қыссаң, айырмасын өз уақытыңмен төлер едің."],
      ["Салық 20% болсын. Табыс пен шығынға тимей, мөлшерлемені қайтадан 5 077 ₸ маңына әкел.", (x) => x.inc === 400000 && x.exp === 40000 && Math.abs(x.tax - 20) < 0.01 && Math.abs(x.rate - 5077) <= 40, "20 емес, 25 ақылы сағат керек болды: 20% салық мөлшерлемені 25%-ға өсіреді, өйткені 1 ÷ 0,8 = 1,25."],
    ]);
    let summary = "";
    const draw = () => {
      const out = [], v = readForm(form), F = (k) => form.querySelector(`[name=${k}]`);
      const inc = limF(F("inc"), 0, 1e9, 0, "Айлық табыс", " ₸", out, true), exp = limF(F("exp"), 0, 1e9, 0, "Айлық шығын", " ₸", out, true), hw = limF(F("hw"), 1, 80, 20, "Ақылы сағат", " сағ", out);
      const tax = limF(F("tax"), 0, 90, 0, "Салық және төлемдер", "%", out), buf = limF(F("buf"), 0, 300, 25, "Қор", "%", out), pre = limF(F("pre"), 0, 100, 50, "Алдын ала төлем", "%", out);
      const monthH = hw * 52 / 12;
      const rate = inc > 0 ? (inc + exp) / (1 - tax / 100) / monthH : 0;
      const tasks = [...rows.querySelectorAll(".mk-task")].map((r, i) => {
        const t = r.querySelector("[data-tt]"), h = r.querySelector("[data-th]");
        t.setAttribute("aria-label", `${i + 1}-тапсырма`); h.setAttribute("aria-label", `${i + 1}-тапсырма, сағат`); r.querySelector("button").setAttribute("aria-label", `${i + 1}-тапсырманы өшіру`);
        return [t.value.trim(), limF(h, 0, 1000, 0, `${i + 1}-тапсырма`, " сағ", out)];
      }).filter(([t, h]) => t || h);
      const base = tasks.reduce((s, [, h]) => s + h, 0), total = base * (1 + buf / 100), price = total * rate, weeks = total / hw;
      root.querySelector("[data-h]").innerHTML = rate ? `<b>${fmt(rate)} ₸</b> / сағат` : "Айлық табысты енгіз";
      root.querySelector("[data-hn]").textContent = rate ? `Айына шамамен ${fmt(monthH)} ақылы сағат. ${tax ? "Салық есепке кірді: пайызын тіркеу түріңе сай ресми дереккөзден тексер." : "Салық әлі кірген жоқ: пайызын тіркеу түріңе сай ресми дереккөзден қарап, өзің енгіз."}` : "";
      root.querySelector("[data-p]").innerHTML = base ? `<b>${dec(total, 2)} сағ</b> (${dec(base, 2)} + ${dec(buf)}% қор)${rate ? ` · <b>${fmt(price)} ₸</b>` : ""}` : "Тапсырмалар мен сағатын жаз";
      root.querySelector("[data-d]").textContent = base ? `Мерзімі: аптасына ${dec(hw, 2)} ақылы сағатпен шамамен ${dec(weeks)} апта. Қорға ${dec(total - base, 2)} сағат бөлінді${rate ? `, ол ${fmt((total - base) * rate)} ₸ тұрады` : ""}: күтпеген жұмыс соның есебінен істеледі.` : "";
      if (hw > 40 && hw <= 80) out.push("Аптасына 40-тан көп ақылы сағат: хат алмасуға, тапсырыс іздеуге және демалысқа уақыт қалмайды.");
      if (base && buf < 20) out.push("Қор аз: бір күтпеген кідіріс пайданы жеп қоюы мүмкін.");
      if (tasks.some(([t, h]) => t && !h)) out.push("Сағаты жазылмаған тапсырма бар: бағаға ол әзірге кірген жоқ.");
      if (tasks.some(([, h]) => h > 6)) out.push("6 сағаттан ұзақ тапсырманы ұсағырақ бөлшекке бөл: ірі жұмыстың уақытын дәл болжау қиын.");
      root.querySelector("[data-t]").innerHTML = LI(out);
      const pay = pre <= 0 ? "Төлем: жұмыс тапсырылғанда толық." : pre >= 100 ? "Төлем: толығымен алдын ала." : `Төлем: ${dec(pre)}% алдын ала (${fmt(price * pre / 100)} ₸), қалғаны тапсырғанда.`;
      summary = base ? ["Жұмыс:", ...tasks.map(([t, h]) => `- ${t || "тапсырма"}: ${dec(h, 2)} сағ`), `Барлығы, қормен: ≈${dec(total, 2)} сағ.`, `Мерзімі: ≈${Math.max(1, Math.ceil(weeks - 1e-9))} апта.`,
        ...(rate ? [`Бағасы: ${fmt(price)} ₸.`, pay] : []),
        "Шартқа кірмейтін қосымша тілек бөлек бағаланады."].join("\n") : "";
      root.querySelector("[data-o]").textContent = whole(summary);
      put("rate", { ...v, tasks });
      tried({ inc, exp, tax, buf, rate, price, n: tasks.filter(([, h]) => h).length });
    };
    root.addEventListener("input", draw);
    root.querySelector("[data-add]").addEventListener("click", () => { addRow("", ""); draw(); rows.lastChild.querySelector("input").focus(); });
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
      if (q < 0) {   // оқушы сөйлемді өзі нүктемен аяқтаса, үлгінің тынысы қосарланбайды
        let x = (v[inner] || "").trim();
        if (/[.!?…]$/.test(x)) { if (t[j] === ".") j++; else if (t[j] === "?" || t[j] === ",") x = x.replace(/[.!?…]+$/, ""); }
        out += x;
      } else {
        const key = inner.slice(0, q), rest = inner.slice(q + 1);
        let d = 0, bar = -1;
        for (let k = 0; k < rest.length; k++) { if (rest[k] === "{") d++; else if (rest[k] === "}") d--; else if (rest[k] === "|" && !d) { bar = k; break; } }
        const yes = bar < 0 ? rest : rest.slice(0, bar), no = bar < 0 ? "" : rest.slice(bar + 1);
        out += fill((v[key] || "").trim() ? yes : no, v);
      }
      i = j;
    }
    return out.replace(/ +\n/g, "\n").trim();
  }
  // Өрістің ережелері (сөздің түріне қарайды, мағынасына емес): [шарты бұзылды ма, кеңес]
  const PAST = /^(?:(?:also|already|just)\s+)?(?:(?!\w*eed\b)[a-z]{2,}ed|built|rebuilt|wrote|written|rewrote|made|ran|run|did|done|set|found|read|sent|got|began|went|gone|met|took|taken|spent|put|cut|left|kept|gave|saw|had|came|learnt|taught|split|fixed)\b/i;
  const JUDGE = /\b(?:you|your|bad|badly|wrong|stupid|terrible|awful|ugly|horrible|lazy)\b/i;
  const PH_RULE = {
    "standup.y": [[(x) => !PAST.test(x), "Кеше істеген ісіңді өткен шақтағы етістіктен баста: finished, fixed, wrote."]],
    "standup.t": [[(x) => /^(?:to|i|i'm|will|going)\b/i.test(x) || /^(?!(?:bring|embed|need|feed|speed|shed)\b)[a-z]+(?:ing|ed)\b/i.test(x), "«I'm going to» үлгіде бар: етістікті бастапқы түрінде жаз (add, fix, write)."]],
    "standup.b": [[(x) => words(x) < 4, "Кедергіні нақтыла: не жетпей тұр және оны кім бере алады?"]],
    "pr.what": [[(x) => words(x) < 3, "Өзгерісті толығырақ айт: бөтен адам кодты ашпай түсінсін."]],
    "pr.why": [[(x) => words(x) < 4, "Себебін толығырақ жаз: бұған дейін пайдаланушыға не кедергі болды?"]],
    "pr.test": [[(x) => words(x) < 4, "Тексеру қадамын жаз: қай бетті ашады, не істейді, не көреді?"]],
    "review.idea": [[(x) => /^(?:could|we|you|i|to|please)\b/i.test(x), "«Could we» үлгіде бар: бірден етістіктен баста (split, rename, move)."], [(x) => JUDGE.test(x), "Ұсыныста адамға не бағаға қатысты сөз бар: кодта нақты не өзгеретінін айт."]],
    "review.reason": [[(x) => JUDGE.test(x), "Себепте адамға не бағаға қатысты сөз бар: өзгеріс кодқа не беретінін айт."], [(x) => words(x) < 4, "Себебін толық сөйлеммен жаз: it would make ..."]],
    "help.goal": [[(x) => /^(?:to|i|i'm)\b/i.test(x), "«I'm trying to» үлгіде бар: бірден етістіктен баста (run, install, connect)."]],
    "help.tried": [[(x) => !PAST.test(x), "«I've already» дегеннен кейін етістіктің өткен шақ түрі керек: checked, restarted, read."]],
    "help.error": [[(x) => /(?:does ?n['’]?t|does not|not|is ?n['’]?t) work|broken/i.test(x) || words(x) < 3, "Қатенің дәл мәтінін терминалдан көшір: «жұмыс істемейді» деген сөзден себебі көрінбейді."]],
    "estimate.time": [[(x) => !/\d|\b(?:today|tomorrow|tonight|weeks?|months?|days?|hours?|minutes?|(?:mon|tues|wednes|thurs|fri|satur|sun)day|morning|noon|evening|end of)\b/i.test(x), "Мерзімді дәл ата: by Thursday, in two days."]],
    "estimate.risk": [[(x) => words(x) < 3, "Тәуекелді нақтыла: неге байланысты кешігуі мүмкін?"]],
  };
  const MID = ["standup.y", "standup.t", "review.idea", "review.reason", "help.goal", "help.tried", "estimate.task", "estimate.time"];   // сөйлемнің ортасында тұратын өрістер
  function toolPhrases(root) {
    const ph = DATA.ph || [], mem = obj("phrases"), val = isObj(mem.v) ? Object.fromEntries(Object.entries(mem.v).filter(([, x]) => isObj(x))) : {};
    root.innerHTML = `<label class="mk-f mk-f-s"><span>Жағдай</span><select name="k">${ph.map(([k, n]) => `<option value="${k}">${esc(n)}</option>`).join("")}</select></label>
      <div class="mk-grid2"><div data-f></div><div class="mk-out" aria-live="polite"><p class="mk-score" data-s></p><pre class="mk-pre" lang="en" data-o></pre><ul class="mk-tips" data-t></ul><p class="mk-note" data-x></p><p><button type="button" class="btn secondary" data-copy>Көшіру</button></p></div></div>`;
    const sel = root.querySelector("[name=k]"), box = root.querySelector("[data-f]");
    if (ph.some((p) => p[0] === mem.k)) sel.value = mem.k;
    const cur = () => ph.find((p) => p[0] === sel.value) || ph[0];
    const free = (p, k) => p[3].includes(`{${k}?`);   // «болмаса - бос»: бос қалса, орнына мысал қойылмайды
    const tried = tries(root, "phrases", [
      ["Stand-up-қа өз кедергіңді қос: құрал оны нақтылауды сұрамасын.", (x) => x.k === "standup" && x.v.b && !x.tips.b, "«No blockers» өздігінен жоғалды: енді команда кімге және қандай көмек керегін бірден біледі."],
      ["Code review ескертуін толық өз сөзіңмен жаз: құрал бірде-бір кеңес бермесін.", (x) => x.k === "review" && x.own && !Object.keys(x.tips).length, "Ұсыныс та, себебі де код туралы: автор ақталмайды, бірден шешімді талқылайды."],
      ["Көмек сұрайтын хатты 45 сөзге сыйғыз: үш өрісі де өзіңдікі болсын, кеңес қалмасын.", (x) => x.k === "help" && x.own && !Object.keys(x.tips).length && x.n <= 45, "Қысқа хатта да мақсат, істеп көргенің және қате бар: көмектесетін адам қайта сұрамай-ақ жауап береді."],
    ]);
    const form = () => {
      const p = cur(), v = val[p[0]] || {};
      box.innerHTML = p[2].map(([k, l, ex]) => `<label class="mk-f"><span>${esc(l)}</span><input name="${k}" lang="en" placeholder="${esc(ex)}" value="${esc(v[k] || "")}" autocomplete="off"></label>`).join("");
      draw();
    };
    const mine = () => Object.fromEntries(cur()[2].map(([k]) => [k, ((box.querySelector(`[name=${k}]`) || {}).value || "").trim()]));
    const text = () => { const p = cur(), v = mine(); p[2].forEach(([k, , ex]) => { if (!v[k] && !free(p, k)) v[k] = ex; }); return fill(p[3], v); };
    const draw = () => {
      const p = cur(), v = mine(), out = text(), n = words(out), must = p[2].filter(([k]) => !free(p, k)), left = must.filter(([k]) => !v[k]), tips = {}, soft = [];
      p[2].forEach(([k, l]) => {
        const id = `${p[0]}.${k}`, x = v[k], name = l.split(" (")[0];
        if (!x) return;
        if (CYR.test(x) && k !== "error") { tips[k] = `«${name}» өрісінде қазақша сөз бар: ағылшынша жаз.`; return; }
        const bad = (PH_RULE[id] || []).find(([f]) => f(x));
        if (bad) tips[k] = bad[1];
        else if (MID.includes(id) && /^[A-Z][a-z]/.test(x)) soft.push(`«${name}» сөйлемнің ортасында тұр: жалқы есім болмаса, кіші әріптен баста.`);
      });
      root.querySelector("[data-o]").textContent = out;
      root.querySelector("[data-s]").innerHTML = left.length === must.length && !p[2].some(([k]) => v[k]) ? "Бұл - дайын мысал. Өрістерді өз сөзіңмен толтыр: мәтін бірге өзгереді." : left.length ? `Әлі мысал тұрған өріс: ${left.map(([, l]) => `«${esc(l.split(" (")[0])}»`).join(", ")}. Жібермес бұрын өз сөзіңмен ауыстыр.` : `Мәтін толық өзіңдікі: <b>${n}</b> сөз.`;
      root.querySelector("[data-t]").innerHTML = LI([...Object.values(tips), ...soft]);
      root.querySelector("[data-x]").textContent = p[4];
      val[p[0]] = v;
      put("phrases", { k: p[0], v: val });
      tried({ k: p[0], v, n, tips, own: must.every(([k, , ex]) => v[k] && v[k] !== ex) });
    };
    sel.addEventListener("change", form);
    box.addEventListener("input", draw);
    copyBtn(root.querySelector("[data-copy]"), text);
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
    // ---- кең кесте (class="mk-cards"): телефонда әр жол - карточка (career.css). Ұяшықтың атауы тақырыптан алынады, рөлдері экран оқығышқа сақталады
    const cards = () => root.querySelectorAll("table.mk-cards").forEach((t) => {
      const H = [...t.tHead.rows[0].cells].map((c) => (c.querySelector(".sr-only,.mk-sr") ? "" : c.textContent.trim()));
      t.setAttribute("role", "table");
      [t.tHead, ...t.tBodies].forEach((g) => g.setAttribute("role", "rowgroup"));
      [...t.rows].forEach((r) => {
        const top = r.parentElement === t.tHead;
        r.setAttribute("role", "row");
        [...r.cells].forEach((c, i) => {
          c.setAttribute("role", top ? "columnheader" : c.tagName === "TH" ? "rowheader" : "cell");
          if (!top && c.tagName === "TD" && c.colSpan < 2 && H[i]) c.dataset.l = H[i];
          if (!top) c.classList.toggle("is-x", !!c.querySelector(".mk-x"));
        });
      });
    });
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
    cards();
    glue(root);
    root.querySelectorAll("output").forEach((o) => o.setAttribute("aria-live", "off"));   // жүгірткі мәнін өзі айтады
    root.querySelectorAll("pre.mk-pre:not([tabindex])").forEach((x) => { x.tabIndex = 0; x.setAttribute("role", "group"); x.setAttribute("aria-label", "Дайын мәтін"); });   // биік мәтін өз ішінде жылжиды: пернетақтамен де оқылсын
    ["focusin", "pointerdown", "keydown", "click", "change", "input"].forEach((t) => root.addEventListener(t, act, true));
    ["focusin", "pointerdown"].forEach((t) => document.addEventListener(t, (e) => { if (!root.contains(e.target)) last = null; }, true));
    const mo = new MutationObserver((ms) => {
      strip();
      cards();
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
