import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";
const [, , out, part] = process.argv;
const browser = await chromium.launch({ channel: "chrome", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const errors = [];
const began = Date.now();
const log = (...a) => console.log(((Date.now() - began) / 1000).toFixed(0) + "s", part, ...a);

async function scene(name, { idea, width = 1120, height = 630, dark = false, touch = false, film = false, act }) {
  const ctx = await browser.newContext({ viewport: { width, height }, colorScheme: dark ? "dark" : "light", hasTouch: touch });
  const page = await ctx.newPage();
  page.on("console", (m) => ["error", "warning"].includes(m.type()) && errors.push(`${name}: ${m.text().slice(0, 400)}`));
  page.on("pageerror", (e) => errors.push(`${name}: ${e.message}`));
  try {
    await page.clock.install();
    await page.goto(`http://localhost:3201/ideas/${idea}`);
    await page.waitForLoadState("networkidle");
    await page.evaluate(() => document.fonts.ready);
    await page.clock.pauseAt(Date.now() + 5000);
    let frame = 0; const dir = `${out}/film-${name}`; if (film) mkdirSync(dir, { recursive: true });
    const run = async (ms, keep = film) => {
      const step = keep ? 33 : 50;
      for (let m = 0; m < ms; m += step) {
        await page.clock.fastForward(step);
        if (keep) await page.screenshot({ path: `${dir}/${String(frame++).padStart(4, "0")}.jpg`, type: "jpeg", quality: 90 });
        else await page.evaluate(() => 0);
      }
    };
    await act({ page, run, snap: (n) => page.screenshot({ path: `${out}/${name}-${n}.png` }).then(() => log(name, n)),
      at: async (n) => { const b = await page.locator("#projects").getByRole("button", { name: n }).first().boundingBox(); return b; } });
  } catch (e) { log(`FAILED ${name}: ${e.message}`); }
  await ctx.close();
}
const tutor = (idea) => (idea === "1" ? /Voice Tutor/ : "Voice Tutor");
const center = (b) => [b.x + b.width / 2, b.y + Math.min(b.height * 0.7, b.height - 20)];
if (part.startsWith("film")) {
  const idea = part.slice(-1);
  await scene(`i${idea}`, { idea, film: true, act: async ({ page, run, snap, at }) => {
    await run(idea === "1" ? 300 : 2300);
    const glide = async (to, ms) => { for (let i = 1; i <= ms / 33; i++) { const k = i / (ms / 33); await page.mouse.move(glide.x + (to[0] - glide.x) * k, glide.y + (to[1] - glide.y) * k); await run(33); } [glide.x, glide.y] = to; };
    [glide.x, glide.y] = [560, 560];
    const [a, b] = idea === "1" ? [/Voice Tutor/, /AI QA Engineer/] : idea === "2" ? ["ClinicFlow", "Voice Tutor"] : ["Voice Tutor", "ClinicFlow"];
    await glide(center(await at(a)), 500); await run(900);
    await glide(center(await at(b)), 450); await run(900); await snap("hover");
    await page.mouse.down(); await page.mouse.up(); await run(2300); await snap("open");
    await glide([700, 380], 500);
    await page.keyboard.press("ArrowRight"); await run(1900);
    await page.keyboard.press("Escape"); await run(1500);
    log("dialogs left open:", await page.locator("dialog[open]").count());
  } });
} else if (part.startsWith("dark")) {
  const idea = part.slice(-1);
  await scene(`i${idea}-dark`, { idea, dark: true, width: 1440, height: 900, act: async ({ page, run, snap, at }) => {
    await run(3400); await snap("rest");
    const p = center(await at(tutor(idea))); await page.mouse.move(...p); await run(1200); await snap("hover");
    await page.mouse.down(); await page.mouse.up(); await run(750); await snap("open1"); await run(1500); await snap("open");
  } });
} else for (const idea of ["1", "2", "3"]) {
  await scene(`i${idea}-phone`, { idea, width: 390, height: 844, touch: true, act: async ({ page, run, snap, at }) => {
    await run(3400); await snap("rest");
    await page.touchscreen.tap(...center(await at(tutor(idea)))); await run(700); await snap("open1"); await run(1500); await snap("open");
  } });
}
log("console:", errors.length, [...new Set(errors)].slice(0, 8));
await browser.close();
