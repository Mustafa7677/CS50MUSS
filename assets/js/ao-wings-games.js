/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
/* AO17 «Ойын» форматы: ұлттық ойын үлгісіндегі алты ойын. assets/js/ao-wings.js «Ойын» бөлімі ашылғанда ғана жүктеп, AO17Games.mount(box, D, api) шақырады.
   Асық ату (ұғымды тану), Бәйге (дұрыс пен бұрыс), Керуен (рет), Бес тас (жұптау), Қой қоралау (топтау), Арқан тарту (екі топ, бір құрылғы).
   Ереже бәріне ортақ: ұпай тек дұрыс жауапқа беріледі, жылдамдық пен сәттілік есепке кірмейді; қате сұрақ түсіндірмесімен бірге осы раундта қайта келеді;
   бірінші реттен 70% болса, қанат көтеріледі. Сақталатыны (api.save): asyq, baige, keruen, bestas, qoi, arqan - үздік пайыз; baige_run - үздік жүрістің ізі (елес ат).
   Пернелер тек ойынның өз элементінде тыңдалады, бөлім жабылса сағат пен дыбыс тоқтайды. Таза логика (LOGIC) браузерсіз тексеріледі: tests/academy/wings-games.test.js. */
(function (root, make) {
  "use strict";
  if (typeof module === "object" && module.exports) module.exports = make(null);   // бірлік тест
  else root.AO17Games = make(root);
})(typeof window === "object" ? window : this, function (win) {
  "use strict";
  // ================================================================ 1. таза логика
  const PASS = 0.7;
  function shuffle(a, rnd) {
    const r = rnd || Math.random, x = a.slice();
    for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; }
    return x;
  }
  // Раунд: сұрақтың кезегі. Қате кеткені gap сұрақтан кейін (не ең соңында) қайта келеді; есепке бірінші жауап қана кіреді
  function round(ids, gap) {
    const g = gap || 3, R = {
      queue: ids.slice(), all: ids.slice(), total: ids.length, first: {}, turns: [],
      cur: () => R.queue[0],
      again: () => R.queue[0] in R.first,
      take(id) { const i = R.queue.indexOf(id); if (i > 0) { R.queue.splice(i, 1); R.queue.unshift(id); } return i >= 0; },
      answer(ok) {
        if (!R.queue.length) return null;
        const id = R.queue.shift();
        if (!(id in R.first)) R.first[id] = !!ok;
        R.turns.push(!!ok);
        if (!ok) R.queue.splice(Math.min(g, R.queue.length), 0, id);
        return id;
      },
      done: () => !R.queue.length,
      solved: () => R.total - R.queue.length,
      state: (id) => (R.queue.includes(id) ? (id in R.first ? "again" : "") : R.first[id] ? "ok" : "late"),
      score: () => R.all.filter((id) => R.first[id] === true).length,
    };
    return R;
  }
  // Арқан тарту: әр топтың өз кезегі бар, топтар алма-кезек жауап береді; бір топ біткенде қалғаны өз сұрақтарын аяқтайды
  function duel(a, b, gap) {
    const T = [round(a, gap), round(b, gap)], M = {
      teams: T, team: 0, all: a.concat(b), total: a.length + b.length, first: {}, turns: [],
      cur: () => T[M.team].cur(), again: () => T[M.team].again(),
      answer(ok) {
        const id = T[M.team].answer(ok);
        if (id === null) return null;
        if (!(id in M.first)) M.first[id] = !!ok;
        M.turns.push(!!ok);
        M.last = M.team;
        if (!T[1 - M.team].done()) M.team = 1 - M.team;
        return id;
      },
      done: () => T[0].done() && T[1].done(),
      solved: () => T[0].solved() + T[1].solved(),
      score: () => T[0].score() + T[1].score(),
      pull: () => T[1].score() - T[0].score(),   // теріс - бірінші топ жағы, оң - екінші топ жағы
    };
    return M;
  }
  const result = (ok, total) => ({ ok, total, pct: total ? Math.round(ok / total * 100) : 0, pass: total > 0 && ok / total >= PASS - 1e-9, need: Math.max(0, Math.ceil(total * PASS - 1e-9) - ok) });
  // Реттеу: өзара реті дұрыс тұрған ең үлкен топ орнында қалады (ең ұзын өсетін тізбек), қалғаны ауысқан болып саналады
  function checkOrder(seq) {
    const n = seq.length, len = Array(n).fill(1), prev = Array(n).fill(-1);
    let best = n ? 0 : -1;
    for (let i = 0; i < n; i++) { for (let j = 0; j < i; j++) if (seq[j] < seq[i] && len[j] + 1 > len[i]) { len[i] = len[j] + 1; prev[i] = j; } if (len[i] > len[best]) best = i; }
    const keep = [];
    for (let i = best; i >= 0; i = prev[i]) keep.unshift(seq[i]);
    return { keep, moved: seq.filter((x) => !keep.includes(x)).sort((x, y) => x - y), ok: keep.length === n };
  }
  const place = (s, i) => (i === 0 ? "ең бірінші қадам" : (i === s.length - 1 ? "ең соңғы қадам, " : "") + `«${s[i - 1]}» дегеннен кейін`);
  // Төрт нұсқа: дұрысы және басқа үшеуі
  function choices(n, i, k, rnd) { const o = shuffle([...Array(n).keys()].filter((x) => x !== i), rnd).slice(0, k - 1); return shuffle(o.concat(i), rnd); }
  // Бес жұп және (ұғым жетсе) бір артық анықтама: соңғы жұп та ойланбай табылмайды
  function pairs(n, k, rnd) { const p = shuffle([...Array(n).keys()], rnd), s = p.slice(0, k), x = p.length > k ? p[k] : -1; return { stones: s, defs: shuffle(x < 0 ? s : s.concat(x), rnd), extra: x }; }
  // Арқан тартудың сұрақтары: қолдану сұрақтары мен ұғымдар екі топқа тең бөлінеді (сабақ тестінің сұрағы алынбайды)
  function duelPool(D, max, rnd) {
    const even = (x) => x - x % 2, q = shuffle((D.quiz || []).map((_, i) => "q" + i), rnd), nt = (D.terms || []).length, t = nt >= 4 ? shuffle(D.terms.map((_, i) => "t" + i), rnd) : [];
    const f = shuffle((D.facts || []).map((_, i) => "f" + i), rnd), m = max || 10, out = [[], []];
    const add = (a) => { const have = out[0].length * 2; a.slice(0, even(Math.min(a.length, m - have))).forEach((x, i) => out[i % 2].push(x)); };
    add(q); add(t); if (out[0].length < 3) add(f);
    return out;
  }
  // Бәйге: үздік жүрістің ізі бір санға сыяды. Жүріс саны аз болған сайын сан кіші; тең болса, ерте озғаны кіші
  const BITS = 26;
  const packRun = (turns) => (turns.length && turns.length <= BITS ? turns.length * 2 ** BITS + turns.reduce((s, ok, i) => s + (ok ? 0 : 2 ** (BITS - 1 - i)), 0) : null);
  function unpackRun(v) {
    const n = Math.floor(v / 2 ** BITS), b = v - n * 2 ** BITS;
    return n > 0 && n <= BITS ? Array.from({ length: n }, (_, i) => Math.floor(b / 2 ** (BITS - 1 - i)) % 2 === 0) : null;
  }
  // сақтаудан оқылған мән: пайыз 0-100, елес аттың ізі ашылатын сан. Бүлінген жазба жоқ деп саналады
  const valid = (g, v) => typeof v === "number" && (g === "baige_run" ? unpackRun(v) !== null : v >= 0 && v <= 100);
  const steps = (turns, t) => turns.slice(0, t).filter(Boolean).length;
  // Қай бөлімді қайталау керек: сирек сөздері ең көп ұқсайтын бөлім (ереже, болжам емес). Сенімді ұқсастық болмаса, null
  const stems = (t) => new Set((String(t).toLowerCase().match(/[\p{L}]{4,}/gu) || []).map((w) => w.slice(0, 5)));
  function nearest(text, secs) {
    const S = secs.map((s) => stems(s.t)), need = [...stems(text)];
    let best = null, top = 0;
    S.forEach((set, i) => {
      let v = 0;
      need.forEach((w) => { if (set.has(w)) v += Math.log(1 + S.length / S.filter((x) => x.has(w)).length); });
      v /= Math.pow(set.size || 1, 0.25);
      if (v > top + 1e-9) { top = v; best = secs[i]; }
    });
    return top > 0.35 ? best : null;
  }
  const LOGIC = { PASS, shuffle, round, duel, result, checkOrder, place, choices, pairs, duelPool, packRun, unpackRun, valid, steps, nearest };

  // ================================================================ 2. суреттер: түпнұсқа SVG, комикстің тілімен (сия сызығы, жазық бояу)
  const INK = "#1b1510";
  const limb = (d, w, c) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w + 3.6}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const shape = (d, c, w) => `<path d="${d}" fill="${c}" stroke="${INK}" stroke-width="${w || 2}" stroke-linejoin="round" stroke-linecap="round"/>`;
  const line = (d, c, w) => `<path d="${d}" fill="none" stroke="${c || INK}" stroke-width="${w || 1.8}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const dot = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c || INK}"/>`;
  const svg = (vb, body, cls, x) => `<svg class="${cls || ""}" viewBox="${vb}" aria-hidden="true" focusable="false"${x || ""}>${body}</svg>`;

  const ART = {
    // асық: алшы жағы, белі қынама, екі жағында екі құлағы
    asyq: (c, d) => svg("0 0 60 74", shape("M13 7C18 1 26 3 30 9C34 3 42 1 47 7C54 14 51 23 46 28C42 33 42 41 46 46C52 52 54 61 47 67C41 72 34 70 30 65C26 70 19 72 13 67C6 61 8 52 14 46C18 41 18 33 14 28C9 23 6 14 13 7Z", c || "#f3e3c3", 2.6)
      + shape("M23 24C24 15 36 15 37 24C39 32 38 42 37 50C36 59 24 59 23 50C22 42 21 32 23 24Z", d || "#dcc196", 1.8) + line("M30 21C27 30 33 40 30 53", INK, 1.6)
      + line("M14 13C16 9 20 8 23 10", "#fffaf0", 2.6) + line("M14 53C12 57 13 61 16 63", d || "#c9a873", 2)),
    // сақа: ірі, қызыл боялған, ортасында құйылған қорғасын
    saka: () => svg("0 0 60 74", shape("M13 7C18 1 26 3 30 9C34 3 42 1 47 7C54 14 51 23 46 28C42 33 42 41 46 46C52 52 54 61 47 67C41 72 34 70 30 65C26 70 19 72 13 67C6 61 8 52 14 46C18 41 18 33 14 28C9 23 6 14 13 7Z", "#a3222f", 2.8)
      + shape("M23 24C24 15 36 15 37 24C39 32 38 42 37 50C36 59 24 59 23 50C22 42 21 32 23 24Z", "#7a1722", 1.8) + `<circle cx="30" cy="37" r="7" fill="#c8ccd2" stroke="${INK}" stroke-width="1.8"/>` + dot(27.6, 34.6, 2, "#fff") + line("M14 13C16 9 20 8 23 10", "#f08a7a", 2.6)),
    // шауып бара жатқан ат, үстінде шапанды бала
    horse: (coat, dark, chapan) => svg("0 -9 172 126", shape("M46 56C32 44 22 54 6 47C10 60 26 68 44 66Z", dark)
      + limb("M54 74L38 86L22 82", 8, dark) + line("M22 82l-7 -4", INK, 7) + limb("M108 72L130 76L144 70", 7, dark) + line("M144 70l7 -4", INK, 6.4)
      + shape("M42 62C42 48 58 46 74 50C88 53 102 44 114 46C124 52 122 72 110 78C96 84 66 82 52 80C44 77 42 70 42 62Z", coat)
      + shape("M102 52C110 40 118 30 126 23L135 17L138 25C146 31 153 37 158 43C160 50 153 54 148 51C142 48 137 47 133 47C130 57 124 68 114 74Z", coat)
      + shape("M128 23L130 11L137 19Z", coat, 1.8) + shape("M101 54C105 38 114 26 127 18C126 30 120 42 110 52Z", dark) + shape("M130 16C136 18 140 22 141 28C136 27 132 24 129 20Z", dark, 1.4)
      + dot(140.5, 34, 2.1) + dot(154, 46.5, 1.4) + line("M137 48L143 27", "#f2b705", 2) + line("M144 47C132 54 112 50 104 42", INK, 1.8)
      + limb("M58 78L46 96L30 104", 9, coat) + line("M30 104l-8 3", INK, 8) + limb("M106 76L122 92L138 94", 8.4, coat) + line("M138 94l8 0", INK, 7.4)
      + shape("M66 48C76 53 88 51 97 47L100 66C90 73 76 73 65 68Z", chapan === "#0a4c7a" ? "#a3222f" : "#0a4c7a") + line("M66.5 64C77 69 89 68 98.5 62", "#f2b705", 2.4)
      + limb("M83 46L94 58L90 70", 7.5, "#5a3a24") + line("M90 70l7 1", INK, 6.5)
      + shape("M69 49C66 34 74 21 86 20C96 21 98 34 93 50C86 54 76 54 69 49Z", chapan) + line("M71 45C78 49 87 49 94 45", "#f2b705", 3.2)
      + limb("M85 29L97 41L106 42", 6.6, chapan) + dot(107, 42, 4.2, INK) + dot(107, 42, 3, "#e8b48a")
      + `<circle cx="91" cy="12" r="10" fill="#e8b48a" stroke="${INK}" stroke-width="2"/>` + dot(95.5, 12, 1.5) + line("M94 17q3 1.5 5 -.5", INK, 1.5)
      + shape("M80 9C80 -4 97 -7 102 6L103 9C96 5 88 6 80 9Z", chapan) + line("M81 8.5C88 5 96 4.5 102.5 8", "#f2b705", 2.6)),
    // қос өркешті түйе, солға қарап келеді; жүгі бар не жоқ
    camel: (load) => svg("0 0 132 104", limb("M46 62L44 80L46 96", 7.5, "#b97f43") + limb("M94 62L98 80L94 96", 7.5, "#b97f43") + line("M113 52q9 8 4 22", INK, 5) + line("M113 52q9 8 4 22", "#b97f43", 2.2) + dot(117, 75, 3)
      + limb("M38 58C22 62 19 44 24 27", 12, "#d99a55")
      + shape("M32 62C29 50 35 42 42 39C46 20 58 19 63 37C68 41 72 41 76 37C80 18 94 19 98 39C110 42 117 54 112 66C106 76 92 77 74 74C56 78 38 76 32 62Z", "#d99a55")
      + shape("M46 30C49 19 57 20 61 31C56 28 51 28 46 30Z", "#8a5427", 1.6) + shape("M79 29C82 18 91 19 95 31C90 27 84 27 79 29Z", "#8a5427", 1.6)
      + `<ellipse cx="20" cy="22" rx="13" ry="9.5" fill="#d99a55" stroke="${INK}" stroke-width="2"/><ellipse cx="10" cy="26" rx="7.5" ry="6" fill="#efc48c" stroke="${INK}" stroke-width="1.7"/>` + dot(6.5, 24.5, 1) + line("M6 29q4 2 7 0", INK, 1.3)
      + line("M14 19.5q3.5 -3.5 7 0", INK, 1.8) + shape("M29 16C30 8 36 8 35 15C34 19 30 20 29 16Z", "#b97f43", 1.5) + shape("M15 13C18 7 26 7 29 13C24 11 20 11 15 13Z", "#8a5427", 1.5)
      + limb("M54 70L50 84L54 98", 8, "#d99a55") + limb("M102 68L106 84L102 98", 8, "#d99a55")
      + (load ? shape("M50 41C60 46 80 46 90 41L93 66C80 72 60 72 47 66Z", "#a3222f") + line("M48.5 60C60 66 80 66 91.5 60", "#f2b705", 2.6) + shape("M57 27h26q5 0 5 6v7q0 5 -5 5H57q-5 0 -5 -5v-7q0 -6 5 -6Z", "#0a4c7a") + line("M62 27v18M78 27v18", "#f2b705", 2.4)
        : shape("M54 42C62 46 78 46 86 42L88 60C78 64 62 64 52 60Z", "#efe0c2", 1.8) + line("M53.5 55C62 59 78 59 87 55", "#a3222f", 2.2))),
    // құйрықты қой
    sheep: () => { const w = [[26, 32, 12], [38, 24, 13], [53, 23, 13], [64, 31, 11], [60, 42, 12], [45, 46, 13], [30, 44, 12]];
      return svg("0 0 98 76", ["M32 52v16", "M44 54v15", "M56 54v15", "M66 50v16"].map((d) => line(d, INK, 7.5) + line(d, "#5a4636", 3.6)).join("")
        + `<ellipse cx="14" cy="42" rx="10" ry="11" fill="#f1e6d0" stroke="${INK}" stroke-width="2.2"/>`
        + w.map((c) => `<circle cx="${c[0]}" cy="${c[1]}" r="${c[2]}" fill="#fbf5e8" stroke="${INK}" stroke-width="4.4"/>`).join("") + w.map((c) => dot(c[0], c[1], c[2], "#fbf5e8")).join("") + `<rect x="26" y="24" width="38" height="22" fill="#fbf5e8"/>`
        + line("M30 30q5 -4 9 0M46 38q5 -4 9 0M34 44q4 -3 8 0M52 28q4 -3 8 0", "#d8c8a8", 2)
        + shape("M70 18C78 13 90 18 92 29C93 38 86 44 79 42C71 40 66 26 70 18Z", "#6b4a34") + shape("M71 21C64 20 60 25 63 31C67 32 71 28 73 24Z", "#6b4a34", 1.8)
        + `<circle cx="75" cy="17" r="6.5" fill="#fbf5e8" stroke="${INK}" stroke-width="2"/>` + dot(83, 27, 2.1, "#fff") + dot(83.5, 27.3, 1.3) + dot(89.5, 33, 1) + line("M82 37q3 1.5 6 -1", INK, 1.4)); },
    // арқан тартқан адам: оңға қарап, солға шалқая тартады
    puller: (chapan, hat, skin) => limb("M30 74L48 86L54 106", 8.5, "#3b3f52") + line("M54 107l9 1", INK, 8) + limb("M24 76L34 94L32 108", 9, "#4a4f66") + line("M32 109l10 1", INK, 8.4)
      + shape("M4 38C8 27 27 27 31 38L41 76C36 86 18 87 12 80Z", chapan, 2.2) + line("M13 74C20 79 32 78 39 70", "#f2b705", 3.2)
      + `<circle cx="15" cy="17" r="12" fill="${skin}" stroke="${INK}" stroke-width="2.2"/>` + dot(20.5, 16, 1.7) + line("M18 23q4 1 6 -1.5", INK, 1.7) + line("M18 11.5l5 1", INK, 1.7)
      + (hat ? shape("M2 14C2 -1 23 -4 29 9L30 12C20 7 11 8 2 14Z", chapan, 2.2) + line("M3 12.5C11 7 20 6 29 10.5", "#f2b705", 2.8) : shape("M3 17C1 2 20 -2 28 9C20 8 10 9 6 20Z", "#241813", 2)),
    arms: (chapan, skin) => limb("M18 44L42 58L58 57", 8, chapan) + `<circle cx="62" cy="56" r="5.2" fill="${skin}" stroke="${INK}" stroke-width="1.9"/>`,
    team: (c, flip) => { const S = ["#e8b48a", "#d99e73", "#efc39c"], man = (x, i) => `<g transform="translate(${x} 0)">${ART.puller(c, i !== 1, S[i])}</g>`, arm = (x, i) => `<g transform="translate(${x} 0)">${ART.arms(c, S[i])}</g>`;
      return svg("0 -8 210 124", `<g class="ug-men">${[0, 66, 132].map(man).join("")}</g><path d="M0 57H210" stroke="${INK}" stroke-width="8.4"/><path d="M0 57H210" stroke="#d8b06a" stroke-width="4.8"/><path d="M2 59l5 -4M12 59l5 -4M22 59l5 -4M32 59l5 -4M42 59l5 -4M52 59l5 -4M72 59l5 -4M82 59l5 -4M92 59l5 -4M102 59l5 -4M112 59l5 -4M138 59l5 -4M148 59l5 -4M158 59l5 -4M168 59l5 -4M178 59l5 -4M198 59l5 -4" stroke="#8a5f28" stroke-width="1.4"/><g class="ug-men">${[0, 66, 132].map(arm).join("")}</g>`, "ug-team" + (flip ? " is-r" : "")); },
    // дала: аспан, тау, төбе, жер. Түсі CSS айнымалысынан: түнгі түсте қараңғыланады
    land: (yurt) => svg("0 0 900 260", `<rect width="900" height="260" fill="var(--u-sky)"/><circle cx="752" cy="96" r="22" fill="var(--u-sun)"/><path d="M0 150L90 92L150 124L250 62L340 126L430 88L520 138L620 74L720 130L800 96L900 140V260H0Z" fill="var(--u-mt)"/><path d="M250 62L222 84L240 82L252 94L264 80L280 84ZM620 74L592 94L610 91L622 102L634 89L650 94Z" fill="var(--u-snow)"/><path d="M0 168C160 128 300 172 460 152S760 128 900 160V260H0Z" fill="var(--u-hill)"/><path d="M0 196C220 178 420 200 620 188S840 184 900 190V260H0Z" fill="var(--u-ground)"/>`
      + (yurt ? `<g transform="translate(${yurt} 178)">${shape("M-34 0V-20Q-34 -23 -31 -24C-18 -40 -9 -44 0 -44S18 -40 31 -24Q34 -23 34 -20V0Z", "#f4ecdb", 1.8)}<path d="M-33 -21H33V-15H-33Z" fill="#a3222f"/>${shape("M-7 0V-14H7V0Z", "#8a5427", 1.5)}${shape("M-9 -42Q0 -49 9 -42Z", "#8a5427", 1.3)}</g>` : ""), "ug-land", ' preserveAspectRatio="xMidYMax slice"'),
    flag: () => svg("0 0 34 90", line("M6 88V4", INK, 4) + shape("M8 6C16 2 22 11 31 7L25 17.5L31 28C22 32 16 23 8 27Z", "#f2b705") + line("M12 10V22", "#a3222f", 2.6)),
  };

  if (!win) return { logic: LOGIC, art: ART };

  // ================================================================ 3. ортақ бөліктер
  const doc = win.document, PREF = "ao17:games";
  const $ = (s, r) => r.querySelector(s), $$ = (s, r) => [...r.querySelectorAll(s)];
  const ic = (d) => `<svg class="ug-ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${d}</svg>`;
  const I = {
    back: '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>', next: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>', again: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>',
    ok: '<path d="M20 6 9 17l-5-5"/>', no: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>', full: '<path d="m15 15 6 6"/><path d="m15 9 6-6"/><path d="M21 16v5h-5"/><path d="M21 8V3h-5"/><path d="M3 16v5h5"/><path d="m3 21 6-6"/><path d="M3 8V3h5"/><path d="M9 9 3 3"/>',
    snd: '<path d="M11 4.7a.7.7 0 0 0-1.2-.5L6.4 7.6A1.4 1.4 0 0 1 5.4 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.4a1.4 1.4 0 0 1 1 .4l3.4 3.4a.7.7 0 0 0 1.2-.5z"/><path d="M16 9a5 5 0 0 1 0 6"/><path d="M19.4 18.4a9 9 0 0 0 0-12.8"/>',
    mute: '<path d="M11 4.7a.7.7 0 0 0-1.2-.5L6.4 7.6A1.4 1.4 0 0 1 5.4 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.4a1.4 1.4 0 0 1 1 .4l3.4 3.4a.7.7 0 0 0 1.2-.5z"/><path d="m16.5 14.5 5-5"/><path d="m16.5 9.5 5 5"/>',
    clock: '<path d="M10 2h4"/><path d="m12 14 3-3"/><circle cx="12" cy="14" r="8"/>', repeat: '<path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>',
  };
  const RED = "#a3222f", BLUE = "#0a4c7a", TEAM = ["Бүркіт", "Барыс"];
  const GAMES = {
    asyq: { t: "Асық ату", d: "Сипаттамасынан ұғымды таны", n: (D) => `${D.terms.length} ұғым`, has: (D) => (D.terms || []).length >= 4, pic: () => ART.asyq() + ART.asyq() + ART.saka() },
    baige: { t: "Бәйге", d: "Расты жалғаннан ажырат", n: (D) => `${D.facts.length} тұжырым`, has: (D) => (D.facts || []).length >= 4, pic: () => ART.horse("#b8743a", "#4a2b18", RED) },
    keruen: { t: "Керуен", d: "Қадамдарды ретке келтір", n: (D) => `${D.order.s.length} қадам`, has: (D) => D.order && (D.order.s || []).length >= 3, pic: () => ART.camel(1) + ART.camel(1) },
    bestas: { t: "Бес тас", d: "Ұғымды мағынасымен жұпта", n: (D) => `${Math.min(5, D.terms.length)} жұп`, has: (D) => (D.terms || []).length >= 4, pic: () => '<i class="ug-pb"></i>'.repeat(5) },
    qoi: { t: "Қой қоралау", d: "Белгісіне қарап топта", n: (D) => `${D.sort.items.length} қой`, has: (D) => D.sort && (D.sort.items || []).length >= 4, pic: () => ART.sheep() + '<i class="ug-fence"></i>' },
    arqan: { t: "Арқан тарту", d: "Екі топ, бір құрылғы: сыныпқа да жарайды", n: (D) => `${duelPool(D).flat().length} сұрақ`, has: (D) => duelPool(D).flat().length >= 6, pic: () => ART.team(RED) + ART.team(BLUE, 1) },
  };
  const readPref = () => { try { const v = JSON.parse(win.localStorage.getItem(PREF) || "{}"); return v && typeof v === "object" && !Array.isArray(v) ? v : {}; } catch (e) { return {}; } };
  const mmss = (s) => Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");

  let want = win && win.location ? (/[?&]oyin=([a-z]+)/.exec(win.location.search) || [])[1] : "";   // ?oyin=asyq#wp-g
  function mount(box, D, api) {
    if (box.__ug) box.__ug();   // қайта ашылса, бұрынғысы толық жиналады
    const esc = api.esc, still = api.still, pref = readPref(), mem = {};
    const el = (h) => { const t = doc.createElement("template"); t.innerHTML = h.trim(); return t.content.firstElementChild; };
    const dot2 = (t) => (/[.!?…]$/.test(t) ? t : t + ".");
    const ug = el('<div class="ug" data-ug tabindex="-1"></div>');   // tabindex: ойынның бос жерін басқанда да пернелер жұмыс істей береді
    let key = "", secs = 0, tick = 0, snd = null, lastPick = "";
    box.textContent = "";
    box.append(ug);

    // ---------------------------------------------------------------- баптау: дыбыс пен сағат (әдепкіде өшірулі)
    const keep = () => { try { win.localStorage.setItem(PREF, JSON.stringify(pref)); } catch (e) { /* жеке режим */ } };
    const NOTE = { ok: [[392, 0, .16], [587, .09, .26]], no: [[165, 0, .2], [147, .1, .24]], hit: [[262, 0, .08]], end: [[392, 0, .18], [494, .11, .18], [587, .22, .2], [784, .34, .5]] };
    function sound(k) {
      if (!pref.s) return;
      const AC = win.AudioContext || win.webkitAudioContext;
      if (!AC) return;
      try {
        snd = snd || new AC();
        if (snd.state === "suspended") snd.resume();
        NOTE[k].forEach(([f, at, len]) => { const o = snd.createOscillator(), g = snd.createGain(), t = snd.currentTime + at; o.type = "triangle"; o.frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.16, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g); g.connect(snd.destination); o.start(t); o.stop(t + len + .03); });
      } catch (e) { /* дыбыссыз да ойналады */ }
    }
    const hush = () => { if (snd) { snd.close().catch(() => {}); snd = null; } };
    const drawClock = () => { const c = $("[data-clk]", ug); if (c) { c.hidden = !pref.t; c.textContent = mmss(secs); } };
    function clock() { clearInterval(tick); tick = 0; if (pref.t && key && key !== "end" && !hidden()) tick = win.setInterval(() => { if (!doc.hidden && seen()) { secs++; drawClock(); } }, 1000); drawClock(); }
    const seen = () => { const b = ug.getBoundingClientRect(); return b.bottom > 0 && b.top < win.innerHeight; };   // басқа бөлімді оқып отырғанда сағат күтеді
    const panel = box.closest(".wg-p"), hidden = () => !!(panel && panel.hidden);
    const eye = panel ? new MutationObserver(() => { if (hidden()) { hush(); if (isFull()) full(false); } clock(); }) : null;
    if (eye) eye.observe(panel, { attributes: true, attributeFilter: ["hidden"] });
    box.__ug = () => { clearInterval(tick); hush(); if (eye) eye.disconnect(); if (isFull()) full(false); ug.remove(); box.__ug = null; };

    // толық экран: сыныптағы тақтаға және шағын телефонға
    const isFull = () => ug.classList.contains("is-full");
    function full(on) {
      if (on) { ug.classList.add("is-full"); doc.body.classList.add("ug-lock"); if (ug.requestFullscreen) ug.requestFullscreen().catch(() => {}); }   // iPhone: тек терезені жабады
      else { ug.classList.remove("is-full"); doc.body.classList.remove("ug-lock"); if (doc.fullscreenElement === ug) doc.exitFullscreen().catch(() => {}); }
      $$("[data-full]", ug).forEach((b) => b.setAttribute("aria-pressed", String(on)));
    }
    ug.addEventListener("fullscreenchange", () => { if (doc.fullscreenElement !== ug && isFull()) full(false); });

    // ---------------------------------------------------------------- нәтиже: 70%-дан бастап қанат көтеріледі
    const bestOf = (g) => { const v = api.best(g), a = valid(g, v) ? v : undefined, b = mem[g]; return a === undefined ? b : b === undefined ? a : g === "baige_run" ? Math.min(a, b) : Math.max(a, b); };
    // 70%-ға жетпеген нәтиже де сақталады, бірақ қанат көтерілмейді: save() төртінші аргументі (quiet)
    function store(g, v, low, pass) {
      const old = bestOf(g), rec = old === undefined || (low ? v < old : v > old);
      if (rec) mem[g] = v;
      api.save(g, v, low, !pass);
      return rec && old !== undefined ? "new" : old === undefined ? "first" : "";
    }

    // ---------------------------------------------------------------- бастапқы экран
    const LIST = Object.keys(GAMES).filter((g) => { try { return GAMES[g].has(D); } catch (e) { return false; } });
    const toggles = () => `<button type="button" class="ug-tg" data-tg="s" aria-pressed="${!!pref.s}">${ic(pref.s ? I.snd : I.mute)}<span>Дыбыс</span></button><button type="button" class="ug-tg" data-tg="t" aria-pressed="${!!pref.t}">${ic(I.clock)}<span>Сағат</span></button>`;
    function menu(focus) {
      key = ""; undo = null; clock();
      ug.removeAttribute("data-team");
      ug.innerHTML = LIST.length ? `<ul class="ug-list">${LIST.map((g) => { const G = GAMES[g], b = bestOf(g); return `<li><button type="button" class="ug-card" data-game="${g}"><span class="ug-pic p-${g}" aria-hidden="true">${G.pic()}</span><span class="ug-tx"><b>${G.t}</b><span>${G.d}</span><small>${G.n(D)}${b === undefined ? "" : `<em>үздік ${b}%</em>`}</small></span></button></li>`; }).join("")}</ul>
        <div class="ug-set">${toggles()}<p>Ұпайды тек дұрыс жауап береді. Сағат нәтижеге әсер етпейді.</p></div>` : '<p class="mk-nojs">Бұл сабаққа ойын әлі дайын емес.</p>';
      if (focus) { const b = $(`[data-game="${focus}"]`, ug); if (b) b.focus({ preventScroll: true }); top(); }
    }
    // беттің жабысқақ форматтар жолағы (болса) ойынның үстін жауып қалмасын: биіктігі орнында өлшенеді
    const bar = () => { const n = doc.querySelector(".wg-nav"), h = n && n.offsetHeight ? Math.round(parseFloat(win.getComputedStyle(n).top) + n.offsetHeight + 8) : 0; if (h > 0) { ug.style.setProperty("--ug-top", h + "px"); ug.style.setProperty("--ug-sm", Math.max(0, h - (parseFloat(win.getComputedStyle(doc.documentElement).scrollPaddingTop) || 0)) + "px"); } return h; };   // --ug-sm: беттің өз scroll-padding-і екі рет саналмасын
    const top = () => { bar(); if (isFull()) ug.scrollTop = 0; else ug.scrollIntoView({ block: "start", behavior: still() ? "auto" : "smooth" }); };
    let moved = false;
    const near = (n) => { bar(); moved = true; if (n) n.scrollIntoView({ block: "nearest", behavior: still() ? "auto" : "smooth" }); };

    // батырма төменгі мәзірдің астында қалса ғана жылжытамыз
    const peek = (n) => { const b = n.getBoundingClientRect().bottom, bar = doc.querySelector(".bnav"), h = bar && bar.offsetParent !== null ? bar.getBoundingClientRect().top : win.innerHeight; if (b > (isFull() ? win.innerHeight : Math.min(h > 100 ? h : win.innerHeight, win.innerHeight)) - 8) near(n); };

    // ойынның қаңқасы: тақырып жолы, қысқа ереже, сахна, жауап, түсіндірме
    function shell(g, how, mid) {
      key = g; secs = 0;
      ug.innerHTML = `<div class="ug-bar"><button type="button" class="ug-b" data-menu aria-label="Ойындар тізіміне">${ic(I.back)}</button><h4>${GAMES[g].t}</h4><span class="ug-clk" data-clk hidden></span>
          <button type="button" class="ug-b" data-tg="s" aria-pressed="${!!pref.s}" aria-label="Дыбыс" title="Дыбыс">${ic(pref.s ? I.snd : I.mute)}</button><button type="button" class="ug-b" data-full aria-pressed="${isFull()}" aria-label="Толық экран" title="Толық экран">${ic(I.full)}</button></div>
        <div class="ug-g g-${g}"><p class="ug-how">${how}</p>${mid}</div>`;
      clock(); top();
    }
    const meter = '<div class="ug-m"><p data-n></p><ol data-dots aria-hidden="true"></ol></div>';
    function progress(R) {
      const n = $("[data-n]", ug), ol = $("[data-dots]", ug);
      if (n) n.textContent = `Білгенің ${R.solved()} / ${R.total}`;
      if (ol) ol.innerHTML = R.all.map((id) => `<li class="${R.state(id)}${id === R.cur() ? " on" : ""}"></li>`).join("");
    }
    const note = (ok, h, x, tf) => `<div class="ug-note ${ok ? "is-ok" : "is-no"}">${ic(ok ? I.ok : I.no)}<div><b>${ok ? (tf ? "Таптың." : "Дұрыс.") : "Қате."}</b> ${h}${x ? `<small>${x}</small>` : ""}</div></div>`;

    // ---------------------------------------------------------------- таңдауы бар ойындардың ортақ жүрісі: сұрақ, жауап, түсіндірме, келесі
    // G: ask(id, again) → {q, o: [html], a, name}, react(ok, j, a), why(id, j, a), fresh(), state() (экран оқитын құралға), learn(id), known(id), end(result)
    function quiz(g, R, G) {
      const q = $("[data-q]", ug), o = $("[data-o]", ug), r = $("[data-r]", ug), nx = $("[data-nx]", ug);
      let A = null, busy = false;
      function next() {
        if (R.done()) return finish(g, R, G);
        const id = R.cur(), again = R.again();
        A = G.ask(id, again); A.id = id; busy = false;
        q.innerHTML = (again ? `<small class="ug-ag">${ic(I.repeat)}Қайта келді</small>` : A.lab ? `<small>${A.lab}</small>` : "") + A.q;
        o.className = "ug-o " + (A.cls || "");
        o.innerHTML = A.o.map((h, j) => `<button type="button" data-j="${j}"><i aria-hidden="true">${j + 1}</i>${h}</button>`).join("");
        r.textContent = ""; nx.hidden = true;
        if (R.state) progress(R);
        if (G.fresh) G.fresh(A);
        q.focus({ preventScroll: true });
      }
      function pick(j) {
        if (busy || !A || !A.o[j]) return;
        busy = true;
        const ok = j === A.a, id = A.id, bs = $$("button", o);
        R.answer(ok); sound(ok ? "ok" : "no");
        bs.forEach((b, x) => { b.setAttribute("aria-disabled", "true"); if (x === A.a) { b.classList.add("is-ok"); b.append(el('<span class="sr-only">, дұрыс жауап</span>')); } else if (x === j) { b.classList.add("is-no"); b.append(el('<span class="sr-only">, сенің жауабың</span>')); } });
        o.classList.add("is-done");
        if (R.state) progress(R);
        G.react(ok, j, A);
        r.innerHTML = note(ok, G.why(id, j, A, ok), ok ? "" : "Бұл сұрақ осы раундта қайта келеді.", A.tf) + `<p class="sr-only">${G.state ? G.state() : `Білгенің ${R.solved()} / ${R.total}.`}</p>`;
        nx.hidden = false;
        $("span", nx).textContent = R.done() ? "Қорытынды" : "Келесі";
        nx.focus({ preventScroll: true });
        peek(nx);
      }
      o.addEventListener("click", (e) => { const b = e.target.closest("[data-j]"); if (b && b.getAttribute("aria-disabled") !== "true") pick(+b.dataset.j); });
      nx.addEventListener("click", () => { if (g !== "qoi") $(".ug-how", ug).hidden = true; next(); if (key === g) top2(); });
      const st = $("[data-st]", ug);
      if (st) st.addEventListener("click", (e) => { const b = e.target.closest("[data-hit]"); if (b) pick(+b.dataset.hit); });
      next();
    }
    // келесі сұрақ экраннан тыс қалса ғана жылжимыз
    const top2 = () => { const q = $("[data-q]", ug), m = (win.innerHeight < 760 && $(".ug-m, .ug-tm", ug)) || ug; if (moved || q.getBoundingClientRect().top < (isFull() ? 0 : bar() || 100)) { if (isFull()) ug.scrollTop = 0; else m.scrollIntoView({ block: "start", behavior: "instant" }); } moved = false; };
    const mid = (stage, before) => `${meter}<div class="ug-q" data-q tabindex="-1"></div>${before || ""}<div class="ug-st" data-st aria-hidden="true">${stage}</div><div class="ug-o" data-o role="group" aria-label="Жауап нұсқалары"></div><div class="ug-r" data-r role="status"></div><button type="button" class="btn gold ug-nx" data-nx data-go hidden><span>Келесі</span>${ic(I.next)}</button>`;

    // ---------------------------------------------------------------- қорытынды
    const DEEP = () => $$('.mk-sec[id]', doc).filter((s) => /^(s\d+|mission|theory)$/.test(s.id) && $("h2", s)).map((s) => ({ id: s.id, h: $("h2", s).textContent.trim(), t: s.textContent }));
    function finish(g, R, G) {
      const S = result(R.score(), R.total), wing = doc.querySelector('[data-wing="g"]'), had = !!(wing && wing.classList.contains("is-on")), old = bestOf(g);
      const up = S.pass && api.raise(), rec = store(g, S.pct, false, S.pass), extra = G.end ? G.end(S) : {};
      key = "end"; undo = null; clock();
      const good = R.all.filter((id) => R.first[id] === true).map(G.known), bad = R.all.filter((id) => R.first[id] !== true).map(G.learn), S2 = bad.some((b) => !b.card) ? DEEP() : [];
      const short = good.every((x) => x.length <= 44), spent = secs;
      const link = (b) => { const s = b.card ? null : nearest(b.t + " " + b.d, S2) || S2[0]; return s ? `<a href="#${esc(s.id)}">Сабақтан оқы: ${esc(s.h)}</a>` : ""; };
      ug.removeAttribute("data-team");
      ug.innerHTML = `<div class="ug-bar"><button type="button" class="ug-b" data-menu aria-label="Ойындар тізіміне">${ic(I.back)}</button><h4>${GAMES[g].t}: қорытынды</h4>${isFull() ? `<button type="button" class="ug-b" data-full aria-pressed="true" aria-label="Толық экран">${ic(I.full)}</button>` : ""}</div>
        <div class="ug-end"><div class="ug-sum" data-sum tabindex="-1" role="status"><p class="ug-big"><b>${S.ok} / ${S.total}</b><span>${extra.t || "бірінші реттен дұрыс"}</span></p>
          <ul class="ug-facts">${extra.li ? extra.li.map((x) => `<li>${x}</li>`).join("") : ""}<li>${rec === "new" ? `Жаңа үздік нәтиже: <b>${S.pct}%</b>, бұрын ${old}% еді.` : `Үздік нәтижең: <b>${bestOf(g)}%</b>${rec ? "" : `, бұл раундта ${S.pct}%`}.`}</li>
          ${up ? "<li><b>«Ойын» қанаты көтерілді.</b></li>" : !S.pass && !had ? `<li>«Ойын» қанаты бірінші реттен 70% дұрыс болғанда көтеріледі: бұл раундта тағы ${S.need} дұрыс жауап жетпеді.</li>` : ""}${pref.t ? `<li>Уақыт: ${mmss(spent)}. Ол ұпайға әсер етпейді.</li>` : ""}</ul></div>
        ${bad.length ? `<section class="ug-bad"><h5>Қайтала</h5><ul>${bad.map((b) => `<li><b>${esc(b.t)}</b><span>${esc(b.d)}</span>${link(b)}</li>`).join("")}</ul>${bad.some((b) => b.card) ? '<p><a class="btn secondary" href="#wp-k">Карточкадан қайталау</a></p>' : ""}</section>` : ""}
        ${good.length ? `<section class="ug-good"><h5>${bad.length ? "Білесің" : "Бәрін білесің"}</h5>${short ? `<ul class="ug-ch">${good.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : `<details><summary>${good.length} жауабың бірінші реттен дұрыс</summary><ul>${good.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></details>`}</section>` : ""}
        <p class="ug-act"><button type="button" class="btn gold" data-game="${g}" data-go>${ic(I.again)}<span>Қайта ойнау</span></button><button type="button" class="btn secondary" data-menu>Басқа ойын</button></p></div>`;
      sound("end");
      $("[data-sum]", ug).focus({ preventScroll: true });
      top();
    }
    const said = (f) => (f[1] ? "Тұжырым рас. " : "Тұжырым жалған. ");
    const T = D.terms || [], term = (i) => ({ t: T[i][0], d: T[i][2], card: 1 });
    const play = (n, frames, o) => { if (n && n.animate && !still()) n.animate(frames, Object.assign({ duration: 420, easing: "cubic-bezier(.3,.7,.3,1)" }, o)); };
    const center = (n) => { const r = n.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };

    // ================================================================ 4. ойындар
    const RUN = {
      // 1. Асық ату: анықтама → төрт асықтың бірі
      asyq() {
        shell("asyq", "Сипаттаманы оқы да, соған сай ұғымы бар асықты ат.", mid(ART.land(0) + '<div class="ug-row" data-row></div><span class="ug-saka" data-saka>' + ART.saka() + "</span>"));
        const row = $("[data-row]", ug), saka = $("[data-saka]", ug);
        quiz("asyq", round(shuffle(T.map((_, i) => i))), {
          ask(id) { const c = choices(T.length, id, 4), long = c.some((i) => T[i][0].length > 28 || T[i][0].split(/[\s-]/).some((w) => w.length > 14)); return { lab: "Қай ұғым?", q: `<p>${esc(T[id][2])}</p>`, c, o: c.map((i) => `<span>${esc(T[i][0])}</span>`), a: c.indexOf(id), cls: "o-4" + (long ? " is-long" : "") }; },
          fresh(A) { row.innerHTML = A.o.map((_, j) => `<span data-hit="${j}">${ART.asyq()}<i>${j + 1}</i></span>`).join(""); },
          react(ok, j, A) {
            const x = row.children[j], [ax, ay] = center(x.firstElementChild), [sx, sy] = center(saka);
            play(saka, [{ transform: "none" }, { transform: `translate(${ax - sx}px, ${ay - sy}px) rotate(320deg)`, offset: .55 }, { transform: `translate(${(ax - sx) * .7}px, ${(ay - sy) * .4}px) rotate(400deg)`, offset: .75 }, { transform: "none" }], { duration: 900 });
            if (ok) { x.classList.add("is-out"); play(x.firstElementChild, [{ transform: "none", opacity: 1 }, { transform: "none", opacity: 1, offset: .5 }, { transform: "translate(46px, -96px) rotate(260deg)", opacity: 0 }], { duration: 900 }); }
            else { row.children[A.a].classList.add("is-it"); play(x.firstElementChild, [{ transform: "none" }, { transform: "none", offset: .5 }, { transform: "rotate(-9deg)", offset: .62 }, { transform: "rotate(7deg)", offset: .78 }, { transform: "none" }], { duration: 900 }); }
          },
          why: (id, j, A, ok) => (ok ? (T[id][3] ? `Мысалы: ${esc(dot2(T[id][3]))}` : `Ағылшыншасы: <span lang="en">${esc(T[id][1])}</span>.`) : `Дұрысы - «${esc(T[id][0])}». Ал «${esc(T[A.c[j]][0])}» дегеніміз: ${esc(dot2(T[A.c[j]][2]))}`),
          learn: term, known: (i) => T[i][0],
        });
      },
      // 2. Бәйге: тұжырым дұрыс па? Қарсылас - өзіңнің үздік жүрісің (елес ат)
      baige() {
        const F = D.facts, gv = bestOf("baige_run"), gh = gv === undefined ? null : unpackRun(gv), R = round(shuffle(F.map((_, i) => i)), 3), ghost = gh && steps(gh, 99) === F.length ? gh : null;
        shell("baige", "Дұрыс жауап атыңды бір қадам алға шығарады. " + (ghost ? "Қасыңда шауып бара жатқан - өзіңнің үздік жүрісің." : "Келесі жарыста осы жүрісіңмен жарысасың."),
          mid(ART.land(690) + `<div class="ug-trk">${[...Array(R.total + 1)].map((_, i) => `<i style="left:${i / R.total * 100}%"></i>`).join("")}</div><span class="ug-flag">${ART.flag()}</span>${ghost ? `<span class="ug-h is-g" data-gh>${ART.horse("#9aa3ad", "#5c6671", "#7d8894")}<em>үздік жүрісің</em></span>` : ""}<span class="ug-h" data-me>${ART.horse("#b8743a", "#4a2b18", RED)}${ghost ? "<em>сен</em>" : ""}</span>`));
        const me = $("[data-me]", ug), gn = $("[data-gh]", ug), go = (n, k) => { n.style.setProperty("--p", k / R.total); };
        quiz("baige", R, {
          ask: (id) => ({ lab: "Рас па, жалған ба?", q: `<p>${esc(F[id][0])}</p>`, o: ["<span>Рас</span>", "<span>Жалған</span>"], a: F[id][1] ? 0 : 1, cls: "o-2", tf: 1 }),
          react(ok) {
            const t = R.turns.length, hop = [{ transform: "none" }, { transform: "translateY(-9%) rotate(-3deg)" }, { transform: "none" }, { transform: "translateY(-7%) rotate(-2deg)" }, { transform: "none" }];
            if (ok) { go(me, R.solved()); play(me.firstElementChild, hop, { duration: 700, easing: "ease-in-out" }); }
            if (gn) { if (ghost[t - 1]) play(gn.firstElementChild, hop, { duration: 700, easing: "ease-in-out" }); go(gn, steps(ghost, t)); }
          },
          why: (id) => said(F[id]) + esc(F[id][2]),
          learn: (id) => ({ t: F[id][0], d: said(F[id]) + F[id][2] }), known: (id) => F[id][0],
          end(S) {
            const v = packRun(R.turns), n = R.turns.length, was = ghost ? ghost.length : 0;
            if (v !== null) store("baige_run", v, true, S.pass);
            return { li: [`Мәреге <b>${n}</b> жүріспен жеттің${was ? (n < was ? `: үздік жүрісіңнен ${was - n} жүріс ерте` : n > was ? `: үздік жүрісіңнен ${n - was} жүріс кеш` : ": үздік жүрісіңмен тең") : v === null ? "" : ". Келесіде осы жүрісіңмен жарысасың"}.`] };
          },
        });
      },
      // 5. Қой қоралау: әр қой бір зат, әр топтың өз қорасы бар
      qoi() {
        const X = D.sort, IT = X.items, R = round(shuffle(IT.map((_, i) => i)), 3), home = X.bins.map(() => 0);
        shell("qoi", esc(X.q), mid(`<div class="ug-clip">${ART.land(110)}</div><span class="ug-sheep" data-sh>${ART.sheep()}</span><span class="ug-flock" data-fl></span>`));
        const sh = $("[data-sh]", ug), fl = $("[data-fl]", ug);
        const inner = (b) => `<span class="ug-nm">${esc(X.bins[b])}</span><span class="ug-pen" aria-hidden="true">${ART.sheep().repeat(home[b])}</span><span class="sr-only"> қорасы, ${home[b]} қой</span>`;
        quiz("qoi", R, {
          ask: (id) => ({ lab: "Қай қораға?", q: `<p>${esc(IT[id][0])}</p>`, o: X.bins.map((_, b) => inner(b)), a: IT[id][1], cls: "o-pen n" + X.bins.length }),
          fresh() { sh.classList.remove("is-in"); fl.innerHTML = ART.sheep().repeat(Math.min(6, R.queue.length - 1)); play(sh, [{ transform: "translateX(60px)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 320 }); },
          react(ok, j) {
            const pen = $$(".ug-pen", ug)[j], [px, py] = center(pen), [sx, sy] = center(sh);
            if (ok) { home[j]++; pen.append(el(ART.sheep())); play(pen.lastElementChild, [{ transform: "translateY(-14px)", opacity: 0 }, { transform: "translateY(-14px)", opacity: 0, offset: .6 }, { transform: "none", opacity: 1 }], { duration: 760 }); sh.classList.add("is-in"); play(sh, [{ transform: "none", opacity: 1 }, { transform: `translate(${px - sx}px, ${py - sy}px) scale(.45)`, opacity: 1, offset: .92 }, { transform: `translate(${px - sx}px, ${py - sy}px) scale(.45)`, opacity: 0 }], { duration: 520 }); }
            else play(sh, [{ transform: "none" }, { transform: `translate(${(px - sx) * .5}px, ${(py - sy) * .5}px)`, offset: .45 }, { transform: "none" }], { duration: 640 });
          },
          why: (id, j, A, ok) => (ok ? esc(IT[id][2]) : `Бұл - «${esc(X.bins[IT[id][1]])}». ${esc(IT[id][2])}`),
          learn: (id) => ({ t: IT[id][0], d: `${X.bins[IT[id][1]]}. ${IT[id][2]}` }), known: (id) => IT[id][0],
        });
      },
      // 6. Арқан тарту: екі топ кезек-кезек. Арқанды тек бірінші реттен берілген дұрыс жауап жылжытады
      arqan() {
        const P = duelPool(D), M = duel(P[0], P[1], 3), Q = D.quiz || [], F = D.facts || [], num = (o) => o.every((x) => /^[\d\s\u00a0.,:%₸+−-]+$/.test(x));
        shell("arqan", "Топтар кезекпен жауап береді. Бірінші реттен дұрыс айтқан топ арқанды өзіне тартады.",
          `<div class="ug-tm">${TEAM.map((n, i) => `<p data-team="${i}"><span>${n}</span><b data-sc>0</b></p>`).join("")}</div>` + mid(ART.land(0) + `<i class="ug-mark"></i><div class="ug-rope" data-rope>${ART.team(RED)}<i class="ug-rib"></i>${ART.team(BLUE, 1)}</div>`).replace(meter, ""));
        const rope = $("[data-rope]", ug), tm = $$(".ug-tm p", ug);
        const kind = (id) => [id[0], +id.slice(1)];
        const score = () => { tm.forEach((p, i) => { $("[data-sc]", p).textContent = M.teams[i].score(); }); rope.style.setProperty("--d", M.pull()); };
        const ans = (id) => { const [k, i] = kind(id); return k === "q" ? Q[i][1][Q[i][2]] : k === "t" ? T[i][0] : F[i][1] ? "Рас" : "Жалған"; };
        const ask = (id) => { const [k, i] = kind(id); return k === "q" ? Q[i][0] : k === "t" ? T[i][2] : F[i][0]; };
        quiz("arqan", M, {
          ask(id, again) {
            const [k, i] = kind(id), c = k === "q" ? (num(Q[i][1]) ? Q[i][1].map((_, j) => j) : shuffle(Q[i][1].map((_, j) => j))) : k === "t" ? choices(T.length, i, 4) : [0, 1];
            const opt = c.map((j) => (k === "q" ? Q[i][1][j] : k === "t" ? T[j][0] : ["Рас", "Жалған"][j])), a = c.indexOf(k === "q" ? Q[i][2] : k === "t" ? i : F[i][1] ? 0 : 1);
            ug.dataset.team = M.team; tm.forEach((p, x) => p.classList.toggle("on", x === M.team));
            return { lab: "", q: `<small class="ug-turn">Кезек: «${TEAM[M.team]}» тобы${k === "t" ? ". Қай ұғым?" : k === "f" ? ". Рас па, жалған ба?" : ""}</small><p>${esc(ask(id))}</p>`, c, o: opt.map((x) => `<span>${esc(x)}</span>`), a, cls: k === "f" ? "o-2" : "o-22" + (opt.some((x) => x.length > 46) ? " is-long" : opt.length === 3 ? (opt.some((x) => x.length > 32) ? " is-long" : " is-3") : ""), again, tf: k === "f" };
          },
          react(ok, j, A) { const s = M.last ? 1 : -1; score(); if (ok && !A.again) $$(".ug-team", rope).forEach((t) => play(t.firstElementChild, [{ transform: "none" }, { transform: `translateX(${s * (t.classList.contains("is-r") ? -5 : 5)}px)`, offset: .4 }, { transform: "none" }], { duration: 640 })); },
          why(id, j, A, ok) {
            const [k, i] = kind(id), late = ok && A.again ? " Қайта келген сұрақ арқанды жылжытпайды." : "";
            if (k === "q") { const w = Q[i][3] || []; return ok ? esc(w[Q[i][2]] || "") + late : `${esc(w[A.c[j]] || "")} Дұрысы - «${esc(dot2(ans(id)).replace(/\.$/, ""))}».`; }
            if (k === "f") return said(F[i]) + esc(F[i][2]) + late;
            return ok ? (T[i][3] ? `Мысалы: ${esc(dot2(T[i][3]))}` : "") + late : `Дұрысы - «${esc(T[i][0])}». Ал «${esc(T[A.c[j]][0])}» дегеніміз: ${esc(dot2(T[A.c[j]][2]))}`;
          },
          state: () => `Есеп: ${TEAM.map((t, i) => `«${t}» ${M.teams[i].score()}`).join(", ")}.`,
          learn(id) { const [k, i] = kind(id); return k === "t" ? term(i) : k === "f" ? { t: F[i][0], d: said(F[i]) + F[i][2] } : { t: Q[i][0], d: `Дұрысы: ${dot2(ans(id))} ${(Q[i][3] || [])[Q[i][2]] || ""}` }; },
          known: (id) => (id[0] === "t" ? T[+id.slice(1)][0] : ask(id)),
          end() { const a = M.teams[0].score(), b = M.teams[1].score(); return { t: "екі топ бірге, бірінші реттен", li: [a === b ? `Тең түсті: ${a} - ${b}.` : `Арқанды <b>«${TEAM[a > b ? 0 : 1]}»</b> тобы тартып алды: ${Math.max(a, b)} - ${Math.min(a, b)}.`] }; },
        });
      },
      // 3. Керуен: қадамдарды түйеге ретімен арту
      keruen() {
        const S = D.order.s, n = S.length, slot = Array(n).fill(null), lock = new Set();
        let pile = shuffle(S.map((_, i) => i)), aim = -1, first = null, over = false;
        for (let k = 0; k < 5 && checkOrder(pile).keep.length > Math.ceil(n / 2); k++) pile = shuffle(pile);
        const wide = Math.max(...S.join(" ").split(/[\s-]+/).map((w) => w.replace(/[.,:;]/g, "").length)), cls = wide > (n > 5 ? 12 : 15) || n > 6 ? " is-xl" : n > 5 || wide > 11 || S.some((x) => x.length > 50) ? " is-long" : "";
        shell("keruen", "Жүкті басып, түйеге арт: бірінші қадам керуеннің басында. Қайта түсіру үшін артылған жүкті бас.",
          `<div class="ug-q" data-q tabindex="-1"><p>${esc(D.order.q)}</p></div><ol class="ug-car${cls}" data-car style="--n:${n}"></ol><div class="ug-r" data-r role="status"></div><div class="ug-pile" data-pile role="group" aria-label="Жердегі жүктер"></div><button type="button" class="btn gold ug-nx" data-nx data-go hidden><span>Тексеру</span>${ic(I.next)}</button><p class="sr-only" role="status" data-say></p>`);
        const car = $("[data-car]", ug), pl = $("[data-pile]", ug), nx = $("[data-nx]", ug), r = $("[data-r]", ug), say = $("[data-say]", ug);
        const free = () => (aim >= 0 && slot[aim] === null ? aim : slot.indexOf(null));
        function draw(at) {
          const f = over ? -1 : free();
          car.innerHTML = slot.map((id, i) => `<li class="${id === null ? "" : "is-on"}${lock.has(id) ? " is-ok" : ""}${i === f ? " is-aim" : ""}"><i aria-hidden="true">${i + 1}</i>${ART.camel(id !== null)}${id !== null ? (lock.has(id) ? `<span class="ug-lo">${esc(S[id])}<span class="sr-only">, орнында</span></span>` : `<button type="button" class="ug-lo" data-off="${i}">${esc(S[id])}<span class="sr-only">, ${i + 1}-түйеден түсіру</span></button>`) : `<button type="button" class="ug-lo is-no" data-aim="${i}" aria-label="${i + 1}-түйе${i === f ? ", осында артылады" : " бос"}"${i === f ? ' aria-current="true"' : ""}>${i === f ? "осында артылады" : "бос"}</button>`}</li>`).join("");
          pl.innerHTML = pile.map((id, i) => `<button type="button" data-on="${id}"><i aria-hidden="true">${i + 1}</i><span>${esc(S[id])}</span></button>`).join("");
          pl.hidden = !pile.length;
          nx.hidden = pile.length > 0;
          if (at !== undefined) { const b = $$("[data-on]", pl), x = b[Math.min(at, b.length - 1)] || nx; x.focus({ preventScroll: true }); if (x === nx) near(nx); }
        }
        const load = (id) => { const at = pile.indexOf(id), i = free(); if (at < 0 || i < 0) return; slot[i] = id; pile.splice(at, 1); aim = -1; r.textContent = ""; sound("hit"); draw(at); play(car.children[i].querySelector(".ug-lo"), [{ transform: "translateY(18px)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 260 }); say.textContent = `«${S[id]}» ${i + 1}-түйеге артылды. Жерде ${pile.length} жүк қалды.`; };
        const drop = (i) => { const id = slot[i]; if (id === null || lock.has(id) || over) return; slot[i] = null; pile.push(id); aim = i; draw(pile.length - 1); say.textContent = `«${S[id]}» жерге түсті.`; };
        function check() {
          if (over) return finish("keruen", { all: S.map((_, i) => i), total: n, first, score: () => S.filter((_, i) => first[i]).length }, { known: (i) => S[i], learn: (i) => ({ t: S[i], d: up1(place(S, i)) + "." }) });
          const c = checkOrder(slot);
          if (!first) { first = {}; S.forEach((_, i) => { first[i] = c.keep.includes(i); }); }
          sound(c.ok ? "ok" : "no");
          slot.fill(null); c.keep.forEach((i) => { slot[i] = i; lock.add(i); });
          pile = shuffle(c.moved); over = c.ok; aim = -1;
          r.innerHTML = c.ok ? note(true, "Керуен толық жиналды, жолға шықты.") : `<div class="ug-note is-no">${ic(I.no)}<div><b>Орнында тұрғаны: ${c.keep.length} / ${n}.</b> ${c.moved.length === 1 ? "Бір жүк орнынан ауысқан, қайта арт:" : "Мына жүктер орнынан ауысқан, қайта арт:"}<ul>${c.moved.map((i) => `<li><b>${esc(S[i])}</b>: ${esc(place(S, i))}.</li>`).join("")}</ul></div></div>`;
          draw(c.ok ? undefined : 0);
          if (c.ok) { $("span", nx).textContent = "Қорытынды"; car.classList.add("is-go"); nx.focus({ preventScroll: true }); near(nx); } else near(r);
        }
        ug.firstElementChild.nextElementSibling.addEventListener("click", (e) => {
          const b = e.target.closest("button"); if (!b) return;
          if (b.dataset.on) load(+b.dataset.on); else if (b.dataset.off) drop(+b.dataset.off); else if (b.dataset.aim) { aim = +b.dataset.aim; draw(); $(`[data-aim="${aim}"]`, car).focus({ preventScroll: true }); } else if (b === nx) check();
        });
        undo = () => { for (let i = n - 1; i >= 0; i--) if (slot[i] !== null && !lock.has(slot[i])) { drop(i); return; } };
        draw(); $("[data-q]", ug).focus({ preventScroll: true });
      },
      // 4. Бес тас: ашық жұптау. Қолыңдағы тасқа сай анықтаманы (не ағылшыншасын) тап
      bestas(mode) {
        const en = mode === "en", P = pairs(T.length, Math.min(5, T.length)), R = round(P.stones, 9), miss = {}, col = en ? 1 : 2, set = {};
        shell("bestas", `Қолыңдағы тасқа сай ${en ? "ағылшын сөзін" : "анықтаманы"} тап. Басқа тасты алуға да болады.${P.extra >= 0 ? ` Бір ${en ? "сөз" : "анықтама"} артық.` : ""}`,
          `<div class="ug-md" role="group" aria-label="Немен жұптаймыз">${[["", "Анықтамасымен"], ["en", "Ағылшыншасымен"]].map(([m, t]) => `<button type="button" data-md="${m}" aria-pressed="${(m === "en") === en}">${t}</button>`).join("")}</div>${meter}<div class="ug-mat" data-mat role="group" aria-label="Тастар"></div><div class="ug-hand" data-q tabindex="-1"></div><ul class="ug-defs" data-defs></ul><p class="sr-only" role="status" data-say></p><button type="button" class="btn gold ug-nx" data-nx data-go hidden><span>Қорытынды</span>${ic(I.next)}</button>`);
        const mat = $("[data-mat]", ug), hand = $("[data-q]", ug), defs = $("[data-defs]", ug), say = $("[data-say]", ug), nx = $("[data-nx]", ug);
        let tip = null;
        const text = (i) => (en ? `<span lang="en">${esc(T[i][1])}</span>` : `<span>${esc(T[i][2])}</span>`);
        function draw() {
          const c = R.cur();
          progress(R);
          mat.innerHTML = P.stones.map((i) => (R.queue.includes(i) && i !== c ? `<button type="button" class="ug-stone" data-stone="${i}" aria-label="${esc(T[i][0])}, қолыңа ал">${esc(T[i][0])}</button>` : "")).join("") || `<p>${c === undefined ? "Барлық тас орнында." : "Соңғы тас қолыңда."}</p>`;
          hand.innerHTML = c === undefined ? "" : `<small>Қолыңда</small><b>${esc(T[c][0])}</b>`;
          hand.hidden = c === undefined;
          defs.innerHTML = P.defs.map((i, k) => { const on = set[i], last = R.done() && !on; return `<li class="${on ? "is-on" : last ? "is-x" : ""}"><button type="button" data-def="${i}"${on || last ? " disabled" : ""}><i aria-hidden="true">${on ? "" : k + 1}</i>${text(i)}${on || last ? `<em>${last ? "Артығы: " : ""}${esc(T[i][0])}</em>` : ""}</button>${tip && tip.at === i ? tip.h : ""}</li>`; }).join("");
        }
        function pick(i) {
          const c = R.cur();
          if (c === undefined || set[i]) return;
          const ok = i === c;
          R.answer(ok); sound(ok ? "ok" : "no"); tip = null;
          if (ok) { set[i] = 1; say.textContent = `Дұрыс: «${T[c][0]}». Білгенің ${R.solved()} / ${R.total}.`; }
          else {
            miss[c] = (miss[c] || 0) + 1;
            const h = miss[c] > 1 || (en ? false : !T[c][3]) ? (en ? `Дұрысы: <span lang="en">${esc(T[c][1])}</span>.` : `Анықтамасы: ${esc(dot2(T[c][2]))}`) : en ? `Мағынасы: ${esc(dot2(T[c][2]))}` : `Мысалы: ${esc(dot2(T[c][3]))}`;
            tip = { at: i, h: note(false, `Бұл «${esc(T[c][0])}» емес. ${h}`, R.cur() === c ? "Тас қолыңда қалды, тағы ойлан." : "Тас кейін қолыңа қайта келеді.") };
          }
          draw();
          if (R.done()) { nx.hidden = false; nx.focus({ preventScroll: true }); near(nx); return; }
          hand.focus({ preventScroll: true });
          if (!ok) { say.textContent = $(".ug-note", defs).textContent.trim() + ` Енді қолыңда «${T[R.cur()][0]}».`; near($(".ug-note", defs)); }
          else { say.textContent += ` Енді қолыңда «${T[R.cur()][0]}».`; const b = $(`[data-def="${i}"] em`, defs); play(b, [{ transform: "scale(.4)", opacity: 0 }, { transform: "scale(1.12)", opacity: 1, offset: .7 }, { transform: "none" }], { duration: 320 }); }
        }
        ug.firstElementChild.nextElementSibling.addEventListener("click", (e) => {
          const b = e.target.closest("button"); if (!b) return;
          if (b.dataset.md !== undefined) { RUN.bestas(b.dataset.md); $(`[data-md="${b.dataset.md}"]`, ug).focus({ preventScroll: true }); }
          else if (b.dataset.stone) { R.take(+b.dataset.stone); tip = null; draw(); hand.focus({ preventScroll: true }); say.textContent = `Қолыңда «${T[R.cur()][0]}».`; }
          else if (b.dataset.def) pick(+b.dataset.def);
          else if (b === nx) finish("bestas", R, { learn: (i) => (en ? { t: T[i][0], d: `${T[i][1]}. ${T[i][2]}`, card: 1 } : term(i)), known: (i) => T[i][0] });
        });
        draw(); hand.focus({ preventScroll: true });
      },
    };
    const up1 = (t) => t.charAt(0).toUpperCase() + t.slice(1);
    let undo = null;
    const start = (g) => { undo = null; lastPick = g; ug.removeAttribute("data-team"); sound("hit"); RUN[g](); };

    // ================================================================ 5. басқару: тек ойынның өз ішінде
    // қос басу жаңа шыққан сұраққа жауап болып кетпесін: сол жерді 0,4 секундтан тез қайта басу есепке алынбайды (жүк арту мен баптаудан басқасы)
    let tap = [-1e4, 0, 0];   // соңғы есепке алынған басу: өткізілген басу уақытты созбайды, әйтпесе тоқтамай басқан оқушының жауабы ешқашан өтпейді
    ug.addEventListener("click", (e) => {
      if (!e.detail) return;   // перне мен скрипт
      const [t, x, y] = tap;
      if (e.timeStamp - t < 400 && Math.hypot(e.clientX - x, e.clientY - y) < 14 && !e.target.closest("[data-on], [data-off], [data-tg], [data-full], summary")) { e.preventDefault(); e.stopPropagation(); }
      else tap = [e.timeStamp, e.clientX, e.clientY];
    }, true);
    ug.addEventListener("click", (e) => {
      const a = e.target.closest("a[href]"); if (a) { if (isFull()) full(false); return; }
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.game) start(b.dataset.game);
      else if (b.hasAttribute("data-menu")) menu(lastPick || LIST[0]);
      else if (b.hasAttribute("data-full")) full(!isFull());
      else if (b.dataset.tg) {
        const k = b.dataset.tg; pref[k] = pref[k] ? 0 : 1; keep();
        $$(`[data-tg="${k}"]`, ug).forEach((x) => { x.setAttribute("aria-pressed", String(!!pref[k])); if (k === "s") x.querySelector("svg").outerHTML = ic(pref.s ? I.snd : I.mute); });
        if (k === "s") { if (pref.s) sound("ok"); else hush(); } else clock();
      }
    });
    ug.addEventListener("keydown", (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === "Tab" && isFull()) {
        const f = $$("button, a[href], summary", ug).filter((b) => !b.disabled && b.offsetParent !== null), z = e.shiftKey ? f[0] : f[f.length - 1];
        if (f.length && (doc.activeElement === z || (e.shiftKey && !f.includes(doc.activeElement)))) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); }
        return;
      }
      const k = e.key, eat = () => { e.preventDefault(); e.stopPropagation(); }, on = (b) => b.getAttribute("aria-disabled") !== "true" && !b.disabled && b.offsetParent !== null;
      if (k === "Escape") { if (isFull()) { eat(); full(false); } return; }
      if ((k === "Enter" || k === " ") && e.repeat) return eat();   // басып тұрған перне түсіндірмені өткізіп жібермесін
      if (/^[1-9]$/.test(k)) {
        const set = $$("[data-j]", ug).length ? $$("[data-j]", ug) : $$("[data-on]", ug).length ? $$("[data-on]", ug) : $$("[data-def]", ug).length ? $$("[data-def]", ug) : $$(".ug-card", ug), b = set[k - 1];
        eat(); if (b && on(b) && !e.repeat) b.click(); return;
      }
      if (/^Arrow/.test(k)) {
        const all = $$(".ug-card, [data-j], [data-stone], [data-off], [data-aim], [data-on], [data-def], .ug-nx, .ug-act button", ug).filter(on);
        if (!all.length) return;
        const i = all.indexOf(doc.activeElement), d = k === "ArrowRight" || k === "ArrowDown" ? 1 : -1;
        eat(); all[i < 0 ? (d > 0 ? 0 : all.length - 1) : (i + d + all.length) % all.length].focus(); return;
      }
      if (k === "Backspace" && undo) { eat(); undo(); return; }
      if (k === "Enter" || k === " ") {
        e.stopPropagation();
        if (e.target.closest("button, a, summary")) return;
        e.preventDefault(); const go = $$("[data-go]", ug).find(on); if (go) go.click();
      }
    });
    const css = api.ROOT + "assets/css/ao-wings-games.css", go = () => {
      if (!box.contains(ug)) return;
      menu();
      const b = want && $(`[data-game="${want}"]`, ug);   // форматтар кітапханасында таңдалған ойын бірден басталады, бір-ақ рет
      want = ""; if (b) b.click();
    };
    const lk = $$('link[rel="stylesheet"]', doc).find((x) => x.getAttribute("href") === css);
    if (lk) return go();
    ug.innerHTML = '<p class="mk-nojs" role="status">Ойындар дайындалып жатыр...</p>';
    const l = doc.createElement("link");
    l.rel = "stylesheet"; l.href = css; l.onload = l.onerror = go;
    doc.head.append(l);
  }
  return { mount, logic: LOGIC };
});
