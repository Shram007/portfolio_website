import { chromium } from "@playwright/test";
const [, , out, part] = process.argv;
const browser = await chromium.launch({ channel: "chrome" });
const ext = { clinicflow: "https://clinicflow-skeleton.vercel.app/", restaurant: "https://restaurant-voice-hub.vercel.app/" };
for (const size of ["wide", "phone"]) for (const scheme of ["light", "dark"]) {
  const ctx = await browser.newContext(size === "wide"
    ? { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1.5, colorScheme: scheme }
    : { viewport: { width: 390, height: 620 }, deviceScaleFactor: 2, colorScheme: scheme, hasTouch: true, isMobile: true });
  const p = await ctx.newPage();
  p.on("console", (m) => m.type() === "error" && console.log(part, size, scheme, m.text().slice(0, 160)));
  try {
    await p.goto(ext[part] ?? `http://localhost:3201/demos/${part}/index.html`); await p.waitForTimeout(2500);
    await p.screenshot({ path: `${out}/${part}-${size}-${scheme}-start.png` });
    const press = async (name) => { const b = p.getByRole("button", { name, exact: true }).first(); if (await b.isVisible().catch(() => false)) await b.click().catch((e) => console.log(e.message.slice(0, 100))); };
    if (["office-hub", "voice-tutor"].includes(part)) await press("Hide");
    if (part === "voice-tutor") { await press("Start interview"); await p.waitForTimeout(7000); }
    if (part === "watch-together") {
      await p.locator("#name").fill("Visitor"); await press("Join room"); await p.waitForTimeout(2500);
      await press("Open library"); await p.waitForTimeout(800);
      await p.locator("#fileList .file").first().getByRole("button", { name: "Play" }).click().catch((e) => console.log(e.message.slice(0, 100)));
      await p.waitForTimeout(5000);
    }
    await p.waitForTimeout(800);
    await p.screenshot({ path: `${out}/${part}-${size}-${scheme}.png` });
    console.log(part, size, scheme, "ok");
  } catch (e) { console.log("FAILED", part, size, scheme, e.message.slice(0, 200)); }
  await ctx.close();
}
await browser.close();
