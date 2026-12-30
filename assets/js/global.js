/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* AO17 Әлемдік нарық академиясының 12 құралы (tools/academy/global_.py). Қозғалтқыш - assets/js/career.js: ол осы файлдан кейін жүктеліп,
   window.AO17SkillTools-тағы құралдарды (root, h) деп шақырады, ал window.AO17SkillPack ережелерімен «Әлемдік нарыққа дайын пакетті» белгілейді.
   Түсіндірме қазақша, құрастырылатын мәтін (хат, түйіндеме, ұсыныс, мотивациялық хат) ағылшынша. Барлық есеп браузерде, дерек ешқайда жіберілмейді. */
(function () {
  "use strict";
  const num = (v, d) => { const x = parseFloat(String(v == null ? "" : v).replace(",", ".").replace(/\s/g, "")); return isFinite(x) ? x : d; };
  const CYR = /[А-Яа-яЁёӘәІіҢңҒғҮүҰұҚқӨөҺһ]/;
  const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
  const T = window.AO17SkillTools = window.AO17SkillTools || {};
  const checks = (h, list) => list.map(([t, ok, tip]) => `<li class="${ok ? "is-ok" : "is-no"}"><b>${ok ? "✓" : "✗"} ${h.esc(t)}</b>${ok || !tip ? "" : `<small>${h.esc(tip)}</small>`}</li>`).join("");

  // ================================================================ 1. Жолды таңдау
  T.route = (root, h) => {
    const P = h.DATA.paths || [], Q = h.DATA.q || [], TT = h.DATA.titles || {};
    root.innerHTML = `<div class="mk-grid2"><div>${Q.map(([q, o], i) => `<fieldset class="mk-rq"><legend>${i + 1}. ${h.esc(q)}</legend>${o.map((t, j) => `<label><input type="radio" name="rq${i}" value="${j}"> ${h.esc(t)}</label>`).join("")}</fieldset>`).join("")}</div>
      <div class="mk-out" aria-live="polite"><p class="mk-score" data-s></p><ol class="mk-res mk-paths" data-r></ol><div data-next></div></div></div>`;
    const saved = (h.get("route", null) || {}).ans || [];
    saved.forEach((a, i) => { const r = root.querySelector(`input[name="rq${i}"][value="${a}"]`); if (r) r.checked = true; });
    const draw = () => {
      const ans = Q.map((_, i) => { const r = root.querySelector(`input[name="rq${i}"]:checked`); return r ? +r.value : null; });
      const n = ans.filter((a) => a !== null).length, cnt = P.map(() => 0);
      ans.forEach((a) => { if (a !== null) cnt[a]++; });
      const order = P.map((p, i) => [i, cnt[i]]).sort((a, b) => b[1] - a[1] || a[0] - b[0]);
      root.querySelector("[data-s]").innerHTML = n < Q.length ? `<b>${n} / ${Q.length}</b> сұраққа жауап берілді.` : `Саған ең жақын жол: <b>${h.esc(P[order[0][0]][1])}</b>`;
      root.querySelector("[data-r]").innerHTML = n ? order.map(([i, c]) => `<li><span class="mk-pbar" style="width:${Math.round(100 * c / Q.length)}%"></span><b>${h.esc(P[i][1])}</b> <span>${c} / ${Q.length}</span></li>`).join("") : "";
      const top = P[order[0][0]];
      root.querySelector("[data-next]").innerHTML = n === Q.length ? `<h3>Бастау үшін</h3><ul class="mk-tips">${top[2].map((id) => `<li><a href="${id}.html">${h.esc(TT[id] || id)}</a></li>`).join("")}</ul>` : "";
      h.put("route", { ans, path: n === Q.length ? top[0] : "" });
    };
    root.addEventListener("change", draw);
    draw();
  };

  // ================================================================ 2. Уақыт белдеулері
  const ME = 300;   // Қазақстан: 2024 жылдың 1 наурызынан бастап бүкіл ел UTC+5
  const offMin = (tz, d) => {
    const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" })
      .formatToParts(d).map((x) => [x.type, x.value]));
    return Math.round((Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute) - d.getTime()) / 60000);
  };
  const hm = (m) => { m = ((Math.round(m) % 1440) + 1440) % 1440; return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`; };
  const utc = (o) => `UTC${o < 0 ? "−" : "+"}${Math.floor(Math.abs(o) / 60)}${Math.abs(o) % 60 ? ":" + String(Math.abs(o) % 60).padStart(2, "0") : ""}`;
  function overlap(me, others) {   // аралықтар UTC минутымен; тәулік ауысуы ±1440 жылжумен ескеріледі
    let cur = me.slice();
    for (const o of others) {
      let best = null;
      for (const k of [-1440, 0, 1440]) {
        const a = Math.max(cur[0], o[0] + k), b = Math.min(cur[1], o[1] + k);
        if (b - a > 0 && (!best || b - a > best[1] - best[0])) best = [a, b];
      }
      if (!best) return null;
      cur = best;
    }
    return cur;
  }
  T.tz = (root, h) => {
    const Z = h.DATA.tz || [];
    root.innerHTML = `<div class="mk-row"><label class="mk-f mk-f-s"><span>Күн</span><input type="date" name="d"></label>
      <label class="mk-f mk-f-s"><span>Жұмыс басталады (сағ)</span><input type="number" name="s" min="0" max="23" value="9"></label>
      <label class="mk-f mk-f-s"><span>Аяқталады (сағ)</span><input type="number" name="e" min="1" max="24" value="18"></label></div>
      <fieldset class="mk-zs"><legend>Команданың қалалары. Сен - Қазақстан, UTC+5</legend>${Z.map(([z, n]) => `<label><input type="checkbox" name="z_${z}"> ${h.esc(n)}</label>`).join("")}</fieldset>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-m></p><div class="mk-tzc" data-c></div><ul class="mk-tips" data-t></ul></div>`;
    root.querySelector("[name=d]").value = h.today();
    h.fillForm(root, h.get("tzForm", null));
    const draw = () => {
      const v = h.readForm(root), d = new Date(`${/^\d{4}-\d{2}-\d{2}$/.test(v.d) ? v.d : h.today()}T12:00:00Z`);
      const s = Math.min(23, Math.max(0, num(v.s, 9))) * 60, e = Math.max(s + 60, Math.min(24, Math.max(1, num(v.e, 18))) * 60);
      const sel = Z.filter(([z]) => v[`z_${z}`]).map(([z, n]) => ({ z, n, off: offMin(z, d) }));
      const rows = [{ n: "Сен (Қазақстан)", off: ME, me: true }, ...sel];
      const ov = sel.length ? overlap([s - ME, e - ME], sel.map((c) => [s - c.off, e - c.off])) : null;
      const bar = (a, len, cls) => { a = ((a % 1440) + 1440) % 1440; len = Math.min(1440, len);
        const segs = a + len <= 1440 ? [[a, len]] : [[a, 1440 - a], [0, a + len - 1440]];
        return segs.map(([x, l]) => `<i class="${cls}" style="left:${100 * x / 1440}%;width:${100 * l / 1440}%"></i>`).join(""); };
      root.querySelector("[data-c]").innerHTML = `<div class="mk-tz-h" aria-hidden="true">${[0, 6, 12, 18, 24].map((x) => `<span style="left:${100 * x / 24}%">${x}</span>`).join("")}</div>` + rows.map((r) => {
        const diff = (r.off - ME) / 60, ds = r.me ? "" : diff === 0 ? "уақыт бірдей" : `сенен ${Math.abs(diff)} сағ ${diff < 0 ? "артта" : "алда"}`;
        const st = s - r.off + ME;
        return `<div class="mk-tz-r${r.me ? " is-me" : ""}"><p><b>${h.esc(r.n)}</b> <span>${utc(r.off)}${ds ? " · " + ds : ""}</span></p><div class="mk-tz-t">${bar(st, e - s, "w")}${ov ? bar(ov[0] + ME, ov[1] - ov[0], "o") : ""}</div></div>`;
      }).join("");
      const m = root.querySelector("[data-m]"), t = [];
      if (!sel.length) m.textContent = "Команданың кемінде бір қаласын таңда.";
      else if (!ov) { m.innerHTML = "Ортақ жұмыс уақыты <b>жоқ</b>"; t.push("Асинхронды жұмыс: сұрақтарды хатпен жаз, күннің соңында есеп жібер.", "Аптасына бір-екі қоңырауды кезекпен біреудің ертерек не кешірек уақытына қой."); }
      else {
        const len = ov[1] - ov[0];
        m.innerHTML = `Ортақ терезе: <b>${hm(ov[0] + ME)}-${hm(ov[1] + ME)}</b> сенің уақытыңмен, ${Math.floor(len / 60)} сағ${len % 60 ? ` ${len % 60} мин` : ""}`;
        t.push(`Шақыруға былай жаз: ${hm(ov[0])} UTC (${["Қазақстан " + hm(ov[0] + ME), ...sel.map((c) => `${c.n} ${hm(ov[0] + c.off)}`)].join(", ")}).`);
        if (len < 120) t.push("Терезе екі сағаттан аз: қоңырауды қысқа ұста, қалғанын асинхронды жаз.");
      }
      root.querySelector("[data-t]").innerHTML = t.map((x) => `<li>${h.esc(x)}</li>`).join("");
      h.put("tzForm", v);
      h.put("tz", { zones: sel.map((c) => c.z), overlap: ov ? ov[1] - ov[0] : 0 });
    };
    root.addEventListener("input", draw); root.addEventListener("change", draw);
    draw();
  };

  // ================================================================ 3. Ағылшынша хат
  const MAIL = {
    request: (f) => [`Request: ${f.topic}`, `Hi ${f.name},\n\n${f.detail}\n\nCould you ${f.ask}${f.date ? ` by ${f.date}` : ""}?\n\nThank you in advance,\n${f.me}`],
    followup: (f) => [`Following up: ${f.topic}`, `Hi ${f.name},\n\nI wanted to follow up on ${f.topic}. ${f.detail}\n\nCould you ${f.ask}${f.date ? ` by ${f.date}` : ""}?\n\nThank you,\n${f.me}`],
    intro: (f) => [`Introduction: ${f.me} - ${f.topic}`, `Hi ${f.name},\n\nMy name is ${f.me}. ${f.detail}\n\nWould you be able to ${f.ask}${f.date ? ` by ${f.date}` : ""}?\n\nBest regards,\n${f.me}`],
    update: (f) => [`Update: ${f.topic}`, `Hi ${f.name},\n\nA quick update on ${f.topic}:\n\n${f.detail}\n\nNext step: ${f.ask}${f.date ? ` (by ${f.date})` : ""}.\n\nBest,\n${f.me}`],
    decline: (f) => [`Re: ${f.topic}`, `Hi ${f.name},\n\nThank you for ${f.topic}. ${f.detail}\n\nUnfortunately, I won't be able to ${f.ask} this time.${f.date ? ` I would be glad to reconnect after ${f.date}.` : " I hope we can work together in the future."}\n\nBest regards,\n${f.me}`],
  };
  T.email = (root, h) => {
    const ty = h.DATA.types || [];
    root.innerHTML = `<div class="mk-grid2"><div><label class="mk-f"><span>Хаттың түрі</span><select name="type">${ty.map(([k, n]) => `<option value="${k}">${h.esc(n)}</option>`).join("")}</select></label>
      <div class="mk-row">${h.field("name", "Алушының аты", "Anna")}${h.field("me", "Сенің атың", "Aigerim")}</div>
      ${h.field("topic", "Тақырып (ағылшынша)", "access to the sales dataset")}${h.field("detail", "Контекст: 1-2 сөйлем", "I'm building the weekly sales dashboard for the marketing team.", "area")}
      ${h.field("ask", "Өтініш не келесі қадам", "share read access to the dataset")}${h.field("date", "Мерзім (міндетті емес)", "Thursday")}</div>
      <div class="mk-out" aria-live="polite"><pre class="mk-pre" lang="en" tabindex="0" aria-label="Құрастырылған мәтін" data-o></pre><p><button type="button" class="btn secondary" data-copy>Көшіру</button></p><ul class="mk-res" data-r></ul></div></div>`;
    h.fillForm(root, h.get("email", null));
    const build = () => {
      const v = h.readForm(root), f = {}; ["name", "me", "topic", "detail", "ask", "date"].forEach((k) => { f[k] = (v[k] || "").trim(); });
      const g = { name: f.name || "[Name]", me: f.me || "[Your name]", topic: f.topic || "[topic]", detail: f.detail || "[context]", ask: f.ask || "[request]", date: f.date };
      const [sub, body] = (MAIL[v.type] || MAIL.request)(g);
      return { v, f, sub, body, text: `Subject: ${sub}\n\n${body}` };
    };
    const draw = () => {
      const { v, f, sub, body, text } = build(), w = h.words(body);
      root.querySelector("[data-o]").textContent = text;
      const all = Object.values(f).join(" ");
      root.querySelector("[data-r]").innerHTML = checks(h, [
        ["Тақырып жолы нақты", f.topic.length >= 3 && sub.length <= 70, "Тақырып 3-60 таңба: хаттың мазмұнын айтсын."],
        ["Хат қысқа (150 сөзге дейін)", !!f.detail && w <= 150, "Контекст 1-2 сөйлем болсын."],
        ["Нақты өтініш не келесі қадам бар", f.ask.length >= 3, "Не керек екенін бір сөйлеммен жаз."],
        ["Барлығы ағылшынша", !!all.trim() && !CYR.test(all), "Кириллица бар: ағылшынша жаз."],
      ]);
      h.put("email", { ...v, words: w });
    };
    root.addEventListener("input", draw); root.addEventListener("change", draw);
    h.copyBtn(root.querySelector("[data-copy]"), () => build().text);
    draw();
  };

  // ================================================================ 4. Түйіндеме тексерушісі
  const SAMPLE_CV = `AIGERIM SAPAROVA
Junior Data Analyst | Almaty, Kazakhstan (UTC+5) | Open to remote work
aigerim.saparova@example.com | linkedin.com/in/aigerim-saparova | github.com/aigerim-data

SUMMARY
Junior data analyst with hands-on Python and SQL projects. I turn messy spreadsheets into clean datasets and simple dashboards that teams use every week.

PROJECTS
- Built a canteen demand dashboard in Python and Power BI used by 2 school teams
- Cleaned and merged 12 CSV sources into one dataset with 40,000 rows
- Automated a weekly sales report, saving the team 3 hours a week
- Reduced data entry errors by 30% with validation rules in Google Sheets
- Wrote a README and setup guide for each of 4 projects on GitHub

EXPERIENCE
Data Volunteer, City Library (2025)
- Analyzed 2 years of book loans to plan new purchases
- Presented findings to 5 staff members in a 15-minute talk

EDUCATION
AO17 Data Academy, 2024-2026

SKILLS
Python (pandas), SQL, Power BI, Git, English (B2)`;
  T.resume = (root, h) => {
    const V = new Set((h.DATA.verbs || []).map((x) => x.toLowerCase()));
    root.innerHTML = `<div class="mk-grid2"><div><label class="mk-f"><span>Түйіндеменің мәтіні (ағылшынша)</span><textarea name="cv" rows="16" lang="en" placeholder="Paste your resume text here"></textarea></label>
      <p><button type="button" class="btn secondary" data-sample>Үлгіні қою</button></p></div>
      <div class="mk-out" aria-live="polite"><p class="mk-score" data-s></p><ul class="mk-res" data-r></ul><p class="mk-note" data-n></p></div></div>`;
    h.fillForm(root, h.get("resume", null));
    const draw = () => {
      const t = root.querySelector("[name=cv]").value, w = h.words(t);
      const bl = t.split("\n").filter((l) => /^\s*[-•*▪]\s+/.test(l)).map((l) => l.replace(/^\s*[-•*▪]\s+/, "").trim());
      const verb = bl.filter((b) => V.has((b.split(/\s+/)[0] || "").toLowerCase().replace(/[^a-z]/g, ""))).length;
      const nums = bl.filter((b) => /\d/.test(b)).length, first = bl.filter((b) => /\b(I|[Mm]e|[Mm]y)\b/.test(b)).length;
      const list = [
        ["Email бар", /[\w.+-]+@[\w-]+\.[\w.]+/.test(t), "Байланыс үшін email жаз."],
        ["LinkedIn не GitHub сілтемесі бар", /linkedin\.com|github\.com|https?:\/\//i.test(t), "Портфолиоға апаратын сілтеме қос."],
        ["Жеке деректер жоқ (туған күн, фото, отбасы)", !!t && !/date of birth|\bDOB\b|\bage\s*:|marital|nationality|\bphoto\b|\bgender\b/i.test(t), "АҚШ пен Ұлыбританияда бұлар жазылмайды."],
        ["Ұзындығы бір-екі бет (120-700 сөз)", w >= 120 && w <= 700, w < 120 ? "Тым қысқа: жобалар мен нәтижелерді қос." : "Тым ұзын: ең күшті нәтижелерді қалдыр."],
        ["Кемінде 4 тармақ", bl.length >= 4, "Жетістікті «- » таңбасымен басталатын тармақпен жаз."],
        ["Тармақтардың көбі етістікпен басталады", bl.length > 0 && verb / bl.length >= 0.6, "Built, Reduced, Automated сияқты етістіктен баста."],
        ["Тармақтардың кемінде 40%-ында сан бар", bl.length > 0 && nums / bl.length >= 0.4, "Нәтижені санмен көрсет: уақыт, пайыз, адам саны."],
        ["Тармақтарда I / my жоқ", bl.length > 0 && first === 0, "Тармақта есімдік жазылмайды."],
      ];
      const n = list.filter((x) => x[1]).length;
      root.querySelector("[data-s]").innerHTML = `<b>${n} / ${list.length}</b> ${n >= 7 ? "Түйіндеме халықаралық стандартқа сай." : "Белгіленген тармақтарды түзет."}`;
      root.querySelector("[data-r]").innerHTML = checks(h, list);
      root.querySelector("[data-n]").textContent = CYR.test(t) ? "Мәтінде кириллица бар: шетелдік жұмыс берушіге түйіндеме толық ағылшынша болсын." : "";
      h.put("resume", { cv: t, score: n });
    };
    root.addEventListener("input", draw);
    root.querySelector("[data-sample]").addEventListener("click", () => { root.querySelector("[name=cv]").value = SAMPLE_CV; draw(); });
    draw();
  };

  // ================================================================ 5. LinkedIn тақырыбы мен «About»
  T.headline = (root, h) => {
    root.innerHTML = `<div class="mk-grid2"><div><div class="mk-row">${h.field("role", "Лауазым", "Junior Data Analyst")}${h.field("stack", "Технологиялар (үтірмен)", "Python, SQL, Power BI")}</div>
      ${h.field("value", "Құндылық: не істейсің (етістіктен баста)", "turn raw data into clear weekly decisions")}${h.field("target", "Кімге көмектесесің", "small businesses")}
      ${h.field("proof", "Бір нақты нәтиже (өткен шақта)", "automated a weekly report that saves my team 3 hours")}${h.field("open", "Не іздейсің", "remote data roles and freelance projects")}</div>
      <div class="mk-out" aria-live="polite"><h3>Тақырып нұсқалары</h3><ol class="mk-hl" data-h lang="en"></ol><h3>About</h3><pre class="mk-pre" lang="en" tabindex="0" aria-label="Құрастырылған мәтін" data-o></pre>
      <p><button type="button" class="btn secondary" data-copy>About-ты көшіру</button></p><p class="mk-note" data-n></p></div></div>`;
    h.fillForm(root, h.get("headline", null));
    const parts = () => {
      const v = h.readForm(root), f = (k) => (v[k] || "").trim();
      const st = f("stack").split(",").map((x) => x.trim()).filter(Boolean);
      const hl = [
        `${f("role")} | ${st.join(" · ")} | ${cap(f("value"))}`,
        `${f("role")} helping ${f("target")} ${f("value")}`,
        `${f("role")} · ${st.slice(0, 2).join(" · ")}${f("open") ? ` · Open to ${f("open")}` : ""}`,
      ];
      const about = [`I'm a ${f("role") || "[role]"} who helps ${f("target") || "[who]"} ${f("value") || "[what you do]"}.`, st.length ? `I work mainly with ${st.join(", ")}.` : "",
        f("proof") ? `Recently, I ${f("proof")}.` : "", f("open") ? `I'm open to ${f("open")}.` : ""].filter(Boolean).join(" ");
      return { v, f, st, hl, about };
    };
    const draw = () => {
      const { v, f, st, hl, about } = parts(), ok = !!(f("role") && f("value") && st.length);
      root.querySelector("[data-h]").innerHTML = ok ? hl.map((x, i) => `<li><span>${h.esc(x)}</span> <small class="${x.length > 220 ? "is-no" : ""}">${x.length} / 220</small> <button type="button" class="mk-link" data-c="${i}">көшіру</button></li>`).join("") : "<li>Лауазымды, технологияларды және құндылықты толтыр.</li>";
      root.querySelector("[data-o]").textContent = about;
      root.querySelector("[data-n]").textContent = CYR.test(Object.values(v).join(" ")) ? "Кириллица бар: профиль ағылшынша болсын." : `About: ${h.words(about)} сөз.`;
      h.put("headline", { ...v, ok: ok && !CYR.test(Object.values(v).join(" ")), headline: ok ? hl[0] : "", about });
    };
    root.addEventListener("input", draw);
    root.querySelector("[data-h]").addEventListener("click", (e) => {
      const i = e.target.getAttribute("data-c"); if (i == null) return;
      const t = parts().hl[+i];
      if (navigator.clipboard) navigator.clipboard.writeText(t).then(() => { e.target.textContent = "көшірілді ✓"; }, () => {});
    });
    h.copyBtn(root.querySelector("[data-copy]"), () => parts().about);
    draw();
  };

  // ================================================================ 6. Мәдениетаралық жағдаяттар
  T.culture = (root, h) => {
    const S = h.DATA.sc || [];
    root.innerHTML = `${S.map(([q, o], i) => `<fieldset class="mk-cq" data-i="${i}"><legend>${i + 1}. ${h.esc(q)}</legend>${o.map((t, j) => `<label><input type="radio" name="cq${i}" value="${j}"> ${h.esc(t)}</label>`).join("")}<p class="mk-why" hidden></p></fieldset>`).join("")}
      <p><button type="button" class="btn gold" data-check>Тексеру</button></p><p class="mk-score" data-s aria-live="polite"></p>`;
    root.querySelector("[data-check]").addEventListener("click", () => {
      let ok = 0, miss = 0;
      S.forEach(([, , a, why], i) => {
        const fs = root.querySelector(`.mk-cq[data-i="${i}"]`), r = fs.querySelector("input:checked"), w = fs.querySelector(".mk-why");
        fs.classList.remove("is-ok", "is-bad");
        if (!r) { miss++; w.hidden = true; return; }
        const good = +r.value === a; if (good) ok++;
        fs.classList.add(good ? "is-ok" : "is-bad");
        w.hidden = false; w.textContent = (good ? "Дұрыс. " : "Жақсырақ жауап бар. ") + why;
      });
      root.querySelector("[data-s]").innerHTML = `<b>${ok} / ${S.length}</b> дұрыс.${miss ? ` Жауапсыз жағдаят: ${miss}.` : ""}`;
      const prev = h.get("culture", {}) || {};
      h.put("culture", { best: Math.max(ok, prev.best || 0) });
    });
  };

  // ================================================================ 7. Фриланс ұсынысы
  T.proposal = (root, h) => {
    root.innerHTML = `<div class="mk-grid2"><div><div class="mk-row">${h.field("client", "Клиенттің аты", "Mark")}${h.field("me", "Сенің атың", "Aigerim")}</div>
      ${h.field("problem", "Клиенттің мәселесі: бірінші сөйлем", "You spend every Monday copying sales numbers into one report.", "area")}
      ${h.field("similar", "Ұқсас жұмысың", "I recently automated a similar weekly report in Python for a school team.", "area")}${h.field("link", "Сілтеме", "https://github.com/aigerim-data/weekly-report")}
      ${h.field("steps", "Қадамдар (әр жолға біреу)", "", "area")}<div class="mk-row">${h.field("time", "Мерзім", "4 days")}${h.field("question", "Клиентке бір сұрақ", "Which file format does your CRM export?")}</div></div>
      <div class="mk-out" aria-live="polite"><p class="mk-score" data-s></p><pre class="mk-pre" lang="en" tabindex="0" aria-label="Құрастырылған мәтін" data-o></pre><p><button type="button" class="btn secondary" data-copy>Көшіру</button></p><ul class="mk-res" data-r></ul></div></div>`;
    h.fillForm(root, h.get("proposal", null));
    const build = () => {
      const v = h.readForm(root), f = (k) => (v[k] || "").trim();
      const steps = f("steps").split("\n").map((x) => x.trim()).filter(Boolean);
      const text = [`Hi ${f("client") || "[Name]"},`, f("problem") || "[their problem in one sentence]", `${f("similar") || "[similar work]"}${f("link") ? ` Example: ${f("link")}` : ""}`,
        steps.length ? `Here is how I would approach it:\n${steps.map((s, i) => `${i + 1}. ${s}`).join("\n")}` : "", f("time") ? `Timeline: ${f("time")}.` : "",
        f("question") || "[one question]", `Best regards,\n${f("me") || "[Your name]"}`].filter(Boolean).join("\n\n");
      return { v, f, steps, text };
    };
    const draw = () => {
      const { v, f, steps, text } = build(), w = h.words(text);
      root.querySelector("[data-o]").textContent = text;
      const list = [
        ["Клиенттің мәселесінен басталады", f("problem").length >= 10 && !/^(I|I'm|I am|My|Hello|Dear)\b/i.test(f("problem")), "Бірінші сөйлем клиент туралы болсын, сен туралы емес."],
        ["40-200 сөз", w >= 40 && w <= 200, w < 40 ? "Тым қысқа: ұқсас жұмыс пен қадамдарды қос." : "Тым ұзын: 200 сөзге дейін қысқарт."],
        ["Жұмыстың сілтемесі бар", /https?:\/\/|github\.com|\.\w{2,}\//i.test(f("link") + " " + f("similar")), "Дәлел: портфолио не GitHub сілтемесі."],
        ["Кемінде екі қадам", steps.length >= 2, "Қалай істейтініңді екі-үш қадаммен жаз."],
        ["Соңында нақты сұрақ", /\?\s*$/.test(f("question")), "Клиентті жауап беруге шақыратын бір сұрақ."],
        ["Бос уәде жоқ", !!text && !/dear sir|madam|100%|i am the best|guarantee|cheapest/i.test(text), "«100% satisfaction», «I am the best» сенім тудырмайды."],
      ];
      const n = list.filter((x) => x[1]).length;
      root.querySelector("[data-s]").innerHTML = `<b>${n} / ${list.length}</b> · ${w} сөз${CYR.test(text) ? " · кириллица бар: ағылшынша жаз" : ""}`;
      root.querySelector("[data-r]").innerHTML = checks(h, list);
      h.put("proposal", { ...v, score: CYR.test(text) ? Math.min(n, 4) : n });
    };
    root.addEventListener("input", draw);
    h.copyBtn(root.querySelector("[data-copy]"), () => build().text);
    draw();
  };

  // ================================================================ 8. Долларлық мөлшерлеме
  const usd = (x) => `$${(Math.round(x * 100) / 100).toFixed(2).replace(".", ",")}`;
  T.usd = (root, h) => {
    root.innerHTML = `<div class="mk-grid2"><div><div class="mk-row">${h.field("net", "Айлық таза табыс, $", "2000", "number")}${h.field("hours", "Төленетін сағат / апта", "25", "number")}</div>
      <div class="mk-row">${h.field("plat", "Платформа комиссиясы, %", "10", "number")}${h.field("pay", "Аударым шығыны, %", "3", "number")}${h.field("tax", "Салық, %", "", "number")}</div>
      <div class="mk-row">${h.field("proj", "Жобаның көлемі, сағ", "40", "number")}${h.field("kzt", "Бағам: 1 $ = ? ₸ (бүгінгі)", "", "number")}</div></div>
      <div class="mk-out" aria-live="polite"><div class="mk-kpis" data-k></div><ul class="mk-tips" data-t></ul></div></div>`;
    h.fillForm(root, h.get("usd", null));
    const draw = () => {
      const v = h.readForm(root), net = num(v.net, 0), hrs = num(v.hours, 0), keep = (1 - num(v.plat, 0) / 100) * (1 - num(v.pay, 0) / 100) * (1 - num(v.tax, 0) / 100);
      const gross = keep > 0 ? net / keep : 0, bill = hrs * 52 / 12, rate = bill > 0 ? gross / bill : 0, ask = Math.ceil(rate), proj = num(v.proj, 0), kzt = num(v.kzt, 0);
      const k = [["Қажетті жалпы табыс / ай", gross ? usd(gross) : "-"], ["Сағаттық мөлшерлеме", rate ? usd(rate) : "-"], ["Ұсынатын баға", rate ? `$${ask} / сағ` : "-"],
        [`Жоба (${proj || 0} сағ)`, rate && proj ? `$${h.fmt(ask * proj)}` : "-"]];
      if (kzt > 0 && net) k.push(["Таза табыс теңгемен / ай", `${h.fmt(net * kzt)} ₸`]);
      root.querySelector("[data-k]").innerHTML = k.map(([a, b]) => `<p><span>${a}</span><b>${b}</b></p>`).join("");
      const t = [];
      if (!num(v.tax, 0)) t.push("Салық енгізілмеген: өз режиміңнің мөлшерлемесін ресми дереккөзден (kgd.gov.kz) не бухгалтерден тексеріп қос.");
      if (hrs > 35) t.push("Аптасына 35 сағаттан көп төленетін сағат - тым оптимистік жоспар: хат, ұсыныс және оқу да уақыт алады.");
      if (keep <= 0) t.push("Шегерімдер 100%-дан асты: пайыздарды тексер.");
      if (rate) t.push("Жоба бағасын сағатпен емес, нәтижемен ұсынуға да болады: сағат × мөлшерлеме + 15-20% күтпеген жұмысқа қор.");
      root.querySelector("[data-t]").innerHTML = t.map((x) => `<li>${h.esc(x)}</li>`).join("");
      h.put("usd", { ...v, rate: Math.round(rate * 100) / 100 });
    };
    root.addEventListener("input", draw);
    draw();
  };

  // ================================================================ 9. Шарттың тізімі
  T.contract = (root, h) => {
    const C = h.DATA.cl || [];
    root.innerHTML = `<div class="mk-grid2"><div>${h.field("client", "Клиенттің аты", "Mark")}<fieldset class="mk-zs mk-cl2"><legend>Шартта бар тармақтар</legend>
      ${C.map(([k, n, en]) => `<label><input type="checkbox" name="ck_${k}"> ${h.esc(n)} <span lang="en">(${h.esc(en)})</span></label>`).join("")}</fieldset></div>
      <div class="mk-out" aria-live="polite"><p class="mk-score" data-s></p><h3>Клиентке жіберетін сұрақтар</h3><pre class="mk-pre" lang="en" tabindex="0" aria-label="Құрастырылған мәтін" data-o></pre><p><button type="button" class="btn secondary" data-copy>Көшіру</button></p>
      <p class="mk-note">Бұл тізім - дайындық құралы, заңгерлік кеңес емес. Ірі жобада шартты заңгерге көрсет.</p></div></div>`;
    h.fillForm(root, h.get("contract", null));
    const build = () => {
      const v = h.readForm(root), miss = C.filter(([k]) => !v[`ck_${k}`]);
      const text = miss.length ? `Hi ${(v.client || "").trim() || "there"},\n\nBefore we start, I'd like to confirm a few details:\n\n${miss.map(([, , , q], i) => `${i + 1}. ${q}`).join("\n")}\n\nOnce we agree, I'll add them to our contract.\n\nThank you!` : "";
      return { v, miss, text };
    };
    const draw = () => {
      const { v, miss, text } = build(), n = C.length - miss.length;
      root.querySelector("[data-s]").innerHTML = `<b>${n} / ${C.length}</b> ${n === C.length ? "тармақтың бәрі бар ✓" : "тармақ бар."}`;
      root.querySelector("[data-o]").textContent = text;
      h.put("contract", { ...v, score: n });
    };
    root.addEventListener("input", draw); root.addEventListener("change", draw);
    h.copyBtn(root.querySelector("[data-copy]"), () => build().text);
    draw();
  };

  // ================================================================ 10. Локализация
  const LOC = [["en-US", "АҚШ"], ["en-GB", "Ұлыбритания"], ["de-DE", "Германия"], ["fr-FR", "Франция"], ["ja-JP", "Жапония"], ["ar-EG", "Мысыр (араб тілі)"], ["kk-KZ", "Қазақстан"]];
  const SAMPLE_CODE = `<html>
<script>
  const total = 1234.5;
  label.textContent = "Total: $" + total.toFixed(2);
  date.textContent = (d.getMonth() + 1) + "/" + d.getDate();
  greeting.textContent = "Hello " + user.name;
</script>`;
  T.i18n = (root, h) => {
    root.innerHTML = `<div class="mk-row">${h.field("amount", "Сан", "1234.5", "number")}<label class="mk-f mk-f-s"><span>Күн</span><input type="date" name="day"></label></div>
      <div class="mk-tw" tabindex="0" role="region" aria-label="Жеті тілдегі пішім кестесі"><table class="mk-tab"><thead><tr><th scope="col">Ел мен тіл</th><th scope="col">Сан</th><th scope="col">Баға (USD)</th><th scope="col">Күн</th></tr></thead><tbody data-l></tbody></table></div>
      <h3>Кодты тексеру</h3><div class="mk-grid2"><div><label class="mk-f"><span>HTML не JavaScript коды</span><textarea name="code" rows="9" lang="en" spellcheck="false"></textarea></label>
      <p><button type="button" class="btn secondary" data-sample>Үлгі код</button></p></div><div class="mk-out" aria-live="polite"><p class="mk-score" data-s></p><ul class="mk-res" data-r></ul></div></div>`;
    root.querySelector("[name=amount]").value = "1234.5";
    root.querySelector("[name=day]").value = h.today();
    h.fillForm(root, h.get("i18n", null));
    const draw = () => {
      const v = h.readForm(root), x = num(v.amount, 0), d = new Date(`${/^\d{4}-\d{2}-\d{2}$/.test(v.day) ? v.day : h.today()}T12:00:00Z`);
      root.querySelector("[data-l]").innerHTML = LOC.map(([l, n]) => {
        let a = "-", b = "-", c = "-";
        try { a = new Intl.NumberFormat(l).format(x); b = new Intl.NumberFormat(l, { style: "currency", currency: "USD" }).format(x); c = new Intl.DateTimeFormat(l, { dateStyle: "short", timeZone: "UTC" }).format(d); } catch (e) { /* ескі браузер */ }
        return `<tr><th scope="row">${h.esc(n)} <small>${l}</small></th><td dir="auto">${h.esc(a)}</td><td dir="auto">${h.esc(b)}</td><td dir="auto">${h.esc(c)}</td></tr>`;
      }).join("");
      const code = v.code || "";
      const list = [
        ["Мәтін қосу арқылы құрастырылмаған", !/(["'`][^"'`\n]*\s["'`]\s*\+)|(\+\s*["'`]\s[^"'`\n]*["'`])/.test(code), "«\"Hello \" + name» орнына аударма үлгісі: t(\"greeting\", {name})."],
        ["Валюта белгісі қолмен жазылмаған", !/["'](\$|₸|€)|(\$|₸|€)["']|\$\s?\d|\$\$\{/.test(code), "Intl.NumberFormat(locale, {style: \"currency\", currency})."],
        ["Күн тілсіз пішімделмеген", !/toLocale(Date|Time)?String\(\s*\)|getMonth\(\)\s*\+\s*1/.test(code), "Intl.DateTimeFormat(locale, {dateStyle: \"medium\"})."],
        ["Сан Intl-мен пішімделеді (toFixed емес)", !/\.toFixed\(/.test(code), "toFixed әрдайым нүкте қояды: Intl.NumberFormat қолдан."],
        ["HTML-де lang көрсетілген", !/<html(?![^>]*\blang=)/i.test(code), "<html lang=\"en\"> - экран оқу құралы мен аударма үшін."],
        ["Интерфейс мәтіні кодқа тікелей жазылмаған", !/(textContent|innerText|innerHTML|alert)\s*(=|\()\s*["'`][^"'`$]*[A-Za-zА-Яа-яӘәІіҢңҒғҮүҰұҚқӨөҺһ]{3}/.test(code), "Мәтінді аударма файлына шығар (мысалы, en.json, kk.json)."],
      ];
      const n = list.filter((q) => q[1]).length;
      root.querySelector("[data-s]").innerHTML = code.trim() ? `<b>${n} / ${list.length}</b> ${n === list.length ? "тексеріс өтті: жиі кездесетін қате жоқ." : "тексеріс өтті."}` : "Кодыңды қой не «Үлгі код» батырмасын бас.";
      root.querySelector("[data-r]").innerHTML = code.trim() ? checks(h, list) : "";
      h.put("i18n", { amount: v.amount, day: v.day, code, score: code.trim() ? n : 0 });
    };
    root.addEventListener("input", draw);
    root.querySelector("[data-sample]").addEventListener("click", () => { root.querySelector("[name=code]").value = SAMPLE_CODE; draw(); });
    draw();
  };

  // ================================================================ 11. Мотивациялық хат
  T.sop = (root, h) => {
    const S = h.DATA.sec || [], CL = h.DATA.cliche || [];
    root.innerHTML = `<div class="mk-grid2"><div>${h.field("limit", "Сөз шегі (бағдарламаның талабы)", "1000", "number")}${S.map(([k, n, w, tip]) => h.field(k, `${n} (≈${w} сөз)`, tip, "area")).join("")}</div>
      <div class="mk-out" aria-live="polite"><p class="mk-score" data-s></p><div class="mk-tw" tabindex="0" role="region" aria-label="Эссе бөлімдерінің кестесі"><table class="mk-tab"><thead><tr><th scope="col">Бөлім</th><th scope="col">Сөз</th><th scope="col">Бағдар</th></tr></thead><tbody data-t></tbody></table></div>
      <ul class="mk-tips" data-c></ul><pre class="mk-pre" lang="en" tabindex="0" aria-label="Құрастырылған мәтін" data-o></pre><p><button type="button" class="btn secondary" data-copy>Көшіру</button></p></div></div>`;
    root.querySelectorAll("textarea").forEach((x) => { x.setAttribute("lang", "en"); x.rows = 4; });
    h.fillForm(root, h.get("sop", null));
    const md = (v) => S.map(([k, n]) => `## ${n}\n${(v[k] || "").trim() || "..."}`).join("\n\n");
    const draw = () => {
      const v = h.readForm(root), lim = num(v.limit, 1000) || 1000;
      const ws = S.map(([k]) => h.words(v[k])), tot = ws.reduce((a, b) => a + b, 0), filled = ws.filter((w) => w >= 20).length;
      root.querySelector("[data-s]").innerHTML = `<b>${filled} / ${S.length}</b> бөлім · ${tot} / ${lim} сөз${tot > lim ? " · <b>шектен асты</b>" : ""}`;
      root.querySelector("[data-t]").innerHTML = S.map(([, n, w], i) => `<tr><th scope="row">${h.esc(n)}</th><td class="${ws[i] > w * 1.5 ? "is-no" : ""}">${ws[i]}</td><td>≈${w}</td></tr>`).join("");
      const low = S.map(([k]) => v[k] || "").join(" ").toLowerCase(), found = CL.filter((c) => low.includes(c));
      const tips = found.map((c) => `Жалпы тіркес: «${c}». Оның орнына нақты оқиға не дәлел жаз.`);
      if (CYR.test(low)) tips.push("Кириллица бар: хат ағылшынша болсын.");
      root.querySelector("[data-c]").innerHTML = tips.map((x) => `<li>${h.esc(x)}</li>`).join("");
      root.querySelector("[data-o]").textContent = md(v);
      h.put("sop", { ...v, filled, words: tot });
    };
    root.addEventListener("input", draw);
    h.copyBtn(root.querySelector("[data-copy]"), () => md(h.readForm(root)));
    draw();
  };

  // ================================================================ 12. Ағылшынша сұхбат тренажері
  T.iv = (root, h) => {
    const Q = h.DATA.q || [];
    root.innerHTML = `<p><button type="button" class="btn gold" data-get>Сұрақ алу</button></p>
      <div class="mk-ivq" data-box hidden><p class="mk-pitch" lang="en" data-q></p><p class="mk-big" data-time aria-live="off"></p>
        <p><button type="button" class="btn secondary" data-done>Жауап бердім</button></p>
        <div data-rate hidden><p class="mk-note" data-hint></p><fieldset class="mk-zs"><legend>Жауабыңды бағала</legend>${[1, 2, 3, 4, 5].map((n) => `<label><input type="radio" name="ivr" value="${n}"> ${n}</label>`).join("")}</fieldset>
        <p><button type="button" class="btn gold" data-save>Сақтау</button></p></div></div>
      <p class="mk-score" data-s aria-live="polite"></p>`;
    let cur = -1, timer = null, left = 0;
    const stop = () => { if (timer) clearInterval(timer); timer = null; };
    const sum = () => {
      const log = h.get("iv", []);
      if (!Array.isArray(log) || !log.length) { root.querySelector("[data-s]").textContent = "Әзірге жаттығу жоқ. Мақсат - бес жаттығу."; return; }
      const avg = log.reduce((s, r) => s + r.r, 0) / log.length;
      root.querySelector("[data-s]").innerHTML = `<b>${log.length}</b> жаттығу · орташа баға <b>${avg.toFixed(1).replace(".", ",")}</b>${log.length >= 5 ? " · Бес жаттығу бар ✓" : ` · тағы ${5 - log.length}`}`;
    };
    const pick = () => {
      const log = h.get("iv", []), last = {};
      (Array.isArray(log) ? log : []).forEach((r) => { if (!(r.q in last)) last[r.q] = r.r; });
      const fresh = Q.map((_, i) => i).filter((i) => !(i in last) && i !== cur);
      if (fresh.length) return fresh[Math.floor(Math.random() * fresh.length)];
      return Object.keys(last).map(Number).filter((i) => i !== cur).sort((a, b) => last[a] - last[b])[0] || 0;
    };
    root.querySelector("[data-get]").addEventListener("click", () => {
      stop(); cur = pick(); left = 120;
      root.querySelector("[data-box]").hidden = false; root.querySelector("[data-rate]").hidden = true;
      root.querySelector("[data-q]").textContent = Q[cur][0];
      root.querySelectorAll("[name=ivr]").forEach((r) => { r.checked = false; });
      const tick = () => { root.querySelector("[data-time]").textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`; if (left <= 0) stop(); left--; };
      tick(); timer = setInterval(tick, 1000);
    });
    root.querySelector("[data-done]").addEventListener("click", () => {
      stop(); root.querySelector("[data-rate]").hidden = false;
      root.querySelector("[data-hint]").textContent = `Жақсы жауапта: ${Q[cur][1]}`;
    });
    root.querySelector("[data-save]").addEventListener("click", () => {
      const r = root.querySelector("[name=ivr]:checked"); if (!r || cur < 0) return;
      const log = h.get("iv", []);
      const arr = Array.isArray(log) ? log : [];
      arr.unshift({ q: cur, r: +r.value, d: h.today() });
      h.put("iv", arr.slice(0, 300));
      root.querySelector("[data-box]").hidden = true; sum();
      root.querySelector("[data-get]").focus();
    });
    sum();
  };

  // ================================================================ «Әлемдік нарыққа дайын пакет»
  window.AO17SkillPack = Object.assign(window.AO17SkillPack || {}, {
    resume: (s) => ((s.resume || {}).score || 0) >= 7,
    headline: (s) => !!(s.headline || {}).ok,
    proposal: (s) => ((s.proposal || {}).score || 0) >= 5,
    usd: (s) => ((s.usd || {}).rate || 0) > 0,
    contract: (s) => ((s.contract || {}).score || 0) >= 8,
    iv: (s) => Array.isArray(s.iv) && s.iv.length >= 5,
  });
  window.AO17Global = { overlap, offMin };   // тесттер үшін
})();
