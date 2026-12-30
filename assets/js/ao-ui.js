/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
// AO17 жабық платформаның беттері: кіру/тіркелу (login.html), мұғалім панелі (admin.html), Super Admin басқару орталығы (control.html), оқушы кабинеті (student.html).
// Барлық шектеу серверде (RLS, ao_* функциялары). Мұндағы тексерулер тек интерфейс үшін.
(function () {
  const AO = window.AO;
  const page = document.querySelector(".ao-page");
  if (!AO || !page) return;
  const kind = page.dataset.ao;
  const $ = (s, el) => (el || document).querySelector(s);
  const MIGR = "Бұл мүмкіндікке дерекқорды жаңарту керек: supabase/platform.sql (docs/PLATFORM.md).";
  const migr = (e) => /does not exist|could not find|schema cache|PGRST20[02]/i.test(String((e && (e.message || e.details || e.code)) || e));
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  // Clickjacking-тен қорғаныс: GitHub Pages frame-ancestors / X-Frame-Options тақырыбын қоя алмайды, ал <meta> CSP-де (tools/build.py)
  // frame-ancestors жұмыс істемейді. Бет басқа беттің iframe-інде ашылса, панель мүлде салынбайды: басатын батырма жоқ.
  if (window.top !== window.self) {
    page.innerHTML = '<p class="ao-msg bad" role="alert">Бұл бетті басқа сайттың ішінде ашуға болмайды. <a target="_top">Бөлек ашу</a></p>';
    page.querySelector("a").href = location.href;
    return;
  }
  const ROOT = AO.CFG && document.querySelector('script[src$="assets/js/ao-ui.js"]') ? document.querySelector('script[src$="assets/js/ao-ui.js"]').src.replace(/assets\/js\/ao-ui\.js.*$/, "") : new URL(".", location.href).href;
  const qs = new URLSearchParams(location.search);
  const COURSES = { x: "CS50x · Информатикаға кіріспе", python: "CS50P · Python", sql: "CS50 SQL", ai: "CS50 AI", web: "CS50 Web", cpp: "C++", java: "Java", en: "English A0-C1", math: "Математика", tools: "Жаттығу, ойын, емтихан", projects: "Жобалар", academy: "AO17 CS Universe", teach: "Мұғалімге: сабақ жоспарлары" };
  const cname = (c) => COURSES[c] || c;
  // Жеке рұқсат (supabase/platform.sql: ao_access_grants): негізі және қазіргі күйі
  const SOURCES = { purchase: "Сатып алу", trial: "Сынақ мерзімі", scholarship: "Грант", subscription: "Жазылым", bundle: "Пакет", manual: "Қолмен" };
  const accessState = (a, now) => (a.status === "revoked" ? ["revoked", "Жабылды"] : a.status === "suspended" ? ["revoked", "Тоқтатылды"]
    : Date.parse(a.starts_at) > now ? ["pending", "Әлі басталмады"] : a.expires_at && Date.parse(a.expires_at) <= now ? ["overdue", "Мерзімі бітті"] : ["done", "Ашық"]);
  // Күн қолмен пішімделеді: Chromium-ның ICU дерегінде қазақша ай атаулары жоқ, toLocaleString("kk-KZ") «2026 M12 23» береді.
  // Пішім - CLDR kk (Firefox/Safari да осылай көрсетеді): «2026 ж. 04 қаз., 23:59»; кестеде қысқа «04.10.2026».
  const MON = ["қаң.", "ақп.", "нау.", "сәу.", "мам.", "мау.", "шіл.", "там.", "қыр.", "қаз.", "қар.", "жел."];
  const p2 = (n) => String(n).padStart(2, "0");
  const fmt = (t) => { if (!t) return "-"; const d = new Date(t); return `${d.getFullYear()} ж. ${p2(d.getDate())} ${MON[d.getMonth()]}, ${p2(d.getHours())}:${p2(d.getMinutes())}`; };
  const dc = (x) => String(x == null ? "" : x).replace(".", ",");   // оқырманға шығатын бөлшек: үтірмен
  const day = (t) => { const d = new Date(t); return `${p2(d.getDate())}.${p2(d.getMonth() + 1)}.${d.getFullYear()}`; };
  const ago = (t) => {
    if (!t) return "әлі жоқ";
    const s = Math.max(0, (Date.now() - new Date(t).getTime()) / 1000);
    return s < 60 ? "жаңа ғана" : s < 3600 ? Math.floor(s / 60) + " мин бұрын" : s < 86400 ? Math.floor(s / 3600) + " сағ бұрын" : Math.floor(s / 86400) + " күн бұрын";
  };
  // datetime-local ⇄ ISO (пайдаланушының жергілікті уақыты)
  const toLocal = (iso) => { if (!iso) return ""; const d = new Date(iso); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };
  const fromLocal = (v) => (v ? new Date(v).toISOString() : null);
  function msg(el, text, bad) { el.textContent = text || ""; el.classList.toggle("bad", !!bad); }
  // CSV (Excel): BOM, «;», формула болып оқылмасын (=, +, -, @ алдында тырнақша)
  const csvCell = (v) => { let s = String(v == null ? "" : v); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return /[";\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  function saveCsv(name, rows) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\ufeff" + rows.map((r) => r.map(csvCell).join(";")).join("\r\n") + "\r\n"], { type: "text/csv;charset=utf-8" }));
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 0);
  }
  async function copy(text, btn) {
    try { await navigator.clipboard.writeText(text); } catch (e) { const t = document.createElement("textarea"); t.value = text; document.body.appendChild(t); t.select(); document.execCommand("copy"); t.remove(); }
    if (btn) { const o = btn.textContent; btn.textContent = "Көшірілді ✓"; setTimeout(() => (btn.textContent = o), 1500); }
  }
  const nextUrl = () => { const n = qs.get("next"); return n && /^[a-z0-9_./?=&%#-]+$/i.test(n) && !n.startsWith("//") && !/^[a-z]+:/i.test(n) ? ROOT + n : null; };

  // ======================================================================== кіру / тіркелу
  function renderLogin() {
    page.innerHTML = `
      <div class="ao-card ao-auth">
        <div class="ao-tabs" role="tablist">
          <button type="button" role="tab" data-tab="in" aria-selected="true">Кіру</button>
          <button type="button" role="tab" data-tab="up" aria-selected="false">Тіркелу</button>
          <button type="button" role="tab" data-tab="forgot" aria-selected="false">Құпиясөзді ұмыттым</button>
        </div>
        <form class="ao-form" data-form="in">
          <label>Email не логин<input name="login" autocomplete="username" required></label>
          <label>Құпиясөз<input name="pw" type="password" autocomplete="current-password" required></label>
          <button class="btn gold" type="submit">Кіру</button>
        </form>
        <form class="ao-form" data-form="up" hidden>
          <label>Аты-жөні<input name="name" autocomplete="name" maxlength="80" required></label>
          <label>Email<input name="email" type="email" autocomplete="email" required></label>
          <label>Құпиясөз <small>(кемінде 10 таңба)</small><input name="pw" type="password" autocomplete="new-password" minlength="10" required></label>
          <label>Құпиясөз тағы бір рет<input name="pw2" type="password" autocomplete="new-password" minlength="10" required></label>
          <button class="btn gold" type="submit">Аккаунт ашу</button>
        </form>
        <form class="ao-form" data-form="forgot" hidden>
          <label>Тіркелген email<input name="email" type="email" autocomplete="email" required></label>
          <button class="btn gold" type="submit">Қалпына келтіру хатын жіберу</button>
        </form>
        <form class="ao-form" data-form="reset" hidden>
          <p>Аккаунтқа жаңа құпиясөз керек.</p>
          <label>Жаңа құпиясөз<input name="pw" type="password" autocomplete="new-password" minlength="10" required></label>
          <label>Жаңа құпиясөз тағы бір рет<input name="pw2" type="password" autocomplete="new-password" minlength="10" required></label>
          <button class="btn gold" type="submit">Сақтау</button>
        </form>
        <p class="ao-msg" role="status" aria-live="polite"></p>
      </div>`;
    const out = $(".ao-msg", page);
    const show = (t) => {
      page.querySelectorAll("[data-tab]").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tab === t)));
      page.querySelectorAll("[data-form]").forEach((f) => (f.hidden = f.dataset.form !== t));
      msg(out, "");
    };
    page.querySelectorAll("[data-tab]").forEach((b) => b.addEventListener("click", () => show(b.dataset.tab)));
    if (qs.get("invite") || qs.get("join")) show("up");

    const done = async (prof) => {
      if (prof && (prof.role === "admin" || prof.role === "teacher")) return (location.href = ROOT + "admin.html");
      const keep = qs.get("invite") ? "?invite=" + encodeURIComponent(qs.get("invite")) : "";
      location.href = nextUrl() || ROOT + "student.html" + keep;
    };
    $('[data-form="in"]', page).addEventListener("submit", async (e) => {
      e.preventDefault();
      const f = e.target; msg(out, "Тексерілуде…");
      try { await done(await AO.signIn(f.login.value, f.pw.value)); } catch (err) { msg(out, AO.human(err), true); }
    });
    $('[data-form="up"]', page).addEventListener("submit", async (e) => {
      e.preventDefault();
      const f = e.target;
      if (f.pw.value !== f.pw2.value) return msg(out, "Құпиясөздер сәйкес емес", true);
      msg(out, "Аккаунт ашылуда…");
      try {
        const r = await AO.signUp(f.email.value, f.pw.value, f.name.value);
        if (r.session) return done(await AO.me());
        msg(out, "Дайын! " + f.email.value + " поштасына растау хаты жіберілді. Хаттағы сілтеме ашылған соң осы жерден кіруге болады.");
        f.reset();
      } catch (err) { msg(out, AO.human(err), true); }
    });
    $('[data-form="forgot"]', page).addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        const c = await AO.client();
        const { error } = await c.auth.resetPasswordForEmail(e.target.email.value.trim(), { redirectTo: ROOT + "login.html?reset=1" });
        if (error) throw error;
        msg(out, "Email тіркелген болса, хат жіберілді: поштаны тексеру керек.");
      } catch (err) { msg(out, AO.human(err), true); }
    });
    $('[data-form="reset"]', page).addEventListener("submit", async (e) => {
      e.preventDefault();
      const f = e.target;
      if (f.pw.value !== f.pw2.value) return msg(out, "Құпиясөздер сәйкес емес", true);
      try {
        const c = await AO.client();
        const { error } = await c.auth.updateUser({ password: f.pw.value });
        if (error) throw error;
        await AO.rpc("ao_password_changed").catch(() => {});
        await done(await AO.me());
      } catch (err) { msg(out, AO.human(err), true); }
    });
    AO.client().then((c) => c.auth.onAuthStateChange((ev) => { if (ev === "PASSWORD_RECOVERY") show("reset"); }));
    if (qs.get("reset")) show("reset");
    else AO.me().then((p) => { if (p) done(p); }).catch(() => {});
  }

  // ======================================================================== жалпы: кіру тексеруі
  async function requireUser() {
    let p = null;
    try { p = await AO.me(); } catch (e) {}
    if (!p) { location.href = ROOT + "login.html?next=" + encodeURIComponent(location.pathname.split("/").pop() + location.search); return null; }
    return p;
  }
  function header(p, title) {
    return `<div class="ao-top"><div><h1>${esc(title)}</h1><p class="ao-who">${esc(p.display_name || p.email)}${p.role === "admin" ? ' · <b>Super Admin</b>' : p.role === "teacher" ? ' · <b>Мұғалім</b>' : ""}</p></div>
      <button class="btn ghost" type="button" data-act="logout">Шығу</button></div>`;
  }
  function bindLogout() {
    page.querySelectorAll('[data-act="logout"]').forEach((b) => b.addEventListener("click", async () => { await AO.signOut(); location.href = ROOT + "login.html"; }));
  }
  function renderPasswordChange(p, after) {
    page.innerHTML = header(p, "Құпиясөзді ауыстыру") + `
      <div class="ao-card"><p>Бұл - алғашқы кіру. Уақытша құпиясөздің орнына тек аккаунт иесі білетін жаңа құпиясөз керек (кемінде 12 таңба: әріп, сан, белгі).</p>
      <form class="ao-form" data-form="chg">
        <label>Жаңа құпиясөз<input name="pw" type="password" autocomplete="new-password" minlength="12" required></label>
        <label>Қайталаңыз<input name="pw2" type="password" autocomplete="new-password" minlength="12" required></label>
        <button class="btn gold" type="submit">Сақтау</button>
      </form><p class="ao-msg" role="status" aria-live="polite"></p></div>`;
    bindLogout();
    const out = $(".ao-msg", page);
    $('[data-form="chg"]', page).addEventListener("submit", async (e) => {
      e.preventDefault();
      const f = e.target;
      if (f.pw.value !== f.pw2.value) return msg(out, "Құпиясөздер сәйкес емес", true);
      if (!/[A-Za-z]/.test(f.pw.value) || !/\d/.test(f.pw.value)) return msg(out, "Әріп пен сан болуы керек", true);
      try {
        const c = await AO.client();
        const { error } = await c.auth.updateUser({ password: f.pw.value });
        if (error) throw error;
        await AO.rpc("ao_password_changed");
        p.must_change_password = false;
        after();
      } catch (err) { msg(out, AO.human(err), true); }
    });
  }

  // ======================================================================== Super Admin панелі
  const A = { classes: [], pages: [], cur: null, tab: "content", open: new Set() };   // open: ашық тұрған курс/топ (қайта сызғанда сақталады)
  // ======================================================================== Super Admin: екі факторлы кіру (MFA)
  // Әкімші аутентификатор қосқан болса, дерекқор (ao_mfa_ok) кодсыз сессияға әкімші құқығын бермейді.
  // Бет осы күйді алдын ала көріп, кодты сұрайды. true - жалғастыра беру, false - код формасы көрсетілді.
  async function mfaGate(p, again) {
    if ((p.role !== "admin" && p.role !== "teacher") || !AO.mfaState) return true;
    let st;
    try { st = await AO.mfaState(); } catch (e) { return true; }   // тексеру сәтсіз болса да, құқықты бәрібір дерекқор шешеді
    if (st.nextLevel !== "aal2" || st.currentLevel === "aal2") return true;
    page.innerHTML = header(p, "Екі факторлы кіру") + `<div class="ao-card ct-mfa">
      <p>${p.role === "admin" ? "Super Admin" : "Мұғалім"} аккаунтына кіру үшін аутентификатор қосымшасындағы (Google Authenticator, Microsoft Authenticator, 1Password т.б.) 6 таңбалы кодты енгізіңіз.</p>
      <form data-form="mfa"><label>Код<input name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9 ]{6,7}" maxlength="7" required></label>
      <button class="btn gold" type="submit">Растау</button></form><p class="ao-msg" role="status" aria-live="polite" data-mmsg></p>
      <p class="ao-hint">Телефон жоғалса: Supabase → Authentication → Users → сіздің аккаунт → факторды өшіру (тек жоба иесі).</p></div>`;
    bindLogout();
    const f = $('[data-form="mfa"]', page), m = $("[data-mmsg]", page);
    f.code.focus();
    f.addEventListener("submit", async (e) => {
      e.preventDefault();
      const b = $("button", f); b.disabled = true; msg(m, "Тексерілуде…");
      try {
        const fac = (await AO.mfaFactors()).find((x) => x.status === "verified" && x.factor_type === "totp");
        if (!fac) throw new Error("Аутентификатор табылмады");
        await AO.mfaVerify(fac.id, f.code.value);
        again();
      } catch (err) { msg(m, AO.human(err), true); b.disabled = false; f.code.select(); }
    });
    return false;
  }

  // ======================================================================== екі факторлы қорғанысты қосу ұсынысы (Super Admin мен мұғалім)
  // Аутентификатор әлі қосылмаса - ұсыныс және қосу (QR не кілт, сосын бір код). Мұғалім ұсынысты 30 күнге жасыра алады,
  // Super Admin үшін ол әрдайым көрінеді (бүкіл платформаның кілті).
  const MFA_LATER = "ao17:mfa-later";
  async function mfaOffer(box, p) {
    if (!box || !AO.mfaState) return;
    let st; try { st = await AO.mfaState(); } catch (e) { return; }
    if (st.nextLevel === "aal2") return;
    const admin = p.role === "admin";
    if (!admin) { try { if (+localStorage.getItem(MFA_LATER) > Date.now()) return; } catch (e) { /* localStorage жоқ */ } }
    box.hidden = false;
    box.innerHTML = `<h2>Екі факторлы қорғаныс қосылмаған</h2>
      <p>${admin ? "Құпиясөз біреуге белгілі болса, ол бүкіл платформаны басқара алады. Аутентификатор қосылғаннан кейін Super Admin құқығы тек телефондағы кодпен ашылады."
        : "Құпиясөз біреуге белгілі болса, ол сіздің сыныптарыңызды, оқушылардың бағаларын және тест банкін өзгерте алады. Аутентификатор қосылғаннан кейін мұғалім құқығы тек телефондағы кодпен ашылады."}</p>
      <p><button class="btn gold" type="button" data-mfa-start>Қосу</button>${admin ? "" : ' <button class="btn ghost" type="button" data-mfa-later>Кейінірек</button>'}</p><p class="ao-msg" role="status" aria-live="polite" data-mfa-msg></p>`;
    const mm = $("[data-mfa-msg]", box), later = $("[data-mfa-later]", box);
    if (later) later.addEventListener("click", () => {
      try { localStorage.setItem(MFA_LATER, String(Date.now() + 30 * 86400000)); } catch (e) { /* бос */ }
      box.hidden = true; box.innerHTML = "";
    });
    $("[data-mfa-start]", box).addEventListener("click", async (e) => {
      e.target.disabled = true; msg(mm, "Дайындалуда…");
      let en;
      try { en = await AO.mfaEnroll(); } catch (err) { msg(mm, AO.human(err), true); e.target.disabled = false; return; }
      // SVG-дегі «#» сияқты таңбалар data-сілтемені үзбес үшін кодталады
      const qr = String((en.totp && en.totp.qr_code) || "").replace(/^(data:image\/svg\+xml;utf-8,)(<[\s\S]*)$/, (_, a, b) => a + encodeURIComponent(b));
      box.innerHTML = `<h2>Аутентификаторды қосу</h2>
        <ol class="ct-steps"><li>Қосымшада «+» басып, QR кодты сканерлеңіз. Сканерлей алмасаңыз, кілтті қолмен енгізіңіз.</li><li>Қосымша көрсеткен 6 таңбалы кодты жазып, «Растау» басыңыз.</li></ol>
        ${/^data:image\//.test(qr) ? `<img class="ct-qr" src="${esc(qr)}" alt="Аутентификаторға арналған QR код" width="180" height="180">` : ""}
        <p class="ct-secret">Кілт: <code>${esc((en.totp && en.totp.secret) || "")}</code></p>
        <form data-form="mfa-enroll"><label>Код<input name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9 ]{6,7}" maxlength="7" required></label>
        <button class="btn gold" type="submit">Растау</button></form><p class="ao-msg" role="status" aria-live="polite" data-mfa-msg></p>`;
      const f = $('[data-form="mfa-enroll"]', box), m2 = $("[data-mfa-msg]", box);
      f.code.focus();
      f.addEventListener("submit", async (ev) => {
        ev.preventDefault();
        const b = $("button", f); b.disabled = true;
        try {
          await AO.mfaVerify(en.id, f.code.value);
          try { localStorage.removeItem(MFA_LATER); } catch (e2) { /* бос */ }
          box.innerHTML = '<p class="ao-msg">Екі факторлы қорғаныс қосылды ✓ Келесі кіргенде телефондағы код сұралады.</p>';
        } catch (err) { msg(m2, AO.human(err), true); b.disabled = false; f.code.select(); }
      });
    });
  }

  async function renderAdmin() {
    const p = await requireUser(); if (!p) return;
    if (p.role !== "admin" && p.role !== "teacher") { page.innerHTML = header(p, "Рұқсат жоқ") + '<div class="ao-card"><p>Бұл бет мұғалім мен Super Admin үшін. Мұғалім аккаунтын Super Admin береді. Оқушының орны - <a href="student.html">Мектеп кабинеті</a>.</p></div>'; bindLogout(); return; }
    if (p.must_change_password) return renderPasswordChange(p, renderAdmin);
    if (!(await mfaGate(p, renderAdmin))) return;
    page.innerHTML = header(p, "Мұғалім панелі") + `
      ${p.role === "teacher" ? '<section class="ao-card ct-mfa" data-mfa hidden></section>' : ""}
      ${p.role === "admin" ? '<p class="ct-link"><a class="btn gold" href="control.html">Басқару орталығы</a> <span class="ao-hint">пайдаланушылар, бұғаттау, сессиялар, аудит журналы, аналитика</span></p>' : ""}
      <div class="ao-admin">
        <aside class="ao-card ao-classes">
          <h2>Сыныптар</h2>
          <form class="ao-inline" data-form="new"><input name="title" placeholder="Мысалы, Python 2026" maxlength="80" required aria-label="Жаңа сынып атауы"><button class="btn gold" type="submit">Ашу</button></form>
          <ul class="ao-list" data-list="classes"></ul>
          <p class="qz-banklink"><button class="btn" type="button" data-bank>Тест банкі</button> <span class="ao-hint">өз тесттеріңізді құру және өңдеу</span></p>
          ${p.role === "admin" ? `<div class="ao-teachers">
            <h2>Мұғалімдер</h2>
            <p class="ao-hint">Мұғалім алдымен өзі тіркеледі, сосын осында оның email-ін енгізесіз. Мұғалім тек өзі ашқан сыныптарды көреді.</p>
            <form class="ao-inline" data-form="teacher"><input name="email" type="email" placeholder="мұғалімнің email-і" required aria-label="Мұғалімнің email-і"><button class="btn" type="submit">Мұғалім ету</button></form>
            <ul class="ao-list" data-list="teachers"></ul>
          </div>` : ""}
        </aside>
        <section class="ao-card ao-detail" data-detail><p class="ao-empty">Сол жақтан сынып таңдаңыз не жаңасын ашыңыз.</p></section>
      </div><p class="ao-msg" role="status" aria-live="polite" data-gmsg></p>
      ${p.role === "admin" ? `<section class="ao-card ao-access" aria-labelledby="ao-acc-h">
        <h2 id="ao-acc-h">Жеке рұқсат</h2>
        <p class="ao-hint">Курсты сынып арқылы емес, бір оқушыға ашу: сатып алу, сынақ мерзімі, грант. Оқушы алдымен өзі тіркеледі. Әр ашу мен жабу аудит журналына жазылады.</p>
        <form class="ao-access-form" data-form="access">
          <label>Оқушының email-і<input name="email" type="email" required autocomplete="off"></label>
          <label>Курс<select name="course" required></select></label>
          <label>Негізі<select name="source">${Object.entries(SOURCES).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join("")}</select></label>
          <label>Мерзімі<select name="days"><option value="7">7 күн</option><option value="30" selected>30 күн</option><option value="90">90 күн</option><option value="180">180 күн</option><option value="365">1 жыл</option><option value="">Мерзімсіз</option></select></label>
          <label class="ao-wide">Себебі (мысалы, төлемнің нөмірі)<input name="reason" maxlength="300"></label>
          <button class="btn" type="submit">Рұқсат ашу</button>
        </form>
        <form class="ao-inline" data-form="access-find"><input name="q" type="search" placeholder="email бойынша іздеу" aria-label="Рұқсатты email бойынша іздеу"><button class="btn ghost" type="submit">Іздеу</button></form>
        <div data-access-list><p class="ao-empty">Жүктелуде…</p></div>
      </section>` : ""}`;
    bindLogout();
    $("[data-bank]", page).addEventListener("click", () => openBank());
    if (p.role === "admin") bindTeachers();
    $('[data-form="new"]', page).addEventListener("submit", async (e) => {
      e.preventDefault();
      try { const r = await AO.rpc("ao_admin_class_create", { p_title: e.target.title.value }); e.target.reset(); A.cur = r.id; await loadClasses(); }
      catch (err) { msg($("[data-gmsg]", page), AO.human(err), true); }
    });
    const c = await AO.client();
    const { data: pages } = await c.from("ao_pages").select("path,course,kind,title,sort").order("course").order("sort").order("path");
    A.pages = pages || [];
    await loadClasses();
    if (p.role === "admin") bindAccess();
    else mfaOffer($("[data-mfa]", page), p);
  }

  // ---------- Super Admin: жеке рұқсат (ao_admin_grant_access, ao_admin_revoke_access, ao_admin_access_list) ----------
  function bindAccess() {
    const f = $('[data-form="access"]', page), find = $('[data-form="access-find"]', page), box = $("[data-access-list]", page), gm = $("[data-gmsg]", page);
    if (!f) return;
    const courses = [...new Set(A.pages.map((x) => x.course))].filter((cid) => cid !== "teach").sort((a, b) => cname(a).localeCompare(cname(b)));
    f.course.innerHTML = courses.map((cid) => `<option value="${esc(cid)}">${esc(cname(cid))}</option>`).join("");
    const load = async () => {
      let rows;
      try { rows = (await AO.rpc("ao_admin_access_list", { p_email: find.q.value.trim() })) || []; } catch (err) { box.innerHTML = `<p class="ao-empty">${esc(migr(err) ? MIGR : AO.human(err))}</p>`; return; }
      const now = Date.now();
      box.innerHTML = rows.length ? `<div class="ao-table-wrap"><table class="ao-table ao-access-table"><thead><tr><th scope="col">Оқушы</th><th scope="col">Курс</th><th scope="col">Негізі</th><th scope="col">Мерзімі</th><th scope="col">Күйі</th><th scope="col"><span class="sr-only">Әрекет</span></th></tr></thead><tbody>
        ${rows.map((a) => { const [st, lb] = accessState(a, now); return `<tr data-gid="${a.id}"><td>${esc(a.display_name || a.email)}<small>${esc(a.email)}</small></td><td>${esc(cname(a.course))}</td>
          <td>${esc(SOURCES[a.source] || a.source)}${a.reason ? `<small>${esc(a.reason)}</small>` : ""}</td><td>${a.expires_at ? esc(fmt(a.expires_at)) : "мерзімсіз"}<small>ашқан: ${esc(a.granted_by || "-")}</small></td>
          <td><span class="ao-badge ${st}">${esc(lb)}</span></td><td>${a.status !== "revoked" ? `<button class="btn ghost danger" type="button" data-revoke="${a.id}">Жабу</button>` : ""}</td></tr>`; }).join("")}</tbody></table></div>`
        : '<p class="ao-empty">Әзірге жеке рұқсат жоқ.</p>';
      box.querySelectorAll("[data-revoke]").forEach((b) => b.addEventListener("click", async () => {
        const why = prompt("Рұқсатты жабу себебі (міндетті емес):", "");
        if (why === null) return;
        try { await AO.rpc("ao_admin_revoke_access", { p_id: +b.dataset.revoke, p_reason: why }); } catch (err) { return msg(gm, AO.human(err), true); }
        msg(gm, "Рұқсат жабылды ✓");
        load();
      }));
    };
    f.addEventListener("submit", async (e) => {
      e.preventDefault();
      const email = f.email.value.trim();
      try {
        await AO.rpc("ao_admin_grant_access", { p_email: email, p_course: f.course.value, p_source: f.source.value, p_days: f.days.value ? +f.days.value : null, p_reason: f.reason.value.trim() });
      } catch (err) {
        return msg(gm, /пайдаланушы жоқ/.test(String(err && err.message)) ? "Бұл email-мен тіркелген адам жоқ: алдымен оқушы өзі тіркелуі керек" : migr(err) ? MIGR : AO.human(err), true);
      }
      msg(gm, `${email}: «${cname(f.course.value)}» ашылды ✓`);
      f.email.value = ""; f.reason.value = "";
      load();
    });
    find.addEventListener("submit", (e) => { e.preventDefault(); load(); });
    load();
  }
  // ---------- мұғалімдер (тек Super Admin): тағайындау және мұғалімдікті алу ----------
  async function loadTeachers() {
    const ul = $('[data-list="teachers"]', page);
    if (!ul) return;
    let rows = [];
    try { rows = (await AO.rpc("ao_admin_teachers")) || []; } catch (err) { ul.innerHTML = `<li class="ao-empty">${esc(migr(err) ? MIGR : AO.human(err))}</li>`; return; }
    ul.innerHTML = rows.length ? rows.map((t) => `<li class="ao-teacher"><span><b>${esc(t.display_name || t.email)}</b><small>${esc(t.email)} · ${t.classes} сынып</small></span>
        <button class="btn ghost danger" type="button" data-unteach="${esc(t.email)}">Мұғалімдікті алу</button></li>`).join("")
      : '<li class="ao-empty">Әзірге мұғалім жоқ.</li>';
    ul.querySelectorAll("[data-unteach]").forEach((b) => b.addEventListener("click", async () => {
      if (!confirm(b.dataset.unteach + " мұғалімдігін аласыз ба? Оның сыныптары сақталады, бірақ оларды тек Super Admin басқарады.")) return;
      try { await AO.rpc("ao_admin_set_role", { p_email: b.dataset.unteach, p_role: "student" }); } catch (err) { return msg($("[data-gmsg]", page), AO.human(err), true); }
      msg($("[data-gmsg]", page), "Мұғалімдігі алынды ✓");
      loadTeachers();
    }));
  }
  function bindTeachers() {
    const f = $('[data-form="teacher"]', page);
    f.addEventListener("submit", async (e) => {
      e.preventDefault();
      const email = f.email.value.trim();
      try { await AO.rpc("ao_admin_set_role", { p_email: email, p_role: "teacher" }); } catch (err) {
        return msg($("[data-gmsg]", page), /пайдаланушы жоқ/.test(String(err && err.message)) ? "Бұл email-мен тіркелген адам жоқ: алдымен ол өзі тіркелуі керек" : AO.human(err), true);
      }
      f.reset();
      msg($("[data-gmsg]", page), email + " енді мұғалім ✓");
      loadTeachers();
    });
    loadTeachers();
  }

  async function loadClasses() {
    A.classes = (await AO.rpc("ao_admin_overview")) || [];
    const ul = $('[data-list="classes"]', page);
    ul.innerHTML = A.classes.length ? A.classes.map((k) => `<li><button type="button" data-class="${k.id}" aria-current="${k.id === A.cur}">
        <b>${esc(k.title)}</b><span>${k.members} оқушы · ${k.grants} ашық${k.archived ? " · мұрағат" : !k.join_open ? " · қосылу жабық" : ""}</span></button></li>`).join("")
      : '<li class="ao-empty">Әзірге сынып жоқ.</li>';
    ul.querySelectorAll("[data-class]").forEach((b) => b.addEventListener("click", () => { A.cur = b.dataset.class; loadClasses(); }));
    if (A.cur) renderClass(A.classes.find((k) => k.id === A.cur));
  }
  function renderClass(k) {
    const box = $("[data-detail]", page);
    if (!k) { box.innerHTML = '<p class="ao-empty">Сынып табылмады.</p>'; return; }
    const link = ROOT + "student.html?invite=" + k.invite_token;
    box.innerHTML = `
      <div class="ao-class-head">
        <h2>${esc(k.title)}</h2>
        <div class="ao-codes">
          <div><span>Қосылу коды</span><code class="ao-code">${esc(k.join_code)}</code><button class="btn ghost" type="button" data-copy="${esc(k.join_code)}">Көшіру</button></div>
          <div><span>Шақыру сілтемесі</span><code class="ao-link">${esc(link)}</code><button class="btn ghost" type="button" data-copy="${esc(link)}">Көшіру</button></div>
        </div>
      </div>
      <div class="ao-tabs" role="tablist">
        <button type="button" role="tab" data-t="content" aria-selected="${A.tab === "content"}">Ашылатын мазмұн</button>
        <button type="button" role="tab" data-t="assign" aria-selected="${A.tab === "assign"}">Тапсырмалар</button>
        <button type="button" role="tab" data-t="students" aria-selected="${A.tab === "students"}">Оқушылар (${k.members})</button>
        <button type="button" role="tab" data-t="tests" aria-selected="${A.tab === "tests"}">Тесттер</button>
        <button type="button" role="tab" data-t="notices" aria-selected="${A.tab === "notices"}">Хабарландыру</button>
        <button type="button" role="tab" data-t="results" aria-selected="${A.tab === "results"}">Нәтижелер</button>
        <button type="button" role="tab" data-t="journal" aria-selected="${A.tab === "journal"}">Академия журналы</button>
        <button type="button" role="tab" data-t="settings" aria-selected="${A.tab === "settings"}">Баптау</button>
      </div>
      <div data-pane></div><p class="ao-msg" role="status" aria-live="polite" data-cmsg></p>`;
    box.querySelectorAll("[data-copy]").forEach((b) => b.addEventListener("click", () => copy(b.dataset.copy, b)));
    box.querySelectorAll("[data-t]").forEach((b) => b.addEventListener("click", () => { A.tab = b.dataset.t; renderClass(k); }));
    ({ content: paneContent, assign: paneAssign, tests: paneTests, notices: paneNotices, students: paneStudents, results: paneResults, journal: paneJournal, settings: paneSettings })[A.tab](k, $("[data-pane]", box), $("[data-cmsg]", box));
  }

  // ---------- мазмұн: курс және бет деңгейі ----------
  async function paneContent(k, el, out) {
    el.innerHTML = '<p class="ao-empty">Жүктелуде…</p>';
    const c = await AO.client();
    const { data: grants, error } = await c.from("ao_grants").select("*").eq("class_id", k.id);
    if (error) return msg(out, AO.human(error), true);
    const g = {}; (grants || []).forEach((x) => (g[x.scope + ":" + x.target] = x));
    const byCourse = {};
    A.pages.forEach((p) => { if (p.course !== "teach") (byCourse[p.course] = byCourse[p.course] || []).push(p); });   // мұғалім жоспарлары оқушыға ашылмайды
    const G = window.AOGroups;
    const groupsOf = (cid) => (G ? G.group(cid, byCourse[cid], window.AO17_MODULES) : [{ key: "all", title: "Барлық бет", pages: byCourse[cid] }]);
    if (!A.pages.length) { el.innerHTML = '<p class="ao-empty">Мазмұн каталогы бос. Алдымен tools/gate.py --upload іске қосылуы керек (docs/PLATFORM.md).</p>'; return; }
    el.innerHTML = `<p class="ao-hint">Курсты ашсаңыз, оның барлық лекциясы мен тапсырмасы ашылады. Жеке бетті бөлек жабуға не ашуға болады (курстан басым). Мерзімді берсеңіз, сол уақыт аралығында ғана ашық.</p>` +
      Object.keys(byCourse).map((cid) => {
        const cg = g["course:" + cid];
        const st = cg ? (cg.open ? "open" : "closed") : "closed";
        return `<details class="ao-course" data-course="${esc(cid)}"${A.open.has("c|" + cid) ? " open" : ""}>
          <summary><b>${esc(cname(cid))}</b> <span class="ao-badge ${st}">${st === "open" ? "ашық" : "жабық"}</span> <small>${byCourse[cid].length} бет</small></summary>
          <div class="ao-grant" data-scope="course" data-target="${esc(cid)}">
            <label>Курс<select name="state"><option value="closed"${st === "closed" ? " selected" : ""}>Жабық</option><option value="open"${st === "open" ? " selected" : ""}>Ашық</option></select></label>
            <label>Ашылады<input type="datetime-local" name="from" value="${toLocal(cg && cg.opens_at)}"></label>
            <label>Жабылады<input type="datetime-local" name="to" value="${toLocal(cg && cg.closes_at)}"></label>
            <button class="btn" type="button" data-save>Сақтау</button>
          </div>
          <div class="ao-groups">${groupsOf(cid).map((gr, gi) => {
            const o = G ? G.overrides(gr.pages, g) : { open: 0, closed: 0 };
            const st = o.open || o.closed ? `ерекше: ${[o.open ? o.open + " ашық" : "", o.closed ? o.closed + " жабық" : ""].filter(Boolean).join(", ")}` : "курс бойынша";
            return `<details class="ao-group" data-group="${esc(gr.key)}"${A.open.has("g|" + cid + "|" + gr.key) ? " open" : ""}>
              <summary><b>${esc(gr.title)}</b><small>${gr.pages.length} бет · ${st}</small></summary>
              <div class="ao-group-acts"><label>Бүкіл топ<select data-gstate aria-label="${esc(gr.title)}: бүкіл топ"><option value="inherit">Курс бойынша</option><option value="open">Ашық</option><option value="closed">Жабық</option></select></label>
                <button class="btn ghost" type="button" data-gsave="${esc(cid)}|${gi}">Топқа қолдану</button></div>
              <ul class="ao-pages">${gr.pages.map((p) => {
                const pg = g["page:" + p.path];
                const v = pg ? (pg.open ? "open" : "closed") : "inherit";
                return `<li class="ao-grant" data-scope="page" data-target="${esc(p.path)}"><span title="${esc(p.path)}">${esc(p.title || p.path)}</span>
                  <select name="state" aria-label="${esc(p.title || p.path)}"><option value="inherit"${v === "inherit" ? " selected" : ""}>Курс бойынша</option><option value="open"${v === "open" ? " selected" : ""}>Ашық</option><option value="closed"${v === "closed" ? " selected" : ""}>Жабық</option></select></li>`;
              }).join("")}</ul></details>`;
          }).join("")}</div>
        </details>`;
      }).join("");
    async function save(row) {
      const scope = row.dataset.scope, target = row.dataset.target, state = row.querySelector('[name="state"]').value;
      try {
        if ((scope === "page" && state === "inherit") || (scope === "course" && state === "closed" && !row.querySelector('[name="from"]').value)) {
          const { error } = await c.from("ao_grants").delete().match({ class_id: k.id, scope, target });
          if (error) throw error;
        } else {
          const rec = { class_id: k.id, scope, target, open: state === "open", updated_at: new Date().toISOString() };
          if (scope === "course") { rec.opens_at = fromLocal(row.querySelector('[name="from"]').value); rec.closes_at = fromLocal(row.querySelector('[name="to"]').value); }
          const { error } = await c.from("ao_grants").upsert(rec, { onConflict: "class_id,scope,target" });
          if (error) throw error;
        }
        await loadClasses();
        msg($("[data-cmsg]", page), "Сақталды ✓ " + (scope === "course" ? cname(target) : target));
      } catch (err) { msg(out, AO.human(err), true); }
    }
    // Бүкіл топ (апта не бөлім) бір сұраныспен: «Курс бойынша» - беттердің ерекше жазбасы өшіріледі, әйтпесе бәріне бірдей жазба
    async function saveGroup(b) {
      const [cid, gi] = b.dataset.gsave.split("|"), gr = groupsOf(cid)[+gi];
      const state = b.closest(".ao-group-acts").querySelector("[data-gstate]").value, paths = gr.pages.map((p) => p.path);
      try {
        const r = state === "inherit"
          ? await c.from("ao_grants").delete().eq("class_id", k.id).eq("scope", "page").in("target", paths)
          : await c.from("ao_grants").upsert(paths.map((t) => ({ class_id: k.id, scope: "page", target: t, open: state === "open", updated_at: new Date().toISOString() })), { onConflict: "class_id,scope,target" });
        if (r.error) throw r.error;
        await loadClasses();
        msg($("[data-cmsg]", page), `Сақталды ✓ ${gr.title}: ${paths.length} бет`);
      } catch (err) { msg(out, AO.human(err), true); }
    }
    el.querySelectorAll("[data-gsave]").forEach((b) => b.addEventListener("click", () => saveGroup(b)));
    el.querySelectorAll("details.ao-course, details.ao-group").forEach((d) => d.addEventListener("toggle", () => {
      const key = d.classList.contains("ao-course") ? "c|" + d.dataset.course : "g|" + d.closest(".ao-course").dataset.course + "|" + d.dataset.group;
      if (d.open) A.open.add(key); else A.open.delete(key);
    }));
    el.querySelectorAll('.ao-grant[data-scope="page"] select').forEach((s) => s.addEventListener("change", () => save(s.closest(".ao-grant"))));
    el.querySelectorAll("[data-save]").forEach((b) => b.addEventListener("click", () => save(b.closest(".ao-grant"))));
  }

  // ---------- оқушылар: прогресс, тест нәтижесі, шығару ----------
  async function paneStudents(k, el, out) {
    el.innerHTML = '<p class="ao-empty">Жүктелуде…</p>';
    let rows;
    try { rows = (await AO.rpc("ao_admin_members", { p_class: k.id })) || []; } catch (err) { return msg(out, AO.human(err), true); }
    if (!rows.length) { el.innerHTML = '<p class="ao-empty">Әзірге оқушы жоқ. Қосылу кодын не шақыру сілтемесін беріңіз.</p>'; return; }
    const num = (v, d) => (typeof v === "number" && Number.isFinite(v) ? v : d);   // жиынтықты оқушының браузері жібереді: кестеге тек сан шығады
    el.innerHTML = `<div class="ao-table-wrap"><table class="ao-table"><thead><tr><th>Оқушы</th><th>Оқыған</th><th>Тапсырма</th><th>Тест, %</th><th>Емтихан</th><th>Соңғы белсенділік</th><th></th></tr></thead><tbody>
      ${rows.map((r, i) => { const s = r.summary || {}; return `<tr>
        <td><button class="ao-link-btn" type="button" data-open="${i}">${esc(r.display_name || r.email)}</button><small>${esc(r.email)}</small></td>
        <td>${num(s.read, 0)}</td><td>${num(s.tasks, 0)}</td><td>${num(s.quiz, "-")}</td><td>${num(s.exam, "-")}</td>
        <td title="${esc(fmt(r.updated_at))}">${ago(r.updated_at)}</td>
        <td><button class="btn ghost danger" type="button" data-rm="${esc(r.user_id)}">Шығару</button></td></tr>`; }).join("")}
      </tbody></table></div><div data-student></div>`;
    el.querySelectorAll("[data-open]").forEach((b) => b.addEventListener("click", () => studentDetail(rows[+b.dataset.open], $("[data-student]", el))));
    el.querySelectorAll("[data-rm]").forEach((b) => b.addEventListener("click", async () => {
      const r = rows.find((x) => x.user_id === b.dataset.rm);
      if (!confirm((r.display_name || r.email) + " оқушысын «" + k.title + "» сыныбынан шығарасыз ба? Оның прогресі сақталады, бірақ бұл сыныпқа ашылған мазмұн оған жабылады.")) return;
      const c = await AO.client();
      const { error } = await c.from("ao_members").delete().match({ class_id: k.id, user_id: r.user_id });
      if (error) return msg(out, AO.human(error), true);
      msg(out, "Шығарылды ✓"); loadClasses();
    }));
  }
  function studentDetail(r, el) {
    const d = (r.snapshot && r.snapshot.d) || {};
    const pr = d["cs50kz:progress"] || {};
    const quiz = Object.entries(pr.quiz || {}).filter(([, v]) => v && typeof v === "object").sort();
    const read = Object.keys(pr.read || {}).sort();
    const exam = d["cs50kz:exam"] || {};
    const exams = Object.entries(d).filter(([key]) => /^cs50kz:exam:/.test(key));
    el.innerHTML = `<div class="ao-student"><h3>${esc(r.display_name || r.email)}</h3>
      <p>Қосылған: ${esc(fmt(r.joined_at))} · Соңғы синхрондау: ${esc(fmt(r.updated_at))}</p>
      <h4>Тест нәтижелері</h4>${quiz.length ? `<table class="ao-table"><thead><tr><th>Тест</th><th>Ең жақсы</th><th>%</th></tr></thead><tbody>${quiz.map(([q, v]) => `<tr><td>${esc(q)}</td><td>${esc(v.best)} / ${esc(v.total)}</td><td>${v.total ? Math.round((v.best / v.total) * 100) : "-"}</td></tr>`).join("")}</tbody></table>` : "<p>Әзірге тест тапсырмаған.</p>"}
      <h4>Емтихан</h4><p>${exam.best != null ? "Ең жақсы нәтиже: " + esc(exam.best) + "%" : "Әзірге жоқ"}${exams.map(([key, v]) => "<br>" + esc(key.split(":").pop()) + ": " + esc((v && v.best) ?? "-") + "%").join("")}</p>
      <h4>Оқыған лекциялар (${read.length})</h4><p class="ao-read">${read.length ? read.map(esc).join(", ") : "Әзірге жоқ"}</p></div>`;
    el.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  // ---------- тапсырмалар: AO17 CS сабағы не сынағы, мерзімімен (assets/js/ao17-assign.js, supabase/platform.sql: ao_assignments) ----------
  async function paneAssign(k, el, out) {
    const T = window.AO17Assign;
    el.innerHTML = '<p class="ao-empty">Жүктелуде…</p>';
    if (!T) { el.innerHTML = ""; return msg(out, "Тапсырма модулі жүктелмеді: бетті жаңартыңыз", true); }
    const c = await AO.client();
    let list, rows;
    try {
      const r = await c.from("ao_assignments").select("id,kind,target,title,due_at,created_at").eq("class_id", k.id)
        .order("due_at", { ascending: true, nullsFirst: false }).order("created_at");
      if (r.error) throw r.error;
      list = (r.data || []).filter((a) => a.kind !== "quiz");   // мұғалім тесттері - «Тесттер» қойындысында
      rows = (await AO.rpc("ao_admin_members", { p_class: k.id })) || [];
    } catch (err) { el.innerHTML = `<p class="ao-empty">${esc(migr(err) ? MIGR : AO.human(err))}</p>`; return; }
    const now = Date.now();
    const lessons = A.pages.map((p) => ({ id: T.lessonOf(p.path), title: p.title || p.path })).filter((x) => x.id).sort((a, b) => a.id.localeCompare(b.id));
    const weeks = {};
    lessons.forEach((x) => (weeks[x.id.split(".")[1]] = weeks[x.id.split(".")[1]] || []).push(x));
    const optTests = T.TESTS.map((m) => `<option value="test|${m}">${esc(T.testLabel(m))}</option>`).join("");
    const optLessons = Object.keys(weeks).sort().map((m) => `<optgroup label="${+m.slice(1)}-апта: сабақтар">${weeks[m].map((x) => `<option value="lesson|${x.id}">${esc(x.title)}</option>`).join("")}</optgroup>`).join("");
    // Академиялар (assets/js/ao-catalog.js): сабақтары ашық, рұқсат керек емес; орындалғаны оқушы жиынтығынан (assets/js/ao-acad.js)
    const X = window.AOAcad, ACS = X ? X.academies() : [], groups = (window.AO_CATALOG && window.AO_CATALOG.groups) || [];
    const optSrc = '<option value="ao17">AO17 CS курсы: сынақтар мен сабақтар</option>' + groups.map(([g, label]) => {
      const xs = ACS.filter((a) => a.g === g);
      return xs.length ? `<optgroup label="${esc(label)}">${xs.map((a) => `<option value="${esc(a.id)}">${esc(a.kk)}</option>`).join("")}</optgroup>` : "";
    }).join("");
    const acadOpts = (a) => {
      const one = (L) => `<option value="acad|${esc(a.id + "/" + L.id)}">${a.lessons.indexOf(L) + 1}. ${esc(L.t)}</option>`;
      if (a.type === "lab" && (a.labs || []).length > 1) return a.labs.map(([lab, kk]) => `<optgroup label="${esc(kk)}">${a.lessons.filter((L) => L.lab === lab).map(one).join("")}</optgroup>`).join("");
      return a.lessons.map(one).join("");
    };
    const HINT_AO17 = `Оқушы тапсырманы ашуы үшін сабақ не сынақ «Ашылатын мазмұн» қойындысында ашық болуы керек. Сынақ ${T.PASS}%-дан бастап, сабақ меңгерілгенде орындалды деп саналады.`;
    const HINT_ACAD = "Академия сабақтары бәріне ашық: рұқсат ашудың қажеті жоқ. Сабақ аяқталғанда орындалды деп саналады: 3D сабақта барлық тест шешілгенде, дағды және кәсіби академияда сабақтың тесті толық тапсырылғанда, Code Exam Academy-де барлық бекет біткенде. Прогресс оқушы жабық платформаға кірген құрылғыдан келеді.";
    // Бүкіл академия - курс ретінде (AOAcad.plan): сабақтар аптаға топталады, бұл сыныпқа бұрын берілгені өткізіледі
    const given = new Set(list.filter((a) => a.kind === "acad").map((a) => a.target));
    const optAcad = groups.map(([g, label]) => {
      const xs = ACS.filter((a) => a.g === g);
      return xs.length ? `<optgroup label="${esc(label)}">${xs.map((a) => `<option value="${esc(a.id)}">${esc(a.kk)} (${a.lessons.length} сабақ)</option>`).join("")}</optgroup>` : "";
    }).join("");
    const today = toLocal(new Date().toISOString()).slice(0, 10);
    const item = (a) => {
      const s = T.summary(a, rows, now);
      const past = a.due_at && Date.parse(a.due_at) < now;
      const per = rows.map((r) => ({ r, x: T.status(a, T.fromRow(r), now) }));
      return `<li class="ao-assign" data-aid="${a.id}">
        <div class="ao-assign-head"><b>${esc(a.title)}</b>
          <span>${a.due_at ? "Мерзімі: " + esc(fmt(a.due_at)) : "Мерзімсіз"}${past ? ' <span class="ao-badge overdue">мерзімі өтті</span>' : ""}</span>
          <span class="ao-assign-sum">Орындады: <b>${s.done + s.late}</b> / ${s.total}${s.late ? ` · кешікті: ${s.late}` : ""}${s.overdue ? ` · мерзімінде орындамады: ${s.overdue}` : ""}</span>
          <span class="ao-assign-acts"><a href="${esc(ROOT + T.href(a))}">Ашу</a>${T.planHref(a) ? ` · <a href="${esc(ROOT + T.planHref(a))}">Сабақ жоспары (ҚМЖ)</a>` : ""} · <button class="ao-link-btn danger" type="button" data-adel="${a.id}">Өшіру</button></span>
        </div>
        ${rows.length ? `<details><summary>Оқушылар бойынша</summary><ul class="ao-assign-st">${per.map(({ r, x }) => `<li><span>${esc(r.display_name || r.email)}</span><span class="ao-badge ${x.state}">${esc(x.label)}${x.score != null ? " · " + x.score + "%" : ""}</span></li>`).join("")}</ul></details>` : ""}
      </li>`;
    };
    el.innerHTML = `<form class="ao-assign-form" data-form="assign">
        ${ACS.length ? `<label>Бағыт<select name="src">${optSrc}</select></label>` : ""}
        <label>Не береміз<select name="what" required></select></label>
        <label>Мерзімі<input type="datetime-local" name="due"></label>
        <button class="btn" type="submit">Тапсырма беру</button>
      </form>
      <p class="ao-hint" data-ahint></p>
      ${ACS.length && X.plan ? `<details class="ao-cplan" data-cplan>
        <summary>Бүкіл академияны курс ретінде беру</summary>
        <form class="ao-assign-form" data-form="course">
          <label>Академия<select name="acad">${optAcad}</select></label>
          <label>Басталуы<input type="date" name="start" value="${today}" required></label>
          <label>Аптасына сабақ<input type="number" name="per" min="1" max="7" value="2" required></label>
          <label>Қай сабақтан<select name="from"></select></label>
          <button class="btn" type="submit">Курсты беру</button>
        </form>
        <p class="ao-hint">Сабақтар ретімен аптаға топталады: әр аптаның сабақтарының мерзімі - сол аптаның соңғы күні, 23:59. Бұл сыныпқа бұрын берілген сабақ қайта берілмейді.</p>
        <div data-cprev></div>
      </details>` : ""}
      ${lessons.length ? "" : '<p class="ao-hint" data-anolessons>AO17 CS сабақтарының тізімі мазмұн каталогынан алынады. Каталог бос болса, AO17 CS бойынша тек сынақ беруге болады.</p>'}
      <ul class="ao-assign-list" data-alist>${list.length ? list.map(item).join("") : '<li class="ao-empty">Әзірге тапсырма жоқ.</li>'}</ul>`;
    const f = $('[data-form="assign"]', el);
    const fill = () => {
      const src = f.src ? f.src.value : "ao17", a = ACS.find((x) => x.id === src);
      f.what.innerHTML = a ? acadOpts(a) : `<optgroup label="AO17 CS сынақтары">${optTests}</optgroup>${optLessons}`;
      $("[data-ahint]", el).textContent = a ? HINT_ACAD : HINT_AO17;
    };
    if (f.src) f.src.addEventListener("change", fill);
    fill();
    const cf = $('[data-form="course"]', el);
    if (cf) {
      const E = cf.elements, prev = $("[data-cprev]", el);
      const cur = () => ACS.find((x) => x.id === E.acad.value);
      const rowsOf = () => X.plan(cur(), E.start.value, E.per.value, E.from.value);
      const fillFrom = () => { E.from.innerHTML = cur().lessons.map((L, i) => `<option value="${i + 1}">${i + 1}. ${esc(L.t)}</option>`).join(""); };
      const draw = () => {
        const a = cur(), p = rowsOf(), mine = list.filter((x) => x.kind === "acad" && x.target.startsWith(a.id + "/"));
        const del = mine.length ? `<p><button class="ao-link-btn danger" type="button" data-cdel>Бұл академияның барлық тапсырмасын өшіру (${mine.length})</button></p>` : "";
        if (!p.length) { prev.innerHTML = '<p class="ao-empty">Басталу күнін және аптасына 1-ден 7-ге дейін сабақ санын енгізіңіз.</p>' + del; return; }
        const weeks = [];
        p.forEach((r) => (weeks[r.week - 1] = weeks[r.week - 1] || []).push(r));
        const old = p.filter((r) => given.has(r.target)).length;
        const num = new Map(a.lessons.map((L, i) => [`${a.id}/${L.id}`, i + 1]));   // академиядағы реті - «Қай сабақтан» тізіміндегідей
        const li = (r) => { const t = esc(X.find(r.target).L.t); return `<li value="${num.get(r.target)}">${given.has(r.target) ? `<s>${t}</s> <span class="ao-badge done">берілген</span>` : t}</li>`; };
        prev.innerHTML = `<p class="ao-cplan-sum">${esc(a.kk)}: <b>${p.length}</b> сабақ, <b>${weeks.length}</b> апта, соңғы мерзімі ${esc(fmt(p[p.length - 1].due_at))}.${old ? ` Бұрын берілген ${old} сабақ өткізіледі.` : ""}</p>
          <ol class="ao-cplan-weeks" aria-label="Курс кестесі: апталар, сабақтар және мерзімдері">${weeks.map((w, i) => `<li>
            <p class="ao-cplan-wk"><b>${i + 1}-апта</b> <span>мерзімі ${esc(day(w[0].due_at))}</span></p>
            <ol class="ao-cplan-ls">${w.map(li).join("")}</ol></li>`).join("")}</ol>${del}`;
        const b = $("[data-cdel]", prev);
        if (b) b.addEventListener("click", async () => {
          if (!confirm(`«${a.kk}» академиясының ${mine.length} тапсырмасын өшіресіз бе? Оқушылардың прогресі сақталады.`)) return;
          const { error } = await c.from("ao_assignments").delete().eq("class_id", k.id).in("id", mine.map((x) => x.id));
          if (error) return msg(out, AO.human(error), true);
          msg(out, `${mine.length} тапсырма өшірілді ✓`);
          paneAssign(k, el, out);
        });
      };
      E.acad.addEventListener("change", () => { fillFrom(); draw(); });
      ["start", "per", "from"].forEach((n) => E[n].addEventListener(n === "from" ? "change" : "input", draw));
      fillFrom();
      draw();
      cf.addEventListener("submit", async (e) => {
        e.preventDefault();
        const all = rowsOf(), p = all.filter((r) => !given.has(r.target));
        if (!all.length) return msg(out, "Басталу күнін және аптасына 1-ден 7-ге дейін сабақ санын енгізіңіз", true);
        if (!p.length) return msg(out, "Бұл сабақтардың бәрі бұл сыныпқа бұрын берілген", true);
        const { error } = await c.from("ao_assignments").upsert(p.map((r) => ({ class_id: k.id, kind: "acad", target: r.target, title: r.title, due_at: r.due_at })),
          { onConflict: "class_id,kind,target", ignoreDuplicates: true });
        if (error) return msg(out, migr(error) ? MIGR : AO.human(error), true);
        msg(out, `Курс берілді: ${p.length} сабақ ✓`);
        paneAssign(k, el, out);
      });
    }
    f.addEventListener("submit", async (e) => {
      e.preventDefault();
      const [kind, target] = f.what.value.split("|");
      const found = kind === "acad" && X ? X.find(target) : null;
      if (kind === "acad" && !found) return msg(out, "Сабақ каталогтан табылмады: бетті жаңартыңыз", true);
      const title = kind === "test" ? T.testLabel(target) : found ? `${found.L.t} (${found.a.kk})`.slice(0, 160) : (lessons.find((x) => x.id === target) || {}).title || target;
      const due = f.due.value ? new Date(f.due.value).toISOString() : null;
      const { error } = await c.from("ao_assignments").insert({ class_id: k.id, kind, target, title, due_at: due });
      if (error) return msg(out, error.code === "23505" ? "Бұл тапсырма бұл сыныпқа бұрын берілген" : migr(error) ? MIGR : AO.human(error), true);
      msg(out, "Тапсырма берілді ✓");
      paneAssign(k, el, out);
    });
    el.querySelectorAll("[data-adel]").forEach((b) => b.addEventListener("click", async () => {
      if (!confirm("Тапсырманы өшіресіз бе? Оқушылардың прогресі сақталады.")) return;
      const { error } = await c.from("ao_assignments").delete().eq("id", +b.dataset.adel);
      if (error) return msg(out, AO.human(error), true);
      msg(out, "Тапсырма өшірілді ✓");
      paneAssign(k, el, out);
    }));
  }

  // ---------- AO17 CS нәтижелері және пилот есебі (assets/js/ao17-results.js, docs/AO17-CS-PILOT.md) ----------
  async function paneResults(k, el, out) {
    const R = window.AO17Results;
    el.innerHTML = '<p class="ao-empty">Жүктелуде…</p>';
    let rows;
    try { rows = (await AO.rpc("ao_admin_members", { p_class: k.id })) || []; } catch (err) { return msg(out, AO.human(err), true); }
    if (!R) { el.innerHTML = ""; return msg(out, "Нәтиже модулі жүктелмеді: бетті жаңартыңыз", true); }
    if (!rows.length) { el.innerHTML = '<p class="ao-empty">Әзірге оқушы жоқ. Қосылу кодын не шақыру сілтемесін беріңіз.</p>'; return; }
    const S = rows.map(R.ofRow), ms = R.used(rows);
    const avgM = Math.round((S.reduce((n, s) => n + s.mastered, 0) / S.length) * 10) / 10;
    const act = R.active(rows, Date.now(), 7);
    const sum = `Оқушы: <b>${rows.length}</b> · соңғы 7 күнде белсенді: <b>${act}</b> · меңгерілген сабақ, орташа: <b>${dc(avgM)}</b>`;
    const grid = ms.length ? `<div class="ao-table-wrap"><table class="ao-table ao-results"><thead><tr><th scope="col">Оқушы</th><th scope="col">Сабақ</th>${ms.map((m) => `<th scope="col" title="${esc(R.label(m))}">${esc(R.short(m))}</th>`).join("")}</tr></thead><tbody>
      ${S.map((s) => `<tr><th scope="row">${esc(s.name)}</th><td>${s.mastered}</td>${ms.map((m) => { const x = s.ex[m]; return `<td>${x ? `${x.best == null ? "-" : x.best + "%"}${x.runs > 1 && x.first != null ? `<small>алғашқы ${x.first}%</small>` : ""}` : "-"}</td>`; }).join("")}</tr>`).join("")}
      </tbody></table></div>` : '<p class="ao-empty">Әзірге AO17 CS сынағын тапсырған оқушы жоқ.</p>';
    const sel = ms.includes(A.pilot) ? A.pilot : ms.includes("p1") ? "p1" : ms[0];
    el.innerHTML = `<p class="ao-hint">AO17 CS сынақтарының нәтижесі оқушының құрылғысынан синхрондалады. Ұяшықта - ең жақсы нәтиже, астында - алғашқы әрекет.</p>
      <p class="ao-results-sum">${sum}</p>
      ${grid}
      <h3>Пилот есебі</h3>
      <p class="ao-hint">Бастапқы деңгей - сынақтың алғашқы әрекеті (пилоттың басында), қорытынды - ең соңғы әрекеті. Есепке екі әрекеті де бар оқушылар кіреді.</p>
      ${ms.length ? `<label class="ao-inline">Сынақ <select data-pilot>${ms.map((m) => `<option value="${m}"${m === sel ? " selected" : ""}>${esc(R.label(m))}</option>`).join("")}</select></label>
      <div data-report></div>
      <p class="ao-inline"><button class="btn ghost" type="button" data-csv>Нәтижелерді CSV-ге жүктеу</button> <button class="btn" type="button" data-print>Пилот есебін басып шығару</button></p>` : ""}`;
    if (!ms.length) return;
    const box = $("[data-report]", el), pick = $("[data-pilot]", el);
    const show = () => { A.pilot = pick.value; box.innerHTML = pilotHtml(R.pilot(rows, pick.value)); };
    pick.addEventListener("change", show);
    show();
    $("[data-csv]", el).addEventListener("click", () => {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([R.csv(rows)], { type: "text/csv;charset=utf-8" }));
      a.download = "ao17cs-natizheler.csv";
      document.body.appendChild(a);
      a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 0);
    });
    $("[data-print]", el).addEventListener("click", () => {
      const P = R.pilot(rows, pick.value);
      const w = window.open("", "_blank");
      if (!w) return msg(out, "Терезе ашылмады: браузерде қалқымалы терезеге рұқсат беріңіз", true);
      w.document.write(`<!DOCTYPE html><html lang="kk"><head><meta charset="utf-8"><title>Пилот есебі - ${esc(k.title)}</title>
        <style>body{font:14px/1.5 system-ui,sans-serif;color:#000;margin:24px}h1{font-size:20px;margin:0 0 6px}table{border-collapse:collapse;width:100%;margin:10px 0}th,td{border:1px solid #888;padding:4px 8px;text-align:left}small{display:block;color:#555}.n{color:#444;font-size:12px}</style></head><body>
        <h1>AO17 CS пилот есебі</h1>
        <p>Сынып: <b>${esc(k.title)}</b> · ${esc(R.label(P.mode))} · ${esc(new Date().toISOString().slice(0, 10))}</p>
        <p>${sum}</p>
        ${pilotHtml(P)}
        <p class="n">Бастапқы деңгей - сынақтың алғашқы әрекеті, қорытынды - ең соңғы әрекеті. Нормаланған өсім g = (қорытынды − бастапқы) / (100 − бастапқы), сынып орташасы бойынша. Дерек оқушылардың құрылғысынан синхрондалған.</p>
        </body></html>`);
      w.document.close();
      w.focus();
      w.print();
    });
  }
  function pilotHtml(P) {
    const v = (x) => (x == null ? "-" : dc(x) + "%");
    const d = (x) => (x == null ? "-" : (x > 0 ? "+" : "") + dc(x));
    const took = P.per.filter((p) => p.runs > 0);
    const head = P.both
      ? `<p data-pilot-sum>Екі әрекеті де бар оқушы: <b>${P.both}</b> / ${P.n}. Орташа: <b>${dc(P.pre)}%</b> → <b>${dc(P.post)}%</b> (айырма ${d(P.delta)}). Нормаланған өсім: <b>${P.g == null ? "-" : dc(P.g)}</b>.</p>`
      : '<p data-pilot-sum>Әзірге екі әрекеті де бар оқушы жоқ: пилоттың басында және соңында осы сынақты тапсыруды сұраңыз.</p>';
    return head + (took.length ? `<div class="ao-table-wrap"><table class="ao-table ao-pilot"><thead><tr><th scope="col">Оқушы</th><th scope="col">Бастапқы</th><th scope="col">Қорытынды</th><th scope="col">Айырма</th><th scope="col">Әрекет</th></tr></thead><tbody>
      ${took.map((p) => `<tr><th scope="row">${esc(p.name)}</th><td>${v(p.pre)}</td><td>${v(p.post)}</td><td>${d(p.delta)}</td><td>${p.runs}</td></tr>`).join("")}</tbody></table></div>` : "");
  }

  // ---------- академия журналы: оқушылардың академиялардағы прогресі (assets/js/ao-acad.js, assets/js/ao-catalog.js; docs/PLATFORM.md) ----------
  // Дерек - сынып мүшелерінің бұлттағы жиынтығы (ao_admin_members: snapshot.a): сабақтың аяқталғаны, шешілген сұрақ саны, ұпайы. Мәтін жоқ.
  async function paneJournal(k, el, out) {
    const X = window.AOAcad;
    el.innerHTML = '<p class="ao-empty">Жүктелуде…</p>';
    if (!X || !X.academies().length) { el.innerHTML = ""; return msg(out, "Академия каталогы жүктелмеді: бетті жаңартыңыз", true); }
    let rows;
    try { rows = (await AO.rpc("ao_admin_members", { p_class: k.id })) || []; } catch (err) { el.innerHTML = ""; return msg(out, AO.human(err), true); }
    if (!rows.length) { el.innerHTML = '<p class="ao-empty">Әзірге оқушы жоқ. Қосылу кодын не шақыру сілтемесін беріңіз.</p>'; return; }
    const ACS = X.academies(), groups = window.AO_CATALOG.groups || [];
    const S = rows.map((r) => ({ r, name: r.display_name || r.email, dg: X.fromRow(r) }));
    const used = ACS.filter((a) => S.some((s) => { const t = X.academyStats(a, s.dg); return t.done || t.started; }));
    const sel = ACS.some((a) => a.id === A.journal) ? A.journal : "";
    const opts = groups.map(([g, label]) => {
      const xs = ACS.filter((a) => a.g === g);
      return xs.length ? `<optgroup label="${esc(label)}">${xs.map((a) => `<option value="${esc(a.id)}"${a.id === sel ? " selected" : ""}>${esc(a.kk)}${used.includes(a) ? "" : " (әлі бос)"}</option>`).join("")}</optgroup>` : "";
    }).join("");
    el.innerHTML = `<p class="ao-hint">Прогресс оқушы жабық платформаға кірген құрылғыдан келеді: сабақтың аяқталғаны, шешілген сұрақ саны және ұпайы. Құралдарға жазған мәтіні мен жауаптары мұғалімге жіберілмейді.</p>
      <div class="ao-journal-ctl">
        <label>Көрініс<select data-jsel><option value="">Барлық академиялар: жиынтық</option>${opts}</select></label>
        <button class="btn ghost" type="button" data-jcsv>CSV-ге жүктеу</button>
      </div>
      <div data-jbody></div>`;
    const body = $("[data-jbody]", el), pick = $("[data-jsel]", el);
    const bar = (d, t) => `<span class="ao-j-bar" aria-hidden="true"><i style="width:${t ? Math.round((100 * d) / t) : 0}%"></i></span>`;
    const synced = (r) => `<td title="${esc(fmt(r.updated_at))}">${ago(r.updated_at)}</td>`;
    let csv = null;
    const overview = () => {
      if (!used.length) { csv = null; return '<p class="ao-empty" data-jempty>Әзірге ешбір оқушы академия сабағын бастамаған. Оқушы платформаға кіріп, академия сабағын оқығанда прогресі осында көрінеді.</p>'; }
      const st = S.map((s) => used.map((a) => X.academyStats(a, s.dg)));
      csv = [["Оқушы"].concat(...used.map((a) => [`${a.kk} (${a.lessons.length} сабақ): аяқталды`, `${a.kk}: басталды`]), ["Соңғы синхрондау"])]
        .concat(S.map((s, i) => [s.name].concat(...st[i].map((t) => [t.done, t.started]), [s.r.updated_at || ""])));
      return `<div class="ao-table-wrap"><table class="ao-table ao-journal" tabindex="0"><caption class="sr-only">Академия журналы: әр оқушының академиялардағы прогресі</caption><thead><tr><th scope="col">Оқушы</th>${used.map((a) => `<th scope="col">${esc(a.kk)}<small>${a.lessons.length} сабақ</small></th>`).join("")}<th scope="col">Соңғы синхрондау</th></tr></thead><tbody>
        ${S.map((s, i) => `<tr><th scope="row">${esc(s.name)}</th>${st[i].map((t) => `<td class="ao-j">${t.done || t.started ? `<b>${t.done}</b> / ${t.total}${t.started ? `<small>басталды: ${t.started}</small>` : ""}${bar(t.done, t.total)}` : '<span class="ao-j-none">-</span>'}</td>`).join("")}${synced(s.r)}</tr>`).join("")}
      </tbody></table></div>
      <p class="ao-hint">Ұяшықта: аяқталған сабақ / академиядағы барлық сабақ. Бір академияның сабақтары бойынша көру үшін жоғарыдан оны таңдаңыз.</p>`;
    };
    const detail = (a) => {
      const ls = S.map((s) => a.lessons.map((L) => X.lessonState(a, L, s.dg))), st = S.map((s) => X.academyStats(a, s.dg));
      const word = (x) => (x.state === "done" ? "аяқталды" : x.state === "started" ? "басталды" : "");
      const unit = a.type === "lab" ? "шешілген сұрақ" : a.type === "ce" ? "біткен бекет" : "";
      csv = [["Оқушы", "Аяқталды", "Басталды"].concat(a.lessons.map((L, i) => `${i + 1}. ${L.t}`), ["Соңғы синхрондау"])]
        .concat(S.map((s, i) => [s.name, st[i].done, st[i].started].concat(ls[i].map((x) => [word(x), x.part && x.state !== "done" ? `${unit} ${x.part}` : "", a.type === "ce" && x.score != null ? `емтихан ${x.score}%` : ""].filter(Boolean).join(", ")), [s.r.updated_at || ""])));
      const cell = (x, L) => (x.state === "done" ? `<td class="ao-jl done" title="${esc(L.t)}: аяқталды">✓</td>` : x.state === "started" ? `<td class="ao-jl started" title="${esc(L.t)}: басталды${x.part ? ", " + unit + " " + x.part : ""}">${esc(x.part || "•")}</td>` : '<td class="ao-jl"></td>');
      return `<div class="ao-table-wrap"><table class="ao-table ao-journal ao-journal-l" tabindex="0"><caption class="sr-only">${esc(a.kk)}: оқушылар мен сабақтар</caption><thead><tr><th scope="col">Оқушы</th><th scope="col">Аяқталды</th>${a.lessons.map((L, i) => `<th scope="col" class="ao-jl"><abbr title="${esc(L.t)}">${i + 1}</abbr></th>`).join("")}<th scope="col">Соңғы синхрондау</th></tr></thead><tbody>
        ${S.map((s, i) => `<tr><th scope="row">${esc(s.name)}</th><td class="ao-j"><b>${st[i].done}</b> / ${st[i].total}${bar(st[i].done, st[i].total)}</td>${ls[i].map((x, j) => cell(x, a.lessons[j])).join("")}${synced(s.r)}</tr>`).join("")}
      </tbody></table></div>
      <p class="ao-hint">✓ - сабақ аяқталды${unit ? `; сан - ${unit} (мысалы, 3 / 8)` : ""}; • - басталды.</p>
      <details class="ao-jlist"><summary>Сабақтардың тізімі (${a.lessons.length})</summary><ol>${a.lessons.map((L) => `<li><a href="${esc(ROOT + X.href(a, L))}">${esc(L.t)}</a></li>`).join("")}</ol></details>`;
    };
    const show = () => {
      A.journal = pick.value;
      const a = ACS.find((x) => x.id === pick.value);
      body.innerHTML = a ? detail(a) : overview();
      $("[data-jcsv]", el).disabled = !csv;
    };
    pick.addEventListener("change", show);
    show();
    $("[data-jcsv]", el).addEventListener("click", () => { if (csv) saveCsv(`ao17-akademiya-zhurnaly${pick.value ? "-" + pick.value : ""}.csv`, csv); });
  }

  // ---------- баптау ----------
  function paneSettings(k, el, out) {
    el.innerHTML = `<form class="ao-form" data-form="title"><label>Сынып атауы<input name="title" value="${esc(k.title)}" maxlength="80" required></label><button class="btn" type="submit">Атауын сақтау</button></form>
      <div class="ao-switches">
        <label><input type="checkbox" name="join_open"${k.join_open ? " checked" : ""}> Жаңа оқушылар қосыла алады</label>
        <label><input type="checkbox" name="archived"${k.archived ? " checked" : ""}> Мұрағат (барлық мазмұн бұл сынып үшін жабылады)</label>
      </div>
      <p><button class="btn ghost" type="button" data-regen>Қосылу коды мен сілтемені жаңарту</button> <small>Ескі код пен сілтеме жұмыс істемей қалады; бар оқушылар сыныпта қалады.</small></p>
      <p><button class="btn ghost danger" type="button" data-del>Сыныпты жою</button></p>`;
    const upd = async (patch) => {
      const c = await AO.client();
      const { error } = await c.from("ao_classes").update(patch).eq("id", k.id);
      if (error) return msg(out, AO.human(error), true);
      msg(out, "Сақталды ✓"); loadClasses();
    };
    $('[data-form="title"]', el).addEventListener("submit", (e) => { e.preventDefault(); upd({ title: e.target.title.value.trim() }); });
    el.querySelectorAll(".ao-switches input").forEach((i) => i.addEventListener("change", () => upd({ [i.name]: i.checked })));
    $("[data-regen]", el).addEventListener("click", async () => {
      if (!confirm("Кодты жаңартасыз ба? Ескі код пен сілтеме бірден жарамсыз болады.")) return;
      try { await AO.rpc("ao_admin_regen_codes", { p_class: k.id }); msg(out, "Жаңартылды ✓"); loadClasses(); } catch (err) { msg(out, AO.human(err), true); }
    });
    $("[data-del]", el).addEventListener("click", async () => {
      if (prompt("Жою қайтарылмайды: сынып, оның мүшелігі мен рұқсаттары өшеді (оқушылардың аккаунты мен прогресі қалады). Растау үшін сынып атауын жазыңыз:") !== k.title) return;
      const c = await AO.client();
      const { error } = await c.from("ao_classes").delete().eq("id", k.id);
      if (error) return msg(out, AO.human(error), true);
      A.cur = null; loadClasses(); $("[data-detail]", page).innerHTML = '<p class="ao-empty">Сынып жойылды.</p>';
    });
  }

  // ======================================================================== оқушы кабинеті
  // Бір бет, бөлімге бір әрекетпен жетеді (жоғарыдағы мәзір): келесі қадам, тапсырмалар мен күнтізбе, академиялар,
  // нәтижелер мен сертификат, сыныптар мен рұқсат. Есептері - assets/js/ao-student.js (таза функциялар, тесті бар).
  const SEEN = "ao17:stu-seen";   // кабинетті соңғы ашқан уақыты (тек осы құрылғыда, «жаңа тапсырма» хабарламасы үшін)
  const MONTH = ["қаңтар", "ақпан", "наурыз", "сәуір", "мамыр", "маусым", "шілде", "тамыз", "қыркүйек", "қазан", "қараша", "желтоқсан"];
  const store = () => { try { return window.localStorage; } catch (e) { return null; } };
  async function renderStudent() {
    const p = await requireUser(); if (!p) return;
    if (p.must_change_password) return renderPasswordChange(p, renderStudent);
    const qz = qs.get("quiz");
    if (qz && /^[1-9][0-9]{0,11}$/.test(qz)) return renderQuiz(p, +qz);
    page.innerHTML = header(p, "Мектеп кабинеті") + `
      ${p.role === "admin" || p.role === "teacher" ? '<p><a class="btn" href="admin.html">Мұғалім панеліне өту</a></p>' : ""}
      <nav class="stu-nav" aria-label="Кабинет бөлімдері">
        <a href="#stu-next">Келесі қадам</a><a href="#stu-tasks">Тапсырмалар</a><a href="#stu-acad">Академиялар</a><a href="#stu-res">Нәтижелер</a><a href="#stu-class">Сыныптар</a></nav>
      <div class="stu-sum" data-sum aria-live="polite"></div>
      <section class="ao-card stu-next" id="stu-next" tabindex="-1"><h2>Келесі қадам</h2><div data-next><p class="ao-empty">Жүктелуде…</p></div></section>
      <section class="ao-card stu-cnotes" data-cnotes hidden><h2>Мұғалім хабарландырулары</h2><ul class="ao-list qz-notices" data-cnlist></ul></section>
      <section class="ao-card stu-notes" data-notes-card hidden><h2>Хабарламалар</h2><ul class="ao-list stu-notelist" data-notes></ul></section>
      <section class="ao-card" id="stu-tasks" tabindex="-1"><h2>Менің тапсырмаларым</h2><div data-cal></div><div data-assign><p class="ao-empty">Жүктелуде…</p></div></section>
      <section class="ao-card" id="stu-acad" tabindex="-1" data-myacad-card><h2>Академиялардағы прогресім</h2><div data-myacad><p class="ao-empty">Жүктелуде…</p></div>
        <p class="ao-hint">Сынып мұғаліміне тек осы жиынтық көрінеді: сабақтың аяқталғаны, шешілген сұрақ саны және ұпайы. Құралдарға жазғаның осы құрылғыдан шықпайды.</p></section>
      <section class="ao-card" id="stu-res" tabindex="-1"><h2>Нәтижелер мен сертификаттар</h2><div data-results><p class="ao-empty">Жүктелуде…</p></div></section>
      <section class="ao-card" id="stu-class" tabindex="-1"><h2>Сыныпқа қосылу</h2>
        <form class="ao-inline" data-form="join"><input name="code" placeholder="8 таңбалы код" maxlength="32" autocomplete="off" required aria-label="Қосылу коды"><button class="btn gold" type="submit">Қосылу</button></form>
        <p class="ao-msg" role="status" aria-live="polite" data-jmsg></p>
        <h2 class="stu-sub">Менің сыныптарым</h2><ul class="ao-list" data-my></ul></section>
      <div class="ao-card" data-mygrants-card hidden><h2>Менің рұқсаттарым</h2><ul class="ao-list ao-mygrants" data-mygrants></ul></div>
      <div class="ao-card"><h2>Маған ашық мазмұн</h2><div data-access><p class="ao-empty">Жүктелуде…</p></div></div>`;
    bindLogout();
    const jm = $("[data-jmsg]", page);
    const join = async (code) => {
      try {
        const r = await AO.rpc("ao_join", { p_code: code });
        msg(jm, r.already ? "Сен «" + r.title + "» сыныбындасың." : "«" + r.title + "» сыныбына қосылдың ✓");
        load();
      } catch (err) { msg(jm, AO.human(err), true); }
    };
    $('[data-form="join"]', page).addEventListener("submit", (e) => { e.preventDefault(); join(e.target.code.value.trim()); e.target.reset(); });
    const inv = qs.get("invite");
    if (inv) { history.replaceState(null, "", location.pathname); await join(inv); }
    const ls = store();
    let seen = 0;
    try { seen = Number(ls && ls.getItem(SEEN)) || 0; } catch (e) { seen = 0; }
    AO.startSync();
    load();
    async function load() {
      // тапсырмалар бөлек: дерекқор әлі жаңартылмаса да сыныптар мен мазмұн көрінеді
      const asgP = AO.rpc("ao_my_assignments").catch(() => null);
      const grP = AO.rpc("ao_my_access_grants").catch(() => null);
      const qrP = AO.rpc("ao_my_quiz_results").catch(() => null);   // мұғалім тесттері: дерекқор жаңартылмаса - null
      const ntP = AO.rpc("ao_my_notices").catch(() => null);
      const [cls, acc] = await Promise.all([AO.rpc("ao_my_classes"), AO.rpc("ao_my_access")]).catch((e) => { msg(jm, AO.human(e), true); return [[], []]; });
      const asg = await asgP, now = Date.now();
      const ag = myAssignments(asg, now, await qrP);
      myClassNotices(await ntP);
      const ac = myAcademies();
      myGrants(await grP);
      myResults(ac);
      myNext(ag, ac, cls || []);
      myNotes(ag, seen, now);
      mySummary(ag, ac);
      if (asg) try { ls && ls.setItem(SEEN, String(now)); } catch (e) { /* жеке режим: хабарлама әр жолы көрсетіледі */ }
      $("[data-my]", page).innerHTML = (cls || []).length ? cls.map((k) => `<li><b>${esc(k.title)}</b><span>қосылған: ${esc(fmt(k.joined_at))}</span></li>`).join("") : '<li class="ao-empty">Әзірге ешбір сыныпта емессің. Мұғалім берген кодты жоғарыға енгіз.</li>';
      const by = {};
      (acc || []).forEach((x) => (by[x.course] = by[x.course] || []).push(x));
      $("[data-access]", page).innerHTML = Object.keys(by).length ? Object.keys(by).map((cid) => `<details class="ao-course" open><summary><b>${esc(cname(cid))}</b> <small>${by[cid].length} бет</small></summary>
        <ul class="ao-pages">${by[cid].map((x) => `<li><a href="${esc(ROOT + x.path)}">${esc(x.title || x.path)}</a></li>`).join("")}</ul></details>`).join("")
        : '<p class="ao-empty">Мұғалім әзірге ештеңе ашпаған.</p>';
    }
  }

  // Оқушының жеке рұқсаты (сатып алу, сынақ, грант): курс, негізі, мерзімі, күйі
  function myGrants(rows) {
    const card = $("[data-mygrants-card]", page);
    if (!card || !rows || !rows.length) return;
    const now = Date.now();
    $("[data-mygrants]", page).innerHTML = rows.map((a) => { const [st, lb] = accessState(a, now); return `<li><b>${esc(cname(a.course))}</b>
      <span>${esc(SOURCES[a.source] || a.source)} · ${a.expires_at ? "мерзімі " + esc(fmt(a.expires_at)) : "мерзімсіз"} <span class="ao-badge ${st}">${esc(lb)}</span></span></li>`; }).join("");
    card.hidden = false;
  }

  // Оқушының академиялардағы прогресі: осы құрылғы + бұлттағы жиынтық (басқа құрылғыда оқығаны) - assets/js/ao-acad.js
  // Нәтиже: {X, dg, list} - келесі қадам мен нәтижелер де осыны пайдаланады; каталог жоқ болса null
  function myAcademies() {
    const X = window.AOAcad, box = $("[data-myacad]", page);
    if (!box) return null;
    if (!X || !X.academies().length) { box.innerHTML = '<p class="ao-empty">Академия тізімі жүктелмеді. Бетті жаңартып көр.</p>'; return null; }
    const dg = X.fromLocal(store());
    const list = X.academies().map((a) => ({ a, t: X.academyStats(a, dg) })).filter((x) => x.t.done || x.t.started);
    box.innerHTML = list.length ? `<ul class="ao-list ao-myacad">${list.map(({ a, t }) => `<li><a href="${esc(ROOT + "academy/" + a.id + "/index.html")}"><b>${esc(a.kk)}</b></a><span>аяқталды: ${t.done} / ${t.total}${t.started ? `, басталды: ${t.started}` : ""}</span>
        <progress max="${t.total}" value="${t.done}" aria-label="${esc(a.kk)}: ${t.done} / ${t.total}"></progress></li>`).join("")}</ul>`
      : `<p class="ao-empty">Әзірге академия сабағы басталмаған.</p><p><a class="btn" href="${esc(ROOT)}academies.html">Академия таңдау</a></p>`;
    return { X, dg, list };
  }

  // Оқушының тапсырмалары: күйі осы құрылғыдағы прогрестен (бұлттан тартылған) - assets/js/ao17-assign.js
  // Тізім сервердің ретімен (мерзімі бойынша), үстінде - алдағы 14 күннің күнтізбесі. Нәтиже: AOStudent.agenda() не null.
  function myAssignments(asg, now, quiz) {
    const T = window.AO17Assign, S = window.AOStudent, box = $("[data-assign]", page);
    if (!box) return null;
    if (!T || asg == null) { box.innerHTML = '<p class="ao-empty">Тапсырмалар әзірге қолжетімсіз.</p>'; return null; }
    const data = T.fromLocal(store());
    data.quiz = {};
    (quiz || []).forEach((r) => (data.quiz[r.assignment_id] = r));   // тест күйін сервер береді (ao_my_quiz_results)
    const rows = asg.filter(T.valid), st = new Map(rows.map((a) => [a, T.status(a, data, now)]));
    const ag = S ? S.agenda(rows, (a) => st.get(a), now) : null;
    if (!asg.length) { box.innerHTML = '<p class="ao-empty">Әзірге тапсырма жоқ.</p>'; return ag; }
    box.innerHTML = `<ul class="ao-assign-my">${rows.map((a) => { const s = st.get(a); return `<li class="ao-assign-row ${s.state}">
        <a href="${esc(ROOT + T.href(a))}"><b>${esc(a.title)}</b></a>
        <span>${esc(a.class_title || "")} · ${a.due_at ? "мерзімі " + esc(fmt(a.due_at)) : "мерзімсіз"}</span>
        <span class="ao-badge ${s.state}">${esc(s.label)}${s.score != null ? " · " + s.score + "%" : ""}</span></li>`; }).join("")}</ul>`;
    const cal = $("[data-cal]", page);
    if (ag && cal && ag.open.some((x) => x.due != null)) {
      const days = S.calendar(ag.open, now, 14);
      cal.innerHTML = `<p class="stu-cal-h">Алдағы 14 күн</p><ol class="stu-cal">${days.map((c) => {
        const d = new Date(c.key + "T12:00:00"), lbl = `${c.day} ${MONTH[d.getMonth()]}${c.today ? ", бүгін" : ""}: ${c.items.length ? c.items.length + " тапсырманың мерзімі" : "мерзім жоқ"}`;
        return `<li class="stu-day${c.today ? " today" : ""}${c.items.length ? " has" : ""}" title="${esc(c.items.map((x) => x.a.title).join("; ") || lbl)}"><span class="sr-only">${esc(lbl)}</span>
          <span aria-hidden="true">${c.wd}</span><b aria-hidden="true">${c.day}</b>${c.items.length ? `<i aria-hidden="true">${c.items.length}</i>` : ""}</li>`; }).join("")}</ol>`;
    }
    return ag;
  }

  // Келесі қадам: ең шұғыл тапсырма және академиядағы «Жалғастыру»; ештеңе жоқ болса - қайдан бастау керегі
  function myNext(ag, ac, cls) {
    const box = $("[data-next]", page), T = window.AO17Assign, S = window.AOStudent;
    if (!box) return;
    const out = [];
    if (ag && ag.next && T) {
      const x = ag.next, late = x.s.state === "overdue";
      out.push(`<div class="stu-step${late ? " late" : ""}"><span class="stu-k">${late ? "Мерзімі өткен тапсырма" : "Келесі тапсырма"}</span>
        <b>${esc(x.a.title)}</b><span>${esc(x.a.class_title || "")}${x.due != null ? " · мерзімі " + esc(fmt(x.due)) : " · мерзімсіз"}</span>
        <a class="btn gold" href="${esc(ROOT + T.href(x.a))}">Орындау</a></div>`);
    }
    const r = ac && S ? S.resume(ac.X, ac.dg) : null;
    if (r) out.push(`<div class="stu-step"><span class="stu-k">${esc(r.a.kk)} · ${r.done} / ${r.total}</span>
        <b>${esc(r.L.t || r.L.id)}</b><span>${r.kind === "started" ? "Басталған сабақ" : "Келесі сабақ"}</span>
        <a class="btn${out.length ? "" : " gold"}" href="${esc(ROOT + ac.X.href(r.a, r.L))}">Жалғастыру</a></div>`);
    if (!out.length) out.push(`<div class="stu-step"><span class="stu-k">Бастау</span><b>${cls.length ? "Ашық тапсырма жоқ. Академиядан өз бетіңше оқи аласың." : "Академия таңда немесе мұғалім берген кодпен сыныпқа қосыл."}</b>
        <span>Тегін, қазақ тілінде, кез келген құрылғыдан.</span><a class="btn gold" href="${esc(ROOT)}academies.html">Академия таңдау</a></div>`);
    box.innerHTML = `<div class="stu-steps">${out.join("")}</div>`;
  }

  // Хабарламалар: мерзімі өтті, 48 сағатта бітеді, соңғы кіргеннен кейін берілген жаңа тапсырма (кабинеттің өзі есептейді)
  function myNotes(ag, seen, now) {
    const card = $("[data-notes-card]", page), S = window.AOStudent, T = window.AO17Assign;
    if (!card || !ag || !S || !T) return;
    const list = S.notices(ag, seen, now);
    if (!list.length) { card.hidden = true; return; }
    const TXT = { overdue: "Мерзімі өтті", soon: "Мерзімі жақында бітеді", new: "Жаңа тапсырма" };
    const CLS = { overdue: "overdue", soon: "late", new: "open" };
    $("[data-notes]", page).innerHTML = list.slice(0, 8).map((n) => `<li><a href="${esc(ROOT + T.href(n.x.a))}"><b>${esc(n.x.a.title)}</b></a>
      <span><span class="ao-badge ${CLS[n.kind]}">${TXT[n.kind]}</span>${n.x.due != null ? " мерзімі " + esc(fmt(n.x.due)) : ""}</span></li>`).join("");
    card.hidden = false;
  }

  // Нәтижелер: AO17 CS сынақтарының ең жоғары ұпайы, сертификат (қорытынды ≥ 70%), толық аяқталған академиялар
  function myResults(ac) {
    const box = $("[data-results]", page), S = window.AOStudent, T = window.AO17Assign;
    if (!box || !S) return;
    let exam = null;
    try { exam = JSON.parse(store() && store().getItem("ao17cs:exam")); } catch (e) { exam = null; }
    const ex = S.exams(exam, T ? T.PASS : 70);
    const full = ac ? ac.list.filter(({ t }) => t.total && t.done === t.total) : [];
    const avg = ac ? ac.list.filter(({ t }) => t.score != null) : [];
    const parts = [];
    if (ex.certificate) parts.push(`<p class="stu-cert">AO17 CS қорытынды емтиханы тапсырылды. <a class="btn gold" href="${esc(ROOT)}academy/certificate.html">Сертификатты ашу</a></p>`);
    if (ex.rows.length) parts.push(`<h3 class="stu-sub">AO17 CS сынақтары</h3><ul class="ao-list stu-exams">${ex.rows.map((r) => `<li><b>${esc(T ? T.testLabel(r.mode) : r.mode)}</b>
      <span><span class="ao-badge ${r.pass ? "done" : "pending"}">${r.best}%${r.pass ? " · өтті" : ""}</span></span></li>`).join("")}</ul>`);
    if (avg.length) parts.push(`<h3 class="stu-sub">Академиялардағы орташа ұпай</h3><ul class="ao-list stu-exams">${avg.map(({ a, t }) => `<li><b>${esc(a.kk)}</b><span>${t.score}%</span></li>`).join("")}</ul>`);
    if (full.length) parts.push(`<h3 class="stu-sub">Толық аяқталған академиялар</h3><ul class="ao-list">${full.map(({ a, t }) => `<li><b>${esc(a.kk)}</b><span>${t.total} сабақтың бәрі ✓</span></li>`).join("")}</ul>`);
    box.innerHTML = parts.length ? parts.join("") : `<p class="ao-empty">Әзірге нәтиже жоқ. AO17 CS сынағын тапсырсаң немесе академия сабағын аяқтасаң, осында көрінеді.</p>
      <p><a class="btn" href="${esc(ROOT)}academy/exam.html">Сынақ тапсыру</a></p>`;
  }

  // Жоғарыдағы қысқа жиынтық: ашық және мерзімі өткен тапсырма, аяқталған сабақ, басталған академия
  function mySummary(ag, ac) {
    const box = $("[data-sum]", page);
    if (!box) return;
    const lessons = ac ? ac.list.reduce((n, { t }) => n + t.done, 0) : 0;
    const tiles = [
      ["Ашық тапсырма", ag ? ag.open.length : "-", "#stu-tasks", ""],
      ["Мерзімі өткен", ag ? ag.overdue : "-", "#stu-tasks", ag && ag.overdue ? " bad" : ""],
      ["Аяқталған сабақ", lessons, "#stu-acad", ""],
      ["Академия", ac ? ac.list.length : 0, "#stu-acad", ""],
    ];
    box.innerHTML = tiles.map(([k, v, h, c]) => `<a class="stu-tile${c}" href="${h}"><b>${esc(v)}</b><span>${esc(k)}</span></a>`).join("");
  }

  // ======================================================================== мұғалім тесттері (assets/js/ao-quiz.js; supabase/platform.sql: ao_tests, ao_quiz_*)
  // Мұғалім: тест банкі (құру, өңдеу, мәтіннен импорт, көшірме) → сыныпқа беру (ашылу/жабылу уақыты) → нәтижелер, талдау, журнал.
  // Оқушы: student.html?quiz=<тапсырма id> - сұрақтар жауапсыз келеді, жауап серверде сақталады, баға мен уақытты сервер шешеді.
  const QZ = () => window.AOQuiz;
  const nl = (s) => esc(s).replace(/\n/g, "<br>");
  // Сұрақтың жауап өрісі (оқушы беті мен мұғалімнің алдын ала көруі). q.o - [{i, t}] (сервер араластырған рет), a - қазіргі жауап
  function qField(q, k, a) {
    if (q.type === "one" || q.type === "many") {
      const multi = q.type === "many", on = new Set(multi ? (Array.isArray(a) ? a : []) : [a]);
      return `${multi ? '<p class="qz-tip">Барлық дұрыс нұсқаны белгіле.</p>' : ""}<div class="qz-opts-take">${q.o.map((o) => `<label class="qz-opt">
        <input type="${multi ? "checkbox" : "radio"}" name="qz${k}" value="${o.i}" data-qid="${esc(q.id)}"${on.has(o.i) ? " checked" : ""}> <span>${esc(o.t)}</span></label>`).join("")}</div>`;
    }
    const isNum = q.type === "num";
    return `<label class="qz-free"><span>${isNum ? "Жауап (сан, үтір не нүкте)" : "Жауап"}</span>
      <input class="qz-in" type="text" data-qid="${esc(q.id)}" maxlength="${isNum ? 40 : 500}" autocomplete="off"${isNum ? ' inputmode="decimal"' : ""} value="${esc(a == null ? "" : a)}"></label>`;
  }
  const qItem = (q, k, a) => `<li class="ao-card qz-item" id="qz-${k}" tabindex="-1"><fieldset><legend><span class="qz-n">${k + 1}-сұрақ · ${esc(dc(QZ().ptsOf(q)))} ұпай</span>
    <span class="qz-text">${nl(q.q)}</span></legend>${qField(q, k, a)}</fieldset></li>`;
  // Жауапты өрістерден оқу (бір сұрақ)
  function qRead(root, q) {
    const els = [...root.querySelectorAll(`[data-qid="${CSS.escape(q.id)}"]`)];
    if (q.type === "one") { const c = els.find((x) => x.checked); return c ? +c.value : null; }
    if (q.type === "many") return els.filter((x) => x.checked).map((x) => +x.value).sort((m, n) => m - n);
    return els[0] ? els[0].value : "";
  }
  const asTake = (q) => (q.o ? Object.assign({}, q, { o: q.o.map((t, i) => ({ i, t })) }) : q);   // банктегі сұрақ → оқушы көретін түр
  function openBank(id) {
    A.cur = null;
    loadClasses();
    renderBank($("[data-detail]", page), id);
  }

  // ---------- тест банкі ----------
  async function renderBank(box, openId) {
    const Q = QZ();
    box.innerHTML = '<p class="ao-empty">Жүктелуде…</p>';
    if (!Q) { box.innerHTML = '<p class="ao-empty">Тест модулі жүктелмеді: бетті жаңартыңыз.</p>'; return; }
    const c = await AO.client();
    const { data, error } = await c.from("ao_tests").select("*").order("updated_at", { ascending: false });
    if (error) { box.innerHTML = `<p class="ao-empty">${esc(migr(error) ? MIGR : AO.human(error))}</p>`; return; }
    const tests = data || [];
    const open = openId && tests.find((x) => x.id === openId);
    if (open) return renderEditor(box, open);
    box.innerHTML = `<h2>Тест банкі</h2>
      <p class="ao-hint">Тесті бір рет құрасыз, кез келген сыныпқа «Тесттер» қойындысынан бересіз. Дұрыс жауаптар оқушыға жіберілмейді: баға мен уақытты сервер тексереді.</p>
      <form class="ao-inline" data-form="tnew"><input name="title" maxlength="160" required placeholder="Мысалы, 7-сынып: алгоритмдер, бақылау 1" aria-label="Жаңа тест атауы"><button class="btn gold" type="submit">Тест құру</button></form>
      <ul class="qz-tests">${tests.length ? tests.map((t) => `<li class="qz-test"><div><b>${esc(t.title)}</b>
          <span>${t.questions.length} сұрақ · ${Q.maxScore(t.questions)} ұпай · ${t.time_limit ? t.time_limit + " мин" : "уақыт шексіз"} · ${t.attempts} әрекет · өзгерді ${esc(ago(t.updated_at))}</span></div>
          <span class="qz-acts"><button class="btn" type="button" data-tedit="${t.id}">Өңдеу</button><button class="btn ghost" type="button" data-tcopy="${t.id}">Көшірме</button><button class="btn ghost danger" type="button" data-tdel="${t.id}">Өшіру</button></span></li>`).join("")
        : '<li class="ao-empty">Әзірге тест жоқ. Атауын жазып, «Тест құру» басыңыз.</li>'}</ul>
      <p class="ao-msg" role="status" aria-live="polite" data-bmsg></p>
      <div data-trash></div>`;
    // өшірілген тесттер: соңғы күйі тарихта (ao_test_versions, reason = delete); қайтарылғанда жаңа тест болып ашылады
    c.from("ao_test_versions").select("id,test_id,title,questions,saved_at").eq("reason", "delete").order("saved_at", { ascending: false }).limit(50).then((r) => {
      const ids = new Set(tests.map((x) => x.id)), seen = new Set();
      const gone = (r.error ? [] : r.data || []).filter((v) => !ids.has(v.test_id) && !seen.has(v.test_id) && seen.add(v.test_id)).slice(0, 20);
      const tb = $("[data-trash]", box);
      if (!tb || !gone.length) return;
      tb.innerHTML = `<details class="qz-trash"><summary>Өшірілген тесттер (${gone.length})</summary>
        <p class="ao-hint">Тест мазмұнымен және баптауымен қайтады, бірақ сыныптарға қайта беру керек: тапсырмалар мен оқушылардың нәтижелері өшкен.</p>
        <ul class="qz-hlist">${gone.map((v) => `<li><div><b>${esc(v.title)}</b><span>${(v.questions || []).length} сұрақ · өшірілді ${esc(fmt(v.saved_at))}</span></div>
          <button class="btn ghost" type="button" data-tback="${v.id}">Қайтару</button></li>`).join("")}</ul></details>`;
      tb.querySelectorAll("[data-tback]").forEach((b) => b.addEventListener("click", async () => {
        let id;
        try { id = await AO.rpc("ao_test_restore", { p_version: +b.dataset.tback }); } catch (err) { return msg(bm, migr(err) ? MIGR : AO.human(err), true); }
        renderBank(box, id);
      }));
    });
    const bm = $("[data-bmsg]", box), byId = (b, k) => tests.find((x) => x.id === +b.dataset[k]);
    $('[data-form="tnew"]', box).addEventListener("submit", async (e) => {
      e.preventDefault();
      const r = await c.from("ao_tests").insert({ title: e.target.title.value.trim() }).select("*").single();
      if (r.error) return msg(bm, migr(r.error) ? MIGR : AO.human(r.error), true);
      renderEditor(box, r.data);
    });
    box.querySelectorAll("[data-tedit]").forEach((b) => b.addEventListener("click", () => renderEditor(box, byId(b, "tedit"))));
    box.querySelectorAll("[data-tcopy]").forEach((b) => b.addEventListener("click", async () => {
      const t = byId(b, "tcopy");
      const rec = { title: (t.title + " (көшірме)").slice(0, 160), intro: t.intro, questions: t.questions, time_limit: t.time_limit, attempts: t.attempts, shuffle: t.shuffle, reveal: t.reveal, pass_pct: t.pass_pct };
      const r = await c.from("ao_tests").insert(rec).select("*").single();
      if (r.error) return msg(bm, AO.human(r.error), true);
      renderEditor(box, r.data);
    }));
    box.querySelectorAll("[data-tdel]").forEach((b) => b.addEventListener("click", async () => {
      const t = byId(b, "tdel");
      if (!confirm(`«${t.title}» тестін өшіресіз бе? Оны берген барлық сынып тапсырмасы мен оқушылардың нәтижелері де өшеді. Тесттің өзін кейін «Өшірілген тесттер» бөлімінен қайтаруға болады, нәтижелер қайтпайды.`)) return;
      const r = await c.from("ao_tests").delete().eq("id", t.id);
      if (r.error) return msg(bm, AO.human(r.error), true);
      renderBank(box);
    }));
  }

  // ---------- тест редакторы ----------
  function renderEditor(box, t0) {
    const Q = QZ(), t = Q.clone(t0), qs = t.questions;
    let dirty = false;
    const typeOpts = (v) => Object.entries(Q.TYPES).map(([k, x]) => `<option value="${k}"${k === v ? " selected" : ""}>${esc(x)}</option>`).join("");
    box.innerHTML = `<p><button class="ao-link-btn" type="button" data-back>← Тест банкі</button></p>
      <h2 data-ttitle>${esc(t.title)}</h2>
      <form class="qz-set" data-form="tset">
        <label class="ao-wide">Атауы<input name="title" maxlength="160" required value="${esc(t.title)}"></label>
        <label class="ao-wide">Оқушыға нұсқау (міндетті емес)<textarea name="intro" maxlength="2000" rows="2">${esc(t.intro)}</textarea></label>
        <label>Уақыт шегі, минут<input name="time_limit" type="number" min="1" max="300" value="${t.time_limit == null ? "" : t.time_limit}" placeholder="шексіз"></label>
        <label>Әрекет саны<input name="attempts" type="number" min="1" max="10" value="${t.attempts}" required></label>
        <label>Өту шегі, %<input name="pass_pct" type="number" min="0" max="100" value="${t.pass_pct}" required></label>
        <label>Оқушыға нәтиже<select name="reveal">${Object.entries(Q.REVEAL).map(([k, x]) => `<option value="${k}"${k === t.reveal ? " selected" : ""}>${esc(x)}</option>`).join("")}</select></label>
        <label class="qz-check"><input name="shuffle" type="checkbox"${t.shuffle ? " checked" : ""}> Әр оқушыға сұрақ пен нұсқа ретін араластыру</label>
      </form>
      <div class="qz-qhead"><h3>Сұрақтар <small data-qcount></small></h3>
        <span class="qz-acts">${Object.entries(Q.TYPES).map(([k, x]) => `<button class="btn ghost" type="button" data-qadd="${k}">+ ${esc(x)}</button>`).join("")}</span></div>
      <ol class="qz-qs" data-qs></ol>
      <details class="qz-import"><summary>Мәтіннен қосу не мәтінмен көшіру</summary>
        <p class="ao-hint">Әр сұрақ «?» деп басталады, «? (2) …» - 2 ұпай. Нұсқалар: «*» дұрыс, «-» қате (бірнеше «*» - бірнеше дұрыс жауап). «=» мәтін жауап (бірнешеуі болуы мүмкін), «# 3.14 ± 0.01» сан жауап, «!» түсіндірме.</p>
        <textarea data-imp rows="8" placeholder="? 2+2 нешеге тең?&#10;- 3&#10;* 4&#10;- 5&#10;! Екі мен екі - төрт&#10;&#10;? Қазақстанның астанасы&#10;= Астана" aria-label="Сұрақтар мәтіні"></textarea>
        <p><button class="btn" type="button" data-impgo>Сұрақтарды қосу</button> <button class="btn ghost" type="button" data-expcopy>Бүкіл тестті мәтінмен көшіру</button></p>
      </details>
      <div class="qz-save"><button class="btn gold" type="button" data-tsave>Сақтау</button><button class="btn ghost" type="button" data-tprev>Оқушы көзімен</button><button class="btn ghost" type="button" data-thist>Нұсқалар тарихы</button>
        <span class="ao-msg" role="status" aria-live="polite" data-emsg></span></div>
      <div data-hist></div>
      <div data-prev></div>`;
    const list = $("[data-qs]", box), em = $("[data-emsg]", box), f = $('[data-form="tset"]', box), c = AO.client();
    function qHtml(q, i) {
      let body;
      if (q.type === "one" || q.type === "many") {
        const ok = new Set(q.type === "one" ? [q.a] : q.a);
        body = `<ul class="qz-opts">${q.o.map((o, j) => `<li><label class="qz-ok"><input type="${q.type === "one" ? "radio" : "checkbox"}" name="ok${i}" data-ok="${j}"${ok.has(j) ? " checked" : ""}>
            <span class="sr-only">${i + 1}-сұрақ, ${j + 1}-нұсқа дұрыс</span></label>
          <input data-o="${j}" maxlength="300" value="${esc(o)}" placeholder="${j + 1}-нұсқа" aria-label="${i + 1}-сұрақ, ${j + 1}-нұсқа">
          ${q.o.length > 2 ? `<button class="ao-link-btn danger" type="button" data-odel="${j}" aria-label="${j + 1}-нұсқаны өшіру">✕</button>` : ""}</li>`).join("")}</ul>
          ${q.o.length < 8 ? '<button class="ao-link-btn" type="button" data-oadd>+ нұсқа</button>' : ""}
          <p class="qz-tip">${q.type === "one" ? "Дұрыс нұсқаны сол жақтағы дөңгелекпен белгілеңіз." : "Барлық дұрыс нұсқаны белгілеңіз: оқушы бәрін дәл тапса ғана ұпай алады."}</p>`;
      } else if (q.type === "text") {
        body = `<label class="qz-wide">Дұрыс жауаптар, әр жолға біреу (бас әріп, артық бос орын, соңғы нүкте есепке алынбайды)<textarea data-ta rows="2">${esc(q.a.join("\n"))}</textarea></label>`;
      } else {
        body = `<div class="qz-num"><label>Дұрыс сан<input data-nv type="number" step="any" value="${esc(q.a.v)}"></label>
          <label>Рұқсат етілген ауытқу (±)<input data-nt type="number" step="any" min="0" value="${esc(q.a.tol || 0)}"></label></div>`;
      }
      return `<li class="qz-q" data-qi="${i}"><div class="qz-qbar"><b>${i + 1}</b>
          <select data-type aria-label="${i + 1}-сұрақтың түрі">${typeOpts(q.type)}</select>
          <label class="qz-pts">Ұпай<input data-pts type="number" min="0.5" max="10" step="0.5" value="${esc(Q.ptsOf(q))}"></label>
          <span class="qz-acts"><button class="ao-link-btn" type="button" data-up${i ? "" : " disabled"} aria-label="${i + 1}-сұрақты жоғары">↑</button>
            <button class="ao-link-btn" type="button" data-down${i < qs.length - 1 ? "" : " disabled"} aria-label="${i + 1}-сұрақты төмен">↓</button>
            <button class="ao-link-btn" type="button" data-dup>Көшіру</button><button class="ao-link-btn danger" type="button" data-del>Өшіру</button></span></div>
        <textarea data-q rows="2" maxlength="2000" placeholder="Сұрақ мәтіні" aria-label="${i + 1}-сұрақ мәтіні">${esc(q.q)}</textarea>
        ${body}
        <label class="qz-wide qz-exl">Түсіндірме, талдауда көрінеді (міндетті емес)<textarea data-ex rows="1" maxlength="1000">${esc(q.ex || "")}</textarea></label></li>`;
    }
    function draw() {
      list.innerHTML = qs.length ? qs.map(qHtml).join("") : '<li class="ao-empty">Сұрақ жоқ: жоғарыдан түрін таңдап қосыңыз не мәтіннен импорттаңыз.</li>';
      $("[data-qcount]", box).textContent = `${qs.length} сұрақ · ${Q.maxScore(qs)} ұпай`;
    }
    function convert(q, type) {
      const o = q.o && q.o.length >= 2 ? q.o : ["", "", ""], n = { id: q.id, type, q: q.q };
      if (q.pts != null) n.pts = q.pts;
      if (q.ex) n.ex = q.ex;
      if (type === "one") { n.o = o; n.a = q.type === "many" ? q.a[0] || 0 : q.type === "one" ? q.a : 0; }
      else if (type === "many") { n.o = o; n.a = q.type === "one" ? [q.a] : q.type === "many" ? q.a : [0]; }
      else if (type === "text") n.a = q.type === "text" ? q.a : [""];
      else n.a = q.type === "num" ? q.a : { v: 0, tol: 0 };
      return n;
    }
    const at = (e) => { const li = e.target.closest("[data-qi]"); return li ? +li.dataset.qi : -1; };
    const touch = () => { dirty = true; msg(em, ""); };
    list.addEventListener("input", (e) => {
      const i = at(e), q = qs[i], d = e.target.dataset, v = e.target.value;
      if (!q) return;
      if ("q" in d) q.q = v;
      else if ("o" in d) q.o[+d.o] = v;
      else if ("ta" in d) q.a = v.split("\n").map((x) => x.trim()).filter(Boolean);
      else if ("nv" in d) q.a.v = v === "" ? NaN : +v;
      else if ("nt" in d) q.a.tol = v === "" ? 0 : +v;
      else if ("ex" in d) { if (v.trim()) q.ex = v; else delete q.ex; }
      else if ("pts" in d) { if (+v === 1 || v === "") delete q.pts; else q.pts = +v; }
      else return;
      touch();
    });
    list.addEventListener("change", (e) => {
      const i = at(e), q = qs[i], d = e.target.dataset;
      if (!q) return;
      if ("ok" in d) {
        const j = +d.ok;
        if (q.type === "one") q.a = j;
        else q.a = e.target.checked ? [...new Set([...q.a, j])].sort((m, n) => m - n) : q.a.filter((x) => x !== j);
      } else if ("type" in d) { qs[i] = convert(q, e.target.value); draw(); }
      else return;
      touch();
    });
    list.addEventListener("click", (e) => {
      const b = e.target.closest("button"), i = at(e), q = qs[i];
      if (!b || !q) return;
      const d = b.dataset;
      if ("up" in d && i > 0) [qs[i - 1], qs[i]] = [qs[i], qs[i - 1]];
      else if ("down" in d && i < qs.length - 1) [qs[i + 1], qs[i]] = [qs[i], qs[i + 1]];
      else if ("dup" in d) { const n = Q.clone(q); n.id = Q.newId(qs); qs.splice(i + 1, 0, n); }
      else if ("del" in d) { if ((q.q.trim() || (q.o || []).some((o) => o.trim())) && !confirm(`${i + 1}-сұрақты өшіресіз бе?`)) return; qs.splice(i, 1); }
      else if ("oadd" in d) q.o.push("");
      else if ("odel" in d) {
        const j = +d.odel;
        q.o.splice(j, 1);
        if (q.type === "one") q.a = q.a === j ? 0 : q.a > j ? q.a - 1 : q.a;
        else { q.a = q.a.filter((x) => x !== j).map((x) => (x > j ? x - 1 : x)); if (!q.a.length) q.a = [0]; }
      } else return;
      touch();
      draw();
    });
    box.querySelectorAll("[data-qadd]").forEach((b) => b.addEventListener("click", () => {
      if (qs.length >= Q.LIMITS.questions) return msg(em, "Тестте ең көбі 100 сұрақ", true);
      qs.push(Q.blank(b.dataset.qadd, qs));
      touch(); draw();
      const last = list.lastElementChild; if (last) { last.scrollIntoView({ block: "center" }); const ta = $("[data-q]", last); if (ta) ta.focus(); }
    }));
    f.addEventListener("input", touch);
    $("[data-impgo]", box).addEventListener("click", () => {
      const r = Q.parse($("[data-imp]", box).value);
      if (r.errors.length) return msg(em, r.errors.slice(0, 3).map((x) => x.msg).join("; ") + (r.errors.length > 3 ? ` (тағы ${r.errors.length - 3})` : ""), true);
      if (qs.length + r.questions.length > Q.LIMITS.questions) return msg(em, "Тестте ең көбі 100 сұрақ", true);
      r.questions.forEach((q) => { q.id = Q.newId(qs); qs.push(q); });
      $("[data-imp]", box).value = "";
      touch(); draw();
      msg(em, `${r.questions.length} сұрақ қосылды. Сақтауды ұмытпаңыз.`);
    });
    $("[data-expcopy]", box).addEventListener("click", (e) => copy(Q.serialize(qs), e.currentTarget));
    $("[data-tprev]", box).addEventListener("click", () => {
      const pv = $("[data-prev]", box);
      pv.innerHTML = qs.length ? `<h3>Оқушы көзімен (жауаптар сақталмайды)</h3><ol class="qz-take">${qs.map((q, k) => qItem(asTake(q), k, null)).join("")}</ol>` : "";
      if (qs.length) pv.scrollIntoView({ block: "start" });
    });
    $("[data-back]", box).addEventListener("click", () => { if (!dirty || confirm("Сақталмаған өзгерістер жоғалады. Шығасыз ба?")) renderBank(box); });
    // нұсқалар тарихы (ao_test_versions): әр сақтаудың алдындағы күйі; кез келгеніне қайтуға болады (ao_test_restore)
    $("[data-thist]", box).addEventListener("click", async () => {
      const hb = $("[data-hist]", box);
      hb.innerHTML = '<p class="ao-empty">Жүктелуде…</p>';
      const r = await (await c).from("ao_test_versions").select("id,title,questions,time_limit,attempts,pass_pct,saved_at").eq("test_id", t.id).order("saved_at", { ascending: false }).order("id", { ascending: false }).limit(30);
      if (r.error) { hb.innerHTML = `<p class="ao-empty">${esc(migr(r.error) ? MIGR : AO.human(r.error))}</p>`; return; }
      const rows = r.data || [];
      hb.innerHTML = `<section class="qz-hist" aria-labelledby="qz-hist-h"><h3 id="qz-hist-h">Нұсқалар тарихы</h3>
        <p class="ao-hint">Әр сақтаудың алдындағы күйі (соңғы 30). Ескі нұсқаға қайтсаңыз, қазіргі күйі де тарихта қалады. Оқушылар бастаған тесттің сұрақтары өзгермейді.</p>
        ${rows.length ? `<ol class="qz-hlist">${rows.map((v) => `<li><div><b>${esc(fmt(v.saved_at))}</b><span>${esc(v.title)} · ${(v.questions || []).length} сұрақ · ${Q.maxScore(v.questions || [])} ұпай · ${v.time_limit ? v.time_limit + " мин" : "уақыт шексіз"} · өту шегі ${v.pass_pct}%</span></div>
          <button class="btn ghost" type="button" data-hver="${v.id}">Осы нұсқаға қайту</button></li>`).join("")}</ol>`
          : '<p class="ao-empty">Әзірге тарих жоқ: тестті өзгертіп сақтағанда алдыңғы нұсқасы осында шығады.</p>'}</section>`;
      hb.querySelectorAll("[data-hver]").forEach((b) => b.addEventListener("click", async () => {
        if (!confirm(dirty ? "Сақталмаған өзгерістер жоғалады, тест таңдалған нұсқаға қайтады. Растайсыз ба?" : "Тест таңдалған нұсқаға қайтады (қазіргі күйі тарихта қалады). Растайсыз ба?")) return;
        let id;
        try { id = await AO.rpc("ao_test_restore", { p_version: +b.dataset.hver }); }
        catch (err) { return msg(em, /көшірмесін/.test(String(err && err.message)) ? "Бұл тестті оқушылар бастаған: сұрақтары өзгермейді. Ескі нұсқаны банктен «Көшірме» арқылы жаңа тест етіп алыңыз." : AO.human(err), true); }
        const n = await (await c).from("ao_tests").select("*").eq("id", id).single();
        if (n.error) return msg(em, AO.human(n.error), true);
        renderEditor(box, n.data);
        msg($("[data-emsg]", box), "Нұсқа қалпына келді ✓");
      }));
    });
    $("[data-tsave]", box).addEventListener("click", async () => {
      if (!f.reportValidity()) return;
      list.querySelectorAll(".qz-bad").forEach((x) => x.classList.remove("qz-bad"));
      const errs = Q.check(qs);
      if (errs.length) {
        msg(em, Q.errText(errs[0]) + (errs.length > 1 ? ` (тағы ${errs.length - 1} қате)` : ""), true);
        errs.forEach((x) => { const li = list.querySelector(`[data-qi="${x.i - 1}"]`); if (li) li.classList.add("qz-bad"); });
        const first = list.querySelector(".qz-bad"); if (first) first.scrollIntoView({ block: "center" });
        return;
      }
      const rec = { title: f.title.value.trim(), intro: f.intro.value, time_limit: f.time_limit.value ? +f.time_limit.value : null, attempts: +f.attempts.value,
        pass_pct: +f.pass_pct.value, reveal: f.reveal.value, shuffle: f.shuffle.checked, questions: qs };
      const r = await (await c).from("ao_tests").update(rec).eq("id", t.id).select("*").single();
      if (r.error) return msg(em, /көшірмесін/.test(String(r.error.message)) ? "Бұл тестті оқушылар бастаған: сұрақтарды өзгерту үшін банктен «Көшірме» жасаңыз. Атауын, уақытын, әрекет санын өзгертуге болады." : AO.human(r.error), true);
      dirty = false;
      $("[data-ttitle]", box).textContent = rec.title;
      msg(em, "Сақталды ✓");
    });
    draw();
  }

  // ---------- сынып: тесттер ----------
  const winText = (a, now) => {
    const o = a.opens_at && Date.parse(a.opens_at), d = a.due_at && Date.parse(a.due_at);
    const st = o && now < o ? ["pending", "ашылмаған"] : d && now >= d ? ["overdue", "жабық"] : ["open", "ашық"];
    return `${o ? "ашылады " + esc(fmt(a.opens_at)) : "бірден ашық"} · ${d ? "жабылады " + esc(fmt(a.due_at)) : "мерзімсіз"} <span class="ao-badge ${st[0]}">${st[1]}</span>`;
  };
  async function paneTests(k, el, out) {
    const Q = QZ();
    el.innerHTML = '<p class="ao-empty">Жүктелуде…</p>';
    if (!Q) { el.innerHTML = ""; return msg(out, "Тест модулі жүктелмеді: бетті жаңартыңыз", true); }
    const c = await AO.client();
    let list, tests, rows, members;
    try {
      const r1 = await c.from("ao_assignments").select("id,kind,target,title,opens_at,due_at,created_at").eq("class_id", k.id).eq("kind", "quiz").order("created_at", { ascending: false });
      if (r1.error) throw r1.error;
      const r2 = await c.from("ao_tests").select("id,title,questions").order("updated_at", { ascending: false });
      if (r2.error) throw r2.error;
      list = r1.data || []; tests = (r2.data || []).filter((t) => t.questions.length);
      [rows, members] = await Promise.all([AO.rpc("ao_quiz_class", { p_class: k.id }), AO.rpc("ao_admin_members", { p_class: k.id })]);
      rows = rows || []; members = members || [];
    } catch (err) { el.innerHTML = `<p class="ao-empty">${esc(migr(err) ? MIGR : AO.human(err))}</p>`; return; }
    const now = Date.now();
    const sum = (a) => {
      const rs = rows.filter((r) => r.assignment_id === a.id), done = rs.filter((r) => r.best != null);
      const ps = done.map((r) => Q.pct(+r.best, +r.max)).filter((p) => p != null);
      return { done: done.length, going: rs.filter((r) => r.in_progress).length, avg: ps.length ? Math.round(ps.reduce((x, y) => x + y, 0) / ps.length) : null };
    };
    el.innerHTML = `${tests.length ? `<form class="ao-assign-form" data-form="qassign">
        <label>Тест<select name="test" required>${tests.map((t) => `<option value="${t.id}">${esc(t.title)} (${t.questions.length} сұрақ)</option>`).join("")}</select></label>
        <label>Ашылады<input type="datetime-local" name="opens"></label>
        <label>Жабылады<input type="datetime-local" name="due"></label>
        <button class="btn" type="submit">Тестті беру</button></form>`
      : '<p class="ao-empty">Сұрағы бар тест әлі жоқ.</p>'}
      <p class="ao-hint">Тест «Тест банкінде» құрылады. Ашылу уақыты бос болса - бірден ашық. Жабылу уақыты келгенде басталған әрекеттер сақталған жауаптармен өзі тапсырылады.
        <button class="ao-link-btn" type="button" data-bankgo>Тест банкін ашу</button></p>
      ${list.length ? `<p class="qz-acts"><button class="btn ghost" type="button" data-gbook>Тест журналы (CSV)</button></p>` : ""}
      <ul class="ao-assign-list">${list.length ? list.map((a) => { const s = sum(a); return `<li class="ao-assign" data-qa="${a.id}">
        <div class="ao-assign-head"><b>${esc(a.title)}</b><span>${winText(a, now)}</span>
          <span class="ao-assign-sum">Тапсырды: <b>${s.done}</b> / ${members.length}${s.going ? ` · қазір жазып отыр: ${s.going}` : ""}${s.avg != null ? ` · орташа ${s.avg}%` : ""}</span>
          <span class="ao-assign-acts"><button class="ao-link-btn" type="button" data-qres>Нәтижелер</button> · <button class="ao-link-btn" type="button" data-qwin>Уақытын өзгерту</button>
            ${!a.due_at || Date.parse(a.due_at) > now ? ' · <button class="ao-link-btn" type="button" data-qclose>Қазір жабу</button>' : ""} · <button class="ao-link-btn danger" type="button" data-qdel>Өшіру</button></span></div>
        <form class="ao-assign-form" data-qwinf hidden><label>Ашылады<input type="datetime-local" name="opens" value="${toLocal(a.opens_at)}"></label>
          <label>Жабылады<input type="datetime-local" name="due" value="${toLocal(a.due_at)}"></label><button class="btn" type="submit">Сақтау</button></form></li>`; }).join("")
        : '<li class="ao-empty">Бұл сыныпқа әлі тест берілмеген.</li>'}</ul>
      <div data-qdetail></div>`;
    $("[data-bankgo]", el).addEventListener("click", () => openBank());
    const win = (fo) => {
      const o = fromLocal(fo.opens.value), d = fromLocal(fo.due.value);
      if (o && d && Date.parse(o) >= Date.parse(d)) { msg(out, "Ашылу уақыты жабылу уақытынан ерте болуы керек", true); return null; }
      return { opens_at: o, due_at: d };
    };
    const fa = $('[data-form="qassign"]', el);
    if (fa) fa.addEventListener("submit", async (e) => {
      e.preventDefault();
      const t = tests.find((x) => x.id === +fa.test.value), w = win(fa);
      if (!t || !w) return;
      const r = await c.from("ao_assignments").insert(Object.assign({ class_id: k.id, kind: "quiz", target: "t" + t.id, title: t.title.slice(0, 160) }, w));
      if (r.error) return msg(out, r.error.code === "23505" ? "Бұл тест бұл сыныпқа бұрын берілген" : migr(r.error) ? MIGR : AO.human(r.error), true);
      msg(out, "Тест берілді ✓");
      paneTests(k, el, out);
    });
    const gb = $("[data-gbook]", el);
    if (gb) gb.addEventListener("click", () => {
      const g = Q.gradebook(list.slice().reverse().map((a) => ({ id: a.id, title: a.title })), members, rows);
      saveCsv(`${k.title} - тесттер.csv`, [g.head, ...g.body]);
    });
    el.querySelectorAll("[data-qa]").forEach((li) => {
      const a = list.find((x) => x.id === +li.dataset.qa), wf = $("[data-qwinf]", li);
      $("[data-qres]", li).addEventListener("click", () => quizResults(a.id, $("[data-qdetail]", el), out, () => paneTests(k, el, out)));
      $("[data-qwin]", li).addEventListener("click", () => { wf.hidden = !wf.hidden; });
      wf.addEventListener("submit", async (e) => {
        e.preventDefault();
        const w = win(wf); if (!w) return;
        const r = await c.from("ao_assignments").update(w).eq("id", a.id);
        if (r.error) return msg(out, AO.human(r.error), true);
        msg(out, "Уақыты өзгерді ✓"); paneTests(k, el, out);
      });
      const cl = $("[data-qclose]", li);
      if (cl) cl.addEventListener("click", async () => {
        if (!confirm(`«${a.title}» тестін қазір жабасыз ба? Жазып отырғандардың жауаптары сақталған күйінде тапсырылады.`)) return;
        const r = await c.from("ao_assignments").update({ due_at: new Date().toISOString(), opens_at: a.opens_at && Date.parse(a.opens_at) < Date.now() ? a.opens_at : null }).eq("id", a.id);
        if (r.error) return msg(out, AO.human(r.error), true);
        msg(out, "Тест жабылды ✓"); paneTests(k, el, out);
      });
      $("[data-qdel]", li).addEventListener("click", async () => {
        if (!confirm(`«${a.title}» тапсырмасын өшіресіз бе? Оқушылардың осы тесттегі нәтижелері де өшеді. Тесттің өзі банкте қалады.`)) return;
        const r = await c.from("ao_assignments").delete().eq("id", a.id);
        if (r.error) return msg(out, AO.human(r.error), true);
        msg(out, "Өшірілді ✓"); paneTests(k, el, out);
      });
    });
  }

  // Бір тапсырманың нәтижесі: жиынтық, үлестірім, оқушылар (әрекеттері, қолмен ұпай, қосымша әрекет), сұрақ талдауы, CSV
  async function quizResults(aid, box, out, back) {
    const Q = QZ();
    box.innerHTML = '<p class="ao-empty">Жүктелуде…</p>';
    let r;
    try { r = await AO.rpc("ao_quiz_results", { p_assignment: aid }); } catch (err) { box.innerHTML = ""; return msg(out, AO.human(err), true); }
    const t = r.test, qs = t.questions, S = Q.stats(r.members, t.pass), I = Q.items(qs, r.members);
    const BINS = ["0-19%", "20-39%", "40-59%", "60-79%", "80-100%"], top = Math.max(1, ...S.bins);
    const state = (m) => {
      const b = Q.best(m.attempts), open = m.attempts.find((x) => !x.submitted_at);
      if (open) return ["late", "Жазып отыр"];
      if (!b) return ["pending", "Бастамаған"];
      return Q.pct(+b.score, +b.max) >= t.pass ? ["done", "Өтті"] : ["overdue", "Өтпеді"];
    };
    const attemptHtml = (m, x) => `<div class="qz-att"><p><b>${x.n}-әрекет</b> · басталды ${esc(fmt(x.started_at))} · ${x.submitted_at ? `тапсырды ${esc(fmt(x.submitted_at))} · <b>${dc(x.score)} / ${dc(x.max)}</b> (${Q.pct(+x.score, +x.max)}%)` : "әлі жазып отыр"}
        <button class="ao-link-btn danger" type="button" data-qreset="${x.id}">Әрекетті өшіру</button></p>
      ${x.submitted_at ? `<div class="ao-table-wrap"><table class="ao-table qz-ans"><thead><tr><th scope="col">Сұрақ</th><th scope="col">Жауабы</th><th scope="col">Ұпай</th></tr></thead><tbody>
        ${qs.map((q, i) => { const d = (x.detail || {})[q.id] || { got: 0, pts: Q.ptsOf(q) }, a = (x.answers || {})[q.id]; return `<tr class="${+d.got >= +d.pts ? "ok" : "bad"}">
          <td>${i + 1}. ${esc(String(q.q).slice(0, 90))}</td><td>${esc(Q.answerText(q, a))}${d.manual ? ' <span class="ao-badge open">қолмен</span>' : ""}</td>
          <td><span class="qz-ov"><input type="number" min="0" max="${esc(d.pts)}" step="0.5" value="${esc(d.got)}" data-ovin aria-label="${esc(m.display_name || m.email)}, ${i + 1}-сұрақ ұпайы"> / ${esc(d.pts)}
            <button class="ao-link-btn" type="button" data-ov="${x.id}|${esc(q.id)}">Сақтау</button>${d.manual ? `<button class="ao-link-btn" type="button" data-ovauto="${x.id}|${esc(q.id)}">Автоматты</button>` : ""}</span></td></tr>`; }).join("")}
        </tbody></table></div>` : ""}</div>`;
    box.innerHTML = `<section class="qz-res" tabindex="-1"><h3>${esc(r.assignment.title)}: нәтижелер</h3>
      <div class="qz-tiles"><span><b>${S.submitted} / ${S.members}</b>тапсырды</span><span><b>${S.avg == null ? "-" : S.avg + "%"}</b>орташа</span>
        <span><b>${S.median == null ? "-" : S.median + "%"}</b>медиана</span><span><b>${S.pass}</b>өтті (≥ ${t.pass}%)</span><span><b>${S.started - S.submitted}</b>жазып отыр</span></div>
      ${S.submitted ? `<h4>Үлестірім</h4><ul class="qz-bins">${S.bins.map((n, i) => `<li><span>${BINS[i]}</span><meter min="0" max="${top}" value="${n}" aria-label="${BINS[i]}: ${n} оқушы"></meter><b>${n}</b></li>`).join("")}</ul>` : ""}
      <h4>Оқушылар</h4>
      <div class="ao-table-wrap"><table class="ao-table"><thead><tr><th scope="col">Оқушы</th><th scope="col">Әрекет</th><th scope="col">Ең жақсы</th><th scope="col">Күйі</th><th scope="col"><span class="sr-only">Әрекеттер</span></th></tr></thead><tbody>
        ${r.members.map((m, i) => { const b = Q.best(m.attempts), [sc, sl] = state(m), allowed = t.attempts + m.extra; return `<tr>
          <td>${esc(m.display_name || m.email)}<small>${esc(m.email)}</small></td><td>${m.attempts.length} / ${allowed}${m.extra ? `<small>қосымша: ${m.extra}</small>` : ""}</td>
          <td>${b ? `${Q.pct(+b.score, +b.max)}%<small>${dc(b.score)} / ${dc(b.max)}</small>` : "-"}</td><td><span class="ao-badge ${sc}">${sl}</span></td>
          <td><button class="ao-link-btn" type="button" data-mopen="${i}"${m.attempts.length ? "" : " disabled"}>Жауаптары</button>
            ${m.extra < 5 ? ` · <button class="ao-link-btn" type="button" data-extra="${i}">+1 әрекет</button>` : ""}${m.extra ? ` · <button class="ao-link-btn" type="button" data-unextra="${i}">Қосымшаны алу</button>` : ""}</td></tr>`; }).join("") || '<tr><td colspan="5" class="ao-empty">Сыныпта оқушы жоқ.</td></tr>'}
      </tbody></table></div>
      <div data-mdetail></div>
      ${S.submitted ? `<h4>Сұрақ талдауы</h4><p class="ao-hint">Әр оқушының ең жақсы әрекеті бойынша. Дұрыс жауабы аз сұрақты сабақта қайта түсіндіру керек болуы мүмкін.</p>
        <div class="ao-table-wrap"><table class="ao-table qz-items"><thead><tr><th scope="col">Сұрақ</th><th scope="col">Дұрыс</th><th scope="col">Жиі қате жауап</th><th scope="col">Бос</th></tr></thead><tbody>
        ${I.map((x, i) => `<tr${x.pct != null && x.pct < 50 ? ' class="bad"' : ""}><td>${i + 1}. ${esc(String(x.q.q).slice(0, 120))}<small>дұрысы: ${esc(Q.correctText(x.q))}</small></td>
          <td><meter min="0" max="100" low="50" high="80" optimum="100" value="${x.pct || 0}" aria-label="${i + 1}-сұрақ: ${x.pct}% дұрыс"></meter> ${x.pct}%<small>${x.right} / ${x.n}</small></td>
          <td>${x.wrong ? `${esc(x.wrong.t)}<small>${x.wrong.n} оқушы</small>` : "-"}</td><td>${x.blank}</td></tr>`).join("")}</tbody></table></div>` : ""}
      <p class="qz-acts">${S.submitted ? '<button class="btn ghost" type="button" data-rcsv>Нәтижелер (CSV)</button>' : ""}<button class="btn ghost" type="button" data-rclose>Жабу</button></p></section>`;
    const sec = $(".qz-res", box);
    sec.focus();
    const reload = () => quizResults(aid, box, out, back);
    const call = async (fn, args, ok) => {
      try { await AO.rpc(fn, args); } catch (err) { return msg(out, AO.human(err), true); }
      msg(out, ok);
      reload();
    };
    sec.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      const d = b.dataset;
      if ("mopen" in d) {
        const m = r.members[+d.mopen], md = $("[data-mdetail]", sec);
        md.innerHTML = `<div class="qz-member"><h4>${esc(m.display_name || m.email)}</h4>${m.attempts.map((x) => attemptHtml(m, x)).join("")}</div>`;
        md.scrollIntoView({ block: "nearest" });
      } else if ("extra" in d || "unextra" in d) {
        const m = r.members[+(d.extra || d.unextra)];
        call("ao_quiz_extra", { p_assignment: aid, p_user: m.user_id, p_extra: "extra" in d ? m.extra + 1 : 0 }, "extra" in d ? "Қосымша әрекет берілді ✓" : "Қосымша әрекет алынды ✓");
      } else if ("ov" in d || "ovauto" in d) {
        const [att, qid] = (d.ov || d.ovauto).split("|"), inp = $("[data-ovin]", b.closest(".qz-ov"));
        if ("ov" in d && (inp.value === "" || !inp.checkValidity())) return msg(out, "Ұпай 0-ден сұрақтың ұпайына дейін", true);
        call("ao_quiz_override", { p_attempt: +att, p_qid: qid, p_pts: "ov" in d ? +inp.value : null }, "Ұпай сақталды ✓");
      } else if ("qreset" in d) {
        if (!confirm("Бұл әрекетті өшіресіз бе? Оқушы тестті қайта тапсыра алады, бұл әрекеттің жауаптары жоғалады.")) return;
        call("ao_quiz_reset", { p_attempt: +d.qreset }, "Әрекет өшірілді ✓");
      } else if ("rcsv" in d) {
        const head = ["Оқушы", "Email", "Әрекет", "Ұпай", "Макс", "%", "Тапсырды", ...qs.map((q, i) => `${i + 1}-сұрақ`)];
        const body = [];
        r.members.forEach((m) => m.attempts.filter((x) => x.submitted_at).forEach((x) => body.push([m.display_name || m.email, m.email, x.n, x.score, x.max, Q.pct(+x.score, +x.max), fmt(x.submitted_at),
          ...qs.map((q) => ((x.detail || {})[q.id] || {}).got ?? "")])));
        saveCsv(`${r.assignment.title} - нәтижелер.csv`, [head, ...body]);
      } else if ("rclose" in d) { box.innerHTML = ""; if (back) back(); }
    });
  }

  // ---------- сынып: хабарландырулар ----------
  async function paneNotices(k, el, out) {
    el.innerHTML = '<p class="ao-empty">Жүктелуде…</p>';
    const c = await AO.client();
    const { data, error } = await c.from("ao_notices").select("id,body,pinned,created_at").eq("class_id", k.id).order("pinned", { ascending: false }).order("created_at", { ascending: false });
    if (error) { el.innerHTML = `<p class="ao-empty">${esc(migr(error) ? MIGR : AO.human(error))}</p>`; return; }
    const rows = data || [];
    el.innerHTML = `<form class="qz-notice-form" data-form="notice"><label>Сыныпқа хабарландыру<textarea name="body" rows="3" maxlength="2000" required placeholder="Мысалы: ертең 3-сабақта бақылау тесті болады, 1-2 тақырыпты қайталаңыз."></textarea></label>
        <label class="qz-check"><input type="checkbox" name="pinned"> Жоғарыда бекіту</label><button class="btn" type="submit">Жариялау</button></form>
      <p class="ao-hint">Хабарландыру сынып оқушыларының кабинетінде көрінеді. Email не SMS жіберілмейді.</p>
      <ul class="ao-list qz-notices">${rows.length ? rows.map((n) => `<li data-nid="${n.id}"><p class="qz-nbody">${nl(n.body)}</p>
        <span>${n.pinned ? '<span class="ao-badge open">бекітілген</span> ' : ""}${esc(fmt(n.created_at))} · <button class="ao-link-btn" type="button" data-npin>${n.pinned ? "Босату" : "Бекіту"}</button> · <button class="ao-link-btn danger" type="button" data-ndel>Өшіру</button></span></li>`).join("")
        : '<li class="ao-empty">Әзірге хабарландыру жоқ.</li>'}</ul>`;
    $('[data-form="notice"]', el).addEventListener("submit", async (e) => {
      e.preventDefault();
      const f = e.target, r = await c.from("ao_notices").insert({ class_id: k.id, body: f.body.value.trim(), pinned: f.pinned.checked });
      if (r.error) return msg(out, migr(r.error) ? MIGR : AO.human(r.error), true);
      msg(out, "Жарияланды ✓");
      paneNotices(k, el, out);
    });
    el.querySelectorAll("[data-nid]").forEach((li) => {
      const n = rows.find((x) => x.id === +li.dataset.nid);
      $("[data-npin]", li).addEventListener("click", async () => {
        const r = await c.from("ao_notices").update({ pinned: !n.pinned }).eq("id", n.id);
        if (r.error) return msg(out, AO.human(r.error), true);
        paneNotices(k, el, out);
      });
      $("[data-ndel]", li).addEventListener("click", async () => {
        if (!confirm("Хабарландыруды өшіресіз бе?")) return;
        const r = await c.from("ao_notices").delete().eq("id", n.id);
        if (r.error) return msg(out, AO.human(r.error), true);
        paneNotices(k, el, out);
      });
    });
  }

  // ---------- оқушы: тест тапсыру (student.html?quiz=<id>) ----------
  async function renderQuiz(p, id) {
    const Q = QZ();
    page.innerHTML = header(p, "Тест") + '<p class="qz-back"><a href="student.html">← Кабинетке</a></p><div data-quiz><p class="ao-empty">Жүктелуде…</p></div>';
    bindLogout();
    const box = $("[data-quiz]", page);
    if (!Q) { box.innerHTML = '<p class="ao-empty">Тест модулі жүктелмеді: бетті жаңарт.</p>'; return; }
    let skew = 0;
    const fail = (err) => { box.innerHTML = `<div class="ao-card"><p class="ao-msg bad" role="alert">${esc(migr(err) ? MIGR : AO.human(err))}</p><p><a class="btn" href="student.html">Кабинетке</a></p></div>`; };
    async function intro(note) {
      let o;
      try { o = await AO.rpc("ao_quiz_open", { p_assignment: id }); } catch (err) { return fail(err); }
      skew = Date.parse(o.now) - Date.now();
      const WHY = { not_open: `Тест ${fmt(o.opens_at)} ашылады.`, closed: "Тест мерзімі өтті.", no_attempts: "Барлық әрекет пайдаланылды." };
      const fact = (k, v) => `<div><dt>${k}</dt><dd>${v}</dd></div>`;
      box.innerHTML = `<section class="ao-card qz-intro"><h2>${esc(o.title)}</h2>${o.intro ? `<p class="qz-introtext">${nl(o.intro)}</p>` : ""}
        <dl class="qz-facts">${fact("Сұрақ", o.count)}${fact("Ұпай", esc(o.max))}${fact("Уақыт", o.time_limit ? o.time_limit + " мин" : "шексіз")}${fact("Әрекет", `${o.used} / ${o.attempts}`)}
          ${o.due_at ? fact("Жабылады", esc(fmt(o.due_at))) : ""}${fact("Өту шегі", o.pass + "%")}</dl>
        ${note ? `<p class="ao-msg bad" role="alert">${esc(note)}</p>` : ""}
        ${o.open_attempt ? `<p><button class="btn gold" type="button" data-go>Жалғастыру</button> <span class="ao-hint">Жауаптарың сақталған.${o.open_ends ? " Аяқталу уақыты: " + esc(fmt(o.open_ends)) + "." : ""}</span></p>`
          : o.can_start ? `<p><button class="btn gold" type="button" data-go>${o.used ? "Қайта тапсыру" : "Тестті бастау"}</button>${o.time_limit ? ` <span class="ao-hint">Бастағаннан кейін ${o.time_limit} минут жүреді: бетті жапсаң да уақыт тоқтамайды.</span>` : ""}</p>`
          : `<p class="ao-msg">${esc(WHY[o.why] || "")}</p>`}
        ${o.past.length ? `<h3>Әрекеттерім</h3><ul class="ao-list">${o.past.map((x) => `<li><b>${x.n}-әрекет</b><span>${esc(fmt(x.submitted_at))}${x.score != null ? ` · ${esc(dc(x.score))} / ${esc(x.max)} (${Q.pct(+x.score, +x.max)}%)` : " · тапсырылды"}
          ${o.review ? ` · <button class="ao-link-btn" type="button" data-rev="${x.id}">Талдау</button>` : ""}</span></li>`).join("")}</ul>` : ""}
        ${o.past.length && !o.review && o.reveal === "after_close" ? '<p class="ao-hint">Талдау (дұрыс жауаптар) тест жабылғанда ашылады.</p>' : ""}</section>`;
      const go = $("[data-go]", box);
      if (go) go.addEventListener("click", take);
      box.querySelectorAll("[data-rev]").forEach((b) => b.addEventListener("click", () => review(+b.dataset.rev)));
    }
    async function take() {
      let s;
      try { s = await AO.rpc("ao_quiz_start", { p_assignment: id }); } catch (err) { return intro(AO.human(err)); }
      skew = Date.parse(s.now) - Date.now();
      const ans = Object.assign({}, s.answers || {}), qs = s.questions;
      let dirty = false, saveT = null, timer = null, done = false;
      const guard = (e) => { if (!done) { e.preventDefault(); e.returnValue = ""; } };
      window.addEventListener("beforeunload", guard);
      box.innerHTML = `<div class="qz-bar"><b>${esc(s.title)}</b><span class="qz-left" data-left role="timer" aria-live="off"></span><span data-count></span>
          <span class="ao-msg" data-save role="status" aria-live="polite"></span><button class="btn gold" type="button" data-submit>Тапсыру</button></div>
        <nav class="qz-nav" aria-label="Сұрақтарға өту">${qs.map((q, k) => `<a href="#qz-${k}" data-nav="${esc(q.id)}">${k + 1}</a>`).join("")}</nav>
        <ol class="qz-take">${qs.map((q, k) => qItem(q, k, ans[q.id])).join("")}</ol>
        <p class="qz-end"><button class="btn gold" type="button" data-submit>Тестті тапсыру</button></p>`;
      const sm = $("[data-save]", box), lf = $("[data-left]", box), form = $(".qz-take", box);
      const mark = () => {
        $("[data-count]", box).textContent = `Жауап: ${Q.answered(qs, ans)} / ${qs.length}`;
        box.querySelectorAll("[data-nav]").forEach((a) => { const q = qs.find((x) => x.id === a.dataset.nav); a.classList.toggle("on", Q.isAnswered(q, ans[q.id])); });
      };
      const save = async () => {
        if (!dirty || done) return;
        dirty = false;
        try { await AO.rpc("ao_quiz_save", { p_attempt: s.attempt, p_answers: ans }); msg(sm, "Сақталды ✓"); }
        catch (err) { if (/уақыт бітті/.test(String(err && err.message))) return submit(true); dirty = true; msg(sm, "Сақталмады: интернетті тексер", true); }
      };
      form.addEventListener("input", (e) => {
        const id2 = e.target.dataset.qid, q = id2 && qs.find((x) => x.id === id2);
        if (!q) return;
        ans[q.id] = qRead(form, q);
        dirty = true; msg(sm, "…");
        mark();
        clearTimeout(saveT); saveT = setTimeout(save, 1200);
      });
      async function submit(auto) {
        if (done) return;
        const miss = qs.length - Q.answered(qs, ans);
        if (!auto && !confirm(miss ? `${miss} сұраққа жауап берілмеген. Тапсырасың ба?` : "Тестті тапсырасың ба? Кейін жауапты өзгерту мүмкін емес.")) return;
        done = true; clearInterval(timer); clearTimeout(saveT);
        let r;
        try { r = await AO.rpc("ao_quiz_submit", { p_attempt: s.attempt, p_answers: ans }); }
        catch (err) { done = false; return msg(sm, "Тапсырылмады: " + AO.human(err) + ". Батырманы қайта бас.", true); }
        window.removeEventListener("beforeunload", guard);
        result(r, auto);
      }
      box.querySelectorAll("[data-submit]").forEach((b) => b.addEventListener("click", () => submit(false)));
      if (s.ends) {
        const tick = () => {
          const l = Q.left(s.ends, Date.now(), skew);
          lf.textContent = "Қалды: " + Q.clock(l);
          lf.classList.toggle("warn", l <= 60);
          if (l <= 0) submit(true);
        };
        tick();
        timer = setInterval(tick, 1000);
      } else lf.textContent = "Уақыт шексіз";
      mark();
      const first = $("#qz-0", box); if (first) first.focus();
    }
    function result(r, auto) {
      box.innerHTML = `<section class="ao-card qz-result" tabindex="-1"><h2>${auto ? "Уақыт бітті: тест тапсырылды" : "Тест тапсырылды ✓"}</h2>
        ${r.score != null ? `<p class="qz-score"><b>${r.pct}%</b> <span>${esc(dc(r.score))} / ${esc(dc(r.max))} ұпай</span> <span class="ao-badge ${r.pass ? "done" : "overdue"}">${r.pass ? "Өтті" : "Өтпеді"}</span></p>`
          : "<p>Нәтижені мұғалім көреді.</p>"}
        ${r.left ? `<p>Тағы ${r.left} әрекет бар.</p>` : ""}
        <p class="qz-acts">${r.review ? '<button class="btn gold" type="button" data-rev>Талдау</button>' : ""}<button class="btn" type="button" data-back>Тест беті</button><a class="btn ghost" href="student.html">Кабинетке</a></p></section>`;
      $(".qz-result", box).focus();
      const rv = $("[data-rev]", box); if (rv) rv.addEventListener("click", () => review(r.attempt));
      $("[data-back]", box).addEventListener("click", () => intro());
    }
    async function review(att) {
      let r;
      try { r = await AO.rpc("ao_quiz_review", { p_attempt: att }); } catch (err) { return intro(AO.human(err)); }
      const ans = r.answers || {}, det = r.detail || {};
      box.innerHTML = `<section class="ao-card"><h2>${esc(r.title)}: талдау</h2><p class="qz-score"><b>${Q.pct(+r.score, +r.max)}%</b> <span>${esc(dc(r.score))} / ${esc(dc(r.max))} ұпай</span></p>
        <p><button class="btn" type="button" data-back>Тест беті</button></p></section>
        <ol class="qz-take">${r.questions.map((q, k) => { const d = det[q.id] || { got: 0, pts: Q.ptsOf(q) }, ok = +d.got >= +d.pts; return `<li class="ao-card qz-rev ${ok ? "ok" : "bad"}">
          <p class="qz-n">${k + 1}-сұрақ · ${esc(dc(d.got))} / ${esc(dc(d.pts))} ұпай ${ok ? '<span class="ao-badge done">дұрыс</span>' : +d.got > 0 ? '<span class="ao-badge late">жартылай</span>' : '<span class="ao-badge overdue">қате</span>'}</p>
          <p class="qz-text">${nl(q.q)}</p>
          <p><span class="qz-k">Сенің жауабың:</span> ${esc(Q.answerText(q, ans[q.id]))}</p>
          ${ok ? "" : `<p><span class="qz-k">Дұрыс жауап:</span> ${esc(Q.correctText(q))}</p>`}${q.ex ? `<p class="qz-ex">${nl(q.ex)}</p>` : ""}</li>`; }).join("")}</ol>`;
      $("[data-back]", box).addEventListener("click", () => intro());
    }
    intro();
  }

  // Оқушы кабинеті: мұғалімдердің хабарландырулары (ao_my_notices)
  function myClassNotices(rows) {
    const card = $("[data-cnotes]", page);
    if (!card) return;
    if (!rows || !rows.length) { card.hidden = true; return; }
    $("[data-cnlist]", page).innerHTML = rows.slice(0, 10).map((n) => `<li><p class="qz-nbody">${nl(n.body)}</p>
      <span>${n.pinned ? '<span class="ao-badge open">бекітілген</span> ' : ""}${esc(n.class_title)} · ${esc(ago(n.created_at))}</span></li>`).join("");
    card.hidden = false;
  }

  // ======================================================================== Super Admin басқару орталығы (control.html)
  // Мұғалім панелінен бөлек: шолу (нақты сандар), пайдаланушылар (рөл, бұғаттау, сессияларды өшіру), аудит журналы.
  // Құқықты дерекқор тексереді (ao_require_admin, supabase/platform.sql), бет тек көрсетеді.
  const ROLES = { admin: "Super Admin", teacher: "Мұғалім", student: "Оқушы" };
  const ACTIONS = { "role.set": "Рөл өзгерді", "access.grant": "Рұқсат ашылды", "access.revoke": "Рұқсат жабылды",
    "user.block": "Бұғатталды", "user.unblock": "Бұғат алынды", "user.sessions_end": "Сессиялар өшірілді",
    "site.maintenance": "Техникалық жұмыс режимі", "site.export": "Резервтік көшірме алынды" };
  const PER = 50;
  async function renderControl() {
    const p = await requireUser(); if (!p) return;
    if (p.role !== "admin") {
      page.innerHTML = header(p, "Рұқсат жоқ") + `<div class="ao-card"><p>Басқару орталығы тек Super Admin үшін. <a href="${p.role === "teacher" ? "admin.html" : "student.html"}">${p.role === "teacher" ? "Мұғалім панелі" : "Мектеп кабинеті"}</a></p></div>`;
      bindLogout(); return;
    }
    if (p.must_change_password) return renderPasswordChange(p, renderControl);
    if (!(await mfaGate(p, renderControl))) return;
    const TABS = [["stats", "Шолу"], ["users", "Пайдаланушылар"], ["audit", "Аудит журналы"], ["site", "Платформа"]];
    page.innerHTML = header(p, "Басқару орталығы") + `
<section class="ao-card ct-mfa" data-mfa hidden></section>
      <p class="ao-hint">Сыныптар, мұғалімдер және жеке рұқсат: <a href="admin.html">Мұғалім панелі</a>. Мұндағы әр өзгеріс аудит журналына жазылады.</p>
      <div class="ao-tabs ct-tabs" role="tablist" aria-label="Басқару бөлімдері">${TABS.map(([k, t], i) =>
        `<button type="button" role="tab" id="ct-t-${k}" aria-controls="ct-${k}" aria-selected="${i === 0}" data-ct="${k}">${t}</button>`).join("")}</div>
      <section class="ao-card" id="ct-stats" role="tabpanel" aria-labelledby="ct-t-stats" data-pane="stats"><div data-stats><p class="ao-empty">Жүктелуде…</p></div></section>
      <section class="ao-card" id="ct-users" role="tabpanel" aria-labelledby="ct-t-users" data-pane="users" hidden>
        <form class="ct-filter" data-form="users">
          <label>Іздеу<input name="q" type="search" maxlength="120" placeholder="email не аты" autocomplete="off"></label>
          <label>Рөл<select name="role"><option value="">Барлығы</option>${Object.entries(ROLES).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select></label>
          <label>Күйі<select name="blocked"><option value="">Барлығы</option><option value="0">Белсенді</option><option value="1">Бұғатталған</option></select></label>
          <button class="btn" type="submit">Көрсету</button></form>
        <p class="ao-msg" role="status" aria-live="polite" data-umsg></p>
        <div data-users><p class="ao-empty">Жүктелуде…</p></div>
        <div class="ct-pager" data-pager></div></section>
      <section class="ao-card" id="ct-audit" role="tabpanel" aria-labelledby="ct-t-audit" data-pane="audit" hidden>
        <form class="ct-filter" data-form="audit">
          <label>Әрекет<select name="action"><option value="">Барлығы</option>${Object.entries(ACTIONS).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select></label>
          <label>Іздеу<input name="q" type="search" maxlength="120" placeholder="email не нысана" autocomplete="off"></label>
          <button class="btn" type="submit">Көрсету</button></form>
        <div data-audit><p class="ao-empty">Жүктелуде…</p></div>
        <p><button class="btn ghost" type="button" data-more hidden>Тағы көрсету</button></p></section>
      <section class="ao-card" id="ct-site" role="tabpanel" aria-labelledby="ct-t-site" data-pane="site" hidden>
        <h2>Техникалық жұмыс режимі</h2>
        <p class="ao-hint">Дерекқорды жаңартар алдында қосыңыз. Платформа беттерінің жоғарғы жағында хабар шығады; сыныпқа қосылу, жаңа сынып және жаңа тест уақытша тоқтайды. Басталған тесттер сақталады және тапсырылады. Сізге шектеу жоқ. Мерзімі өтсе, режим өзі өшеді.</p>
        <div data-site><p class="ao-empty">Жүктелуде…</p></div>
        <form class="ct-site-form" data-form="site" hidden>
          <label class="ct-check"><input type="checkbox" name="on"> Режим қосулы</label>
          <label>Хабар (міндетті емес)<input name="message" maxlength="300" placeholder="Мысалы: дерекқор жаңартылуда, 20:00-ге дейін"></label>
          <label>Аяқталуы (міндетті емес)<input name="until" type="datetime-local"></label>
          <button class="btn gold" type="submit">Сақтау</button>
        </form>
        <p class="ao-msg" role="status" aria-live="polite" data-smsg></p>
        <h2>Резервтік көшірме</h2>
        <p class="ao-hint">Сыныптар, оқушылар, ашылған мазмұн, тапсырмалар, жеке рұқсат, тест банкі, нәтижелер, хабарландырулар, прогресс және аудит журналының соңғы 5000 жазбасы - бір JSON файлда. Құпиясөздер көшірмеге кірмейді. Файлда оқушылардың деректері бар: оны тек өзіңізде, бөтен адамға бермей сақтаңыз.</p>
        <p><button class="btn" type="button" data-export>Көшірмені жүктеу</button></p>
        <p class="ao-msg" role="status" aria-live="polite" data-emsg></p></section>`;
    bindLogout();
    const loaded = {};
    const show = (k, focus) => {
      if (!TABS.some((t) => t[0] === k)) k = "stats";
      page.querySelectorAll("[data-ct]").forEach((b) => { b.setAttribute("aria-selected", String(b.dataset.ct === k)); b.tabIndex = b.dataset.ct === k ? 0 : -1; });
      page.querySelectorAll("[data-pane]").forEach((x) => (x.hidden = x.dataset.pane !== k));
      if (location.hash !== "#" + k) history.replaceState(null, "", "#" + k);
      if (focus) $(`[data-ct="${k}"]`, page).focus();
      if (!loaded[k]) { loaded[k] = true; ({ stats: loadStats, users: () => loadUsers(0), audit: () => loadAudit(false), site: loadSite })[k](); }
    };
    page.querySelectorAll("[data-ct]").forEach((b) => {
      b.addEventListener("click", () => show(b.dataset.ct));
      b.addEventListener("keydown", (e) => {
        const i = TABS.findIndex((t) => t[0] === b.dataset.ct), d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        if (d) { e.preventDefault(); show(TABS[(i + d + TABS.length) % TABS.length][0], true); }
      });
    });
    window.addEventListener("hashchange", () => show(location.hash.slice(1)));

    // ---------- Платформа: техникалық жұмыс режимі (ao_admin_site, ao_admin_set_maintenance) және көшірме (ao_admin_export)
    const pad = (n) => String(n).padStart(2, "0");
    const localInput = (iso) => { if (!iso) return ""; const d = new Date(iso); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`; };
    async function loadSite() {
      const box = $("[data-site]", page), f = $('[data-form="site"]', page);
      let st;
      try { st = await AO.rpc("ao_admin_site"); } catch (e) { box.innerHTML = `<p class="ao-empty">${esc(migr(e) ? MIGR : AO.human(e))}</p>`; f.hidden = true; return; }
      st = st || {};
      box.innerHTML = st.active
        ? `<p><span class="ao-badge late">Қосулы</span> ${st.message ? esc(st.message) : "хабарсыз"}${st.until ? ` · аяқталуы: ${esc(fmt(st.until))}` : ""}</p>`
        : `<p><span class="ao-badge done">Өшірулі</span> платформа қалыпты жұмыс істеп тұр${st.maintenance && st.until ? " (соңғы режимнің мерзімі өтті)" : ""}</p>`;
      if (st.updated_by) box.insertAdjacentHTML("beforeend", `<p class="ao-hint">Соңғы өзгеріс: ${esc(st.updated_by)}, ${esc(fmt(st.updated_at))}</p>`);
      f.hidden = false;
      f.on.checked = !!st.active;
      f.message.value = st.active ? st.message || "" : "";
      f.until.value = st.active ? localInput(st.until) : "";
    }
    $('[data-form="site"]', page).addEventListener("submit", async (e) => {
      e.preventDefault();
      const f = e.target, sm = $("[data-smsg]", page), on = f.on.checked;
      if (on && !confirm("Техникалық жұмыс режимі қосылады: оқушылар сыныпқа қосыла алмайды, мұғалімдер жаңа сынып ашпайды, жаңа тест басталмайды. Растайсыз ба?")) return;
      const until = on && f.until.value ? new Date(f.until.value).toISOString() : null;
      try { await AO.rpc("ao_admin_set_maintenance", { p_on: on, p_message: on ? f.message.value.trim() : "", p_until: until }); }
      catch (err) { return msg(sm, /өтіп кеткен/.test(String(err && err.message)) ? "Аяқталу уақыты өтіп кеткен: болашақ уақытты таңдаңыз" : migr(err) ? MIGR : AO.human(err), true); }
      msg(sm, on ? "Техникалық жұмыс режимі қосылды ✓" : "Режим өшірілді, платформа қалыпты жұмыс істейді ✓");
      loaded.audit = false;
      loadSite(); siteBanner();
    });
    $("[data-export]", page).addEventListener("click", async (e) => {
      const b = e.currentTarget, em = $("[data-emsg]", page);
      b.disabled = true; msg(em, "Көшірме дайындалуда…");
      let data;
      try { data = await AO.rpc("ao_admin_export"); } catch (err) { b.disabled = false; return msg(em, migr(err) ? MIGR : AO.human(err), true); }
      const d = new Date(), name = `ao17-backup-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}.json`;
      const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 1)], { type: "application/json" }));
      const a = document.createElement("a");
      a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      const c = (data && data.counts) || {};
      msg(em, `${name} жүктелді ✓ ${Number(c.ao_profiles) || 0} пайдаланушы, ${Number(c.ao_classes) || 0} сынып, ${Number(c.ao_tests) || 0} тест, ${Number(c.ao_attempts) || 0} әрекет`);
      b.disabled = false;
      loaded.audit = false;
    });

    async function loadStats() {
      const box = $("[data-stats]", page);
      let st;
      try { st = await AO.rpc("ao_admin_stats"); } catch (e) { box.innerHTML = `<p class="ao-empty">${esc(migr(e) ? MIGR : AO.human(e))}</p>`; return; }
      const n = (k) => Number(st && st[k]) || 0;
      const T = [["Пайдаланушы", n("users"), `${n("students")} оқушы · ${n("teachers")} мұғалім · ${n("admins")} Super Admin`],
        ["Белсенді, 7 күн", n("active7"), `30 күнде: ${n("active30")}`], ["Жаңа тіркелген, 7 күн", n("new7"), `30 күнде: ${n("new30")}`],
        ["Белсенді сынып", n("classes"), `${n("members")} мүше · мұрағатта ${n("archived")}`], ["Тапсырма", n("assignments"), "барлық сыныптарда"],
        ["Жарамды жеке рұқсат", n("access_valid"), "сатып алу, сынақ, грант"], ["Жабық бет", n("pages"), "каталогта"], ["Бұғатталған", n("blocked"), "аккаунт"]];
      box.innerHTML = `<div class="ct-stats">${T.map(([k, v, sub], i) => `<div class="ct-stat${i === 7 && v ? " bad" : ""}"><b>${esc(v)}</b><span>${esc(k)}</span><small>${esc(sub)}</small></div>`).join("")}</div>
        <p class="ao-hint">Дерекқордағы нақты сандар, ${esc(fmt(st && st.at))}. «Белсенді» - сол мерзімде прогресі бұлтқа жазылған оқушы.</p>`;
    }

    const U = { off: 0, q: {} };
    const um = $("[data-umsg]", page);
    $('[data-form="users"]', page).addEventListener("submit", (e) => {
      e.preventDefault();
      const f = e.target;
      U.q = { p_q: f.q.value.trim() || null, p_role: f.role.value || null, p_blocked: f.blocked.value === "" ? null : f.blocked.value === "1" };
      loadUsers(0);
    });
    async function loadUsers(off) {
      const box = $("[data-users]", page), pager = $("[data-pager]", page);
      U.off = Math.max(0, off);
      let rows;
      try { rows = await AO.rpc("ao_admin_users", { p_q: null, p_role: null, p_blocked: null, ...U.q, p_limit: PER, p_offset: U.off }); }
      catch (e) { box.innerHTML = `<p class="ao-empty">${esc(migr(e) ? MIGR : AO.human(e))}</p>`; pager.innerHTML = ""; return; }
      rows = rows || [];
      const total = rows.length ? Number(rows[0].total) || rows.length : 0;
      if (!rows.length) { box.innerHTML = '<p class="ao-empty">Ешкім табылмады.</p>'; pager.innerHTML = ""; return; }
      box.innerHTML = `<div class="ao-table-wrap"><table class="ao-table ct-users"><thead><tr><th scope="col">Пайдаланушы</th><th scope="col">Рөл</th><th scope="col">Күйі</th><th scope="col">Белсенділік</th><th scope="col">Әрекет</th></tr></thead><tbody>
        ${rows.map((u) => { const self = u.id === p.id, adm = u.role === "admin"; return `<tr data-id="${esc(u.id)}">
          <td><b>${esc(u.display_name || "-")}</b><small>${esc(u.email || "")}</small><small>тіркелген: ${esc(day(u.created_at))}</small></td>
          <td>${adm ? `<span class="ao-badge open">${ROLES.admin}</span>` : `<select data-role aria-label="${esc((u.email || "") + " рөлі")}">${["student", "teacher"].map((r) => `<option value="${r}"${u.role === r ? " selected" : ""}>${ROLES[r]}</option>`).join("")}</select>`}</td>
          <td>${u.blocked_at ? `<span class="ao-badge overdue">Бұғатталған</span><small>${esc(day(u.blocked_at))}${u.blocked_reason ? ": " + esc(u.blocked_reason) : ""}</small>` : '<span class="ao-badge done">Белсенді</span>'}</td>
          <td><small>${u.last_active ? "прогресі: " + esc(fmt(u.last_active)) : "прогресі жоқ"}</small><small>${Number(u.classes) || 0} сынып${Number(u.owned) ? ` · ${Number(u.owned)} сынып иесі` : ""}</small></td>
          <td class="ct-acts">${adm || self ? "" : u.blocked_at ? '<button class="btn ghost" type="button" data-act="unblock">Бұғатты алу</button>' : '<button class="btn danger" type="button" data-act="block">Бұғаттау</button>'}
            <button class="btn ghost" type="button" data-act="sessions">Сессияларды өшіру</button></td></tr>`; }).join("")}</tbody></table></div>`;
      const last = Math.min(U.off + rows.length, total);
      pager.innerHTML = `<span>${U.off + 1}-${last} / ${total}</span>
        <button class="btn ghost" type="button" data-pg="-1"${U.off ? "" : " disabled"}>Алдыңғы</button>
        <button class="btn ghost" type="button" data-pg="1"${last < total ? "" : " disabled"}>Келесі</button>`;
      pager.querySelectorAll("[data-pg]").forEach((b) => b.addEventListener("click", () => loadUsers(U.off + Number(b.dataset.pg) * PER)));
      box.querySelectorAll("tr[data-id]").forEach((tr) => {
        const u = rows.find((x) => x.id === tr.dataset.id);
        const run = async (fn, ok) => { try { await fn(); msg(um, ok); loadUsers(U.off); loaded.audit = false; loaded.stats = false; } catch (e) { msg(um, AO.human(e), true); } };
        const sel = $("[data-role]", tr);
        if (sel) sel.addEventListener("change", () => {
          if (!confirm(`${u.email}: рөлі «${ROLES[sel.value]}» болады. Растайсыз ба?`)) { sel.value = u.role; return; }
          run(() => AO.rpc("ao_admin_set_role", { p_email: u.email, p_role: sel.value }), `${u.email}: рөлі «${ROLES[sel.value]}» ✓`);
        });
        tr.querySelectorAll("[data-act]").forEach((b) => b.addEventListener("click", () => {
          const a = b.dataset.act;
          if (a === "block") {
            const why = prompt(`${u.email} бұғатталады: кіре алмайды, барлық сессиясы өшеді, мазмұн мен сынып жабылады. Деректері сақталады, бұғатты кейін алуға болады.\nСебебі (міндетті емес):`, "");
            if (why === null) return;
            run(() => AO.rpc("ao_admin_block", { p_id: u.id, p_reason: why.slice(0, 300) }), `${u.email} бұғатталды ✓`);
          } else if (a === "unblock") {
            if (!confirm(`${u.email}: бұғатты алып, кіруге рұқсат бересіз бе?`)) return;
            run(() => AO.rpc("ao_admin_unblock", { p_id: u.id }), `${u.email}: бұғат алынды ✓`);
          } else if (a === "sessions") {
            if (!confirm(`${u.email}: барлық құрылғыдағы сессиясы өшеді, қайта кіруі керек болады. Растайсыз ба?`)) return;
            run(() => AO.rpc("ao_admin_end_sessions", { p_id: u.id }), `${u.email}: сессиялар өшірілді ✓`);
          }
        }));
      });
    }

    const AU = { q: {}, before: null };
    $('[data-form="audit"]', page).addEventListener("submit", (e) => {
      e.preventDefault();
      AU.q = { p_action: e.target.action.value || null, p_q: e.target.q.value.trim() || null };
      loadAudit(false);
    });
    $("[data-more]", page).addEventListener("click", () => loadAudit(true));
    async function loadAudit(more) {
      const box = $("[data-audit]", page), btn = $("[data-more]", page);
      if (!more) AU.before = null;
      let rows;
      try { rows = await AO.rpc("ao_admin_audit", { p_action: null, p_q: null, ...AU.q, p_before: AU.before, p_limit: 100 }); }
      catch (e) { box.innerHTML = `<p class="ao-empty">${esc(migr(e) ? MIGR : AO.human(e))}</p>`; btn.hidden = true; return; }
      rows = rows || [];
      const html = rows.map((r) => `<tr><td>${esc(fmt(r.at))}</td><td>${esc(r.actor || "жүйе")}</td><td>${esc(ACTIONS[r.action] || r.action)}</td><td>${esc(r.target)}</td>
        <td><small>${esc(Object.entries(r.detail || {}).filter(([, v]) => v !== null && v !== "").map(([k, v]) => k + ": " + (typeof v === "object" ? JSON.stringify(v) : v)).join(", ").slice(0, 200))}</small></td></tr>`).join("");
      if (!more) box.innerHTML = rows.length ? `<div class="ao-table-wrap"><table class="ao-table ct-audit"><thead><tr><th scope="col">Уақыты</th><th scope="col">Кім</th><th scope="col">Әрекет</th><th scope="col">Кімге / неге</th><th scope="col">Толығы</th></tr></thead><tbody>${html}</tbody></table></div>` : '<p class="ao-empty">Журналда жазба жоқ.</p>';
      else $("tbody", box).insertAdjacentHTML("beforeend", html);
      if (rows.length) AU.before = rows[rows.length - 1].id;
      btn.hidden = rows.length < 100;
    }
    show(location.hash.slice(1));
    mfaOffer($("[data-mfa]", page), p);
  }

  // ======================================================================== техникалық жұмыс туралы хабар (ao_site_status)
  // Super Admin режимді қосса, платформаның төрт бетінің жоғарғы жағында хабар тұрады (кіру бетінде де, кірмей тұрып).
  // Хабар .ao-page-тің алдында тұрады: беттің өзі қайта сызылғанда жоғалмайды. Дерекқор жаңартылмаса не желі болмаса - ештеңе.
  async function siteBanner() {
    let st;
    try { st = await AO.rpc("ao_site_status"); } catch (e) { return; }
    const old = document.querySelector(".ao-maint");
    if (!st || typeof st !== "object" || Array.isArray(st) || !st.maintenance) { if (old) old.remove(); return; }
    const el = old || document.createElement("div");
    el.className = "ao-maint";
    el.setAttribute("role", "status");
    el.innerHTML = `<b>Платформада техникалық жұмыс жүріп жатыр.</b> ${st.message ? esc(st.message) + " " : ""}${st.until ? `Жоспарланған аяқталуы: ${esc(fmt(st.until))}. ` : ""}<span>Сабақтар ашық, басталған тесттер сақталады; сыныпқа қосылу, жаңа сынып және жаңа тест уақытша тоқтатылды.</span>`;
    if (!old) page.insertAdjacentElement("beforebegin", el);
  }
  siteBanner();

  ({ login: renderLogin, admin: renderAdmin, student: renderStudent, control: renderControl })[kind]?.();
})();
