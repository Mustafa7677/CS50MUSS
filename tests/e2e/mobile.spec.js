// © 2026 AO17 командасы. All Rights Reserved. Дербес авторлық бағдарлама: рұқсатсыз көшіруге, таратуға, өзгертуге және коммерциялық пайдалануға болмайды. LICENSE-PROPRIETARY.md, COPYRIGHT.md.
// AO17 Mobile App Engineering академиясы (tools/academy/mobile.py, assets/js/mobile.js). Тексереміз: 1-модульдің 10 сабағы 7 кезеңнен тұрады;
// тоғыз құрал нақты нәтиже береді (dp есебі, null safety, коллекция типтері, JSON-ды Dart ережесімен оқу, event loop реті, Virtual Phone-дағы
// overflow мен Flutter қателері, желі саясаты, мутанттар); паспорт пен пакет құралдардың дерегінен («ao17:mobile»); басты бет, мәзір, футер; 360px және axe.
const { test, expect } = require("@playwright/test");
const fs = require("fs");
const path = require("path");
const { blockFonts, collectErrors } = require("../support/helpers");

const ROOT = path.resolve(__dirname, "../..");
const AXE = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const IDS = Array.from({ length: 10 }, (_, i) => `m${String(i + 1).padStart(2, "0")}`);
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const store = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("ao17:mobile") || "{}"));
const links = (f, main) => {
  for (const [, h] of main.matchAll(/href="([^"]+)"/g)) {
    if (/^(https?:|mailto:)/.test(h)) continue;
    if (h.startsWith("#")) { expect(main.includes(`id="${h.slice(1)}"`), `${f} ${h}`).toBe(true); continue; }
    expect(fs.existsSync(path.join(ROOT, path.dirname(f), h.split("#")[0].split("?")[0])), `${f} ${h}`).toBe(true);
  }
};
const GOOD_SCREEN = `Scaffold(
  appBar: AppBar(title: Text('Әдет')),
  body: Column(
    children: [
      Row(children: [
        Expanded(child: Container(height: 48, color: Colors.indigo, child: Center(child: Text('Бүгін', style: TextStyle(color: Colors.white))))),
        Expanded(child: Container(height: 48, color: Colors.grey.shade300, child: Center(child: Text('Апта')))),
        Expanded(child: Container(height: 48, color: Colors.grey.shade300, child: Center(child: Text('Ай')))),
      ]),
      Expanded(child: ListView(children: [
        ListTile(leading: Icon(Icons.water_drop), title: Text('Су ішу'), trailing: Checkbox(value: true, onChanged: (v) {})),
        ListTile(leading: Icon(Icons.directions_run), title: Text('Жүгіру'), trailing: Checkbox(value: false, onChanged: (v) {})),
        ListTile(leading: Icon(Icons.menu_book), title: Text('Кітап оқу'), subtitle: Text('Аптасына 5 рет'), trailing: Checkbox(value: false, onChanged: (v) => setState(() {}))),
      ])),
    ],
  ),
  floatingActionButton: FloatingActionButton(onPressed: () {}, child: Icon(Icons.add)),
)`;

test("1-модуль: 10 сабақ 7 кезеңнен, 5 негізгі + 3 зертхана + тапсырма + жоба; әр сабақта 4 сұрақ, 3 тармақ, бір құрал; академия беті", () => {
  const tools = new Set(), kinds = [];
  let quiz = 0;
  for (const f of ["index", ...IDS].map((x) => `academy/mobile/${x}.html`)) {
    const html = read(f), main = html.slice(html.indexOf("<article"), html.indexOf("</article>"));
    expect(html, f).not.toMatch(/INSIDE TECH|Ұстаз/);
    links(f, main);
    if (f.endsWith("index.html")) continue;
    for (const id of ["mission", "theory", "tool", "practice", "challenge", "debug", "quiz"]) expect(main, `${f} #${id}`).toContain(`id="${id}"`);
    expect(main.match(/<small>(\d+) мин<\/small><\/a><\/li>/g).map((x) => +x.match(/\d+/)[0]).reduce((a, b) => a + b), f).toBe(180);
    kinds.push(main.match(/<p class="mk-k">([^·<]+) ·/)[1].trim());
    const qs = main.match(/<fieldset class="mk-q" data-a="\d">/g);
    expect(qs.length, f).toBe(4);
    quiz += qs.length;
    expect(main.match(/data-ck="/g).length, f).toBe(3);
    tools.add(main.match(/data-tool="([a-z]+)"/)[1]);
    expect(main, f).not.toMatch(/=&amp;gt;|&lt;b&gt;/);   // шикі HTML екі рет экрандалмаған
  }
  expect(kinds).toEqual([...Array(5).fill("Негізгі сабақ"), ...Array(3).fill("Зертхана"), "Күрделі дербес тапсырма", "Модуль жобасы"]);
  expect([...tools].sort()).toEqual(["device", "loop", "model", "net", "nulls", "passport", "phone", "pipeline", "streak"]);
  const idx = read("academy/mobile/index.html");
  expect([...idx.matchAll(/data-mk-lid="(m\d\d)"/g)].map((m) => m[1])).toEqual(IDS);
  expect(idx).toContain(`<li><b>${IDS.length}</b><span>сабақ</span></li><li><b>${quiz}</b><span>тест сұрағы</span></li><li><b>${tools.size}</b><span>интерактив құрал</span></li>`);
  expect(idx.match(/data-pack="/g).length).toBe(8);
  expect(idx).toContain('id="pro-mobile"');
  expect(idx).toMatch(/Dart коды браузерде орындалмайды/);
  // бағдарлама беті 1-модульдің ашық сабақтарына сілтейді
  const prog = read("academy/pro/mobile.html");
  expect(prog).toContain("<li><b>10</b><span>ашық сабақ</span></li>");
  for (const id of IDS) expect(prog).toContain(`href="../../academy/mobile/${id}.html"`);
});

test("құралдар: Device Laboratory, null safety, коллекция конвейері, event loop", async ({ page }) => {
  const errors = collectErrors(page);
  // 1. dp есебі: 4 × 96 dp шағын телефонда 2×16 + 4×96 + 3×12 = 452 → 92 dp шығады
  await page.goto("academy/mobile/m01.html");
  const dv = page.locator('[data-tool="device"]');
  await expect(dv.locator("[data-t] tr").first()).toContainText("92 dp шықты");
  await expect(dv.locator("[data-t] tr").nth(1)).toContainText("59 dp шықты");
  await expect(dv.locator("[data-t] tr").nth(3).locator("td").nth(5)).toHaveText("1 600");   // 800 dp × 2
  await expect(dv.locator(".mb-dev.is-bad")).toHaveCount(4);   // биіктігі 40 dp < 48
  await expect(dv.locator("[data-n]")).toHaveText("Шағын телефон, 360 dp: қатарға 452 dp керек, 92 dp экранға сыймай тұр.");
  await expect(dv.locator("[data-w]")).toBeHidden();
  await dv.locator("[name=s]").fill("-5");   // шектен шыққан мән үнсіз өзгермейді
  await expect(dv.locator("[data-w]")).toHaveText("«Аралығы»: 0 мен 200 аралығындағы сан керек, есепке 0 алынды.");
  await expect(dv.locator("[name=s]")).toHaveAttribute("aria-invalid", "true");
  await dv.locator("[name=s]").fill("12");
  await dv.locator("[name=mode]").selectOption("expanded");
  await dv.locator("[name=h]").fill("48");
  await dv.locator("[name=scale]").selectOption("1.3");
  await expect(dv.locator("[data-t] tr").first()).toContainText("≈80,1 dp");   // 8 әріп × 0,55 × 14 × 1,3; батырма 73 dp
  await dv.locator("[name=n]").fill("3");
  await expect(dv.locator("[data-n]")).toContainText("✓");
  await expect(dv.locator(".mb-dev.is-bad")).toHaveCount(0);
  expect((await store(page)).device).toMatchObject({ pack: true, n: 3, mode: "expanded", scale: 1.3 });
  // 2. компилятор сияқты ойла: бірінші жауап бекітіледі, түсіндірме ашылады; 12-ден 12
  await page.goto("academy/mobile/m02.html");
  const nl = page.locator('[data-tool="nulls"]');
  await nl.locator('[name=nl3][value="0"]').check();
  await expect(nl.locator('[data-i="3"]')).toHaveClass(/is-no/);
  await expect(nl.locator('[data-i="3"] [data-r]')).toContainText("Null check operator used on a null value");
  await nl.locator('[name=nl3][value="2"]').click();   // жауап өзгермейді
  await expect(nl.locator('[name=nl3][value="0"]')).toBeChecked();
  await nl.getByRole("button", { name: "Қайта бастау" }).click();
  await nl.locator("[name=nl0]").first().focus();   // пернетақта: көрсеткіш жүреді, жауапты тек бос орын бекітеді
  await page.keyboard.press("ArrowDown");
  await expect(nl.locator("input:checked")).toHaveCount(0);
  const ANS = [0, 1, 0, 2, 0, 1, 1, 2, 0, 1, 0, 2];
  for (const [i, a] of ANS.entries()) await nl.locator(`[name=nl${i}][value="${a}"]`).check();
  await expect(nl.locator("[data-n]")).toContainText("Дұрыс: 12 / 12");
  await expect(nl.locator('[data-i="11"] [data-r]')).toContainText("LateInitializationError");
  expect((await store(page)).nulls.score).toBe(12);
  // 3. коллекция конвейері: типтер әр қадамда, Dart сияқты қате, үш тапсырма
  await page.goto("academy/mobile/m03.html");
  const pp = page.locator('[data-tool="pipeline"]');
  await pp.getByRole("button", { name: "+ map" }).click();
  await expect(pp.locator("[data-res]")).toHaveText("[Су ішу, Жүгіру, Код жазу, Сурет салу]");
  await expect(pp.locator("[data-type]")).toContainText("List<String>");
  await expect(pp.locator("[data-code]")).toHaveText("final result = habits\n    .where((h) => h.done >= h.goal)\n    .map((h) => h.name)\n    .toList();");
  await pp.getByRole("button", { name: "Тапсырманы тексеру" }).click();
  await expect(pp.locator("[data-msg]")).toHaveText("✓ Дұрыс: нәтиже тапсырмаға сай.");
  await pp.getByRole("button", { name: "+ where" }).click();   // map-тан кейін String-те done жоқ
  await expect(pp.locator("[data-res]")).toHaveText("The getter 'done' isn't defined for the type 'String'.");
  await pp.locator('[data-del="2"]').click();
  await pp.locator('li[data-i="0"] [data-arg]').selectOption("health");
  await pp.locator('li[data-i="1"] [data-arg]').selectOption("done");
  await pp.getByRole("button", { name: "+ fold" }).click();
  await expect(pp.locator("[data-res]")).toHaveText("13");
  await expect(pp.locator("[data-type]")).toContainText("int");
  await pp.locator("[data-task]").selectOption("health");
  await pp.getByRole("button", { name: "Тапсырманы тексеру" }).click();
  for (let i = 0; i < 3; i++) await pp.locator('[data-del="0"]').click();
  for (const op of ["sort", "take", "map"]) await pp.getByRole("button", { name: "+ " + op }).click();
  await pp.locator('li[data-i="1"] [data-arg]').selectOption("3");
  await expect(pp.locator("[data-res]")).toHaveText("[Су ішу, Ағылшын сөздері, Код жазу]");
  await expect(pp.locator("[data-code]")).toContainText("..sort((a, b) => b.done.compareTo(a.done)))");
  await pp.locator("[data-task]").selectOption("top3");
  await pp.getByRole("button", { name: "Тапсырманы тексеру" }).click();
  await expect(pp.locator("[data-solved] .is-ok")).toHaveCount(3);
  expect((await store(page)).pipeline.solved.sort()).toEqual(["goal", "health", "top3"]);
  // 5. event loop: дұрыс және қате болжам, қадамдар
  await page.goto("academy/mobile/m05.html");
  const p1 = page.locator('[data-tool="loop"] [data-p="0"]'), p4 = page.locator('[data-tool="loop"] [data-p="3"]');
  for (const o of ["1", "2", "3", "4"]) await p1.locator(`[data-o="${o}"]`).click();
  await p1.getByRole("button", { name: "Тексеру", exact: true }).click();
  await expect(p1.locator("[data-msg]")).toContainText("✗ Рет басқа");
  await p1.getByRole("button", { name: "Тазалау" }).click();
  for (const o of ["1", "4", "3", "2"]) await p1.locator(`[data-o="${o}"]`).click();
  await p1.getByRole("button", { name: "Тексеру", exact: true }).click();
  await expect(p1.locator("[data-msg]")).toContainText("✓ Дұрыс");
  await p1.getByRole("button", { name: "Қадамдап көру" }).click();
  await expect(p1.locator(".mb-stn")).toContainText("1 / 8");
  for (let i = 0; i < 7; i++) await p1.getByRole("button", { name: "Келесі →" }).click();
  await expect(p1.locator(".mb-stn")).toContainText("8 / 8");
  await expect(p1.locator(".mb-qs > div").nth(3).locator("li")).toHaveText(["1", "4", "3", "2"]);
  for (const o of ["a", "f", "c", "d", "b", "e"]) await p4.locator(`[data-o="${o}"]`).click();
  await p4.getByRole("button", { name: "Тексеру", exact: true }).click();
  await expect(p4.locator("[data-msg]")).toContainText("✓ Дұрыс");
  await expect(page.locator('[data-tool="loop"] [data-n]')).toContainText("2 / 4");
  expect((await store(page)).loop.solved).toEqual({ p1: true, p4: true });
  expect(errors).toEqual([]);
});

test("құралдар: класс құрастырушы (JSON Dart ережесімен), Virtual Phone, желі симуляторы, мутанттар", async ({ page }) => {
  const errors = collectErrors(page);
  // 4. модель: жоқ кілт пен мәтін-сан Dart хабарымен құлайды; ? және JSON түзетілгенде бәрі оқылады
  await page.goto("academy/mobile/m04.html");
  const md = page.locator('[data-tool="model"]');
  await expect(md.locator("[data-r] li").nth(0)).toHaveClass("is-ok");
  await expect(md.locator("[data-r] li").nth(1)).toContainText("type 'Null' is not a subtype of type 'int' in type cast");
  await expect(md.locator("[data-r] li").nth(2)).toContainText("type 'String' is not a subtype of type 'int' in type cast");
  await md.locator('tr[data-i="2"] [data-k=nullable]').check();
  await expect(md.locator("[data-r] li").nth(1)).toHaveClass("is-ok");
  await expect(md.locator("[data-code]")).toContainText("done: json['done'] as int?,");
  await md.locator("[name=json]").fill(read("tools/academy/mobile_content.py").match(/MODEL_JSON = """([\s\S]*?)"""/)[1].replace('"goal": "5"', '"goal": 5'));
  await expect(md.locator("[data-r] .is-ok")).toHaveCount(3);
  await md.locator('tr[data-i="1"] [data-k=name]').fill("Goal");
  await expect(md.locator("[data-c] .is-no")).toContainText("«Goal» атауын өзгерт");
  await md.locator('tr[data-i="1"] [data-k=name]').fill("goal");
  expect((await store(page)).model).toMatchObject({ ok: true, parsed: 3 });
  // 7. сервердің 5 жазбасы: snake_case кілт, int пен double, null күн, жоқ тегтер
  await page.goto("academy/mobile/m07.html");
  const api = page.locator('[data-tool="model"]');
  await expect(api.locator("[data-r] li").first()).toContainText("өріс goalPerWeek");
  await api.locator('tr[data-i="2"] [data-k=key]').fill("goal_per_week");
  const add = async (i, name, type, nullable, key) => {
    await api.getByRole("button", { name: "+ өріс" }).click();
    const tr = api.locator(`tr[data-i="${i}"]`);
    await tr.locator("[data-k=name]").fill(name);
    await tr.locator("[data-k=type]").selectOption(type);
    if (nullable) await tr.locator("[data-k=nullable]").check();
    await tr.locator("[data-k=key]").fill(key);
  };
  await add(3, "done", "int", true, "done");
  await add(4, "progress", "int", false, "progress");
  await expect(api.locator("[data-r] li").first()).toContainText("type 'double' is not a subtype of type 'int' in type cast");
  await api.locator('tr[data-i="4"] [data-k=type]').selectOption("double");
  await add(5, "startDate", "DateTime", false, "start_date");
  await expect(api.locator("[data-r] li").nth(3)).toContainText("type 'Null' is not a subtype of type 'String' in type cast");
  await api.locator('tr[data-i="5"] [data-k=nullable]').check();
  await add(6, "tags", "List<String>", true, "tags");
  await expect(api.locator("[data-r] .is-ok")).toHaveCount(5);
  await api.locator('tr[data-i="0"] [data-k=nullable]').check();   // id әрқашан бар: ? артық
  await expect(api.locator("[data-c] .is-no")).toContainText("«id» серверде әрқашан бар");
  await api.locator('tr[data-i="0"] [data-k=nullable]').uncheck();
  await expect(api.locator("[data-c] .is-no")).toHaveCount(0);
  await expect(api.locator("[data-code]")).toContainText("progress: (json['progress'] as num).toDouble(),");
  await expect(api.locator("[data-code]")).toContainText("startDate: json['start_date'] == null ? null : DateTime.parse(json['start_date'] as String),");
  expect((await store(page)).api).toMatchObject({ ok: true, parsed: 5, records: 5, mapped: 7 });
  // 7-сабақтың «Сынап көр» тізімі (құрал 4-сабақтағымен ортақ, сондықтан tries.spec.js-те емес, осында)
  const tr = page.locator(".mk-try li"), trOk = page.locator(".mk-try li.is-ok");
  await expect(tr).toHaveCount(3);
  await expect(trOk).toHaveCount(1);
  await expect(tr.nth(2)).toHaveClass("is-ok");   // progress int болғанда 0 мен 1 ғана (2- және 3-жазба) өтті
  await api.locator('tr[data-i="6"] [data-k=nullable]').uncheck();   // tags жоқ 5-жазба ғана құлайды
  await expect(tr.nth(0)).toHaveClass("is-ok");
  await api.locator('tr[data-i="6"] [data-k=nullable]').check();
  await api.locator('tr[data-i="5"] [data-k=type]').selectOption("String");
  await expect(tr.nth(1)).toHaveClass("is-ok");
  expect((await store(page)).tries).toEqual({ api: [1, 1, 1] });
  await page.reload();
  await expect(trOk).toHaveCount(3);
  // 6. Virtual Phone: бастапқы кодта 120 px overflow; Flutter қателері; түзетілген экран бес талаптан өтеді
  await page.goto("academy/mobile/m06.html");
  const ph = page.locator('[data-tool="phone"]');
  await expect(ph.locator("[data-con]")).toContainText("A RenderFlex overflowed by 120 pixels on the right.");
  await expect(ph.locator("[data-scr] .mb-ovf-r")).toHaveCount(1);
  await ph.locator("[name=dev]").selectOption("412");
  await expect(ph.locator("[data-con]")).toContainText("overflowed by 68 pixels");
  const code = ph.locator("[name=code]"), run = ph.getByRole("button", { name: "Іске қосу" });
  await code.fill("Scaffold(body: Column(children: [Text('Менің әдеттерім'), ListView(children: [ListTile(title: Text('Су ішу'))])]))");
  await run.click();
  await expect(ph.locator("[data-con]")).toContainText("Vertical viewport was given unbounded height.");
  await expect(ph.locator("[data-scr] .fx-blank")).toHaveText("Экран сызылмады: орналасу қатесі. Хабары консольде.");   // Flutter де орналасу қатесінде қызыл экран емес, бос орын қалдырады
  await expect(ph.locator("[data-scr] .fx-red")).toHaveCount(0);
  await code.fill("Scaffold(body: Column(children: [Column(children: [Expanded(child: Text('a'))])]))");
  await run.click();
  await expect(ph.locator("[data-con]")).toContainText("RenderFlex children have non-zero flex but incoming height constraints are unbounded.");
  await code.fill("Scaffold(body: Container(alignment: Alignment.center, color: Colors.grey[300], child: Text(')')))");   // жол ішіндегі жақша - мәтін
  await run.click();
  await expect(ph.locator("[data-con]")).toContainText("✓ Қате жоқ.");
  // орналасу - Flutter ережесімен: шектеу төмен, өлшем жоғары
  const lay = async (body) => { await code.fill(`Scaffold(body: ${body})`); await run.click(); };
  await ph.locator("[name=dev]").selectOption("360");
  const size = (sel) => ph.locator("[data-scr] " + sel).first().evaluate((e) => [e.style.left, e.style.top, e.style.width, e.style.height].map(parseFloat));
  await lay("Column(children: [Card(child: Padding(padding: EdgeInsets.all(16), child: Column(children: [Text('3 / 5 әдет орындалды'), Row(children: [Expanded(child: ElevatedButton(onPressed: () {}, child: Text('Барлығын көру'))), Expanded(child: OutlinedButton(onPressed: () async { await open(); }, child: Text('Статистика')))])])))])");
  await expect(ph.locator("[data-con]")).toHaveText("✓ Қате жоқ.");   // 6-сабақтың дербес тапсырмасы: карта бар енді алады, батырмалар сыяды
  expect((await size(".fx-card"))[2]).toBe(352);
  await lay("Padding(padding: EdgeInsets.all(16), child: Column(children: [Text('Бас'), Expanded(child: ListView(children: [ListTile(title: Text('Су ішу'))]))]))");
  expect((await size(".fx-list"))[3]).toBeGreaterThan(500);   // Padding ішіндегі Expanded-тің биіктігі 0 болып қалмайды
  for (const m of ["center", "end", "spaceEvenly"]) {
    await lay(`Row(mainAxisAlignment: MainAxisAlignment.${m}, children: [Container(width: 200, height: 40), Container(width: 200, height: 40)])`);
    await expect(ph.locator("[data-con]")).toContainText("overflowed by 40 pixels on the right");
  }
  await lay("Row(children: [Expanded(flex: 2, child: Container(width: 10, height: 48)), Expanded(child: Container(width: 160, height: 48))])");
  expect(await ph.locator("[data-scr] .fx-box").evaluateAll((l) => l.map((e) => e.style.width))).toEqual(["240px", "120px"]);   // Expanded ішінде width елеусіз
  await lay("Column(children: [Text('Сәлем')])");
  expect((await size(".fx-txt"))[0]).toBe(0);   // Column ені баласына тең, сондықтан мәтін экранның сол шетінде
  await lay("Wrap(children: [])");
  await expect(ph.locator("[data-con]")).toContainText("The method 'Wrap' isn't defined.");
  await ph.locator("[name=dev]").selectOption("412");
  await code.fill("Scaffold(body: Text(colour: Colors.red))");
  await run.click();
  await expect(ph.locator("[data-con]")).toContainText("1:16: 1 positional argument(s) expected, but 0 found.");
  await code.fill("Scaffold(body: Text('a', colour: Colors.red))");
  await run.click();
  await expect(ph.locator("[data-con]")).toContainText("1:26: The named parameter 'colour' isn't defined.");
  await code.fill("Scaffold(body: Center(child: ElevatedButton(child: Text('Қосу'))))");
  await run.click();
  await expect(ph.locator("[data-con]")).toContainText("The named parameter 'onPressed' is required, but there's no corresponding argument.");
  await code.fill("Scaffold(body: Row(children: [Expanded(child: Text('a'))]),");
  await run.click();
  await expect(ph.locator("[data-con]")).toContainText("Expected ')' to close 'Scaffold('.");
  await code.fill("<img src=x onerror=alert(1)>");
  await run.click();
  await expect(ph.locator("[data-con]")).toContainText("Expected an expression");
  await expect(ph.locator("img")).toHaveCount(0);
  await code.fill(GOOD_SCREEN);
  await run.click();
  await expect(ph.locator("[data-con]")).toContainText("✓ Қате жоқ.");
  await expect(ph.locator("[data-c] .is-ok")).toHaveCount(5);
  await expect(ph.locator("[data-scr] .fx-tile")).toHaveCount(3);
  await expect(ph.locator("[data-scr] .fx-appbar")).toHaveText("Әдет");
  await expect(ph.locator("[data-scr] .fx-check.is-on")).toHaveCount(1);
  await expect(ph.locator("[data-scr] .fx-fab")).toHaveText("+");
  expect((await store(page)).phone).toMatchObject({ ok: true, tiles: 3 });
  // 8. желі: әдепкі саясат - бос экран, мәңгі күту, қатып қалу; дұрыс саясатта жаман нәтиже жоқ
  await page.goto("academy/mobile/m08.html");
  const nt = page.locator('[data-tool="net"]');
  await expect(nt.locator("[data-c]")).toContainText("Мәңгі күту: timeout жоқ");
  await expect(nt.locator("[data-c]")).toContainText("Бос экран: қате күйі жоқ");
  await expect(nt.locator("[data-t] tr").nth(3).locator("td").nth(1)).toHaveText("0 / 10");
  await expect(nt.locator("[data-c] li").first()).toHaveText("✗ Төрт желідегі жаман нәтиже: 26 (керегі 0)");
  for (const n of ["backoff", "loading", "error", "cache", "banner"]) await nt.locator(`[name=${n}]`).check();
  await nt.locator("[name=retries]").selectOption("2");
  await nt.locator("[name=timeout]").selectOption("2");
  await expect(nt.locator("[data-c] .is-no")).toContainText("Баяу 3G-де жаңа дерек: 6 / 10");
  await nt.locator("[name=timeout]").selectOption("8");
  await expect(nt.locator("[data-c] .is-no")).toHaveCount(0);
  await expect(nt.locator("[data-code]")).toContainText(".timeout(const Duration(seconds: 8))");
  expect((await store(page)).net).toMatchObject({ ok: true, bad: 0, g3: 10, flaky: 9 });
  // 9. мутанттар: кәдімгі тест ешкімді ұстамайды; шекаралар бесеуін де ұстайды; қате тест белгіленеді
  await page.goto("academy/mobile/m09.html");
  const sk = page.locator('[data-tool="streak"]');
  const addTest = async (offs, exp) => { await sk.locator("[name=offs]").fill(offs); await sk.locator("[name=exp]").fill(exp); await sk.getByRole("button", { name: "Тест қосу" }).click(); };
  await addTest("0, −1, −2", "3");   // сабақтағы «−» белгісімен көшірілген
  await expect(sk.locator("[data-l] li").first()).toContainText("ешбір мутантты ұстамады");
  await addTest("-1, -1, -3", "1");
  await expect(sk.locator("[data-m] .is-ok")).toHaveCount(3);
  await expect(sk.locator("[data-m] li").nth(1)).toContainText("Бір күнгі қайталанған белгіні бөлек күн деп санайды");
  await addTest("", "0");
  await addTest("-5", "0");
  await expect(sk.locator("[data-m] .is-ok")).toHaveCount(5);
  await addTest("-1, -2", "1");   // спецификация бойынша 2: қате тест
  await expect(sk.locator("[data-l] li.is-no")).toContainText("Қате тест");
  expect((await store(page)).streak).toMatchObject({ killed: 5, invalid: 1, ok: false });
  await sk.locator('[data-del="4"]').click();
  await expect(sk.locator("[data-code]")).toContainText("expect(streak(days([-1, -1, -3]), today), 1);");
  expect((await store(page)).streak).toMatchObject({ killed: 5, invalid: 0, count: 4, ok: true });
  expect(errors).toEqual([]);
});

test("паспорт пен пакет құралдардың дерегінен: академия беті, дайындық, README мен JSON", async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto("academy/mobile/index.html");
  await expect(page.locator("[data-mk-pack]")).toHaveText("0 / 8 дайын");
  await page.evaluate(() => localStorage.setItem("ao17:mobile", JSON.stringify({
    device: { pack: true, n: 3, mode: "expanded", height: 48, scale: 1.3, form: {} }, nulls: { score: 11, answered: 12, ans: {} },
    pipeline: { steps: [], solved: ["goal", "health", "top3"] }, loop: { solved: { p1: true, p2: true, p3: true, p4: true } },
    phone: { ok: true, tiles: 3, res: { fit: true }, code: "Scaffold()" }, api: { ok: true, records: 5, parsed: 5, mapped: 7, code: "class Habit {}" },
    net: { ok: true, bad: 0, g3: 10, flaky: 9, policy: { timeout: "8", retries: "2", backoff: true, cache: true } }, streak: { ok: true, killed: 5, count: 4, tests: [] },
  })));
  await page.reload();
  await expect(page.locator("[data-mk-pack]")).toHaveText("8 / 8 дайын: паспортты қорғауға болады ✓");
  await page.goto("academy/mobile/m10.html");
  const ps = page.locator('[data-tool="passport"]');
  await expect(ps.locator(".au-parts li.is-ok")).toHaveCount(8);
  await expect(ps).toContainText("Simulated Industry Project");
  await expect(ps.locator(".au-parts li").nth(6)).toContainText("Timeout 8 с, 2 қайталау (өсетін кідіріс), кэш бар; баяу 3G-де 10 / 10");
  await ps.locator("[name=goal]").fill("Спорт мектебінің оқушылары күнделікті әдетін 10 секундта белгілейді");
  await ps.locator("[name=user]").fill("12-17 жастағы оқушы");
  await ps.locator("[name=notInScope]").fill("Синхрондау жоқ\nХабарландыру жоқ\nТек қазақ тілі");
  await expect(ps.locator("[data-n]")).toContainText("Дайындығы: 11 / 11");
  const goal = ps.locator("[name=goal]"), first = page.locator(".mk-try li").first();
  await expect(first).toHaveClass("is-ok");
  // бүлінген сақталым құралды құлатпайды; жас өлшем емес, сөзбен жазылған сан - өлшем; мысал дайын бөлім болып саналмайды
  const keep = await page.evaluate(() => { const s = localStorage.getItem("ao17:mobile"); localStorage.setItem("ao17:mobile", JSON.stringify({ device: null, loop: { solved: "x" }, net: { policy: null }, phone: [], pipeline: { steps: [null], solved: 5 } })); return s; });
  await page.reload();
  await expect(ps.locator(".au-parts li.is-no")).toHaveCount(8);
  await expect(ps).not.toContainText("undefined");
  await goal.fill("12-17 жастағы оқушылар әдетін оңай белгілей алады");
  await expect(first).not.toHaveClass("is-ok");
  await goal.fill("Оқушылар әдетін он секундта белгілейтін қосымша");
  await expect(first).toHaveClass("is-ok");
  await goal.fill("");
  await ps.getByRole("button", { name: "Мысалды толтыру" }).click();
  await expect(ps.locator("[data-n]")).toHaveText("Дайындығы: 0 / 11");
  await page.evaluate((s) => localStorage.setItem("ao17:mobile", s), keep);
  await page.reload();
  const [dl] = await Promise.all([page.waitForEvent("download"), ps.getByRole("button", { name: "JSON-ға жүктеу" }).click()]);
  expect(dl.suggestedFilename()).toBe("ao17-mobile-passport.json");
  const j = JSON.parse(fs.readFileSync(await dl.path(), "utf8"));
  expect(j).toMatchObject({ format: "ao17-mobile-passport", version: 1, simulated: true, api: { mapped: 7 } });
  expect(j.notInScope).toHaveLength(3);
  expect(j.parts.every((p) => p.ready)).toBe(true);
  // бір бөлім дайын емес болса, сабағына сілтейді
  await page.evaluate(() => { const s = JSON.parse(localStorage.getItem("ao17:mobile")); s.streak.ok = false; localStorage.setItem("ao17:mobile", JSON.stringify(s)); });
  await page.reload();
  await expect(ps.locator('.au-parts li.is-no a[href="m09.html#tool"]')).toHaveCount(1);
  expect(errors).toEqual([]);
});

test("басты бет, мәзір, футер Mobile академиясына апарады", async ({ page }) => {
  // академия карталары каталогта: «Платформа туралы» оларды қайталамайды
  await page.goto("academies.html");
  const card = page.locator('#acat-uni a.acat-card[data-id="mobile"]');
  await expect(card).toHaveAttribute("href", "academy/mobile/index.html");
  await expect(card.locator(".acat-name")).toHaveText("Мобильді қосымша инженериясы");
  // академияның тура сілтемесі енді футерде емес, басты беттің академиялар тізімінде
  expect(await (await page.request.get("index.html")).text()).toMatch(/<a class="hw-ac" href="academy\/mobile\/index\.html"[^\n]*<span class="hw-an">Мобильді қосымша инженериясы<\/span>/);
  await page.click(".course-pill");
  await expect(page.locator('.course-menu .cm-ac[href$="academy/mobile/index.html"]')).toHaveCount(1);
  await page.goto("academy/mobile/m01.html");
  await expect(page.locator(".ac-crumb a").first()).toHaveAttribute("href", "../../academies.html?g=uni");
});

test("360px: академия мен сабақтар көлденең жылжымайды, Virtual Phone экранға сыяды; axe таза", async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, reducedMotion: "reduce" });
  await blockFonts(ctx);
  const page = await ctx.newPage();
  for (const u of ["academy/mobile/index.html", ...IDS.map((x) => `academy/mobile/${x}.html`)]) {
    await page.goto(u);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), u).toBe(true);
  }
  await page.goto("academy/mobile/m06.html");
  const fr = await page.locator("[data-fw]").boundingBox();
  expect(fr.x >= 0 && fr.x + fr.width <= 360).toBe(true);
  for (const u of ["academy/mobile/index.html", "academy/mobile/m01.html", "academy/mobile/m02.html", "academy/mobile/m03.html", "academy/mobile/m05.html", "academy/mobile/m06.html", "academy/mobile/m07.html", "academy/mobile/m08.html", "academy/mobile/m09.html", "academy/mobile/m10.html"]) {
    await page.goto(u);
    if (u.endsWith("m02.html")) await page.locator('[name=nl0][value="1"]').check();
    if (u.endsWith("m05.html")) await page.getByRole("button", { name: "Қадамдап көру" }).first().click();
    await page.addScriptTag({ content: AXE });
    const v = await page.evaluate(async () => (await axe.run(document.getElementById("main"), { runOnly: ["wcag2a", "wcag2aa"], resultTypes: ["violations"] })).violations
      .filter((x) => ["serious", "critical"].includes(x.impact)).map((x) => `${x.id}: ${x.nodes.length} (${x.nodes[0].html.slice(0, 140)})`));
    expect(v, u).toEqual([]);
  }
  await ctx.close();
});

test("сабақ телефонда: бағалау кестесі тізім болады, сыймаған кестенің шеті көлеңкеленеді, карточка соңындағы батырмалар жабыспайды", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("academy/robotics/r01.html");
  const rub = page.locator(".wr .wg-tb"), row = rub.locator("tbody tr").first();
  expect(await rub.evaluate((e) => e.scrollWidth <= e.clientWidth + 1)).toBe(true);
  await expect(row.locator("button small")).toHaveText(["Бастапқы", "Жақсы", "Өте жақсы"]);
  const b = await row.locator("button").evaluateAll((l) => l.map((x) => { const r = x.getBoundingClientRect(); return [r.top, r.bottom, r.right]; }));
  b.forEach((r, i) => { expect(r[1] - r[0]).toBeGreaterThanOrEqual(44); expect(r[2]).toBeLessThanOrEqual(360); if (i) expect(r[0]).toBeGreaterThan(b[i - 1][1] + 4); });
  await row.locator("button").nth(1).click();
  await expect(row.locator("button").nth(1)).toHaveAttribute("aria-pressed", "true");
  await expect(row.locator("button").nth(1)).toHaveAccessibleName(/^Кодтың дұрыстығы\. Жақсы үшеуі де жүреді/);   // кең экранда да, экран оқығышта да деңгейі айтылады
  // карточканың соңы
  await page.locator('.wg-nav [data-wing="k"]').click();
  const k = page.locator("#wp-k"), end = k.locator(".wk-e");
  for (let i = 0; i < 40 && !(await end.count()); i++) { await k.locator(".wk-c").click(); await k.locator('.wk-a [data-g="2"]').click(); }
  const [p, q] = await end.locator(".btn").evaluateAll((l) => l.map((x) => { const r = x.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom }; }));
  expect(Math.max(q.t - p.b, q.l - p.r)).toBeGreaterThanOrEqual(8);
  // сыймаған кесте: көлеңке қабаты орнында, кесте сырғиды; кең экранда бағалау кестесі кесте күйінде қалады
  await page.goto("academy/business/b04.html");
  const wide = await page.locator(".wg-tb").evaluateAll((l) => l.filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => getComputedStyle(e).backgroundAttachment));
  expect(wide.length).toBeGreaterThan(0);
  expect(wide.every((x) => x.startsWith("local, local, scroll, scroll"))).toBe(true);
  // құрал ішіндегі кестелер де сондай қапта: көлеңкесіз кесілетіні жоқ (әр құралдың өз класы бар)
  for (const u of ["agi/a08", "robotics/r08", "world/w03"]) {
    await page.goto(`academy/${u}.html`);
    await expect(page.locator(".mk-app table").first()).toBeVisible();
    const cut = await page.locator(".mk-app table").evaluateAll((l) => l.map((t) => [t, t.closest(".mk-tw") || t.parentElement]).filter(([t, w]) => Math.max(t.scrollWidth, w.scrollWidth) > w.clientWidth + 1).map(([, w]) => getComputedStyle(w).backgroundAttachment.startsWith("local, local, scroll, scroll")));
    expect(cut.length, u).toBeGreaterThan(0);
    expect(cut.every(Boolean), u).toBe(true);
  }
  // ұзын кестенің жабысқақ тақырыбы мөлдір емес: астынан сырғыған жолдар көрінбейді
  await page.goto("academy/finance/f07.html");
  expect(await page.locator(".fn-sched thead th").first().evaluate((e) => { const c = document.createElement("canvas").getContext("2d", { willReadFrequently: true }); c.fillStyle = getComputedStyle(e).backgroundColor; c.fillRect(0, 0, 1, 1); return c.getImageData(0, 0, 1, 1).data[3]; })).toBe(255);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("academy/robotics/r01.html");
  await expect(row.locator("button small").first()).toBeHidden();
  expect(await rub.locator("tr").nth(1).evaluate((e) => getComputedStyle(e).display)).toBe("table-row");
});
