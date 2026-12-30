/* © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md. */
// Сайттың негізгі бөлісу суреті (assets/img/og.jpg, 1200×630): басты беттің киіз үйі, сегіз формат және нақты сандар.
// Үлгі: tools/og-main.html, ондағы {{кілт}} орындары деректен толады, бірде-бір сан қолмен жазылмайды:
// сандар - build.py --stats (академия саны - tools/academy/registry.py), киіз үй - tools/home_hub.py, форматтар - wingkit.py.
// Іске қосу (сандар өзгергенде): cd tests && node ../tools/make_og_main.mjs
import { createRequire } from "module";
import { execFileSync } from "child_process";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(path.join(ROOT, "tests/package.json"));
const { chromium } = require("@playwright/test");

const py = (...a) => execFileSync("python3", ["-B", ...a], { cwd: ROOT, encoding: "utf8", maxBuffer: 1 << 26 });
const { flat } = JSON.parse(py("tools/build.py", "--stats"));
const hub = JSON.parse(py("-c", `import sys, json
sys.path[:0] = ["tools", "tools/academy"]
import home_hub as H
print(json.dumps({"yurt": H.yurt_svg("").replace('class="yw"', 'class="yw on"').replace('class="ys"', 'class="ys on"'), "formats": [w[1] for w in H.WK.WINGS]}))`));
const data = {
  ...Object.fromEntries(Object.entries(flat).map(([k, v]) => [k, /^\d{4,}$/.test(v) ? v.replace(/\B(?=(\d{3})+$)/g, "\u00a0") : v])),
  yurt: hub.yurt, formats: hub.formats.map((f) => `<li>${f}</li>`).join(""),
  yurt_css: fs.readFileSync(path.join(ROOT, "assets/css/ao-wings-home.css"), "utf8").split("\n").filter((l) => /^\.y(urt|[wrsd])?\b/.test(l)).join("\n"),
};
const html = fs.readFileSync(path.join(ROOT, "tools/og-main.html"), "utf8").replace(/\{\{(\w+)\}\}/g, (m, k) => {
  if (!(k in data)) throw new Error(`og-main.html: белгісіз кілт ${m}`);
  return data[k];
});
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
// қаріптер сайттың өз файлдарынан: сервер керек емес
await page.route("http://og.local/**", (r) => {
  const f = decodeURIComponent(new URL(r.request().url()).pathname);
  return f === "/" ? r.fulfill({ contentType: "text/html", body: html }) : r.fulfill({ path: path.join(ROOT, f) });
});
await page.goto("http://og.local/");
await page.evaluate(() => document.fonts.ready);
const out = path.join(ROOT, "assets/img/og.jpg");
await page.screenshot({ path: out, type: "jpeg", quality: 88 });
await browser.close();
console.log(`assets/img/og.jpg жазылды, ${Math.round(fs.statSync(out).size / 1024)} КБ`);
