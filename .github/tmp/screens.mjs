import { chromium } from "@playwright/test";
const out = process.argv[2];
const browser = await chromium.launch({ channel: "chrome" });
const errors = [];

async function visit(side, name, { width = 1440, height = 900, dark = false, reduce = false, touch = false, open, act, at = "#projects", full = false }) {
  const ctx = await browser.newContext({ viewport: { width, height }, colorScheme: dark ? "dark" : "light", reducedMotion: reduce ? "reduce" : "no-preference", hasTouch: touch });
  const page = await ctx.newPage();
  page.on("console", (m) => m.type() === "error" && errors.push(`${name}: ${m.text()}`));
  page.on("pageerror", (e) => errors.push(`${name}: ${e.message}`));
  try {
    await page.goto(`http://localhost:${side === "before" ? 3200 : 3201}/`);
    await page.waitForLoadState("networkidle");
    await page.evaluate(() => document.fonts.ready);
    const target = page.locator(at).first();
    if (open) await page.locator("#projects").getByRole("button", { name: open, exact: true }).click();
    await target.evaluate((el) => el.scrollIntoView({ block: "start", behavior: "instant" }));
    await page.waitForTimeout(2600);
    if (act) await act(page, name);
    if (full) await target.screenshot({ path: `${out}/${side}-${name}.png` });
    else await page.screenshot({ path: `${out}/${side}-${name}.png` });
  } catch (e) { console.log(`FAILED ${side}-${name}: ${e.message}`); }
  await ctx.close();
}

const phone = { width: 390, height: 844, touch: true };
const block = "#projects ul";
const jobs = [];
for (const dark of [false, true]) {
  const t = dark ? "dark" : "light";
  for (const side of ["after"]) {
    jobs.push([side, `projects-desktop-${t}`, { dark, full: true }]);
    jobs.push([side, `experience-desktop-${t}`, { dark, at: "#experience", full: true }]);
    jobs.push([side, `projects-phone-${t}`, { ...phone, dark, full: true }]);
    jobs.push([side, `experience-phone-${t}`, { ...phone, dark, at: "#experience", full: true }]);
  }
}
jobs.push(["after", "hero", { at: "#home" }]);
for (const n of ["Watch Together", "ClinicFlow", "Travel Agent Atlas", "Vital View", "Traffic Sign Detection", "E-Learning CMS"])
  jobs.push(["after", `open-${n.toLowerCase().replaceAll(" ", "-")}`, { open: n, at: block, full: true, dark: n === "ClinicFlow" }]);
jobs.push(["after", "open-1024-voice-tutor", { width: 1024, height: 768, open: "Voice Tutor", at: block, full: true }]);
jobs.push(["after", "tablet", { width: 820, height: 1180, at: "#projects", full: true }]);
jobs.push(["after", "phone-320", { ...phone, width: 320, open: "Job Search", at: block, full: true }]);
jobs.push(["after", "focus", { at: block, act: async (p) => { await p.keyboard.press("Tab"); await p.locator("#projects").getByRole("button", { name: "ClinicFlow", exact: true }).focus(); await p.keyboard.press("ArrowDown"); } }]);
for (const dark of [false, true]) jobs.push(["after", `drip-end-${dark ? "dark" : "light"}`, { dark, at: block, act: async (p, n) => {
  // frames of one press, with the clock stopped between them
  await p.clock.install(); await p.clock.pauseAt(Date.now() + 5000);
  await p.locator("#projects").getByRole("button", { name: dark ? "Watch Together" : "Travel Agent Atlas", exact: true }).click();
  for (let i = 1; i <= 6; i++) { await p.clock.runFor(260); await p.screenshot({ path: `${out}/after-${n}-frame${i}.png` }); }
  await p.clock.runFor(2000);
} }]);
jobs.push(["after", "first-drip-dark", { dark: true, at: "#home", act: async (p, n) => {
  await p.clock.install(); await p.clock.pauseAt(Date.now() + 5000);
  await p.locator("#projects").evaluate((el) => el.scrollIntoView({ block: "start", behavior: "instant" }));
  for (let i = 1; i <= 5; i++) { await p.clock.runFor(300); await p.waitForTimeout(80); await p.screenshot({ path: `${out}/after-${n}-frame${i}.png` }); }
} }]);
jobs.push(["after", "section-end", { at: "#experience", act: async (p) => { await p.evaluate(() => window.scrollBy({ top: -420, behavior: "instant" })); await p.waitForTimeout(2200); } }]);
jobs.push(["after", "phone-view", { ...phone, open: "ClinicFlow", at: "#projects ul li:nth-child(5)" }]);
jobs.push(["after", "wide", { width: 2200, height: 1200, at: "#projects" }]);
jobs.push(["after", "focus-dark", { dark: true, at: block, act: async (p) => { await p.keyboard.press("Tab"); await p.locator("#projects").getByRole("button", { name: "ClinicFlow", exact: true }).focus(); await p.keyboard.press("ArrowDown"); } }]);
jobs.push(["after", "reduced-motion", { reduce: true, at: block, act: async (p) => {
  await p.locator("#projects").getByRole("button", { name: "AI QA Engineer", exact: true }).click();
  const n = await p.locator("[data-falling] path").count();
  console.log("reduced motion: projects animations running =", n);
} }]);

await Promise.all([0, 1, 2, 3].map(async () => { for (let j; (j = jobs.shift()); ) await visit(...j); }));
// the demos themselves, at the size the project pictures use
for (const demo of ["office-hub", "voice-tutor", "job-search", "watch-together"]) {
  for (const scheme of ["light", "dark"]) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 0.75, colorScheme: scheme });
    const p = await ctx.newPage(); const outside = new Set();
    p.on("console", (m) => ["error", "warning"].includes(m.type()) && console.log("demo", demo, m.type(), m.text().slice(0, 160)));
    p.on("request", (r) => { if (!/^(http:\/\/localhost:3201|data:|blob:)/.test(r.url())) outside.add(r.url().slice(0, 80)); });
    p.on("response", (r) => r.status() >= 400 && console.log("demo", demo, r.status(), r.url()));
    await p.goto(`http://localhost:3201/demos/${demo}/index.html`); await p.waitForTimeout(1500);
    if (demo === "watch-together") {
      await p.locator("#name").fill("Visitor"); await p.getByRole("button", { name: "Join room" }).click(); await p.waitForTimeout(3000);
      if (scheme === "light") {
        await p.getByRole("button", { name: "Open library" }).click(); await p.waitForTimeout(800);
        const row = p.locator("#library").getByText("Marmalade Skies").first();
        await row.click().catch((e) => console.log("pick:", e.message.slice(0, 200)));
        await p.waitForTimeout(800);
        if (await p.locator("#library[open]").count()) { console.log(await p.locator("#library").innerHTML().then((h) => h.slice(-2500))); await p.keyboard.press("Escape"); }
        await p.waitForTimeout(3500);
      }
    }
    const hide = p.getByRole("button", { name: "Hide", exact: true }).first();
    if (["office-hub", "voice-tutor"].includes(demo) && (await hide.isVisible())) await hide.click();
    if (demo === "voice-tutor" && scheme === "light") { // the made-up interview under way
      await p.getByRole("button", { name: "Start interview" }).first().click().catch(() => {}); await p.waitForTimeout(6000);
    }
    await p.waitForTimeout(1500);
    await p.screenshot({ path: `${out}/demo-${demo}-${scheme}.png` });
    if (scheme === "light") { await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(600); await p.screenshot({ path: `${out}/demo-${demo}-phone.png` }); }
    console.log("demo", demo, scheme, "outside requests:", [...outside]);
    await ctx.close();
  }
}
// how smoothly it runs: frames during one fall, and a film of three presses
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, colorScheme: "dark", recordVideo: { dir: `${out}/video`, size: { width: 1280, height: 800 } } });
  const p = await ctx.newPage();
  await p.goto("http://localhost:3201/"); await p.waitForLoadState("networkidle"); await p.waitForTimeout(500);
  await p.locator("a[href='#projects']").first().click(); await p.waitForTimeout(3200);
  for (const n of ["Watch Together", "ClinicFlow", "Travel Agent Atlas"]) {
    const frames = p.evaluate(() => new Promise((r) => { let n = 0, worst = 0, last = performance.now(); const end = last + 1500; const f = (t) => { n++; worst = Math.max(worst, t - last); last = t; t < end ? requestAnimationFrame(f) : r({ n, worst: Math.round(worst) }); }; requestAnimationFrame(f); }));
    await p.locator("#projects").getByRole("button", { name: n, exact: true }).click();
    console.log("fall", n, JSON.stringify(await frames)); await p.waitForTimeout(1200);
  }
  await ctx.close();
}
console.log("console errors:", errors.length, [...new Set(errors)].slice(0, 5));
await browser.close();
