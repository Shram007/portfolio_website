import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";
const out = process.argv[2];
const browser = await chromium.launch({ channel: "chrome", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const errors = [];

async function scene(name, { idea, width = 1280, height = 720, dark = false, touch = false, reduce = false, act }) {
  const ctx = await browser.newContext({ viewport: { width, height }, colorScheme: dark ? "dark" : "light", hasTouch: touch, reducedMotion: reduce ? "reduce" : "no-preference" });
  const page = await ctx.newPage();
  page.on("console", (m) => ["error", "warning"].includes(m.type()) && errors.push(`${name}: ${m.text().slice(0, 400)}`));
  page.on("pageerror", (e) => errors.push(`${name}: ${e.message}`));
  try {
    await page.goto(`http://localhost:3201/ideas/${idea}`);
    await page.waitForLoadState("networkidle");
    await page.evaluate(() => document.fonts.ready);
    await page.clock.install(); await page.clock.pauseAt(Date.now() + 5000);
    let frame = 0; const film = act.film && `${out}/film-${name}`; if (film) mkdirSync(film, { recursive: true });
    const t = {
      page,
      // move time on; a film keeps every frame
      run: async (ms) => { for (let m = 0; m < ms; m += 33.34) { await page.clock.runFor(33); if (film) await page.screenshot({ path: `${film}/${String(frame++).padStart(4, "0")}.jpg`, type: "jpeg", quality: 90 }); } },
      snap: (n) => page.screenshot({ path: `${out}/${name}-${n}.png` }),
      name: (n) => page.locator("#projects").getByRole("button", { name: n }).first(),
    };
    await act(t);
  } catch (e) { console.log(`FAILED ${name}: ${e.message}`); }
  await ctx.close();
}
const act = (f, film = false) => Object.assign(f, { film });
const still = (idea, dark, extra = {}) => ({ idea, dark, ...extra, act: act(async (t) => { await t.run(3500); await t.snap("rest"); await t.name(idea === "1" ? /Voice Tutor/ : "Voice Tutor").hover(); await t.run(1500); await t.snap("hover"); await t.page.mouse.down(); await t.page.mouse.up(); for (const i of [1, 2, 3]) { await t.run(400); await t.snap(`open${i}`); } await t.run(1500); await t.snap("open"); await t.page.keyboard.press("Escape"); await t.run(500); await t.snap("close"); await t.run(1500); console.log(name, "dialogs left", await t.page.locator("dialog[open]").count()); }) });
let name = "";
const jobs = [];
for (const idea of ["1", "2", "3"]) {
  jobs.push([`i${idea}-light`, still(idea, false)]);
  jobs.push([`i${idea}-dark`, still(idea, true, { width: 1440, height: 900 })]);
  jobs.push([`i${idea}-phone`, { idea, width: 390, height: 844, touch: true, act: act(async (t) => { await t.run(3500); await t.snap("rest"); await t.name(idea === "1" ? /Voice Tutor/ : "Voice Tutor").tap(); await t.run(600); await t.snap("open1"); await t.run(2400); await t.snap("open"); }) }]);
}
await Promise.all([0, 1, 2, 3].map(async () => { for (let j; (j = jobs.shift()); ) await scene(...j); }));
console.log("console:", errors.length, [...new Set(errors)].slice(0, 8));
await browser.close();
