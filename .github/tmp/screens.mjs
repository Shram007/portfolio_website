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
    await page.waitForTimeout(900);
    if (act) await act(page);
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
  for (const side of ["before", "after"]) {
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
for (const ms of [120, 260]) jobs.push(["after", `flow-${ms}`, { at: block, act: async (p) => {
  await p.locator("#projects").getByRole("button", { name: "Travel Agent Atlas", exact: true }).click();
  await p.evaluate((t) => document.getAnimations().forEach((a) => { if (["bar", "flow"].some((n) => a.animationName?.includes(n))) { a.pause(); a.currentTime = t; } }), ms);
} }]);
jobs.push(["after", "reduced-motion", { reduce: true, at: block, act: async (p) => {
  await p.locator("#projects").getByRole("button", { name: "AI QA Engineer", exact: true }).click();
  const n = await p.evaluate(() => document.getAnimations().filter((a) => ["bar", "flow"].some((n) => a.animationName?.includes(n))).length);
  console.log("reduced motion: projects animations running =", n);
} }]);

await Promise.all([0, 1, 2, 3].map(async () => { for (let j; (j = jobs.shift()); ) await visit(...j); }));
console.log("console errors:", errors.length, [...new Set(errors)].slice(0, 5));
await browser.close();
