/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
// AO17 жабық платформа: аккаунт, сессия, жабық мазмұнды алу, прогресті синхрондау.
// Қауіпсіздік браузерде ЕМЕС: рұқсатты дерекқор (RLS + ao_can_view) мен ao-content функциясы шешеді.
// Бұл файл тек ыңғайлы интерфейс: оны өзгерту ешкімге жабық мазмұнды ашпайды.
(function () {
  if (window.AO) return;   // бет тегі мен main.js екеуі де қосса - бір рет
  const CFG = {
    url: "https://fuzkjjfpknnpauykzfip.supabase.co",
    key: "sb_publishable_Pc_d_L6MuzJI8_Ugs3QZ1Q_LqnRfzk_",
    adminDomain: "admin.ao17.local",   // «mustafa_admin» логині → mustafa_admin@admin.ao17.local
  };
  const FN = CFG.url + "/functions/v1/ao-content?path=";
  // Сайт түбірі: ao.js-тің өз мекенжайынан (кез келген тереңдіктегі беттен дұрыс)
  const ROOT = document.currentScript ? document.currentScript.src.replace(/assets\/js\/ao\.js.*$/, "") : ((window.CS50KZ && window.CS50KZ.ROOT_URL) || new URL(".", location.href).href);
  const root = () => ROOT;

  let clientP = null;
  function loadVendor() {
    if (window.supabase && window.supabase.createClient) return Promise.resolve();
    return new Promise((ok, fail) => {
      const s = document.createElement("script");
      s.src = root() + "assets/vendor/supabase/supabase.js";
      s.onload = ok; s.onerror = () => fail(new Error("supabase.js жүктелмеді"));
      document.head.appendChild(s);
    });
  }
  function client() {
    return (clientP = clientP || loadVendor().then(() =>
      window.supabase.createClient(CFG.url, CFG.key, { auth: { persistSession: true, autoRefreshToken: true, storageKey: "ao17:auth" } })));
  }
  // Сессия бар ма - желісіз, тез тексеру (localStorage)
  function hasSession() { try { return !!localStorage.getItem("ao17:auth"); } catch (e) { return false; } }

  const loginToEmail = (s) => { s = String(s || "").trim(); return s.includes("@") ? s.toLowerCase() : s.toLowerCase() + "@" + CFG.adminDomain; };

  function human(e) {
    const m = (e && (e.message || e.error_description || e.error)) || String(e);
    const code = (e && e.code) || "";
    // Supabase-тің кіріктірілген пошта қызметі хатты тек команда мүшелеріне және сағатына санаулы рет жібереді:
    // жеке SMTP қосылмаса, тіркелу мен құпиясөзді қалпына келтіру хаты оқушыға жетпейді.
    if (code === "email_address_not_authorized" || /not authori[sz]ed/i.test(m)) return "Растау хатын бұл поштаға қазір жібере алмаймыз. Мұғалімге не AO17 командасына хабарласу керек";
    if (code === "over_email_send_rate_limit" || /email rate limit/i.test(m)) return "Хат жіберу шегі толды - бір сағаттан кейін қайталау керек";
    if (/Error sending (confirmation|recovery|magic link)? ?email/i.test(m)) return "Хат жіберілмеді - кейінірек қайталау керек";
    if (code === "signup_disabled" || /Signups not allowed/i.test(m)) return "Тіркелу қазір жабық";
    if (code === "email_address_invalid" || /invalid format|is invalid/i.test(m)) return "Email дұрыс емес";
    if (/Invalid login credentials/i.test(m)) return "Логин не құпиясөз қате";
    if (/Email not confirmed/i.test(m)) return "Email әлі расталмаған: поштадағы хатты ашу керек";
    if (/already registered|already exists/i.test(m)) return "Бұл email тіркелген: «Кіру» қойындысынан кіруге болады";
    if (/Password should be|weak/i.test(m)) return "Құпиясөз тым әлсіз: кемінде 10 таңба, әріп пен сан";
    if (/rate limit|too many/i.test(m)) return "Тым көп әрекет - бір минуттан кейін қайталау керек";
    if (/Failed to fetch|NetworkError|Load failed/i.test(m)) return "Интернет жоқ";
    if (/код қате/.test(m)) return "Код не сілтеме қате";
    if (/қосылу жабық/.test(m)) return "Бұл сыныпқа қосылу қазір жабық";
    if (/тек әкімші/.test(m)) return "Бұл әрекет тек әкімшіге рұқсат";
    if (code === "user_banned" || /banned|бұғатталған/i.test(m)) return "Аккаунт бұғатталған. Сұрақ болса, мұғалімге не AO17 командасына хабарласу керек";
    if (/өзіңізді бұғаттай алмайсыз/.test(m)) return "Өзіңізді бұғаттай алмайсыз";
    if (code === "mfa_verification_failed" || /Invalid TOTP|invalid.*code|mfa.*failed/i.test(m)) return "Код қате не мерзімі өтті: қосымшадағы жаңа кодты енгізіңіз";
    return m;
  }

  async function session() { const c = await client(); const { data } = await c.auth.getSession(); return data.session; }
  async function me() {
    const c = await client(); const s = await session(); if (!s) return null;
    const { data, error } = await c.from("ao_profiles").select("id,email,display_name,role,must_change_password").eq("id", s.user.id).maybeSingle();
    if (error) throw error;
    return data;
  }
  async function signIn(login, password) {
    const c = await client();
    forgetAcad();   // бұрынғы аккаунттың академия жиынтығы бұл аккаунтқа қосылмасын (ортақ компьютер)
    const { error } = await c.auth.signInWithPassword({ email: loginToEmail(login), password });
    if (error) throw error;
    return me();
  }
  async function signUp(email, password, name) {
    const c = await client();
    const back = new URL("login.html", root()).href;
    const { data, error } = await c.auth.signUp({ email: String(email).trim().toLowerCase(), password, options: { data: { display_name: String(name || "").trim().slice(0, 80) }, emailRedirectTo: back } });
    if (error) throw error;
    return data;   // data.session null болса - email растау керек
  }
  async function signOut() { const c = await client(); await c.auth.signOut(); try { localStorage.removeItem("ao17:auth"); } catch (e) {} forgetAcad(); }
  // Екі факторлы кіру (TOTP): Supabase Auth MFA. Әкімшінің екінші факторын дерекқор талап етеді (ao_mfa_ok), бет тек сұрайды.
  async function mfaState() { const c = await client(); const { data, error } = await c.auth.mfa.getAuthenticatorAssuranceLevel(); if (error) throw error; return data; }
  async function mfaFactors() { const c = await client(); const { data, error } = await c.auth.mfa.listFactors(); if (error) throw error; return data.all || []; }
  async function mfaEnroll() {
    const c = await client();
    // бұрын басталып, аяқталмаған тіркеулер (расталмаған фактор) жаңасына кедергі болмасын
    for (const f of await mfaFactors()) if (f.status !== "verified") await c.auth.mfa.unenroll({ factorId: f.id }).catch(() => {});
    const { data, error } = await c.auth.mfa.enroll({ factorType: "totp", friendlyName: "AO17 " + new Date().toISOString().slice(0, 16) });
    if (error) throw error;
    return data;
  }
  async function mfaVerify(factorId, code) { const c = await client(); const { data, error } = await c.auth.mfa.challengeAndVerify({ factorId, code: String(code).replace(/\s/g, "") }); if (error) throw error; return data; }
  async function rpc(fn, args) { const c = await client(); const { data, error } = await c.rpc(fn, args || {}); if (error) throw error; return data; }

  // Жабық файлды алу: 200 - мәтін; 401 - кіру керек; 403 - ашылмаған
  async function fetchGated(path) {
    const s = await session();
    if (!s) { const e = new Error("login"); e.status = 401; throw e; }
    const res = await fetch(FN + encodeURIComponent(path), { headers: { Authorization: "Bearer " + s.access_token, apikey: CFG.key } });
    if (!res.ok) { const e = new Error(res.status === 403 ? "closed" : res.status === 401 ? "login" : "HTTP " + res.status); e.status = res.status; throw e; }
    return res.text();
  }
  const blobCache = {};
  function gatedScriptUrl(path) {
    return (blobCache[path] = blobCache[path] || fetchGated(path).then((js) => URL.createObjectURL(new Blob([js], { type: "text/javascript" }))));
  }

  // ---------- прогресс: құрылғыдағы localStorage ⇄ ao_progress ----------
  // snapshot.d - курстардың прогресі (profile.js); snapshot.a - академиялардың ықшам жиынтығы (ao-acad.js): тек сабақ id-лері мен
  // сандар, құралдардың мәтіні жоқ. Жиынтық бір бағытта жүреді: мұғалім журналы үшін бұлтқа, құрылғыға қайтып жазылмайды.
  let pushT = null, lastHash = null;
  const ACAD_CACHE = "ao17:acad-cloud";   // бұлттағы соңғы жиынтық: оқушы кабинеті басқа құрылғыдағы прогресті де көрсетеді
  function keepAcad(a) { try { if (a && typeof a === "object") localStorage.setItem(ACAD_CACHE, JSON.stringify(a)); else localStorage.removeItem(ACAD_CACHE); } catch (e) {} }
  function forgetAcad() { keepAcad(null); }
  function localAcad() {
    const X = window.AOAcad; if (!X) return null;
    let ls = null; try { ls = window.localStorage; } catch (e) { return null; }
    return ls ? X.digest((k) => ls.getItem(k)) : null;
  }
  async function pushProgress() {
    const S = window.CS50KZ_SYNC; if (!S) return;
    const s = await session(); if (!s) return;
    const snap = S.snapshot(false), summary = S.summary(), acad = localAcad();
    delete snap.c;   // ешқашан: бұлтқа кіру кілті мұғалім көретін кестеге түспеуі керек
    const body = JSON.stringify([snap.d, acad, summary]);
    if (body === lastHash) return;
    const c = await client();
    if (acad) {
      // басқа құрылғыда оқығаны жоғалмасын: бұлттағы соңғы жиынтықпен біріктіреміз (оқылмаса - бұл жолы жібермейміз)
      const r = await c.from("ao_progress").select("a:snapshot->a").eq("user_id", s.user.id).maybeSingle();
      if (r.error) return;
      snap.a = window.AOAcad.merge(acad, r.data && r.data.a);
    }
    const { error } = await c.from("ao_progress").upsert({ user_id: s.user.id, snapshot: snap, summary, updated_at: new Date().toISOString() });
    if (!error) { lastHash = body; if (snap.a) keepAcad(snap.a); }
  }
  async function pullProgress() {
    const S = window.CS50KZ_SYNC; const s = await session(); if (!S || !s) return;
    const c = await client();
    const { data } = await c.from("ao_progress").select("snapshot").eq("user_id", s.user.id).maybeSingle();
    await S.ready;
    if (data && data.snapshot && data.snapshot.d) S.applyData(data.snapshot, { account: true });   // ID - осы аккаунттікі; бұлтты (кіру кілтін) бұл жол қоспайды
    const a = data && data.snapshot && data.snapshot.a;
    keepAcad(a && window.AOAcad ? window.AOAcad.merge(a, null) : null);   // тек белгілі id-лер мен сандар сақталады
  }
  async function startSync() {
    if (!hasSession() || startSync.on) return;
    startSync.on = true;
    const K = window.CS50KZ;
    if (!window.CS50KZ_SYNC && K && K.loadScript) await K.loadScript("assets/js/profile.js").catch(() => {});
    if (!window.AOAcad && K && K.loadScript) await K.loadScript("assets/js/ao-acad.js").catch(() => {});
    try { if (!sessionStorage.getItem("ao17:pulled")) { await pullProgress(); sessionStorage.setItem("ao17:pulled", "1"); } } catch (e) {}
    const later = () => { clearTimeout(pushT); pushT = setTimeout(() => pushProgress().catch(() => {}), 4000); };
    document.addEventListener("cs50kz:week", later);
    setInterval(() => pushProgress().catch(() => {}), 60000);   // өзгеріс болмаса - ештеңе жібермейді (hash)
    window.addEventListener("pagehide", () => pushProgress().catch(() => {}));
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") pushProgress().catch(() => {}); });
    later();
  }

  window.AO = { CFG, client, session, me, hasSession, signIn, signUp, signOut, rpc, fetchGated, gatedScriptUrl, pushProgress, pullProgress, startSync, human, loginToEmail, mfaState, mfaFactors, mfaEnroll, mfaVerify };
})();
