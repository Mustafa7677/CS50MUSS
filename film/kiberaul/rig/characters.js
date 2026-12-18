/* © 2026 AO17 командасы. «Киберауыл» мультсериалы: кейіпкерлер мен әлемнің бірыңғай 3D модельдері.
   Барлық серия осы файлдан рендерленеді: түс, пропорция, белгі бір жерде тіркелген (BIBLE.md, 4-бөлім). */
import * as THREE from "../../../assets/vendor/three/three.module.min.js";

export const PALETTE = {
  skin: 0xe8b48a, skinApa: 0xd9a27a, hair: 0x1b1410, hairSara: 0x3a2418,
  hoodie: 0xf2a900, pants: 0x1f3a68, shoe: 0xffffff, sole: 0xd7263d,
  felt: 0xf4ecdd, band: 0x8e1b2c, screen: 0x0d1b22, cyan: 0x29d3e8,
  scarf: 0xf7f7f2, kamzol: 0x2e7d4f, dress: 0x6b2234, lens: 0xff9f1c,
  jacket: 0xd7263d, ribbon: 0x8b5cf6, tuman: 0x9aa3ad, ao17: 0x21c07a,
  steppe: 0xe9b44c, sky: 0x7ec8e3, oyu: 0xb3261e, camel: 0xb98a56, metal: 0x2a2a2e,
};

/* --- материалдар: мультфильм көрінісі үшін toon + контур --- */
let GRAD = null;
function grad() {
  if (GRAD) return GRAD;
  const d = new Uint8Array([90, 160, 225, 255]);
  GRAD = new THREE.DataTexture(d, 4, 1, THREE.RedFormat);
  GRAD.minFilter = GRAD.magFilter = THREE.NearestFilter;
  GRAD.needsUpdate = true;
  return GRAD;
}
export function toon(color, o = {}) {
  return new THREE.MeshToonMaterial({ color, gradientMap: grad(), ...o });
}
const OUTLINE = new THREE.MeshBasicMaterial({ color: 0x1a1410, side: THREE.BackSide });

function mesh(geo, mat, outline = 0.035) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  if (outline) {
    const o = new THREE.Mesh(geo, OUTLINE);
    o.scale.setScalar(1 + outline);
    o.userData.outline = true;
    m.add(o);
  }
  return m;
}
const S = (r, w = 32, h = 24) => new THREE.SphereGeometry(r, w, h);
const C = (r, len) => new THREE.CapsuleGeometry(r, len, 8, 16);

/* --- кенеп текстуралары (ою, экран беті) --- */
function canvasTex(w, h, draw) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.userData = { canvas: c, draw };
  return t;
}
/* қошқар мүйіз: екі спираль, ортасында тік сызық */
export function ramHorn(g, cx, cy, s, color, lw = 0.13) {
  g.strokeStyle = color; g.lineWidth = s * lw; g.lineCap = "round";
  for (const k of [-1, 1]) {
    g.beginPath();
    for (let i = 0; i <= 60; i++) {
      const a = (i / 60) * Math.PI * 1.6, r = s * (0.55 - 0.32 * (i / 60));
      const x = cx + k * (s * 0.42 - Math.cos(a) * r), y = cy - s * 0.15 - Math.sin(a) * r;
      i ? g.lineTo(x, y) : g.moveTo(x, y);
    }
    g.stroke();
  }
  g.beginPath(); g.moveTo(cx, cy - s * 0.1); g.lineTo(cx, cy + s * 0.55); g.stroke();
}
function oyuBand(bg, fg) {
  return canvasTex(512, 64, (g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    for (let x = 32; x < w; x += 64) ramHorn(g, x, 34, 28, fg, 0.16);
  });
}

/* --- бет: көз, қас, ауыз (сөйлегенде ауыз ашылады) --- */
function face(head, r, o = {}) {
  const eyeMat = toon(0x1a1410), white = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const eyes = [];
  for (const k of [-1, 1]) {
    const e = new THREE.Mesh(S(r * 0.13, 16, 12), eyeMat);
    e.scale.set(0.85, 1.15, 0.5);
    e.position.set(k * r * 0.33, r * 0.05, r * 0.93);
    const hl = new THREE.Mesh(S(r * 0.04, 8, 6), white);
    hl.position.set(r * 0.04, r * 0.05, r * 0.06);
    e.add(hl);
    head.add(e); eyes.push(e);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(r * 0.26, r * 0.055, r * 0.05), eyeMat);
    brow.position.set(k * r * 0.33, r * 0.3, r * 0.93);
    brow.rotation.z = k * -0.12;
    head.add(brow);
    if (o.cheeks !== false) {
      const ch = new THREE.Mesh(S(r * 0.1, 12, 8), new THREE.MeshBasicMaterial({ color: 0xf08a7a, transparent: true, opacity: 0.55 }));
      ch.scale.set(1, 0.6, 0.3);
      ch.position.set(k * r * 0.55, -r * 0.18, r * 0.8);
      head.add(ch);
    }
  }
  const mouth = new THREE.Mesh(S(r * 0.12, 16, 10), toon(0x5a1e1e));
  mouth.scale.set(1.1, 0.15, 0.4);
  mouth.position.set(0, -r * 0.33, r * 0.92);
  head.add(mouth);
  return { eyes, mouth };
}

function rigBase(g, parts) {
  g.userData.parts = parts;
  return g;
}

/* ===== Айбар ===== */
export function makeAibar() {
  const g = new THREE.Group(), P = PALETTE;
  const body = mesh(C(0.34, 0.42), toon(P.hoodie)); body.position.y = 0.95; g.add(body);
  const chest = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.3), new THREE.MeshBasicMaterial({
    map: canvasTex(128, 128, (c) => ramHorn(c, 64, 70, 64, "#ffffff", 0.14)), transparent: true }));
  chest.position.set(0, 0.06, 0.345); body.add(chest);
  const hood = mesh(new THREE.TorusGeometry(0.24, 0.08, 10, 24), toon(0xe09a00)); hood.rotation.x = Math.PI / 2; hood.position.y = 0.38; body.add(hood);
  const legs = [], arms = [];
  for (const k of [-1, 1]) {
    const leg = new THREE.Group(); leg.position.set(k * 0.15, 0.62, 0); g.add(leg);
    const l = mesh(C(0.11, 0.3), toon(P.pants)); l.position.y = -0.24; leg.add(l);
    const shoe = mesh(new THREE.BoxGeometry(0.2, 0.1, 0.3), toon(P.shoe)); shoe.position.set(0, -0.5, 0.05); leg.add(shoe);
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.03, 0.31), toon(P.sole)); sole.position.y = -0.055; shoe.add(sole);
    legs.push(leg);
    const arm = new THREE.Group(); arm.position.set(k * 0.4, 1.22, 0); g.add(arm);
    const a = mesh(C(0.09, 0.3), toon(P.hoodie)); a.position.y = -0.22; arm.add(a);
    const hand = mesh(S(0.09), toon(P.skin)); hand.position.y = -0.45; arm.add(hand);
    arm.rotation.z = k * 0.12;
    arms.push(arm);
  }
  const head = new THREE.Group(); head.position.y = 1.78; g.add(head);
  const skull = mesh(S(0.5), toon(P.skin)); head.add(skull);
  const hair = mesh(new THREE.SphereGeometry(0.53, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.42), toon(P.hair)); hair.rotation.x = -0.25; head.add(hair);
  const cow = mesh(new THREE.ConeGeometry(0.1, 0.38, 12), toon(P.hair)); cow.position.set(0.05, 0.6, -0.05); cow.rotation.z = -0.35; head.add(cow);
  const cow2 = mesh(new THREE.ConeGeometry(0.07, 0.26, 10), toon(P.hair)); cow2.position.set(-0.08, 0.55, 0); cow2.rotation.z = 0.4; head.add(cow2);
  for (const k of [-1, 1]) { const ear = mesh(S(0.1, 12, 8), toon(P.skin)); ear.scale.set(0.5, 1, 0.7); ear.position.set(k * 0.5, -0.02, 0); head.add(ear); }
  const f = face(head, 0.5);
  const tablet = mesh(new THREE.BoxGeometry(0.34, 0.24, 0.025), toon(0x111418));
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.2), new THREE.MeshBasicMaterial({ color: P.ao17 }));
  scr.position.z = 0.014; tablet.add(scr);
  tablet.position.set(0, -0.5, 0.12); tablet.rotation.x = -0.6; tablet.visible = false;
  arms[1].add(tablet);
  return rigBase(g, { body, head, legs, arms, tablet, tabletScreen: scr, ...f });
}

/* ===== Күлше апа ===== */
export function makeApa() {
  const g = new THREE.Group(), P = PALETTE;
  const dress = mesh(new THREE.CylinderGeometry(0.26, 0.48, 0.85, 24), toon(P.dress)); dress.position.y = 0.48; g.add(dress);
  const hem = new THREE.Mesh(new THREE.CylinderGeometry(0.485, 0.485, 0.09, 24, 1, true),
    new THREE.MeshBasicMaterial({ map: oyuBand("#6b2234", "#f2c14e") })); hem.position.y = -0.36; dress.add(hem);
  const kam = mesh(C(0.32, 0.3), toon(P.kamzol)); kam.position.y = 1.0; g.add(kam);
  const arms = [];
  for (const k of [-1, 1]) {
    const arm = new THREE.Group(); arm.position.set(k * 0.38, 1.22, 0); g.add(arm);
    const a = mesh(C(0.085, 0.3), toon(0x8e2b3e)); a.position.y = -0.22; arm.add(a);
    const hand = mesh(S(0.085), toon(P.skinApa)); hand.position.y = -0.44; arm.add(hand);
    arm.rotation.z = k * 0.15; arms.push(arm);
  }
  const head = new THREE.Group(); head.position.y = 1.72; g.add(head);
  head.add(mesh(S(0.46), toon(P.skinApa)));
  const scarfTex = canvasTex(512, 256, (c, w, h) => {
    c.fillStyle = "#f7f7f2"; c.fillRect(0, 0, w, h);
    for (let x = 24; x < w; x += 64) for (let y = 30; y < h; y += 80) ramHorn(c, x + ((y / 80) % 2) * 32, y, 20, "#2b6cb0", 0.12);
  });
  const scarf = mesh(new THREE.SphereGeometry(0.5, 32, 20, Math.PI * 0.72, Math.PI * 1.56, 0, Math.PI * 0.72), toon(0xffffff, { map: scarfTex, side: THREE.DoubleSide }));
  scarf.position.y = 0.02;
  const brow = mesh(new THREE.SphereGeometry(0.505, 32, 8, Math.PI * 0.2, Math.PI * 0.6, Math.PI * 0.1, Math.PI * 0.2), toon(0xffffff, { map: scarfTex, side: THREE.DoubleSide }), 0.015);
  head.add(brow); head.add(scarf);
  const tail = mesh(new THREE.ConeGeometry(0.32, 0.55, 20, 1, true), toon(0xffffff, { map: scarfTex, side: THREE.DoubleSide }));
  tail.position.set(0, -0.38, -0.12); head.add(tail);
  const f = face(head, 0.46);
  const glasses = new THREE.Group(); glasses.position.set(0, 0.05, 0.44); head.add(glasses);
  const lens = [];
  for (const k of [-1, 1]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.022, 8, 24), toon(0x222222)); ring.position.x = k * 0.16; glasses.add(ring);
    const l = new THREE.Mesh(new THREE.CircleGeometry(0.11, 24), new THREE.MeshBasicMaterial({ color: P.lens, transparent: true, opacity: 0.45 }));
    l.position.set(k * 0.16, 0, 0.005); glasses.add(l); lens.push(l);
  }
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.02, 0.02), toon(0x222222)); glasses.add(bridge);
  const ladle = new THREE.Group();
  const stick = mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.7, 8), toon(0x8a5a2b)); stick.position.y = 0.2; ladle.add(stick);
  const cup = mesh(new THREE.SphereGeometry(0.1, 16, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), toon(0x9aa0a6, { side: THREE.DoubleSide }));
  cup.position.y = -0.15; ladle.add(cup);
  ladle.position.set(0, -0.44, 0.05); arms[1].add(ladle);
  return rigBase(g, { head, arms, lens, ladle, ...f });
}

/* ===== Сара ===== */
export function makeSara() {
  const g = new THREE.Group(), P = PALETTE;
  const body = mesh(C(0.32, 0.4), toon(P.jacket)); body.position.y = 0.95; g.add(body);
  const legs = [], arms = [];
  for (const k of [-1, 1]) {
    const leg = new THREE.Group(); leg.position.set(k * 0.14, 0.62, 0); g.add(leg);
    const l = mesh(C(0.1, 0.3), toon(0x243447)); l.position.y = -0.24; leg.add(l);
    const shoe = mesh(new THREE.BoxGeometry(0.19, 0.1, 0.28), toon(0x2b2b2b)); shoe.position.set(0, -0.5, 0.05); leg.add(shoe);
    legs.push(leg);
    const arm = new THREE.Group(); arm.position.set(k * 0.38, 1.2, 0); g.add(arm);
    const a = mesh(C(0.085, 0.3), toon(P.jacket)); a.position.y = -0.22; arm.add(a);
    const hand = mesh(S(0.085), toon(P.skin)); hand.position.y = -0.44; arm.add(hand);
    arm.rotation.z = k * 0.12; arms.push(arm);
  }
  const head = new THREE.Group(); head.position.y = 1.76; g.add(head);
  head.add(mesh(S(0.48), toon(P.skin)));
  const hair = mesh(new THREE.SphereGeometry(0.51, 32, 18, 0, Math.PI * 2, 0, Math.PI * 0.55), toon(P.hairSara)); hair.rotation.x = -0.35; head.add(hair);
  const braid = new THREE.Group(); braid.position.set(0, -0.05, -0.45); head.add(braid);
  for (let i = 0; i < 6; i++) {
    const b = mesh(S(0.1 - i * 0.008, 12, 10), toon(P.hairSara)); b.position.set(0, -i * 0.16, -i * 0.03); braid.add(b);
  }
  const rib = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.025, 8, 16), new THREE.MeshBasicMaterial({ color: P.ribbon }));
  rib.position.set(0, -0.86, -0.14); rib.rotation.x = Math.PI / 2; braid.add(rib);
  const f = face(head, 0.48);
  return rigBase(g, { body, head, legs, arms, braid, ...f });
}

/* ===== Бөрік: экран-бет кенепте салынады, күйі ауысады ===== */
export function makeBorik() {
  const g = new THREE.Group(), P = PALETTE;
  const body = new THREE.Group(); g.add(body);
  const shell = mesh(S(0.55), toon(P.felt)); shell.scale.set(1, 0.85, 1); body.add(shell);
  const band = mesh(new THREE.CylinderGeometry(0.565, 0.565, 0.2, 40, 1, true), toon(P.band, { side: THREE.DoubleSide }), 0.02);
  band.position.y = -0.2; body.add(band);
  const bandOyu = new THREE.Mesh(new THREE.CylinderGeometry(0.568, 0.568, 0.12, 40, 1, true),
    new THREE.MeshBasicMaterial({ map: oyuBand("#8e1b2c", "#f2c14e"), transparent: true }));
  bandOyu.position.y = -0.2; body.add(bandOyu);
  const top = mesh(S(0.12, 16, 10), toon(P.band)); top.position.y = 0.46; body.add(top);
  const feather = new THREE.Group(); feather.position.y = 0.52; body.add(feather);
  const featherMat = toon(0xe8e4dc, { emissive: new THREE.Color(P.cyan), emissiveIntensity: 0 });
  const fq = mesh(S(0.09, 16, 12), featherMat); fq.scale.set(0.7, 3.4, 0.35); fq.position.y = 0.3; fq.rotation.z = -0.15; feather.add(fq);
  const tip = mesh(S(0.05, 10, 8), toon(0x2c2a28)); tip.position.set(0.045, 0.6, 0); feather.add(tip);
  const state = { mood: "normal", blink: 0 };
  const faceTex = canvasTex(256, 160, (c, w, h) => drawBorikFace(c, w, h, state));
  const screen = new THREE.Mesh(new THREE.SphereGeometry(0.556, 32, 16, Math.PI * 0.28, Math.PI * 0.44, Math.PI * 0.33, Math.PI * 0.25),
    new THREE.MeshBasicMaterial({ map: faceTex }));
  screen.scale.set(1, 0.85, 1); screen.rotation.y = Math.PI * 0.0; body.add(screen);
  const setMood = (m, blink = 0) => {
    if (state.mood === m && state.blink === blink) return;
    state.mood = m; state.blink = blink;
    const c = faceTex.userData.canvas; drawBorikFace(c.getContext("2d"), c.width, c.height, state); faceTex.needsUpdate = true;
  };
  return rigBase(g, { body, feather, featherMat, screen, setMood, state });
}
function drawBorikFace(c, w, h, st) {
  const grey = st.mood === "grey";
  c.fillStyle = grey ? "#2a2d31" : "#0d1b22"; c.fillRect(0, 0, w, h);
  const col = grey ? "#9aa3ad" : "#29d3e8";
  c.fillStyle = col; c.strokeStyle = col; c.lineWidth = 9; c.lineCap = "round";
  const ey = h * 0.48, ex = w * 0.2;
  for (const k of [-1, 1]) {
    const x = w / 2 + k * ex;
    if (st.blink || st.mood === "happy") { c.beginPath(); c.arc(x, ey + 8, 16, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); }
    else if (st.mood === "confused" && k === 1) { c.beginPath(); c.moveTo(x - 16, ey); c.lineTo(x + 16, ey); c.stroke(); }
    else { c.beginPath(); c.ellipse(x, ey, 13, 19, 0, 0, Math.PI * 2); c.fill(); }
  }
  if (st.mood === "confused") { c.font = "bold 40px sans-serif"; c.textAlign = "center"; c.fillText("?", w / 2, h * 0.32); }
  if (st.mood === "boot") { c.fillStyle = "#0d1b22"; c.fillRect(0, 0, w, h); c.fillStyle = col; c.font = "bold 30px monospace"; c.textAlign = "center"; c.fillText("...", w / 2, h * 0.55); }
  if (st.mood === "grey") { c.font = "bold 20px sans-serif"; c.textAlign = "center"; c.fillText("☁", w / 2, h * 0.85); }
}

/* ===== Тұман ===== */
export function tumanFaceTex() {
  return canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = "#c9ced4"; c.fillRect(0, 0, w, h);
    const b = c.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, 130); b.addColorStop(0, "#eef0f2"); b.addColorStop(1, "#9aa3ad");
    c.fillStyle = b; c.beginPath(); c.ellipse(w / 2, h / 2, 110, 84, 0, 0, Math.PI * 2); c.fill();
    for (const [x, y, r] of [[70, 100, 46], [128, 80, 58], [186, 100, 46]]) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); }
    c.fillStyle = "#2a2d31";
    for (const k of [-1, 1]) { c.beginPath(); c.arc(w / 2 + k * 32, h * 0.5, 9, 0, Math.PI * 2); c.fill(); }
    c.strokeStyle = "#2a2d31"; c.lineWidth = 6; c.lineCap = "round"; c.beginPath(); c.arc(w / 2, h * 0.54, 34, 0.25 * Math.PI, 0.75 * Math.PI); c.stroke();
  });
}
export function makeTuman() {
  const g = new THREE.Group(), mat = toon(PALETTE.tuman, { transparent: true, opacity: 0.97 });
  const puffs = [[0, 0, 0, 1], [-0.9, -0.15, 0.1, 0.75], [0.9, -0.15, 0.1, 0.75], [-0.45, 0.45, 0, 0.7], [0.45, 0.5, 0, 0.72], [-1.5, -0.35, 0, 0.5], [1.5, -0.35, 0, 0.5]];
  for (const [x, y, z, r] of puffs) { const p = mesh(S(r, 24, 16), mat, 0.02); p.position.set(x, y, z); g.add(p); }
  const eyeMat = toon(0x2a2d31), eyes = [];
  for (const k of [-1, 1]) { const e = new THREE.Mesh(S(0.08, 12, 8), eyeMat); e.position.set(k * 0.3, 0.05, 0.98); g.add(e); eyes.push(e); }
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.035, 8, 24, Math.PI * 0.6), eyeMat);
  smile.rotation.z = Math.PI * 1.2; smile.position.set(0, -0.08, 0.98); g.add(smile);
  return rigBase(g, { mat, eyes, smile });
}

/* ===== Қаракөз: екі өркешті түйе, өркешінде тарелка ===== */
export function makeKarakoz() {
  const g = new THREE.Group(), m = toon(PALETTE.camel);
  const body = mesh(C(0.45, 0.9), m); body.rotation.z = Math.PI / 2; body.position.y = 1.4; g.add(body);
  for (const x of [-0.35, 0.35]) { const h = mesh(S(0.3, 16, 12), m); h.scale.set(1, 1.2, 0.9); h.position.set(x, 1.85, 0); g.add(h); }
  for (const [x, z] of [[-0.6, 0.25], [-0.6, -0.25], [0.6, 0.25], [0.6, -0.25]]) { const l = mesh(C(0.09, 0.85), m); l.position.set(x, 0.55, z); g.add(l); }
  const neck = mesh(C(0.16, 0.6), m); neck.position.set(1.05, 1.85, 0); neck.rotation.z = -0.6; g.add(neck);
  const head = new THREE.Group(); head.position.set(1.35, 2.25, 0); g.add(head);
  const hd = mesh(C(0.16, 0.3), m); hd.rotation.z = Math.PI / 2; head.add(hd);
  for (const k of [-1, 1]) { const e = new THREE.Mesh(S(0.04, 8, 6), toon(0x111111)); e.position.set(0.05, 0.07, k * 0.13); head.add(e); }
  const dish = new THREE.Group(); dish.position.set(0.35, 2.15, 0); g.add(dish);
  const pole = mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.35, 6), toon(0x555555)); pole.position.y = 0.15; dish.add(pole);
  const plate = mesh(new THREE.SphereGeometry(0.32, 24, 8, 0, Math.PI * 2, 0, 0.7), toon(0xdedede, { side: THREE.DoubleSide }), 0.02);
  plate.rotation.x = Math.PI * 0.8; plate.position.y = 0.42; dish.add(plate);
  const dscreen = new THREE.Mesh(new THREE.CircleGeometry(0.26, 24), new THREE.MeshBasicMaterial({ color: 0xdedede }));
  dscreen.position.set(0, 0.36, 0.17); dscreen.rotation.x = -0.6; dish.add(dscreen);
  return rigBase(g, { head, dish, plate, dscreen });
}

/* ===== Киіз үй (шаңырағында күн панелі) ===== */
export function makeYurt() {
  const g = new THREE.Group();
  const wallTex = canvasTex(1024, 256, (c, w, h) => {
    c.fillStyle = "#f4ecdd"; c.fillRect(0, 0, w, h);
    c.fillStyle = "#b3261e"; c.fillRect(0, 84, w, 70);
    for (let x = 32; x < w; x += 64) ramHorn(c, x, 124, 26, "#f2c14e", 0.15);
  });
  const wall = mesh(new THREE.CylinderGeometry(2.2, 2.2, 1.6, 48, 1, true), toon(0xffffff, { map: wallTex, side: THREE.DoubleSide }), 0.01);
  wall.position.y = 0.8; g.add(wall);
  const roof = mesh(new THREE.ConeGeometry(2.35, 1.3, 48, 1, true), toon(0xeee3cf, { side: THREE.DoubleSide }), 0.01); roof.position.y = 2.25; g.add(roof);
  const ring = mesh(new THREE.TorusGeometry(0.42, 0.06, 8, 32), toon(0x8a5a2b)); ring.rotation.x = Math.PI / 2; ring.position.y = 2.82; g.add(ring);
  const panel = mesh(new THREE.BoxGeometry(0.9, 0.04, 0.6), toon(0x1e3a8a, { emissive: new THREE.Color(0x0b1e55), emissiveIntensity: 0.4 }), 0.02);
  panel.position.y = 2.98; panel.rotation.x = -0.35; g.add(panel);
  const door = mesh(new THREE.BoxGeometry(0.8, 1.2, 0.08), toon(0xe07a1f)); door.position.set(0, 0.62, 2.18); g.add(door);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.42), new THREE.MeshBasicMaterial({ color: 0x0d1b22 }));
  scr.position.set(1.25, 1.05, 1.82); scr.rotation.y = 0.6; g.add(scr);
  return rigBase(g, { screen: scr, door });
}

/* ===== Қазан мен бауырсақ ===== */
export function makeKazan() {
  const g = new THREE.Group();
  const pot = mesh(new THREE.SphereGeometry(0.75, 32, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), toon(PALETTE.metal, { side: THREE.DoubleSide }), 0.02);
  pot.position.y = 0.95; g.add(pot);
  const rim = mesh(new THREE.TorusGeometry(0.76, 0.05, 8, 40), toon(0x3a3a40)); rim.rotation.x = Math.PI / 2; rim.position.y = 0.95; g.add(rim);
  const oil = new THREE.Mesh(new THREE.CircleGeometry(0.7, 40), toon(0xd99a2b, { emissive: new THREE.Color(0x5a3000), emissiveIntensity: 0.5 }));
  oil.rotation.x = -Math.PI / 2; oil.position.y = 0.86; g.add(oil);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2, leg = mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.1, 6), toon(0x2a2a2e), 0.02);
    leg.position.set(Math.cos(a) * 0.55, 0.45, Math.sin(a) * 0.55); leg.rotation.set(Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25); g.add(leg);
  }
  const fire = new THREE.Group(); g.add(fire);
  for (let i = 0; i < 5; i++) {
    const f = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.4, 8), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xff7a00 : 0xffc23d }));
    f.position.set(Math.cos(i * 1.3) * 0.2, 0.2, Math.sin(i * 1.3) * 0.2); fire.add(f);
  }
  return rigBase(g, { oil, fire });
}
export function makeBaursak() {
  const b = mesh(S(0.11, 14, 10), toon(0xc8862b), 0.05);
  b.scale.set(1, 0.8, 0.9);
  return b;
}

/* ===== AO17 голограммасы: шаңырақ пішіні ===== */
export function makeHolo() {
  const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: PALETTE.ao17, transparent: true, opacity: 0.85 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.025, 8, 40), m); g.add(ring);
  for (let i = 0; i < 4; i++) { const bar = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.02, 0.02), m); bar.rotation.z = (i * Math.PI) / 4; g.add(bar); }
  const lbl = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.16), new THREE.MeshBasicMaterial({
    map: canvasTex(256, 80, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = "#21c07a"; c.font = "bold 58px sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("AO17", w / 2, h / 2); }),
    transparent: true }));
  lbl.position.y = -0.48; g.add(lbl);
  return rigBase(g, { mat: m });
}

/* --- ортақ анимация көмекшілері --- */
export const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
export function talk(parts, t, on) {
  const v = on ? 0.15 + 0.85 * Math.abs(Math.sin(t * 17) * Math.sin(t * 7.3)) : 0.15;
  parts.mouth.scale.y = v;
}
export function blink(parts, t, seed = 0) {
  const ph = (t + seed) % 3.7;
  const s = ph < 0.12 ? 0.15 : 1;
  for (const e of parts.eyes) e.scale.y = 1.15 * s;
}
