// уақытша диагностика: сабақ жолағы бар бетте scrollTo(0)-дан кейін scrollY неге 0 емес
const { test, expect } = require("@playwright/test");
const { blockFonts } = require("../support/helpers");
const URL = "academy/m09/l02.html";

async function run(page, label, prep, css) {
  await blockFonts(page.context());
  await page.context().route(/cdn\.jsdelivr\.net|unpkg\.com|supabase\.co/, (r) => r.abort());
  if (css) await page.addInitScript((c) => { const st = document.createElement("style"); st.textContent = c; (document.head || document.documentElement).appendChild(st); }, css);
  await page.addInitScript(() => {
    const log = (window.__log = []);
    const t0 = performance.now();
    const st = () => (new Error().stack || "").split("\n").slice(2, 5).join(" | ");
    for (const [o, n] of [[window, "scrollTo"], [window, "scrollBy"], [window, "scroll"], [Element.prototype, "scrollIntoView"], [Element.prototype, "scrollTo"], [Element.prototype, "scrollBy"]]) {
      const f = o[n];
      o[n] = function (...a) { log.push(`${Math.round(performance.now() - t0)} CALL ${n} ${JSON.stringify(a)} on=${this && this.id || this && this.className || "win"} ${st()}`); return f.apply(this, a); };
    }
    addEventListener("scroll", () => log.push(`${Math.round(performance.now() - t0)} scroll y=${scrollY} h=${document.documentElement.scrollHeight}`), { passive: true, capture: true });
    new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) log.push(`${Math.round(performance.now() - t0)} add <${n.tagName.toLowerCase()} class=${n.className}> into ${m.target.id || m.target.className} y=${scrollY}`); }).observe(document, { childList: true, subtree: true });
    addEventListener("load", () => log.push(`${Math.round(performance.now() - t0)} LOAD y=${scrollY}`));
    addEventListener("DOMContentLoaded", () => log.push(`${Math.round(performance.now() - t0)} DCL y=${scrollY}`));
  });
  await page.goto(URL);
  await expect(page.locator(".ad-paths")).toBeVisible();
  await page.evaluate(() => document.getElementById("origin").scrollIntoView({ block: "start" }));
  await page.waitForTimeout(500);
  await page.reload();
  await expect(page.locator("nav.ad-depth li[data-lv='3']")).toBeVisible();
  if (prep) await page.evaluate(prep);
  await page.evaluate(() => { window.__log.push("---- scrollTo(0) y=" + scrollY); window.scrollTo({ top: 0, behavior: "instant" }); window.__log.push("---- after y=" + scrollY); });
  await page.waitForTimeout(2500);
  const out = await page.evaluate(() => {
    const r = (s) => { const e = document.querySelector(s); if (!e) return s + ":none"; const b = e.getBoundingClientRect(); return `${s}:top=${Math.round(b.top)} h=${Math.round(b.height)}`; };
    return { y: scrollY, ra: history.scrollRestoration, anchor: getComputedStyle(document.documentElement).overflowAnchor, rects: [r(".topbar"), r("nav.lbar"), r("#main"), r(".ac-crumb"), r("nav.ad-depth"), r(".ac-toc")].join(" ; "), first: [...document.getElementById("main").children].slice(0, 4).map((e) => e.tagName + "." + e.className).join(","), log: window.__log };
  });
  console.log(`\n===== ${label}: final scrollY=${out.y} restoration=${out.ra} anchor=${out.anchor}\n${out.rects}\nmain children: ${out.first}\n` + out.log.join("\n"));
}

test("diag A: as-is", async ({ page }) => { await run(page, "A"); });
test("diag D: bar hidden (control)", async ({ page }) => { await run(page, "D", null, ".lbar{display:none!important}"); });
test("diag E: bar not sticky", async ({ page }) => { await run(page, "E", null, ".lbar{position:relative!important}"); });
test("diag F: no smooth scroll", async ({ page }) => { await run(page, "F", null, "html{scroll-behavior:auto!important}"); });
test("diag G: bar out of flow", async ({ page }) => { await run(page, "G", null, ".lbar{position:absolute!important}"); });
test("diag H: crumbs hidden", async ({ page }) => { await run(page, "H", null, "nav.crumbs{display:none!important}"); });
