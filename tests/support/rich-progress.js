// © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды.
// Барлық кілт түрі бар бай прогресс (беттер өздері сақтайтын пішінде) және оның уланған көшірмесі.
// Қолданатындар: tests/academy/shape.test.js, tests/e2e/profile.spec.js, tests/e2e/cloud.spec.js.
const T = 1767000000000;   // 2025-12-29
const WEEK1 = "check:/lectures/week-1.html:";

/** Прогресс кілттері (код, QR, файл және бұлт). */
const progress = () => ({
  "cs50kz:progress": {
    read: { "week-0": T, "week-1": 1, ai: T + 5, "python:week-0": T, "sql:week-3": T, "math:week-161": T },
    quiz: { "week-0": { best: 5, total: 6 }, "week-1": { best: 3, total: 6, at: T }, "sql:week-3": { best: 6, total: 6 } },
    last: { id: "week-1", title: "1-апта: C тілі & <stdio.h>", num: "1-апта", y: 4210 }, name: "Аружан Серікқызы-Ə",
  },
  "cs50kz:last:python": { id: "week-2", title: "Шарттар", num: "2-апта", y: 12 },
  "cs50kz:lastcourse": "python",
  "cs50kz:days": { "2025-12-27": 4, "2025-12-28": 11, "2025-12-29": 2 },
  "cs50kz:certs": { x: { d: "2025-11-02" }, python: { d: "2025-12-01" } },
  "cs50kz:used": { "viz-sort": T, sql: T, python: T, dark: T, "game-net-guard": T, ao17plan: T, detective2: T },
  "cs50kz:ach-seen": { first: T, reader3: T },
  "cs50kz:goal": 5,
  "cs50kz:noanalytics": 1,
  "cs50kz:sent": { d: "2025-12-29", k: ["visit:all", "lesson:python/lectures/week-0.html", "return:", "exam1:x/3"] },
  "cs50kz:exam": { best: 85, tries: [{ p: 60, d: "5.10.2025", s: 900 }, { p: 85, d: "12.11.2025", s: 1320 }] },
  "cs50kz:exam:python": { best: null, tries: [] },
  "ao17cs:exam": {
    final: { best: 74, last: 70, at: T, bestAt: T - 5000, runs: 3, first: 41, firstAt: T - 90000 },
    w3: { best: 100, last: 100, at: "2025-12-01T10:20:30.123Z", bestAt: null, runs: 1, first: null, firstAt: null },
  },
  "cs50kz:cards": { "pass by value": 3, "O(n log n)": 5, "Big-O, Ω, Θ": 0, "don't care": 1, "ε-орта": 2, "C++": 4 },
  "cs50kz:daily": { day: "2025-12-9", ok: true, streak: 4, best: 9, last: "2025-12-9" },
  "cs50kz:mixed-best": 9, "cs50kz:weeks-won": 2,
  "cs50kz:bugs": { 0: 1, 17: 1 }, "cs50kz:trace": { 3: 1 },
  "cs50kz:graded": { "sql-films": T, homepage: T, "p1-s2": T }, "cs50kz:flask": { hello: T },
  "cs50kz:mystery": { notes: "Куәгер: «10:15»\nА < Б & «С»", hints: 2, solved: true, q: "SELECT *\nFROM t WHERE a < 3;" },
  "cs50kz:mystery2": { notes: "", hints: 0, solved: false, q: "" },
  "cs50kz:week": { id: "2025-W52", read: 3, cards: 20, trainer: 5, daily: 1, done: true },
  "cs50kz:projects": { done: { "p1-s1": T }, finished: { p1: T, all: T } },
  "cs50kz:games": { "binary-battle": { best: 320, plays: 7, xp: 410, last: T }, typing: { best: 41.5, plays: 1, xp: 20, last: T } },
  "cs50kz:games:mute": 0,
  "cs50kz:en:glevel": 3,
  "cs50kz:en:ex": { "week-1:g1": { best: 5, total: 5, ok: true, t: T } },
  "cs50kz:math:ex": { "week-7:p-2": { best: 1, total: 3, ok: false, t: T }, "abstract-l1:e1": { best: 1, total: 1, ok: true, t: T } },
  "cs50kz:en:vocab": { "a1-family": { b: 4, due: T + 9e8, m: 1, n: 6, x: 1, t: T }, w12: { b: 1, due: 0, m: 0 } },
  "cs50kz:en:vstats": { goal: 15, days: { "2025-12-28": { n: 22, ok: 19 } } },
  "cs50kz:en:phr": { "p-7": { ok: 3, x: 1, t: T } },
  "cs50kz:en:placement": { t: T, est: 2, upper: 3, below: false, rec: 3, got: 14, total: 24 },
  "cs50kz:en:skills": { A1: { dict: [0, 2, 5], talk: 100, speak: [1], read: 75, write: true } },
  "cs50kz:en:skills:lv": "B1",
  "cs50kz:en:skills:draft:A1": "My name is Aruzhan.\nI'm 15 & happy <3",
  "cs50kz:en:draft:week-4:w1": "Dear Sir or Madam,",
  "cs50kz:math:seed": { "week-7:p-2": 2147483646 },
  "cs50kz:math:practice": { best: 90, n: 12, last: 70 },
  "cs50kz:math:exam": { "week-1-12": { best: 88, last: 80, n: 2, ts: T } },
  "cs50kz:math:ubt": { hist: [{ pct: 66, ts: T, mode: "full", blocks: { algebra: 70, geometry: 50 } }] },
  "cs50kz:math:depth": { path: "uni", seen: { "week-7": [1, 2, 10] } },
  "cs50kz:academy:depth": { path: "quick", seen: { "m09.l02": [1, 3] } },
  "cs50kz:academy": {
    v: 1, lessons: {
      "ao17-foundation.m01.l01": {
        ex: { "exercises:0": { ok: true, rev: false, tries: 2, t: T }, "assessment:1": { tries: 1 }, "exercises:3": { ok: true, rev: true, tries: 3, t: T, code: "#include <stdio.h>\nint main(void) { return 0; }" } },
        reflect: { 0: "Мен <пікір> мен & белгісін түсіндім" }, seen: T, score: 88, mastered: T, review: { step: 1, due: T + 6e8 },
      },
      "ao17-foundation.m02.l03": { ex: {}, reflect: {}, seen: T },
    },
  },
  "cs50kz:first": "2025-09-01",
  "cs50kz:acad:goal": "junior-dev",
  "cs50kz:pj-lab:p2-notes": "Жоспар:\n1) `git init`\n2) a < b && c",
  [WEEK1 + "tasks"]: [true, true, false, true],
  "check:/CS50MUSS/python/lectures/week-0.html:python-week-0-tasks": [true],
});

/** Код жобалары: тек «Толық көшірме файлында». */
const drafts = () => ({
  "ag:cash": "int main(void)\n{\n    printf(\"<b>%i</b>\\n\", 1 & 3);\n}",
  "pg:python": "print(\"сәлем\")\nif 1 < 2:\n    print('&')",
  "pg:web": { "index.html": "<h1>Сәлем</h1><script src=\"a.js\"></script>", "style.css": "h1 > b { color: red }" },
  "hp:files": { "index.html": "<!doctype html>", "script.js": "alert(1)" },
  "flask:files": { "app.py": "from flask import Flask", "templates/index.html": "{{ name }}" },
  "flask:task-files:hello": { "app.py": "app = Flask(__name__)" },
  "flask:task": "hello",
});

// Бет JSON-сыз сақтайтын кілттер
const RAW = /^(?:cs50kz:(?:first|acad:goal|pj-lab:.+)|pg:(?!web$)[a-z]+)$/;
/** localStorage-қа салынатын түрі. */
const stored = (d) => Object.fromEntries(Object.entries(d).map(([k, v]) => [k, RAW.test(k) ? v : JSON.stringify(v)]));

/** Әр мән мен әр кілтті улау: құрылымы сол, бірақ барлық жапырақ - bad. how: "values" - тек мәндер, "keys" - тек сөздік кілттері. */
function poison(v, bad, how = "values") {
  if (Array.isArray(v)) return how === "values" ? v.map((x) => poison(x, bad, how)).concat([bad]) : v.map((x) => poison(x, bad, how));
  if (v && typeof v === "object") {
    const o = {};
    Object.entries(v).forEach(([k, x], i) => { o[how === "keys" ? bad + i : k] = poison(x, bad, how); });
    return o;
  }
  return how === "values" ? bad : v;
}

module.exports = { progress, drafts, stored, poison, RAW, T };
