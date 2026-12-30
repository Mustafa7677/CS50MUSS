/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* AO17 Әлемдік нарық академиясының 12 құралы (tools/academy/global_.py). Қозғалтқыш - assets/js/career.js: ол осы файлдан кейін жүктеліп,
   window.AO17SkillTools-тағы құралдарды (root, h) деп шақырады, ал window.AO17SkillPack ережелерімен «Әлемдік нарыққа дайын пакетті» белгілейді.
   Түсіндірме қазақша, құрастырылатын мәтін (хат, түйіндеме, ұсыныс, мотивациялық хат) ағылшынша. Барлық есеп браузерде, дерек ешқайда жіберілмейді. */
(function () {
  "use strict";
  // Сан жазу: 1234.56 -> «1 234,6», теріс сан «−» белгісімен
  const dec = (x, d, min) => new Intl.NumberFormat("ru-RU", { maximumFractionDigits: d === undefined ? 1 : d, minimumFractionDigits: min || 0 }).format(x).replace(/^-(?=0(?:,0+)?$)/, "").replace(/^-/, "−");
  // Сан оқу: «2 000», «$2,000», «12,5», «12.5». Сан болмаса - NaN
  const parse = (v, money) => {
    let t = String(v == null ? "" : v).replace(/[\s₸$%]/g, "").replace(/[−–]/g, "-").replace(/(?:тг|теңге)\.?$/i, "");
    if (/^-?\d{1,3}(?:[.,]\d{3}){2,}$/.test(t) || (money && /^-?\d{1,3}[.,]\d{3}$/.test(t))) t = t.replace(/[.,]/g, "");
    return /^[-+]?(?:\d+[.,]?\d*|[.,]\d+)$/.test(t) ? parseFloat(t.replace(",", ".")) : NaN;
  };
  const CYR = /[А-Яа-яЁёӘәІіҢңҒғҮүҰұҚқӨөҺһ]/;
  const tidy = (t) => String(t == null ? "" : t).replace(/\s+/g, " ").trim();
  const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
  const low = (s) => (/^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s);   // «Share» -> «share», «SQL» өзгермейді
  const end = (s) => s.replace(/[\s.,;:!?]+$/, "");
  // Өз мәтіні ме: сөздерінің кемінде жартысы мысалда жоқ. Мысалдың бір сөзін өзгерту сынақты орындамайды
  const wordsOf = (t) => String(t || "").toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
  const novel = (t, ex) => { const w = wordsOf(t), o = new Set(wordsOf(ex)); return w.length > 0 && w.filter((x) => !o.has(x)).length * 2 >= w.length; };
  // Құрылғыдағы жазба бүлінсе де (басқа түрдегі мән), өріске [object Object] түспейді
  const flat = (v) => (v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).filter(([, x]) => ["string", "number", "boolean"].includes(typeof x))) : null);
  const T = window.AO17SkillTools = window.AO17SkillTools || {};
  // blank - өрістер әлі бос: белгілер қызыл емес, бейтарап тұрады
  const checks = (h, list, blank) => list.map(([t, ok, tip]) => `<li class="${blank ? "" : ok ? "is-ok" : "is-no"}"><b>${blank ? "○" : ok ? "✓" : "✗"} ${h.esc(t)}</b>${blank || ok || !tip ? "" : `<small>${h.esc(tip)}</small>`}</li>`).join("");
  const WARN = '<p class="mk-note" data-w style="color:var(--bad)"></p>';
  /* Сан өрістерін оқу. rd(өріс аты, атауы, {min, max, def, eg, money}) шекке сыймаған не сан емес мәнді үнсіз өзгертпейді: себебін tell() шығарады. */
  const reader = (root) => {
    const bad = [];
    const mark = (inp, say) => { if (say) { inp.setAttribute("aria-invalid", "true"); bad.push(say); } else inp.removeAttribute("aria-invalid"); };
    const rd = (n, name, { min = 0, max = 1e6, def = 0, eg = "15", money } = {}) => {
      const inp = root.querySelector(`[name=${n}]`), raw = inp.value.trim(), x = parse(raw, money);
      let r = x, say = "";
      if (!raw) r = def;
      else if (isNaN(x)) { r = def; say = `«${name}»: мұндай сан оқылмайды, мысалы ${eg} деп жаз.`; }
      else if (x < min || x > max) { r = Math.min(max, Math.max(min, x)); say = `«${name}»: ${dec(min, 2)} - ${dec(max, 2)} аралығында жаз, есепке ${dec(r, 2)} алынды.`; }
      mark(inp, say);
      return r;
    };
    return { rd, mark, bad, tell: () => { root.querySelector("[data-w]").textContent = bad.slice(0, 3).join(" "); } };
  };

  /* Мысал батырмасы. Мысал оқушының мәтінін өшірмейді: қайта басса, өз мәтіні оралады, ал ол оралғанша мысал сақталмайды (keep). ex - объект не функция. */
  const EXB = (t) => `<p><button type="button" class="btn secondary" data-ex>${t || "Мысалды толтыру"}</button> <span class="mk-msg" data-exm></span></p>`;
  const same = (v, ex) => !!v && Object.keys(ex).every((k) => (typeof ex[k] === "boolean" ? !!v[k] === ex[k] : tidy(v[k]) === tidy(ex[k])));
  const sampler = (root, h, ex, draw, also) => {   // also - мысалда жоқ, бірақ мәтінмен бірге оралатын өріс (хаттың түрі)
    const btn = root.querySelector("[data-ex]"), label = btn.textContent, now = () => (typeof ex === "function" ? ex() : ex);
    let own = null, draft = null;   // draft - өңделген мысал: өз мәтініне қайтқанда да жоғалмайды
    btn.addEventListener("click", () => {
      const v = h.readForm(root), e = now(), cur = Object.fromEntries([...Object.keys(e), ...(also ? [also] : [])].map((k) => [k, v[k]])), filled = Object.keys(e).some((k) => (typeof v[k] === "string" ? v[k].trim() : v[k]));
      if (own) { draft = same(v, e) ? null : cur; h.fillForm(root, own); own = null; }
      else if (draft) { own = filled ? cur : null; h.fillForm(root, draft); draft = null; }
      else if (same(v, e)) h.fillForm(root, Object.fromEntries(Object.keys(e).map((k) => [k, typeof e[k] === "boolean" ? false : ""])));
      else { own = filled ? cur : null; h.fillForm(root, e); }
      draw();
    });
    return {
      keep: () => !own,
      show: (v) => { btn.textContent = own ? "Өз мәтініме қайту" : draft ? "Өңделген мысалға қайту" : same(v, now()) ? "Тазалау" : label; root.querySelector("[data-exm]").textContent = own ? "Мысал сақталмайды, өз мәтінің орнында." : ""; },
    };
  };

  // ================================================================ 1. Жолды таңдау
  const ROUTE_EX = [0, 0, 0, 1, 0, 1];   // сабақтағы Айгерім: тұрақты команда бірінші, шағын фриланс қосымша
  T.route = (root, h) => {
    const P = h.DATA.paths || [], Q = h.DATA.q || [], TT = h.DATA.titles || {};
    // Жауаптар әр сұрақта басқа ретпен тұрады: «бірінші жауап - бірінші жол» деген заңдылық көрінбейді
    root.innerHTML = `<div class="mk-grid2"><div>${EXB("Айгерімнің жауаптары")}${Q.map(([q, o], i) => `<fieldset class="mk-rq"><legend>${i + 1}. ${h.esc(q)}</legend>${o.map((_, j) => (j + i) % o.length).map((j) => `<label><input type="radio" name="rq${i}" value="${j}"> ${h.esc(o[j])}</label>`).join("")}</fieldset>`).join("")}</div>
      <div class="mk-out" aria-live="polite"><p class="mk-score" data-s></p><ol class="mk-res mk-paths" data-r></ol><p class="mk-note" data-n></p><div data-next></div></div></div>`;
    const read = () => Q.map((_, i) => { const r = root.querySelector(`input[name="rq${i}"]:checked`); return r ? +r.value : null; });
    const set = (a) => root.querySelectorAll("input[type=radio]").forEach((r) => { r.checked = a[+r.name.slice(2)] !== null && a[+r.name.slice(2)] === +r.value; });
    const isEx = (a) => a.every((x, i) => x === ROUTE_EX[i]);
    const saved = (h.get("route", null) || {}).ans;
    if (Array.isArray(saved)) set(saved);
    let own = null;
    const tried = h.tries(root, "route", [
      ["Алты сұраққа жауап беріп, екі жолды бірінші орынға тең шығар.", (x) => x.n === 6 && x.tie.length === 2, "Тест сенің орныңа таңдамайды. Тең шықса, екі жолдың алғашқы сабағын ашып көр де, қайсысы қызықтырақ екенін байқа."],
      ["Тәуекел туралы сұраққа «Тұрақтылық керек» деп тұрып, өз өніміңді жалғыз бірінші ет.", (x) => x.n === 6 && x.ans[2] === 0 && x.tie.length === 1 && x.tie[0] === 2, "Бір жауап бағытты бұзбайды, бірақ қай жерде қиналатыныңды алдын ала айтады: өнім жолы - төртеуінің ең тәуекелдісі."],
      ["Бір жол ең аз қанша ұпаймен жалғыз бірінші бола алады? Сондай жауаптар жинағын құр.", (x) => x.n === 6 && x.tie.length === 1 && x.max === 3, "Алты жауапқа үш ұпай да жетеді. Ондайда жауаптың жартысы басқа жаққа тартып тұр: екінші жолды да есте ұста."],
    ]);
    const draw = () => {
      const ans = read(), n = ans.filter((a) => a !== null).length, cnt = P.map(() => 0);
      ans.forEach((a) => { if (a !== null) cnt[a]++; });
      const order = P.map((p, i) => [i, cnt[i]]).sort((a, b) => b[1] - a[1] || a[0] - b[0]);
      const max = order[0][1], tie = order.filter((x) => x[1] === max).map((x) => x[0]), full = n === Q.length, top = P[order[0][0]], name = (i) => h.esc(P[i][1]);
      root.querySelector("[data-s]").innerHTML = !full ? `<b>${n} / ${Q.length}</b> сұраққа жауап берілді.` : tie.length > 1 ? `Тең шыққан жолдар: <b>${tie.map(name).join("</b> және <b>")}</b>` : `Саған ең жақын жол: <b>${name(order[0][0])}</b>`;
      root.querySelector("[data-r]").innerHTML = order.map(([i, c]) => `<li><span class="mk-pbar" style="width:${Math.round(100 * c / Q.length)}%"></span><b>${name(i)}</b> <span>${c} / ${Q.length}</span></li>`).join("");
      const next = order[1];
      root.querySelector("[data-n]").innerHTML = !n ? "Әр жауап бір жолға ұпай қосады. Дұрыс не бұрыс жауап жоқ: қалай ойласаң, солай белгіле."
        : !full ? `Қалған сұрақ: ${Q.length - n}. Қорытынды соңғы жауаптан кейін шығады.`
          : tie.length > 2 ? "Үшеуі де саған жақын, бірақ бәріне бірден кіріссең, бірде-бірі аяқталмайды. Қайсысының бірінші сабағы қызықтырақ болса, содан баста." : tie.length > 1 ? "Екеуі де саған жақын. Бірге жүргізуге болады, бірақ алғашқы айда біреуінен баста: қайсысының бірінші сабағы қызықтырақ?"
            : max === Q.length ? "Барлық жауабың бір жолды көрсетті. Енді тек бастау қалды." : max - next[1] >= 3 ? `Жауаптарың бір жаққа айқын ауып тұр. Қосымша жол керек болса, келесісі: ${name(next[0])}.`
              : `Айырма аз. Екінші орында: ${name(next[0])}. Оны қосымша жол етіп, кейінге қалдыруға болады.`;
      root.querySelector("[data-next]").innerHTML = full ? `<h3>Бастау үшін</h3>${tie.map((k) => `${tie.length > 1 ? `<p><b>${name(k)}</b></p>` : ""}<ul class="mk-tips">${P[k][2].map((id) => `<li><a href="${id}.html">${h.esc(TT[id] || id)}</a></li>`).join("")}</ul>`).join("")}` : "";
      root.querySelector("[data-ex]").textContent = own ? "Өз жауаптарыма қайту" : isEx(ans) ? "Тазалау" : "Айгерімнің жауаптары";
      root.querySelector("[data-exm]").textContent = own ? "Мысал сақталмайды, өз жауаптарың орнында." : "";
      if (!own) h.put("route", { ans, path: full ? top[0] : "" });
      tried({ ans, n, max, tie });
    };
    root.addEventListener("change", draw);
    root.querySelector("[data-ex]").addEventListener("click", () => {
      const a = read();
      if (own) { set(own); own = null; } else if (isEx(a)) set(Q.map(() => null)); else { own = a.some((x) => x !== null) ? a : null; set(ROUTE_EX); }
      draw();
    });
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
  function overlap(me, others) {   // аралықтар UTC минутымен, күн сайын қайталанады: барлық қиылысу қаралып, ең ұзыны алынады
    let cur = [me.slice()];
    for (const o of others) {
      const next = [];
      for (const c of cur) for (let k = -2880; k <= 2880; k += 1440) { const a = Math.max(c[0], o[0] + k), b = Math.min(c[1], o[1] + k); if (b - a > 0) next.push([a, b]); }
      cur = next;
    }
    return cur.sort((x, y) => (y[1] - y[0]) - (x[1] - x[0]) || x[0] - y[0])[0] || null;
  }
  const clock = (v) => {   // «9», «9:30», «9.30», «9,5» -> минут; түсініксіз болса NaN
    const m = /^(\d{1,2})[:.]([0-5]\d)$/.exec(v), x = m ? +m[1] + m[2] / 60 : parse(v);
    return x >= 0 && x <= 24 ? Math.round(x * 60) : NaN;
  };
  // Алдағы бір жылда қаланың ығысуы бірінші рет өзгеретін күн. Жазғы уақыт айлап созылады: алдымен 30 күннен, сосын күн сайын қаралады
  const memo = {};
  const nextShift = (z, d) => {
    const key = z + d.getTime(), at = (n) => new Date(d.getTime() + n * 864e5), base = offMin(z, d);
    if (key in memo) return memo[key];
    let r = null;
    for (let n = 30; n <= 360 && !r; n += 30) if (offMin(z, at(n)) !== base) for (let k = n - 29; k <= n && !r; k++) { const off = offMin(z, at(k)); if (off !== base) r = { off, day: at(k).toISOString().slice(0, 10).split("-").reverse().join(".") }; }
    return (memo[key] = r);
  };
  const dur = (m) => `${Math.floor(m / 60)} сағ${m % 60 ? ` ${m % 60} мин` : ""}`;
  T.tz = (root, h) => {
    const Z = h.DATA.tz || [], hr = (n, t) => `<label class="mk-f mk-f-s"><span>${t}</span><input type="text" inputmode="decimal" name="${n}" autocomplete="off"></label>`;
    root.innerHTML = `<div class="mk-row">${hr("ms", "Сен бастайсың (сағ)")}${hr("me", "Сен аяқтайсың (сағ)")}${hr("s", "Команда бастайды (сағ)")}${hr("e", "Команда аяқтайды (сағ)")}<label class="mk-f mk-f-s"><span>Күн</span><input type="date" name="d"></label></div>
      <fieldset class="mk-zs"><legend>Команданың қалалары. Сен - Қазақстан, UTC+5</legend>${Z.map(([z, n]) => `<label><input type="checkbox" name="z_${z}"> ${h.esc(n)}</label>`).join("")}</fieldset>
      <div class="mk-out" aria-live="polite"><p class="mk-big" data-m></p>${WARN}<div class="mk-tzc" data-c></div><ul class="mk-tips" data-t></ul></div>`;
    const was = flat(h.get("tzForm", null));
    h.fillForm(root, { d: h.today(), s: "9", e: "18", ms: (was && was.s) || "9", me: (was && was.e) || "18", ...(was || { "z_Europe/Berlin": true }), ...(was && !was.d ? { d: h.today() } : {}) });   // алғашқы күй - сабақтағы Берлин
    const seen = {};
    const tried = h.tries(root, "tz", [
      ["Команда тек Берлинде. Сағаттарға тимей, ортақ терезенің екі түрлі ұзындығын тап.", (x) => x.zones.join() === "Europe/Berlin" && x.kinds >= 2, "Күнтізбеге бір рет қойылған қоңырау көктем мен күзде бір сағатқа жылжып кетеді: сол апталарда уақытты қайта тексер."],
      ["Нью-Йорктегі команда 9-18 аралығында жұмыс істейді. 9 сағаттық күніңді жылжытып, кемінде 3 сағат ортақ уақыт тап, бірақ сағат 23:00 болғанша бітір.", (x) => x.zones.join() === "America/New_York" && x.s === 540 && x.e === 1080 && x.me <= 1380 && x.me - x.ms <= 540 && x.len >= 180, "Кешкі кесте қоңырауға уақыт береді, бірақ оның құны - сенің кешің. Сондықтан ол туралы жұмысқа кірмей тұрып келіседі."],
      ["Екі қала тап: әрқайсысымен бөлек кемінде 3 сағат ортақ уақытың бар, ал үшеуіңде мүлде жоқ.", (x) => x.zones.length === 2 && x.pairs.every((p) => p >= 180) && !x.len, "Ортақ терезені ең шеткі екі қала шешеді: ортадағы адамға бәрі жақсы көрінсе де, команда бір мезгілде жиналмайды."],
    ]);
    const draw = () => {
      const v = h.readForm(root), { mark, bad, tell } = reader(root), good = /^20(?:2[4-9]|[3-9]\d)-\d{2}-\d{2}$/.test(v.d) && !(v.d < "2024-03-01"), d = new Date(`${good ? v.d : h.today()}T12:00:00Z`);
      if (!good) bad.push("Күнді толық жаз: 2024 жылғы наурыздан кейінгі күн керек. Есепке бүгінгі күн алынды.");
      const span = (a, b, who, da, db) => {
        const rd = (n, def) => { const inp = root.querySelector(`[name=${n}]`), raw = inp.value.trim(), x = clock(raw); const ok = !isNaN(x); mark(inp, ok ? "" : `«${who}»: сағатты 0-24 аралығында жаз, мысалы 9 не 9:30. Есепке ${hm(def)} алынды.`); return ok ? x : def; };
        const x = rd(a, da), y = rd(b, db);
        if (x === y) { bad.push(`«${who}»: басталуы мен аяқталуы бірдей болмайды, есепке бір сағат алынды.`); return [x, x + 60]; }
        return [x, y > x ? y : y + 1440];   // түнгі ауысым: 18-ден 2-ге дейін
      };
      const [ms, me] = span("ms", "me", "Сенің уақытың", 540, 1080), [s, e] = span("s", "e", "Команданың уақыты", 540, 1080);
      const sel = Z.filter(([z]) => v[`z_${z}`]).map(([z, n]) => ({ z, n, off: offMin(z, d), next: nextShift(z, d) }));
      const mine = [ms - ME, me - ME], ov = sel.length ? overlap(mine, sel.map((c) => [s - c.off, e - c.off])) : null, len = ov ? ov[1] - ov[0] : 0;
      const pairs = sel.map((c) => { const o = overlap(mine, [[s - c.off, e - c.off]]); return o ? o[1] - o[0] : 0; });
      const bar = (a, w, cls) => { a = ((a % 1440) + 1440) % 1440; w = Math.min(1440, w);
        const segs = a + w <= 1440 ? [[a, w]] : [[a, 1440 - a], [0, a + w - 1440]];
        return segs.map(([x, l]) => `<i class="${cls}" style="left:${100 * x / 1440}%;width:${100 * l / 1440}%"></i>`).join(""); };
      const till = (a, b) => `${hm(a)}-${b % 1440 === 0 ? "24:00" : hm(b)}`;
      root.querySelector("[data-c]").innerHTML = `<div class="mk-tz-h" aria-hidden="true">${[0, 6, 12, 18, 24].map((x) => `<span style="left:${100 * x / 24}%">${x}</span>`).join("")}</div>` + [{ n: "Сен (Қазақстан)", off: ME, own: true }, ...sel].map((r) => {
        const diff = (r.off - ME) / 60, ds = r.own ? "" : diff === 0 ? "уақыт бірдей" : `сенен ${dec(Math.abs(diff))} сағ ${diff < 0 ? "артта" : "алда"}`;
        const a = r.own ? ms : s - r.off + ME, w = r.own ? me - ms : e - s;
        return `<div class="mk-tz-r${r.own ? " is-me" : ""}"><p><b>${h.esc(r.n)}</b> <span>${utc(r.off)}${ds ? " · " + ds : ""} · ${r.own ? "" : "сенің уақытыңмен "}${till(a, a + w)}</span></p><div class="mk-tz-t">${bar(a, w, "w")}${ov ? bar(ov[0] + ME, len, "o") : ""}</div></div>`;
      }).join("");
      const m = root.querySelector("[data-m]"), t = [];
      if (!sel.length) m.textContent = "Команданың кемінде бір қаласын таңда.";
      else if (!ov) {
        m.innerHTML = "Ортақ жұмыс уақыты <b>жоқ</b>";
        if (sel.length > 1 && pairs.every(Boolean)) t.push("Әр қаламен бөлек ортақ уақытың бар, бірақ бәріңе бірдей сәт жоқ: жалпы жиналыстың орнына екі бөлек қоңырау жаса не жазбаша келіс.");
        t.push("Асинхронды жұмыс: сұрақтарды хатпен жаз, күннің соңында есеп жібер.", "Аптасына бір-екі қоңырауды кезекпен біреудің ертерек не кешірек уақытына қой.");
      } else {
        const day0 = Math.floor((ov[0] + ME) / 1440), day = (off) => { const k = Math.floor((ov[0] + off) / 1440) - day0; return k < 0 ? " алдыңғы күні" : k > 0 ? " келесі күні" : ""; };
        m.innerHTML = `Ортақ терезе: <b>${till(ov[0] + ME, ov[1] + ME)}</b> сенің уақытыңмен, ${dur(len)}`;
        t.push(len < 120 ? "Терезе екі сағаттан аз: қоңырауды қысқа ұста, қалғанын асинхронды жаз." : len < 240 ? "Қоңырау мен жылдам сұраққа жетеді. Қалған жұмысты жазбаша жүргіз." : "Терезе кең: қоңырауды оның басына қой, қалған сағатта бірге код қарап, сұраққа жауап беруге болады.");
        t.push(`Шақыруға былай жаз: ${hm(ov[0])} UTC${day(0)} (${["Қазақстан " + hm(ov[0] + ME), ...sel.map((c) => `${c.n} ${hm(ov[0] + c.off)}${day(c.off)}`)].join(", ")}).`);
      }
      const mv = sel.filter((c) => c.next);
      if (mv.length) t.push(`Сағат ауысады: ${mv.map((c) => `${c.n} ${c.next.day} күні (айырма ${dec(Math.abs(c.next.off - ME) / 60)} сағ болады)`).join(", ")}. Тұрақты қоңырауды сонда қайта келіс.`);
      root.querySelector("[data-t]").innerHTML = t.map((x) => `<li>${h.esc(x)}</li>`).join("");
      tell();
      h.put("tzForm", v);
      const zones = sel.map((c) => c.z), key = [zones, ms, me, s, e].join();
      h.put("tz", { zones, overlap: len });
      if (good) (seen[key] = seen[key] || new Set()).add(len);
      tried({ zones, ms, me, s, e, len, pairs, kinds: (seen[key] || new Set()).size });
    };
    root.addEventListener("input", draw); root.addEventListener("change", draw);
    draw();
  };

  // ================================================================ 3. Ағылшынша хат
  const MAIL = {
    request: (f) => [`Request: ${f.topic}`, `Hi ${f.name},\n\n${f.detail}\n\nCould you ${f.ask}${f.date ? ` ${f.by}` : ""}?\n\nThank you in advance,\n${f.me}`],
    followup: (f) => [`Following up: ${f.topic}`, `Hi ${f.name},\n\nI wanted to follow up on ${f.topic}. ${f.detail}\n\nCould you ${f.ask}${f.date ? ` ${f.by}` : ""}?\n\nThank you,\n${f.me}`],
    intro: (f) => [`Introduction: ${f.me} - ${f.topic}`, `Hi ${f.name},\n\nMy name is ${f.me}. ${f.detail}\n\nWould you be able to ${f.ask}${f.date ? ` ${f.by}` : ""}?\n\nBest regards,\n${f.me}`],
    update: (f) => [`Update: ${f.topic}`, `Hi ${f.name},\n\nA quick update on ${f.topic}:\n\n${f.detail}\n\nNext step: ${f.ask}${f.date ? ` (${f.by})` : ""}.\n\nBest,\n${f.me}`],
    decline: (f) => [`Re: ${f.topic}`, `Hi ${f.name},\n\nThank you for ${f.topic}. ${f.detail}\n\nUnfortunately, I won't be able to ${f.ask} this time.${f.date ? ` I would be glad to reconnect ${f.by}.` : " I hope we can work together in the future."}\n\nBest regards,\n${f.me}`],
  };
  // Әр түрдің өз мысалы: өріс ішіндегі үлгі де, «Мысалды толтыру» да осыдан алынады
  const MAIL_EX = {
    request: { topic: "access to the sales dataset", detail: "I'm building the weekly sales dashboard for the marketing team. The last file I have is from March, so the charts are out of date.", ask: "share read access", date: "Thursday" },
    followup: { topic: "access to the sales dataset", detail: "I wrote to you on Monday and the dashboard is ready except for this file. The marketing team will use it at their next meeting.", ask: "share read access", date: "Thursday" },
    intro: { topic: "junior data analyst", detail: "I'm a junior data analyst from Almaty and I joined the marketing team this week. I will look after the weekly sales dashboard, so we will work together often.", ask: "join a short introduction call", date: "Friday" },
    update: { topic: "the sales dashboard", detail: "The charts are ready and the data is updated every morning. The filter by city still needs one more day of testing.", ask: "I will send you the link for review", date: "Thursday" },
    decline: { topic: "the offer to join the dashboard project", detail: "I enjoyed our call and I like the idea of the product. My exams start next week, so I have no free hours in May.", ask: "take part", date: "the 1st of June" },
  };
  const BEFORE = { decline: "Бас тартудың", update: "Келесі қадамның" };
  const RUDE = /\bI want\b|\byou (?:didn't|did not|forgot|failed|never)\b|why didn't you|!{2,}/i, SHOUT = /\b(?:URGENT|IMPORTANT|PLEASE|ASAP|NOW)\b|\b[A-Z]{3,}\s+[A-Z]{3,}\s+[A-Z]{3,}\b/;
  T.email = (root, h) => {
    const ty = h.DATA.types || [], K = ["name", "me", "topic", "detail", "ask", "date"];
    root.innerHTML = `<div class="mk-grid2"><div>${EXB()}<label class="mk-f"><span>Хаттың түрі</span><select name="type">${ty.map(([k, n]) => `<option value="${k}">${h.esc(n)}</option>`).join("")}</select></label>
      <div class="mk-row">${h.field("name", "Алушының аты", "Anna")}${h.field("me", "Сенің атың", "Aigerim")}</div>
      ${h.field("topic", "Тақырып (ағылшынша)", "")}${h.field("detail", "Контекст: 1-2 сөйлем", "", "area")}
      ${h.field("ask", "Өтініш не келесі қадам", "")}${h.field("date", "Мерзім (міндетті емес)", "")}</div>
      <div class="mk-out" aria-live="polite"><pre class="mk-pre" lang="en" tabindex="0" aria-label="Құрастырылған мәтін" data-o></pre><p><button type="button" class="btn secondary" data-copy>Көшіру</button></p><p class="mk-note" data-n></p><ul class="mk-res" data-r></ul></div></div>`;
    h.fillForm(root, flat(h.get("email", null)));
    let was = "";   // мысал ауысқанға дейінгі хат түрі
    const type = root.querySelector("[name=type]"), exOf = (t) => ({ name: "Anna", me: "Aigerim", ...(MAIL_EX[t] || MAIL_EX.request) });
    const build = () => {
      const v = h.readForm(root), f = {}; K.forEach((k) => { f[k] = (v[k] || "").trim(); });
      // «Could you share...?» не «by Thursday» деп толық жазса да, сөз екі рет қайталанбайды
      const bare = end(f.ask.replace(/^(?:please\s+)?(?:(?:could|can|would|will)\s+you\s+(?:be able to\s+)?(?:please\s+)?|please\s+)/i, "")), ask = v.type === "update" ? bare : low(bare), own = /^(?:by|after|in|on|within|before|until|next|tomorrow|today|as|at|this|once|when)\b/i, late = v.type === "decline",
        date = end(f.date), by = !date ? "" : (late ? own.test(date) && !/^(?:by|tomorrow|today)\b/i.test(date) : /^(?:next|this|tomorrow|today|after)\b/i.test(date) ? false : own.test(date)) ? low(date) : `${late ? "after" : "by"} ${date.replace(/^(?:by|after)\s+/i, "")}`, det = f.detail && (/[.!?:)]$/.test(f.detail) ? f.detail : f.detail + ".");
      const g = { name: end(f.name) || "[Name]", me: end(f.me) || "[Your name]", topic: end(f.topic) || "[topic]", detail: det || "[context]", ask: ask || "[request]", date, by };
      const [sub, body] = (MAIL[v.type] || MAIL.request)(g);
      return { v, f, g, sub, body, text: `Subject: ${sub}\n\n${body}` };
    };
    // Бұлдыр өтініш: не істеу керегі айтылмаған. «share this file» бұлдыр емес, «fix it» бұлдыр
    const VAGUE = /\b(?:help|assist|something|anything|everything|things?|stuff|soon|handle|take a look|deal with|do (?:the|your) (?:job|work|best|part))\b|\b(?:it|this|that|more|better)$|^(?:check|improve|fix|look|think|act|work|prepare|continue|decide)$/i;
    const tried = h.tries(root, "email", [
      ["Мерзімі бар өтінішті барлық белгісі жасыл күйде 35 сөзге сыйғыз.", (x) => x.type === "request" && x.ok && x.f.date && x.w <= 35, "Қысқа хатты телефоннан да оқып, бірден жауап беруге болады: оқырман не керегін іздемейді."],
      ["Бас тарту хатын жаз: қай уақыттан кейін қайта хабарласуға болатыны да көрінсін.", (x) => x.type === "decline" && x.ok && x.f.date && x.mine, "«Жоқ» деген сөз байланысты үзбейді: алғыс пен келесі мүмкіндік қатар тұрса, есік ашық қалады."],
      ["Құралды алда: барлық белгі жасыл, ал алушы не істерін түсінбейтін бұлдыр өтініш жаз.", (x) => x.type !== "decline" && x.ok && VAGUE.test(x.ask) && x.askW <= 5, "Ереже сөздің барын ғана көреді. Жіберер алдында өзіңнен сұра: алушы осы сөйлеммен бірден іске кірісе ала ма?"],
    ]);
    const draw = () => {
      const { v, f, g, sub, body, text } = build(), w = h.words(body), ex = exOf(v.type), blank = K.every((k) => !f[k]);
      was = v.type;
      ["topic", "detail", "ask", "date"].forEach((k) => { root.querySelector(`[name=${k}]`).placeholder = ex[k]; });
      root.querySelector("[data-o]").textContent = text;
      const all = Object.values(f).join(" "), plain = all.replace(/’/g, "'");
      const list = [
        ["Тақырып жолы нақты", f.topic.length >= 3 && sub.length <= 70 && !/^(?:hello|hi|hey|dear|good (?:morning|afternoon|evening))\b/i.test(f.topic) && wordsOf(f.topic).some((x) => x.length > 2 && !/^(?:the|and|for|from|very|important|urgent|question|help|info|information|problem|please|read|message|email|letter|need|you|your|request|asap)$/.test(x)), sub.length > 70 ? `Тақырып жолы ұзын: ${sub.length} таңба, 70-тен аспасын.` : "Тақырыптан хаттың не туралы екені көрінсін: «question» не «hello» жеткіліксіз."],
        ["Хат қысқа (150 сөзге дейін)", !!f.detail && w <= 150, f.detail ? `Қазір ${w} сөз. Контексті 1-2 сөйлемге қысқарт.` : "Контекст 1-2 сөйлем болсын."],
        ["Нақты өтініш не келесі қадам бар", f.ask.length >= 3, "Не керек екенін бір сөйлеммен жаз."],
        ["Үні сыпайы", !!all.trim() && !RUDE.test(plain) && !SHOUT.test(plain), "«I want», «You didn't», БАС ӘРІППЕН жазылған сөз не «!!» бар: сұрақ түрінде, кінәламай жаз."],
        ["Барлығы ағылшынша", !!all.trim() && !CYR.test(all), "Кириллица бар: ағылшынша жаз."],
      ];
      root.querySelector("[data-r]").innerHTML = checks(h, list, blank);
      const n = f.ask && f.detail ? h.words(body.slice(0, body.indexOf(g.ask, g.name.length + 5))) : 0;
      root.querySelector("[data-n]").textContent = blank ? "Өрістерді толтырсаң, хат осы жерде жиналады. Алдымен дайын хатты көргің келсе, «Мысалды толтыру» батырмасын бас."
        : n ? `${BEFORE[v.type] || "Өтініштің"} алдында ${n} сөз тұр. ${n > 45 ? "Бұл көп: асыққан оқырман соңына жетпей қалуы мүмкін. Контексті қысқарт." : "Оқырман негізгі ойға тез жетеді."}${!f.name || !f.me ? ` Жіберер алдында ${!f.name && !f.me ? "екі атты да" : f.name ? "өз атыңды" : "алушының атын"} жаз.` : ""}` : "";
      smp.show(v);
      if (smp.keep()) h.put("email", { ...v, words: w });
      tried({ type: v.type, f, w, ok: list.every((x) => x[1]), askW: h.words(g.ask), ask: g.ask, mine: novel(`${f.topic} ${f.detail} ${f.ask}`, Object.values(MAIL_EX).map((e) => `${e.topic} ${e.detail} ${e.ask}`).join(" ")) });
    };
    const smp = sampler(root, h, () => exOf(type.value), draw, "type");
    type.addEventListener("change", () => { if (same(h.readForm(root), exOf(was))) h.fillForm(root, exOf(type.value)); });   // мысал тұрса, жаңа түрдің мысалы келеді
    root.addEventListener("input", (e) => { if (e.target !== type) draw(); }); root.addEventListener("change", draw);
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
  const LABEL = /date of birth|birth ?da(?:te|y)|\bDOB\b|(?:^|\n|\|)\s*aged? \d|\bborn (?:on|in)\b|marital status|(?:^|\n|\|)\s*(?:age|photo|gender|sex|nationality|citizenship|religion|marital)\b\s*[:\-|\n]|\b(?:married|my photo|photo attached)\b/i;
  const NOVERB = new Set(["experienced", "skilled", "motivated", "dedicated", "interested", "based", "involved", "tasked", "certified", "advanced", "need", "speed", "detailed", "limited", "united", "embedded", "applied"]);
  const isVerb = (V, w) => { w = w.toLowerCase().replace(/[^a-z]/g, ""); return V.has(w) || /^(?:made|ran|grew|won|gave|found|kept|set|sold|spoke|took|cut|read|held|began|drew)$/.test(w) || (/^[a-z]{3,}ed$/.test(w) && !NOVERB.has(w)); };
  // «Python 3» пен «in 2025» нәтиже емес: өлшенген сан іздегенде саналмайды
  // «served 2000 customers» - жыл емес, сан: артында көпше зат есім тұр
  const hasNum = (t) => /\d/.test(t.replace(/\b(?:Python|HTML|CSS|ES|Java|Vue|Angular|Windows|Web|GPT|UTF|Office)[\s-]?\d+(?:\.\d+)*/gi, "").replace(/\b\d+(?:st|nd|rd|th)[\s-]grade/gi, "").replace(/\b(in|since|the|from) (?:19|20)\d\d\b/gi, "$1").replace(/\b(?:19|20)\d\d\b(?! [a-z]+s\b)/g, ""));
  const bulletsOf = (t) => t.split("\n").filter((l) => /^\s*[-–—•*▪]\s+\S/.test(l)).map((l) => l.replace(/^\s*[-–—•*▪]\s+/, "").trim());
  const cutTo = (t, n) => (t.length > n ? t.slice(0, n).replace(/\s\S*$/, "") + "..." : t);
  T.resume = (root, h) => {
    const V = new Set((h.DATA.verbs || []).map((x) => x.toLowerCase())), EX = { cv: SAMPLE_CV }, OLD = new Set(bulletsOf(SAMPLE_CV));
    root.innerHTML = `<div class="mk-grid2"><div>${EXB("Үлгіні қою")}<label class="mk-f"><span>Түйіндеменің мәтіні (ағылшынша)</span><textarea name="cv" rows="16" lang="en" placeholder="Paste your resume text here"></textarea></label></div>
      <div class="mk-out" aria-live="polite"><p class="mk-score" data-s></p><ul class="mk-res" data-r></ul><p class="mk-note" data-b></p><p class="mk-note" data-n></p></div></div>`;
    h.fillForm(root, flat(h.get("resume", null)));
    const tried = h.tries(root, "resume", [
      ["Үлгінің екі тармағын өз жобаларыңа ауыстыр. Ұпайың 7 не 8 болып қалсын.", (x) => x.n >= 7 && !x.cyr && x.bl.filter((b) => h.words(b) >= 5 && !x.near(b)).length >= 2, "Дайын қаңқаға өз ісің тез орналасады. Енді қалған тармақтарды да осылай ауыстырып шық."],
      ["Санды азайт: 8\u00a0/\u00a08 ұпай сақталып, саны бар тармақтар жартысынан аз қалсын.", (x) => x.n === 8 && x.nums / x.bl.length < .5, "Әр тармаққа сан тықпалаудың қажеті жоқ: өлшенбеген, бірақ маңызды істің де орны бар."],
      ["Бір тармақты екі рет жазып та 8\u00a0/\u00a08 ұпай ал: адам мұндай қатені бірден байқар еді.", (x) => x.n === 8 && new Set(x.bl.map((b) => b.toLowerCase())).size < x.bl.length, "Құрал пішінді санайды, мағынаны оқымайды. Жібермес бұрын мәтінді бір адамға оқыт."],
    ]);
    const near = (b) => [...OLD].some((o) => { const A = new Set(b.toLowerCase().match(/[a-z]{4,}/g) || []), B = o.toLowerCase().match(/[a-z]{4,}/g) || []; return B.filter((w) => A.has(w)).length > B.length / 2; });
    const draw = () => {
      const v = h.readForm(root), t = v.cv, w = h.words(t), bl = bulletsOf(t);
      const verb = bl.filter((b) => isVerb(V, b.split(/\s+/)[0] || "")), nums = bl.filter(hasNum).length, first = bl.filter((b) => /(?<![\w/])(?:I|[Mm]e|[Mm]y)(?![\w/])/.test(b)).length;
      const list = [
        ["Email бар", /[\w.+-]+@[\w-]+\.[\w.]+/.test(t), "Байланыс үшін email жаз."],
        ["LinkedIn не GitHub сілтемесі бар", /linkedin\.com|github\.com|https?:\/\//i.test(t), "Портфолиоға апаратын сілтеме қос."],
        ["Жеке деректер жоқ (туған күн, фото, отбасы)", !!t.trim() && !LABEL.test(t), "АҚШ пен Ұлыбританияда бұлар жазылмайды."],
        ["Ұзындығы бір-екі бет (120-700 сөз)", w >= 120 && w <= 700, w < 120 ? "Тым қысқа: жобалар мен нәтижелерді қос." : "Тым ұзын: ең күшті нәтижелерді қалдыр."],
        ["Кемінде 4 тармақ", bl.length >= 4, "Жетістікті «- » таңбасымен басталатын тармақпен жаз."],
        ["Тармақтардың көбі етістікпен басталады", bl.length > 0 && verb.length / bl.length >= 0.6, "Built, Reduced, Automated сияқты етістіктен баста."],
        ["Тармақтардың кемінде 40%-ында сан бар", bl.length > 0 && nums / bl.length >= 0.4, "Нәтижені санмен көрсет: уақыт, пайыз, адам саны. Жыл мен нұсқа нөмірі (2025, Python 3) саналмайды."],
        ["Тармақтарда I / my жоқ", bl.length > 0 && first === 0, "Тармақта есімдік жазылмайды."],
      ];
      const n = list.filter((x) => x[1]).length, cyr = CYR.test(t);
      root.querySelector("[data-s]").innerHTML = `<b>${n} / ${list.length}</b> ${!t.trim() ? "Мәтініңді қой не алдымен «Үлгіні қою» батырмасын басып, дайын түйіндемені қара." : n === 8 ? "Сегіз белгі де бар. Енді ағылшынша білетін біреуге оқыт." : n >= 7 ? "Бір-ақ белгі қалды." : "Белгіленген тармақтарды түзет."}`;
      root.querySelector("[data-r]").innerHTML = checks(h, list, !t.trim());
      const weak = bl.filter((b) => !verb.includes(b));
      root.querySelector("[data-b]").textContent = !bl.length ? "" : `Сөз: ${w}. Тармақ: ${bl.length}, етістіктен басталғаны: ${verb.length}, саны бары: ${nums}.${weak.length ? ` Етістіктен басталмағаны: «${cutTo(weak[0], 60)}».` : ""}`;
      root.querySelector("[data-n]").textContent = cyr ? "Мәтінде кириллица бар: шетелдік жұмыс берушіге түйіндеме толық ағылшынша болсын." : "";
      smp.show(v);
      if (smp.keep()) h.put("resume", { cv: t, score: cyr ? Math.min(n, 6) : n });
      tried({ n, bl, nums, cyr, near });
    };
    const smp = sampler(root, h, EX, draw);
    root.addEventListener("input", draw);
    draw();
  };

  // ================================================================ 5. LinkedIn тақырыбы мен «About»
  // a / an әріпке емес, дыбысқа қарайды: an AI Engineer, an SQL Developer, a UX Designer
  const article = (r) => {
    const w = (r.match(/[A-Za-z]+/) || [""])[0];
    if (/^(?:REST|SOAP|LAN|RAM|NASA|NATO)$/.test(w)) return "a";   // әріптеп емес, сөз болып оқылады
    if (/^[A-Z]{2,4}$/.test(w) && (/[a-z]/.test(r) || r.trim() === w || !/[AEIOUY]/.test(w) || /^U[IX]$/.test(w))) return /^[AEFHILMNORSX]/.test(w) ? "an" : "a";
    return /^(?:hour|honest|heir|honou?r)/i.test(w) || (/^[aeiou]/i.test(w) && !/^(?:uni(?!n)|use|usa|usu|eu|one|once|ubi|uk)/i.test(w)) ? "an" : "a";
  };
  const and = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}` : xs[0] || "");
  const HEAD_EX = { role: "Junior Data Analyst", stack: "Python, SQL, Power BI", value: "turn messy spreadsheets into clear weekly dashboards", target: "small businesses", proof: "automated a weekly report that saves my team 3 hours", open: "remote data roles and freelance projects" };
  const EMPTY = /looking for (?:an? )?(?:opportunit|job)|\bany (?:role|job|position)|hard-?working|fast learner|\bmotivated\b|\bpassionate\b|team player/i;
  T.headline = (root, h) => {
    root.innerHTML = `<div class="mk-grid2"><div>${EXB()}<div class="mk-row">${h.field("role", "Лауазым", HEAD_EX.role)}${h.field("stack", "Технологиялар (үтірмен)", HEAD_EX.stack)}</div>
      ${h.field("value", "Құндылық: не істейсің (етістіктен баста)", HEAD_EX.value)}${h.field("target", "Кімге көмектесесің", HEAD_EX.target)}
      ${h.field("proof", "Бір нақты нәтиже (өткен шақта)", HEAD_EX.proof)}${h.field("open", "Не іздейсің", HEAD_EX.open)}</div>
      <div class="mk-out" aria-live="polite"><h3>Тақырып нұсқалары</h3><ol class="mk-hl" data-h lang="en"></ol><h3>About</h3><pre class="mk-pre" lang="en" tabindex="0" aria-label="Құрастырылған мәтін" data-o></pre>
      <p><button type="button" class="btn secondary" data-copy>About-ты көшіру</button></p><p class="mk-note" data-n></p></div></div>`;
    h.fillForm(root, flat(h.get("headline", null)));
    const parts = () => {
      const v = h.readForm(root), strip = { role: /^(?:an?|the)\s+(?=\S)/i, value: /^(?:I|to)\s+/i, proof: /^I\s+/i, open: /^(?:I'm )?(?:open to|looking for)\s+/i, target: /^(?:helping|for)\s+/i };
      const f = (k) => { const x = end((v[k] || "").trim().replace(strip[k] || /^$/, "")); return k === "value" || k === "proof" ? low(x) : x; };
      const st = f("stack").split(",").map((x) => x.trim()).filter(Boolean);
      const hl = [
        `${f("role")} | ${st.join(" · ")} | ${cap(f("value"))}`,
        f("target") ? `${f("role")} helping ${f("target")} ${f("value")}` : `${f("role")}: I ${f("value")}`,
        `${f("role")} · ${st.slice(0, 2).join(" · ")}${f("open") ? ` · Open to ${f("open")}` : ""}`,
      ];
      const about = [f("target") || !f("value") ? `I'm ${article(f("role"))} ${f("role") || "[role]"} who helps ${f("target") || "[who]"} ${f("value") || "[what you do]"}.` : `I'm ${article(f("role"))} ${f("role") || "[role]"}. I ${f("value")}.`, st.length ? `I work mainly with ${and(st)}.` : "",
        f("proof") ? `Recently, I ${f("proof")}.` : "", f("open") ? `I'm open to ${f("open")}.` : ""].filter(Boolean).join(" ");
      return { v, f, st, hl, about };
    };
    const seen = [];
    const tried = h.tries(root, "headline", [
      ["Алты өрістің бәрін толтырып, бірінші нұсқаны 60 таңбаға сыйғыз.", (x) => x.ok && x.all && x.hl[0].length <= 60, "Қысқарту артық сын есімнен басталады. Тар экранда тақырыптың басы ғана көрінуі мүмкін, сондықтан рөл бірінші тұр."],
      ["Рөл мен технологияға тимей, екінші бір оқырманға арнап құндылық пен «кімге» өрісін қайта жаз.", (x) => x.ok && x.other, "Дағдың сол күйі қалды, ал мәтін оқырманға қарай өзгерді. Бәріне бірдей жазылған профиль ешкімге арналмайды."],
      ["About «I'm an ...» деп басталсын, ал рөліңнің бірінші әрпі дауыссыз болсын.", (x) => /^I'm an [^aeiou[]/i.test(x.about) && x.f("role").length > 1, "Артикль әріпке емес, дыбысқа қарайды: SQL «эс» деп оқылады, сондықтан an SQL Developer. Ал UX Designer керісінше a алады."],
    ]);
    const draw = () => {
      const { v, f, st, hl, about } = parts(), join = Object.keys(HEAD_EX).map((k) => v[k] || "").join(" "), cyr = CYR.test(join), ok = !!(f("role") && f("value") && st.length), blank = !join.trim();
      root.querySelector("[data-h]").innerHTML = ok ? hl.map((x, i) => `<li><span>${h.esc(x)}</span> <small class="${x.length > 220 ? "is-no" : ""}">${x.length} / 220</small> <button type="button" class="mk-link" data-c="${i}" aria-label="${i + 1}-нұсқаны көшіру">көшіру</button></li>`).join("") : `<li lang="kk">Лауазымды, технологияларды және құндылықты толтыр${blank ? " не «Мысалды толтыру» батырмасын бас" : ""}.</li>`;
      root.querySelector("[data-o]").textContent = about;
      const sent = about.split(/[.!?](?:\s|$)/).filter((x) => x.trim()).length, empty = EMPTY.exec(join);
      root.querySelector("[data-n]").textContent = blank ? "Алты өріс - алты қысқа жауап: кімсің, немен жұмыс істейсің, не істейсің, кімге, нәтижең, не іздейсің."
        : cyr ? "Кириллица бар: профиль ағылшынша болсын." : `About: ${h.words(about)} сөз, ${sent} сөйлем. ${empty ? `«${empty[0]}» деген сөзді кез келген адам жаза алады: орнына нақты дағды не нәтиже жаз.`
          : /^\w+ing\b/i.test(f("value")) && !/^bring\b/i.test(f("value")) ? `Құндылықты етістіктің негізгі түрінен баста: «turning» емес, «turn». Әйтпесе About сөйлемі қате шығады.` : ok && hl[0].length > 220 ? "Бірінші тақырып 220 таңбадан асты: құндылықты не технология тізімін қысқарт." : /\bstudent\b/i.test(f("role")) ? "«Student» деген рөл не істей алатыныңды айтпайды: қалаған рөліңді жаз."
            : !f("proof") ? "Бір нақты нәтиже қоссаң, қалған сөзге сену оңай болады." : !f("open") ? "Соңына не іздейтініңді қос: оқыған адам саған не ұсынарын білсін." : "Рөл, дағды, нәтиже және іздегенің көрініп тұр."}`;
      const cur = { r: tidy(f("role") + "|" + st.join()).toLowerCase(), t: f("target").toLowerCase(), v: f("value").toLowerCase() }, far = (a, b) => novel(b, a);
      const full = ok && !cyr && cur.t.length > 2 && h.words(cur.v) >= 3;
      const other = full && seen.some((p) => p.r === cur.r && far(p.t, cur.t) && far(p.v, cur.v));
      if (full && !seen.some((p) => p.r === cur.r && p.t === cur.t && p.v === cur.v)) seen.push(cur);
      smp.show(v);
      if (smp.keep()) h.put("headline", { ...v, ok: ok && !cyr && hl[0].length <= 220, headline: ok ? hl[0] : "", about });
      tried({ ok: ok && !cyr, all: Object.keys(HEAD_EX).every((k) => f(k)), hl, about, f, other });
    };
    const smp = sampler(root, h, HEAD_EX, draw);
    root.addEventListener("input", draw);
    root.querySelector("[data-h]").addEventListener("click", (e) => {
      const b = e.target, i = b.getAttribute("data-c"); if (i == null) return;
      const t = parts().hl[+i];
      if (navigator.clipboard) navigator.clipboard.writeText(t).then(() => { b.textContent = "көшірілді ✓"; setTimeout(() => { b.textContent = "көшіру"; }, 1600); }, () => {});
    });
    h.copyBtn(root.querySelector("[data-copy]"), () => parts().about);
    draw();
  };

  // ================================================================ 6. Мәдениетаралық жағдаяттар
  T.culture = (root, h) => {
    const S = h.DATA.sc || [];
    root.innerHTML = `${S.map(([q, o], i) => `<fieldset class="mk-cq" data-i="${i}"><legend>${i + 1}. ${h.esc(q)}</legend>${o.map((t, j) => `<label><input type="radio" name="cq${i}" value="${j}"> ${h.esc(t)}</label>`).join("")}<p class="mk-why" hidden></p></fieldset>`).join("")}
      <p><button type="button" class="btn gold" data-check>Тексеру</button> <button type="button" class="btn secondary" data-clear>Жауаптарды тазалау</button></p><p class="mk-score" data-s aria-live="polite"></p><p class="mk-note" data-n aria-live="polite"></p>`;
    const box = (i) => root.querySelector(`.mk-cq[data-i="${i}"]`), read = () => S.map((_, i) => { const r = box(i).querySelector("input:checked"); return r ? +r.value : null; });
    const was = h.get("culture", {}) || {}, top = () => Math.min(S.length, Math.max(0, Math.round(+(h.get("culture", {}) || {}).best) || 0)), note = root.querySelector("[data-n]"), score = root.querySelector("[data-s]");
    if (Array.isArray(was.ans)) was.ans.forEach((a, i) => { const r = a === null || !S[i] ? null : box(i).querySelector(`input[value="${+a}"]`); if (r) r.checked = true; });
    const keep = (best) => h.put("culture", { best: Math.max(best || 0, top()), ans: read() });
    // Дұрыс жауабы сұрақ қоюдан тұратын жағдаяттар: ask - анық, near - хабарлай отырып сұрау (екеуі де қабылданады)
    const ask = S.map(([, o, a]) => /\?/.test(o[a])), near = S.map(([, o, a], i) => ask[i] || /сұра/i.test(o[a]));
    const tried = h.tries(root, "culture", [
      ["Түсінбеушілік қалай туатынын көр: алты жағдаятқа да әдейі нашар жауап таңдап тексер.", (x) => x.miss === 0 && x.ok === 0, "Нашар жауаптың көбі үш түрлі: үндемей қалу, шамалап істеу, тым қатты кету. Үшеуінде де ешкім нақты жағдайды сұрап білмейді."],
      ["Екінші адамға сұрақ қоюмен шешілетін жағдаяттарға ғана жауап беріп тексер: қалғаны бос, қате жоқ.", (x) => x.ok > 0 && x.ok + x.miss === S.length && x.ans.every((a, i) => (a === null ? !ask[i] : near[i])), "Қалған жағдаятта сұрау артық: онда ескерту, жазып қою не сабырмен қабылдау керек. Қай сәтте қайсысы керегін ажырату - дағды."],
    ]);
    const idle = () => { score.textContent = top() ? `Ең жақсы нәтижең: ${top()} / ${S.length}` : ""; };
    root.addEventListener("change", (e) => { const f = e.target.closest(".mk-cq"); if (!f) return; f.classList.remove("is-ok", "is-bad"); f.querySelector(".mk-why").hidden = true; keep(); });
    root.querySelector("[data-clear]").addEventListener("click", () => {
      root.querySelectorAll("input[type=radio]").forEach((r) => { r.checked = false; });
      S.forEach((_, i) => { box(i).classList.remove("is-ok", "is-bad"); box(i).querySelector(".mk-why").hidden = true; });
      note.textContent = ""; keep(); idle();
    });
    root.querySelector("[data-check]").addEventListener("click", () => {
      const ans = read(); let ok = 0, miss = 0;
      S.forEach(([, , a, why], i) => {
        const fs = box(i), w = fs.querySelector(".mk-why");
        fs.classList.remove("is-ok", "is-bad");
        if (ans[i] === null) { miss++; w.hidden = true; return; }
        const good = ans[i] === a; if (good) ok++;
        fs.classList.add(good ? "is-ok" : "is-bad");
        w.hidden = false; w.textContent = (good ? "Дұрыс. " : "Жақсырақ жауап бар. ") + why;
      });
      score.innerHTML = `<b>${ok} / ${S.length}</b> дұрыс.${miss ? ` Жауапсыз жағдаят: ${miss}.` : ""}`;
      note.textContent = miss === S.length ? "Алдымен кемінде бір жағдаятқа жауап таңда." : ok === S.length ? "Бәрінің ортақ жері бар: екінші адам не болып жатқанын сенен біледі, өзі шамаламайды."
        : ok + miss === S.length ? "Белгілегеніңнің бәрі дұрыс. Қалған жағдаяттарды да шешіп көр." : "Қызыл жағдаяттың түсіндірмесін оқы да, жауабыңды ауыстырып, қайта тексер.";
      keep(ok);
      tried({ ans, ok, miss });
    });
    idle();
  };

  // ================================================================ 7. Фриланс ұсынысы
  const PROP_EX = { client: "Mark", me: "Aigerim", problem: "You spend every Monday copying sales numbers into one report, and one wrong cell can spoil the whole week.", similar: "I recently automated a similar weekly report in Python for a school team, and it now takes them one click.", link: "https://github.com/aigerim-data/weekly-report",
    steps: "Read your CRM export and agree on the final table with you\nWrite a Python script that builds the report\nSchedule it for every Monday at 8:00 and show you how to run it", time: "4 days", question: "Which file format does your CRM export?" };
  T.proposal = (root, h) => {
    root.innerHTML = `<div class="mk-grid2"><div>${EXB()}<div class="mk-row">${h.field("client", "Клиенттің аты", "Mark")}${h.field("me", "Сенің атың", "Aigerim")}</div>
      ${h.field("problem", "Клиенттің мәселесі: бірінші сөйлем", "You spend every Monday copying sales numbers into one report.", "area")}
      ${h.field("similar", "Ұқсас жұмысың", "I recently automated a similar weekly report in Python for a school team.", "area")}${h.field("link", "Сілтеме", "https://github.com/aigerim-data/weekly-report")}
      ${h.field("steps", "Қадамдар (әр жолға біреу)", "Read your CRM export", "area")}<div class="mk-row">${h.field("time", "Мерзім", "4 days")}${h.field("question", "Клиентке бір сұрақ", "Which file format does your CRM export?")}</div></div>
      <div class="mk-out" aria-live="polite"><p class="mk-score" data-s></p><p class="mk-note" data-n></p><pre class="mk-pre" lang="en" tabindex="0" aria-label="Құрастырылған мәтін" data-o></pre><p><button type="button" class="btn secondary" data-copy>Көшіру</button></p><ul class="mk-res" data-r></ul></div></div>`;
    h.fillForm(root, flat(h.get("proposal", null)));
    root.querySelector("[name=steps]").rows = 5;
    const K = Object.keys(PROP_EX);
    const build = () => {
      const v = h.readForm(root), f = (k) => (v[k] || "").trim();
      const steps = f("steps").split("\n").map((x) => x.trim().replace(/^(?:\d+[.)]|[-–—•*])\s+/, "")).filter(Boolean);
      const text = [`Hi ${end(f("client")) || "[Name]"},`, f("problem") || "[their problem in one sentence]", `${f("similar") || "[similar work]"}${f("link") ? ` Example: ${f("link")}` : ""}`,
        steps.length ? `Here is how I would approach it:\n${steps.map((s, i) => `${i + 1}. ${s}`).join("\n")}` : "", f("time") ? `Timeline: ${end(f("time"))}.` : "",
        f("question") || "[one question]", `Best regards,\n${end(f("me")) || "[Your name]"}`].filter(Boolean).join("\n\n");
      return { v, f, steps, text };
    };
    const count = (t, re) => (t.match(re) || []).length;
    const tried = h.tries(root, "proposal", [
      ["Алты белгіні жасыл күйде сақтап, ұсынысты 60 сөзге дейін қысқарт.", (x) => x.n === 6 && !x.cyr && x.w <= 60, "Аз сөзге де бәрі сыйды: мәселе, дәлел, жоспар, сұрақ. Клиент алдымен артық кіріспеден шаршайды."],
      ["Кемінде 80 сөздік 6\u00a0/\u00a06 ұсынысты «I, my» сөздерінсіз жаз: өзің туралы санағыш 0 көрсетсін.", (x) => x.n === 6 && !x.cyr && x.w >= 80 && x.i === 0, "Өзің туралы айтпай-ақ тәжірибеңді көрсетуге болады: сілтеме мен қадамдар сен үшін сөйлейді."],
      ["Клиент бір ғана «yes» деп құтыла салатын сұрақпен де 6\u00a0/\u00a06 ұпай алуға болатынын көрсет.", (x) => x.n === 6 && !x.cyr && /(?:^|[.!?]\s+)(?:(?:so|and|also|then|well),?\s+)?(?:do|does|did|is|are|was|were|can|could|will|would|have|has|had|should|may)\b(?!.*\b(?:what|which|how|why|when|where|who|or)\b)[^.!?]*\?\s*$/i.test(x.q), "«Yes» дегеннен әңгіме өрбімейді. Which, how, what деп басталған сұрақ клиенттен жұмысқа керек мәлімет әкеледі."],
    ]);
    const draw = () => {
      const { v, f, steps, text } = build(), blank = K.every((k) => !f(k)), cyr = CYR.test(text);
      const real = text.replace(/\[[^\]]*\]/g, "").replace(/https?:\/\/\S+/g, "link"), w = blank ? 0 : h.words(real);   // [орын белгісі] мен сілтеменің бөліктері сөз саналмайды
      const said = [f("problem"), f("similar"), steps.join(". "), f("question")].join(". "), you = count(said, /\b(?:you|your|yours)\b/gi), i = count(said, /\bI\b|\b[Mm](?:y|e|ine)\b/g);
      root.querySelector("[data-o]").textContent = text;
      const list = [
        ["Клиенттің мәселесінен басталады", f("problem").length >= 10 && !/^(?:I|My|We|Our|Hello|Hi|Hey|Dear|As an?)\b/i.test(f("problem")), "Бірінші сөйлем клиент туралы болсын, сен туралы емес."],
        ["40-200 сөз", w >= 40 && w <= 200, w < 40 ? "Тым қысқа: ұқсас жұмыс пен қадамдарды қос." : "Тым ұзын: 200 сөзге дейін қысқарт."],
        ["Жұмыстың сілтемесі бар", /https?:\/\/\S|github\.com|\.\w{2,}\//i.test(f("link") + " " + f("similar")) || /^[\w-]+(?:\.[\w-]+)*\.[a-z]{2,}$/i.test(f("link")), "Дәлел: портфолио не GitHub сілтемесі."],
        ["Кемінде екі қадам", steps.length >= 2, "Қалай істейтініңді екі-үш қадаммен жаз."],
        ["Соңында нақты сұрақ", /\?\s*$/.test(f("question")) && h.words(f("question")) >= 3, "Клиентті жауап беруге шақыратын бір сұрақ."],
        ["Бос уәде жоқ", !blank && !/dear sir|madam|100 ?%|\bi am the best|\bi'm the best|guarantee|cheapest/i.test(text), "«100% satisfaction», «I am the best» сенім тудырмайды."],
      ];
      const n = list.filter((x) => x[1]).length, gap = [["client", "клиенттің аты"], ["me", "сенің атың"], ["time", "мерзім"]].filter(([k]) => !f(k)).map((x) => x[1]);
      root.querySelector("[data-s]").innerHTML = `<b>${n} / ${list.length}</b> · ${w} сөз${cyr ? " · кириллица бар: ағылшынша жаз" : ""}`;
      root.querySelector("[data-n]").textContent = blank ? "Өрістерді толтырсаң, ұсыныс осы жерде жиналады. Дайын үлгіні «Мысалды толтыру» батырмасымен көр."
        : you + i < 2 ? "" : `Клиент туралы сөз (you, your): ${you}. Өзің туралы (I, my): ${i}. ${you > i ? "Мәтін клиентке қарап тұр." : you === i ? "Екеуі тең: бір «I» сөйлемін клиенттің пайдасымен ауыстырып көр." : "Мәтін көбірек сен туралы: клиент ең алдымен өз мәселесін іздейді."}${n === list.length && gap.length ? ` Жіберер алдында толтыр: ${gap.join(", ")}.` : ""}`;
      root.querySelector("[data-r]").innerHTML = checks(h, list, blank);
      smp.show(v);
      if (smp.keep()) h.put("proposal", { ...v, score: cyr ? Math.min(n, 4) : n });
      tried({ n, w, i, cyr, q: f("question") });
    };
    const smp = sampler(root, h, PROP_EX, draw);
    root.addEventListener("input", draw);
    h.copyBtn(root.querySelector("[data-copy]"), () => build().text);
    draw();
  };

  // ================================================================ 8. Долларлық мөлшерлеме
  const usd = (x) => `$${dec(x, 2, 2)}`, USD_EX = { net: "2 000", hours: "25", plat: "10", pay: "3", tax: "", proj: "40", kzt: "" };
  const num0 = (x) => { const y = parse(x, true); return isNaN(y) ? 0 : y; }, sameUsd = (v) => !!v && ["net", "hours", "plat", "pay", "tax", "proj", "kzt"].every((k) => k in v && num0(v[k]) === num0(USD_EX[k]));
  T.usd = (root, h) => {
    root.innerHTML = `<div class="mk-grid2"><div><div class="mk-row">${h.field("net", "Айлық таза табыс, $", "2 000", "number")}${h.field("hours", "Төленетін сағат / апта", "25", "number")}</div>
      <div class="mk-row">${h.field("plat", "Платформа комиссиясы, %", "10", "number")}${h.field("pay", "Аударым шығыны, %", "3", "number")}${h.field("tax", "Салық, %", "", "number")}</div>
      <div class="mk-row">${h.field("proj", "Жобаның көлемі, сағ", "40", "number")}${h.field("kzt", "Бағам: 1 $ = ? ₸ (бүгінгі)", "", "number")}</div></div>
      <div class="mk-out" aria-live="polite"><div class="mk-kpis" data-k></div><p class="mk-note" data-n></p>${WARN}<ul class="mk-tips" data-t></ul></div></div>`;
    const was = flat(h.get("usd", null));
    h.fillForm(root, was && Object.keys(USD_EX).some((k) => tidy(was[k])) ? was : USD_EX);   // бәрі бос болса, сабақтың мысалы тұрады
    const tried = h.tries(root, "usd", [
      ["Таза $2 000 мен пайыздарға тимей, сағаттық мөлшерлемені $40 межесінен асыр.", (x) => Math.abs(x.net - 2000) < .01 && x.plat === 10 && x.pay === 3 && !x.tax && x.rate > 40, "Бағаны пайыздан бұрын төленетін сағат билейді: ол екі есе азайса, мөлшерлеме екі есе өседі."],
      ["Платформа енді 20% алады, аударым 3%. Таза $2 000 сақталып, ұсынатын бағаң $22 не одан төмен болсын.", (x) => x.net >= 2000 && x.plat === 20 && x.pay === 3 && x.ask > 0 && x.ask <= 22, "Комиссия екі есе өскенмен, аптасына екі-үш сағат қоссаң жетеді. Бірақ ол сағаттарға ақша төлейтін клиент те табылуы керек."],
      ["Мысалдың басқа санына тимей, мөлшерлемені дәл екі есе өсіретін салық пайызын тап.", (x) => Math.abs(x.net - 2000) < .01 && x.hrs === 25 && x.plat === 10 && x.pay === 3 && x.tax > 0 && Math.abs(x.times - 2) < .03, "Екі есе өсуге 100% емес, 50% жетеді: қолда жартысы қалса, сол таза табысқа екі есе көп жинау керек."],
    ]);
    const draw = () => {
      const { rd, tell } = reader(root), v = h.readForm(root), P = { max: 95, eg: "10" };
      const net = rd("net", "Айлық таза табыс", { max: 1e6, money: true, eg: "2 000" }), hrs = rd("hours", "Төленетін сағат", { max: 100, eg: "25" });
      const plat = rd("plat", "Платформа комиссиясы, %", P), pay = rd("pay", "Аударым шығыны, %", P), tax = rd("tax", "Салық, %", P), proj = rd("proj", "Жобаның көлемі", { max: 1e4, eg: "40" }), kzt = rd("kzt", "Бағам", { max: 1e5, eg: "500" });
      const before = (1 - plat / 100) * (1 - pay / 100), keep = before * (1 - tax / 100), bill = hrs * 52 / 12, calc = (k, b) => (k > 0 && b > 0 ? net / k / b : 0);
      const gross = net / keep, rate = calc(keep, bill), ask = Math.ceil(rate - 1e-9);
      const k = [["Қажетті жалпы табыс / ай", net ? usd(gross) : "-"], ["Сағаттық мөлшерлеме", rate ? usd(rate) : "-"], ["Ұсынатын баға", rate ? `$${h.fmt(ask)} / сағ` : "-"],
        [`Жоба (${dec(proj, 2)} сағ)`, rate && proj ? `$${h.fmt(ask * proj)}` : "-"]];
      if (kzt > 0 && net) k.push(["Таза табыс теңгемен / ай", `${h.fmt(net * kzt)} ₸`]);
      root.querySelector("[data-k]").innerHTML = k.map(([a, b]) => `<p><span>${a}</span><b>${b}</b></p>`).join("");
      root.querySelector("[data-n]").textContent = !net ? "Айына қолыңа қанша доллар тиюі керек екенін жаз: есеп содан басталады." : !hrs ? "Төленетін сағат 0 болса, баға шықпайды: аптасына клиент төлейтін сағатты жаз."
        : `Клиент төлеген әр $100-дан қолыңда ${usd(100 * keep)} қалады.${hrs > 5 ? ` Аптасына 5 сағат кем төленсе, сол табысқа сағатына ${usd(calc(keep, (hrs - 5) * 52 / 12))} керек болар еді.` : ""}`;
      const t = [];
      if (!tax) t.push("Салық енгізілмеген: өз режиміңнің мөлшерлемесін ресми дереккөзден (kgd.gov.kz) не бухгалтерден тексеріп қос.");
      else if (rate && plat + pay > 0) {
        const full = before - tax / 100;
        t.push(full > 0 ? `Мұнда салық комиссия мен аударымнан кейін қалған сомадан алынды. Кей режимде ол толық сомадан есептеледі: онда сағатына ${usd(calc(full, bill))} керек. Қайсысы сенікі екенін бухгалтерден сұра.`
          : "Салық толық сомадан есептелсе, мұндай пайыздарда қолыңда ештеңе қалмайды: режиміңді бухгалтермен тексер.");
      }
      if (hrs > 35) t.push("Аптасына 35 сағаттан көп төленетін сағат - тым оптимистік жоспар: хат, ұсыныс және оқу да уақыт алады.");
      if (rate && proj) t.push(`Жобаны нәтижесіне қарай бір бағамен де ұсынуға болады. Күтпеген жұмысқа 15-20% қор қосылса: $${h.fmt(ask * proj * 1.15)} - $${h.fmt(ask * proj * 1.2)}.`);
      root.querySelector("[data-t]").innerHTML = t.map((x) => `<li>${h.esc(x)}</li>`).join("");
      tell();
      h.put("usd", { ...v, rate: Math.round(rate * 100) / 100 });
      tried({ net, hrs, plat, pay, tax, rate, ask, times: rate / calc(before, bill) });
    };
    root.addEventListener("input", draw);
    draw();
  };

  // ================================================================ 9. Шарттың тізімі
  // Тармақ жазылмаса не болады. Реті - маңыздысы бірінші
  const GAP = { scope: "Көлем жазылмаса, «тағы бір есеп» деген өтініш тегін жұмысқа айналуы мүмкін.", payment: "Төлем мерзімі жазылмаса, ақшаны қашан күтетінің белгісіз.", ip: "Меншік жазылмаса, кодты портфолиоңа қоюға бола ма, ол да белгісіз.",
    deliver: "Нәтижелер жазылмаса, жұмыстың біткенін екеуің екі түрлі түсінесіңдер.", price: "Баға мен валюта жазылмаса, бағам өзгергенде кім ұтылатыны белгісіз.", term: "Тоқтату жазылмаса, жарты жолда қалған жұмыстың ақысы ашық қалады.",
    revisions: "Түзету саны жазылмаса, «соңғы түзету» бітпеуі мүмкін.", milestones: "Кезеңдер жазылмаса, кешігу тек соңында байқалады.", confid: "Құпиялылық жазылмаса, жоба туралы не айтуға болатыны түсініксіз.", law: "Қолданылатын құқық жазылмаса, дау туғанда қайда жүгінерің белгісіз." };
  T.contract = (root, h) => {
    const C = h.DATA.cl || [], EX = { client: "Mark", ...Object.fromEntries(C.map(([k]) => [`ck_${k}`, ["deliver", "price", "milestones"].includes(k)])) };   // сабақтағы шарт: он тармақтың жетеуі жоқ
    root.innerHTML = `<div class="mk-grid2"><div>${EXB("Айгерімнің шарты")}${h.field("client", "Клиенттің аты", "Mark")}<fieldset class="mk-zs mk-cl2"><legend>Шартта бар тармақтар</legend>
      ${C.map(([k, n, en]) => `<label><input type="checkbox" name="ck_${k}"> <span style="font-size:inherit;color:inherit">${h.esc(n)} <span lang="en">(${h.esc(en)})</span></span></label>`).join("")}</fieldset></div>
      <div class="mk-out" aria-live="polite"><p class="mk-score" data-s></p><ul class="mk-tips" data-g></ul><div data-q><h3>Клиентке жіберетін сұрақтар</h3><pre class="mk-pre" lang="en" tabindex="0" aria-label="Құрастырылған мәтін" data-o></pre><p><button type="button" class="btn secondary" data-copy>Көшіру</button></p></div>
      <p class="mk-note">Бұл тізім - дайындық құралы, заңгерлік кеңес емес. Ірі жобада шартты заңгерге көрсет.</p></div></div>`;
    h.fillForm(root, flat(h.get("contract", null)));
    const build = () => {
      const v = h.readForm(root), miss = C.filter(([k]) => !v[`ck_${k}`]);
      const text = miss.length ? `Hi ${end((v.client || "").trim()) || "there"},\n\nBefore we start, I'd like to confirm ${miss.length > 1 ? "a few details" : "one detail"}:\n\n${miss.map(([, , , q], i) => `${i + 1}. ${q}`).join("\n")}\n\nOnce we agree, I'll add ${miss.length > 1 ? "them" : "it"} to our contract.\n\nThank you!` : "";
      return { v, miss, text };
    };
    const money = (c) => /\b(?:pay|paid|payment|price|deposit)\b/i.test(c[3]);
    const tried = h.tries(root, "contract", [
      ["Mark-қа түзетулер, код иесі және төлем мерзімі туралы үш-ақ сұрақ кететін хат жаса.", (x) => x.keys.slice().sort().join() === "ip,payment,revisions" && /mark/i.test(x.client), "Он сұрақтың орнына үшеуі ғана барды: клиент қысқа тізімге тезірек жауап береді."],
      ["Клиентке кететін хатта баға не төлем аталатын сұрақтардың бәрі ғана қалсын.", (x) => x.miss.length && x.miss.every(money) && x.miss.length === C.filter(money).length, "Он тармақтың жартысы ақшаға тіреледі: түзету саны да, меншік те, келісімді тоқтату да төлемге әсер етеді."],
      ["Тоғыз тармағы бар шарт құр: жоба жарты жолда тоқтаса, істеген жұмысыңның ақысы белгісіз қалсын.", (x) => x.keys.join() === "term", "Ұпай 9\u00a0/\u00a010 болса да, ең керек сәтте шарт үндемейді. Тармақтың саны емес, қай сұраққа жауап беретіні маңызды."],
    ]);
    const draw = () => {
      const { v, miss, text } = build(), n = C.length - miss.length, keys = miss.map((m) => m[0]);
      root.querySelector("[data-s]").innerHTML = `<b>${n} / ${C.length}</b> ${n === C.length ? "тармақтың бәрі бар ✓" : "тармақ бар."}`;
      root.querySelector("[data-g]").innerHTML = (miss.length ? Object.keys(GAP).filter((k) => keys.includes(k)).slice(0, 2).map((k) => GAP[k]) : ["Сұрақ қалмады. Енді әр тармақты қол қоймас бұрын клиентпен бірге тағы бір оқып шық."]).map((x) => `<li>${h.esc(x)}</li>`).join("");
      root.querySelector("[data-q]").hidden = !miss.length;
      root.querySelector("[data-o]").textContent = text;
      smp.show(v);
      if (smp.keep()) h.put("contract", { ...v, score: n });
      tried({ keys, miss, client: v.client || "" });
    };
    const smp = sampler(root, h, EX, draw);
    root.addEventListener("input", draw); root.addEventListener("change", draw);
    h.copyBtn(root.querySelector("[data-copy]"), () => build().text);
    draw();
  };

  // ================================================================ 10. Локализация
  const LOC = [["en-US", "АҚШ"], ["en-GB", "Ұлыбритания"], ["de-DE", "Германия"], ["fr-FR", "Франция"], ["ja-JP", "Жапония"], ["ar-EG", "Мысыр (араб тілі)"], ["kk-KZ", "Қазақстан"]];
  // Chromium-да қазақша пішім дерегі жоқ: supportedLocalesOf «бар» десе де, kk-KZ үнсіз «1,234.5» береді. Сондықтан нәтиженің өзін тексереміз; дерек жоқ болса, ережесі сол - орысша пішім алынады, бұл туралы айтылады
  const KKOK = (() => { try { return !new Intl.NumberFormat("kk-KZ").format(1234.5).includes("."); } catch (e) { return false; } })();
  const SAMPLE_CODE = `<html>
<script>
  const total = 1234.5;
  label.textContent = "Total: $" + total.toFixed(2);
  date.textContent = (d.getMonth() + 1) + "/" + d.getDate();
  greeting.textContent = "Hello " + user.name;
</script>`;
  // Экранға шығатын жолдар: тег пен ${...} алынған соң үш әріптік сөз қалса, мәтін кодқа тікелей жазылған
  const hardText = (code) => [...code.matchAll(/(?:textContent|innerText|innerHTML|placeholder|\.title|alert)\s*(?:=|\()\s*(["'`])((?:(?!\1)[^\n])*)\1/g)].some((m) => /\p{L}{3}/u.test(m[2].replace(/<[^>]*>/g, " ").replace(/\$\{[^}]*\}/g, " ")));
  T.i18n = (root, h) => {
    root.innerHTML = `<div class="mk-row">${h.field("amount", "Сан", "1234,5", "number")}<label class="mk-f mk-f-s"><span>Күн</span><input type="date" name="day"></label></div>
      <div class="mk-tw" tabindex="0" role="region" aria-label="Жеті елдің пішім кестесі"><table class="mk-tab"><thead><tr><th scope="col">Ел мен тіл</th><th scope="col">Сан</th><th scope="col">Баға (USD)</th><th scope="col">Күн</th></tr></thead><tbody data-l></tbody></table></div>
      <p class="mk-note" data-n aria-live="polite"></p>${WARN}
      <h3>Кодты тексеру</h3><div class="mk-grid2"><div>${EXB("Үлгі код")}<label class="mk-f"><span>HTML не JavaScript коды</span><textarea name="code" rows="9" lang="en" spellcheck="false"></textarea></label></div><div class="mk-out" aria-live="polite"><p class="mk-score" data-s></p><ul class="mk-res" data-r></ul></div></div>`;
    const was = flat(h.get("i18n", null));
    h.fillForm(root, { amount: "1234,5", day: h.today(), ...(was || {}) });
    const tried = h.tries(root, "i18n", [
      ["Жеті елдің алтауында бірдей жазылатын сан тап.", (x) => x.filled && x.same >= 6, "Мыңнан кіші бүтін санда айырма көрінбейді. Сондықтан пішімді үлкен әрі бөлшек санмен тексер. Мысырдың цифрлары ғана өзгеше."],
      ["Үлгі кодтың бір ғана жолын түзетіп, ұпайды бірден 2-ге не одан көпке көтер.", (x) => x.one && x.n >= 2, "Бір жолда бірнеше қате қабаттасып тұрады. Ең көп қате жиналған жолдан бастасаң, жұмыс тез жеңілдейді."],
      ["6\u00a0/\u00a06 ала тұра, экранға бәрібір тек ағылшынша сөйлем шығаратын код жаз.", (x) => x.n === 6 && x.loud, "Ереже таныс үлгіні ғана іздейді. Сенімді тексеру - интерфейсті басқа тілге ауыстырып, әр бетін көзбен қарау."],
    ]);
    const draw = () => {
      const { rd, bad, tell } = reader(root), v = h.readForm(root), x = rd("amount", "Сан", { min: -1e12, max: 1e12, money: false, eg: "1234,5" }), good = /^\d{4}-\d{2}-\d{2}$/.test(v.day), d = new Date(`${good ? v.day : h.today()}T12:00:00Z`);
      if (!good) bad.push("Күн толық емес, кестеде бүгінгі күн тұр.");
      const F = {}, N = [];
      root.querySelector("[data-l]").innerHTML = LOC.map(([l, n]) => {
        const use = l === "kk-KZ" && !KKOK ? "ru-RU" : l;
        let a = "-", b = "-", c = "-";
        try { a = new Intl.NumberFormat(use).format(x); b = new Intl.NumberFormat(use, { style: "currency", currency: "USD" }).format(x); c = new Intl.DateTimeFormat(use, { dateStyle: "short", timeZone: "UTC" }).format(d); } catch (e) { /* ескі браузер */ }
        F[l] = [a, c]; N.push(a);
        return `<tr><th scope="row">${h.esc(n)} <small>${l}</small></th><td dir="auto">${h.esc(a)}</td><td dir="auto">${h.esc(b)}</td><td dir="auto">${h.esc(c)}</td></tr>`;
      }).join("");
      const D = d.getUTCDate(), M = d.getUTCMonth() + 1, alike = Math.max(...N.map((q) => N.filter((p) => p === q).length));
      root.querySelector("[data-n]").textContent = `${alike >= 6 ? "Бұл санда елдердің айырмасы көрінбейді: үлкенірек әрі бөлшек сан жазып көр." : `Бір сан: АҚШ-та ${F["en-US"][0]}, Германияда ${F["de-DE"][0]}.`} Бір күн: АҚШ-та ${F["en-US"][1]}, Ұлыбританияда ${F["en-GB"][1]}. ${D === M ? "Күн мен ай бірдей, сондықтан бұл мысалда қате байқалмайды." : D <= 12 ? "Осы екі жазуды оңай шатастыруға болады." : "Мұнда күн 12-ден үлкен, сондықтан қате бірден көрінеді."}${KKOK ? "" : " Бұл браузер kk-KZ пішімін білмейді, үндемей ағылшынша үлгіні береді. Сондықтан Қазақстан жолы ru-RU арқылы көрсетілді: өз өніміңде де осы жолды тексер."}`;
      const code = v.code || "", src = code.replace(/\.replace(?:All)?\([^\n)]*\)/g, "");   // replace(/x/, "$1") валюта емес
      const list = [
        ["Мәтін қосу арқылы құрастырылмаған", !/(["'`][^"'`\n]*\s["'`]\s*\+)|(\+\s*["'`]\s[^"'`\n]*["'`])/.test(src), "«\"Hello \" + name» орнына аударма үлгісі: t(\"greeting\", {name})."],
        ["Валюта белгісі қолмен жазылмаған", !/["'](\$|₸|€|£)|(\$|₸|€|£)["']|\$\s?\d|[₸€£]\s?\d|\d\s?[₸€£]|\$\$\{/.test(src), "Intl.NumberFormat(locale, {style: \"currency\", currency})."],
        ["Күн тілсіз пішімделмеген", !/toLocale(Date|Time)?String\(\s*\)|getMonth\(\)\s*\+\s*1|get(?:Date|Month|FullYear)\(\)\)?\s*\+\s*["'`][/.-]/.test(src), "Intl.DateTimeFormat(locale, {dateStyle: \"medium\"})."],
        ["Сан Intl-мен пішімделеді (toFixed емес)", !/\.toFixed\(/.test(src), "toFixed әрдайым нүкте қояды: Intl.NumberFormat қолдан."],
        ["HTML-де lang көрсетілген", !/<html(?![^>]*\blang=)/i.test(src), "<html lang=\"en\"> - экран оқу құралы мен аударма үшін."],
        ["Интерфейс мәтіні кодқа тікелей жазылмаған", !hardText(src), "Мәтінді аударма файлына шығар (мысалы, en.json, kk.json)."],
      ];
      const n = list.filter((q) => q[1]).length, has = !!code.trim();
      root.querySelector("[data-s]").innerHTML = has ? `<b>${n} / ${list.length}</b> ${n === list.length ? "тексеріс өтті: жиі кездесетін қате жоқ. Енді интерфейсті басқа тілде ашып, өз көзіңмен қара." : "тексеріс өтті. Қызыл белгінің астындағы үлгімен бір жолдан түзет."}` : "Кодыңды қой не «Үлгі код» батырмасын бас.";
      root.querySelector("[data-r]").innerHTML = has ? checks(h, list) : "";
      tell(); smp.show(v);
      if (smp.keep()) h.put("i18n", { amount: v.amount, day: v.day, code, score: has ? n : 0 });
      const A = SAMPLE_CODE.split("\n"), B = code.split("\n"), quoted = [...code.replace(/\/\/[^\n"'`]*(?:["'`][^\n]*)?$/gm, (m, i) => (code[i - 1] === ":" ? m : "")).replace(/\bt\([^)]*\)/g, "").replace(/\b(?:console\.\w+|querySelector(?:All)?|addEventListener|setAttribute)\([^\n)]*\)/g, "").replace(/\b(?:class|className|id|style|href|src|name|type|rel|content|charset|for|lang|role|data-[\w-]+)\s*=\s*(["'`])[^"'`\n]*\1/g, "").matchAll(/(["'`])((?:(?!\1)[^\n])*)\1/g)].map((m) => m[2]).concat([...code.replace(/<(script|style)[\s\S]*?<\/\1>/g, "").matchAll(/>([^<>{}=;]+)</g)].map((m) => m[1]));
      tried({ filled: !!v.amount.trim(), same: alike, n: has ? n : 0, one: A.length === B.length && A.filter((l, i) => l.trim() !== B[i].trim()).length === 1 && B.every((l) => l.trim()) && B.every((l, i) => l.trim() === A[i].trim() || (/^\s*(?:[\w.]+\s*[=(]|<html\s|(?:const|let)\s)/.test(l))), loud: quoted.some((q) => /[A-Za-z]{2,}[,.!]? +[A-Za-z]{2,}/.test(q)) });
    };
    const smp = sampler(root, h, { code: SAMPLE_CODE }, draw);
    root.addEventListener("input", draw);
    draw();
  };

  // ================================================================ 11. Мотивациялық хат
  const SOP_EX = {
    hook: "Last spring, our school canteen threw away food every day, and nobody knew how much. I counted the leftover plates for two weeks and wrote the numbers in a notebook.",
    background: "I learned Python and SQL at AO17 Data Academy. My canteen dashboard uses those records and shows the cooks how many portions they will probably need tomorrow morning.",
    field: "I want to understand why simple forecasts fail on small data. A school is a good place to start, because every mistake ends up on a plate where everyone can see it.",
    program: "Your course on time series and the open data lab match my next question. I would like to test my canteen model there with records from other schools and cities.",
    goals: "After graduation I plan to work as a data analyst for public services in Kazakhstan. Later I hope to lead a small team that helps schools waste less food and money.",
    fit: "I can bring real canteen records, some practice in explaining charts to people who do not like numbers, and the patience I learned while teaching Python to younger students.",
  };
  T.sop = (root, h) => {
    const S = h.DATA.sec || [], CL = h.DATA.cliche || [], EX = Object.fromEntries(S.map(([k]) => [k, SOP_EX[k] || ""]));
    root.innerHTML = `<div class="mk-grid2"><div>${EXB()}${h.field("limit", "Сөз шегі (бағдарламаның талабы)", "1000", "number")}${S.map(([k, n, w, tip]) => h.field(k, `${n} (≈${w} сөз)`, tip, "area")).join("")}</div>
      <div class="mk-out" aria-live="polite"><p class="mk-score" data-s></p><p class="mk-note" data-n></p>${WARN}<div class="mk-tw" tabindex="0" role="region" aria-label="Эссе бөлімдерінің кестесі"><table class="mk-tab"><thead><tr><th scope="col">Бөлім</th><th scope="col">Сөз</th><th scope="col">Бағдар</th></tr></thead><tbody data-t></tbody></table></div>
      <ul class="mk-tips" data-c></ul><pre class="mk-pre" lang="en" tabindex="0" aria-label="Құрастырылған мәтін" data-o></pre><p><button type="button" class="btn secondary" data-copy>Көшіру</button> <button type="button" class="btn secondary" style="margin-top:8px" data-plain>Тақырыпшасыз көшіру</button></p></div></div>`;
    root.querySelectorAll("textarea").forEach((x) => { x.setAttribute("lang", "en"); x.rows = 4; });
    h.fillForm(root, { limit: "1000", ...(flat(h.get("sop", null)) || {}) });
    const md = (v) => S.map(([k, n]) => `## ${n}\n${(v[k] || "").trim() || "..."}`).join("\n\n"), plain = (v) => S.map(([k]) => (v[k] || "").trim()).filter(Boolean).join("\n\n");
    const WHEN = /\b(?:19|20)\d\d\b|\b\d{1,2}(?::\d\d|\s?[ap]m\b)|\b(?:in|during|since|that|early|late)\s+(?:the\s+)?(?:spring|summer|autumn|fall|winter|may|holidays?)\b|\b(?:when I was|ago|at the age of|the day|new year|nauryz)\b|\b(?:last|this|every|one)\s+(?:year|month|week|day|night|morning|evening|spring|summer|autumn|fall|winter)\b|\b(?:yesterday|today|january|february|march|april|june|july|august|september|october|november|december|monday|tuesday|wednesday|thursday|friday|saturday|sunday|grade)\b/i;
    const nums = (t) => new Set(String(t || "").match(/\d+(?:[.,]\d+)*|\b(?:two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|twenty|thirty|forty|fifty|hundred|thousand|half)\b/gi) || []).size;
    const tried = h.tries(root, "sop", [
      ["Өз бастауыңды 30-60 сөзбен жаз: уақыты белгілі болсын, жалпы тіркес шықпасын.", (x) => x.ws.hook >= 30 && x.ws.hook <= 60 && WHEN.test(x.v.hook) && !x.found.length && !CYR.test(x.v.hook) && novel(x.v.hook, SOP_EX.hook), "Уақыты мен орны бар сөйлем көз алдыңа келеді, ал жалпы сөзді оқырман келесі хатта-ақ ұмытады."],
      ["«passionate» сияқты сөзге сүйенбей, бір бөлімді қайта жаз: қызығушылығыңды кемінде екі түрлі сан дәлелдесін.", (x) => !x.found.length && S.some(([k]) => x.ws[k] >= 20 && nums(x.v[k]) >= 2 && !CYR.test(x.v[k]) && novel(x.v[k], SOP_EX[k])), "Сан көрген оқырман қызығушылығыңды өзі түсінеді, оны сын есіммен дәлелдеудің қажеті қалмайды."],
      ["Шекті 150 сөзге түсір. Алты бөлімнің әрқайсысында кемінде 20 сөз қалсын, хат шектен аспасын.", (x) => x.lim === 150 && x.filled === S.length && x.tot <= 150, "Қысқартқанда алдымен қайталау мен кіріспе сөз кетеді. Әр бөлімде бір ой қалса, хат ештеңе жоғалтпайды."],
    ]);
    const draw = () => {
      const { rd, tell } = reader(root), v = h.readForm(root), lim = Math.round(rd("limit", "Сөз шегі", { min: 50, max: 5000, def: 1000, eg: "1000", money: true })), k = lim / 1000;
      const aim = S.map(([, , w]) => (k === 1 ? w : Math.max(5, Math.round(w * k / 5) * 5)));   // бағдар шекпен бірге өзгереді
      const ws = S.map(([q]) => h.words(v[q])), tot = ws.reduce((a, b) => a + b, 0), filled = ws.filter((w) => w >= 20).length;
      S.forEach(([q, n], i) => { root.querySelector(`[name=${q}]`).previousElementSibling.textContent = `${n} (≈${aim[i]} сөз)`; });
      root.querySelector("[data-s]").innerHTML = `<b>${filled} / ${S.length}</b> бөлім · ${h.fmt(tot)} / ${h.fmt(lim)} сөз${tot > lim ? " · <b>шектен асты</b>" : ""}`;
      root.querySelector("[data-t]").innerHTML = S.map(([, n], i) => `<tr><th scope="row">${h.esc(n)}</th><td class="${ws[i] > aim[i] * 1.5 ? "is-no" : ""}">${ws[i]}</td><td>≈${aim[i]}</td></tr>`).join("");
      const low = S.map(([q]) => v[q] || "").join("\n").toLowerCase().replace(/’/g, "'"), found = CL.filter((c) => low.includes(c));
      const tips = found.map((c) => `Жалпы тіркес: «${c}». Оның орнына нақты оқиға не дәлел жаз.`);
      if (CYR.test(low)) tips.push("Кириллица бар: хат ағылшынша болсын.");
      root.querySelector("[data-c]").innerHTML = tips.map((x) => `<li>${h.esc(x)}</li>`).join("");
      const big = ws.map((w, i) => w / aim[i]).reduce((a, x, i, all) => (x > all[a] ? i : a), 0), gap = ws.findIndex((w) => w < 20), thin = ws.map((w, i) => w / aim[i]).reduce((a, x, i, all) => (x < all[a] ? i : a), 0);
      root.querySelector("[data-n]").textContent = !tot ? "Бірінші өрістен баста: сені осы салаға әкелген бір оқиғаны үш сөйлеммен жаз. Дайын хатты «Мысалды толтыру» батырмасымен көр."
        : tot > lim ? `Артық сөз: ${h.fmt(tot - lim)}. Бағдардан ең көп асқаны: «${S[big][1]}». Содан қысқарт.` : gap >= 0 ? `Бөлім кемінде 20 сөзбен саналады. Келесі толтыратының: «${S[gap][1]}».`
          : ws[thin] < aim[thin] * 0.6 ? `Алты бөлім де бар. Бағдарға жетуге ең көп керегі: «${S[thin][1]}». Соған бір нақты мысал қос.` : ws[big] > aim[big] * 1.5 ? `Алты бөлім де бар, бірақ «${S[big][1]}» бағдардан әлдеқайда ұзын.` : `Алты бөлім де бар, шекке дейін қалған сөз: ${h.fmt(lim - tot)}. Енді дауыстап оқып, сүрінген сөйлеміңді түзет.`;
      root.querySelector("[data-o]").textContent = md(v);
      tell(); smp.show(v);
      if (smp.keep()) h.put("sop", { ...v, filled, words: tot });
      tried({ v, lim, tot, filled, found, ws: Object.fromEntries(S.map(([q], i) => [q, ws[i]])) });
    };
    const smp = sampler(root, h, EX, draw);
    root.addEventListener("input", draw);
    h.copyBtn(root.querySelector("[data-copy]"), () => md(h.readForm(root)));
    h.copyBtn(root.querySelector("[data-plain]"), () => plain(h.readForm(root)));
    draw();
  };

  // ================================================================ 12. Ағылшынша сұхбат тренажері
  T.iv = (root, h) => {
    const Q = h.DATA.q || [], logOf = () => { const l = h.get("iv", []); return (Array.isArray(l) ? l : []).filter((r) => r && Q[r.q] && r.r >= 1 && r.r <= 5); };
    root.innerHTML = `<p><button type="button" class="btn gold" data-get>Сұрақ алу</button> <button type="button" class="btn secondary" data-again hidden>Соңғы сұрақты қайталау</button></p>
      <p class="mk-note" data-tip>Алғашқы сұрақ шамамен мынадай болады: <span lang="en">${h.esc((Q[0] || [""])[0])}</span> Батырманы бассаң, екі минуттық таймер қосылады.</p>
      <div class="mk-ivq" data-box hidden><p class="mk-pitch" lang="en" data-q aria-live="polite"></p><p class="mk-big" data-time aria-live="off"></p>
        <p><button type="button" class="btn secondary" data-done>Жауап бердім</button></p>
        <div data-rate hidden><p class="mk-note" data-hint aria-live="polite"></p><fieldset class="mk-zs"><legend>Жауабыңды бағала: 1 - сөз таппадым, 5 - еркін айттым</legend>${[1, 2, 3, 4, 5].map((n) => `<label><input type="radio" name="ivr" value="${n}"> ${n}</label>`).join("")}</fieldset>
        <p><button type="button" class="btn gold" data-save>Сақтау</button> <span data-need aria-live="polite" style="color:var(--bad)"></span></p></div></div>
      <p class="mk-score" data-s aria-live="polite"></p><p class="mk-note" data-n aria-live="polite"></p>`;
    let cur = -1, timer = null, from = 0, took = 0;
    const stop = () => { if (timer) clearInterval(timer); timer = null; };
    const tried = h.tries(root, "iv", [
      ["Бір сұраққа қатарынан екі рет жауап бер де, екіншісіне жоғарырақ баға қой.", (x) => x.length > 1 && x[0].q === x[1].q && x[0].r > x[1].r, "Екінші айтқанда ойды іздемейсің, тек сөзін түзейсің. Сол себепті қиын сұрақты бір күнде екі рет айтқан тиімді."],
      ["Орташа бағаң 3-тен жоғары болсын, араларында адал қойылған 1 не 2 де тұрсын.", (x) => x.length > 1 && x.some((r) => r.r <= 2) && x.reduce((s, r) => s + r.r, 0) / x.length > 3, "Төмен баға - жаза емес, белгі: жаңа сұрақтар біткенде құрал дәл сол сұрақтан бастайды."],
    ]);
    const sum = () => {
      const log = logOf(), s = root.querySelector("[data-s]"), note = root.querySelector("[data-n]");
      root.querySelector("[data-again]").hidden = !log.length; root.querySelector("[data-tip]").hidden = !!log.length || cur >= 0;
      if (!log.length) { s.textContent = "Әзірге жаттығу жоқ. Мақсат - бес жаттығу."; note.textContent = ""; return; }
      const avg = log.reduce((a, r) => a + r.r, 0) / log.length, last = {};
      s.innerHTML = `<b>${log.length}</b> жаттығу · орташа баға <b>${dec(avg)}</b>${log.length >= 5 ? " · Бес жаттығу бар ✓" : ` · тағы ${5 - log.length}`}`;
      log.forEach((r) => { if (!(r.q in last)) last[r.q] = r.r; });
      const weak = Object.keys(last).sort((a, b) => last[a] - last[b])[0];
      note.innerHTML = last[weak] >= 4 ? "Соңғы бағаларың жақсы. Енді бір жауабыңды жазып алып тыңда не біреуге айтып бер." : `Қайта оралатын сұрақ: <span lang="en">«${h.esc(Q[weak][0])}»</span> Соңғы бағасы ${last[weak]}: алдымен үш тірек сөзін қағазға жаз.`;
    };
    const pick = () => {
      const last = {};
      logOf().forEach((r) => { if (!(r.q in last)) last[r.q] = r.r; });
      const fresh = Q.map((_, i) => i).filter((i) => !(i in last) && i !== cur);
      if (fresh.length) return fresh[Math.floor(Math.random() * fresh.length)];
      return Object.keys(last).map(Number).filter((i) => i !== cur).sort((a, b) => last[a] - last[b])[0] || 0;
    };
    const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`, spent = () => Math.floor((Date.now() - from) / 1000);
    const ask = (i) => {
      stop(); cur = i; from = Date.now(); took = 0;
      root.querySelector("[data-tip]").hidden = true; root.querySelector("[data-box]").hidden = false; root.querySelector("[data-rate]").hidden = true; root.querySelector("[data-done]").hidden = false; root.querySelector("[data-need]").textContent = "";
      root.querySelector("[data-q]").textContent = Q[cur][0];
      root.querySelectorAll("[name=ivr]").forEach((r) => { r.checked = false; });
      // уақыт сағаттан есептеледі: басқа қойындыға өтсе де, таймер кешікпейді
      const tick = () => { const left = Math.max(0, 120 - spent()); root.querySelector("[data-time]").textContent = left ? mmss(left) : "0:00 Уақыт бітті: ойыңды бір сөйлеммен аяқта."; if (!left) stop(); };
      tick(); if (!timer) timer = setInterval(tick, 500);
    };
    root.querySelector("[data-get]").addEventListener("click", () => ask(pick()));
    root.querySelector("[data-again]").addEventListener("click", () => { const l = logOf(); if (l.length) ask(l[0].q); });
    root.querySelector("[data-done]").addEventListener("click", () => {
      stop(); took = spent(); root.querySelector("[data-rate]").hidden = false; root.querySelector("[data-done]").hidden = true;
      root.querySelector("[data-time]").textContent = `Кеткен уақыт: ${mmss(took)}`;
      root.querySelector("[data-hint]").textContent = `Жақсы жауапта: ${Q[cur][1]}${took < 20 ? " Бұл тым қысқа болды: бағасын сақта да, «Соңғы сұрақты қайталау» батырмасымен толық айтып көр." : took > 120 ? " Екі минуттан асты: нәтижеден баста, кіріспені қысқарт." : ""}`;
      root.querySelector("[name=ivr]").focus({ preventScroll: true });
    });
    root.querySelector("[data-save]").addEventListener("click", () => {
      const r = root.querySelector("[name=ivr]:checked"); if (cur < 0) return;
      if (!r) { root.querySelector("[data-need]").textContent = "Алдымен бағаңды таңда."; root.querySelector("[name=ivr]").focus(); return; }
      const arr = logOf();
      arr.unshift({ q: cur, r: +r.value, d: h.today(), t: took });
      h.put("iv", arr.slice(0, 300));
      root.querySelector("[data-box]").hidden = true; sum();
      root.querySelector("[data-get]").focus();
      tried(arr);
    });
    sum();
  };

  // ================================================================ «Әлемдік нарыққа дайын пакет»
  // Дәл сол күйінде қалған мысал пакетке есептелмейді: пакетте оқушының өз жұмысы тұрсын
  window.AO17SkillPack = Object.assign(window.AO17SkillPack || {}, {
    resume: (s) => ((s.resume || {}).score || 0) >= 7 && tidy(s.resume.cv) !== tidy(SAMPLE_CV),
    headline: (s) => !!(s.headline || {}).ok && !same(s.headline, HEAD_EX),
    proposal: (s) => ((s.proposal || {}).score || 0) >= 5 && !same(s.proposal, PROP_EX),
    usd: (s) => ((s.usd || {}).rate || 0) > 0 && !sameUsd(s.usd),
    contract: (s) => ((s.contract || {}).score || 0) >= 8,
    iv: (s) => Array.isArray(s.iv) && s.iv.length >= 5,
  });
  window.AO17Global = { overlap, offMin, article };   // тесттер үшін
})();
