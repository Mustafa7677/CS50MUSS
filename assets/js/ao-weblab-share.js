/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
// «Бөліс»: оқушының жобасы сервері жоқ сілтемеге айналады. Бүкіл код сілтеменің # белгісінен кейінгі бөлігінде тұрады, ол серверге жіберілмейді.
//   Жоба:      { t: атауы, k: "web|js|ts|react|sql", v: "" | "console" | "page", d: дерекқор, f: [[файл, мәтін], …] }
//   Сілтеме:   #p=1.<base64url(deflate-raw(JSON))>    кез келген тілде бірнеше жолмен ашылады
//   QR-код:    #P=2.<41 таңбалы жазу>                 сол код, бірақ дайын сөздікпен қысылған және QR-дың «әріп пен сан» режиміне салынған
// 1-бөлік - таза функциялар (node-та да жұмыс істейді, tests/academy/weblab_share.test.js). 2-бөлік - браузер: құмсалғыш, қарау терезесі, «Бөліс» терезесі.
(function (root, make) {
  const api = make(root);
  if (typeof module === "object" && module.exports) module.exports = api; else root.AO17WebLabShare = api;
})(typeof window !== "undefined" ? window : globalThis, function (root) {
  "use strict";
  const MAX = { src: 200 * 1024, link: 400000, files: 60, title: 120, json: 1300000 };   // байт, таңба, дана, таңба, ашылған JSON-ның байты

  // ================================================================ 1. ТАЗА БӨЛІК
  const E = {
    empty: "Сілтемеде жоба жоқ.",
    version: "Бұл сілтеме жаңарақ нұсқада жасалған. Бетті жаңартып, қайта көр.",
    cut: "Сілтеме толық емес: соңы жолда үзіліп қалған. Оны жіберген адамнан қайта сұра.",
    data: "Сілтеме бұзылған: ішіндегі таңбалар жолда өзгеріп кеткен. Оны жіберген адамнан қайта сұра.",
    shape: "Сілтеменің ішіндегі дерек жобаға ұқсамайды, сондықтан ашылмады.",
    big: "Бұл жоба тым үлкен: сілтемеге 200 КБ-қа дейінгі код сыяды.",
    names: "Файл атауы латын әрпінен, саннан, сызықша мен нүктеден тұруы керек.",
    files: "Жобада файл жоқ не 60 файлдан көп.",
  };
  const bad = (code, more) => Object.assign(new Error(E[code] + (more ? " " + more : "")), { code });

  // ---------------------------------------------------------------- байт пен мәтін
  const enc = new TextEncoder(), dec = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
  const bytes = (s) => enc.encode(s);
  const words = (b) => { try { return dec.decode(b); } catch (e) { throw bad("data"); } };
  const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_", B41 = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ$*-/:";
  const back = (abc) => { const t = new Int16Array(128).fill(-1); [...abc].forEach((c, i) => { t[c.charCodeAt(0)] = i; }); return (s, i) => { const c = s.charCodeAt(i), v = c < 128 ? t[c] : -1; if (v < 0) throw bad("data"); return v; }; };
  const b64at = back(B64), b41at = back(B41);
  function b64(b) {
    let s = "";
    for (let i = 0; i < b.length; i += 3) {
      const x = (b[i] << 16) | ((b[i + 1] || 0) << 8) | (b[i + 2] || 0);
      s += B64[x >> 18] + B64[(x >> 12) & 63] + (i + 1 < b.length ? B64[(x >> 6) & 63] : "") + (i + 2 < b.length ? B64[x & 63] : "");
    }
    return s;
  }
  function unb64(s) {
    if (s.length % 4 === 1) throw bad("cut");
    const out = new Uint8Array((s.length * 3) >> 2);
    let x = 0, n = 0, k = 0;
    for (let i = 0; i < s.length; i++) { x = ((x << 6) | b64at(s, i)) & 0xffffff; n += 6; if (n >= 8) { n -= 8; out[k++] = (x >> n) & 255; } }
    return out;
  }
  /** Екі байт - үш таңба (41³ = 68 921 ≥ 65 536), соңында E: бітті деген белгі. Таңбалардың бәрі QR-дың «әріп пен сан» режимінде де, # бөлігінде де бар;
      бос орынға айналып кететін + пен сілтеменің соңынан қиылып қалатын нүкте әдейі алынбаған. */
  function b41(b) {
    let s = "";
    for (let i = 0; i < b.length; i += 2) { const two = i + 1 < b.length, x = two ? b[i] * 256 + b[i + 1] : b[i]; s += (two ? B41[(x / 1681) | 0] : "") + B41[((x / 41) | 0) % 41] + B41[x % 41]; }
    return s + "E";
  }
  function unb41(t) {
    const s = t.slice(0, -1);
    if (t[t.length - 1] !== "E" || s.length % 3 === 1) throw bad("cut");
    const out = new Uint8Array(Math.floor(s.length / 3) * 2 + (s.length % 3 ? 1 : 0));
    let k = 0;
    for (let i = 0; i < s.length; i += 3) {
      const two = i + 2 < s.length, x = two ? b41at(s, i) * 1681 + b41at(s, i + 1) * 41 + b41at(s, i + 2) : b41at(s, i) * 41 + b41at(s, i + 1);
      if (x > (two ? 65535 : 255)) throw bad("data");
      if (two) out[k++] = x >> 8;
      out[k++] = x & 255;
    }
    return out;
  }
  let crcT = null;
  function crc32(b, seed = 0) {
    if (!crcT) crcT = Uint32Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
    let c = ~seed;
    for (let i = 0; i < b.length; i++) c = crcT[(c ^ b[i]) & 255] ^ (c >>> 8);
    return ~c >>> 0;
  }

  // ---------------------------------------------------------------- DEFLATE (RFC 1951): ескі браузерге және сөздікпен қысуға өз нұсқамыз
  const LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258];
  const LX = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
  const DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577];
  const DX = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
  const CO = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
  const FIXL = Uint8Array.from({ length: 288 }, (_, i) => (i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8)), FIXD = new Uint8Array(30).fill(5);
  const LSYM = new Uint8Array(259), DSYM = new Uint8Array(512);   // ұзындық пен қашықтықтың нөмірі
  for (let i = 0; i < 29; i++) for (let l = LB[i]; l <= (i === 28 ? 258 : i === 27 ? 257 : LB[i] + (1 << LX[i]) - 1); l++) LSYM[l] = i;
  for (let i = 0; i < 30; i++) for (let d = DB[i]; d < DB[i] + (1 << DX[i]); d += d > 256 ? 128 : 1) DSYM[d <= 256 ? d - 1 : 256 + ((d - 1) >> 7)] = i;
  const dsym = (d) => DSYM[d <= 256 ? d - 1 : 256 + ((d - 1) >> 7)];

  /** Ашу. max - шыққан байттың шегі: кішкентай сілтеме алып мәтінге айналып, жадты толтырмауы керек. */
  function inflate(src, max = MAX.json, dict) {
    const base = dict ? dict.length : 0;
    let out = new Uint8Array(Math.max(1024, base + Math.min(max, src.length * 4))), at = base, pos = 0, buf = 0, left = 0;
    if (dict) out.set(dict);
    const room = (n) => { if (at + n - base > max) throw bad("big"); if (at + n > out.length) { const b = new Uint8Array(Math.max(out.length * 2, at + n)); b.set(out); out = b; } };
    const bits = (n) => { while (left < n) { if (pos >= src.length) throw bad("cut"); buf |= src[pos++] << left; left += 8; } const v = buf & ((1 << n) - 1); buf >>>= n; left -= n; return v; };
    const tree = (len) => {
      const count = new Uint16Array(16), off = new Uint16Array(16), sym = new Uint16Array(len.length);
      let free = 1, used = 0;
      for (const l of len) count[l]++;
      for (let i = 1; i < 16; i++) { free = free * 2 - count[i]; used += count[i]; if (free < 0) throw bad("data"); if (i < 15) off[i + 1] = off[i] + count[i]; }
      for (let s = 0; s < len.length; s++) if (len[s]) sym[off[len[s]]++] = s;
      return { count, sym, free, used };
    };
    const next = (t) => { let c = 0, first = 0, i = 0; for (let l = 1; l < 16; l++) { c |= bits(1); const n = t.count[l]; if (c - n < first) return t.sym[i + c - first]; i += n; first = (first + n) << 1; c <<= 1; } throw bad("data"); };
    let last = 0, fix = null;
    while (!last) {
      last = bits(1);
      const type = bits(2);
      if (type === 3) throw bad("data");
      if (type === 0) {
        buf = left = 0;
        if (pos + 4 > src.length) throw bad("cut");
        const n = src[pos] | (src[pos + 1] << 8);
        if (n !== (~(src[pos + 2] | (src[pos + 3] << 8)) & 0xffff)) throw bad("data");
        pos += 4;
        if (pos + n > src.length) throw bad("cut");
        room(n);
        out.set(src.subarray(pos, pos + n), at);
        at += n;
        pos += n;
        continue;
      }
      let L, D;
      if (type === 1) [L, D] = fix = fix || [tree(FIXL), tree(FIXD)]; else {
        const nl = bits(5) + 257, nd = bits(5) + 1, nc = bits(4) + 4, cl = new Uint8Array(19), len = new Uint8Array(nl + nd);
        if (nl > 286 || nd > 30) throw bad("data");
        for (let i = 0; i < nc; i++) cl[CO[i]] = bits(3);
        const C = tree(cl);
        for (let i = 0; i < nl + nd;) {
          const s = next(C);
          if (s < 16) { len[i++] = s; continue; }
          if (s === 16 && !i) throw bad("data");
          const v = s === 16 ? len[i - 1] : 0;
          let n = s === 16 ? 3 + bits(2) : s === 17 ? 3 + bits(3) : 11 + bits(7);
          if (i + n > nl + nd) throw bad("data");
          while (n--) len[i++] = v;
        }
        if (!len[256]) throw bad("data");
        L = tree(len.subarray(0, nl));
        D = tree(len.subarray(nl));
        if ((L.free && L.used > 1) || (D.free && D.used > 1)) throw bad("data");
      }
      for (;;) {
        const s = next(L);
        if (s < 256) { room(1); out[at++] = s; continue; }
        if (s === 256) break;
        if (s > 285) throw bad("data");
        const n = LB[s - 257] + bits(LX[s - 257]), k = next(D);
        if (k > 29) throw bad("data");
        const d = DB[k] + bits(DX[k]);
        if (d > at) throw bad("data");
        room(n);
        for (let i = 0; i < n; i++, at++) out[at] = out[at - d];
      }
    }
    if (pos < src.length) throw bad("data");
    return out.slice(base, at);
  }

  /** Жиілікке қарай Хаффман кодының ұзындықтары, ең көбі max бит (package-merge). */
  function lengths(freq, max) {
    const out = new Uint8Array(freq.length), leaf = [];
    freq.forEach((f, i) => { if (f) leaf.push({ f, s: [i] }); });
    if (leaf.length < 2) { if (leaf.length) out[leaf[0].s[0]] = 1; return out; }
    leaf.sort((a, b) => a.f - b.f || a.s[0] - b.s[0]);
    let row = leaf;
    for (let l = 1; l < max; l++) {
      const two = [];
      for (let i = 0; i + 1 < row.length; i += 2) two.push({ f: row[i].f + row[i + 1].f, s: row[i].s.concat(row[i + 1].s) });
      const mix = [];
      for (let a = 0, b = 0; a < leaf.length || b < two.length;) mix.push(b >= two.length || (a < leaf.length && leaf[a].f <= two[b].f) ? leaf[a++] : two[b++]);
      row = mix;
    }
    row.slice(0, 2 * leaf.length - 2).forEach((x) => x.s.forEach((i) => out[i]++));
    return out;
  }
  const codes = (len) => {   // ұзындықтардан кодтар; биттері бірден кері бұрылған
    const n = new Uint16Array(16), at = new Uint16Array(16), c = new Uint16Array(len.length);
    for (const l of len) if (l) n[l]++;
    for (let i = 1; i < 16; i++) at[i] = (at[i - 1] + n[i - 1]) << 1;
    for (let i = 0; i < len.length; i++) if (len[i]) { let v = at[len[i]]++, r = 0; for (let k = 0; k < len[i]; k++) { r = (r << 1) | (v & 1); v >>= 1; } c[i] = r; }
    return c;
  };
  /** Қысу. best - әр байтқа ең арзан жолды есептеп іздейді (баяу, бірақ қысқа): QR-кодқа керек. */
  function deflate(src, { dict, best = false } = {}) {
    const base = dict ? dict.length : 0, n = src.length, all = new Uint8Array(base + n), W = 32768;
    if (dict) all.set(dict);
    all.set(src, base);
    const head = new Int32Array(W).fill(-1), prev = new Int32Array(base + n), key = (i) => ((all[i] << 10) ^ (all[i + 1] << 5) ^ all[i + 2]) & (W - 1);
    const put = (i) => { if (i + 2 < all.length) { const k = key(i); prev[i] = head[k]; head[k] = i; } };
    for (let i = 0; i < base; i++) put(i);
    const depth = best ? 4096 : 96;
    /** i орнындағы қайталаулар: [ұзындық, қашықтық, …], ұзындығы өсе береді. */
    const find = (i, enough) => {
      const out = [], top = Math.min(258, all.length - i);
      if (top < 3) return out;
      let len = 2;
      for (let j = head[key(i)], k = depth; j >= 0 && i - j <= W && k--; j = prev[j]) {
        if (all[j + len] !== all[i + len]) continue;
        let l = 0;
        while (l < top && all[j + l] === all[i + l]) l++;
        if (l > len) { out.push(l, i - j); len = l; if (l >= top || l >= enough) break; }
      }
      return out;
    };
    const w = { b: [], x: 0, n: 0, put(v, k) { this.x |= v << this.n; this.n += k; while (this.n >= 8) { this.b.push(this.x & 255); this.x >>>= 8; this.n -= 8; } } };
    /** T - белгілер тізімі (l < 256 әріп; әйтпесе l - 253 ұзындық, d қашықтық). Блоктың ең қысқа түрін таңдайды. */
    const plan = (T, a, b) => {
      const fl = new Uint32Array(286), fd = new Uint32Array(30);
      let extra = 0;
      for (let i = a; i < b; i += 2) if (T[i + 1]) { const s = LSYM[T[i]], d = dsym(T[i + 1]); fl[257 + s]++; fd[d]++; extra += LX[s] + DX[d]; } else fl[T[i]]++;
      fl[256] = 1;
      const ll = lengths(fl, 15), dl = lengths(fd, 15);
      let nl = 286, nd = 30;
      while (nl > 257 && !ll[nl - 1]) nl--;
      while (nd > 1 && !dl[nd - 1]) nd--;
      const run = [...ll.subarray(0, nl), ...dl.subarray(0, nd)], rle = [], fc = new Uint32Array(19);
      for (let i = 0; i < run.length;) {
        const v = run[i];
        let k = 1;
        while (i + k < run.length && run[i + k] === v) k++;
        i += k;
        if (v) { rle.push([v, 0, 0]); k--; while (k > 2) { const m = Math.min(6, k); rle.push([16, m - 3, 2]); k -= m; } } else while (k > 2) { const m = Math.min(138, k); rle.push(m < 11 ? [17, m - 3, 3] : [18, m - 11, 7]); k -= m; }
        while (k--) rle.push([v, 0, 0]);
      }
      rle.forEach((r) => fc[r[0]]++);
      const cl = lengths(fc, 7);
      let nc = 19;
      while (nc > 4 && !cl[CO[nc - 1]]) nc--;
      let dyn = 14 + nc * 3 + extra, fix = extra;
      rle.forEach((r) => { dyn += cl[r[0]] + r[2]; });
      fl.forEach((f, i) => { dyn += f * ll[i]; fix += f * FIXL[i]; });
      fd.forEach((f, i) => { dyn += f * dl[i]; fix += f * 5; });
      return { size: 3 + Math.min(dyn, fix), dyn: dyn < fix, ll, dl, nl, nd, nc, cl, rle, fl, fd };
    };
    const write = (T, a, b, P, last) => {
      w.put(last ? 1 : 0, 1);
      w.put(P.dyn ? 2 : 1, 2);
      let ll = FIXL, dl = FIXD;
      if (P.dyn) {
        ({ ll, dl } = P);
        w.put(P.nl - 257, 5); w.put(P.nd - 1, 5); w.put(P.nc - 4, 4);
        for (let i = 0; i < P.nc; i++) w.put(P.cl[CO[i]], 3);
        const cc = codes(P.cl);
        P.rle.forEach(([s, v, k]) => { w.put(cc[s], P.cl[s]); if (k) w.put(v, k); });
      }
      const lc = codes(ll), dc = codes(dl);
      for (let i = a; i < b; i += 2) {
        const l = T[i], d = T[i + 1];
        if (!d) { w.put(lc[l], ll[l]); continue; }
        const s = LSYM[l], k = dsym(d);
        w.put(lc[257 + s], ll[257 + s]); if (LX[s]) w.put(l - LB[s], LX[s]);
        w.put(dc[k], dl[k]); if (DX[k]) w.put(d - DB[k], DX[k]);
      }
      w.put(lc[256], ll[256]);
    };
    if (best) {
      const M = [];
      for (let i = 0; i < n; i++) { M.push(find(base + i, 258)); put(base + i); }
      let cl = Float64Array.from({ length: 286 }, (_, i) => (i < 256 ? 8 : 7)), cd = new Float64Array(30).fill(5), win = null;
      for (let turn = 0, idle = 0; turn < 24 && idle < 5; turn++) {
        const cost = new Float64Array(n + 1).fill(Infinity), len = new Uint16Array(n + 1), dis = new Uint16Array(n + 1);
        cost[0] = 0;
        for (let i = 0; i < n; i++) {
          const c = cost[i], one = c + cl[src[i]], m = M[i];
          if (one < cost[i + 1]) { cost[i + 1] = one; len[i + 1] = 1; dis[i + 1] = 0; }
          for (let k = 0, l = 3; k < m.length; k += 2) { const d = m[k + 1], ds = dsym(d), cc = c + cd[ds] + DX[ds]; for (; l <= m[k]; l++) { const x = cc + cl[257 + LSYM[l]] + LX[LSYM[l]]; if (x < cost[i + l]) { cost[i + l] = x; len[i + l] = l; dis[i + l] = d; } } }
        }
        const T = [];
        for (let i = n; i > 0; i -= len[i]) T.push(dis[i], dis[i] ? len[i] : src[i - 1]);
        T.reverse();
        const P = plan(T, 0, T.length);
        if (!win || P.size < win.P.size) { win = { T, P }; idle = 0; } else idle++;
        const fit = (f, old) => { const sum = f.reduce((a, b) => a + b, 0) || 1; return old.map((o, i) => (o + (f[i] ? Math.log2(sum / f[i]) : Math.log2(sum) + 1)) / 2); };
        cl = fit(P.fl, cl);
        cd = fit(P.fd, cd);
      }
      write(win.T, 0, win.T.length, win.P, true);
    } else {
      const T = [];
      let i = 0, was = null;
      while (i < n) {   // келесі орында ұзынырақ қайталау болса, қазіргіні тастап кетеміз
        const m = was || find(base + i, 64), l = m.length ? m[m.length - 2] : 0;
        was = null;
        put(base + i);
        if (l && l < 32 && i + 1 < n) { const q = find(base + i + 1, 64); if (q.length && q[q.length - 2] > l) { T.push(src[i++], 0); was = q; continue; } was = null; }
        if (l < 3) { T.push(src[i++], 0); continue; }
        T.push(l, m[m.length - 1]);
        for (let k = 1; k < l; k++) put(base + i + k);
        i += l;
      }
      const step = 32768;
      for (let a = 0; a === 0 || a < T.length; a += step) { const b = Math.min(T.length, a + step); write(T, a, b, plan(T, a, b), b >= T.length); }
    }
    if (w.n) w.b.push(w.x & 255);
    return Uint8Array.from(w.b);
  }

  // ---------------------------------------------------------------- браузердің өз қысқышы (бар болса жылдам)
  const native = (S) => { try { return typeof S === "function" && new S("deflate-raw"); } catch (e) { return null; } };
  async function pipe(stream, data, max) {
    const w = stream.writable.getWriter(), r = stream.readable.getReader(), out = [];
    let n = 0;
    const put = w.write(data).then(() => w.close()).catch(() => {});
    for (;;) { const { done, value } = await r.read(); if (done) break; n += value.length; if (max && n > max) { r.cancel().catch(() => {}); throw bad("big"); } out.push(value); }
    await put;
    const all = new Uint8Array(n);
    n = 0;
    out.forEach((x) => { all.set(x, n); n += x.length; });
    return all;
  }
  /** Қысу: браузердікі мен өзіміздікінің нәтижесін кез келген құрал аша алады. */
  async function pack(data) { const s = native(root.CompressionStream); if (s) try { return await pipe(s, data); } catch (e) { /* өзіміз қысамыз */ } return deflate(data); }

  // ---------------------------------------------------------------- жоба
  const KIND = { web: "w", js: "j", ts: "t", react: "r", sql: "s" }, KINDS = Object.fromEntries(Object.entries(KIND).map(([a, b]) => [b, a])), isKind = (k) => typeof k === "string" && Object.prototype.hasOwnProperty.call(KIND, k);
  const FILE = /^(?!.*\.\.)(?!.*\/\/)(?!.*\/$)[\w-][\w\-./]{0,79}$/, DB_NAME = /^[a-z][a-z0-9-]{0,30}$/;
  const clean = (s) => String(s ?? "").replace(/[\u0000-\u001f\u007f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, " ").replace(/\s+/g, " ").trim().slice(0, MAX.title);
  const extOf = (f) => (/\.([a-z0-9]+)$/i.exec(f) || ["", ""])[1].toLowerCase();
  /** Файлдарына қарап жобаның түрін табу. */
  function kindOf(files) {
    const has = (re) => files.some(([n]) => re.test(extOf(n)));
    if (has(/^[jt]sx$/) || files.some(([n, c]) => /^(js|ts)$/.test(extOf(n)) && /\bfrom\s*["']react/.test(c))) return "react";
    if (has(/^ts$/)) return "ts";
    if (has(/^html$/)) return "web";
    if (has(/^sql$/)) return "sql";
    return has(/^m?js$/) ? "js" : "web";
  }
  /** Жобаның атауы: <title>, бірінші тақырып не файлдың аты. */
  function titleOf(files) {
    const text = (s) => clean(s.replace(/<[^>]*>/g, " ").replace(/&(amp|lt|gt|quot|nbsp|laquo|raquo|#39);/g, (_, x) => ({ amp: "&", lt: "<", gt: ">", quot: '"', nbsp: " ", laquo: "«", raquo: "»", "#39": "'" }[x])));
    for (const re of [/<title\b[^>]*>([\s\S]*?)<\/title>/i, /<h1\b[^>]*>([\s\S]*?)<\/h1>/i, /<h2\b[^>]*>([\s\S]*?)<\/h2>/i]) for (const [n, c] of files) if (/^(html|[jt]sx)$/.test(extOf(n))) { const m = re.exec(c), t = m && text(m[1]).replace(/\{[^}]*\}/g, "").trim(); if (t) return t; }
    return "";
  }
  /** Жобаны қатаң пішінге келтіреді. files: [[аты, мәтіні]] не {аты: мәтіні} не [{n, c|s}]. */
  function project(p) {
    const src = p.f || p.files || [], f = (Array.isArray(src) ? src.map((x) => (Array.isArray(x) ? [x[0], x[1]] : [x.n, x.c ?? x.s])) : Object.entries(src)).map(([n, c]) => [String(n), String(c ?? "")]);
    if (!f.length || f.length > MAX.files) throw bad("files");
    const seen = new Set();
    for (const [n] of f) { if (!FILE.test(n) || /^(__proto__|constructor|prototype)$/.test(n) || seen.has(n)) throw bad("names", `Мына атауды өзгерт: «${n.slice(0, 80)}».`); seen.add(n); }
    const size = f.reduce((a, [, c]) => a + bytes(c).length, 0);
    if (size > MAX.src) throw bad("big", `Қазір код ${Math.round(size / 1024)} КБ.`);
    const k = isKind(p.k || p.kind) ? p.k || p.kind : kindOf(f), v = /^(page|console|both)$/.test(p.v || p.view || "") ? p.v || p.view : "", d = DB_NAME.test(p.d || p.db || "") ? p.d || p.db : "";
    return { t: clean(p.t || p.title) || titleOf(f), k, v, d, f, size };
  }
  /** Сілтемеден келген нысан: әр өрісі тексеріледі, артығы алынбайды. */
  function strict(o) {
    if (!o || typeof o !== "object" || Array.isArray(o) || !Array.isArray(o.f) || !isKind(o.k) || typeof (o.t ?? "") !== "string") throw bad("shape");
    if (!o.f.every((x) => Array.isArray(x) && x.length === 2 && typeof x[0] === "string" && typeof x[1] === "string")) throw bad("shape");
    try { return project({ t: o.t, k: o.k, v: typeof o.v === "string" ? o.v : "", d: typeof o.d === "string" ? o.d : "", f: o.f }); } catch (e) { throw e.code === "big" ? e : bad("shape"); }
  }
  const sum = (f) => f.reduce((c, [n, t]) => crc32(bytes(n + "\0" + t + "\0"), c), 0);

  // ---------------------------------------------------------------- 1-пішім: JSON
  const json = (P) => { const o = { t: P.t, k: P.k }; if (P.v) o.v = P.v; if (P.d) o.d = P.d; o.f = P.f; o.c = sum(P.f); return bytes(JSON.stringify(o)); };
  async function encode(p) { return "1." + b64(await pack(json(project(p)))); }
  const encodeSync = (p) => "1." + b64(deflate(json(project(p))));

  // ---------------------------------------------------------------- 2-пішім: сөздікпен қысу. DICT мәтінін өзгертуге болмайды: таратылған QR-кодтар соған сүйенеді
  const DICT = "SELECT DISTINCT name, COUNT(*) AS count, SUM(), AVG(), ROUND(), MAX(), MIN() FROM students s JOIN  ON  = .id LEFT JOIN  WHERE  IS NOT NULL AND  OR  LIKE '%' IN () BETWEEN  GROUP BY  HAVING COUNT(*) > 1 ORDER BY  DESC LIMIT 10;\nWITH  AS (SELECT ROW_NUMBER() OVER (PARTITION BY  ORDER BY ) INSERT INTO  VALUES (); UPDATE  SET DELETE FROM CREATE TABLE  (id INTEGER PRIMARY KEY, TEXT NOT NULL, REFERENCES CASE WHEN  THEN  ELSE  END\ntype Props = { id: number; title: string; done: boolean; onChange: (value: string) => void; items: string[] };\ninterface Item { readonly name: string; price: number; } string | number | null | undefined Record<string, number> Promise<void> as const; HTMLInputElement HTMLButtonElement\nimport { createRoot } from \"react-dom/client\";\nimport { useState, useEffect, useRef, useMemo, useReducer, useContext, createContext } from \"react\";\nimport App from \"./App.jsx\";\nimport \"./style.css\";\nexport default function App() {\n  const [items, setItems] = useState([]);\n  const [text, setText] = useState(\"\");\n  useEffect(() => {\n    return () => clearInterval(id);\n  }, []);\n  function handleSubmit(event) {\n    event.preventDefault();\n    setItems([...items, { id: crypto.randomUUID(), text, done: false }]);\n    setItems(items.map((item) => (item.id === id ? { ...item, done: !item.done } : item)));\n    setItems(items.filter((item) => item.id !== id));\n  }\n  return (\n    <main className=\"app\">\n      <form onSubmit={handleSubmit}>\n        <input value={text} onChange={(event) => setText(event.target.value)} />\n        <button type=\"button\" onClick={() => setCount(count + 1)}>\n      <ul>\n        {items.map((item) => (\n          <li key={item.id}>{item.name}</li>\n        ))}\n      </ul>\n    </main>\n  );\n}\ncreateRoot(document.getElementById(\"root\")).render(<App />);\n<div id=\"root\"></div>\n<script type=\"module\" src=\"main.js\"></script>\n\"use strict\";\nasync function load() {\n  try {\n    const response = await fetch(\"/api/students\");\n    if (!response.ok) throw new Error(`HTTP ${response.status}`);\n    const data = await response.json();\n  } catch (error) {\n    console.error(error.message);\n  } finally {\n  }\n}\nlet count = 0;\nconst tasks = JSON.parse(localStorage.getItem(\"tasks\") ?? \"[]\");\nlocalStorage.setItem(\"tasks\", JSON.stringify(tasks));\nfunction render() {\n  list.innerHTML = \"\";\n  list.replaceChildren();\n  for (const item of items) {\n    const row = document.createElement(\"li\");\n    row.textContent = `${item.name}: ${item.price} теңге`;\n    row.classList.toggle(\"done\", item.done);\n    row.dataset.id = item.id;\n    list.append(row);\n  }\n}\nconst total = items.reduce((sum, item) => sum + item.price, 0);\nfor (let i = 0; i < items.length; i++) {\n  if (i % 2 === 0) {\n  } else {\n    return true;\n  }\n}\nsetTimeout(() => { }, 1000);\nMath.floor(Math.random() * 10) + 1\n.toLowerCase().includes(.trim() .toLocaleString(\"kk-KZ\") .join(\", \") .sort((a, b) => a - b) .length\nconst canvas = document.querySelector(\"canvas\"), ctx = canvas.getContext(\"2d\"); requestAnimationFrame(draw);\nconst list = document.querySelector(\"#list\");\nconst form = document.querySelector(\"form\");\nconst input = document.querySelector(\"input\");\nconst button = document.querySelector(\"button\");\nform.addEventListener(\"submit\", (event) => {\n  event.preventDefault();\n  const value = input.value.trim();\n  if (!value) return;\n  input.value = \"\";\n  input.focus();\n});\ndocument.addEventListener(\"keydown\", (event) => {\n  if (event.key === \"Enter\") \n});\nbutton.addEventListener(\"click\", () => {\n  count++;\n  output.textContent = count;\n  console.log(\n});\n@keyframes appear { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: none; } }\n@media (prefers-color-scheme: dark) {\n@media (prefers-reduced-motion: reduce) {\n@media (min-width: 700px) {\n@media (max-width: 600px) {\n  grid-template-columns: 1fr;\n  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));\n  position: absolute; inset: 0; z-index: 1; overflow: hidden; position: sticky; position: relative; top: 0; left: 0; right: 0; bottom: 0;\n  background: linear-gradient(135deg, #7c3aed, #db2777); background-image: background-size: cover; opacity: 0.8; aspect-ratio: 16 / 9; object-fit: cover;\n  transition: transform 0.2s ease, background-color 0.2s; transform: translateY(-4px) scale(1.05) rotate(45deg); animation: appear 0.4s ease-out both infinite;\n  min-height: 100vh; max-width: 720px; margin: 0 auto; margin-top: 16px; margin-bottom: 8px; padding-left: 20px; height: 100%; min-width: 0; width: 100%;\n  letter-spacing: 0.02em; text-transform: uppercase; text-decoration: none; list-style: none; line-height: 1.6; font-family: Georgia, serif;\n  outline: 3px solid; outline-offset: 3px; cursor: pointer; border: 0; border: 1px solid #ccc; border-bottom: 2px solid #333; border-radius: 50%;\na:hover { text-decoration: underline; }\nbutton:focus-visible {\n.done { text-decoration: line-through; color: gray; }\nul { list-style: none; margin: 0; padding: 0; }\nimg { max-width: 100%; height: auto; }\ntable { border-collapse: collapse; width: 100%; } th, td { padding: 8px 12px; border: 1px solid #ddd; text-align: left; }\ninput, button { font: inherit; padding: 10px 14px; }\n:root {\n  --accent: #7c2d12;\n  --ink: #1f2937;\n  --paper: #ffffff;\n  --bg: #f8fafc;\n}\n* { box-sizing: border-box; }\nbody {\n  margin: 0;\n  padding: 24px;\n  font-family: system-ui, sans-serif;\n  line-height: 1.5;\n  color: #222222;\n  background: #f5f5f5;\n}\nheader, footer {\n  text-align: center;\n  color: white;\n}\nh1 {\n  margin: 0 0 8px;\n  font-size: 32px;\n  font-size: clamp(1.8rem, 5vw, 3rem);\n}\nnav a {\n  color: var(--accent);\n  background: var(--accent);\n}\n.grid {\n  display: grid;\n  grid-template-columns: repeat(3, 1fr);\n  gap: 16px;\n}\n.row {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  justify-content: space-between;\n  flex-direction: column;\n  gap: 12px;\n}\n.card {\n  padding: 16px;\n  border-radius: 12px;\n  background: white;\n  font-weight: bold;\n  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);\n}\nbutton {\n  padding: 12px 20px;\n  background: #0f766e;\n  color: #fff;\n}\n<!-- --> <img src=\"\" alt=\"\" width=\"300\" height=\"200\"> <svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\"><path d=\"M4 12\"/><circle cx=\"12\" cy=\"12\" r=\"10\"/></svg>\n<details>\n  <summary></summary>\n</details>\n<progress value=\"12\" max=\"15\"></progress> <time datetime=\"2026-03-22\"></time>\n<table>\n  <caption></caption>\n  <thead>\n    <tr><th scope=\"col\"></th></tr>\n  </thead>\n  <tbody>\n    <tr><td></td></tr>\n  </tbody>\n</table>\n<form>\n  <label for=\"name\">Аты-жөнің</label>\n  <input type=\"text\" id=\"name\" name=\"name\" required minlength=\"2\" placeholder=\"\">\n  <input type=\"email\"> <input type=\"tel\"> <input type=\"date\"> <input type=\"number\" min=\"1\" max=\"10\" step=\"1\"> <input type=\"checkbox\" checked> <input type=\"radio\" name=\"\" value=\"\">\n  <select id=\"\" name=\"\">\n    <option value=\"\"></option>\n  </select>\n  <textarea rows=\"4\"></textarea>\n  <button type=\"submit\">Жіберу</button>\n</form>\n<button type=\"button\">Қосу</button> Өшіру Тазалау Жазылу Келесі Артқа Сақтау Іздеу Барлығы\nБіз туралы Байланыс Басты бет Пошта Телефон Мекенжай Күні Уақыты Сағат Бағасы теңге тапсырма кітап мектеп сынып оқушы үйірме күн апта ауыл қала Алматы Астана Шымкент Наурыз мерекесі концерт кесте сурет ойын музыка спорт футбол тәрбие \nБұл жерде және үшін бойынша кейін дейін туралы бар. керек. болады. болды. келеді. ашық өтеді. сен мен біз сіз жаңа барлық әр бір екі үш төрт бес он тағы енді ғана \nлардың лерінің ларға лерге лар лер дың дің ның нің тың тің дағы дегі нда нде ға ге қа ке дан ден нан нен тан тен мен бен пен сы сі ып іп ады еді қан кен ған ген \n<section class=\"cards\">\n<article class=\"card\">\n  <h2></h2>\n  <h3></h3>\n  <p class=\"note\"><strong></strong> <em></em> <span class=\"price\"></span></p>\n</article>\n</section>\n<aside></aside>\n<ol>\n  <li></li>\n</ol>\n<ul>\n  <li><a href=\"#\"></a></li>\n</ul>\n<div class=\"container\">\n</div>\n<footer>\n  <p>© 2026 </p>\n</footer>\nindex.html\n<!DOCTYPE html>\n<html lang=\"kk\">\n<head>\n  <meta charset=\"utf-8\">\n  <meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n  <title></title>\n  <link rel=\"stylesheet\" href=\"style.css\">\n  <style>\n  </style>\n  <script src=\"script.js\" defer></script>\n</head>\n<body>\n  <header>\n    <h1></h1>\n    <nav>\n      <a href=\"index.html\"></a>\n    </nav>\n  </header>\n  <main>\n    <p></p>\n  </main>\n</body>\n</html>\n";
  // Қазақ әрпі UTF-8-де екі байт. Мұнда әр әріп пен жиі белгі бір байт болады, қалған таңбаның алдында 255 тұрады.
  const PAGE = "АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯабвгдеёжзийклмнопрстуфхцчшщъыьэюяӘІҢҒҮҰҚӨҺәіңғүұқөһ«»№₸–—…•©°×→←↑↓✓✗★☆·“”’\u00a0÷≤≥≠±²³√πΔ€½¼¾☀☁♥♦♣", PAGE_AT = new Map([...PAGE].map((c, i) => [c, 128 + i]));
  function squeeze(t) {
    const o = [];
    for (const c of t) { const k = c.codePointAt(0), x = PAGE_AT.get(c); if (k < 128) o.push(k); else if (x) o.push(x); else o.push(255, ...bytes(c)); }
    return Uint8Array.from(o);
  }
  function stretch(b) {
    const o = [];
    for (let i = 0; i < b.length; i++) {
      const v = b[i];
      if (v < 128) { o.push(String.fromCharCode(v)); continue; }
      if (v < 255) { const c = PAGE[v - 128]; if (!c) throw bad("data"); o.push(c); continue; }
      const h = b[i + 1], n = h >= 0xf0 ? 4 : h >= 0xe0 ? 3 : 2;
      o.push(words(b.subarray(i + 1, i + 1 + n)));
      i += n;
    }
    return o.join("");
  }
  let dictB = null;
  const dict = () => (dictB = dictB || squeeze(DICT));
  /** QR-ға арналған қысқа байттар: 2 байт бақылау қосындысы, сосын deflate. Сыймайтын жоба болса null (мысалы, код ішінде \0 таңбасы бар). */
  function tiny(p) {
    const P = project(p), parts = [KIND[P.k] + ({ console: "c", page: "p", both: "b" }[P.v] || ""), P.d, P.t];
    P.f.forEach(([n, c]) => parts.push(n, c));
    const text = parts.join("\0");
    if (parts.some((x) => x.includes("\0")) || !text.isWellFormed?.() && words(bytes(text)) !== text) return null;
    const raw = squeeze(text), z = deflate(raw, { dict: dict(), best: raw.length <= 24000 }), out = new Uint8Array(z.length + 2), c = crc32(raw);
    out[0] = (c >> 8) & 255;
    out[1] = c & 255;
    out.set(z, 2);
    return out;
  }
  function untiny(b) {
    if (b.length < 3) throw bad("cut");
    const raw = inflate(b.subarray(2), MAX.src + 20000, dict());
    if ((crc32(raw) & 0xffff) !== (b[0] << 8 | b[1])) throw bad("data");
    const x = stretch(raw).split("\0"), f = [];
    if (x.length < 5 || x.length % 2 === 0) throw bad("shape");
    for (let i = 3; i < x.length; i += 2) f.push([x[i], x[i + 1]]);
    return strict({ k: KINDS[x[0][0]], v: { c: "console", p: "page", b: "both" }[x[0][1]] || "", d: x[1], t: x[2], f });
  }

  // ---------------------------------------------------------------- сілтемені оқу
  /** Мекенжайдан, # бөлігінен не жалаң кодтан жобаның мәтінін бөліп алады: { q: "p" | "P", s } не null. */
  function find(text) {
    let s = String(text ?? "").replace(/\s+/g, "");
    if (/%[0-9a-f]{2}/i.test(s)) try { s = decodeURIComponent(s); } catch (e) { /* сол күйі қалсын */ }
    const m = /[#&]([pP])=([^&#]*)/.exec(s) || /^()([12]\..+)$/.exec(s);
    return m ? { q: m[1] || (/[a-z_]/.test(m[2]) || m[2][0] === "1" ? "p" : "P"), s: m[2] } : null;
  }
  /** Сілтемені ашу. Қате болса, .code мен оқушыға түсінікті мәтіні бар Error. */
  function decode(text) {
    const x = find(text);
    if (!x || !x.s) throw bad("empty");
    if (x.s.length > MAX.link) throw bad("big");
    const v = /^(\d+)\.(.*)$/s.exec(x.s);
    if (!v) throw bad("data");
    if (v[1] !== "1" && v[1] !== "2") throw bad("version");
    // хабарлама бағдарламалары сілтеменің соңына нүкте не жақша қосып жіберуі мүмкін
    const body = x.q === "P" ? v[2] : v[2].replace(/[^\w-]+$/, "");
    if (!body) throw bad("cut");
    const b = x.q === "P" ? unb41(body) : unb64(body);
    if (v[1] === "2") return untiny(b);
    let o;
    const raw = words(inflate(b, MAX.json));
    try { o = JSON.parse(raw); } catch (e) { throw bad("data"); }
    const P = strict(o);
    if (o.c !== undefined && o.c !== sum(P.f)) throw bad("data");
    return P;
  }

  // ---------------------------------------------------------------- бөліспес бұрын: жеке дерекке ұқсайтын жолдар
  /** ЖСН-ге ұқсайтын 12 таңба: алғашқы алтауы туған күн, соңғысы бақылау саны. */
  function iin(s) {
    const d = [...s].map(Number), at = (w) => d.slice(0, 11).reduce((a, x, i) => a + x * w(i), 0) % 11, m = d[2] * 10 + d[3], day = d[4] * 10 + d[5];
    if (m < 1 || m > 12 || day < 1 || day > 31 || d[6] < 1 || d[6] > 6) return false;
    let c = at((i) => i + 1);
    if (c === 10) c = at((i) => ((i + 2) % 11) + 1);
    return c === d[11];
  }
  /** Файлдардан телефон, пошта, ЖСН іздейді: [{ what, text, file }]. Оқулықтағыдай ойдан алынған нөмірлер (000, 123 45 67) саналмайды. */
  function secrets(files) {
    const out = [], put = (what, text, file) => { if (out.length < 5 && !out.some((x) => x.text === text)) out.push({ what, text, file }); };
    for (const [n, c] of files) {
      for (const m of c.matchAll(/(?<![\d#.\w])(?:\+7|8)[\s(-]{0,3}7\d\d[\s)-]{0,3}\d{3}[\s-]?\d\d[\s-]?\d\d(?!\d)/g)) { const d = m[0].replace(/\D/g, "").slice(-7); if (!/000|1234|(\d)\1{3}|0{2}$/.test(d)) put("телефон нөмірі", m[0].trim(), n); }
      for (const m of c.matchAll(/[\w.+-]{2,}@(?:[\w-]+\.)+[a-z]{2,}/gi)) if (!/@(?:example|mysal|test|sample|mail\.example|email\.com|mektep)\b/i.test(m[0])) put("пошта мекенжайы", m[0], n);
      for (const m of c.matchAll(/(?<![\d.])\d{12}(?![\d.])/g)) if (iin(m[0])) put("ЖСН-ге ұқсайтын сан", m[0], n);
    }
    return out;
  }

  // ================================================================ 2. БРАУЗЕР
  function browser() {
    const D = document, me = D.currentScript, ROOT = me && me.src ? me.src.replace(/assets\/js\/ao-weblab-share\.js.*$/, "") : "";
    const PAGE = "webdev/zhumys.html", ALAN = "webdev/alan.html", KEY = "pg:webdev:", SITE = "pg:webdev-site";
    const QR_MAX = 20, QR_BIG = 28, ONE_MESSAGE = 4096;   // телефон экраннан оқи алатын QR нұсқасы: терезеде 20-ға, үлкейтілгенде 28-ге дейін (модулі 3 және 5 пикселден кем емес); Telegram-ның бір хабарламасына сыятын таңба саны
    const css = "assets/css/ao-weblab-studio.css";

    // ---------------------------------------------------------------- ұсақ көмекшілер
    /** h("button.ws-btn", { onclick, html }, "мәтін", түйін…) */
    function h(sel, attrs, ...kids) {
      const [tag, ...cls] = sel.split("."), el = D.createElement(tag || "div");
      if (cls.length) el.className = cls.join(" ");
      for (const [k, v] of Object.entries(attrs || {})) {
        if (v === null || v === undefined || (v === false && !k.startsWith("aria-"))) continue;
        if (k === "html") el.innerHTML = v; else if (/^on/.test(k)) el.addEventListener(k.slice(2), v); else el.setAttribute(k, v === true && !k.startsWith("aria-") ? "" : v);
      }
      for (const c of kids.flat(Infinity)) if (c !== null && c !== undefined && c !== false) el.append(c);
      return el;
    }
    const ICON = {
      share: '<path d="M12 15V4M8 7.5 12 3.5l4 4"/><path d="M6 11H5a1.5 1.5 0 0 0-1.5 1.5V19A1.5 1.5 0 0 0 5 20.5h14a1.5 1.5 0 0 0 1.5-1.5v-6.500a1.5 1.5 0 0 0-1.500-1.500h-1"/>', copy: '<rect x="8.500" y="8.500" width="11.500" height="11.500" rx="2.200"/><path d="M15.500 5.500A1.800 1.800 0 0 0 13.700 4H5.800A1.800 1.800 0 0 0 4 5.800v7.900a1.800 1.800 0 0 0 1.500 1.800"/>',
      code: '<path d="m8.500 7-5 5 5 5M15.500 7l5 5-5 5"/>', page: '<rect x="3.500" y="4.500" width="17" height="15" rx="2.500"/><path d="M3.500 9h17"/>', save: '<path d="M12 4v11M7.500 11 12 15.500 16.500 11"/><path d="M4.500 19.500h15"/>', close: '<path d="m6 6 12 12M18 6 6 18"/>',
      big: '<path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5"/>', warn: '<path d="M12 4 2.800 19.500h18.400z"/><path d="M12 10v4.500M12 17v.1"/>', mine: '<path d="M12 5v14M5 12h14"/>', ok: '<path d="M4.500 12.500 10 18 19.500 7"/>', phone: '<rect x="6.500" y="3" width="11" height="18" rx="2.500"/><path d="M11 18h2"/>', home: '<path d="M4 11.500 12 4.500l8 7M6.500 10v9.500h11V10"/>',
    };
    const icon = (n) => `<svg class="ws-i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.900" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICON[n] || ""}</svg>`;
    const btn = (cls, ic, text, onclick, more) => { const b = h("button.ws-btn" + (cls ? "." + cls : ""), Object.assign({ type: "button", onclick }, more)); if (ic) b.innerHTML = icon(ic); if (text) b.append(h("span", null, text)); return b; };
    const num = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0");
    const kb = (n) => (n < 1000 ? `${num(n)} байт` : `${(n / 1024).toFixed(n < 10240 ? 1 : 0).replace(".", ",").replace(",0", "")} КБ`);
    let seq = 0;
    const uid = () => "ws" + ++seq;
    const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches || D.documentElement.classList.contains("reduce-motion");
    const toast = (s) => (root.CS50KZ && root.CS50KZ.toast ? root.CS50KZ.toast(s) : void 0);

    // ---------------------------------------------------------------- керек файлды керек кезінде жүктеу
    const got = {}, once = (k, f) => got[k] || (got[k] = f().catch((e) => { delete got[k]; throw e; }));
    const script = (rel) => once(rel, () => (root.CS50KZ && root.CS50KZ.loadScript ? root.CS50KZ.loadScript(rel) : new Promise((ok, no) => { const s = h("script", { src: ROOT + rel }); s.onload = ok; s.onerror = () => { s.remove(); no(new Error("load " + rel)); }; D.head.append(s); })));
    const style = (rel) => once("css " + rel, () => new Promise((ok) => { if (D.querySelector(`link[href$="${rel}"]`)) return ok(); const l = h("link", { rel: "stylesheet", href: ROOT + rel }); l.onload = l.onerror = () => ok(); D.head.append(l); }));
    const V = "assets/vendor/", J = "assets/js/", LIB = {
      lz: [V + "codemirror/lezer.js", "AO17LZ"], su: [V + "sucrase/sucrase.js", "AO17SU"], react: [V + "react/react.js", "AO17_REACT_SRC"], qr: [V + "qrcode/qrcode.js", "qrcode"],
      build: [J + "ao-weblab-build.js", "AO17WebLabBuild"], frame: [J + "ao-weblab-frame.js", "AO17WebLabFrame"], wx: [J + "ao-wx.js", "AO17WX"], site: [J + "ao-weblab-site.js", "AO17WebLabSite"], match: [J + "ao-wx-match.js", "AO17WebLabMatch"],
    };
    const lib = (...names) => Promise.all(names.map((n) => (root[LIB[n][1]] ? null : script(LIB[n][0]).then(() => { if (!root[LIB[n][1]]) throw new Error("load " + LIB[n][0]); }))));
    const norm = (files) => (Array.isArray(files) ? files.map((f) => (Array.isArray(f) ? { n: f[0], c: f[1] } : { n: f.n, c: String(f.c ?? f.s ?? "") })) : Object.entries(files).map(([n, c]) => ({ n, c })));
    /** Жобаны жинауға керек кітапханалар: HTML мен CSS-ке ештеңе, скриптке талдаушы, TS пен JSX-ке sucrase, React-ке React. */
    function needs(files, kind) {
      const L = ["build", "frame"], html = files.filter((f) => extOf(f.n) === "html").map((f) => f.c).join("\n");
      if (files.some((f) => /\.(m?js|[jt]sx|ts)$/.test(f.n)) || /<script|\son[a-z]+\s*=/i.test(html)) L.push("lz");
      if (files.some((f) => /\.(tsx?|jsx)$/.test(f.n)) || /text\/(babel|jsx|typescript)/i.test(html)) L.push("su");
      if (kind === "react" || files.some((f) => /\.[jt]sx$/.test(f.n) || (/\.js$/.test(f.n) && /\bfrom\s*["']react/.test(f.c)))) L.push("react");
      return lib(...L);
    }
    /** Беттегі терезе басқа сайтқа өте алмайды: тек about: рұқсат (құмсалғыш - about:srcdoc). Сабақ қозғалтқышы да осыны қояды. */
    function closeDoors() {
      if (D.querySelector("meta[data-wdl]")) return;
      D.head.append(h("meta", { "http-equiv": "Content-Security-Policy", content: "frame-src about:", "data-wdl": "" }));
    }

    // ---------------------------------------------------------------- SQL: дерекқор бөлек ағында
    let sqlW = null, sqlN = 0;
    const sqlWait = new Map();
    function sql(req, ms = 8000) {
      if (!sqlW) {
        const w = (sqlW = new Worker(ROOT + J + "ao-weblab-sql.js"));
        w.onmessage = (e) => { const p = sqlWait.get(e.data.id); if (p) { sqlWait.delete(e.data.id); if (e.data.ok) p[0](e.data); else p[1](new Error(e.data.error)); } };
        w.onerror = (e) => { e.preventDefault(); sqlDrop("load"); };
      }
      const id = ++sqlN;
      return new Promise((ok, no) => { const t = setTimeout(() => sqlDrop("timeout"), ms); sqlWait.set(id, [(r) => { clearTimeout(t); ok(r); }, (e) => { clearTimeout(t); no(e); }]); sqlW.postMessage(Object.assign({}, req, { id })); });
    }
    function sqlDrop(why) { if (sqlW) sqlW.terminate(); sqlW = null; const L = [...sqlWait.values()]; sqlWait.clear(); L.forEach((p) => p[1](new Error(why))); }
    async function dbOf(name) {
      if (!name || name === "bos") return { key: "", db: "" };
      if (!(root.CS50KZ_WEBDEV_DB || {})[name]) await script("assets/data/webdev-db.js");
      const db = (root.CS50KZ_WEBDEV_DB || {})[name];
      if (!db) throw new Error("db");
      return { key: name, db };
    }
    const sqlRun = async (code, db) => sql(Object.assign({ op: "run", sql: code }, await dbOf(db)));

    // ---------------------------------------------------------------- құмсалғыш
    /** run(қорап, файлдар, { kind, db, page, inject, scheme, motion, limit, title, w, h, hidden, scrolling }) -> F.
        F.send, F.on - inject-пен сөйлесу; F.sys, F.tell - құмсалғыштың өз хабарлары (ready, log, size, nav, dead, gone); F.open(бет), F.reload(файлдар), F.destroy().
        Оқушы коды тек осы жерде орындалады: түпнұсқасы бөлек iframe, желісі жабық, сайттың сақтағышына қолы жетпейді. */
    function run(box, files, o = {}) {
      const F = { iframe: null, built: null, page: o.page || "", store: o.store || {}, files: norm(files) }, subs = [], sys = [];
      let tok = "", port = null, wire = null, out = [], late = [], dead = false, turn = 0, loads = 0, sess = 0;
      const say = (m) => sys.forEach((f) => f(m, F));
      F.on = (f) => { subs.push(f); return F; };
      F.sys = (f) => { sys.push(f); return F; };
      F.send = (m) => { if (wire) wire.postMessage(m); else out.push(m); };
      F.tell = (m) => { if (port) port.postMessage(m); else late.push(m); };
      const drop = () => { if (port) port.close(); if (wire) wire.close(); if (sess) sql({ op: "close", sess }).catch(() => {}); port = wire = null; sess = 0; out = []; late = []; };
      const rpc = async (m) => {
        let r;
        try {
          if (!sess) { const id = 1e6 + ++seq; await sql(Object.assign({ op: "open", sess: id }, await dbOf(o.db))); sess = id; }
          r = { res: (await sql({ op: "exec", sess, mode: String(m.mode), q: String(m.q).slice(0, 20000), p: Array.isArray(m.p) ? m.p.slice(0, 200) : [] })).res };
        } catch (e) { r = { err: e.message }; if (e.message === "timeout") sess = 0; }
        F.tell({ t: "rpc", id: m.id, res: r.res, err: r.err });
      };
      const take = (m) => {
        if (dead || !m || typeof m !== "object" || typeof m.t !== "string") return;
        if (m.t === "rpc") { if (o.db) rpc(m); return; }
        if (m.t === "store") F.store = { l: m.l, s: m.s, a: m.a };
        if (m.t === "nav") { const p = String(m.page || F.page), at = String(m.hash || "").slice(1); F.open(p).then(() => { if (at) F.tell({ t: "hash", hash: at }); }); }
        if (m.t === "sent") F.open(String(m.page || F.page));
        say(m);
      };
      const hear = (e) => {
        if (!F.iframe || e.source !== F.iframe.contentWindow || !e.data || !e.ports[0]) return;
        if (e.data.wd === tok && !port) { port = e.ports[0]; port.onmessage = (x) => take(x.data); late.splice(0).forEach((m) => port.postMessage(m)); } else if (e.data.wdx === tok && !wire) { wire = e.ports[0]; wire.onmessage = (x) => { if (!dead) subs.forEach((f) => f(x.data)); }; out.splice(0).forEach((m) => wire.postMessage(m)); }
      };
      root.addEventListener("message", hear);
      F.open = async (page) => {
        const my = ++turn;
        if (page !== undefined) F.page = page;
        await needs(F.files, o.kind);
        if (dead || my !== turn) return F;
        closeDoors();
        const b = (F.built = root.AO17WebLabBuild.build({ files: F.files, kind: o.kind || "web", page: F.page, mode: "view", limit: o.limit, scheme: o.scheme, motion: o.motion, db: o.db || "" }));
        F.page = b.page || F.page;
        drop();
        tok = "s" + ++seq + Math.random().toString(36).slice(2);
        let html = b.html(tok, F.store);
        if (o.inject) {   // ең бірінші орындалатын бөлік: CSP-ден кейін, React пен оқушы кодынан бұрын
          const src = String(o.inject).replace(/<\/(script)/gi, "<\\/$1").replace(/<!--/g, "<\\!--"), at = html.indexOf(">", html.indexOf("<meta data-wd-boot")) + 1;
          html = html.slice(0, at) + `<script data-wd-boot>(function(){var c=new MessageChannel(),q=[],f=null;c.port1.onmessage=function(e){if(f)f(e.data);else q.push(e.data)};window.parent.postMessage({wdx:"${tok}"},"*",[c.port2]);(${src})({post:function(m){c.port1.postMessage(m)},on:function(g){f=g;q.splice(0).forEach(function(m){g(m)})}})})()<\/script>` + html.slice(at);
        }
        const fr = h("iframe.ws-frame", { sandbox: "allow-scripts allow-forms", allow: "", referrerpolicy: "no-referrer", title: o.title || "Бет", scrolling: o.scrolling, tabindex: o.hidden ? -1 : null, "aria-hidden": o.hidden ? "true" : null });
        if (o.w) fr.style.width = o.w + "px";
        if (o.h) fr.style.height = o.h + "px";
        loads = 0;
        fr.addEventListener("load", () => { if (fr === F.iframe && ++loads > 1 && !dead) { say({ t: "gone" }); F.open(); } });
        fr.srcdoc = html;
        if (F.iframe && F.iframe.isConnected) F.iframe.replaceWith(fr); else box.append(fr);
        F.iframe = fr;
        say({ t: "built", errors: b.errors, notes: b.notes });
        return F;
      };
      F.reload = (list) => { if (list) F.files = norm(list); return F.open(); };
      F.destroy = () => { dead = true; turn++; root.removeEventListener("message", hear); drop(); if (F.iframe) F.iframe.remove(); };
      F.ready = F.open();
      F.ready.catch((e) => say({ t: "fail", error: e }));
      return F;
    }

    // ---------------------------------------------------------------- консоль мен кесте
    /** Құмсалғыштың консоль жолдарын шығарады. Мәтін бөтен кодтан келеді, сондықтан тек textContent. */
    function consoleBox() {
      const el = h("div.ws-con", { role: "region", "aria-label": "Консоль", tabindex: 0 });
      let n = 0;
      const add = (x) => {
        if (!x || ++n > 700) return;
        const r = h("div.ws-ln.is-" + String(x.k).replace(/\W/g, ""));
        if (x.g) r.style.paddingInlineStart = 14 + Math.min(6, x.g | 0) * 16 + "px";
        if (x.k === "table" && Array.isArray(x.rows)) r.append(grid(x.head, x.rows)); else for (const [c, s] of Array.isArray(x.p) ? x.p.slice(0, 3000) : []) r.append(h("span" + (c ? ".wc-" + String(c).replace(/\W/g, "") : ""), null, String(s)));
        if (x.k === "net") r.prepend(h("b" + ((+x.status || 0) >= 400 ? ".bad" : ".ok"), null, String(+x.status || 0), " "));
        el.append(r);
        el.scrollTop = el.scrollHeight;
      };
      return { el, add, clear: () => { el.textContent = ""; n = 0; } };
    }
    function grid(head, rows, max = 200) {
      const cell = (v) => (v === null || v === undefined ? h("span.null", null, "NULL") : typeof v === "object" ? "BLOB" : String(v)), nums = head.map((_, i) => rows.length && rows.every((r) => typeof r[i] === "number" || r[i] === null));
      return h("div.ws-tab", { tabindex: 0, role: "group", "aria-label": "Кесте" }, h("table", null, h("thead", null, h("tr", null, head.map((c, i) => h("th" + (nums[i] ? ".num" : ""), { scope: "col" }, String(c))))), h("tbody", null, rows.slice(0, max).map((r) => h("tr", null, r.map((v, i) => h("td" + (nums[i] ? ".num" : ""), null, cell(v))))))));
    }
    const sets = (r) => { const box = h("div.ws-sets"); for (const s of r.sets || []) box.append(s.cols ? grid(s.cols, s.rows) : h("p.ws-note", null, `${s.did || "Сұрау"}: ${s.n ?? 0} жол өзгерді.`)); if (r.err) box.append(h("p.ws-note.bad", null, `${r.err.line ? r.err.line + "-жол: " : ""}${r.err.msg}`)); return box; };
    const viewOf = (P) => P.v || { web: "page", react: "page", js: "console", ts: "console", sql: "table" }[P.k];

    // ---------------------------------------------------------------- QR-код
    /** Жоба кодының QR-ы не null. Қысқа түрі сыйса сол, әйтпесе 1-пішім. Қайтарады { text, n: модуль саны, version, dark(қатар, баған), bytes }. */
    function qrOf(P, base) {
      const t = tiny(P);
      if (!t) return null;
      const q = root.qrcode(0, "L"), body = b41(t), text = base + "#P=2." + body;
      q.addData(base + "#P=2.", "Byte");
      q.addData(body, "Alphanumeric");
      try { q.make(); } catch (e) { return { bytes: t.length, over: true }; }
      const n = q.getModuleCount(), version = (n - 17) / 4;
      return version > QR_BIG ? { bytes: t.length, over: true, version } : { text, n, version, small: version > QR_MAX, bytes: t.length, dark: (r, c) => q.isDark(r, c) };
    }
    /** QR суреті: қара модуль ақ фонда (күңгірт режимде де), шетінде 4 модуль бос орын. Модульдің ені бүтін пиксель, әйтпесе камера ұсақ кодты оқи алмайды. */
    function qrSvg(q, label) {
      let d = "";
      for (let r = 0; r < q.n; r++) for (let c = 0; c < q.n; c++) if (q.dark(r, c)) { let k = 1; while (c + k < q.n && q.dark(r, c + k)) k++; d += `M${c + 4} ${r + 4}h${k}v1h-${k}z`; c += k; }
      const s = q.n + 8;
      return `<svg class="ws-qr" viewBox="0 0 ${s} ${s}" role="img" aria-label="${String(label).replace(/[&<"]/g, "")}" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${s}v${s}H0z"/><path fill="#000" d="${d}"/></svg>`;
    }
    /** Модульге бөлінетін ең үлкен өлшем: орны room px, экран нүктесіне дейін дәл. min - модульдің ең кіші ені. */
    function qrFit(svg, n, room, min) { const k = root.devicePixelRatio || 1, px = Math.max(min, Math.floor((room * k) / (n + 8)) / k); svg.style.width = px * (n + 8) + "px"; }
    /** Сайттың түбірі. Бет дискіден ашылса (file://), сілтеме жұмыс істеуі үшін беттің ресми мекенжайы алынады. */
    const site = () => { const c = D.querySelector('link[rel="canonical"]'); return /^file:/.test(location.protocol) && c ? new URL("../", c.href).href : ROOT || new URL("../", location.href).href; };
    const linkBase = () => site() + PAGE;

    // ---------------------------------------------------------------- «Бөліс» терезесі
    /** dialog({ t, k, v, d, f }): сілтеме, QR-код, файл. */
    async function dialog(p) {
      await style(css);
      const id = uid(), opener = D.activeElement;
      const dlg = h("dialog.ws-dlg", { "aria-labelledby": id + "t" });
      const body = h("div.ws-share"), shut = btn("ico", "close", "", () => dlg.close(), { "aria-label": "Жабу" });
      dlg.append(h("header.ws-dh", null, h("h2", { id: id + "t" }, "Жұмысыңмен бөліс"), shut), body);
      D.body.append(dlg);
      dlg.addEventListener("close", () => { dlg.remove(); if (opener && opener.isConnected) opener.focus({ preventScroll: true }); });
      dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
      let P;
      try { P = project(p); } catch (e) {
        body.append(h("div.ws-fail", null, h("p", null, e.message), e.code === "big" ? h("p", null, "Жұмысты файл етіп жіберуге болады.") : null));
        if (e.code === "big") body.append(files(p));
        dlg.showModal();
        return dlg;
      }
      const name = h("input", { id: id + "n", type: "text", maxlength: MAX.title, autocomplete: "off", value: P.t || "" }), link = h("input.ws-link", { id: id + "l", type: "text", readonly: true, spellcheck: "false", onfocus: (e) => e.target.select() });
      const side = h("div.ws-side"), facts = h("p.ws-fact", { role: "status" }), how = h("div.ws-how");
      const say = h("span.sr-only", { role: "status" }), copy = btn("main", "copy", "Көшіру", async () => {
        let ok = true;
        try { await navigator.clipboard.writeText(link.value); } catch (e) { link.focus(); link.select(); try { ok = D.execCommand("copy"); } catch (x) { ok = false; } }
        copy.lastChild.textContent = ok ? "Көшірілді" : "Қолмен көшір";
        copy.firstChild.outerHTML = icon(ok ? "ok" : "copy");
        say.textContent = ok ? "Сілтеме көшірілді" : "Сілтеме белгіленіп тұр, қолмен көшір";
        setTimeout(() => { if (copy.isConnected) { copy.lastChild.textContent = "Көшіру"; copy.firstChild.outerHTML = icon("copy"); say.textContent = ""; } }, 2200);
      });
      const send = navigator.share ? btn("", "share", "Жіберу", () => navigator.share({ title: name.value || "AO17 жұмысы", url: link.value }).catch(() => {})) : null;
      const warn = secrets(P.f.concat([["атауы", P.t]]));
      body.append(
        side,
        h("div.ws-main", null,
          h("div.ws-field", null, h("label", { for: id + "n" }, "Жұмыстың атауы"), name, h("p.ws-hint", null, "Сілтемені ашқан адам осы атауды көреді. Аты-жөніңді жазбай-ақ қой.")),
          warn.length ? h("div.ws-warn", null, h("span", { html: icon("warn") }), h("div", null, h("b", null, "Жібермес бұрын қарап шық"), h("p", null, "Кодта жеке дерекке ұқсайтын жазу бар: ", warn.map((x, i) => [i ? ", " : "", `${x.what} `, h("code", null, x.text), ` (${x.file})`]), ". Сілтемесі бар адам оны көреді."))) : null,
          h("div.ws-field", null, h("label", { for: id + "l" }, "Сілтеме"), h("div.ws-row", null, link, copy, send), facts),
          files(P),
          h("details.ws-more", null, h("summary", null, "Бұл қалай жұмыс істейді?"), how),
          say));
      let turn = 0;
      async function draw() {
        const my = ++turn, now = Object.assign({}, P, { t: clean(name.value) }), code = await encode(now), t = tiny(now), short = t ? "2." + b64(t) : code;
        if (my !== turn) return;
        const long = `${linkBase()}#p=${code}`, best = long.length > ONE_MESSAGE && linkBase().length + 3 + short.length <= ONE_MESSAGE ? `${linkBase()}#p=${short}` : long;
        link.value = best;
        facts.textContent = best.length <= ONE_MESSAGE ? `${num(best.length)} таңба. Telegram-ның бір хабарламасына сыяды.` : `${num(best.length)} таңба. Telegram-ның бір хабарламасына ${num(ONE_MESSAGE)} таңба сыяды, сондықтан поштамен не файл етіп жіберген дұрыс.`;
        facts.classList.toggle("bad", best.length > ONE_MESSAGE);
        dlg.dataset.link = best;
        const zip = Math.round((code.length - 2) * 0.75);
        how.replaceChildren(
          h("ol.ws-steps", null, h("li", null, h("b", null, kb(P.size)), h("span", null, P.f.length > 1 ? `файлдарың (${P.f.length})` : "файлың")), h("li", null, h("b", null, kb(zip)), h("span", null, "қысқаннан кейін: қайталанған бөлік бір-ақ рет жазылады")), h("li", null, h("b", null, `${num(best.length)} таңба`), h("span", null, "сілтеменің ұзындығы"))),
          h("p", null, "Код сервер арқылы өтпейді. Ол мекенжайдың # белгісінен кейінгі бөлігінде тұр, ал браузер ол бөлікті ешқайда жібермейді. Сілтемені ашқан браузер кодты өзі жинап, бетті жаңадан салады."),
          h("p", null, "Кодты кейін өзгертсең, бұрынғы сілтеме бұрынғы күйінде қалады. Жаңа нұсқаға жаңа сілтеме керек."));
        try { await lib("qr"); } catch (e) { side.hidden = true; return; }
        if (my !== turn) return;
        const q = qrOf(now, linkBase());
        dlg.dataset.qr = q && q.text ? q.version : 0;
        if (q && q.text) {
          const card = h("div.ws-card", { html: qrSvg(q, "Жұмысқа апаратын QR-код") });
          qrFit(card.firstChild, q.n, q.small ? 264 : Math.min(315, innerWidth - 80), 0);
          side.replaceChildren(card, h("p.ws-cap", null, q.small ? "Код ұсақ болып шықты. Телефон оқуы үшін оны тақтаға үлкейт." : "Телефон камерасын кодқа бағытта. Бүкіл бет осы суреттің ішінде тұр."), btn(q.small ? "main" : "", "big", "Тақтаға үлкейту", () => board(q, now.t)));
        } else side.replaceChildren(h("div.ws-card.none", null, h("p", null, h("b", null, "QR-код шықпайды")), h("p", null, q ? `Код қысқанда да ${kb(q.bytes)} болып тұр. Мұндай QR-дың нүктелері тым ұсақ, телефон оны экраннан оқи алмайды. Сілтемені жібер.` : "Кодта QR-ға сыймайтын таңба бар. Сілтемені жібер.")));
      }
      let t0 = 0;
      name.addEventListener("input", () => { clearTimeout(t0); t0 = setTimeout(draw, 250); });
      await draw();
      dlg.showModal();
      copy.focus();
      return dlg;
    }
    /** Файл етіп алу: бір .html не бумасымен .zip. */
    function files(p) {
      const note = h("p.ws-hint", { role: "status" }), work = (what) => async (e) => {
        const b = e.currentTarget;
        b.setAttribute("aria-busy", "true");
        note.textContent = "Дайындалып жатыр…";
        try { await lib("site"); note.textContent = await root.AO17WebLabSite.download(p, what); } catch (x) { note.textContent = x.kz || "Файл жасалмады. Интернетті тексеріп, қайта басып көр."; }
        b.removeAttribute("aria-busy");
      };
      return h("div.ws-field", null, h("span.ws-lab", null, "Файл етіп алу"), h("div.ws-row.wrap", null, btn("", "save", "Бір .html файл", work("html")), btn("", "save", "Барлық файл, .zip", work("zip"))), note);
    }
    /** QR-кодты бүкіл экранға шығару: сынып телефонмен оқиды. */
    function board(q, title) {
      const dlg = h("dialog.ws-board", { "aria-label": "Үлкейтілген QR-код" }, h("div.ws-bq", { html: qrSvg(q, "Жұмысқа апаратын QR-код") }), h("div.ws-bt", null, h("p.ws-over", null, "Телефон камерасын бағытта"), h("h2", null, title || "Менің жұмысым"), h("p", null, "Бет телефонда бірден ашылады. Тіркелудің де, бағдарлама орнатудың да керегі жоқ."), btn("", "close", "Жабу", () => dlg.close())));
      const fit = () => { const wide = innerWidth > 760; qrFit(dlg.querySelector("svg.ws-qr"), q.n, wide ? Math.min(innerHeight - 48, innerWidth * 0.6) : Math.min(innerWidth - 24, innerHeight - 280), 0); };
      D.body.append(dlg);
      root.addEventListener("resize", fit);
      dlg.addEventListener("close", () => { root.removeEventListener("resize", fit); dlg.remove(); });
      dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
      dlg.showModal();
      fit();
      return dlg;
    }

    // ---------------------------------------------------------------- келген жұмысты көрсету
    /** Құмсалғыш ішінде бәрінен бұрын орындалады: бөтен бетте пароль өрісі жазылмайды. */
    const GUARD = `(api) => {
      const D = document, told = new WeakMap(), css = getComputedStyle, off = HTMLInputElement.prototype, set = (x, k, v) => { x[k] = v; };
      const lock = (x) => {
        if (!x || x.localName !== "input") return;
        const n = told.get(x) || 0;
        if (n > 40) { x.remove(); return; }
        told.set(x, n + 1);
        if (!x.disabled) set(x, "disabled", true);
        if (x.value) set(x, "value", "");
        if (x.placeholder !== "Пароль жазылмайды") set(x, "placeholder", "Пароль жазылмайды");
        x.title = "Бұл - біреудің оқу жұмысы. Мұнда пароль жазылмайды.";
        api.post({ t: "password" });
      };
      const scan = (r) => { if (r.nodeType !== 1 && r.nodeType !== 11) return; if (r.localName === "input" && r.type === "password") lock(r); if (r.querySelectorAll) r.querySelectorAll("input").forEach((x) => { if (x.type === "password") lock(x); }); };
      const watch = (r) => { new MutationObserver((L) => L.forEach((m) => { if (m.type === "attributes") { if (m.target.localName === "input" && m.target.type === "password" && !(m.target.disabled && m.attributeName === "disabled")) lock(m.target); } else m.addedNodes.forEach(scan); })).observe(r, { childList: true, subtree: true, attributes: true, attributeFilter: ["type", "disabled"] }); };
      watch(D);
      const at = Element.prototype.attachShadow;
      Element.prototype.attachShadow = function (o) { const s = at.call(this, o); watch(s); return s; };
      addEventListener("focusin", (e) => { const x = e.composedPath()[0]; if (x && x.localName === "input" && (x.type === "password" || (css(x).webkitTextSecurity || "none") !== "none")) { x.blur(); lock(x); } }, true);
    }`;
    let open = null;
    const bodyKids = () => [...D.body.children].filter((x) => !x.matches(".ws-view, script, style, dialog"));
    function closeView() {
      if (!open) return;
      open.stop();
      open = null;
      bodyKids().forEach((x) => { if (x.dataset.wsInert) { x.inert = false; delete x.dataset.wsInert; } });
      D.documentElement.classList.remove("ws-lock");
    }
    function shell(kids, title) {
      closeView();
      closeDoors();
      const el = h("div.ws-view", { role: "region", "aria-label": title }, kids), was = D.title;
      bodyKids().forEach((x) => { if (!x.inert) { x.inert = true; x.dataset.wsInert = "1"; } });
      D.documentElement.classList.add("ws-lock");
      D.body.append(el);
      open = { el, stop() { el.remove(); D.title = was; } };
      return open;
    }
    const seal = () => h("img.ws-seal", { src: ROOT + "assets/img/seal.svg", alt: "", width: 40, height: 40 });
    /** Сілтемені ашып, жұмысты бүкіл терезеге шығарады. */
    async function view(text) {
      await style(css);
      let P;
      try { P = decode(text); } catch (e) { return broken(e, text); }
      const name = P.t || "Атауы жоқ жұмыс", mode = viewOf(P);
      const stage = h("div.ws-stage"), codeBox = h("div.ws-code", { hidden: true }), hint = h("p.ws-toast", { role: "status", hidden: true });
      const line = h("p.ws-by", null, "AO17 «Код алаңында» жасалған. ", h("span", null, "Пароль мен жеке дерек жазба."));
      const codeB = btn("", "code", "Кодын көру", () => toggle(), { "aria-pressed": "false" }), mineB = btn("main", "mine", "Өзіме көшіру", () => copyMine());
      const O = shell([
        h("header.ws-bar", null, h("a.ws-home", { href: ROOT + "index.html", "aria-label": "AO17 басты беті" }, seal()), h("div.ws-who", null, h("h1", null, h("span.ws-tag", null, "Оқу жұмысы"), " ", h("span.ws-name", { title: name }, `«${name}»`)), line), h("div.ws-acts", null, codeB, mineB)),
        h("main.ws-body", null, codeBox, stage), hint,
      ], `Ортақ жұмыс: ${name}`);
      D.title = `«${name}» - AO17 «Код алаңында» жасалған жұмыс`;
      let t0 = 0;
      const tip = (s) => { hint.textContent = s; hint.hidden = false; clearTimeout(t0); t0 = setTimeout(() => { hint.hidden = true; }, 6000); };
      // --- нәтиже
      const wait = h("p.ws-wait", null, "Жұмыс ашылып жатыр…"), con = mode === "page" ? null : consoleBox();
      stage.append(wait);
      let F = null;
      if (mode === "table") {
        stage.classList.add("is-table");
        sqlRun(P.f.filter(([n]) => extOf(n) === "sql").map((x) => x[1]).join("\n"), P.d).then((r) => { wait.remove(); stage.append(sets(r)); }, () => { wait.textContent = "Бұл жұмыс курстың дерекқорына сүйенеді. Нәтижесін көру үшін аккаунтыңа кіріп, сілтемені қайта аш. Кодын қазір де көре аласың."; toggle(true); });
      } else {
        const box = mode === "console" ? h("div.ws-hush", { "aria-hidden": "true" }) : h("div.ws-page");
        stage.append(box);
        if (con) { stage.classList.add("is-" + mode); stage.append(con.el); }
        F = run(box, P.f, { kind: P.k, db: P.d, title: `«${name}» беті`, inject: GUARD, hidden: mode === "console", w: mode === "console" ? 1024 : 0, h: mode === "console" ? 768 : 0, scheme: "light" });
        F.on((m) => { if (m && m.t === "password" && !line.classList.contains("alert")) { line.classList.add("alert"); line.replaceChildren(h("span", { html: icon("warn") }), "Бетте пароль өрісі бар еді, ол өшірілді. Бұл - оқу жұмысы, мұнда ешқандай пароль жазба."); } });
        F.sys((m) => {
          if (m.t === "ready" || m.t === "dead") { wait.remove(); stage.dataset.ready = "1"; }
          if (m.t === "built" && m.errors.length) { wait.remove(); if (con) m.errors.forEach((e) => con.add({ k: "err", p: [["", `${e.f}:${e.l} ${e.msg}`]] })); else tip(`Кодта қате бар: ${m.errors[0].f}, ${m.errors[0].l}-жол.`); }
          if (m.t === "log") for (const x of Array.isArray(m.l) ? m.l : []) { if (con) con.add(x); if (x && x.k === "note" && !con) tip(String((x.p || []).map((y) => y[1]).join("")).replace("Құмсалғышта", "Ортақ жұмыста").slice(0, 220)); }
          if (m.t === "clear" && con) con.clear();
          if (m.t === "dead") tip("Беттегі код тым ұзақ істеді, сондықтан тоқтатылды.");
          if (m.t === "gone") tip("Бет басқа сайтқа өтпек болды. Ортақ жұмыс сыртқа шықпайды, сондықтан қайта ашылды.");
          if (m.t === "sent") tip("Форма ешқайда жіберілмейді: бұл - оқу жұмысы.");
          if (m.t === "fail") { wait.textContent = "Жұмысты ашатын бөлік жүктелмеді. Интернетті тексеріп, бетті жаңарт."; }
        });
      }
      const stop = O.stop;
      O.stop = () => { if (F) F.destroy(); stop(); };
      // --- код
      let drawn = false;
      async function toggle(on = codeBox.hidden) {
        codeBox.hidden = !on;
        O.el.classList.toggle("has-code", on);
        codeB.setAttribute("aria-pressed", String(on));
        codeB.lastChild.textContent = on ? "Кодты жабу" : "Кодын көру";
        if (!on || drawn) return;
        drawn = true;
        await showCode(codeBox, P.f);
      }
      // --- өзіне көшіру
      function copyMine() {
        let r;
        try { r = toAlan(P); } catch (e) { tip("Сақталмады: браузердің жады толы не жабық."); return; }
        const go = (e) => { if (/\/alan\.html$/.test(location.pathname)) { e.preventDefault(); history.replaceState(null, "", "#" + r.kind); location.reload(); } };
        const dlg = h("dialog.ws-dlg.small", { "aria-labelledby": "ws-mine" }, h("header.ws-dh", null, h("h2", { id: "ws-mine" }, "Көшірме дайын"), btn("ico", "close", "", () => dlg.close(), { "aria-label": "Жабу" })), h("div.ws-pad", null, h("p", null, `«${name}» осы құрылғыдағы «Код алаңына» қойылды. Енді оны өзгертіп, өз нұсқаңды жасай аласың. Түпнұсқасы өзгермейді.`), r.kept ? h("p", null, `Алаңда тұрған жобаң да орнында: «${r.kept}» деген атпен «Менің сайтым» жинағына сақталды.`) : null, h("p.ws-hint", null, "Код алаңы аккаунтпен ашылады. Аккаунтың болмаса, тегін тіркел: көшірме осы браузерде күтіп тұрады."), h("div.ws-row.wrap", null, h("a.ws-btn.main", { href: `${ROOT}${ALAN}#${r.kind}`, onclick: go }, "Код алаңын ашу"), btn("", "", "Осында қалу", () => dlg.close()))));
        D.body.append(dlg);
        dlg.addEventListener("close", () => dlg.remove());
        dlg.showModal();
      }
      return O;
    }
    /** Код терезесі: файл қойындылары, бояулы мәтін. «Рентген» қабығы жүктелмесе, жай мәтін шығады. */
    async function showCode(box, files) {
      box.replaceChildren(h("p.ws-wait", null, "Код ашылып жатыр…"));
      try {
        await Promise.all([lib("wx"), style("assets/css/ao-wx.css")]);
        await root.AO17WX.libs("lezer");
        box.replaceChildren();
        root.AO17WX.code(box, files.map(([n, c]) => ({ n, s: c })), { label: "Жұмыстың коды" });
      } catch (e) {
        box.replaceChildren(...files.map(([n, c]) => h("section", null, h("h2", null, n), h("pre", { tabindex: 0 }, h("code", null, c)))));
      }
    }
    // ---------------------------------------------------------------- сақтау: «Код алаңында» әр түрден бір жоба (pg:webdev:alan-<түрі>), көшірмелер pg:webdev:zh-<атауы>
    const alanKind = (k) => (/^(ts|react|sql)$/.test(k) ? k : "web");
    const read = (k) => { try { const v = JSON.parse(localStorage.getItem(k)); return v && typeof v === "object" && !Array.isArray(v) ? v : null; } catch (e) { return null; } };
    /** Сақталған жазбадан файлдар: @db сияқты қызметтік кілттер алынбайды. */
    const filesIn = (d) => Object.entries(d || {}).filter(([n, c]) => FILE.test(n) && typeof c === "string");
    const sameFiles = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());
    const pack1 = (P) => JSON.stringify(Object.assign(Object.fromEntries(P.f), P.d ? { "@db": P.d } : {}));
    const copies = () => Object.keys(localStorage).filter((k) => k.startsWith(KEY + "zh-"));
    /** Жұмыстың көшірмесін «Менің сайтым» жинағына сақтайды, id қайтарады. Дәл сондай көшірме бар болса, соны береді. */
    function keep(P) {
      const same = copies().find((k) => sameFiles(filesIn(read(k)), P.f));
      let id = same ? same.slice(KEY.length) : "";
      if (!id) {
        const slug = "zh-" + (translit(P.t).slice(0, 30).replace(/-$/, "") || alanKind(P.k));
        let n = 1;
        for (id = slug; localStorage.getItem(KEY + id) !== null;) id = `${slug}-${++n}`;
        localStorage.setItem(KEY + id, pack1(P));
      }
      if (P.t) { const r = read(SITE) || {}; r.t = Object.assign({}, r.t, { [id]: P.t }); localStorage.setItem(SITE, JSON.stringify(r)); }
      return id;
    }
    /** Жобаны «Код алаңына» қояды. Ондағы бұрынғы жоба өшпейді: көшірмесі жинаққа түседі, соның атауы қайтады. */
    function toAlan(P) {
      const k = alanKind(P.k), key = `${KEY}alan-${k}`, was = read(key), old = filesIn(was);
      let kept = "";
      if (old.length && !sameFiles(old, P.f)) { const o = { t: titleOf(old) || "Бұрынғы жоба", k, d: typeof was["@db"] === "string" ? was["@db"] : "", f: old }; keep(o); kept = o.t; }
      localStorage.setItem(key, pack1(P));
      localStorage.setItem(KEY + "alan", JSON.stringify({ kind: k }));
      return { kind: k, kept };
    }
    /** Ашылмаған сілтеме: не болғаны, не істеу керегі, қайта қоятын өріс. */
    function broken(e, text) {
      const O = shell([
        h("header.ws-bar", null, h("a.ws-home", { href: ROOT + "index.html", "aria-label": "AO17 басты беті" }, seal()), h("div.ws-who", null, h("h1", null, "Жұмыс ашылмады"), h("p.ws-by", null, "AO17 «Код алаңы»"))),
        h("main.ws-body.is-broken", null, h("div.ws-torn", null, h("div.ws-tear", { "aria-hidden": "true" }), h("h2", null, { cut: "Сілтеме жартылай келді", data: "Сілтеме бұзылған", version: "Сілтеме жаңа нұсқада жасалған", big: "Жұмыс тым үлкен", empty: "Сілтеме бос" }[e.code] || "Бұл жобаға ұқсамайды"), h("p", null, e.message || E.data), paste("Сілтемені осында толық қойып көр"), h("p.ws-hint", null, `Қазіргі сілтеменің # белгісінен кейін ${num((find(text) || { s: "" }).s.length)} таңба бар. Жұмыс иесінде сілтеменің ұзындығы көрсетіліп тұрады, соны салыстыр.`))),
      ], "Жұмыс ашылмады");
      D.title = "Жұмыс ашылмады - AO17";
      return O;
    }
    /** Сілтемені қолмен қоятын өріс. */
    function paste(label) {
      const id = uid(), x = h("textarea", { id, rows: 3, spellcheck: "false", autocapitalize: "off", autocomplete: "off", placeholder: `${linkBase()}#p=1.…` }), out = h("p.ws-hint.bad", { role: "alert" });
      const go = () => { try { decode(x.value); } catch (e) { out.textContent = e.message; return; } const f = find(x.value), hash = `#${f.q}=${f.s}`; if (location.hash === hash) view(hash); else location.hash = hash; };
      x.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); go(); } });
      return h("div.ws-field.ws-paste", null, h("label", { for: id }, label), x, out, btn("main", "page", "Жұмысты ашу", go));
    }

    // ---------------------------------------------------------------- басталуы
    const here = () => /^#[pP]=/.test(location.hash) || /[&]p=[12]\./.test(location.hash);
    function start() {
      if (here()) view(location.hash);
      root.addEventListener("hashchange", () => { if (here()) view(location.hash); else closeView(); });
      const box = D.querySelector("[data-ws-paste]");
      if (box) style(css).then(() => box.replaceChildren(paste("Жұмыстың сілтемесі")));
    }
    if (D.readyState === "loading") D.addEventListener("DOMContentLoaded", start); else setTimeout(start, 0);
    return { run, view, closeView, dialog, board, qrOf, qrSvg, qrFit, linkBase, keep, toAlan, alanKind, read, filesIn, lib, script, style, needs, norm, sqlRun, sets, consoleBox, grid, viewOf, showCode, paste, h, icon, btn, num, kb, uid, calm, toast, closeDoors, ROOT, KEY, SITE, PAGE, ALAN, QR_MAX, QR_BIG, ONE_MESSAGE, GUARD };
  }

  // ---------------------------------------------------------------- латынша атау: бума мен сілтемеге (Ауыл мерекесі -> auyl-merekesi)
  const LAT = { а: "a", ә: "a", б: "b", в: "v", г: "g", ғ: "g", д: "d", е: "e", ё: "e", ж: "zh", з: "z", и: "i", й: "i", к: "k", қ: "q", л: "l", м: "m", н: "n", ң: "n", о: "o", ө: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ұ: "u", ү: "u", ф: "f", х: "h", һ: "h", ц: "ts", ч: "ch", ш: "sh", щ: "sh", ъ: "", ы: "y", і: "i", ь: "", э: "e", ю: "yu", я: "ya" };
  const translit = (s) => [...String(s || "").toLowerCase()].map((c) => (c in LAT ? LAT[c] : /[a-z0-9]/.test(c) ? c : "-")).join("").replace(/-+/g, "-").replace(/^-|-$/g, "").slice(0, 40).replace(/-$/, "");
  return Object.assign({ MAX, E, bytes, words, b64, unb64, b41, unb41, crc32, inflate, deflate, pack, project, kindOf, titleOf, clean, extOf, encode, encodeSync, squeeze, stretch, tiny, untiny, find, decode, DICT }, typeof document !== "undefined" ? browser() : {});
});
