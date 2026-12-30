// 8D академиясы, толқын мен дыбыс: «Сынап көр» сынақтарының шешімдері (tests/e2e/tries.spec.js)
// Жүгірткілер 2D болжамнан кейін ашылады; сынақ жүгірткі тоқтаған соң 0,35 секундтан кейін тексеріледі, сондықтан әр қадамнан кейін белгіні күтеміз.
const open = async (a) => { await a.locator('[data-d="2"] input[type=radio]').first().check(); await a.locator("[data-predict]").click(); };
const set = async (a, o) => { for (const [k, v] of Object.entries(o)) await a.locator(`.w8-sls input[name="${k}"]`).fill(String(v)); };
const ok = (a, i) => a.locator(`xpath=following-sibling::section[contains(@class, 'mk-try')][1]//li[${i}][contains(@class, 'is-ok')]`).waitFor();
const steps = (...xs) => async (a) => { await open(a); for (const [i, o] of xs) { await set(a, o); await ok(a, i); } };
const H = (...v) => Object.fromEntries(v.map((x, i) => [`a${i + 1}`, x]));
module.exports = [
  ["w01", "tone", steps([1, { f: 300 }], [2, { f: 490, A: 0 }], [3, { f: 720 }])],
  ["w02", "wave", steps([1, { f: 70 }], [2, { T: -40, f: 307 }], [3, { f: 440, T: 36 }])],
  ["w03", "string", steps([1, { n: 5 }], [2, { p: 5, F: 32 }], [3, { n: 2, F: 60, p: 7 }])],
  ["w04", "beats", steps([1, { f2: 219.8 }], [2, { f2: 221.3 }], [3, { f2: 216.5 }])],
  ["w05", "timbre", steps([1, H(0, 0.6, 0, 0.3)], [2, H(0, 1, 0.7, 0)], [3, H(1, 0.5, 0.33, 0.25)])],
  ["w06", "resonance", steps([1, { r: 0.93 }], [2, { z: 0.03, r: 2.2 }], [3, { r: 1, z: 0.6 }])],
  ["w07", "doppler", steps([1, { vs: 43 }], [2, { vs: 80 }], [3, { f: 590, vs: 54 }])],
  ["w08", "sample", steps([1, { b: 10, fs: 950 }], [2, { fs: 540 }], [3, { f: 1000, fs: 2000 }])],
];
