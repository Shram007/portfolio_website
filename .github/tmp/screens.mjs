// Temporary: takes review screenshots of the Projects section. Removed before merge.
import { chromium } from "@playwright/test";
const base = "http://localhost:3100";
const out = "screens";
const browser = await chromium.launch({ channel: "chrome" });

async function shot(name, { width, height, dark = false, reduce = false, open, full = false }) {
  const ctx = await browser.newContext({ viewport: { width, height }, colorScheme: dark ? "dark" : "light", reducedMotion: reduce ? "reduce" : "no-preference", deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await page.goto(base + "/");
  await page.waitForLoadState("networkidle");
  if (dark) await page.evaluate(() => { document.documentElement.classList.add("dark"); document.documentElement.style.colorScheme = "dark"; });
  if (open) await page.getByRole("button", { name: new RegExp("^" + open) }).click();
  const section = page.locator("#projects");
  await section.scrollIntoViewIfNeeded();
  await page.waitForTimeout(1500);
  if (full) await section.screenshot({ path: `${out}/${name}.png` });
  else {
    const target = open ? page.getByRole("button", { name: new RegExp("^" + open) }) : page.locator("#projects-title");
    await target.evaluate((el) => el.scrollIntoView({ block: "start" }));
    await page.evaluate(() => window.scrollBy(0, -80));
    await page.waitForTimeout(1200);
    await page.screenshot({ path: `${out}/${name}.png` });
  }
  await ctx.close();
}

await shot("desktop-top", { width: 1440, height: 900 });
await shot("desktop-full", { width: 1440, height: 900, full: true });
await shot("desktop-open-watch-together", { width: 1440, height: 900, open: "Watch Together" });
await shot("desktop-dark", { width: 1440, height: 900, dark: true });
await shot("mobile-top", { width: 390, height: 844 });
await shot("mobile-open-job-search", { width: 390, height: 844, open: "Job Search Pipeline" });
await browser.close();
