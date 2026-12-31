import { chromium } from "@playwright/test";  
const [, , out, part] = process.argv;
const browser = await chromium.launch({ channel: "chrome" });
const page = async (o) => { const c = await browser.newContext(o); const p = await c.newPage(); p.on("console", (m) => m.type() === "error" && console.log(part, m.text().slice(0, 200))); p.on("pageerror", (e) => console.log(part, e.message)); return p; };
if (part === "clinicflow") {
  const p = await page({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 0.75 });
  await p.goto("https://clinicflow-skeleton.vercel.app/"); await p.waitForTimeout(1500);
  await p.getByRole("button", { name: "Sore throat" }).click(); await p.waitForTimeout(500);
  await p.getByRole("button", { name: "Make the note" }).click(); await p.waitForTimeout(2500);
  await p.screenshot({ path: `${out}/clinicflow.png` });
} else {
  const phone = part === "phone";
  const p = await page({ viewport: phone ? { width: 390, height: 844 } : part === "dark" ? { width: 1440, height: 900 } : { width: 1366, height: 768 }, deviceScaleFactor: phone ? 2 : 1, isMobile: phone, hasTouch: phone, colorScheme: part === "dark" ? "dark" : "light" });
  await p.goto("http://localhost:3201/"); await p.waitForLoadState("networkidle");
  await p.addStyleTag({ content: "html{scroll-behavior:auto!important}" });
  for (let y = 0, h = await p.evaluate(() => document.body.scrollHeight); y < h; y += 500) { await p.evaluate((v) => scrollTo(0, v), y); await p.waitForTimeout(120); }
  await p.waitForLoadState("networkidle");
  const items = p.locator("#projects > div > section > ul > li");
  await p.locator("#projects").evaluate((e) => e.scrollIntoView()); await p.waitForTimeout(400);
  await p.screenshot({ path: `${out}/${part}-top.png` });
  await items.nth(1).evaluate((e) => scrollTo(0, e.getBoundingClientRect().top + scrollY - 80)); await p.waitForTimeout(300);
  await p.screenshot({ path: `${out}/${part}-second.png` });
  await p.locator("#projects details").first().evaluate((e) => { e.open = true; }); await p.waitForTimeout(600);
  await p.locator("#projects details").first().evaluate((e) => scrollTo(0, e.getBoundingClientRect().top + scrollY - 200)); await p.waitForTimeout(800);
  await p.screenshot({ path: `${out}/${part}-rest.png` });
  await p.locator("#projects").screenshot({ path: `${out}/${part}-full.png` });
  if (!phone) {
    await p.getByRole("button", { name: "Use Watch Together here" }).click(); await p.waitForTimeout(2500);
    const f = p.frameLocator("#projects iframe");
    await f.locator("#name").fill("Visitor"); await f.getByRole("button", { name: "Join room" }).click(); await p.waitForTimeout(2500);
    await p.screenshot({ path: `${out}/${part}-running.png` });
  }
  console.log(part, "ok", "sideways:", await p.evaluate(() => document.documentElement.scrollWidth - innerWidth));
}
await browser.close();
