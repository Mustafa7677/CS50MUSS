/* AO17 код оқушысы: экран оқу құралымен (NVDA, VoiceOver, TalkBack) оқитын оқушыға код блогын жол-жолымен береді.
   Әр жолда: жол нөмірі, шегініс (Python-да шегініс - синтаксис), белгілер сөзбен («қос нүкте», «ашу жақша»).
   Мәтін aria-live аймағына жазылады, қаласа браузердің дауысы (speechSynthesis) да оқиды.
   main.js бетте <pre> болса ғана жүктейді. Node-та тексеру үшін: module.exports = { lineText, splitLines, indentOf }. */
(function (global) {
  "use strict";

  // Ұзын белгілер бірінші тексеріледі (== белгісі «тең тең» емес, «тең-тең» болып оқылсын)
  const MULTI = [
    ["===", "қатаң тең"], ["!==", "қатаң тең емес"], ["**=", "дәреже-тең"], ["//=", "бүтін бөлу-тең"],
    ["<<=", "солға ығыстыр-тең"], [">>=", "оңға ығыстыр-тең"], ["...", "көп нүкте"],
    ["==", "тең-тең"], ["!=", "тең емес"], ["<=", "кіші-тең"], [">=", "үлкен-тең"], ["->", "бағыт"], ["=>", "нұсқар"],
    ["++", "плюс-плюс"], ["--", "минус-минус"], ["+=", "плюс-тең"], ["-=", "минус-тең"], ["*=", "көбейт-тең"], ["/=", "бөл-тең"], ["%=", "пайыз-тең"],
    ["&&", "және"], ["||", "немесе"], ["**", "дәреже"], ["//", "қос қиғаш"], ["::", "қос-қос нүкте"], ["<<", "солға ығыстыр"], [">>", "оңға ығыстыр"],
    ["/*", "түсініктеме басы"], ["*/", "түсініктеме соңы"],
  ];
  const ONE = {
    "(": "ашу жақша", ")": "жабу жақша", "[": "ашу квадрат жақша", "]": "жабу квадрат жақша",
    "{": "ашу фигуралы жақша", "}": "жабу фигуралы жақша", ":": "қос нүкте", ";": "нүктелі үтір", ",": "үтір",
    ".": "нүкте", "=": "тең", "<": "кіші", ">": "үлкен", "+": "плюс", "-": "минус", "*": "жұлдызша", "/": "қиғаш",
    "%": "пайыз", "\"": "тырнақша", "'": "дара тырнақша", "`": "кері тырнақша", "#": "тор", "\\": "кері қиғаш",
    "&": "амперсанд", "|": "тік сызық", "!": "леп", "?": "сұрақ", "_": "астын сызу", "^": "шапка", "~": "тильда",
    "@": "айқұлақ", "$": "доллар",
  };
  const TAB = 4;

  function splitLines(text) {
    const lines = String(text).replace(/\r\n?/g, "\n").split("\n");
    while (lines.length > 1 && !lines[lines.length - 1].trim()) lines.pop();   // соңғы бос жолдар оқылмайды
    return lines;
  }

  function indentOf(line) {
    let n = 0;
    for (const ch of line) {
      if (ch === " ") n += 1;
      else if (ch === "\t") n += TAB - (n % TAB);
      else break;
    }
    return n;
  }

  // Белгілерді сөзге айналдыру. Сан мен сөз (идентификатор) өз күйінде қалады, бос орындар біреуге қысқарады.
  function sayCode(body) {
    const out = [];
    let i = 0;
    while (i < body.length) {
      const ch = body[i];
      if (/\s/.test(ch)) { i += 1; continue; }
      const m = /^[\p{L}\p{N}]+(?:_[\p{L}\p{N}]+)*/u.exec(body.slice(i));
      if (m) {
        // snake_case сөзі: «астын сызу» әр бөлігінің арасында айтылады
        out.push(m[0].split("_").join(" астын сызу "));
        i += m[0].length;
        continue;
      }
      const multi = MULTI.find(([s]) => body.startsWith(s, i));
      if (multi) { out.push(multi[1]); i += multi[0].length; continue; }
      out.push(ONE[ch] || ch);
      i += 1;
    }
    return out.join(" ");
  }

  /* Бір жолдың оқылатын мәтіні.
     opts.words: белгілерді сөзбен айту (әйтпесе код өз күйінде, экран оқу құралы өзі оқиды).
     prev: алдыңғы бос емес жолдың шегінісі (ішке кірді / сыртқа шықты деп айту үшін). */
  function lineText(line, no, total, opts = {}, prev = null) {
    const words = opts.words !== false;
    const head = `${no}-жол, барлығы ${total}`;
    if (!line.trim()) return `${head}. Бос жол.`;
    const ind = indentOf(line);
    const parts = [head];
    if (ind) parts.push(`шегініс ${ind} бос орын`);
    if (prev != null && ind > prev) parts.push("ішке кірді");
    else if (prev != null && ind < prev) parts.push("сыртқа шықты");
    const body = line.trim();
    parts.push(words ? sayCode(body) : body);
    return parts.join(". ") + ".";
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { lineText, splitLines, indentOf, sayCode };
    return;
  }

  // ---------- Беттегі бөлім ----------
  const doc = global.document;
  const KEY = "ao17:cr";
  const readOpts = () => { try { return Object.assign({ words: true, voice: false }, JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (e) { return { words: true, voice: false }; } };
  const saveOpts = (o) => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { /* жеке режим */ } };

  function codeText(pre) {
    const c = pre.cloneNode(true);
    c.querySelectorAll("button, .copy-btn, .cr-hl").forEach((b) => b.remove());
    const code = c.querySelector("code");
    return (code || c).textContent;
  }

  let voices = null;
  function speak(text) {
    const ss = global.speechSynthesis;
    if (!ss) return false;
    ss.cancel();
    const u = new global.SpeechSynthesisUtterance(text);
    voices = voices && voices.length ? voices : ss.getVoices();
    const v = voices.find((x) => /^kk/i.test(x.lang)) || voices.find((x) => /^ru/i.test(x.lang));
    if (v) { u.voice = v; u.lang = v.lang; } else u.lang = "kk-KZ";
    u.rate = 0.95;
    ss.speak(u);
    return true;
  }

  let open = null;   // бір сәтте бір блок ашық
  function close() {
    if (!open) return;
    const { pre, bar, btn } = open;
    bar.remove();
    pre.classList.remove("cr-on");
    pre.querySelectorAll(".cr-hl").forEach((h) => h.remove());
    btn.setAttribute("aria-expanded", "false");
    if (global.speechSynthesis) global.speechSynthesis.cancel();
    open = null;
    btn.focus();
  }

  function start(pre, btn) {
    if (open && open.pre === pre) { close(); return; }
    close();
    const lines = splitLines(codeText(pre));
    const o = readOpts();
    const bar = doc.createElement("div");
    bar.className = "cr-bar";
    bar.setAttribute("role", "group");
    bar.setAttribute("aria-label", "Код оқушысы");
    bar.innerHTML =
      '<div class="cr-row">' +
      '<button type="button" data-cr="prev" aria-keyshortcuts="ArrowUp">↑ Алдыңғы жол</button>' +
      '<button type="button" data-cr="next" aria-keyshortcuts="ArrowDown">↓ Келесі жол</button>' +
      '<button type="button" data-cr="again">Қайталау</button>' +
      '<button type="button" data-cr="close" aria-keyshortcuts="Escape">Жабу</button>' +
      '</div><div class="cr-row">' +
      `<label><input type="checkbox" data-cr="words"${o.words ? " checked" : ""}> Белгілерді сөзбен айту</label>` +
      `<label><input type="checkbox" data-cr="voice"${o.voice ? " checked" : ""}> Дауыстап оқу</label>` +
      '</div><p class="cr-say" aria-live="polite" aria-atomic="true"></p>' +
      '<p class="cr-help">↑ ↓ жол ауыстырады, Home мен End басы мен соңы, Esc жабады.</p>';
    pre.parentNode.insertBefore(bar, pre);
    const hl = doc.createElement("div");
    hl.className = "cr-hl";
    hl.setAttribute("aria-hidden", "true");
    pre.appendChild(hl);
    pre.classList.add("cr-on");
    btn.setAttribute("aria-expanded", "true");
    const say = bar.querySelector(".cr-say");
    const state = { pre, bar, btn, i: 0 };
    open = state;

    const prevIndent = (i) => {
      for (let k = i - 1; k >= 0; k -= 1) if (lines[k].trim()) return indentOf(lines[k]);
      return null;
    };
    const show = () => {
      const cur = readOpts();
      const text = lineText(lines[state.i], state.i + 1, lines.length, cur, prevIndent(state.i));
      say.textContent = "";
      // бір мәтін қайталанса да экран оқу құралы қайта оқысын: тазалап, келесі кадрда жазамыз
      global.requestAnimationFrame(() => { say.textContent = text; });
      if (cur.voice) speak(text);
      const cs = global.getComputedStyle(pre);
      const pt = parseFloat(cs.paddingTop) || 0, pb = parseFloat(cs.paddingBottom) || 0;
      const lh = (pre.scrollHeight - pt - pb) / Math.max(1, lines.length);
      hl.style.top = pt + state.i * lh + "px";
      hl.style.height = lh + "px";
      const y = pt + state.i * lh;
      if (y < pre.scrollTop || y + lh > pre.scrollTop + pre.clientHeight) pre.scrollTop = Math.max(0, y - pre.clientHeight / 2);
    };
    const go = (i) => { state.i = Math.max(0, Math.min(lines.length - 1, i)); show(); };

    bar.addEventListener("click", (e) => {
      const a = e.target.closest("[data-cr]");
      if (!a || a.tagName === "INPUT") return;
      if (a.dataset.cr === "prev") go(state.i - 1);
      else if (a.dataset.cr === "next") go(state.i + 1);
      else if (a.dataset.cr === "again") show();
      else if (a.dataset.cr === "close") close();
    });
    bar.addEventListener("change", (e) => {
      const t = e.target;
      if (!t.dataset.cr) return;
      const cur = readOpts();
      cur[t.dataset.cr] = t.checked;
      saveOpts(cur);
      if (t.dataset.cr === "voice" && !t.checked && global.speechSynthesis) global.speechSynthesis.cancel();
      if (t.dataset.cr === "voice" && t.checked && !global.speechSynthesis) say.textContent = "Бұл браузерде дауыс жоқ: мәтінді экран оқу құралы оқиды.";
    });
    bar.addEventListener("keydown", (e) => {
      if (e.target.tagName === "INPUT" && (e.key === " " || e.key === "Enter")) return;
      const k = e.key;
      if (k === "ArrowDown" || k === "j") { e.preventDefault(); go(state.i + 1); }
      else if (k === "ArrowUp" || k === "k") { e.preventDefault(); go(state.i - 1); }
      else if (k === "Home") { e.preventDefault(); go(0); }
      else if (k === "End") { e.preventDefault(); go(lines.length - 1); }
      else if (k === "Escape") { e.preventDefault(); close(); }
    });
    bar.querySelector('[data-cr="next"]').focus();
    go(0);
  }

  let seq = 0;
  function attach(root) {
    (root || doc).querySelectorAll("pre").forEach((pre) => {
      if (pre.dataset.cr || pre.closest(".ce, .cr-bar, [aria-hidden='true']")) return;
      const text = codeText(pre);
      if (!text.trim()) return;
      pre.dataset.cr = "1";
      if (!pre.id) { do { seq += 1; } while (doc.getElementById("cr-code-" + seq)); pre.id = "cr-code-" + seq; }
      const btn = doc.createElement("button");
      btn.type = "button";
      btn.className = "cr-open";
      btn.setAttribute("aria-controls", pre.id);
      btn.setAttribute("aria-expanded", "false");
      const count = splitLines(text).length;
      btn.textContent = `Кодты жол-жолымен оқу (${count} жол)`;
      btn.addEventListener("click", () => start(pre, btn));
      pre.parentNode.insertBefore(btn, pre);
    });
  }

  /* Батырмалар әдепкіде қойылмайды (беттің құрылымы өзгермесін). Экран оқу құралы мен пернетақта қолданушысы
     «Мазмұнға өту» сілтемесінен кейін бір батырма табады: ол бетке код оқушысын қосады. Баптауда «Код оқушысы
     батырмалары» қосулы болса (html.a11y-cr), батырмалар бет ашылғанда бірден көрінеді. */
  function launcher() {
    const n = [...doc.querySelectorAll("pre")].filter((p) => !p.closest(".ce, [aria-hidden='true']") && codeText(p).trim()).length;
    if (!n) return;
    if (doc.documentElement.classList.contains("a11y-cr")) { attach(); return; }
    const b = doc.createElement("button");
    b.type = "button";
    b.className = "cr-launch";
    b.textContent = `Бетте ${n} код блогы бар: код оқушысын қосу`;
    b.addEventListener("click", () => {
      attach();
      b.remove();
      const first = doc.querySelector(".cr-open");
      if (first) first.focus();
    });
    const skip = doc.querySelector(".skip-link");
    if (skip) skip.after(b); else doc.body.prepend(b);
  }

  if (global.speechSynthesis && global.speechSynthesis.addEventListener) {
    global.speechSynthesis.addEventListener("voiceschanged", () => { voices = global.speechSynthesis.getVoices(); });
  }
  global.AO17CodeReader = { attach, lineText, splitLines };
  launcher();
})(typeof window !== "undefined" ? window : globalThis);
