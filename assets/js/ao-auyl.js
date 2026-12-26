/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md.
   AO17 Ауыл режимі: интернетсіз сынып (auyl.html).
     1) Интернетсіз жүктеу: sitemap.xml-ден таңдалған бөлімнің беттері мен олардың файлдары «ao17-pack-v1» кэшіне сақталады.
        Офлайнда sw.js кэштен береді (кэш атауы «ao17-pack» деп басталса, sw жаңарғанда өшірілмейді).
     2) Мұғалім -> оқушы: тапсырма QR-коды. Сілтеме index.html#task=KZT1.<base64url JSON>. Оқушы сканерлегенде тапсырма
        оның құрылғысына жазылады («ao17:auyl:tasks»), орындалуы оқылған лекциялардан өзі есептеледі.
     3) Оқушы -> мұғалім: бұрынғы KZ1 кодтары (main.js summaryData). Бұл бетте мұғалім бүкіл сыныпты камерамен
        қатарынан сканерлей алады (BarcodeDetector бар браузерде), нәтиже мұғалім бетінің кестесіне («cs50kz:class») түседі.
   Сервер де, тіркелу де жоқ. Таза функциялар Node-та тексеріледі (tests/academy/auyl.test.js): module.exports. */
(function (root) {
  "use strict";
  var HAS_DOM = typeof document !== "undefined" && typeof window !== "undefined";
  var PREFIX = "KZT1.", TASKS = "ao17:auyl:tasks", PACK = "ao17-pack-v1";
  var COURSES = ["x", "python", "sql", "ai", "web", "cpp", "java", "en", "math"];

  // ------------------------------------------------------------------ base64url (UTF-8)
  function b64url(s) {
    var b = typeof Buffer !== "undefined" ? Buffer.from(s, "utf8").toString("base64")
      : btoa(Array.prototype.map.call(new TextEncoder().encode(s), function (x) { return String.fromCharCode(x); }).join(""));
    return b.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function unb64url(s) {
    var b = s.replace(/-/g, "+").replace(/_/g, "/");
    while (b.length % 4) b += "=";
    if (typeof Buffer !== "undefined") return Buffer.from(b, "base64").toString("utf8");
    var bin = atob(b), bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }

  // ------------------------------------------------------------------ тапсырма коды
  /** Сабақ кілті: «x:week-3», «x:ai», «python:week-2», «math:week-40». */
  function validKey(k) {
    var m = /^([a-z]+):(week-(\d{1,3})|ai)$/.exec(String(k));
    return !!m && COURSES.indexOf(m[1]) >= 0 && (m[2] !== "ai" || m[1] === "x");
  }
  function clean(s, n) { return String(s == null ? "" : s).replace(/[\u0000-\u001f]/g, " ").trim().slice(0, n); }
  function normTask(t) {
    t = t && typeof t === "object" ? t : {};
    var k = (Array.isArray(t.k) ? t.k : []).filter(validKey);
    k = k.filter(function (x, i) { return k.indexOf(x) === i; }).slice(0, 40);
    if (!k.length) return null;
    return { v: 1, c: clean(t.c, 60), t: clean(t.t, 80) || "Тапсырма", d: /^\d{4}-\d{2}-\d{2}$/.test(t.d || "") ? t.d : "", m: clean(t.m, 200), k: k };
  }
  function encodeTask(t) { var n = normTask(t); return n ? PREFIX + b64url(JSON.stringify(n)) : null; }
  /** Код сырттан келеді: қатаң тексеріс, жарамсыз болса null. */
  function decodeTask(code) {
    var m = /KZT1\.([A-Za-z0-9_-]{4,3000})/.exec(String(code || ""));
    if (!m) return null;
    try { var d = JSON.parse(unb64url(m[1])); return d && d.v === 1 ? normTask(d) : null; } catch (e) { return null; }
  }
  function itemHref(k) {
    var p = k.split(":");
    return p[0] === "x" ? "lectures/" + p[1] + ".html" : p[0] + "/lectures/" + p[1] + ".html";
  }
  function progressId(k) { var p = k.split(":"); return p[0] === "x" ? p[1] : k; }
  /** read - cs50kz:progress.read; now - күн салыстыру үшін «YYYY-MM-DD». */
  function status(task, read, today) {
    read = read || {};
    var items = task.k.map(function (k) { return { k: k, href: itemHref(k), done: !!read[progressId(k)] }; });
    var done = items.filter(function (x) { return x.done; }).length;
    return { items: items, done: done, total: items.length, complete: done === items.length, late: !!(task.d && today && today > task.d && done < items.length) };
  }
  /** Тізімге қосу: бірдей код қайта қосылмайды, ең жаңасы басында, ең көбі 30. */
  function addTask(list, code) {
    var t = decodeTask(code);
    if (!t) return { list: list || [], added: false };
    var c = encodeTask(t), out = (list || []).filter(function (x) { return x && x.code !== c; });
    out.unshift({ code: c, at: Date.now() });
    return { list: out.slice(0, 30), added: true, task: t };
  }

  // ------------------------------------------------------------------ интернетсіз жүктеу
  /** sitemap.xml-ден сайт беттерінің салыстырмалы жолдары (prefix берілсе - тек сол бөлім). Сайттың түбірі - бірінші <loc>
      (sitemap жария мекенжаймен жазылған, ал бет басқа мекенжайда ашылуы мүмкін: жолдар ағымдағы түбірге қосылады). */
  function packUrls(xml, prefix) {
    var out = [], m, rx = /<loc>\s*([^<\s]+)\s*<\/loc>/g, base = null;
    while ((m = rx.exec(String(xml)))) {
      var u = m[1].replace(/&amp;/g, "&");
      if (base === null) base = u.replace(/[^/]*$/, "");
      if (u.indexOf(base) !== 0) continue;
      var rel = u.slice(base.length);
      if (/^[a-z]+:|\.\./i.test(rel) || (prefix && rel.indexOf(prefix) !== 0)) continue;
      if (out.indexOf(rel) < 0) out.push(rel);
    }
    return out;
  }
  /** Беттің өз файлдары: script src, stylesheet, img/source src (тек осы сайт, бейне емес). */
  function assetsOf(html, pageUrl, base) {
    var out = [], m, rx = /<(?:script[^>]*\ssrc|link[^>]*\shref|img[^>]*\ssrc|source[^>]*\ssrc)=["']([^"'#]+)["']/gi;
    while ((m = rx.exec(String(html)))) {
      if (/^link/i.test(m[0].slice(1)) && !/rel=["'](?:stylesheet|manifest|icon)/i.test(m[0])) continue;
      var u;
      try { u = new URL(m[1], pageUrl).href.split("#")[0]; } catch (e) { continue; }
      if (u.indexOf(base) !== 0 || /\.(mp4|webm|mov)(\?|$)/i.test(u)) continue;
      if (out.indexOf(u) < 0) out.push(u);
    }
    return out;
  }

  var API = { encodeTask: encodeTask, decodeTask: decodeTask, itemHref: itemHref, progressId: progressId, status: status, addTask: addTask,
    packUrls: packUrls, assetsOf: assetsOf, PACK: PACK, TASKS: TASKS };
  if (typeof module !== "undefined" && module.exports) module.exports = API;
  if (!HAS_DOM) return;
  root.AO17Auyl = API;

  // ------------------------------------------------------------------ бет
  var K = window.CS50KZ;
  if (!K) return;
  var ROOT = K.ROOT_URL, esc = K.escapeHtml;
  function J(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function S(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* сақтау қолжетімсіз */ } }
  function todayKey() { var d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function meta(id) { return (K.COURSE_META || []).filter(function (c) { return c.id === id; })[0]; }
  function label(k) {
    var p = k.split(":"), c = meta(p[0]) || { name: p[0] };
    if (p[1] === "ai") return c.name + ": AI";
    var n = +p[1].replace("week-", "");
    return c.name + ": " + (K.unitLabel ? K.unitLabel(p[0], n) : n + "-сабақ");
  }

  // Сілтемемен келген тапсырманы қабылдау (кез келген бетте)
  var hm = /[#&]task=(KZT1\.[A-Za-z0-9_-]+)/.exec(location.hash);
  if (hm) {
    var r = addTask(J(TASKS, []), hm[1]);
    history.replaceState(null, "", location.pathname + location.search);
    if (r.added) {
      S(TASKS, r.list);
      K.toast("Мұғалімнің тапсырмасы қосылды: " + r.task.t);
    } else K.toast("Тапсырма коды қате");
  }

  var page = document.querySelector(".auyl");
  if (!page) return;

  // 1) Оқушы: менің тапсырмаларым
  function drawMine() {
    var box = page.querySelector("[data-au-mine]"), list = J(TASKS, []), read = (J("cs50kz:progress", {}) || {}).read || {}, today = todayKey();
    var rows = list.map(function (x) { var t = decodeTask(x.code); return t ? { x: x, t: t, s: status(t, read, today) } : null; }).filter(Boolean);
    if (!rows.length) { box.innerHTML = '<p class="au-empty">Әзірге тапсырма жоқ. Мұғалім берген QR-кодты телефон камерасымен сканерлеңіз.</p>'; return; }
    box.innerHTML = rows.map(function (r, i) {
      return '<article class="au-task' + (r.s.complete ? " done" : "") + '"><header><b>' + esc(r.t.t) + "</b><span>" + (r.t.c ? esc(r.t.c) + " · " : "") +
        (r.t.d ? "мерзімі " + esc(r.t.d) : "мерзімсіз") + (r.s.late ? ' · <em class="au-late">мерзімі өтті</em>' : "") + "</span></header>" +
        (r.t.m ? "<p>" + esc(r.t.m) + "</p>" : "") +
        '<ul>' + r.s.items.map(function (it) { return '<li class="' + (it.done ? "ok" : "") + '"><a href="' + esc(ROOT + it.href) + '">' + esc(label(it.k)) + "</a>" + (it.done ? " ✓" : "") + "</li>"; }).join("") + "</ul>" +
        '<p class="au-progress">' + r.s.done + "/" + r.s.total + ' орындалды <button type="button" class="au-del" data-i="' + i + '">Өшіру</button></p></article>';
    }).join("");
  }
  page.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest(".au-del");
    if (!b) return;
    var list = J(TASKS, []); list.splice(+b.getAttribute("data-i"), 1); S(TASKS, list); drawMine();
  });
  drawMine();

  // 2) Мұғалім: тапсырма QR-коды
  var f = page.querySelector("[data-au-form]");
  if (f) {
    var sel = f.querySelector("[data-au-course]"), boxes = f.querySelector("[data-au-items]"), outEl = page.querySelector("[data-au-qr]");
    sel.innerHTML = (K.COURSE_META || []).map(function (c) { return '<option value="' + c.id + '">' + esc(c.name + " · " + c.title) + "</option>"; }).join("");
    var drawItems = function () {
      var id = sel.value, c = meta(id) || { total: 0 }, keys = [];
      if (id === "x") keys = (K.ORDER || []).map(function (w) { return "x:" + w; });
      else for (var i = 0; i < c.total; i++) keys.push(id + ":week-" + i);
      boxes.innerHTML = keys.map(function (k) { return '<label><input type="checkbox" value="' + k + '"> ' + esc(label(k).replace(/^[^:]+: /, "")) + "</label>"; }).join("");
    };
    sel.addEventListener("change", drawItems);
    drawItems();
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var k = Array.prototype.map.call(boxes.querySelectorAll("input:checked"), function (x) { return x.value; });
      var code = encodeTask({ c: f.querySelector("[name=c]").value, t: f.querySelector("[name=t]").value, d: f.querySelector("[name=d]").value, m: f.querySelector("[name=m]").value, k: k });
      if (!code) { outEl.innerHTML = '<p class="au-err" role="alert">Кемінде бір сабақты белгілеңіз.</p>'; return; }
      var url = ROOT + "index.html#task=" + code;
      outEl.innerHTML = '<div class="au-qrbox"><div class="au-qrimg" aria-hidden="true"></div><div><p><b>Оқушылар осы QR-кодты сканерлейді.</b> Тапсырма олардың телефонына жазылады, интернет қажет емес (сайт бұрын ашылған болса).</p>' +
        '<label class="au-lbl" for="au-link">Сілтеме</label><input id="au-link" class="au-link" readonly value="' + esc(url) + '"><p><button type="button" class="btn secondary au-copy">Көшіру</button></p></div></div>';
      outEl.querySelector(".au-copy").addEventListener("click", function () {
        var inp = outEl.querySelector(".au-link"); inp.select();
        (navigator.clipboard ? navigator.clipboard.writeText(inp.value) : Promise.reject()).then(function () { K.toast("Көшірілді"); }, function () { document.execCommand("copy"); });
      });
      K.loadScript("assets/vendor/qrcode/qrcode.js").then(function () {
        var qr = window.qrcode(0, "M"); qr.addData(url); qr.make();
        outEl.querySelector(".au-qrimg").innerHTML = qr.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
      }).catch(function () { outEl.querySelector(".au-qrimg").textContent = "QR салынбады: сілтемені көшіріп жіберіңіз."; });
    });
  }

  // 3) Мұғалім: сыныпты камерамен жинау
  var scanB = page.querySelector("[data-au-scan]"), scanOut = page.querySelector("[data-au-scanout]");
  if (scanB) {
    if (!("BarcodeDetector" in window) || !(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)) {
      scanB.disabled = true;
      scanOut.textContent = "Бұл браузер бетте QR оқи алмайды. Оқушының QR-кодын телефон камерасымен сканерлеңіз: мұғалім беті ашылып, оқушы өзі қосылады.";
    } else {
      var stream = null, timer = null, seen = {};
      var stop = function () { if (timer) clearInterval(timer); timer = null; if (stream) stream.getTracks().forEach(function (t) { t.stop(); }); stream = null; scanB.textContent = "Камерамен сканерлеу"; var v = page.querySelector(".au-video"); if (v) v.remove(); };
      scanB.addEventListener("click", function () {
        if (stream) { stop(); return; }
        navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } }).then(function (s) {
          stream = s; scanB.textContent = "Тоқтату";
          var v = document.createElement("video"); v.className = "au-video"; v.setAttribute("playsinline", ""); v.muted = true; v.srcObject = s;
          scanB.parentNode.after(v); v.play();
          var det = new window.BarcodeDetector({ formats: ["qr_code"] });
          timer = setInterval(function () {
            det.detect(v).then(function (codes) {
              codes.forEach(function (c) {
                var m = /KZ1\.[A-Za-z0-9_-]+/.exec(c.rawValue || "");
                if (!m || seen[m[0]] || !K.parseCode) return;
                var d = K.parseCode(m[0]);
                if (!d) return;
                seen[m[0]] = 1;
                var cls = J("cs50kz:class", []), i = cls.findIndex(function (x) { return d.i && x.i ? x.i === d.i : String(x.n).toLowerCase() === d.n.toLowerCase(); });
                if (i >= 0) cls[i] = d; else cls.push(d);
                S("cs50kz:class", cls);
                scanOut.textContent = "Қосылды: " + d.n + ". Сыныпта " + cls.length + " оқушы.";
              });
            }).catch(function () { /* кадр оқылмады */ });
          }, 400);
        }).catch(function () { scanOut.textContent = "Камераға рұқсат берілмеді."; });
      });
    }
  }

  // 4) Интернетсіз жүктеу
  var packBox = page.querySelector("[data-au-pack]");
  if (packBox) {
    var bar = packBox.querySelector("progress"), info = packBox.querySelector("[data-au-packinfo]"), stopB = packBox.querySelector("[data-au-stop]"), busy = false, cancel = false;
    var est = function () {
      if (!(navigator.storage && navigator.storage.estimate)) return;
      navigator.storage.estimate().then(function (e) { packBox.querySelector("[data-au-storage]").textContent = "Құрылғыда қолданылған орын: " + Math.round((e.usage || 0) / 1048576) + " МБ."; });
    };
    est();
    if (!("caches" in window)) { info.textContent = "Бұл браузер беттерді интернетсіз сақтай алмайды."; packBox.querySelectorAll("[data-au-get]").forEach(function (b) { b.disabled = true; }); }
    stopB.addEventListener("click", function () { cancel = true; });
    packBox.addEventListener("click", function (e) {
      var b = e.target.closest && e.target.closest("[data-au-get]");
      if (!b || busy || !("caches" in window)) return;
      busy = true; cancel = false; stopB.hidden = false; bar.hidden = false; bar.value = 0;
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});
      var prefix = b.getAttribute("data-au-get"), done = 0, fail = 0, bytes = 0, seenA = {};
      info.textContent = "Беттер тізімі алынып жатыр...";
      fetch(ROOT + "sitemap.xml", { cache: "no-cache" }).then(function (r) { return r.text(); }).then(function (xml) {
        var urls = packUrls(xml, prefix).map(function (r) { return ROOT + r; });
        return caches.open(PACK).then(function (cache) {
          var queue = urls.slice(), total = urls.length;
          // Файлды кэшке салады; бет болса, оның мәтінін қайтарады (беттің өз файлдарын табу үшін)
          var put = function (u) {
            return fetch(u, { cache: "no-cache" }).then(function (res) {
              if (!res.ok) throw new Error(res.status);
              var isPage = /\.html$|\/$/.test(u), body = res.clone();
              return cache.put(u, res).then(function () { return isPage ? body.text() : body.blob(); });
            }).then(function (b) { bytes += typeof b === "string" ? b.length : b.size; return typeof b === "string" ? b : null; });
          };
          var step = function () {
            if (cancel || !queue.length) return Promise.resolve();
            var u = queue.shift();
            return put(u).then(function (html) {
              if (html) assetsOf(html, u, ROOT).forEach(function (a) { if (!seenA[a]) { seenA[a] = 1; queue.push(a); total++; } });
            }).catch(function () { fail++; }).then(function () {
              done++; bar.max = total; bar.value = done;
              info.textContent = done + "/" + total + " файл сақталды (" + Math.round(bytes / 1048576) + " МБ)" + (fail ? ", " + fail + " файл алынбады" : "") + ".";
              return step();
            });
          };
          return Promise.all([step(), step(), step(), step()]).then(function () { return total; });
        });
      }).then(function (total) {
        info.textContent = (cancel ? "Тоқтатылды: " : "Дайын: ") + done + "/" + total + " файл интернетсіз ашылады (" + Math.round(bytes / 1048576) + " МБ)" + (fail ? ", " + fail + " файл алынбады" : "") + ".";
      }).catch(function () { info.textContent = "Жүктеу басталмады. Интернет байланысын тексеріңіз."; })
        .then(function () { busy = false; stopB.hidden = true; est(); });
    });
  }
})(typeof window !== "undefined" ? window : this);
