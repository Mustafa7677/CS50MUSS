/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* AO17 «Ата-анаға апталық есеп» (ata-ana.html). Оқушы өз құрылғысында бір сілтеме не QR жасайды: ішінде тек соңғы 7 күннің белсенділігі,
   күнделікті мақсат, қатарынан күндер, академиялар мен курстардағы прогресс (KZP1.<base64url JSON>). Сілтеме ата-анаға жіберіледі де,
   есеп ата-ананың телефонында ашылады. Сервер жоқ, тіркелу жоқ: дерек тек сілтеменің өзінде. Кеңестер ережемен жасалады. */
(function () {
  "use strict";
  const W = typeof window !== "undefined" ? window : globalThis;   // node --test (tests/academy/ata.test.js)
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const b64url = (str) => (typeof btoa === "function" ? btoa(unescape(encodeURIComponent(str))) : Buffer.from(str, "utf8").toString("base64")).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const unb64url = (s) => { s = s.replace(/-/g, "+").replace(/_/g, "/"); s += "===".slice((s.length + 3) % 4); return typeof atob === "function" ? decodeURIComponent(escape(atob(s))) : Buffer.from(s, "base64").toString("utf8"); };
  const COURSES = { x: "CS50x: информатика", python: "Python", sql: "SQL: дерекқорлар", ai: "Жасанды интеллект", web: "Веб-бағдарламалау", cpp: "C++", java: "Java", en: "Ағылшын тілі", math: "Математика" };
  const MONTHS = ["қаңтар", "ақпан", "наурыз", "сәуір", "мамыр", "маусым", "шілде", "тамыз", "қыркүйек", "қазан", "қараша", "желтоқсан"];
  const DOW = ["Жс", "Дс", "Сс", "Ср", "Бс", "Жм", "Сб"];

  const iso = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const back = (dateStr, k) => { const d = new Date(dateStr + "T12:00:00"); d.setDate(d.getDate() - k); return d; };
  // Оқушы жағы: есептің деректері. days - AO17Me.days(), streak - AO17Me.streak().cur (профиль мен шаңырақтағы сан), acads - AO17Me.read().started,
  // sum - CS50KZ.summary(), meta - CS50KZ.COURSE_META
  function collect({ name, days, goal, sum, meta, today, acads, streak }) {
    const t = today || iso(new Date());
    const w = Array.from({ length: 7 }, (_, i) => Math.max(0, Math.min(999, Math.round(+(days || {})[iso(back(t, 6 - i))] || 0))));
    const c = [];
    (meta || []).forEach((m) => {
      const r = m.id === "x" ? (sum && sum.r) || "" : ((sum && sum.c) || {})[m.id] ? sum.c[m.id].r : "";
      const read = (String(r).match(/1/g) || []).length;
      if (read > 0) c.push([m.id, read, m.total]);
    });
    return { v: 1, n: String(name || "").trim().slice(0, 40), d: t, w, g: [1, 3, 5, 10].includes(+goal) ? +goal : 3, s: Math.max(0, Math.min(9999, +(streak == null ? sum && sum.s : streak) || 0)),
      k: (acads || []).filter((a) => a.type !== "course" && a.total > 0).slice(0, 8).map((a) => [a.id, a.done, a.total]), c: c.slice(0, 9), e: sum && typeof sum.e === "number" ? sum.e : null, a: Math.max(0, +(sum && sum.a) || 0) };
  }
  const encode = (data) => "KZP1." + b64url(JSON.stringify(data));
  // Ата-ана жағы: сілтемеден келген дерекке сенбейміз - бәрі қатаң тексеріледі
  function decode(code) {
    const m = String(code || "").match(/KZP1\.([A-Za-z0-9_-]{8,4000})/);
    if (!m) return null;
    let d;
    try { d = JSON.parse(unb64url(m[1])); } catch (e) { return null; }
    if (!d || d.v !== 1 || !/^\d{4}-\d{2}-\d{2}$/.test(d.d || "") || !Array.isArray(d.w) || d.w.length !== 7) return null;
    const num = (x, hi) => (Number.isFinite(+x) ? Math.max(0, Math.min(hi, Math.round(+x))) : 0);
    const c = (Array.isArray(d.c) ? d.c : []).filter((r) => Array.isArray(r) && COURSES[r[0]]).slice(0, 9)
      .map(([id, read, total]) => { const t = num(total, 500) || 1; return [id, Math.min(num(read, 500), t), t]; });
    // Академия: сілтемеде тек id мен сан жүреді, атауы ашылған беттің өз каталогынан алынады (бөгде мәтін өтпейді)
    const k = (Array.isArray(d.k) ? d.k : []).filter((r) => Array.isArray(r) && /^[a-z0-9-]{1,24}$/.test(r[0])).slice(0, 8)
      .map(([id, done, total]) => { const t = num(total, 500) || 1; return [id, Math.min(num(done, 500), t), t]; });
    return { v: 1, n: typeof d.n === "string" ? d.n.slice(0, 40) : "", d: d.d, w: d.w.map((x) => num(x, 999)), g: [1, 3, 5, 10].includes(+d.g) ? +d.g : 3, s: num(d.s, 9999), k, c,
      e: d.e == null ? null : num(d.e, 100), a: num(d.a, 999) };
  }
  // [атауы, өтілген сабақ, барлығы]: каталогта жоқ академия көрсетілмейді
  const acadRows = (d) => { const M = W.AO17Me, L = M && W.AO_CATALOG ? M.academies(W.AO_CATALOG) : []; return (d.k || []).map(([id, n, t]) => { const a = L.find((x) => x.id === id); return a ? [a.kk, n, t] : null; }).filter(Boolean); };
  // Есептің мәтіні: сандар және ата-анаға ережемен жасалған кеңес
  function report(d, now) {
    const active = d.w.filter((x) => x > 0).length, goalDays = d.w.filter((x) => x >= d.g).length, total = d.w.reduce((s, x) => s + x, 0);
    const from = back(d.d, 6), to = new Date(d.d + "T12:00:00");
    const span = `${from.getDate()} ${MONTHS[from.getMonth()]} - ${to.getDate()} ${MONTHS[to.getMonth()]}`;
    const age = Math.round((new Date((now || iso(new Date())) + "T12:00:00") - to) / 86400000);
    const tips = [];
    if (active <= 1) tips.push("Бұл аптада оқу аз болды. Бірге кесте құрыңыз: күніне 15-20 минут, бір уақытта (мысалы, кешкі астан кейін).");
    else if (active <= 4) tips.push(`Апта ішінде ${active} күн оқыды. Тұрақтылық маңызды: аптасына кемінде 5 күнге жеткізуге көмектесіңіз.`);
    else tips.push(`Апта бойы ${active} күн оқыды - бұл жақсы әдет. Мақтап, еңбегін байқағаныңызды айтыңыз.`);
    if (d.s >= 7) tips.push(`${d.s} күн қатарынан оқыды. Бұл үлкен еңбек.`);
    const ac = acadRows(d);
    if (ac.length) tips.push(`Сұраңыз: «${ac[0][0]}: соңғы сабақта не үйрендің? Маған бір нәрсе түсіндіріп берші». Түсіндіру - ең жақсы қайталау.`);
    else if (d.c.length) {
      const top = d.c.slice().sort((a, b) => b[1] / b[2] - a[1] / a[2])[0];
      tips.push(`Сұраңыз: «${COURSES[top[0]]} курсында не үйрендің? Маған бір нәрсе түсіндіріп берші». Түсіндіру - ең жақсы қайталау.`);
    } else tips.push("Сабақты әлі бастамаған. Бірге бір академия таңдаңыз: мысалы, қаржылық сауаттылық пен ЖИ сауаттылығының сабақтары тіркелусіз ашылады.");
    if (d.e != null && d.e < 60) tips.push(`Қорытынды емтиханның ең жақсы нәтижесі ${d.e}%. Қателерін бірге қарап шығуды ұсыныңыз.`);
    return { span, active, goalDays, total, age, tips, title: d.n ? `${d.n}: апталық есеп` : "Апталық есеп" };
  }
  function reportHtml(d, now) {
    const R = report(d, now), mx = Math.max(d.g, ...d.w, 1);
    const rows = (L) => `<ul class="aa-courses">${L.map(([t, r, n]) => `<li><span>${esc(t)}</span><span class="aa-pct" style="--p:${Math.round((r / n) * 100)}%"></span><b>${r} / ${n}</b></li>`).join("")}</ul>`, ac = acadRows(d);
    const bars = d.w.map((x, i) => { const day = back(d.d, 6 - i); return `<li class="aa-day${x >= d.g ? " is-goal" : ""}"><span class="aa-bar" style="--h:${Math.round((x / mx) * 100)}%"><b>${x}</b></span><small>${DOW[day.getDay()]}</small></li>`; }).join("");
    return `<h2>${esc(R.title)}</h2><p class="aa-span">${esc(R.span)}${R.age > 7 ? ` · <b>есеп ${R.age} күн бұрын жасалған, жаңасын сұраңыз</b>` : ""}</p>
      <div class="aa-cols"><p><b>${R.active}</b><span>/ 7 күн оқыды</span></p><p><b>${R.goalDays}</b><span>күн мақсатқа жетті (күніне ${d.g} әрекет)</span></p><p><b>${d.s}</b><span>күн қатарынан</span></p></div>
      <ol class="aa-week" aria-label="Күн сайынғы әрекет саны">${bars}</ol>
      ${ac.length ? `<h3>Академиялар: тесті тапсырылған сабақ</h3>${rows(ac)}` : ""}${d.c.length ? `<h3>Курстар: оқылған лекция</h3>${rows(d.c.map(([id, r, t]) => [COURSES[id], r, t]))}` : ""}
      ${d.e != null ? `<p>Қорытынды емтихан (CS50x): ең жақсы нәтиже <b>${d.e}%</b>.</p>` : ""}
      <h3>Ата-анаға кеңес</h3><ul class="aa-tips">${R.tips.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>
      <p class="aa-note">Бұл есеп оқушының өз құрылғысындағы деректен жасалды және тек осы сілтеменің ішінде тұр. AO17 серверіне ештеңе жіберілмейді.</p>`;
  }

  async function init(root) {
    const K = W.CS50KZ || {};
    const view = root.querySelector(".aa-report"), maker = root.querySelector(".aa-make");
    const fromHash = decode(location.hash);
    // академиялардың атауы мен оқушының күндері осы екі файлдан; жүктелмесе, есеп академиясыз шығады
    const names = (async () => { if (!K.loadScript) return; if (!W.AO_CATALOG) await K.loadScript("assets/js/ao-catalog.js"); if (!W.AO17Me) await K.loadScript("assets/js/ao-wings-me.js"); })().catch(() => {});
    if (fromHash) {   // атаулар 3 секундта келмесе, есеп күтпей шығады, келген соң толығады
      const show = () => { view.hidden = false; view.innerHTML = reportHtml(fromHash); };
      const t = setTimeout(show, 3000);
      names.then(() => { clearTimeout(t); show(); });
    }
    else if (/KZP1/.test(location.hash)) { view.hidden = false; view.innerHTML = '<p class="aa-err">Сілтеме бүлінген не толық көшірілмеген. Оқушыдан жаңа сілтеме сұраңыз.</p>'; }
    const nameIn = maker.querySelector("[name=name]"), out = maker.querySelector(".aa-out");
    const KEY = "ao17:ata";
    try { nameIn.value = JSON.parse(localStorage.getItem(KEY) || "{}").name || ""; } catch (e) { /* бос */ }
    maker.querySelector("form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const read = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (x) { return d; } };
      await names;
      const M = W.AO17Me, get = (k) => { try { return localStorage.getItem(k); } catch (x) { return null; } }, days = M ? M.days(get) : read("cs50kz:days", {});
      const data = collect({ name: nameIn.value, days, streak: M ? M.streak(days).cur : null, acads: M && W.AO_CATALOG ? M.read(get, { catalog: W.AO_CATALOG }).started : [], goal: read("cs50kz:goal", 3), sum: K.summary ? K.summary(nameIn.value) : {}, meta: K.COURSE_META || [] });
      try { localStorage.setItem(KEY, JSON.stringify({ name: data.n })); } catch (x) { /* жеке режим */ }
      const url = new URL("ata-ana.html", K.ROOT_URL || location.href).href + "#" + encode(data);
      out.hidden = false;
      out.querySelector(".aa-link").value = url;
      out.querySelector(".aa-wa").href = "https://wa.me/?text=" + encodeURIComponent("AO17: менің апталық есебім " + url);
      out.querySelector(".aa-preview").innerHTML = reportHtml(data);
      const qrBox = out.querySelector(".aa-qr");
      try {
        if (!W.qrcode && K.loadScript) await K.loadScript("assets/vendor/qrcode/qrcode.js");
        const qr = W.qrcode(0, "L"); qr.addData(url); qr.make();
        qrBox.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
      } catch (x) { qrBox.textContent = ""; }
    });
    maker.querySelector(".aa-copy").addEventListener("click", (e) => {
      const v = maker.querySelector(".aa-link").value, b = e.currentTarget;
      const done = () => { b.textContent = "Көшірілді ✓"; setTimeout(() => { b.textContent = "Көшіру"; }, 1600); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(v).then(done, () => {});
    });
  }

  W.AO17Ata = { collect, encode, decode, report, reportHtml, COURSES };
  if (typeof document !== "undefined") {
    const go = () => { const r = document.querySelector(".aa"); if (r) init(r); };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go); else go();
  }
})();
