/* © 2026 AO17 командасы. «Киберауыл» сериясын кадрлап рендерлеу.
   Қолданылуы (репо түбірінде сервер іске қосулы: python3 -m http.server 8731 --bind 127.0.0.1):
   node tools/kiberaul_render.js <шығыс қалта> [fps=24] [бет=film/kiberaul/pilot/scene.html] [бастау кадры] [соңғы кадр]  */
const { chromium } = require("playwright");
const fs = require("fs");
(async () => {
  const [out, fpsArg = "24", page = "film/kiberaul/pilot/scene.html", fromArg, toArg] = process.argv.slice(2);
  if (!out) { console.error("шығыс қалтаны көрсетіңіз"); process.exit(2); }
  fs.mkdirSync(out, { recursive: true });
  const fps = +fpsArg;
  const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  p.on("pageerror", (e) => { console.error("PAGEERR", e.message); process.exitCode = 1; });
  await p.goto(`http://127.0.0.1:8731/${page}`);
  await p.waitForSelector('body[data-ready="1"]');
  const dur = await p.evaluate(() => window.DURATION);
  const total = Math.round(dur * fps), from = fromArg ? +fromArg : 0, to = toArg ? +toArg : total;
  for (let i = from; i < to; i++) {
    await p.evaluate((t) => window.renderAt(t), i / fps);
    await p.screenshot({ path: `${out}/f${String(i).padStart(5, "0")}.jpg`, type: "jpeg", quality: 92 });
    if (i % 48 === 0) console.log(`${i}/${total}`);
  }
  await b.close();
})();
