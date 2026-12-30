/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
// «Код алаңы» (webdev/alan.html): тапсырмасыз еркін жоба. Үлгілер, файл қосу мен өшіру, осы құрылғыда сақтау, .html не .zip етіп жүктеу.
// Зертхананың өзі - ao-weblab.js: mount(). Жоба pg:webdev:alan-<түрі> кілтінде тұрады, бұлтқа көшірілмейді.
(() => {
  "use strict";
  const X = window.AO17WebLab, U = X._, { el, esc, button, extOf } = U;

  const KINDS = [
    { id: "web", t: "Веб-бет", s: "HTML, CSS, JavaScript", view: "both", add: "about.html", ext: ["html", "css", "js", "json", "svg", "txt"] },
    { id: "ts", t: "TypeScript", s: "типтері тексеріледі", view: "console", add: "utils.ts", ext: ["ts", "js", "json", "html", "css"] },
    { id: "react", t: "React", s: "компоненттер, JSX", view: "both", add: "Card.jsx", ext: ["jsx", "tsx", "js", "ts", "css", "json"] },
    { id: "sql", t: "SQL", s: "SQLite дерекқоры", view: "", add: "", ext: ["sql"] },
  ];
  const START = {
    web: [["index.html", `<!DOCTYPE html>
<html lang="kk">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Су күнделігі</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <main>
    <h1>Бүгін қанша су іштің?</h1>
    <p><output id="n">0</output> / 8 стақан</p>
    <progress id="bar" value="0" max="8"></progress>
    <button id="less">Азайту</button>
    <button id="more">Тағы бір стақан</button>
  </main>
  <script src="script.js"></script>
</body>
</html>
`], ["style.css", `body {
  margin: 0;
  font-family: system-ui, sans-serif;
  background: #eef6f7;
  color: #16343a;
}

main {
  max-width: 340px;
  margin: 32px auto;
  padding: 24px;
  border-radius: 16px;
  background: white;
  text-align: center;
}

h1 {
  font-size: 24px;
}

output {
  font-size: 40px;
  font-weight: 700;
}

progress {
  width: 100%;
  margin-bottom: 16px;
  accent-color: #1f7a8c;
}

button {
  padding: 12px 16px;
  border: 0;
  border-radius: 10px;
  background: #1f7a8c;
  color: white;
  font-size: 16px;
}

#less {
  background: #5c7075;
}
`], ["script.js", `const n = document.querySelector("#n");
const bar = document.querySelector("#bar");
let glasses = Number(localStorage.getItem("glasses")) || 0;

function show() {
  n.textContent = glasses;
  bar.value = glasses;
  localStorage.setItem("glasses", glasses);
}

document.querySelector("#more").addEventListener("click", () => {
  glasses = Math.min(8, glasses + 1);
  show();
  console.log("Ішілген стақан:", glasses);
});

document.querySelector("#less").addEventListener("click", () => {
  glasses = Math.max(0, glasses - 1);
  show();
});

show();
`]],
    ts: [["main.ts", `import { average, type Mark } from "./marks";

const marks: Mark[] = [
  { subject: "Алгебра", points: 82 },
  { subject: "Физика", points: 74 },
  { subject: "Информатика", points: 95 },
];

const best = marks.reduce((a, b) => (a.points > b.points ? a : b));

console.log("Орташа ұпай:", average(marks).toFixed(1));
console.log("Ең жоғары ұпай:", best.subject, best.points);

// Мына жолды ашсаң, TypeScript қатені код орындалмай тұрып көрсетеді:
// marks.push({ subject: "Химия", points: "сексен" });
`], ["marks.ts", `export type Mark = {
  subject: string;
  points: number;
};

export function average(list: Mark[]): number {
  if (list.length === 0) return 0;
  const sum = list.reduce((total, mark) => total + mark.points, 0);
  return sum / list.length;
}
`]],
    react: [["App.jsx", `import { useState } from "react";
import Task from "./Task.jsx";
import "./style.css";

const start = [
  { id: 1, text: "Дәптер алу", done: true },
  { id: 2, text: "Эссенің жоспарын жазу", done: false },
];

export default function App() {
  const [tasks, setTasks] = useState(start);
  const [text, setText] = useState("");
  const left = tasks.filter((task) => !task.done).length;

  function add(event) {
    event.preventDefault();
    if (text.trim() === "") return;
    setTasks([...tasks, { id: Date.now(), text: text.trim(), done: false }]);
    setText("");
  }

  function toggle(id) {
    setTasks(tasks.map((task) => (task.id === id ? { ...task, done: !task.done } : task)));
  }

  return (
    <main>
      <h1>Бүгінгі істер</h1>
      <p>Қалғаны: {left}</p>
      <ul>
        {tasks.map((task) => (
          <Task key={task.id} task={task} onToggle={() => toggle(task.id)} />
        ))}
      </ul>
      <form onSubmit={add}>
        <input value={text} onChange={(event) => setText(event.target.value)} aria-label="Жаңа іс" />
        <button>Қосу</button>
      </form>
    </main>
  );
}
`], ["Task.jsx", `export default function Task({ task, onToggle }) {
  return (
    <li>
      <label className={task.done ? "done" : ""}>
        <input type="checkbox" checked={task.done} onChange={onToggle} />
        {task.text}
      </label>
    </li>
  );
}
`], ["style.css", `body {
  margin: 0;
  font-family: system-ui, sans-serif;
  color: #2b2333;
}

main {
  max-width: 360px;
  margin: 0 auto;
  padding: 24px;
}

ul {
  padding: 0;
  list-style: none;
}

label {
  display: flex;
  gap: 8px;
  padding: 10px 0;
}

.done {
  color: #6d6478;
  text-decoration: line-through;
}

form {
  display: flex;
  gap: 8px;
}

form input {
  flex: 1;
  min-width: 0;
  padding: 10px;
  font-size: 16px;
}

button {
  padding: 10px 16px;
  border: 0;
  border-radius: 8px;
  background: #5b3a8c;
  color: white;
  font-size: 16px;
}
`]],
    sql: [["query.sql", `-- Кестені өзің құрасың, толтырасың, содан кейін сұрайсың.
CREATE TABLE clubs (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  day TEXT NOT NULL,
  members INTEGER NOT NULL
);

INSERT INTO clubs (name, day, members) VALUES
  ('Робототехника', 'дүйсенбі', 14),
  ('Шахмат', 'сәрсенбі', 9),
  ('Домбыра', 'сәрсенбі', 17),
  ('Фото', 'жұма', 6);

SELECT day, COUNT(*) AS clubs, SUM(members) AS members
FROM clubs
GROUP BY day
ORDER BY members DESC;
`]],
  };
  const DB = { bos: "Бос дерекқор", duken: "Дүкен", kitaphana: "Кітапхана", sapar: "Сапар" };
  const kindOf = (id) => KINDS.find((k) => k.id === id) || KINDS[0];
  const starter = (id) => START[id].map(([n, s]) => ({ n, s, c: s }));

  // ---------- Жүктеп алу ----------
  const te = new TextEncoder();
  const CRC = (() => { const t = new Uint32Array(256); for (let i = 0; i < 256; i++) { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[i] = c >>> 0; } return (b) => { let c = 0xffffffff; for (const x of b) c = t[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }; })();
  /** Қысылмаған .zip: файлдар аз әрі шағын, сондықтан қосымша кітапхана керек емес. */
  function zip(files) {
    const now = new Date(), time = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1), date = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
    const out = [], dir = [];
    let at = 0;
    const head = (sig, list) => { const b = new Uint8Array(list.reduce((n, [s]) => n + s, 4)), v = new DataView(b.buffer); v.setUint32(0, sig, true); let i = 4; for (const [s, x] of list) { if (s === 2) v.setUint16(i, x, true); else v.setUint32(i, x, true); i += s; } return b; };
    for (const f of files) {
      const name = te.encode(f.n), body = te.encode(f.c), crc = CRC(body), same = [[2, 20], [2, 0x0800], [2, 0], [2, time], [2, date], [4, crc], [4, body.length], [4, body.length], [2, name.length], [2, 0]];
      const h = head(0x04034b50, same);
      dir.push(head(0x02014b50, [[2, 20], ...same, [2, 0], [2, 0], [2, 0], [4, 0], [4, at]]), name);
      out.push(h, name, body);
      at += h.length + name.length + body.length;
    }
    const size = dir.reduce((n, b) => n + b.length, 0);
    return new Blob([...out, ...dir, head(0x06054b50, [[2, 0], [2, 0], [2, files.length], [2, files.length], [4, size], [4, at], [2, 0]])], { type: "application/zip" });
  }
  const dataUrl = (t, type) => `data:${type};charset=utf-8,${encodeURIComponent(t)}`;
  /** Жобаның бәрі бір .html ішінде: стиль, скрипт, модуль, сурет ішіне салынады, интернетсіз де ашылады. */
  function single(files, kind) {
    const B = window.AO17WebLabBuild, F = Object.fromEntries(files.map((f) => [f.n, f.c])), names = Object.keys(F), react = kind === "react", made = {};
    const pick = (from, s) => { const p = B.join(from, s); return [p, ...[".js", ".jsx", ".ts", ".tsx", ".json", ".css"].map((x) => p + x)].find((x) => x in F); };
    const styles = [];
    const shim = (n) => { const g = { react: "React", "react/jsx-runtime": "jsx", "react-dom": "dom", "react-dom/client": "client" }[n], m = `const m = self.AO17RE.${g}; export default m;`; const keys = { react: "useState,useEffect,useRef,useMemo,useCallback,useReducer,useContext,createContext,useId,useTransition,useDeferredValue,useLayoutEffect,Fragment,StrictMode,Suspense,lazy,memo,Children,cloneElement,createElement,Component,createRef,forwardRef,isValidElement,startTransition,use,useActionState,useOptimistic,useSyncExternalStore", "react/jsx-runtime": "jsx,jsxs,Fragment", "react-dom": "createPortal,flushSync", "react-dom/client": "createRoot,hydrateRoot" }[n]; return dataUrl(`${m} export const { ${keys} } = m;`, "text/javascript"); };
    const url = (f, path) => {
      if (made[f]) return made[f];
      if (path.includes(f)) throw new Error("Модульдер бірін-бірі айналып импорттап тұр, сондықтан бір файлға жиналмайды. ZIP нұсқасын ал.");
      const e = extOf(f);
      if (e === "json") return (made[f] = dataUrl("export default " + F[f], "text/javascript"));
      if (e === "css") { styles.push(f); return (made[f] = dataUrl("export default {}", "text/javascript")); }
      if (e === "svg") return (made[f] = dataUrl(`export default ${JSON.stringify(dataUrl(F[f], "image/svg+xml"))}`, "text/javascript"));
      return (made[f] = dataUrl(module(F[f], f, [...path, f]), "text/javascript"));
    };
    const module = (code, f, path) => {
      const w = B.weave(code, f, []);
      let s = w.src;
      [...w.imports].reverse().forEach((im) => { if (im.type || im.dyn) return; const to = /^[./]/.test(im.s) ? pick(f, im.s) : null; if (to) s = s.slice(0, im.from) + JSON.stringify(url(to, path)) + s.slice(im.to); });
      const r = B.strip(s, f, react);
      if (r.err) throw new Error(`${f}, ${r.err.l}-жол: ${r.err.msg}`);
      return r.code.replace(/(["'])(?:wd-mod:)?(react(?:-dom)?(?:\/(?:client|jsx-runtime|jsx-dev-runtime))?)\1/g, (m, q, n) => (/^(react|react-dom|react-dom\/client|react\/jsx-runtime)$/.test(n) ? JSON.stringify(shim(n)) : m));
    };
    const safe = (c) => c.replace(/<\/(script|style)/gi, "<\\/$1");
    const css = (f) => F[f].replace(/@import\s+(?:url\()?["']?([^"')\s;]+)["']?\)?[^;]*;/gi, (m, u) => { const p = B.join(f, u); return p in F && p !== f ? css(p) : ""; }).replace(/url\(\s*["']?([^"')]+)["']?\s*\)/gi, (m, u) => { const p = B.join(f, u); return p in F ? `url("${dataUrl(F[p], "image/svg+xml")}")` : m; });
    const page = "index.html" in F ? "index.html" : names.find((n) => extOf(n) === "html");
    if (!page) {   // TypeScript не React: бетін өзіміз жасаймыз
      const main = ["main", "index", "App", "script"].map((b) => names.find((n) => new RegExp(`^(?:src/)?${b}\\.[jt]sx?$`).test(n))).find(Boolean) || names.find((n) => B.isCode(n));
      const boot = react && !/(?:main|index)\.[jt]sx?$/.test(main) ? `import App from ${JSON.stringify(url(main, []))};\nimport { createRoot } from ${JSON.stringify(shim("react-dom/client"))};\nimport { jsx } from ${JSON.stringify(shim("react/jsx-runtime"))};\ncreateRoot(document.getElementById("root")).render(jsx(App, {}));` : module(F[main], main, [main]);
      const own = names.filter((n) => extOf(n) === "css" && (react ? styles.includes(n) : true)), note = react ? "" : "\n  <p>Нәтижесі консольде: F12 басып, Console бөлімін аш.</p>";
      return `<!DOCTYPE html>\n<html lang="kk">\n<head>\n  <meta charset="utf-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1">\n  <title>${react ? "React жобасы" : "TypeScript жобасы"}</title>\n${own.map((n) => `  <style>\n${css(n)}  </style>\n`).join("")}</head>\n<body>${note}\n  <div id="root"></div>\n${react ? `  <script>${safe(window.AO17_REACT_SRC)}</script>\n` : ""}  <script type="module">\n${safe(boot)}\n  </script>\n</body>\n</html>\n`;
    }
    const h = F[page], T = B.scan(h), cut = [];
    T.forEach((t) => {
      if (t.close) return;
      const at = (n) => (t.attrs.find((a) => a.n === n) || {}).v, end = () => { const e = h.indexOf(">", t.ce); return e < 0 ? h.length : e + 1; };
      if (t.n === "link" && /\bstylesheet\b/i.test(at("rel") || "") && at("href")) { const f = B.join(page, at("href")); if (f in F) cut.push([t.s, t.e, `<style>\n${css(f)}</style>`]); }
      if (t.n === "script" && /^(|module|text\/javascript)$/i.test(at("type") || "")) {
        const src = at("src"), f = src && pick(page, src), mod = /module/i.test(at("type") || "") || (f && /\.tsx?$/.test(f));
        if (src && !f) return;
        const code = f ? F[f] : h.slice(t.cs, t.ce), body = mod ? module(code, f || page + ".js", [f]) : code;
        if (f && !mod && at("defer") !== undefined) { cut.push([t.s, end(), `<script type="module">\n${safe(body)}</script>`]); return; }
        if (f || mod) cut.push([t.s, end(), `<script${mod ? ' type="module"' : ""}>\n${safe(body)}</script>`]);
      }
      if (/^(img|source)$/.test(t.n)) { const a = t.attrs.find((x) => x.n === "src"), f = a && B.join(page, a.v); if (f && f in F && extOf(f) === "svg") cut.push([a.s, a.e, `src="${dataUrl(F[f], "image/svg+xml").replace(/"/g, "&quot;")}"`]); }
    });
    return cut.sort((a, b) => b[0] - a[0]).reduce((s, [a, b, x]) => s.slice(0, a) + x + s.slice(b), h);
  }
  /** React пен TypeScript жобасы компьютерде Vite арқылы жалғасады: керек баптау файлдары бірге беріледі. */
  function project(files, kind) {
    const list = files.map((f) => ({ n: f.n, c: f.c }));
    if (kind === "web" || kind === "sql" || list.some((f) => f.n === "package.json")) return list;
    const react = kind === "react", has = (re) => list.find((f) => re.test(f.n)), main = has(/^(?:main|index)\.[jt]sx?$/), ts = list.some((f) => /\.tsx?$/.test(f.n)), out = list.map((f) => (f.n === "index.html" ? f : { n: "src/" + f.n, c: f.c }));
    const app = has(/^App\.[jt]sx?$/) || list.find((f) => /export\s+default/.test(f.c)) || list[0];
    if (react && !main) out.push({ n: "src/main.jsx", c: `import { createRoot } from "react-dom/client";\nimport App from "./${app.n}";\n\ncreateRoot(document.getElementById("root")).render(<App />);\n` });
    if (!has(/^index\.html$/)) out.push({ n: "index.html", c: `<!DOCTYPE html>\n<html lang="kk">\n<head>\n  <meta charset="utf-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1">\n  <title>Менің жобам</title>\n</head>\n<body>\n  <div id="root"></div>\n  <script type="module" src="/src/${react && !main ? "main.jsx" : (main || app).n}"></script>\n</body>\n</html>\n` });
    out.push({ n: "package.json", c: JSON.stringify({ name: "menin-zhobam", private: true, version: "1.0.0", type: "module", scripts: { dev: "vite", build: "vite build" }, ...(react ? { dependencies: { react: "^19.3.1", "react-dom": "^19.3.1" } } : {}), devDependencies: { ...(react ? { "@vitejs/plugin-react": "^6.4.0" } : {}), vite: "^8.4.6" } }, null, 2) + "\n" });
    if (react) out.push({ n: "vite.config.js", c: `import { defineConfig } from "vite";\nimport react from "@vitejs/plugin-react";\n\nexport default defineConfig({ plugins: [react()] });\n` });
    out.push({ n: "OQY.txt", c: `Жобаны компьютерде ашу:\n1. Node.js орнат (nodejs.org).\n2. Осы бумада терминал ашып, npm install деп жаз.\n3. npm run dev деп жаз да, шыққан мекенжайды браузерде аш.\n${ts ? "Файлдардың типін редактордың өзі (мысалы, VS Code) тексеріп тұрады.\n" : ""}` });
    return out;
  }
  function save(blob, name) { const a = el("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); }

  // ---------- Беті ----------
  let L = null, host = null, kind = null, base = "bos";
  const LAST = "alan";
  const files = () => L.files.map((f) => ({ n: f.n, c: f.c }));
  function draw(id, given) {
    kind = kindOf(id);
    if (L) { L.keep(); L.stop(); }
    const saved = !given && U.loadDraft("alan-" + kind.id), first = starter(kind.id);
    const list = given ? given.map((f) => ({ n: f.n, s: f.s ?? f.c, c: f.c ?? f.s })) : saved && Object.keys(saved).some((k) => k !== "@db") ? Object.keys(saved).filter((k) => k !== "@db").map((n) => ({ n, c: saved[n], s: (first.find((f) => f.n === n) || { s: saved[n] }).s })) : first;
    base = kind.id === "sql" ? (saved && saved["@db"]) || "bos" : "";
    host.innerHTML = "";
    const kinds = el("div", "wdl-kinds"), tools = el("div", "wdl-files"), box = el("div");
    kinds.setAttribute("role", "group");
    kinds.setAttribute("aria-label", "Жобаның түрі");
    KINDS.forEach((k) => { const b = el("button", "", `${esc(k.t)}<small>${esc(k.s)}</small>`); b.type = "button"; b.setAttribute("aria-pressed", String(k === kind)); b.addEventListener("click", () => { if (k === kind) return; U.saveDraft(LAST, { kind: k.id }); draw(k.id); host.querySelector('.wdl-kinds [aria-pressed="true"]').focus(); }); kinds.append(b); });
    host.append(kinds, box, tools);
    L = X.mount(box, { id: "alan-" + kind.id, mode: "free", kind: kind.id, view: kind.view, title: "Код алаңы: " + kind.t, files: list, db: base, save: true, starter: first });
    if (given) { L.touched = true; L.keep(); }
    L.extra = () => (kind.id === "sql" ? { "@db": base } : {});
    L.onreset = () => { L.files = starter(kind.id).map((f) => ({ ...f, l: extOf(f.n), ro: false })); };
    bar(tools);
    return L;
  }
  const NAME = /^(?!.*\.\.)(?!.*\/\/)[\w-][\w\-./]{0,79}$/;
  function bar(tools) {
    tools.innerHTML = "";
    const say = (s) => { let p = tools.querySelector(".bad"); if (!p) { p = el("p", "bad"); p.setAttribute("role", "alert"); tools.append(p); } p.textContent = s; };
    const wrong = (n, but) => (!NAME.test(n) ? "Файл атында латын әріпі, сан, нүкте, сызықша ғана болады, мысалы: " + (kind.add || "query.sql") : !kind.ext.includes(extOf(n)) ? `Бұл жобаға мына файлдар қосылады: ${kind.ext.map((x) => "." + x).join(", ")}` : L.files.some((f) => f !== but && f.n.toLowerCase() === n.toLowerCase()) ? "Мұндай атпен файл бар" : L.files.length >= 30 && !but ? "Бір жобада 30 файлға дейін болады" : "");
    const form = (label, value, ok, done) => {
      tools.innerHTML = "";
      const f = el("form"), i = el("input"), a = button("wdl-b check", "", ok), b = button("wdl-b quiet", "", "Болдырмау");
      a.type = "submit";
      i.value = value;
      i.setAttribute("aria-label", label);
      Object.assign(i, { spellcheck: false, autocapitalize: "off", autocomplete: "off", maxLength: 80 });
      f.addEventListener("submit", (e) => { e.preventDefault(); const n = i.value.trim().replace(/^\.?\//, ""), m = wrong(n, done.but); if (m) { say(m); i.focus(); return; } done(n); bar(tools); });
      b.addEventListener("click", () => bar(tools));
      f.append(i, a, b);
      tools.append(f);
      i.focus();
      i.setSelectionRange(0, Math.max(0, value.lastIndexOf(".")));
    };
    const changed = (i) => { L.cur = i; L.touched = true; L.redraw(); L.keep(); L.run("auto"); };
    if (kind.id !== "sql") {
      const add = button("wdl-b quiet", "", "+ Файл"), ren = button("wdl-b quiet", "edit", "Атын өзгерту"), del = button("wdl-b quiet", "", "Файлды өшіру");
      add.addEventListener("click", () => form("Жаңа файлдың аты", kind.add, "Қосу", (n) => { const x = extOf(n), s = x === "html" ? '<!DOCTYPE html>\n<html lang="kk">\n<head>\n  <meta charset="utf-8">\n  <title>Жаңа бет</title>\n</head>\n<body>\n  <h1>Жаңа бет</h1>\n</body>\n</html>\n' : /^[jt]sx$/.test(x) ? `export default function ${(n.split("/").pop().replace(/\.\w+$/, "").replace(/[^A-Za-z0-9]/g, "") || "Block").replace(/^./, (c) => c.toUpperCase())}() {\n  return <p>Жаңа компонент</p>;\n}\n` : x === "json" ? "[]\n" : ""; L.files.push({ n, l: x, s, c: s, ro: false }); changed(L.files.length - 1); L.edit(() => L.ed.focus()); }));
      ren.addEventListener("click", () => { const f = L.files[L.cur], done = (n) => { f.n = n; f.l = extOf(n); changed(L.cur); }; done.but = f; form("Файлдың жаңа аты", f.n, "Өзгерту", done); });
      del.addEventListener("click", () => {
        if (L.files.length < 2) return say("Жобада кемінде бір файл қалуы керек.");
        const f = L.files[L.cur], p = el("p", "", `<b>${esc(f.n)}</b> өшсін бе?`), yes = button("wdl-b", "", "Иә, өшір"), no = button("wdl-b quiet", "", "Жоқ");
        tools.innerHTML = "";
        yes.addEventListener("click", () => { L.files.splice(L.files.indexOf(f), 1); changed(Math.max(0, L.cur - 1)); bar(tools); });
        no.addEventListener("click", () => bar(tools));
        tools.append(p, yes, no);
        no.focus();
      });
      tools.append(add, ren, del);
    } else {
      const s = el("select");
      s.setAttribute("aria-label", "Дерекқор");
      const fill = (names) => { s.innerHTML = names.map((n) => `<option value="${esc(n)}"${n === base ? " selected" : ""}>${esc(DB[n] || n)}</option>`).join(""); };
      fill([...new Set(["bos", base])]);
      s.addEventListener("change", () => { base = s.value; L.spec.db = base; L.touched = true; L.keep(); L.run("hand"); });
      tools.append(s);
      U.lib("db").then(() => fill(["bos", ...Object.keys(window.CS50KZ_WEBDEV_DB || {}).filter((n) => n !== "bos" && !/\d$/.test(n))])).catch(() => { s.disabled = true; s.title = "Оқу дерекқорлары жүктелмеді"; });
    }
    const sp = el("span", "sp"), one = button("wdl-b quiet", "", kind.id === "sql" ? "SQL файлын жүктеу" : "HTML жүктеу"), pack = button("wdl-b quiet", "", "ZIP жүктеу");
    one.title = "Бәрі бір файлда, интернетсіз ашылады";
    one.addEventListener("click", async () => {
      if (kind.id === "sql") return save(new Blob([files().map((f) => f.c).join("\n")], { type: "application/sql" }), "query.sql");
      try {
        await U.needs(files().map((f) => ({ ...f, l: extOf(f.n) })), kind.id);
        await U.lib("lz");
        save(new Blob([single(files(), kind.id)], { type: "text/html" }), "zhoba.html");
        if (files().filter((f) => extOf(f.n) === "html").length > 1) say("Бір файлға тек index.html салынды. Беттің бәрі керек болса, ZIP жүктеп ал.");
      } catch (e) { say(e.message); }
      return undefined;
    });
    pack.addEventListener("click", () => save(zip(project(files(), kind.id)), "zhoba.zip"));
    tools.append(sp, one, ...(kind.id === "sql" ? [] : [pack]));
  }
  /** Алаңды ашады. Мекенжайдағы #react не соңғы таңдалған түр ашылады. */
  function start(node) {
    host = node;
    const h = location.hash.slice(1), last = U.loadDraft(LAST);
    return draw(KINDS.some((k) => k.id === h) ? h : last && KINDS.some((k) => k.id === last.kind) ? last.kind : "web");
  }
  /** Дайын жобаны ашу: {kind, files: [{n, c}]}. */
  const open = (p) => { U.saveDraft(LAST, { kind: p.kind }); return draw(p.kind, p.files); };
  window.AO17WebLabAlan = { start, open, zip, single, project, starter, KINDS, get lab() { return L; }, files, save };
})();
